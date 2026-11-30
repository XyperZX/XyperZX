import os, sys, json, numpy as np, cv2
from PIL import Image
sys.path.insert(0,'.')
from inpaint import lama, stroke_mask, light_mask, box_mask
from tint import detint, detint_light
from rembg import new_session, remove
P='/home/user/XyperZX/LinearEdge/website/static/assets/img/photos/'
OUT='out'; os.makedirs(OUT,exist_ok=True)
kinds=json.load(open('kinds.json'))
rd=lambda f:[l.split()[0] for l in open(f) if l.strip()]
drop=set(rd('drop.txt')); white=set(rd('white.txt')) if os.path.exists('white.txt') else set(); drender=set(rd('drender.txt'))|set(rd('blackbg.txt'))
boxes={}
for l in open('boxes.txt'):
  p=l.split()
  if p: boxes.setdefault(p[0],[]).append(tuple(map(float,p[1:5])))
if os.path.exists('boxes2.txt'):
  b2={}
  for l in open('boxes2.txt'):
    p=l.split()
    if p: b2.setdefault(p[0],[]).append(tuple(map(float,p[1:5])))
  boxes.update(b2)
sess=new_session('isnet-general-use')
meta={}
def square(rgba, fill=0.9):
  a=rgba[...,3]; ys,xs=np.where(a>8)
  if len(ys)==0: return rgba
  y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
  crop=rgba[y0:y1,x0:x1]; h,w=crop.shape[:2]; S=int(max(h,w)/fill)
  S=max(S,600); can=np.zeros((S,S,4),np.uint8)
  oy,ox=(S-h)//2,(S-w)//2; can[oy:oy+h,ox:ox+w]=crop
  if S>1400: can=cv2.resize(can,(1400,1400),interpolation=cv2.INTER_AREA)
  return can
only=set(sys.argv[1:])
for f,k in sorted(kinds.items()):
  n=f[8:-5]
  if only and n not in only: continue
  if n in drop: meta[n]='drop'; continue
  kind='render' if (k=='render' or n in drender) else k
  rgb=np.asarray(Image.open(P+f).convert('RGB')).copy()
  for b in boxes.get(n,[]):
    rgb=lama(rgb,stroke_mask(rgb,b))
    lm=light_mask(rgb,b)
    if lm.mean()>0.05: rgb=lama(rgb,lm)
  if n in white: rgb,_=detint_light(rgb)
  for l in (open('fill.txt') if os.path.exists('fill.txt') else []):
    q=l.split()
    if q and q[0]==n: rgb=lama(rgb,box_mask(rgb.shape,tuple(map(float,q[1:5]))))
  if kind=='render':
    rgb,_=detint(rgb)
    cut=np.asarray(remove(Image.fromarray(rgb),session=sess,post_process_mask=False))
    a=cut[...,3].astype(np.float32)
    a[a<14]=0
    rgba=np.dstack([rgb,a.astype(np.uint8)])
    out=square(rgba,0.9)
  elif kind=='drawing':
    L=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32)
    a=np.clip((228-L)/(228-40),0,1)
    ink=np.zeros_like(rgb); ink[...]= (22,24,27)
    # keep coloured ink (e.g. gold strokes) where saturated
    sat=rgb.max(2).astype(int)-rgb.min(2)
    col=sat>60; ink[col]=rgb[col]
    rgba=np.dstack([ink,(a*255).astype(np.uint8)])
    out=square(rgba,0.92)
  else:
    out=rgb  # scene stays a photo
  meta[n]=kind
  Image.fromarray(out).save(f'{OUT}/{n}.png')
  print(n,kind,len(boxes.get(n,[])),flush=True)
json.dump(meta,open('meta.json' if not only else 'meta_partial.json','w'),indent=0)
