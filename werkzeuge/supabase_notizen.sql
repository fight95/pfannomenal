-- Pfannomenal: Notizen (privat je Person, einzeln teilbar) und Hilfen für das Android-Widget
create table if not exists public.notizen (
  id uuid primary key,
  besitzer uuid not null default auth.uid() references auth.users on delete cascade,
  typ text not null default 'notiz' check (typ in ('notiz', 'buch', 'ordnung')),
  geteilt boolean not null default false,
  geloescht boolean not null default false,
  daten jsonb not null default '{}',
  rev bigint not null default 1,
  geaendert timestamptz not null default now(),
  constraint notiz_groesse check (length(daten::text) < 3000000)
);
create index if not exists notizen_besitzer on public.notizen (besitzer);
alter table public.notizen enable row level security;

-- Nur der Besitzer darf teilen, löschen oder den Besitz behalten; jede Änderung zählt rev hoch
create or replace function public.notiz_pruefen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.besitzer := auth.uid(); new.rev := 1;
  else
    new.id := old.id; new.besitzer := old.besitzer; new.typ := old.typ; new.rev := old.rev + 1;
    if old.besitzer is distinct from auth.uid() then
      new.geteilt := old.geteilt; new.geloescht := old.geloescht;
    end if;
  end if;
  new.geaendert := now();
  return new;
end $$;
revoke all on function public.notiz_pruefen() from public, anon, authenticated;
drop trigger if exists notiz_pruefen on public.notizen;
create trigger notiz_pruefen before insert or update on public.notizen for each row execute function public.notiz_pruefen();

drop policy if exists "notizen lesen" on public.notizen;
drop policy if exists "notizen anlegen" on public.notizen;
drop policy if exists "notizen aendern" on public.notizen;
drop policy if exists "notizen loeschen" on public.notizen;
create policy "notizen lesen" on public.notizen for select to authenticated
  using ((select public.ist_mitglied()) and (besitzer = (select auth.uid()) or (geteilt and not geloescht)));
create policy "notizen anlegen" on public.notizen for insert to authenticated
  with check ((select public.ist_mitglied()) and besitzer = (select auth.uid()));
create policy "notizen aendern" on public.notizen for update to authenticated
  using ((select public.ist_mitglied()) and (besitzer = (select auth.uid()) or (geteilt and not geloescht)))
  with check ((select public.ist_mitglied()) and (besitzer = (select auth.uid()) or (geteilt and not geloescht)));
create policy "notizen loeschen" on public.notizen for delete to authenticated
  using ((select public.ist_mitglied()) and besitzer = (select auth.uid()));
revoke all on public.notizen from anon, authenticated, service_role;
grant select, insert, update, delete on public.notizen to authenticated;

-- Dateien zu Notizen: Pfad = <Notiz-ID>/<Datei>; Zugriff wie auf die Notiz selbst
create or replace function public.darf_notiz(n text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid())
     and exists (select 1 from public.notizen where id::text = n and (besitzer = auth.uid() or (geteilt and not geloescht)))
$$;
revoke all on function public.darf_notiz(text) from public, anon;
grant execute on function public.darf_notiz(text) to authenticated;
insert into storage.buckets (id, name, public, file_size_limit) values ('notizen', 'notizen', false, 26214400) on conflict (id) do nothing;
drop policy if exists "notiz dateien ansehen" on storage.objects;
drop policy if exists "notiz dateien hochladen" on storage.objects;
drop policy if exists "notiz dateien loeschen" on storage.objects;
create policy "notiz dateien ansehen" on storage.objects for select to authenticated
  using (bucket_id = 'notizen' and public.darf_notiz((storage.foldername(name))[1]));
create policy "notiz dateien hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'notizen' and public.darf_notiz((storage.foldername(name))[1]));
create policy "notiz dateien loeschen" on storage.objects for delete to authenticated
  using (bucket_id = 'notizen' and public.darf_notiz((storage.foldername(name))[1]));

-- Einkaufsliste aus dem Widget: abhaken und hinzufügen in einem Schritt (läuft mit den Rechten des Nutzers)
-- _widget = fertige Liste {items:[{k,n,m,a,x}]}, geschrieben von der App nach jeder Änderung
create or replace function public.liste_haken(k text, an boolean) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.sync (schluessel, wert) values ('done', '{}') on conflict (schluessel) do nothing;
  update public.sync set geaendert = now(),
    wert = case when an then coalesce(wert, '{}') || jsonb_build_object(k, 1) else coalesce(wert, '{}') - k end
    where schluessel = 'done';
  update public.sync s set geaendert = now(), wert = jsonb_set(s.wert, '{items}', (
      select coalesce(jsonb_agg(case when i.v->>'k' = liste_haken.k then i.v || jsonb_build_object('x', an) else i.v end order by i.o), '[]')
      from jsonb_array_elements(s.wert->'items') with ordinality i(v, o)))
    where schluessel = '_widget' and jsonb_typeof(s.wert->'items') = 'array';
end $$;
create or replace function public.liste_dazu(t text) returns void
language plpgsql set search_path = '' as $$
declare n bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint; txt text := left(trim(t), 200);
begin
  if txt = '' then return; end if;
  insert into public.sync (schluessel, wert) values ('manual', '[]') on conflict (schluessel) do nothing;
  update public.sync set geaendert = now(), wert = coalesce(wert, '[]') || jsonb_build_array(jsonb_build_object('id', n, 'text', txt, 'abteilung', 'Sonstiges'))
    where schluessel = 'manual';
  update public.sync set geaendert = now(), wert = jsonb_set(wert, '{items}', wert->'items' || jsonb_build_array(jsonb_build_object('k', 'm:' || n, 'n', txt, 'm', '', 'a', 'Sonstiges', 'x', false)))
    where schluessel = '_widget' and jsonb_typeof(wert->'items') = 'array';
end $$;
revoke all on function public.liste_haken(text, boolean) from public, anon;
revoke all on function public.liste_dazu(text) from public, anon;
grant execute on function public.liste_haken(text, boolean), public.liste_dazu(text) to authenticated;

-- Sofort-Abgleich (Realtime beachtet die Zugriffsregeln oben)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notizen') then
    alter publication supabase_realtime add table public.notizen; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'sync') then
    alter publication supabase_realtime add table public.sync; end if;
end $$;
