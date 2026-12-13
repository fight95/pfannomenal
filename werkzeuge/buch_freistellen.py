"""Stellt die Buchcover frei: entfernt den beigen Hintergrund samt Schatten und schneidet aufs Buch zu.
Aufruf: python werkzeuge/buch_freistellen.py  (liest entwuerfe/buecher/A/*.png, schreibt app/bilder/buecher/*.webp)"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, dst = os.path.join(ROOT, 'entwuerfe/buecher/A'), os.path.join(ROOT, 'app/bilder/buecher')
TOL = int(sys.argv[1]) if len(sys.argv) > 1 else 60
for f in sorted(os.listdir(src)):
    im = Image.open(os.path.join(src, f)).convert('RGB'); w, h = im.size
    g = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(1.5))).astype(float)
    gy, gx = np.gradient(g); grad = np.hypot(gx, gy)
    # weicher Schatten = kleine Änderung von Pixel zu Pixel; Buchkante = harter Sprung
    pas = Image.fromarray(np.where(grad < TOL / 10, 255, 0).astype('uint8')).filter(ImageFilter.MinFilter(3))
    m = pas
    for x in range(0, w, 8):
        for y in (0, h - 1):
            if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    for y in range(0, h, 8):
        for x in (0, w - 1):
            if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    hg = np.asarray(m) == 128
    hg = np.asarray(Image.fromarray((hg * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    alpha = Image.fromarray(np.where(hg, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    out = im.convert('RGBA'); out.putalpha(alpha)
    out = out.crop(alpha.point(lambda v: 255 if v > 40 else 0).getbbox())
    out.thumbnail((720, 720), Image.LANCZOS); out.save(os.path.join(dst, f[:-4] + '.webp'), quality=86, exact=True)
    print(f, out.size)
