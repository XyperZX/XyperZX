"""Put the cleaned product images into the site.

Input:  <work>/out/<code>-<n>.png  (from process.py) and <work>/meta.json  ({name: render|drawing|scene|drop})
Output: static/assets/img/photos/product-<code>-<n>.webp  (renumbered: cut-outs first, then section drawings, then rooms)
        static/assets/img/photos/cat-<category>.webp
        tools/data/photo-kinds.json  ({photo key: cut|draw|scene})
        src/catalog.json photo lists
Usage: python3 -I tools/photo-clean/integrate.py <work-dir>
"""
import os, sys, json, re, glob
from PIL import Image

SITE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PHOTOS = os.path.join(SITE, 'static/assets/img/photos')
WORK = sys.argv[1]
meta = json.load(open(os.path.join(WORK, 'meta.json')))
KIND = {'render': 'cut', 'drawing': 'draw', 'scene': 'scene'}
ORDER = {'cut': 0, 'draw': 1, 'scene': 2}
MAX = 6

catalog = json.load(open(os.path.join(SITE, 'src/catalog.json'), encoding='utf-8'))
kinds = {}

def save(src, dst, kind):
    im = Image.open(src)
    if kind == 'scene':
        im = im.convert('RGB'); im.thumbnail((1600, 1600), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=82, method=6)
    else:
        im = im.convert('RGBA'); im.thumbnail((1400, 1400), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=88, method=6, exact=False)

for p in catalog:
    code = p['code'].lower()
    items = []
    for n, k in meta.items():
        m = re.fullmatch(re.escape(code) + r'-(\d+)', n)
        if m and k != 'drop' and os.path.exists(os.path.join(WORK, 'out', n + '.png')):
            items.append((ORDER[KIND[k]], int(m.group(1)), n, KIND[k]))
    items.sort()
    # keep variety: at most 3 cut-outs, 2 drawings, 2 rooms, 6 in total
    cap = {'cut': 3, 'draw': 2, 'scene': 2}; chosen = []
    for it in items:
        if cap[it[3]] > 0 and len(chosen) < MAX:
            chosen.append(it); cap[it[3]] -= 1
    for f in glob.glob(os.path.join(PHOTOS, f'product-{code}-*.webp')):
        os.remove(f)
    photos = []
    for i, (_, _, n, k) in enumerate(chosen, 1):
        name = f'product-{code}-{i}'
        save(os.path.join(WORK, 'out', n + '.png'), os.path.join(PHOTOS, name + '.webp'), k)
        kinds[name] = k; photos.append(name + '.webp')
    p['photos'] = photos

# category images from cleaned room photos
for cat, n in (('skirting', 'le-sk60o-1'), ('ceiling', 'le-tl50-1'), ('stairs', 'le-st65-1'), ('led', 'le-l28-1')):
    src = os.path.join(WORK, 'out', n + '.png')
    if os.path.exists(src) and meta.get(n) == 'scene':
        im = Image.open(src).convert('RGB'); w, h = im.size; s = min(w, h)
        im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((1100, 1100), Image.LANCZOS)
        for f in glob.glob(os.path.join(PHOTOS, f'cat-{cat}*.webp')): os.remove(f)
        im.save(os.path.join(PHOTOS, f'cat-{cat}.webp'), 'WEBP', quality=82, method=6)

blob = json.dumps(catalog, ensure_ascii=False, indent=1)
assert not re.search(r'(?i)y[iı]ğ?it', blob)
open(os.path.join(SITE, 'src/catalog.json'), 'w', encoding='utf-8').write(blob)
json.dump(kinds, open(os.path.join(SITE, 'tools/data/photo-kinds.json'), 'w'), indent=0)
empty = [p['code'] for p in catalog if not p['photos']]
print('products', len(catalog), 'photos', sum(len(p['photos']) for p in catalog), 'without photo', empty)
