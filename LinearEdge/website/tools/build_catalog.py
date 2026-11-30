"""Merge supplier selection + translations into src/catalog.json and produce site photos.

Inputs : tools/data/catalog-raw.json, tools/data/tr-*.json, <clean_img_dir> (de-watermarked photos <code>-<n>.webp)
Outputs: src/catalog.json (public data: no supplier names), static/assets/img/photos/product-<code>-<n>.webp,
         cat-*.webp, supabase/seed-prices.sql
Usage  : python3 -I tools/build_catalog.py <clean_img_dir>
"""
import json, os, re, sys, glob
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
PHOTOS = os.path.join(SITE, 'static/assets/img/photos')
EXCLUDE_CODES = {'LE-T10'}  # stepped Z profile: plasterboard, not stairs
MAX_PHOTOS = 6

raw = json.load(open(os.path.join(HERE, 'data/catalog-raw.json')))
tr = {}
for f in glob.glob(os.path.join(HERE, 'data/tr-*.json')):
    tr.update(json.load(open(f)))

clean = sys.argv[1]
for f in glob.glob(os.path.join(PHOTOS, 'product-*.webp')):
    os.remove(f)

def save(src, dst, size=1200, square=None):
    im = Image.open(src).convert('RGB')
    if square:
        w, h = im.size; s = min(w, h)
        im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((square, square), Image.LANCZOS)
    else:
        im.thumbnail((size, size), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=80, method=6)

out, prices = [], []
for p in raw:
    code = p['code']
    if code in EXCLUDE_CODES:
        continue
    srcs = sorted(glob.glob(os.path.join(clean, f'{code.lower()}-*.webp')), key=lambda s: int(re.search(r'-(\d+)\.webp$', s).group(1)))[:MAX_PHOTOS]
    photos = []
    for i, s in enumerate(srcs, 1):
        name = f'product-{code.lower()}-{i}.webp'
        save(s, os.path.join(PHOTOS, name)); photos.append(name)
    entry = {'code': code, 'cat': p['cat'], 'section': p['section'], 'led': p['led'], 'material': p['material'],
             'specs': p['specs'], 'finishes': p['finishes'], 'photos': photos, 'existing': p['existing']}
    if not p['existing']:
        t = tr[code]
        entry['name'], entry['desc'] = t['name'], t['desc']
    out.append(entry)
    if p['demoPrice']:
        for tier, mult in (('standard', 1.0), ('pro', 0.92), ('dealer', 0.85)):
            prices.append((code, tier, round(p['demoPrice'] * mult, 2)))

# category hero images from the cleaned first photos
for cat, code in (('skirting', 'le-sk60o'), ('ceiling', 'le-tl50'), ('stairs', 'le-st65'), ('led', 'le-l28')):
    s = os.path.join(clean, f'{code}-1.webp')
    if os.path.exists(s):
        save(s, os.path.join(PHOTOS, f'cat-{cat}.webp'), square=1100)

blob = json.dumps(out, ensure_ascii=False, indent=1)
assert not re.search(r'(?i)y[iı]ğ?it', blob), 'supplier name leaked into public catalog'
open(os.path.join(SITE, 'src/catalog.json'), 'w').write(blob)
with open(os.path.join(SITE, 'supabase/seed-prices.sql'), 'w') as f:
    f.write('-- Demo starting prices (€/m excl. VAT). Edit in /admin before launch.\ninsert into public.prices (code, tier, price) values\n')
    f.write(',\n'.join(f"  ('{c}','{t}',{v})" for c, t, v in prices))
    f.write('\non conflict (code, tier) do nothing;\n')
print('products', len(out), 'photos', sum(len(p['photos']) for p in out), 'priced', len(prices) // 3)
