import numpy as np, cv2, onnxruntime as ort
from PIL import Image
so=ort.SessionOptions(); so.log_severity_level=3
S=ort.InferenceSession('models/lama.onnx',so)
def lama(rgb, mask):
  """rgb uint8 HxWx3, mask uint8 HxW (255=fill). Inpaint a crop around the mask at 512."""
  H,W=mask.shape; ys,xs=np.where(mask>0)
  if len(ys)==0: return rgb
  y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
  side=int(max(y1-y0,x1-x0)*1.6)+64; side=max(side,256); side=min(side,max(H,W))
  cy,cx=(y0+y1)//2,(x0+x1)//2
  ya=int(np.clip(cy-side//2,0,max(0,H-side))); xa=int(np.clip(cx-side//2,0,max(0,W-side)))
  yb=min(H,ya+side); xb=min(W,xa+side)
  crop=rgb[ya:yb,xa:xb]; m=mask[ya:yb,xa:xb]
  ci=cv2.resize(crop,(512,512),interpolation=cv2.INTER_AREA).astype(np.float32)/255
  mi=(cv2.resize(m,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype(np.float32)
  out=S.run(None,{'image':ci.transpose(2,0,1)[None],'mask':mi[None,None]})[0][0].transpose(1,2,0)
  if out.max()>2: out=out/255
  out=cv2.resize(np.clip(out*255,0,255).astype(np.uint8),(xb-xa,yb-ya),interpolation=cv2.INTER_CUBIC)
  res=rgb.copy(); mm=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)/255)[...,None]
  res[ya:yb,xa:xb]=(crop*(1-mm)+out*mm).astype(np.uint8)
  return res
def stroke_mask(rgb, box, grow=4):
  """box in fractions (x0,y0,x1,y1). Mask of thin light/dark strokes inside the box."""
  H,W=rgb.shape[:2]; x0,y0,x1,y1=[int(v) for v in (box[0]*W,box[1]*H,box[2]*W,box[3]*H)]
  L=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32)
  th=None
  for kk in (0.022,0.05):
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(W*kk)|1,)*2)
    t=cv2.morphologyEx(L,cv2.MORPH_TOPHAT,k)+cv2.morphologyEx(L,cv2.MORPH_BLACKHAT,k)
    th=t if th is None else np.maximum(th,t)
  m=np.zeros((H,W),np.uint8); sub=th[y0:y1,x0:x1]
  m[y0:y1,x0:x1]=(sub>max(6,np.percentile(sub,70))).astype(np.uint8)*255
  m=cv2.dilate(m,np.ones((grow*2+1,)*2,np.uint8))
  return m
def box_mask(shape, box, pad=0.0):
  H,W=shape[:2]; m=np.zeros((H,W),np.uint8)
  m[int((box[1]-pad)*H):int((box[3]+pad)*H), int((box[0]-pad)*W):int((box[2]+pad)*W)]=255
  return m
def light_mask(rgb, box, pad=0.03, thr=2.2, grow=3):
  """Faint grey logo strokes on a near-white surface (diffuser covers): black-hat on bright base only."""
  H,W=rgb.shape[:2]
  x0,y0,x1,y1=[int(v) for v in (max(0,box[0]-pad)*W,max(0,box[1]-pad)*H,min(1,box[2]+pad)*W,min(1,box[3]+pad)*H)]
  L=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32)
  k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(W*0.018)|1,)*2)
  closed=cv2.morphologyEx(L,cv2.MORPH_CLOSE,k)
  bh=closed-L; base=cv2.GaussianBlur(closed,(0,0),4)
  m=np.zeros((H,W),np.uint8)
  sub=((bh>thr)&(bh<60)&(base>190))[y0:y1,x0:x1]
  m[y0:y1,x0:x1]=sub.astype(np.uint8)*255
  m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
  m=cv2.dilate(m,np.ones((grow*2+1,)*2,np.uint8))
  return m
