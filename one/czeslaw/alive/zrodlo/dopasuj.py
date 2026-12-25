# Dopasowanie głowy do grafiki referencyjnej: jedna bryła 3D ma się zgadzać z trzema ujęciami naraz. python -I dopasuj.py <katalog>
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cialo
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
WY=sys.argv[1];v,vt,f,g,mim=cialo.zbuduj(podobienstwo=False);NC=13380;n=len(v);A=np.array
F=[[a for a,_ in q] for q in f if max(a for a,_ in q)<NC];T=A([t for q in F for t in((q[0],q[1],q[2]),(q[0],q[2],q[3]))]);N=np.zeros((NC,3));c=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]);[np.add.at(N,T[:,i],c) for i in range(3)];N/=np.linalg.norm(N,axis=1,keepdims=True)
P=v[:NC];prz=N[:,1]<.1
def naj(x,z,y=None):
  d=(P[:,0]-x)**2+(P[:,2]-z)**2+(0 if y is None else (P[:,1]-y)**2)+(~prz if y is None else 0)*1.;k=np.where(d<d.min()+1e-6)[0];return int(k[np.argmin(P[k,1])])
sr=lambda z:naj(0,z)
par=dict(oz=(.046,1.5975),ow=(.0168,1.597),pg=(.032,1.6010),pd=(.032,1.5938),wor=(.033,1.5880),skrz=(.0192,1.5660),brw=(.015,1.615),brs=(.034,1.6215),brz=(.053,1.613),kac=(.0275,1.5335))
L={k+s:naj((1 if s=='l' else -1)*a[0],a[1]) for k,a in par.items() for s in'lp'}
L.update(nos=sr(1.566),podst=sr(1.5565),nasada=sr(1.600),warga=sr(1.530),broda_z=sr(1.523),broda=sr(1.5005))
for s,q in(('l',1),('p',-1)):L['platek'+s]=naj(q*.084,1.5535,-.048);L['ucho'+s]=naj(q*.081,1.589,-.053);
UJ=dict(A=dict(ozp=(102,117),owp=(137,120),pgp=(118,112.6),pdp=(120,118.6),worp=(121,131.5),owl=(167,125),ozl=(198,131),pgl=(183,122.6),pdl=(185,128.6),worl=(188,141.5),nos=(151,152),podst=(155,171),skrzp=(126,152),skrzl=(175,157),nasada=(154,119),kacp=(106,181),kacl=(185,190),warga=(147,202),broda_z=(146,209),broda=(145,243),platekp=(43,163),uchop=(49,135),brwp=(136,97),brsp=(112,90),brzp=(93,98),brwl=(179,105),brsl=(195,101),brzl=(208,104)),
 B=dict(ozp=(380,63.5),owp=(397,68),owl=(409,71),ozl=(425,78),pgp=(387,62),pdp=(388,67.5),pgl=(415,70.8),pdl=(417,76),worp=(388,71.5),worl=(419,80.5),nos=(398,82),podst=(398,90.5),skrzp=(387,81),skrzl=(408.5,84.5),nasada=(402,66),kacp=(377,97),kacl=(414,104.5),warga=(395,104),broda_z=(396,107),broda=(399,121),platekl=(441,101.5),uchol=(440,88),brwp=(395,57),brwl=(412,62.5),brsl=(420,62),brzl=(429,67)),
 C=dict(ozp=(620,41.5),owp=(630,41),owl=(635,41),podst=(635,50.5),skrzp=(629,48),nos=(636.5,46.5),warga=(633,58.5),broda=(633,66),platekp=(607,57.5),uchop=(607,49.5)))
OBR=dict(A=[(-1,48,165),(-1,48,180),(-1,50,200),(-1,55,214),(-1,63,228),(1,209.5,140),(1,211,160),(1,209.5,185),(1,207,203),(1,202,220)],B=[(-1,366,80),(-1,364,90),(-1,367,100),(-1,371,108),(1,438,108),(1,433,117)],C=[(1,642,50),(1,641,58)])
WG_={'A':1.,'B':1.7,'C':1.6}   # mniejszy kadr, większa niepewność w centymetrach
cele=['head/head-age','head/head-fat','head/head-angle:in:out','head/head-round:','head/head-square:','head/head-oval:','head/head-rectangular:','head/head-triangular:','head/head-invertedtriangular:','head/head-diamond:','head/head-scale-horiz','head/head-scale-vert','head/head-scale-depth','neck/neck-double','neck/neck-scale-horiz','neck/neck-scale-depth','forehead/forehead-scale-vert','forehead/forehead-temple','forehead/forehead-trans:forward:backward','forehead/forehead-nubian',
 '*cheek/cheek-volume','*cheek/cheek-bones','*cheek/cheek-inner','*cheek/cheek-trans:up:down','*eyes/eye-scale','*eyes/eye-trans:in:out','*eyes/eye-trans:up:down','*eyes/eye-push1:in:out','*eyes/eye-push2:in:out','*eyes/eye-bag','*eyes/eye-bag-height','*eyes/eye-corner1:up:down','*eyes/eye-corner2:up:down','*eyes/eye-eyefold:up:down','*eyes/eye-height1','*eyes/eye-height2','*eyes/eye-height3','*ears/ear-scale','*ears/ear-wing','*ears/ear-lobe','*ears/ear-trans:up:down','*ears/ear-trans:forward:backward',
 'eyebrows/eyebrows-trans:up:down','eyebrows/eyebrows-angle:up:down','nose/nose-scale-horiz','nose/nose-scale-vert','nose/nose-scale-depth','nose/nose-volume','nose/nose-width1','nose/nose-width2','nose/nose-width3','nose/nose-point-width','nose/nose-point:up:down','nose/nose-trans:up:down','nose/nose-trans:forward:backward','nose/nose-flaring','nose/nose-hump','nose/nose-base:up:down','nose/nose-curve:concave:convex','nose/nose-nostrils-width',
 'mouth/mouth-trans:up:down','mouth/mouth-trans:forward:backward','mouth/mouth-scale-horiz','mouth/mouth-scale-vert','mouth/mouth-lowerlip-height','chin/chin-width','chin/chin-height','chin/chin-prominent','chin/chin-bones','chin/chin-jaw-drop','chin/chin-prognathism','chin/chin-cleft']
BA,NA,GR=[],[],[]
def jest(p):return os.path.exists(f'{cialo.MH}/targets/{p}.target.gz')
for c_ in cele:
  gw=c_[0]=='*';k=c_.lstrip('*').split(':');bz=k[0];w=[bz] if len(k)==2 and k[1]=='' else ([bz+'-'+q for q in k[1:]] if len(k)>1 else [bz+'-incr',bz+'-decr']);
  for q in w:
    kat,naz=q.split('/');pl=[f'{kat}/{s}-{naz}' for s in'lr'] if gw else [q]
    if not all(map(jest,pl)):print('brak',pl);continue
    d=sum(cialo.cel(p,n) for p in pl);BA.append(cialo.os_(d));NA.append(q if not gw else '*'+q);GR.append(1)
MI=dict(usmiech=.9,policzki_gora=.8,mruz_l=.6,mruz_p=.6,powieka_l=.15,powieka_p=.15,brew_dol_l=.12,brew_dol_p=.1,brew_gora_p=.1,brew_gora_l=.1,usta_otwarte=.05,nos_marszcz=.3,usta_szeroko=.2);MN=list(MI)
B=np.stack(BA+[mim[k] for k in MN])[:,:NC];nk=len(BA);nm=len(MN);gl=np.where((v[:NC,2]>1.46)&(abs(v[:NC,0])<.11))[0]
rz=v[:NC][gl];sro=A([0,-.05,1.58])
def rzut(X,k):
  R=Ro.from_rotvec(k[:3]).as_matrix();q=(X-sro)@R.T;d=k[6];s=np.exp(k[5])*d/(d+q[:,1]);return np.stack([k[3]+q[:,0]*s,k[4]-q[:,2]*s],1)
KAM=dict(A=[0,.0,-.25,140,155,np.log(1000),1.6],B=[0,.2,.35,402,85,np.log(480),3.],C=[0,0,.8,622,45,np.log(300),4.])
KAM={k:A(x,float) for k,x in KAM.items()}
x0=np.concatenate([np.zeros(nk),[MI[k] for k in MN]]+[KAM[u] for u in'ABC']);sig=np.concatenate([np.full(nk,.45),np.full(nm,.35),np.tile([.6,.6,.9,60,60,.6,.5],3)]);lo=np.concatenate([np.zeros(nk+nm),np.full(21,-np.inf)]);hi=np.concatenate([np.full(nk+nm,1.5),np.full(21,np.inf)])
for i in(0,1,2):lo[nk+nm+7*i+6]=.7;hi[nk+nm+7*i+6]=8
extra=np.zeros((NC,3));KON=[]
def bryla(w,idx):return P[idx]+extra[idx]+np.tensordot(w,B[:,idx],1)
WL={k:1. for k in L};WL.update({k:.35 for k in L if k[:2]=='br' and k!='broda'});WL['nos']=.5;WL['broda']=.9;WL['nasada']=.7;[WL.update({'ucho'+s:.45,'platek'+s:.6,'pg'+s:1.8,'pd'+s:1.8,'oz'+s:1.3}) for s in'lp']
# głębokość profilu względem zewnętrznych kącików oczu, w metrach: zdjęcia prawie na wprost jej nie pilnują
GLEB=dict(nos=.050,podst=.032,nasada=.019,warga=.032,broda_z=.028,broda=.027)
def glebokosc(w):
  o=bryla(w,[L['ozl'],L['ozp']])[:,1].mean();return A([o-y-GLEB[k] for k,y in zip(GLEB,bryla(w,[L[k] for k in GLEB])[:,1])])
def wybor(x):
  global KON;KON=[];V=bryla(x[:nk+nm],gl)
  for i,u in enumerate('ABC'):
    q=rzut(V,x[nk+nm+7*i:][:7]);sk=np.exp(x[nk+nm+7*i+5])
    uszy=(abs(rz[:,0])>.079)
    for s,a,b in OBR[u]:
      j=np.where((abs(q[:,1]-b)<.006*sk)&~uszy)[0]
      if len(j):KON.append((u,s,a,b,int(gl[j[np.argmax(s*q[j,0])]])))
def reszty(x,prior=1.):
  w=x[:nk+nm];r=[]
  for i,u in enumerate('ABC'):
    k=x[nk+nm+7*i:][:7];nz=list(UJ[u]);q=rzut(bryla(w,[L[a] for a in nz]),k);sk=np.exp(k[5])/1000;r.append(((q-A([UJ[u][a] for a in nz]))*A([WL[a] for a in nz])[:,None]/sk**.75).ravel());ko=[z for z in KON if z[0]==u]
    if ko:q=rzut(bryla(w,[z[4] for z in ko]),k);r.append((q[:,0]-A([z[2] for z in ko]))/sk**.75*.8)
  r.append(glebokosc(w)*1000*2.);return np.concatenate(r+[prior*.55*(x-x0)/sig])
x=x0.copy()
for krok in range(5):
  wybor(x);s=least_squares(reszty,x,bounds=(lo,hi),max_nfev=14);x=np.clip(s.x,lo+1e-9,hi-1e-9)
def blad(x):
  print('profil mm',dict(zip(GLEB,((glebokosc(x[:nk+nm])+A(list(GLEB.values())))*1000).round(1))))
  for i,u in enumerate('ABC'):
    k=x[nk+nm+7*i:][:7];nz=list(UJ[u]);q=rzut(bryla(x[:nk+nm],[L[a] for a in nz]),k);e=np.linalg.norm(q-A([UJ[u][a] for a in nz]),axis=1)/np.exp(k[5])*1000;print(u,'sr mm %.1f'%e.mean(),'najgorsze',sorted(zip(e.round(1),nz))[-5:],'kat',np.degrees(k[:3]).round(),'skala',np.exp(k[5]).round(),'odl',k[6].round(2))
blad(x)
# --- reszta: gładkie, prawie symetryczne pole przesunięć (proces Gaussa), liczone na wszystkich ujęciach naraz
for runda in range(3):
  wybor(x);w=x[:nk+nm];V=bryla(w,np.arange(NC));Hs,ys,ws=[],[],[];pk=[]
  for i,u in enumerate('ABC'):
    k=x[nk+nm+7*i:][:7];sk=np.exp(k[5])
    for a,c_ in UJ[u].items():pk.append((L[a],k,A(c_,float),sk,WL[a],A([1,1.])))
  for u,s,a,b,j in KON:k=x[nk+nm+7*'ABC'.index(u):][:7];pk.append((j,k,A([a,b],float),np.exp(k[5]),.8,A([1,0.])))
  I=sorted({p[0] for p in pk}|{L[k] for k in GLEB}|{L['ozl'],L['ozp']});m={a:i for i,a in enumerate(I)};X=v[I];r2=lambda a,b:((a[:,None]-b[None])**2).sum(-1);ks=lambda a,b:np.exp(-r2(a,b)/2/.030**2)*.75+np.exp(-r2(a,b)/2/.013**2)*.25;M=A([-1,1,1])
  ng=len(GLEB);J=np.zeros((2*len(pk)+ng,3*len(I)));y=np.zeros(2*len(pk)+ng);R=np.zeros(2*len(pk)+ng);bl_=glebokosc(w)
  for i,k in enumerate(GLEB):h=2*len(pk)+i;J[h,3*m[L[k]]+1]=-1;J[h,3*m[L['ozl']]+1]+=.5;J[h,3*m[L['ozp']]+1]+=.5;y[h]=-bl_[i];R[h]=.002**2
  for i,(j,k,c_,sk,wg,ma) in enumerate(pk):
    p0=rzut(V[[j]],k)[0];y[2*i:2*i+2]=(c_-p0)*ma;R[2*i:2*i+2]=(1.3/wg*(sk/1000)**.75)**2
    for d in range(3):e=np.zeros(3);e[d]=1e-4;J[2*i:2*i+2,3*m[j]+d]=(rzut(V[[j]]+e,k)[0]-p0)/1e-4*ma
  def jadro(Xa,Xb):
    a=.0045**2;K=np.kron(ks(Xa,Xb)*.55,np.diag([1,.35,1]))+np.kron(ks(Xa*M,Xb)*.45,np.diag([-1.,.35,1]));return a*K
  Kx=jadro(X,X);al=np.linalg.solve(J@Kx@J.T+np.diag(R),y)
  d=(jadro(v[:NC][gl],X)@J.T@al).reshape(-1,3);zan=np.clip((v[:NC][gl][:,2]-1.462)/.03,0,1);zan=(zan*zan*(3-2*zan))[:,None];extra[gl]+=d*zan
  s=least_squares(reszty,x,bounds=(lo,hi),max_nfev=6,kwargs=dict(prior=1.5));x=np.clip(s.x,lo+1e-9,hi-1e-9)
print('po polu');blad(x);print('pole max mm',(np.linalg.norm(extra,axis=1).max()*1000).round(1))
w=x[:nk+nm];jeszcze={k:round(float(a),3) for k,a in zip(NA,w) if a>.02};print(jeszcze);print({k:round(float(a),2) for k,a in zip(MN,w[nk:])})
ex=np.zeros((n,3));ex[:NC]=extra
for sl in(slice(14598,14670),slice(14670,14742)):
  c_=v[sl].mean(0);d_=np.linalg.norm(v[:NC]-c_,axis=1);ob_=np.argsort(d_)[:160];ex[sl]=extra[ob_].mean(0)
u_=[L[k] for k in('kacl','kacp','warga','podst')];ex[14742:15128]=extra[u_].mean(0);ex[14992:15128]+=A([0,-.0015,.0045])   # zęby wyżej i bliżej warg
jz=sorted({a for q,h in zip(f,g) if h=='helper-tongue' for a,_ in q});ex[jz]=extra[u_].mean(0)
# pomocnicze siatki (gałki, zęby, język) jadą za najbliższą skórą
np.savez_compressed(WY+'/podobienstwo.npz',ksztalt=(ex+np.tensordot(w[:nk],np.stack(BA),1)).astype(np.float32),pole=ex.astype(np.float32),kamery=x[nk+nm:].reshape(3,7),usmiech=w[nk:],nazwy=MN,punkty=json.dumps(L),wagi=json.dumps(jeszcze))
