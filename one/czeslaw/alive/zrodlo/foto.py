# Grafika referencyjna rzutowana na bryłę: barwa skóry, zmarszczki i obszary zarostu. Bryła jest prawdziwa, zdjęcie daje tylko barwę i drobną rzeźbę.
import os,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial.transform import Rotation as Ro
import cialo
O_=np.array([0,-.05,1.58]);KAT_=os.path.dirname(os.path.abspath(__file__));IM=np.asarray(Image.open(KAT_+'/referencja.jpg').convert('RGB'),np.float32)/255;Hh,Ww=IM.shape[:2]
def rzut(X,u):
  k=cialo.PUNKTY['kamery']['ABC'.index(u)];R=Ro.from_rotvec(k[:3]).as_matrix();q=(X-O_)@R.T;d=k[6];s=np.exp(k[5])*d/(d+q[...,1]);return np.stack([k[3]+q[...,0]*s,k[4]-q[...,2]*s],-1)
def oko_kam(u):k=cialo.PUNKTY['kamery']['ABC'.index(u)];return O_-Ro.from_rotvec(k[:3]).as_matrix()[1]*k[6]
WIEL=dict(
 was=[(88,184),(95,176),(103,170),(111,164),(121,160),(132,161),(145,168),(152,171.5),(163,170),(173,162),(181,167),(189,178),(194,188),(186,192),(172,190),(158,186),(146,185),(132,187),(114,189),(98,190)],
 brew_p=[(90,103),(92,95),(99,88),(110,85),(123,86),(132,91),(139,98),(136,101),(124,97.5),(112,95),(102,97),(95,104)],
 brew_l=[(178,106),(183,100),(192,98),(202,98.5),(209,102),(211,110),(204,109.5),(195,107.5),(186,109)],
 zeby=[(127,186),(145,184),(163,188),(162,193),(146,196),(132,193)],
 oko_p=[(97,115),(106,111),(120,109.5),(131,113),(138,120),(127,124),(112,124),(101,121)],oko_l=[(165,126),(176,121),(187,120),(196,124.5),(203,132),(194,134),(180,133),(169,130)],
 skora=[(66,97),(80,87),(100,77),(125,70.5),(145,69),(165,71),(183,77),(198,87),(206,99),(208,115),(209,150),(208,180),(203,203),(191,215),(174,235),(160,242),(145,245),(125,242),(110,236),(92,226),(75,213),(60,200),(52,185),(52,150),(58,133),(70,122),(70,108)])
def maska(n,rozm=0,k=4):
  m=Image.new('L',(Ww*k,Hh*k));ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in WIEL[n]],fill=255);m=np.asarray(m.resize((Ww,Hh),Image.BOX),np.float32)/255
  return np.clip(nd.gaussian_filter(m,abs(rozm)/2)*(4 if rozm>0 else 1),0,1) if rozm else m
def probka(I,q,rz=1):
  c=[q[...,1].ravel()-.5,q[...,0].ravel()-.5]
  return nd.map_coordinates(I,c,order=rz,mode='nearest').reshape(q.shape[:-1]) if I.ndim==2 else np.stack([nd.map_coordinates(I[...,i],c,order=rz,mode='nearest').reshape(q.shape[:-1]) for i in range(3)],-1)
def wypelnij(I,w):
  R=np.zeros_like(I);s_=np.zeros(I.shape[:2])
  for s in(1.5,3,6,12,30):
    g=nd.gaussian_filter(w,s);b=np.stack([nd.gaussian_filter(I[...,i]*w,s) for i in range(3)],-1)/np.maximum(g,1e-4)[...,None];a=np.clip(g*4,0,1)*(1-s_);R+=b*a[...,None];s_+=a
  return I*w[...,None]+(1-w[...,None])*R/np.maximum(s_,1e-4)[...,None]
def przygotuj():
  sk=maska('skora',-5);wyt=np.maximum.reduce([maska(n,r) for n,r in(('was',9),('brew_p',7),('brew_l',7),('zeby',3),('oko_p',2),('oko_l',2))]);w=sk*(1-wyt);w=np.where(w>.85,w,0)
  I=wypelnij(IM,w);L=I@np.array([.3,.6,.1]);cien=nd.gaussian_filter(L,22)/L[sk>.5].mean();I=I/np.maximum(cien,.4)[...,None]**.75
  L=I@np.array([.3,.6,.1]);wys=(L-nd.gaussian_filter(L,3.2))*(w>0)
  return I,nd.gaussian_filter(sk,2.5)*(sk>.02),wys,w
