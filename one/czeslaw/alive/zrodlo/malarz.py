# Malowanie tekstur w przestrzeni modelu: każdy teksel zna swoje miejsce na ciele, więc zmarszczka i lamówka leżą tam, gdzie trzeba.
import numpy as np
from scipy import ndimage as nd
def raster(uv,tri,atr,S):
  A=np.zeros((S,S,atr.shape[1]),np.float32);M=np.zeros((S,S),bool);P=uv*[S,S]-.5
  for t in tri:
    a,b,c=P[t];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1
    x0=max(x0,0);y0=max(y0,0);x1=min(x1,S);y1=min(y1,S)
    if x1<=x0 or y1<=y0:continue
    d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-12:continue
    X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1))
    v=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;w=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;u=1-v-w
    e=-.02;k=(u>=e)&(v>=e)&(w>=e)
    if k.any():
      A[Y[k],X[k]]=u[k,None]*atr[t[0]]+v[k,None]*atr[t[1]]+w[k,None]*atr[t[2]];M[Y[k],X[k]]=True
  return A,M
def rozlej(A,M):
  i=nd.distance_transform_edt(~M,return_distances=False,return_indices=True);return A[i[0],i[1]]
_g={}
def szum(P,skala,z=0):
  if z not in _g:_g[z]=nd.gaussian_filter(np.random.default_rng(z).standard_normal((48,48,48)),.8,mode='wrap');_g[z]/=_g[z].std()
  q=(P/skala)%48;s=q.shape[:-1];return nd.map_coordinates(_g[z],q.reshape(-1,3).T,order=1,mode='grid-wrap').reshape(s).astype(np.float32)
fal=lambda P,s,z=0:szum(P,s,z)+.5*szum(P,s/2,z+1)+.25*szum(P,s/4,z+2)
def gladko(a,b,x):
  t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
gs=lambda d,s:np.exp(-(d/s)**2)
def normalna(P,N,M,H,Nh=None):
  # Styczna z pochodnych położenia, więc wysokość H podaje się w metrach. Zieleń w górę, zgodnie z glTF.
  P=rozlej(P,M);N=rozlej(N,M);H=rozlej(H,M);N=N/np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
  g=lambda A,ax:(np.roll(A,-1,ax)-np.roll(A,1,ax))/2
  Pu,Pv=g(P,1),-g(P,0);d=np.median(np.linalg.norm(Pu[M],axis=1))
  T=Pu-(Pu*N).sum(2,keepdims=True)*N;lu=np.linalg.norm(T,axis=2,keepdims=True);T/=np.maximum(lu,1e-9)
  B=Pv-(Pv*N).sum(2,keepdims=True)*N-(Pv*T).sum(2,keepdims=True)*T;lv=np.linalg.norm(B,axis=2,keepdims=True);B/=np.maximum(lv,1e-9)
  n=np.zeros_like(P);n[...,2]=1
  if Nh is not None:
    h=rozlej(Nh,M);h=h/np.maximum(np.linalg.norm(h,axis=2,keepdims=True),1e-9);n=np.stack([(h*T).sum(2),(h*B).sum(2),np.maximum((h*N).sum(2),.15)],2)
  n[...,0]-=g(H,1)/np.maximum(lu[...,0],d*.3)*n[...,2];n[...,1]+=g(H,0)/np.maximum(lv[...,0],d*.3)*n[...,2]
  n/=np.linalg.norm(n,axis=2,keepdims=True);return n*.5+.5
def zapisz(sc,A,S=None,q=88):
  from PIL import Image
  im=Image.fromarray((np.clip(A,0,1)*255+.5).astype(np.uint8))
  if S:im=im.resize((S,S),Image.LANCZOS)
  im.save(sc,quality=q,method=6)
