import numpy as np, cv2
def detint(rgb, thr=3.5, maxL=95):
  """Remove the faint tiled watermark on dark surfaces: small, slightly brighter/yellower marks on a smooth dark base.
  Uses a morphological top-hat so broad shading is never touched."""
  a=rgb.astype(np.float32); L=a.mean(2); c=(a[...,0]+a[...,1])/2-a[...,2]
  k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))
  opened=cv2.morphologyEx(L,cv2.MORPH_OPEN,k)
  th=(L-opened)+1.2*np.clip(c-1,0,None)
  base=cv2.GaussianBlur(opened,(0,0),6)
  L8=np.clip(L,0,255).astype(np.uint8)
  edges=cv2.Canny(cv2.GaussianBlur(L8,(0,0),1.5),25,60)
  near=cv2.dilate(edges,np.ones((7,7),np.uint8))>0
  dark=(L<maxL+25).astype(np.uint8)
  inner=cv2.erode(dark,np.ones((15,15),np.uint8))>0
  m=(th>thr)&(th<30)&(base<maxL)&(~near)&inner
  m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
  m=cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32)
  if m.mean()<0.002: return rgb, m
  keep=(1-m)*dark.astype(np.float32)
  num=cv2.GaussianBlur(a*keep[...,None],(0,0),5); den=cv2.GaussianBlur(keep,(0,0),5)[...,None]
  fill=num/np.maximum(den,1e-3)
  num2=cv2.GaussianBlur(a*keep[...,None],(0,0),20); den2=cv2.GaussianBlur(keep,(0,0),20)[...,None]
  fill2=num2/np.maximum(den2,1e-3); w=np.clip(den/0.25,0,1); fill=fill*w+fill2*(1-w)
  ok=(den2>0.02)
  m=m*ok[...,0] if ok.ndim==3 else m*ok
  f=cv2.GaussianBlur(m,(0,0),1.2)[...,None]
  return np.clip(a*(1-f)+fill*f,0,255).astype(np.uint8), m
def detint_light(rgb, thr=2.0, minL=175):
  """Faint tiled pattern on white/light products: slightly darker, yellowish marks on a bright smooth base."""
  a=rgb.astype(np.float32); L=a.mean(2); c=(a[...,0]+a[...,1])/2-a[...,2]
  k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))
  closed=cv2.morphologyEx(L,cv2.MORPH_CLOSE,k)
  th=(closed-L)+1.2*np.clip(c-1,0,None)
  base=cv2.GaussianBlur(closed,(0,0),6)
  L8=np.clip(L,0,255).astype(np.uint8)
  edges=cv2.Canny(cv2.GaussianBlur(L8,(0,0),1.5),25,60)
  near=cv2.dilate(edges,np.ones((7,7),np.uint8))>0
  bright=(L>minL-25).astype(np.uint8); inner=cv2.erode(bright,np.ones((15,15),np.uint8))>0
  m=(th>thr)&(th<30)&(base>minL)&(~near)&inner
  m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
  m=cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32)
  if m.mean()<0.002: return rgb, m
  keep=(1-m)*bright.astype(np.float32)
  num=cv2.GaussianBlur(a*keep[...,None],(0,0),5); den=cv2.GaussianBlur(keep,(0,0),5)[...,None]
  fill=num/np.maximum(den,1e-3)
  num2=cv2.GaussianBlur(a*keep[...,None],(0,0),20); den2=cv2.GaussianBlur(keep,(0,0),20)[...,None]
  fill2=num2/np.maximum(den2,1e-3); w=np.clip(den/0.25,0,1); fill=fill*w+fill2*(1-w)
  f=cv2.GaussianBlur(m,(0,0),1.2)[...,None]
  return np.clip(a*(1-f)+fill*f,0,255).astype(np.uint8), m
