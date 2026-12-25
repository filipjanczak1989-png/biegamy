# Wiesław: od siatki anatomicznej do gotowego modelu. Uruchamianie: README.md w tym katalogu.
import sys,os,json,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from PIL import Image
import cialo,foto,malarz as ml
from malarz import gs,gladko,szum,fal
WY=sys.argv[1] if len(sys.argv)>1 else 'wynik';TEX=int(os.environ.get('TEX','2048'));os.makedirs(WY,exist_ok=True)
rng=np.random.default_rng(7);nor=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9);A=np.array
hx=lambda s:A([int(s[i:i+2],16)/255 for i in (1,3,5)],np.float32)
bpy.ops.wm.read_factory_settings(use_empty=True)
v,vt,f,grupy,mim=cialo.zbuduj();NC=13380
CZ=[]   # części modelu
def czesc(naz,mat,P,N,UV,T,J,W,m=None,**k):CZ.append(dict(naz=naz,mat=mat,P=P,N=N,UV=UV,T=A(T),J=J,W=W,m=m or {},**k))
# --- szkielet
R=json.load(open(cialo.MH+'/rigs/standard/rig.game_engine.json'));R=R.get('bones',R);WG=json.load(open(cialo.MH+'/rigs/standard/weights.game_engine.json'))['weights']
KUB=json.load(open(cialo.MH+'/mesh_metadata/basemesh_vertex_groups.json'))
def kub(n):return v[[i for a,b in KUB[n] for i in range(a,b+1)]].mean(0)
KOL=[]
def wejdz(p):
  for k,b in R.items():
    if (b['parent'] or None)==p:KOL.append(k);wejdz(k)
wejdz(None);KI={k:i for i,k in enumerate(KOL)}
KP=A([[0,0,0] if k=='Root' else kub(R[k]['head']['cube_name']) for k in KOL]);KK=A([[0,0,.1] if k=='Root' else kub(R[k]['tail']['cube_name']) for k in KOL])
RODZ=[KI.get(R[k]['parent'],-1) for k in KOL]
WM=np.zeros((len(v),len(KOL)),np.float32)
for k,l in WG.items():
  for i,w in l:WM[i,KI[k]]=w
def czworka(M):
  J=np.argsort(-M,1)[:,:4];W=np.take_along_axis(M,J,1);s=W.sum(1,keepdims=True);W=np.where(s>0,W/np.maximum(s,1e-9),[1,0,0,0]);J=np.where(W>0,J,0);return J.astype(np.uint8),W.astype(np.float32)
def drzewo(P):
  k=KDTree(len(P));[k.insert(p,i) for i,p in enumerate(P)];k.balance();return k
def wagi(P,zrodlo):
  zz=np.asarray(zrodlo);k=drzewo(v[zz]);M=np.zeros((len(P),len(KOL)),np.float32)
  for i,p in enumerate(P):
    r=k.find_n(p,6);w=A([1/(d+.004)**2 for _,_,d in r]);M[i]=(WM[zz[[j for _,j,_ in r]]]*w[:,None]).sum(0)/w.sum()
  return M
def kosc(n,ile):M=np.zeros((ile,len(KOL)),np.float32);M[:,KI[n]]=1;return M
# --- siatki pomocnicze
def troj(ff):return A([t for x in ff for t in ([(x[0],x[i],x[i+1]) for i in range(1,len(x)-1)])])
def normalne(P,T):
  n=np.zeros_like(P);c=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
  for i in range(3):np.add.at(n,T[:,i],c)
  return nor(n)
def ob(n,P,F):
  m=bpy.data.meshes.new(n);m.from_pydata(P.tolist(),[],[list(map(int,x)) for x in F]);m.update();o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o);return o
wsp=lambda o:np.array([x.co[:] for x in o.data.vertices])
def wez(o):return wsp(o),[list(p.vertices) for p in o.data.polygons]
def wybierz(o):
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def uv_auto(P,F):
  # Rozkłada siatkę na wyspy i zwraca wierzchołki rozdzielone na szwach.
  o=ob('uv',P,F);wybierz(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
  U=o.data.uv_layers.active.data;d={};src=[];uv=[];F2=[]
  for p in o.data.polygons:
    q=[]
    for l in p.loop_indices:
      a=o.data.loops[l].vertex_index;u=(round(U[l].uv[0],5),round(1-U[l].uv[1],5));k=(a,u)
      if k not in d:d[k]=len(src);src.append(a);uv.append(u)
      q.append(d[k])
    F2.append(q)
  bpy.data.objects.remove(o);return A(src),A(uv),F2
def cialo_uv(ids):
  d={};src=[];uv=[];F=[]
  for i in ids:
    q=[]
    for a,t in f[i]:
      if (a,t) not in d:d[(a,t)]=len(src);src.append(a);uv.append((vt[t][0],1-vt[t][1]))
      q.append(d[(a,t)])
    F.append(q)
  return A(src),A(uv),troj(F)
fb=[i for i,g in enumerate(grupy) if max(a for a,_ in f[i])<NC];TB=troj([[a for a,_ in f[i]] for i in fb]);NB=normalne(v,TB)
# --- punkty orientacyjne twarzy
oko={s:v[slice(14598,14670) if s=='l' else slice(14670,14742)] for s in 'lp'};OS={s:(o.max(0)+o.min(0))/2 for s,o in oko.items()};OR=np.ptp(oko['l'][:,2])/2*1.20;[OS[s].__setitem__(1,OS[s][1]+OR*.185) for s in OS]
glowa_w=WM[:NC,KI['head']]>.5;sr=np.where(glowa_w&(abs(v[:NC,0])<.004))[0];zo=OS['l'][2]
nos=v[sr[np.argmin(v[sr,1]+(v[sr,2]>zo)*1)]]
MU=mim['usta_otwarte'][:NC];war=sr[(v[sr,2]<nos[2]-.008)&(v[sr,1]<nos[1]+.045)];usta_z=(v[war[MU[war,2]>-.002],2].min()+v[war[MU[war,2]<-.006],2].max())/2
frontg=sr[(abs(v[sr,2]-usta_z)<.008)];usta=A([0,v[frontg,1].min(),usta_z]);brew_z=zo+.026
print('oko',OS['l'],OR,'nos',nos,'usta',usta,'czubek',v[:NC,2].max())
BB=BVHTree.FromPolygons(v[:NC].tolist(),TB.tolist())
# --- twarz, szyja, dłonie
m_=A([[a for a,_ in f[i]] for i in fb]);sz=v[m_].mean(1);rece=['hand','index','middle','ring','pinky','thumb'];wr=WM[:,[i for i,k in enumerate(KOL) if k.split('_')[0] in rece]].sum(1)
szyja_z=KP[KI['neck_01'],2]
gl_f=[i for i,s,q in zip(fb,sz,m_) if s[2]>szyja_z-.075 and abs(s[0])<.125 and wr[q].sum()<.01]
dl_f=[i for i,q in zip(fb,m_) if wr[q].mean()>.22]
S1,U1,T1=cialo_uv(gl_f);S2,U2,T2=cialo_uv(dl_f)
# przepakowanie: twarz dostaje większość tekstury, wnętrze ust i dłonie resztę
def okno(U,k,x0,y0,x1,y1,cel):
  a=U[k].min(0);b=U[k].max(0);s=min((cel[2]-cel[0])/(b[0]-a[0]),(cel[3]-cel[1])/(b[1]-a[1]));U[k]=(U[k]-a)*s+[cel[0],cel[1]]
UO1,UO2=U1.copy(),U2.copy()
uv0=U1.copy();ust=(uv0[:,1]>.855)&(uv0[:,0]>.74);uszyw=(uv0[:,0]<.16)&(uv0[:,1]>.36)&(uv0[:,1]<.46);twarz=(uv0[:,0]>.63)&~ust;szy=~(ust|uszyw|twarz)
okno(U1,twarz,0,0,0,0,(.005,.005,.78,.995));okno(U1,ust,0,0,0,0,(.79,.005,.99,.13));okno(U1,uszyw,0,0,0,0,(.79,.14,.99,.27));okno(U1,szy,0,0,0,0,(.79,.28,.995,.40))
lewa=UO2[:,0]<.555;okno(U2,lewa,0,0,0,0,(.79,.42,.995,.69));okno(U2,~lewa,0,0,0,0,(.79,.71,.995,.98))
UV=np.concatenate([U1,U2]);UO=np.concatenate([UO1,UO2]);SRC=np.concatenate([S1,S2]);TT=np.concatenate([T1,T2+len(S1)])
def skora():
  VS=cialo.PUNKTY['vs'];NS=normalne(VS,TB);at=np.concatenate([v[SRC],NB[SRC],UO,VS[SRC],NS[SRC]],1);X,M=ml.raster(UV,TT,at,TEX);P,N,O=X[...,:3],X[...,3:6],X[...,6:8]
  Xs=ml.rozlej(X[...,8:11],M);Ns=nor(ml.rozlej(X[...,11:14],M));FO=foto.przygotuj();km=foto.oko_kam('A')
  def zdjecie(zn):
    q=foto.rzut(Xs*A([zn,1,1]),'A');nv=(Ns*A([zn,1,1])*nor(km-Xs*A([zn,1,1]))).sum(-1);return q,foto.probka(FO[1],q)*gladko(.12,.42,nv)
  qa,wa=zdjecie(1);qm,wm=zdjecie(-1);wm=wm*(1-wa);wz=np.clip(wa+wm,0,1);wz_=np.maximum(wz,1e-4)[...,None];srd=(FO[0]*FO[3][...,None]).sum((0,1))/FO[3].sum();ZY=A([.755,.535,.47])/srd
  barwa=(foto.probka(FO[0],qa,3)*wa[...,None]+foto.probka(FO[0],qm,3)*wm[...,None])/wz_*ZY;rzezba=(foto.probka(FO[2],qa,3)*wa+foto.probka(FO[2],qm,3)*wm)
  P=ml.rozlej(P,M);O=ml.rozlej(O,M);x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x)
  def maska(n):
    m=np.asarray(Image.open(f'{cialo.MH}/textures/mpfb_{n}.jpg').convert('L'),np.float32)/255;h,w=m.shape;return ml.nd.map_coordinates(m,[(O[...,1]*h).ravel(),(O[...,0]*w).ravel()],order=1,mode='nearest').reshape(x.shape)
  war,paz,wne=maska('lips'),maska('fingernails'),maska('inside-mouth');gl=z>szyja_z-.12;gl&=ax<.13;d=lambda c,s=(1,1,1):np.sqrt((((P-c)/A(s,np.float32))**2).sum(-1));sym=np.stack([ax,y,z],-1);ds=lambda c,s=(1,1,1):np.sqrt((((sym-c)/A(s,np.float32))**2).sum(-1))
  C=np.broadcast_to(A([.72,.50,.43],np.float32),P.shape).copy();mix=lambda C,k,m:C+(hx(k)-C)*np.clip(m,0,1)[...,None]
  C=mix(C,'#c28670',.30+.16*fal(P,.012,3));C=mix(C,'#eac5a9',.22*np.clip(szum(P,.02,9),0,1))
  ol=OS['l'];pol=A([.047,nos[1]+.045,nos[2]+.002])
  C=mix(C,'#b8513f',(.62*gs(ds(pol,(1.25,1.4,1)),.026)+.55*gs(d(nos,(1.1,1,1)),.018)+.25*gs(d(A([0,usta[1]+.01,usta_z-.032])),.02))*gl*(.85+.25*fal(P,.006,5)))
  uch=(ax>v[glowa_w.nonzero()[0],0].max()-.018)&gl;C=mix(C,'#b85a48',uch*.45);C=mix(C,'#a86657',gl*.5*gs(ds(ol+[0,-.01,-.012],(1.5,1,1)),.011));C=mix(C,'#a5574a',gl*.7*gs(ds(ol+[0,-.01,-.003],(1.7,1,.7)),.0085))
  # ogolony zarost: chłodniejszy cień na szczęce
  C=mix(C,'#8f7d78',gl*.30*gladko(usta_z+.02,usta_z-.012,z)*gladko(szyja_z-.0,szyja_z+.02,z)*gladko(.015,-.03,y-nos[1]-.09)*(.8+.3*szum(P,.0012,11)))
  naczy=np.clip(1-abs(szum(P,.0045,13))*5,0,1)*(gs(ds(pol),.022)+.8*gs(d(nos),.014))*gl;C=mix(C,'#a83a34',.28*naczy)
  pl=np.zeros_like(x);r2=np.random.default_rng(5)
  for q in np.concatenate([v[r2.choice(np.where(glowa_w&(v[:NC,2]>zo-.02)&(abs(v[:NC,0])>.045))[0],16)],v[r2.choice(np.where(wr[:NC]>.9)[0],40)]]):pl=np.maximum(pl,r2.uniform(.25,.6)*gladko(1,.55,d(q)/r2.uniform(.0018,.0045)+.12*szum(P,.0015,17)))
  C=mix(C,'#8a5a3c',pl);C=mix(C,'#a9604f',war*.72);C=mix(C,'#7c2f2b',wne*.85*(1-war));C=mix(C,'#d9ab96',paz*.65);C=mix(C,'#b98068',(~gl)*gs(szum(P,.004,21),.35)*.15)
  C*=(1+.045*szum(P,.0009,23)[...,None])
  if cialo.STYL=='stylizowany':barwa=barwa*.35+.65*np.stack([ml.nd.gaussian_filter(barwa[...,i]*wz,TEX/110)/np.maximum(ml.nd.gaussian_filter(wz,TEX/110),1e-3) for i in range(3)],-1);sz_=barwa.mean(-1,keepdims=True);barwa=np.clip(sz_+(barwa-sz_)*1.22+.03,0,1)
  wz=wz*(1-wne)*(gl>0);C=C*(1-wz[...,None])+np.clip(barwa,.1,.97)*wz[...,None]
  H=.00007*szum(P,.0009,25)+.00005*szum(P,.0018,27)
  def rysa(o,szer,gleb,m):
    nonlocal H,C
    k=np.exp(-(o/szer)**2)*m*(1-wz);H=H-gleb*k+gleb*.35*np.exp(-((abs(o)-szer*2)/szer)**2)*m;C=C*(1-.17*k[...,None]*A([.6,1,1]))
  czolo=gl*gladko(brew_z+.006,brew_z+.013,z)*gladko(.062,.04,ax)
  for i in range(5):rysa(z-(brew_z+.012+.0095*i+.0022*np.sin(x*52+i*1.7)-.0035*(ax/.05)**2+.0011*szum(P,.012,30+i)),.00105,.00062,czolo*(.65+.35*np.sin(i*2.1+x*40)))
  kat=ol+[.0175,.006,-.001];dx,dz=ax-kat[0],z-kat[2];ro=np.hypot(np.hypot(dx,dz),(y-kat[1])*.6);th=np.arctan2(dz,np.maximum(dx,1e-5))
  for t in (-.75,-.36,.02,.4,.72):rysa((th-t-.18*np.sin(ro*170+t*3))*ro,.00085,.0005,gl*(dx>0)*gladko(.003,.008,ro)*gladko(.030,.017,ro))
  for k,g_ in((.0118,.0005),(.0165,.00055),(.0215,.0004)):rysa(np.hypot((ax-ol[0])*.72,(z-ol[2]))-k,.0009,g_,gl*(z<ol[2]-.003)*gladko(.024,.014,abs(ax-ol[0]))*(y<ol[1]+.01))
  for s in(-1,1):rysa(x-s*(.0068+.12*(z-brew_z)),.0009,.0006,gl*gs(z-brew_z+.004,.010)*(y<ol[1]))
  for i in range(3):
    lx=.0335+.0105*i-26*(z-usta_z-.012)**2;rysa(ax-lx,.0012,.00055-.0001*i,gl*gladko(-.028,-.006,z-usta_z)*gladko(.034,.018,z-usta_z)*(y<nos[1]+.06))
  for i in range(3):rysa(z-(szyja_z+.012+.017*i+.003*np.sin(x*38+i)),.0014,.0008,gl*(y<.0)*gladko(usta_z-.045,usta_z-.06,z))
  H=H+rzezba*wz*(.004 if cialo.STYL=='stylizowany' else .010)
  H=H-.0009*gladko(.6,.2,paz)*gladko(.02,.25,paz)
  Ro=.56+.05*szum(P,.004,33)-.12*gl*(gs(d(nos),.02)+gs(d(A([0,nos[1]+.02,brew_z+.03]),(1.6,1,1)),.03));Ro=np.where(war>.5,.42,Ro);Ro=np.where(wne>.5,.22,Ro);Ro=np.where(paz>.5,.36,Ro)
  ml.zapisz(WY+'/skora.webp',C);ml.zapisz(WY+'/skora-n.webp',ml.normalna(X[...,:3],N,M,H),q=90);ml.zapisz(WY+'/skora-r.webp',np.stack([Ro*0+1,Ro,Ro*0],-1),TEX//2)
skora()
mf={k:m[S1].astype(np.float32) for k,m in mim.items()}
J,W=czworka(WM[S1]);czesc('glowa','skora',v[S1],NB[S1],U1,T1,J,W,mf)
J,W=czworka(WM[S2]);czesc('dlonie','skora',v[S2],NB[S2],U2,T2,J,W)
# --- oczy: kula z wypukłą rogówką, tęczówka malowana
def oczy():
  n=1024;Y,X=np.mgrid[0:n,0:n]/(n-1)*2-1;r=np.hypot(X,Y);t=np.arctan2(Y,X);Q=np.stack([X,Y,X*0],-1);ri=.222
  C=np.broadcast_to(hx('#d9cfc6'),Q.shape).copy();mix=lambda C,k,m:C+(hx(k)-C)*np.clip(m,0,1)[...,None]
  zy=np.clip(1-abs(szum(Q,.05,41)+.6*np.sin(t*9))*4,0,1);C=mix(C,'#b8574c',.35*zy*gladko(.45,.9,r));C=mix(C,'#d9b7a8',.55*gladko(.5,1,r))
  wl=.5+.5*np.sin(t*70+3*szum(np.stack([np.cos(t),np.sin(t),r*.4],-1),.12,43));te=hx('#4d6675')*(1-wl[...,None])+hx('#7f929b')*wl[...,None];te=te+(hx('#6d5f4a')-te)*(.5*gs(r-ri*.45,ri*.16))[...,None];te=te*(1-.75*gladko(ri*.8,ri*1.0,r))[...,None]
  C=np.where((r<ri)[...,None],te,C);C=C+(np.zeros(3)-C)*(.55*gs(r-ri,.012))[...,None];C=np.where((r<ri*.30)[...,None],hx('#050507'),C)
  ml.zapisz(WY+'/oko.webp',C,512)
  for s in 'lp':
    P,U=[],[];ns,nk=20,32
    for i in range(ns+1):
      a=(i/ns)**1.15*2.0
      for j in range(nk):
        b=2*math.pi*j/nk;q=A([math.sin(a)*math.cos(b),-math.cos(a),math.sin(a)*math.sin(b)]);w=1+.055*math.exp(-(a/.30)**4);P.append(q*OR*w);rr=min(a/1.65,1)*.98;U.append((.5+.5*rr*math.cos(b),.5-.5*rr*math.sin(b)))
    F=[(i*nk+j,(i+1)*nk+j,(i+1)*nk+(j+1)%nk,i*nk+(j+1)%nk) for i in range(ns) for j in range(nk)]
    P=A(P);T=troj([x[::-1] for x in F]);N=normalne(P,T);N=np.where((N*P).sum(1,keepdims=True)<0,-N,N);T=T if (np.cross(P[T[200,1]]-P[T[200,0]],P[T[200,2]]-P[T[200,0]])@P[T[200,0]])>0 else T[:,::-1]
    czesc('oko_'+s,'oko',P,N,A(U),T,None,None,kosc='head',srodek=OS[s])
oczy()
# --- zęby i język: ruch dolnej szczęki odczytany z siatki bazowej
def sztywny(idx,m):
  a=v[idx];b=a+m[idx];ca,cb=a.mean(0),b.mean(0);U,_,V=np.linalg.svd((a-ca).T@(b-cb));D=np.diag([1,1,np.sign(np.linalg.det(V.T@U.T))]);r=V.T@D@U.T;return lambda P:(P-ca)@r.T+cb-P
def zeby():
  P,F,T0=[],[],[]
  for g,znak in((slice(15060,15128),1),(slice(14992,15060),-1)):
    q=v[g];z0=q[:,2].min() if znak>0 else q[:,2].max();fr=q[:,1].min();hw=np.ptp(q[:,0])/2*.93;gl=np.ptp(q[:,1])*.95;n0=len(P)
    # łuk elipsy, 14 zębów, każdy z zaokrąglonym brzegiem i lekką nieregularnością
    luk=lambda th:.0030*math.sin(th)**2
    sz=A([1,1,1,1,.92,.80,1.12,1.12,.80,.92,1,1,1,1]);ka=np.radians(-78+156*np.concatenate([[0],np.cumsum(sz)])/sz.sum())
    for i in range(14):
      a,b=ka[i],ka[i+1];s=.0 if 5<=i<=8 else .0004;w=9.5e-3*(1 if i not in(5,8) else .92)*(1+.04*rng.standard_normal());gor=z0+znak*(w)
      kz=[z0+znak*(s+.0002*rng.standard_normal()),z0+znak*.0016,z0+znak*.005,gor]
      base=len(P)
      for kk,z_ in enumerate(kz):
        for t in np.linspace(.008,.992,7):
          th=a+(b-a)*t;br=.0005*(1-(2*t-1)**4)-.0009*(kk==0);P.append([math.sin(th)*(hw+br),fr+gl*(1-math.cos(th))-br,z_+luk(th)+(znak*.0007*(2*t-1)**4 if kk==0 else 0)])
        for t in np.linspace(.97,.03,3):
          th=a+(b-a)*t;P.append([math.sin(th)*(hw-.0045),fr+gl*(1-math.cos(th))+.0045,z_+luk(th)])
      for kk in range(3):
        for t in range(10):F.append([base+kk*10+t,base+kk*10+(t+1)%10,base+kk*10+10+(t+1)%10,base+kk*10+10+t][::znak])
      F.append([base+t for t in range(10)][::-znak])
    T0+= [znak]*(len(P)-n0);n1=len(P)
    for z_,o in((z0+znak*.0072,.0012),(z0+znak*.0125,.0022),(z0+znak*.017,.0)):
      for th in np.linspace(-1.4,1.4,24):P.append([math.sin(th)*(hw+o),fr+gl*(1-math.cos(th))-o,z_])
    for r in range(2):
      for t in range(23):F.append([n1+r*24+t,n1+r*24+t+1,n1+r*24+25+t,n1+r*24+24+t][::znak])
    T0+=[znak*2]*(len(P)-n1)
  P=A(P);T0=A(T0);T=troj(F);return P,T0,T
Pz,Tz,Tt=zeby()
jz=[i for i,g in enumerate(grupy) if g=='helper-tongue'];Sj=sorted({a for i in jz for a,_ in f[i]});jm={a:i for i,a in enumerate(Sj)};Pj=v[Sj];Tj=troj([[jm[a] for a,_ in f[i]] for i in jz])
mz={}
for k,m in mim.items():
  if abs(m[14992:15128]).max()>2e-5 or abs(m[Sj]).max()>2e-5:
    d=np.zeros_like(Pz);d[Tz>0]=sztywny(slice(15060,15128),m)(Pz[Tz>0]);d[Tz<0]=sztywny(slice(14992,15060),m)(Pz[Tz<0]);mz[k]=np.concatenate([d,m[Sj]]).astype(np.float32)
KZ=np.concatenate([np.where((abs(Tz)==2)[:,None],hx('#a4544f'),hx('#ece4d0')),np.broadcast_to(hx('#a34f4c'),Pj.shape)]);P=np.concatenate([Pz,Pj]);T=np.concatenate([Tt,Tj+len(Pz)]);J,W=czworka(kosc('head',len(P)))
czesc('usta','emalia',P,normalne(P,T),np.zeros((len(P),2)),T,J,W,mz,kolor=KZ)
# --- włosy: pojedyncze pasma zakotwiczone w skórze, więc wąs idzie za mimiką
TG=TB[(glowa_w[TB]).all(1)];cent=v[TG].mean(1);pole=np.linalg.norm(np.cross(v[TG[:,1]]-v[TG[:,0]],v[TG[:,2]]-v[TG[:,0]]),axis=1)
def korzenie(maska,n):
  k=np.where(maska)[0];i=rng.choice(k,n,p=pole[k]/pole[k].sum());a=rng.random((n,2));a=np.where(a.sum(1,keepdims=True)>1,1-a,a);b=np.stack([1-a.sum(1),a[:,0],a[:,1]],1);return TG[i],b
def pasma(naz,tr,ba,kier,dl,szer,seg,jas,odst=.0012,ciez=.0,skret=.12,gest=None):
  P0=(v[tr]*ba[...,None]).sum(1);N0=nor((NB[tr]*ba[...,None]).sum(1));n=len(P0);kier=nor(kier);krok=dl/seg;C=[P0-N0*.0008];d=nor(kier+rng.normal(0,skret,(n,3)))
  for s in range(seg):
    p=C[-1]+d*krok[:,None];ods=odst*(1.0-.25*s/seg)*(.5+rng.random(n))
    for i in range(n):
      q,nn,_,dist=BB.find_nearest(p[i]);q=A(q);nn=A(nn);h=(p[i]-q)@nn
      if h<ods[i]:p[i]+=nn*(ods[i]-h)
    C.append(p);d=nor(d+A([0,0,-ciez])+rng.normal(0,skret*.35,(n,3)))
  C=np.stack(C,1);t=nor(np.gradient(C,axis=1));bok=nor(np.cross(t,N0[:,None]));w=szer*np.power(1-np.linspace(0,1,seg+1),.6)[None,:]*(.75+.5*rng.random((n,1)));w[:,0]*=.8
  L,Pr=C-bok*w[...,None]/2,C+bok*w[...,None]/2;L=L+nor(np.cross(bok,t))*0;V=np.stack([L,Pr],2).reshape(-1,3)
  wyp=nor(N0[:,None]*1.0+t*.0+bok*.0);NN=np.stack([nor(wyp-bok*.55),nor(wyp+bok*.55)],2).reshape(-1,3)
  idx=np.arange(n)[:,None]*(2*(seg+1))+2*np.arange(seg)[None];idx=idx.reshape(-1);T=np.concatenate([np.stack([idx,idx+1,idx+2],1),np.stack([idx+1,idx+3,idx+2],1)])
  kol=(jas[:,None]*(.82+.22*np.linspace(0,1,seg+1))[None])[...,None]*hx('#ffffff');kol=np.repeat(kol[:,:,None],2,2).reshape(-1,3)*A([1,.985,.955])
  pow_=np.repeat(np.arange(n),2*(seg+1));mm={}
  for k,m in mim.items():
    q=(m[tr]*ba[...,None]).sum(1)
    if abs(q).max()>4e-5:mm[k]=q[pow_].astype(np.float32)
  J,W=czworka(kosc('head',len(V)));czesc(naz,'wlos',V,NN,np.zeros((len(V),2)),T,J,W,mm,kolor=np.clip(kol,0,1),pasm=n,seg=seg)
x_,y_,z_=cent.T;Nc=NB[TG].mean(1)
# wąs: od nasady nosa po kąciki, gęsty, opada na wargę
gora=nos[2]-.0125;mw=(z_<gora+.002)&(z_>usta_z+.0035)&(abs(x_)<.036)&(y_<nos[1]+.05)&(z_<gora+.002-(abs(x_)/.036)**2*.006)&(Nc[:,1]<-.1)
tr,ba=korzenie(mw,2300);p0=(v[tr]*ba[...,None]).sum(1);s=p0[:,0]/.034;kr=np.stack([np.sign(s)*((.22+.80*abs(s)**.8)),-.55+.25*abs(s),-.95-.1*abs(s)],1)
pasma('was',tr,ba,kr,(.0175+.0045*abs(s)+.004*rng.random(len(s)))*1.02,.00100,4,np.clip(rng.normal(.86,.08,len(s))-.10*(abs(s)<.2)*0,.42,1),odst=.0042,ciez=.16,skret=.13)
def brwi():
  ol=OS['l'];u=(abs(x_)-(ol[0]-.0215))/.0455;luk=brew_z-.0065+.0075*np.sin(np.clip(u,0,1)*math.pi*.72)-.004*np.clip(u,0,1);return (u>0)&(u<1)&(abs(z_-luk)<.0060*(1-.45*np.clip(u,0,1)))&(y_<ol[1]+.012)
tr,ba=korzenie(brwi(),900);p0=(v[tr]*ba[...,None]).sum(1);u=(abs(p0[:,0])-OS['l'][0]+.0215)/.0455;kr=np.stack([np.sign(p0[:,0])*(.35+.9*u),-.42+0*u,.85-1.25*u],1)
pasma('brwi',tr,ba,kr,.0075+.005*rng.random(len(u))+.0025*u,.00085,3,np.clip(rng.normal(.70,.12,len(u)),.35,1),odst=.002,ciez=.08,skret=.17)
# --- czapka: dzianina, opina czaszkę, wywinięty brzeg
cz=v[glowa_w.nonzero()[0]];SR=A([0,(cz[:,1].min()+.035+cz[:,1].max())/2,brew_z+.018]);ucho=cz[(abs(cz[:,0])>cz[:,0].max()-.012)][:,2].max()
prz,tyl=A([0,cz[:,1].min()+.03,brew_z+.030]),A([0,cz[:,1].max(),ucho-.030]);NP=nor(np.cross(tyl-prz,A([-1.,0,0])));NP=NP if NP[2]>0 else -NP
def promien(k):
  h=BB.ray_cast(Vector(SR+k*.30),Vector(-k));return .30-h[3] if h[0] else .1
def czapka():
  nk,nr=128,26;P,H=[],[]
  Rk=np.zeros((nk,nr+1));TH=np.zeros((nk,nr+1))
  for j in range(nk):
    b=2*math.pi*j/nk;lo,hi=.2,2.6
    for _ in range(22):
      t=(lo+hi)/2;k=A([math.sin(t)*math.sin(b),-math.sin(t)*math.cos(b),math.cos(t)]);
      if (SR+k*promien(k)-prz)@NP>0:lo=t
      else:hi=t
    for i in range(nr+1):
      t=lo*i/nr;k=A([math.sin(t)*math.sin(b),-math.sin(t)*math.cos(b),math.cos(t)]);Rk[j,i]=promien(k);TH[j,i]=t
  Rk=ml.nd.gaussian_filter(Rk,(2.5,1.2),mode=('wrap','nearest'));Rk=np.maximum(Rk,ml.nd.gaussian_filter(Rk,(7,2),mode=('wrap','nearest')))
  prof=[]
  for i in range(nr+1):prof.append((i,.0065+.013*math.exp(-(i/nr/.42)**2)+.0022*math.sin(i*.9)*math.exp(-((i-7)/5)**2),0))
  L=.056;wyw=[(.0,.0095),(-.003,.0125),(-.0015,.0165),(.006,.0188),(.016,.0192),(.028,.0190),(.040,.0186),(.050,.0176),(.0545,.0145),(.053,.0098)]
  for j in range(nk+1):
    jj=j%nk;b=2*math.pi*jj/nk;row=[]
    for i,o,_ in prof:
      t=TH[jj,i];k=A([math.sin(t)*math.sin(b),-math.sin(t)*math.cos(b),math.cos(t)]);row.append(SR+k*(Rk[jj,i]+o)+A([0,.010,.004])*math.exp(-(i/nr/.35)**2))
    e=SR+A([math.sin(TH[jj,-1])*math.sin(b),-math.sin(TH[jj,-1])*math.cos(b),math.cos(TH[jj,-1])])*Rk[jj,-1]
    for h,o in wyw:
      # wzdłuż czaszki w górę od brzegu
      s=h/Rk[jj,-1];t=TH[jj,-1]-s;ii=np.clip(t/TH[jj,-1]*nr,0,nr);r=np.interp(ii,np.arange(nr+1),Rk[jj]);k=A([math.sin(t)*math.sin(b),-math.sin(t)*math.cos(b),math.cos(t)]);row.append(SR+k*(r+o*(1+.0)))
    P.append(row)
  P=A(P);nw=P.shape[1];dl=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2).mean(0))]);uv=np.stack(np.broadcast_arrays((np.arange(nk+1)/nk)[:,None],(dl/dl[-1])[None]),-1).reshape(-1,2);F=[(j*nw+i,j*nw+i+1,(j+1)*nw+i+1,(j+1)*nw+i) for j in range(nk) for i in range(nw-1)];V=P.reshape(-1,3);T=troj(F);N=normalne(V,T)
  N=N.reshape(nk+1,nw,3);N[0]=N[-1]=nor(N[0]+N[-1]);N[:,0]=[0,0,1];N=N.reshape(-1,3)
  if (N*(V-SR)).sum(1).mean()<0:N=-N;T=T[:,::-1];
  S=1024;at=np.concatenate([V,N],1);X,M=ml.raster(uv,T,at,S);Vv,Uu=(np.mgrid[0:S,0:S]+.5)/S;mb=(dl[-1]*Vv);zeb=np.cos(Uu*2*math.pi*132);oczko=np.abs(np.sin(mb/.0042*math.pi+abs(zeb)*1.1))
  cuff=mb>dl[nr+3];H=.0015*np.sign(zeb)*abs(zeb)**.7+.00016*oczko+.00012*szum(X[...,:3],.0015,51);C=np.broadcast_to(hx('#1a1d2f'),(S,S,3)).copy();C*=(.70+.24*(zeb*.5+.5)+.05*oczko+.05*szum(X[...,:3],.002,53))[...,None];C=C*np.where(cuff,1.06,1)[...,None]
  # znak: trzy pochylone kreski, jak na dotychczasowym portrecie
  mid=(dl[nr+4]+dl[-2])/2;xm=(((Uu+.5)%1)-.5)*2*math.pi*.098;ym=-(mb-mid);z=np.zeros((S,S))
  for i in(-1,0,1):
      xs=xm-.026-i*.0088-ym*-.47+.0009*np.sign(ym)*gladko(.0035,.0005,abs(ym));z=np.maximum(z,gladko(.0004,-.0004,np.maximum(abs(xs)-.0017*np.clip(1.25-abs(ym)/.0110,0,1),abs(ym)-.0115)))
  z=ml.nd.gaussian_filter(z,.6);haft=.5+.5*np.sin((xm+ym*.9)/.0011*math.pi);C=C*(1-z[...,None])+hx('#ee6420')*(.84+.18*haft)[...,None]*z[...,None];H=H*(1-z)+z*(.0012+.00018*haft)
  ml.zapisz(WY+'/czapka.webp',C);NC_=X[...,3:]*np.where(cuff,-1,1)[...,None];ml.zapisz(WY+'/czapka-n.webp',ml.normalna(X[...,:3],NC_,M,H),q=90)
  ro=np.arange(len(V))%nw;kop=T.min(1)%nw>=nr+0;Ta=T[~kop];Tb=T[kop];J,W=czworka(kosc('head',len(V)));czesc('czapka','czapka',V,N,uv,Ta,J,W)
  N2=normalne(V,Tb[:,::-1]).reshape(nk+1,nw,3);N2[0]=N2[-1]=nor(N2[0]+N2[-1]);czesc('wywiniecie','czapka',V,N2.reshape(-1,3),uv,Tb[:,::-1],J,W)
czapka()
# --- włosy pod czapką: boki i kark
wk=((cent-prz)@NP);bl=(wk<.012)&(wk>-.058)&(y_>OS['l'][1]+.052)&(abs(x_)>.03)|((wk<.012)&(wk>-.062)&(y_>.05+OS['l'][1]+.03)&(abs(x_)<=.05)&(y_>SR[1]+.02))
uszy=(abs(x_)>.074)&(abs(z_-(ucho-.03))<.036)&(y_>OS['l'][1]+.062)&(y_<OS['l'][1]+.112)
tr,ba=korzenie(bl&~uszy,2600);p0=(v[tr]*ba[...,None]).sum(1);kr=np.stack([p0[:,0]*2,.62+0*p0[:,0],-.95+0*p0[:,0]],1)
pasma('boki',tr,ba,kr,.013+.012*rng.random(len(p0)),.00125,3,np.clip(rng.normal(.68,.11,len(p0)),.35,.95),odst=.0024,ciez=.1,skret=.16)
KAT=os.path.dirname(os.path.abspath(__file__))
exec(open(KAT+'/ubior.py').read())
import pickle
pickle.dump(dict(CZ=CZ,KOL=KOL,KI=KI,KP=KP,RODZ=RODZ,MOR=list(mim),POD=POD,KOLN=KOL_BRZEG),open(WY+'/czesci.pkl','wb'));
if not os.environ.get('POZA'):exec(open(KAT+'/zapis.py').read())
