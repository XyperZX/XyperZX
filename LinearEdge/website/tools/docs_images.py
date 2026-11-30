"""Flatten product cut-outs/drawings onto the datasheet figure colour as compact JPEGs (used only while building PDFs).
Usage: python3 -I tools/docs_images.py <out-dir>"""
import os, sys, json
from PIL import Image
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PH = os.path.join(SITE, 'static/assets/img/photos'); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
kinds = json.load(open(os.path.join(SITE, 'tools/data/photo-kinds.json')))
n = 0
for key, k in kinds.items():
    if k == 'scene': continue
    im = Image.open(os.path.join(PH, key + '.webp')).convert('RGBA'); im.thumbnail((900, 900), Image.LANCZOS)
    for bg, suf in (((244, 243, 240), ''), ((255, 255, 255), '-w')):
        c = Image.new('RGBA', im.size, bg + (255,)); c.alpha_composite(im)
        c.convert('RGB').save(os.path.join(OUT, key + suf + '.jpg'), 'JPEG', quality=82, optimize=True, progressive=True)
    n += 1
print('docs images', n)
