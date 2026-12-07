-- Pfannomenal: Supabase einrichten (einmal im SQL Editor ausführen)
-- Vorher unter Authentication → Users die zwei Zugänge anlegen (Add user → Create new user,
-- „Auto Confirm User“ an). Dieses Skript trägt alle vorhandenen Nutzer als Mitglieder ein.

-- Mitglieder: nur wer hier steht, darf lesen und schreiben
create table if not exists public.mitglieder (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.mitglieder enable row level security;

create or replace function public.ist_mitglied() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mitglieder where user_id = auth.uid())
$$;
revoke all on function public.ist_mitglied() from public, anon;
grant execute on function public.ist_mitglied() to authenticated;

-- Geteilter Zustand: Wochenplan, Einkaufsliste, Vorrat (ein Eintrag pro Schlüssel)
create table if not exists public.sync (
  schluessel text primary key,
  wert jsonb,
  geaendert timestamptz not null default now(),
  von uuid default auth.uid()
);
alter table public.sync enable row level security;
drop policy if exists "sync lesen" on public.sync;
drop policy if exists "sync anlegen" on public.sync;
drop policy if exists "sync aendern" on public.sync;
create policy "sync lesen" on public.sync for select to authenticated using (public.ist_mitglied());
create policy "sync anlegen" on public.sync for insert to authenticated with check (public.ist_mitglied());
create policy "sync aendern" on public.sync for update to authenticated using (public.ist_mitglied()) with check (public.ist_mitglied());
grant select, insert, update on public.sync to authenticated;

-- Rezept-Eingang (neue Rezepte und Löschaufträge aus der App)
create table if not exists public.eingang (
  id bigint generated always as identity primary key,
  erstellt timestamptz not null default now(),
  von uuid not null default auth.uid(),
  art text not null default 'rezept' check (art in ('rezept', 'loeschen')),
  link text,
  notiz text,
  rezept_id text,
  fotos text[] not null default '{}',
  erledigt boolean not null default false,
  ergebnis text
);
alter table public.eingang enable row level security;
drop policy if exists "eingang lesen" on public.eingang;
drop policy if exists "eingang senden" on public.eingang;
create policy "eingang lesen" on public.eingang for select to authenticated using (public.ist_mitglied());
create policy "eingang senden" on public.eingang for insert to authenticated
  with check (public.ist_mitglied() and von = auth.uid() and erledigt = false and ergebnis is null);
grant select, insert on public.eingang to authenticated;

-- Fotos zum Eingang (privat, max. 10 MB pro Bild)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eingang', 'eingang', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "eingang fotos hochladen" on storage.objects;
drop policy if exists "eingang fotos ansehen" on storage.objects;
create policy "eingang fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'eingang' and public.ist_mitglied() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "eingang fotos ansehen" on storage.objects for select to authenticated
  using (bucket_id = 'eingang' and public.ist_mitglied());

-- Eingangs-Aufgabe am PC (Secret Key = service_role) darf lesen und als erledigt markieren
grant select, update on public.eingang to service_role;
grant select, insert, update on public.sync to service_role;
grant select on public.mitglieder to service_role;
-- Von Supabase angelegte Hilfsfunktion nicht über die API aufrufbar machen
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- Alle angelegten Nutzer als Mitglieder eintragen
insert into public.mitglieder (user_id) select id from auth.users on conflict do nothing;
select count(*) as mitglieder from public.mitglieder;
