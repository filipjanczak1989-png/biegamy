# Ubiór klasyczny. Bluza i spodnie układają się w symulacji tkaniny na ciele, więc fałdy są prawdziwe, a nie namalowane.
def podziel(P,F,D=()):
  P=list(P);D=[list(d) for d in D];e={};R=[];G=[]
  def mid(a,b):
    k=(min(a,b),max(a,b))
    if k not in e:
      e[k]=len(P);P.append((P[a]+P[b])/2);[d.append((d[a]+d[b])/2) for d in D]
    return e[k]
  for q in F:
    m=[mid(q[i],q[(i+1)%len(q)]) for i in range(len(q))];c=len(P);P.append(np.mean([P[i] for i in q],0));[d.append(np.mean([d[i] for i in q],0)) for d in D];G.append((m,c))
    for i in range(len(q)):R.append([q[i],m[i],c,m[i-1]])
  return A(P),R,[A(d) for d in D],G
def brzegi(F):
  k={}
  for q in F:
    for i in range(len(q)):a,b=q[i],q[(i+1)%len(q)];k[(a,b)]=1
  n={a:b for (a,b) in k if (b,a) not in k};L=[]
  while n:
    s,b=n.popitem();l=[s]
    while b!=s and b in n:l.append(b);b=n.pop(b)
    L.append(l)
  return L
ft=[[a for a,_ in x] for x,g in zip(f,grupy) if g=='helper-tights'];tn=normalne(v,troj(ft));cale=ob('cialo',v[:NC],[[a for a,_ in f[i]] for i in fb]);cale.modifiers.new('k','COLLISION');cale.collision.thickness_outer=.004;cale.collision.cloth_friction=8
bark=KP[KI['upperarm_l']];nadg=KP[KI['hand_l']];pach=bark[0]-.02;dol_bl=KP[KI['thigh_l'],2]-.028
def wytnij(war,ods,gladz):
  F=[q for q in ft if war(v[q].mean(0))];S=sorted({a for q in F for a in q});m={a:i for i,a in enumerate(S)};F=[[m[a] for a in q] for q in F];P=v[S]+tn[S]*ods(v[S])[:,None];br=brzegi(F);B={a for l in br for a in l};nb=[set() for _ in P]
  for q in F:
    for i in range(4):nb[q[i]]|={q[i-1],q[(i+1)%4]}
  for _ in range(gladz):P=A([P[i] if i in B else P[i]*.45+.55*np.mean(P[list(nb[i])],0) for i in range(len(P))])
  return P,F,br,A(S)
def symuluj(naz,P,F,pin,skurcz,kl,sztyw):
  o=ob(naz,P,F);g=o.vertex_groups.new(name='pin');[g.add([int(i)],float(w),'REPLACE') for i,w in pin.items()]
  c=o.modifiers.new('c','CLOTH');s=c.settings;s.quality=7;s.mass=.28;s.tension_stiffness=s.compression_stiffness=sztyw;s.shear_stiffness=sztyw*.5;s.bending_stiffness=.9;s.tension_damping=s.compression_damping=s.shear_damping=12;s.bending_damping=1;s.vertex_group_mass='pin';s.pin_stiffness=1;s.shrink_min=skurcz;s.air_damping=2;k=c.collision_settings;k.distance_min=.004;k.collision_quality=3;k.use_self_collision=False;c.point_cache.frame_end=kl;S=bpy.context.scene;S.frame_end=kl
  for i in range(1,kl+1):S.frame_set(i)
  e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());R=np.array([x.co[:] for x in e.data.vertices]);o.modifiers.clear();bpy.data.objects.remove(o);return R
def odziez(naz,mat,war,ods,plask,gladz,skurcz,kl,sztyw,S,maluj):
  P0,F0,br,idx=wytnij(war,ods,gladz)
  for l in br:
    for z,sr in plask:
      if abs(P0[l,2].mean()-z)<.05 and abs(P0[l,0]).max()<.30:P0[l,2]=z
  for l in br:   # brzeg na równej płaszczyźnie i bez ząbków
    q=P0[l];o=q.mean(0);nn_=np.linalg.svd(q-o)[2][2];q=q-((q-o)@nn_)[:,None]*nn_;P0[l]=ml.nd.gaussian_filter1d(q,1.6,axis=0,mode='wrap')
  Wg=WM[idx];nn=normalne(v,troj(ft))[idx];P1,F1,(W1,N1),G1=podziel(P0,F0,[Wg,nn]);P2,F2,_,G2=podziel(P1,F1)
  B=A([i for l in brzegi(F2) for i in l]);kd=drzewo(P2[B]);pin={}
  for i,p in enumerate(P2):
    d=kd.find(p)[2]
    if d<.02:pin[i]=max(0,1-d/.02)**.6
  R=symuluj(naz,P2,F2,pin,skurcz,kl,sztyw);print(naz,'przesuniecie',np.linalg.norm(R-P2,axis=1).mean(),len(R));n2=normalne(R,troj(F2));L=R[:len(P1)]
  # niska siatka dostaje lekko wygładzone położenie, fałdy przejmuje mapa normalnych
  src,uv,FU=uv_auto(L,F1);T=troj(FU);uh,ih,FH=[],[],[]
  for q,qu,(m,c) in zip(F1,FU,G2):
    n=len(q);k=len(uh);uu=uv[qu];uh+= list(uu)+[(uu[i]+uu[(i+1)%n])/2 for i in range(n)]+[uu.mean(0)];ih+=list(q)+list(m)+[c]
    for i in range(n):FH.append([k+i,k+n+i,k+2*n,k+n+(i-1)%n])
  uh,ih=A(uh),A(ih);nl=normalne(L,troj(F1));X,M=ml.raster(uv,T,np.concatenate([L[src],nl[src],P1[src],N1[src]],1),S);Xh,Mh=ml.raster(uh,troj(FH),n2[ih],S);Q=ml.rozlej(X,M);C,H,Ro=maluj(Q[...,6:9],nor(Q[...,9:12]),Q[...,:3])
  wn=np.clip(1-.35*np.clip((ml.nd.gaussian_filter(ml.rozlej(Xh,Mh),(S/170,S/170,0))-ml.rozlej(Xh,Mh))[...,2]*1.2,-.2,1),.6,1.05);C=C*wn[...,None]
  ml.zapisz(f'{WY}/{mat}.webp',C);ml.zapisz(f'{WY}/{mat}-n.webp',ml.normalna(X[...,:3],X[...,3:6],M,H,Xh),q=90)
  J,W=czworka(W1[src]);czesc(naz,mat,L[src],nl[src],uv,T,J,W,src=src);return L,F1,W1,nl
GRAN,CIEM,KREM,POM=hx('#1d3055'),hx('#151d33'),hx('#e9e3d4'),hx('#ee6420')
def tkan(P,z):return .00006*szum(P,.0007,z)+.00009*szum(P,.0016,z+1)
def linia(H,C,o,s=.0009,g=.0007):
  k=np.exp(-(o/s)**2);b=np.exp(-((abs(o)-.0035)/.0008)**2)*.35;return H-g*k,C*(1-.35*k-.18*b)[...,None]
def m_bluza(P,N,R):
  x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x);C=np.broadcast_to(GRAN,P.shape).copy()*(1+.05*fal(P,.006,61))[...,None];H=tkan(P,63);Y=np.interp(ax,[.05,bark[0],KP[KI['lowerarm_l'],0],nadg[0]],[bark[1]+.012,bark[1],KP[KI['lowerarm_l'],1],nadg[1]]);o=y-Y;osz=np.interp(ax,[0,bark[0],KP[KI['lowerarm_l'],0],nadg[0]],[bark[2]-.02,bark[2]-.02,KP[KI['lowerarm_l'],2],nadg[2]])
  gora=(z>osz+.004)&(ax>.055);pasy=np.maximum(gladko(.0007,-.0007,abs(o+.0135)-.0058),gladko(.0007,-.0007,abs(o-.0135)-.0058))*gora*gladko(nadg[0]-.035,nadg[0]-.055,ax)
  # jasny karczek: skos przez pierś i plecy
  kr=bark[2]-.045-.30*np.clip(ax-.02,0,.2);tors=ax<bark[0]+.02
  li=gladko(.0006,-.0006,abs(z-kr)-.0085)*tors*(1-pasy)*(z>bark[2]-.16);C=C+(KREM-C)*np.maximum(pasy,li)[...,None]*.96
  for q in(abs(z-kr)-.0098,):H,C=linia(H,C,np.where(tors&(z>bark[2]-.17),q,1))
  przod=(N[...,1]<-.1)&(ax<.16);zab=.5+.5*np.sin(z/.0024*math.pi*2);zm=przod*gladko(.0042,.0034,ax);C=C+(hx('#9aa0a6')*(.5+.6*zab)[...,None]-C)*zm[...,None];H=H+.0011*przod*gladko(.0125,.0105,ax)-.0006*zm*(1-zab);H,C=linia(H,C,np.where(przod,ax-.0115,1),g=.0004)
  # kieszenie i szew boczny
  kz=z-(dol_bl+.085+1.15*(.155-ax));H,C=linia(H,C,np.where(przod&(ax>.105)&(ax<.165)&(z<dol_bl+.17),kz*.65,1),s=.0013,g=.0012)
  zx,zz=x-.078,z-(bark[2]-.115)
  for i in(-1,0,1):
    q=gladko(.0005,-.0005,np.maximum(abs(zx-i*.0098-zz*.42)-.0029,abs(zz)-.0095))*przod;C=C+(POM-C)*q[...,None];H=H+.0004*q
  H,C=linia(H,C,np.where(gora|(ax>pach),(ax-pach-.012)+.10*(z-bark[2])+.0,1)*(ax<bark[0]+.08)+(ax>=bark[0]+.08)*1.,g=.0006);return C,H,None
def m_spodnie(P,N,R):
  x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x);C=np.broadcast_to(CIEM,P.shape).copy()*(1+.05*fal(P,.006,71))[...,None];H=tkan(P,73);zk=[KP[KI['foot_l'],2],KP[KI['calf_l'],2],KP[KI['thigh_l'],2],1.2];Y=np.interp(z,zk,[KP[KI['foot_l'],1]-.01,KP[KI['calf_l'],1]+.005,KP[KI['thigh_l'],1]+.01,KP[KI['thigh_l'],1]+.01]);o=y-Y
  b=(N[...,0]*np.sign(x)>.35)*gladko(.0007,-.0007,abs(o)-.0062);C=C+(KREM-C)*b[...,None]*.95;H,C=linia(H,C,np.where(N[...,0]*np.sign(x)>.35,abs(o)-.0078,1),g=.0005);xn=np.interp(z,zk,[KP[KI['foot_l'],0],KP[KI['calf_l'],0],KP[KI['thigh_l'],0],.09]);H=H+.0009*np.exp(-((ax-xn)/.0028)**2)*(z<.8);return C,H,None
reka=lambda c:abs(c[0])>.21 and c[2]>dol_bl
LB,FBl,WBl,NBl=odziez('bluza','bluza',lambda c:c[2]>dol_bl and c[2]<szyja_z-.012+.25*abs(c[0]) if abs(c[0])<.12 else c[2]>dol_bl,lambda p:np.where(abs(p[:,0])>.25,.014,.021),[(dol_bl,0)],5,-.075,46,9,TEX,m_bluza)
LS,FS,WS,NS=odziez('spodnie','spodnie',lambda c:c[2]<dol_bl+.05 and c[2]>.085 and not reka(c),lambda p:.003+.017*gladko(dol_bl-.02,.45,p[:,2]),[(dol_bl+.045,0),(.085,0)],4,-.07,42,9,TEX//2,m_spodnie)
# ściągacze: mankiety, dół bluzy, nogawki i stójka
def sciagacz(naz,P,F,WW,l,kier,dl,wyb,grub,kol,rz=9,obr=None,stoj=False):
  n=len(l);Q=P[l];o=Q.mean(0);kier=nor(A(kier,float));Q=ml.nd.gaussian_filter1d(Q,1.2,axis=0,mode='wrap');e=Q-o;e=e-(e@kier)[:,None]*kier;e=nor(e);obw=np.linalg.norm(np.roll(Q,-1,0)-Q,axis=1).sum();rzedy=[]
  for i in range(rz+1):
    t=i/rz;rzedy.append(Q+kier*(dl*t-.004*(i==0))+e*(wyb*math.sin(math.pi*min(t*1.1,1))-.002*(i==0)))
  kon=rzedy[-1];rzedy+= [kon+kier*.0025-e*grub*.5,kon-e*grub,kon-kier*dl*.75-e*grub]
  rzedy=A(rzedy);m=len(rzedy);V=np.concatenate([rzedy,rzedy[:,:1]],1).reshape(-1,3);uu=np.arange(n+1)/n*round(obw/.048);vv=np.concatenate([np.linspace(0,dl/.048,rz+1),[dl/.048+.05,dl/.048+.1,dl/.048+.9]]);UVs=np.stack([np.tile(uu,m),np.repeat(vv,n+1)],1);FF=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m-1) for j in range(n)];T=troj(FF);N=normalne(V,T);s=np.sign((N[(n+1)*3:(n+1)*4]*np.concatenate([e,e[:1]])).sum());
  if s<0:N=-N;T=T[:,::-1]
  N=N.reshape(m,n+1,3);N[:,0]=N[:,-1]=nor(N[:,0]+N[:,-1]);N=N.reshape(-1,3);K=np.broadcast_to(kol,V.shape).copy()
  if obr is not None:K[(rz-2)*(n+1):(rz+2)*(n+1)]=obr
  if naz.startswith('mankiet'):WW=np.tile(WW[l].mean(0),(len(WW),1))
  Ws=np.tile(np.concatenate([WW[l],WW[l][:1]]),(m,1));
  if stoj:
    t=np.clip(np.repeat(np.concatenate([np.arange(rz+1)/rz,[1,1,.3]]),n+1),0,1)[:,None];Ws=Ws*(1-.35*t);Ws[:,KI['neck_01']]+=.35*t[:,0]
  J,W=czworka(Ws);czesc(naz,'sciagacz',V,N,UVs,T,J,W,kolor=K);return V
def wyrownaj(L,F,zasieg,razy):   # przy szwie ze ściągaczem tkanina jest napięta, bez strzępków po symulacji
  nb=[set() for _ in L];[nb[q[i]].update((q[i-1],q[(i+1)%len(q)])) for q in F for i in range(len(q))];B=[i for l in brzegi(F) for i in l];kd=drzewo(L[B]);d=A([kd.find(p)[2] for p in L]);w=gladko(zasieg,zasieg*.35,d)[:,None]*.6;mx=max(map(len,nb));I=A([list(n)+[i]*(mx-len(n)) for i,n in enumerate(nb)]);k=A([len(n) for n in nb])[:,None];L=L.copy()
  for _ in range(razy):L=L*(1-w)+w*(L[I].sum(1)-L*(mx-k))/k
  return L
LB=wyrownaj(LB,FBl,.055,14);LS=wyrownaj(LS,FS,.04,10)
for l in brzegi(FBl):   # koniec rękawa rusza się razem z mankietem, więc nadgarstek nie otwiera szpary
  o=LB[l].mean(0)
  if abs(o[0])>.3:
    kk=gladko(.055,.012,np.linalg.norm(LB-LB[l][np.argmin(np.linalg.norm(LB[:,None]-LB[l][None],axis=2),1)],axis=1))[:,None]*(LB[:,:1]*o[0]>0);WBl=WBl*(1-kk)+WBl[l].mean(0)*kk;osk=nor(KP[KI['hand_l' if o[0]>0 else 'hand_r']]-KP[KI['lowerarm_l' if o[0]>0 else 'lowerarm_r']]);r_=LB-o;r_=r_-(r_@osk)[:,None]*osk;LB=LB-r_*.20*kk
CZ_b=[c for c in CZ if c['naz']=='bluza'][0];bi=CZ_b['src'];CZ_b['P']=LB[bi];CZ_b['J'],CZ_b['W']=czworka(WBl[bi])
CZ_s=[c for c in CZ if c['naz']=='spodnie'][0];CZ_s['P']=LS[CZ_s['src']]
for l in brzegi(FBl):
  c=LB[l].mean(0)
  if abs(c[0])>.3:s=int(np.sign(c[0]));k=KP[KI['hand_l' if s>0 else 'hand_r']]-KP[KI['lowerarm_l' if s>0 else 'lowerarm_r']];sciagacz('mankiet_'+('l' if s>0 else 'p'),LB,FBl,WBl,l,k,.030,.005,.004,CIEM)
  elif c[2]>1.2:Vst=sciagacz('stojka',LB,FBl,WBl,l,(0,-.16,1),.036,.001,.004,CIEM,obr=KREM,stoj=True);LSt=l
  else:sciagacz('dol_bluzy',LB,FBl,WBl,l,(0,0,-1),.058,.004,.004,CIEM)
for l in brzegi(FS):
  if LS[l,2].mean()<.3:sciagacz('sciagacz_'+('l' if LS[l,0].mean()>0 else 'p'),LS,FS,WS,l,(0,0,-1),.030,.005,.004,CIEM)
def t_sciagacz():
  S=256;V_,U_=np.mgrid[0:S,0:S]/S;z=np.cos(U_*2*math.pi*12);H=.0008*np.sign(z)*abs(z)**.6;C=np.repeat((.66+.32*(z*.5+.5)+.03*np.random.default_rng(3).standard_normal((S,S)))[...,None],3,2);ml.zapisz(WY+'/sciagacz.webp',C);px=.048/S;g=lambda A,a:(np.roll(A,-1,a)-np.roll(A,1,a))/2/px;n=nor(np.stack([-g(H,1),g(H,0),H*0+1],2));ml.zapisz(WY+'/sciagacz-n.webp',n*.5+.5)
t_sciagacz()
# --- buty: cholewka z ciała stopy, osobna gumowa podeszwa
POD=.024
def but(s,z):
  st=[[a for a,_ in f[i]] for i in fb];w=WM[:NC,KI['foot_'+z]]+WM[:NC,KI['ball_'+z]]+(v[:NC,2]<.13)*(v[:NC,0]*s>0)*1.;Fk=[q for q in st if w[q].min()>.45 and v[q,2].max()<.135];S_=sorted({a for q in Fk for a in q});m={a:i for i,a in enumerate(S_)};o=ob('but',v[S_]+NB[S_]*.0065,[[m[a] for a in q] for q in Fk]);wybierz(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.fill_holes(sides=0);bpy.ops.object.mode_set(mode='OBJECT')
  r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.0062;q=o.modifiers.new('s','SMOOTH');q.iterations=14;q.factor=.6;bpy.ops.object.modifier_apply(modifier='r');bpy.ops.object.modifier_apply(modifier='s');P,F=wez(o);bpy.data.objects.remove(o)
  N=normalne(P,troj(F));P=P+N*.0045;P[:,2]=np.maximum(P[:,2],-.004);szc=.080+.014*gladko(-.02,.06,P[:,1]-KP[KI['foot_'+z],1]);P[:,2]=np.minimum(P[:,2],szc);src,uv,FU=uv_auto(P,F);T=troj(FU);N=normalne(P,troj(F));T2=T
  S=512;X,M=ml.raster(uv,T,np.concatenate([P[src],N[src]],1),S);Q=ml.rozlej(X,M)[...,:3];y0,y1=P[:,1].min(),P[:,1].max();t=(Q[...,1]-y0)/(y1-y0);h=Q[...,2];C=np.broadcast_to(hx('#dfe0dd'),Q.shape).copy();mix=lambda C,k,m:C+(k-C)*np.clip(m,0,1)[...,None]
  sia=.5+.5*np.sin(Q[...,1]/.0022*math.pi)*np.sin(h/.0022*math.pi);C*=(.9+.12*sia)[...,None];nos_=gladko(.24,.20,t+h*1.6);C=mix(C,CIEM*1.25,np.maximum(nos_*0,gladko(.70,.74,t-h*1.2+.05)));C=mix(C,CIEM*1.25,gladko(.018,.014,h));bok=(abs(Q[...,0]-(P[:,0].max()+P[:,0].min())/2)>.022)
  for i in range(3):C=mix(C,POM,bok*gladko(.004,-.004,abs(t-.50-.065*i+(h-.045)*2.6)*(y1-y0)-.0048)*gladko(.018,.022,h)*gladko(.082,.076,h))
  ml.zapisz(f'{WY}/but_{z}.webp',C);ml.zapisz(f'{WY}/but_{z}-n.webp',ml.normalna(X[...,:3],X[...,3:],M,.0003*sia+.0006*nos_));Mw=wagi(P,np.where(v[:NC,2]<.3)[0]);J,W=czworka(Mw[src]);czesc('but_'+z,'but_'+z,P[src],N[src],uv,T,J,W)
  # podeszwa
  c=A([(P[:,0].max()+P[:,0].min())/2,(y0+y1)/2]);lo=P[P[:,2]<.035];n=56;e=[]
  for j in range(n):
    b=2*math.pi*j/n;d=A([math.sin(b),-math.cos(b)]);
    e.append((((lo[:,:2]-c)@d).max(),d))
  hull=[];
  for j in range(n):
    b=2*math.pi*j/n;d=A([math.sin(b)*.42,-math.cos(b)]);d/=np.linalg.norm(d);r=min(h_/max(d@dd,1e-6) for h_,dd in e if d@dd>.05);hull.append(c+d*r)
  hull=A(hull);k=nor(hull-c);prof=[(.0,-POD*0-.024,-.010),(.0,-.024,.0),(.0,-.020,.0045),(.0,-.010,.0052),(.0,.002,.0048),(.0,.010,.0035),(.0,.013,.0)];V=[]
  for _,zz,off in prof:
    pie=gladko(y0+.16,y1,hull[:,1]);pal=gladko(y0+.05,y0,hull[:,1]);V.append(np.concatenate([hull+k*off,(zz+(.006*pie if zz>-.015 else 0)+pal*(.010 if zz<-.015 else .007))[:,None]],1))
  V.append(np.concatenate([hull*.0+c,np.full((n,1),-.023)],1));V=A([V[-1]]+V[:-1]);m_=len(V);VV=np.concatenate([V,V[:,:1]],1).reshape(-1,3);FF=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m_-1) for j in range(n)];T=troj(FF);N=normalne(VV,T)
  if (N[(n+1)*4:(n+1)*5,:2]*np.concatenate([k,k[:1]])).sum()<0:N=-N;T=T[:,::-1]
  KO=np.broadcast_to(hx('#f1efe8'),VV.shape).copy();KO[:(n+1)*3]=hx('#3a3f49');J,W=czworka(wagi(VV,np.where(v[:NC,2]<.12)[0]));czesc('podeszwa_'+z,'guma',VV,N,np.zeros((len(VV),2)),T,J,W,kolor=KO)
  # sznurówki
  bv=BVHTree.FromPolygons(P.tolist(),troj(F).tolist())
  for i in range(5):
    yy=y0+.105+.0155*i;pp=[]
    for t in np.linspace(-1,1,9):
      h=bv.ray_cast(Vector((c[0]+t*.021,yy+.0035*t*(-1)**i,.2)),Vector((0,0,-1)));pp.append(A(h[0])+[0,0,.0012+.0016*(1-t*t)])
    rura('sznur_%s%d'%(z,i),pp,.0021,hx('#f3f1ea'),np.where(v[:NC,2]<.14)[0],zam=False)
def rura(naz,pp,r,kol,zrod,zam=False,n=6,M=None,mat='guma'):
  pp=A(pp);t=nor(np.gradient(pp,axis=0));u=nor(np.cross(t,A([.3,.2,1.])));w=np.cross(t,u);V=[];N=[]
  for j in range(n+1):
    a=2*math.pi*j/n;d=u*math.cos(a)+w*math.sin(a);V.append(pp+d*r);N.append(d)
  V=A(V);N=A(N);m=len(pp);FF=[(j*m+i,j*m+i+1,(j+1)*m+i+1,(j+1)*m+i) for j in range(n) for i in range(m-1)];V=V.reshape(-1,3);N=N.reshape(-1,3);T=troj(FF)
  if (np.cross(V[T[0,1]]-V[T[0,0]],V[T[0,2]]-V[T[0,0]])@N[T[0,0]])<0:T=T[:,::-1]
  Mw=wagi(V,zrod) if M is None else np.tile(M,(n+1,1));J,W=czworka(Mw);czesc(naz,mat,V,N,np.zeros((len(V),2)),T,J,W,kolor=np.broadcast_to(kol,V.shape).copy())
but(1,'l');but(-1,'r')
# --- stoper na sznurku: własna kość, żeby kołysał się przy ruchu
BL=BVHTree.FromPolygons(LB.tolist(),troj(FBl).tolist());prz_=lambda x,z:BL.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))[0][1]
zz=bark[2]-.05;zs=bark[2]-.165;pv=A([0,prz_(0,zz)-.012,zz]);KOL.append('stoper');KI['stoper']=len(KOL)-1;RODZ.append(KI['spine_03']);KP=np.concatenate([KP,[pv]]);KK=np.concatenate([KK,[pv-[0,0,.1]]]);WM=np.concatenate([WM,np.zeros((len(v),1),np.float32)],1)
for c_ in CZ:pass
st=Vst.reshape(-1,len(LSt)+1,3)[2][:-1];os_s=st.mean(0);yw=prz_(0,zs)-.0165;P_=[]
for t in np.linspace(-1,1,61):
  a=t*math.pi*.80;d=A([math.sin(a),math.cos(a)*1.0,0]);r=max((st-os_s)@d)*1.0+.003;P_.append(os_s+d*r+A([0,0,.004+.010*math.cos(a)]))
def zwis(p):
  L_=[]
  for t in np.linspace(0,1,16)[1:]:
    x=p[0]*(1-t)**1.15;z=p[2]+(zs+.036-p[2])*t;L_.append(A([x,min(prz_(x,z)-.0045,p[1]*(1-t)+(yw+.004)*t) if t<.93 else yw+.004,z]))
  return L_
sc=ml.nd.gaussian_filter1d(A(zwis(P_[0])[::-1]+P_+zwis(P_[-1])),2.2,axis=0,mode='nearest');sc=[p if abs(p[0])<.05 or p[1]>os_s[1]-.06 else p for p in sc];tors=np.where((WM[:NC,KI['spine_03']]+WM[:NC,KI['neck_01']]+WM[:NC,KI['spine_02']])>.6)[0];Ms=wagi(A(sc),tors);q=gladko(zz+.02,zs+.03,A(sc)[:,2])[:,None];Ms=Ms*(1-q);Ms[:,KI['stoper']]+=q[:,0]
rura('sznurek','%s'%'' or sc,.0019,hx('#ee6420'),None,M=Ms)
def stoper():
  n=40;prof=[(0,.0065),(.0225,.0065),(.0245,.0052),(.0258,.002),(.0258,-.003),(.0245,-.0062),(.0232,-.0072),(.0222,-.0066)];V,UVs,FF=[],[],[]
  for r,h in prof:
    for j in range(n+1):a=2*math.pi*j/n;V.append([r*math.sin(a),h,r*math.cos(a)]);UVs.append((0,0))
  m=len(prof);FF=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m-1) for j in range(n)];c=A([0,yw,zs]);V=A(V);T=troj(FF);N=normalne(V,T)
  if (N[(n+1)*3:(n+1)*4]*V[(n+1)*3:(n+1)*4]).sum()<0:N=-N;T=T[:,::-1]
  J,W=czworka(kosc('stoper',len(V)));czesc('stoper','metal',V+c,N,A(UVs),T,J,W,kolor=np.broadcast_to(hx('#c9ccd0'),V.shape).copy())
  V=[[0,-.0066,0]]+[[.0224*math.sin(2*math.pi*j/n),-.0066,.0224*math.cos(2*math.pi*j/n)] for j in range(n)];U=[(.5,.5)]+[(.5+.5*math.sin(2*math.pi*j/n),.5-.5*math.cos(2*math.pi*j/n)) for j in range(n)];T=A([(0,1+j,1+(j+1)%n) for j in range(n)]);J,W=czworka(kosc('stoper',len(V)));V=A(V);N=np.tile([0,-1.,0],(len(V),1));T=T if np.cross(V[T[0,1]]-V[0],V[T[0,2]]-V[0])[1]<0 else T[:,::-1];czesc('tarcza','tarcza',V+c,N,A(U),T,J,W)
  def walec(naz,p,r,h,kol):
    k=16;R_=[(0,h),(r*.9,h),(r,h*.85),(r,0)];V=A([[a*math.sin(2*math.pi*j/k),a*math.cos(2*math.pi*j/k),b] for a,b in R_ for j in range(k+1)]);T=troj([(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(3) for j in range(k)]);N=normalne(V,T)
    if N[0,2]<0 or (N[(k+1)*2+3,:2]@V[(k+1)*2+3,:2])<0:N=-N;T=T[:,::-1]
    J,W=czworka(kosc('stoper',len(V)));czesc(naz,'metal',V+p,N,np.zeros((len(V),2)),T,J,W,kolor=np.broadcast_to(kol,V.shape).copy())
  walec('koronka',c+[0,0,.0245],.0042,.0085,hx('#c9ccd0'));walec('guzik',c+[.0155,0,.0195],.003,.0055,POM)
  a=np.linspace(0,2*math.pi,17);rura('uszko',np.stack([.0055*np.sin(a),a*0+yw+.001,zs+.0355+.0055*np.cos(a)],1),.0011,hx('#c9ccd0'),None,M=kosc('stoper',17),mat='metal')
  from PIL import ImageDraw,ImageFont
  S=512;im=Image.new('RGB',(S,S),'#f4f1e6');d=ImageDraw.Draw(im);k=S/2
  for i in range(60):
    a=math.radians(i*6);r0=.86 if i%5 else .78;d.line([k+k*r0*math.sin(a),k-k*r0*math.cos(a),k+k*.93*math.sin(a),k-k*.93*math.cos(a)],fill='#15181d',width=3 if i%5 else 7)
  F_=ImageFont.truetype(bpy.utils.resource_path('LOCAL')+'/datafiles/fonts/Inter.woff2',50)
  for i in range(12):a=math.radians(i*30);d.text((k+k*.63*math.sin(a),k-k*.63*math.cos(a)),str(i*5 or 60),fill='#15181d',font=F_,anchor='mm')
  a=math.radians(48);d.line([k-k*.16*math.sin(a),k+k*.16*math.cos(a),k+k*.8*math.sin(a),k-k*.8*math.cos(a)],fill='#e8561e',width=9);d.ellipse([k-14,k-14,k+14,k+14],fill='#15181d');im.save(WY+'/tarcza.webp',quality=90)
stoper()
