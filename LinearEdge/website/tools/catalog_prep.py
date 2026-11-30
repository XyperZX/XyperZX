"""Select supplier products for Linear Edge (LED, skirting, stairs), derive codes/specs/finishes/demo prices.
Writes tools/data/catalog-raw.json (internal; contains supplier refs) and tools/data/to-translate-*.json."""
import json, re, html, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
feed = json.load(open(os.path.join(HERE, 'data/supplier-feed.json')))['products']

EXISTING = {  # handle -> existing code (kept as is)
 'ledli-supurgelik-profili':'LE-SK100','80mm-siva-alti-ledli-supurgelik-profili':'LE-SK80R','alti-oval-ledli-supurgelik-profili':'LE-SK60O',
 'aluminyum-supurgelik-profili':'LE-SK80','2-2cm-trimless-alcipan-led-profili':'LE-TL22','3-2cm-trimless-alcipan-led-profili':'LE-TL32',
 '5cm-trimless-alcipan-led-profili':'LE-TL50','1-5cm-slim-led-profili':'LE-SL15','tavan-kose-led-profili':'LE-CC','gizli-kose-led-profili':'LE-HC',
 'alcipan-z-profili':'LE-SG10','ledli-alcipan-z-profili':'LE-SG10L','ledli-merdiven-basamak-profili-65x27':'LE-ST65',
 '25x25-iki-cizgili-l-merdiven-basamak-profili':'LE-ST25','30x40-lastikli-l-merdiven-basamak-profili':'LE-STA'}

def classify(x):
    t, pt = x['title'], x['product_type']
    if re.search(r'(?i)süpürgelik', t) or re.search(r'(?i)süpürgelik', pt): return 'skirting'
    if re.search(r'(?i)merdiven|basamak', t) or re.search(r'(?i)merdiven', pt): return 'stairs'
    if re.search(r'(?i)basamaklı z', t): return None
    if re.search(r'(?i)trimless|slim|alçıpan|tavan köşe|kartonpiyer|indirekt|ışık bandı', t + ' ' + pt):
        return 'ceiling' if re.search(r'(?i)\bLED\b|ışık', t + ' ' + pt) else None
    if re.search(r'(?i)\bLED\b|neon', t + ' ' + pt): return 'led'
    return None

def section(cat, t, pt):
    s = (t + ' ' + pt).lower()
    if cat == 'skirting':
        if 'sıva altı' in s: return 'skirting-recessed'
        return 'skirting' if 'led' in s else 'skirting-plain'
    if cat == 'stairs': return 'stair' if 'led' in s else 'stair-antislip'
    if cat == 'ceiling':
        if 'z profil' in s or 'z led' in s: return 'shadow'
        if any(k in s for k in ['köşe', 'kartonpiyer', 'indirekt']): return 'corner'
        return 'trimless'
    if 'köşe' in s: return 'corner'
    if 'kanatlı' in s: return 'trimless'
    return 'channel'

FIN = [('SİYAH','black'),('SIYAH','black'),('BEYAZ','white'),('ANTRASİT','anth'),('GRİ','grey'),('GOLD','bronze'),('ALTIN','bronze'),('BOYALI','ral'),('MAT','anod'),('HAM','anod'),('GÜMÜŞ','anod'),('İNOX','anod'),('INOX','anod')]
def finishes(x):
    out = []
    for v in x['variants']:
        for o in (v.get('option1'), v.get('option2'), v.get('option3')):
            if not o: continue
            u = o.upper()
            for k, f in FIN:
                if k in u and f not in out: out.append(f)
    if not out: out = ['anod']
    return out

def dims(t, body):
    sp = {}
    m = re.search(r'(\d+)\s*[Xx×]\s*(\d+)', t) or re.search(r'(\d+)\s*[×x]\s*(\d+)\s*mm', body)
    if m: sp['w'], sp['h'] = int(m.group(1)), int(m.group(2)); return sp
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*CM', t, re.I)
    if m: sp['w'] = round(float(m.group(1).replace(',', '.')) * 10); return sp
    m = re.search(r'(\d+)\s*MM', t, re.I)
    if m: sp['h' if 'üpürgelik' in t else 'w'] = int(m.group(1))
    return sp

def text(h): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(h or ''))).strip()

PREFIX = {'led': 'LE-L', 'ceiling': 'LE-C', 'skirting': 'LE-S', 'stairs': 'LE-T'}
counters = {k: 0 for k in PREFIX}
out = []
for x in sorted(feed, key=lambda x: x['title']):
    cat = classify(x)
    if x['handle'] in EXISTING:
        c0 = EXISTING[x['handle']]
        cat = 'skirting' if c0.startswith('LE-SK') else 'stairs' if c0.startswith('LE-ST') else 'ceiling'
    if not cat or not x['images']: continue
    if re.search(r'(?i)aparat', x['title']): pass  # skirting accessories kept
    code = EXISTING.get(x['handle'])
    if not code:
        counters[cat] += 1; code = f"{PREFIX[cat]}{counters[cat]:02d}"
    prices = [float(v['price']) for v in x['variants'] if v.get('price')]
    body = text(x['body_html'])
    out.append({'code': code, 'existing': x['handle'] in EXISTING, 'handle': x['handle'], 'ref': x['title'],
                'cat': cat, 'section': section(cat, x['title'], x['product_type']), 'led': bool(re.search(r'(?i)led|neon', x['title'] + x['product_type'])),
                'specs': {**dims(x['title'], body), 'len': 3000}, 'finishes': finishes(x),
                'demoPrice': (round(min(prices) * 2.4 / 55.93, 1) or None) if prices else None,
                'material': 'steel' if re.search(r'(?i)paslanmaz', x['title']) else 'alu',
                'images': [i['src'].split('?')[0] for i in x['images']], 'tr_title': x['title'], 'tr_body': body, 'type': x['product_type']})
codes = [p['code'] for p in out]; assert len(codes) == len(set(codes)), 'duplicate codes'
json.dump(out, open(os.path.join(HERE, 'data/catalog-raw.json'), 'w'), ensure_ascii=False, indent=1)
new = [p for p in out if not p['existing']]
for cat in PREFIX:
    batch = [{'code': p['code'], 'category': cat, 'tr_title': p['tr_title'], 'tr_description': p['tr_body'], 'specs': p['specs'], 'led': p['led']} for p in new if p['cat'] == cat]
    json.dump(batch, open(os.path.join(HERE, f'data/to-translate-{cat}.json'), 'w'), ensure_ascii=False, indent=1)
from collections import Counter
print('total', len(out), 'new', len(new), Counter(p['cat'] for p in out), 'existing found', sum(p['existing'] for p in out))
