"""Create 400/800-px variants of every site photo and a width manifest for accurate srcset.
Usage: python3 -I tools/make_thumbs.py   → static/assets/img/photos/<name>-400.webp, -800.webp, tools/data/photo-widths.json"""
import os, json, re
from PIL import Image
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(SITE, 'static/assets/img/photos')
VARIANT = re.compile(r'-(sm|400|800)\.webp$')
for f in os.listdir(D):  # drop the old single '-sm' variant
    if f.endswith('-sm.webp'):
        os.remove(os.path.join(D, f))
# convert drop-in jpg/png photos to webp (originals are kept next to them)
for f in os.listdir(D):
    b, ext = os.path.splitext(f)
    if ext.lower() in ('.jpg', '.jpeg', '.png') and not os.path.exists(os.path.join(D, b + '.webp')):
        im = Image.open(os.path.join(D, f)).convert('RGB'); im.thumbnail((2000, 2000), Image.LANCZOS)
        im.save(os.path.join(D, b + '.webp'), 'WEBP', quality=82, method=6)
manifest, n = {}, 0
for f in sorted(os.listdir(D)):
    if not f.endswith('.webp') or VARIANT.search(f):
        continue
    src = os.path.join(D, f)
    im = Image.open(src); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA') or 'transparency' in im.info else 'RGB'); w, h = im.size
    variants = {f: w}
    for tw in (400, 800):
        if w <= tw * 1.15:
            continue
        out = f[:-5] + f'-{tw}.webp'
        p = os.path.join(D, out)
        if not (os.path.exists(p) and os.path.getmtime(p) >= os.path.getmtime(src)):
            v = im.copy(); v.thumbnail((tw, tw * 10), Image.LANCZOS); v.save(p, 'WEBP', quality=80 if v.mode == 'RGBA' else 76, method=4); n += 1
        variants[out] = Image.open(p).size[0]
    manifest[f[:-5]] = {'w': w, 'h': h, 'variants': variants}
json.dump(manifest, open(os.path.join(SITE, 'tools/data/photo-widths.json'), 'w'), indent=0)
print('variants written', n, 'photos', len(manifest))
