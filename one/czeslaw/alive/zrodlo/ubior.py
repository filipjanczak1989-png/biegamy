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
KP0=KP.copy();VP=[v[:NC]]
def wyrownaj_kier(a,b):
  a,b=nor(a),nor(b);w=np.cross(a,b);c=a@b;K=A([[0,-w[2],w[1]],[w[2],0,-w[0]],[-w[1],w[0],0]]);return np.eye(3)+K+K@K/(1+c)
def obrot(o,k):o=nor(o);K=A([[0,-o[2],o[1]],[o[2],0,-o[0]],[-o[1],o[0],0]]);return np.eye(3)+math.sin(k)*K+(1-math.cos(k))*K@K
def stawy(t,naz):
  # poza opisana kierunkami kości ramion, reszta dziedziczy
  G=[np.eye(3) for _ in KOL];Pn=KP0.copy();PZ=dict(luz=dict(l=((.20,.05,-1),(.02,-.30,-1),.45),r=((-.20,.07,-1),(-.02,-.24,-1),.45)),macha=dict(l=((.20,.05,-1),(.10,-.26,-1),.30),r=((-.62,-.22,-1),(-.10,-.62,1),.06)),stoper=dict(l=((.20,.05,-1),(.10,-.26,-1),.30),r=((-.26,-.10,-1),(.45,-1,.42),.55)))[naz]
  for i,k in enumerate(KOL):
    p=RODZ[i]
    if p>=0:G[i]=G[p];Pn[i]=Pn[p]+G[p]@(KP0[i]-KP0[p])
    s=k[-1]
    if s in'lr' and k[:-2]=='thigh':
      r0=nor(KP0[KI['foot_'+s]]-KP0[i]);zs=1 if s=='l' else -1;cel_=nor(A([zs*(.035 if s=='l' else .055),r0[1]-(.02 if s=='l' else -.02),-1]));G[i]=wyrownaj_kier(r0,nor((1-t)*r0+t*cel_))
    if k[:-2]=='foot':G[i]=np.eye(3)
    if s in'lr' and k[-2]=='_' and k[:-2] not in('thigh','calf','foot','ball'):
      a,b,zg=PZ[s];kk=lambda x,y:KP0[KI[y+'_'+s]]-KP0[KI[x+'_'+s]];n_=k[:-2]
      if n_ in('upperarm','lowerarm'):
        r0=nor(kk('upperarm','lowerarm') if n_=='upperarm' else kk('lowerarm','hand'));cel_=nor((1-t)*r0+t*nor(A(a if n_=='upperarm' else b,float)));G[i]=wyrownaj_kier(G[p]@r0,cel_)@G[p]
        if n_=='lowerarm' and naz=='macha' and s=='r':   # wnętrze dłoni do widza, kciuk od strony głowy
          kn=G[i]@(KP0[KI['index_01_r']]-KP0[KI['pinky_01_r']]);kn=nor(kn-cel_*(kn@cel_));ce=A([1.,.12,0]);ce=nor(ce-cel_*(ce@cel_));SKR=math.atan2(np.cross(kn,ce)@cel_,kn@ce);G[i]=obrot(cel_,t*SKR*.6)@G[i]
          if t==1.:print('skret dloni st',round(math.degrees(SKR)))
      elif n_=='hand' and naz=='macha' and s=='r':G[i]=obrot(nor(G[p]@(KP0[i]-KP0[p])),t*SKR*.4)@G[p]
      elif n_.split('_')[0] in('index','middle','ring','pinky'):
        os__=G[p]@nor(KP0[KI['index_01_'+s]]-KP0[KI['pinky_01_'+s]])*(1 if s=='l' else -1);G[i]=obrot(os__,-t*zg*(1 if n_[-1]!='1' else .8)*(1+.12*'index middle ring pinky'.split().index(n_.split('_')[0])))@G[p]
  return G,Pn
def poz(X,W_,GP):
  G,Pn=GP;R=np.zeros_like(X)
  for i in np.where(W_.max(0)>1e-4)[0]:R+=W_[:,i:i+1]*((X-KP0[i])@G[i].T+Pn[i])
  s=W_.sum(1,keepdims=True);return R/np.maximum(s,1e-6)
def poz_n(N,W_,GP):return nor(sum(W_[:,i:i+1]*(N@GP[0][i].T) for i in np.where(W_.max(0)>1e-4)[0]))
POZA=os.environ.get('POZA');KLU=[stawy(t,POZA) for t in(.33,.66,1.)] if POZA else []
def klucze(o,X,W_):
  if not POZA:return
  o.shape_key_add(name='b')
  for i,GP in enumerate(KLU):
    k=o.shape_key_add(name=f'p{i}');k.data.foreach_set('co',poz(X,W_,GP).astype(np.float32).ravel());g=1+11*(i+1)
    for fr,w in((g-11,0),(g,1),(g+11,0 if i<2 else 1)):k.value=w;k.keyframe_insert('value',frame=fr)
klucze(cale,v[:NC],WM[:NC])
def wytnij(war,ods,gladz):
  F=[q for q in ft if war(v[q].mean(0))];S=sorted({a for q in F for a in q});m={a:i for i,a in enumerate(S)};F=[[m[a] for a in q] for q in F];P=v[S]+tn[S]*ods(v[S])[:,None];br=brzegi(F);B={a for l in br for a in l};nb=[set() for _ in P]
  for q in F:
    for i in range(4):nb[q[i]]|={q[i-1],q[(i+1)%4]}
  for _ in range(gladz):P=A([P[i] if i in B else P[i]*.45+.55*np.mean(P[list(nb[i])],0) for i in range(len(P))])
  return P,F,br,A(S)
def symuluj(naz,P,F,pin,skurcz,kl,sztyw,Wp=None):
  o=ob(naz,P,F);klucze(o,P,Wp);kl=kl+(26 if POZA else 0);g=o.vertex_groups.new(name='pin');[g.add([int(i)],float(w),'REPLACE') for i,w in pin.items()]
  c=o.modifiers.new('c','CLOTH');s=c.settings;s.quality=7;s.mass=.28;s.tension_stiffness=s.compression_stiffness=sztyw;s.shear_stiffness=sztyw*.5;s.bending_stiffness=.9;s.tension_damping=s.compression_damping=s.shear_damping=12;s.bending_damping=1;s.vertex_group_mass='pin';s.pin_stiffness=1;s.shrink_min=skurcz;s.air_damping=2;k=c.collision_settings;k.distance_min=.004;k.collision_quality=3;k.use_self_collision=False;c.point_cache.frame_end=kl;S=bpy.context.scene;S.frame_end=kl
  for i in range(1,kl+1):S.frame_set(i)
  e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());R=np.array([x.co[:] for x in e.data.vertices]);o.modifiers.clear();o.shape_key_clear() if POZA else 0;bpy.data.objects.remove(o);return R
def odziez(naz,mat,war,ods,plask,gladz,skurcz,kl,sztyw,S,maluj):
  P0,F0,br,idx=wytnij(war,ods,gladz)
  for l in br:
    for z,sr in plask:
      if abs(P0[l,2].mean()-z)<.05 and abs(P0[l,0]).max()<.30:P0[l,2]=z
  for l in br:   # brzeg na równej płaszczyźnie i bez ząbków
    q=P0[l];o=q.mean(0);nn_=np.linalg.svd(q-o)[2][2];q=q-((q-o)@nn_)[:,None]*nn_;P0[l]=ml.nd.gaussian_filter1d(q,1.6,axis=0,mode='wrap')
  Wg=WM[idx];nn=normalne(v,troj(ft))[idx];P1,F1,(W1,N1),G1=podziel(P0,F0,[Wg,nn]);P2,F2,(W2,),G2=podziel(P1,F1,[W1])
  B=A([i for l in brzegi(F2) for i in l]);kd=drzewo(P2[B]);pin={}
  for i,p in enumerate(P2):
    d=kd.find(p)[2]
    if d<.02:pin[i]=max(0,1-d/.02)**.6
  R=symuluj(naz,P2,F2,pin,skurcz,kl,sztyw,W2);print(naz,'przesuniecie',np.linalg.norm(R-P2,axis=1).mean(),len(R));n2=normalne(R,troj(F2));L=R[:len(P1)]
  # niska siatka dostaje lekko wygładzone położenie, fałdy przejmuje mapa normalnych
  src,uv,FU=uv_auto(L,F1);T=troj(FU);uh,ih,FH=[],[],[]
  for q,qu,(m,c) in zip(F1,FU,G2):
    n=len(q);k=len(uh);uu=uv[qu];uh+= list(uu)+[(uu[i]+uu[(i+1)%n])/2 for i in range(n)]+[uu.mean(0)];ih+=list(q)+list(m)+[c]
    for i in range(n):FH.append([k+i,k+n+i,k+2*n,k+n+(i-1)%n])
  uh,ih=A(uh),A(ih);nl=normalne(L,troj(F1));X,M=ml.raster(uv,T,np.concatenate([L[src],nl[src],P1[src],N1[src]],1),S);Xh,Mh=ml.raster(uh,troj(FH),n2[ih],S);Q=ml.rozlej(X,M);C,H,Ro=maluj(Q[...,6:9],nor(Q[...,9:12]),Q[...,:3])
  wn=np.clip(1-.35*np.clip((ml.nd.gaussian_filter(ml.rozlej(Xh,Mh),(S/170,S/170,0))-ml.rozlej(Xh,Mh))[...,2]*1.2,-.2,1),.6,1.05);C=C*(1 if POZA else wn[...,None])
  ml.zapisz(f'{WY}/{mat}.webp',C);ml.zapisz(f'{WY}/{mat}-n.webp',ml.normalna(X[...,:3],X[...,3:6],M,H,Xh),q=90)
  J,W=czworka(W1[src]);czesc(naz,mat,L[src],nl[src],uv,T,J,W,src=src);return L,F1,W1,nl
GRAN,CIEM,KREM,POM,CZAR=hx('#305563'),hx('#262c45'),hx('#e2dace'),hx('#d9793a'),hx('#1b1c20');z_szy=szyja_z-.047
def tkan(P,z):return .00006*szum(P,.0007,z)+.00009*szum(P,.0016,z+1)
def linia(H,C,o,s=.0009,g=.0007):
  k=np.exp(-(o/s)**2);b=np.exp(-((abs(o)-.0035)/.0008)**2)*.35;return H-g*k,C*(1-.35*k-.18*b)[...,None]
def m_bluza(P,N,R):
  x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x);C=np.broadcast_to(GRAN,P.shape).copy()*(1+.035*fal(P,.006,61)+.03*szum(P,.0010,67))[...,None];H=tkan(P,63);osz=np.interp(ax,[0,bark[0],KP0[KI['lowerarm_l'],0],nadg[0]],[bark[2]-.02,bark[2]-.02,KP0[KI['lowerarm_l'],2],nadg[2]]);b0=bark[0]
  # kremowy karczek: od kołnierza łukiem na ramię, na rękawie zwęża się w klin
  gr=np.interp(ax,[.04,.08,.12,b0,b0+.06,b0+.13],[bark[2]+.045,bark[2]+.028,bark[2]+.000,bark[2]-.050,osz.min()*0+bark[2]-.075,bark[2]-.055]);gr=np.where(ax>b0,osz+(bark[2]-.050-(bark[2]-.02))+ .55*(ax-b0),gr);o=z-gr;ka=gladko(-.0005,.0005,o)*gladko(b0+.125,b0+.120,ax);C=C+(KREM*(1+.03*fal(P,.003,64))[...,None]-C)*ka[...,None];H,C=linia(H,C,np.where(ax<b0+.12,o,1),g=.0008);H=H-.0004*np.exp(-((o-.006)/.0006)**2)*(ax<b0+.1)
  # lamówka: pomarańczowa nad czarną
  zl=z_szy-.075;l1,l2=gladko(.0004,-.0004,abs(z-zl)-.0013),gladko(.0004,-.0004,abs(z-zl+.0030)-.0013);tors=(ax<b0-.005+.0)*1.;C=C+(POM-C)*(l1*tors)[...,None];C=C+(CZAR-C)*(l2*tors)[...,None];H=H+.0010*(l1+l2)*tors
  przod=(N[...,1]<-.1)&(ax<.2);zm=przod*gladko(.0085,.0075,ax);C=C*(1-.45*zm[...,None]);H=H-.0006*zm;H,C=linia(H,C,np.where(przod,ax-.0135,1),g=.0005)
  ob_=(ax-.128)*.93+(z-(dol_bl+.105))*.37;H,C=linia(H,C,np.where(przod&(z<dol_bl+.19)&(z>dol_bl+.025),ob_,1),s=.0014,g=.0016);H=H+.0010*gladko(-.012,-.0005,ob_)*gladko(.0006,-.0004,ob_)*przod*(z<dol_bl+.19)*(z>dol_bl+.025);H,C=linia(H,C,np.where(przod&(z<dol_bl+.19)&(z>dol_bl+.025),ob_+.013,1),g=.0004)
  H,C=linia(H,C,np.where((z<osz-.02)|(ax<b0),(ax-pach-.004)+.12*(z-bark[2]),1)*(ax<b0+.08)+(ax>=b0+.08)*1.,g=.0008);return C,H,None
def m_spodnie(P,N,R):
  x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x);C=np.broadcast_to(CIEM,P.shape).copy()*(1+.05*fal(P,.006,71)+.03*szum(P,.001,72))[...,None];H=tkan(P,73);zk=[KP0[KI['foot_l'],2],KP0[KI['calf_l'],2],KP0[KI['thigh_l'],2],1.2];Y=np.interp(z,zk,[KP0[KI['foot_l'],1]-.01,KP0[KI['calf_l'],1]+.005,KP0[KI['thigh_l'],1]+.01,KP0[KI['thigh_l'],1]+.01]);o=y-Y;H,C=linia(H,C,np.where(N[...,0]*np.sign(x)>.35,o,1),g=.0008);return C,H,None
reka=lambda c:abs(c[0])>.21 and c[2]>dol_bl
LB,FBl,WBl,NBl=odziez('bluza','bluza',lambda c:c[2]>dol_bl and c[2]<szyja_z-.012+.25*abs(c[0])-.035*gladko(KP0[KI['neck_01'],1]+.01,KP0[KI['neck_01'],1]-.06,c[1]) if abs(c[0])<.12 else c[2]>dol_bl,lambda p:np.where(abs(p[:,0])>.25,.030,.027),[(dol_bl,0)],5,-.075,46,9,TEX,m_bluza)
LS,FS,WS,NS=odziez('spodnie','spodnie',lambda c:c[2]<dol_bl+.05 and c[2]>.085 and not reka(c),lambda p:.010+.022*gladko(dol_bl-.02,.45,p[:,2]),[(dol_bl+.045,0),(.085,0)],4,-.07,42,9,TEX//2,m_spodnie)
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
if POZA:KP=KLU[-1][1].copy()
LB=wyrownaj(LB,FBl,.055,14);LS=wyrownaj(LS,FS,.04,10)
for l in brzegi(FBl):   # koniec rękawa rusza się razem z mankietem, więc nadgarstek nie otwiera szpary
  o=LB[l].mean(0)
  if abs(o[0])>.15:
    kk=gladko(.055,.012,np.linalg.norm(LB-LB[l][np.argmin(np.linalg.norm(LB[:,None]-LB[l][None],axis=2),1)],axis=1))[:,None]*(LB[:,:1]*o[0]>0);WBl=WBl*(1-kk)+WBl[l].mean(0)*kk;osk=nor(KP[KI['hand_l' if o[0]>0 else 'hand_r']]-KP[KI['lowerarm_l' if o[0]>0 else 'lowerarm_r']]);r_=LB-o;r_=r_-(r_@osk)[:,None]*osk;LB=LB-r_*.20*kk
CZ_b=[c for c in CZ if c['naz']=='bluza'][0];bi=CZ_b['src'];CZ_b['P']=LB[bi];CZ_b['J'],CZ_b['W']=czworka(WBl[bi])
CZ_s=[c for c in CZ if c['naz']=='spodnie'][0];CZ_s['P']=LS[CZ_s['src']]
def t_kolnierz():
  S=2048;SV=256;V_,U_=np.mgrid[0:SV,0:S]/A([SV,S])[:,None,None];r=np.random.default_rng(9).standard_normal((SV,S));C=GRAN*(1+.05*ml.nd.gaussian_filter(r,2)*4)[...,None];H=.00008*r
  for a in(.045,.10,.955,.90):k=np.exp(-((V_-a)/.004)**2);H=H-.0005*k*(a in(.10,.90))-.0009*k*(a not in(.10,.90));C=C*(1-.25*k[...,None])
  for a in(.020,.980):k=np.exp(-((U_-a)/.002)**2);H=H-.0007*k;C=C*(1-.25*k[...,None])
  ml.zapisz(WY+'/kolnierz.webp',C);g=lambda A,a:(np.roll(A,-1,a)-np.roll(A,1,a))/2/((.46/S) if a else .12/SV);ml.zapisz(WY+'/kolnierz-n.webp',nor(np.stack([-g(H,1),g(H,0),H*0+1],2))*.5+.5)
def kolnierz(P,WW,l):
  Q=P[l];i0=int(np.argmin(Q[:,1]+abs(Q[:,0])*.6));Q=np.roll(Q,-i0,0);Wl=np.roll(WW[l],-i0,0);
  if Q[len(Q)//4,0]<0:Q=np.roll(Q[::-1],1,0);Wl=np.roll(Wl[::-1],1,0)
  Qz=np.concatenate([Q,Q[:1]]);Wz=np.concatenate([Wl,Wl[:1]]);d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Qz,axis=0),axis=1))]);n=112;u=np.linspace(0,1,n);R=np.stack([np.interp(u*d[-1],d,Qz[:,i]) for i in range(3)],1);R[1:-1]=ml.nd.gaussian_filter1d(R,3,axis=0,mode='nearest')[1:-1];Wr=np.stack([np.interp(u*d[-1],d,Wz[:,i]) for i in range(Wz.shape[1])],1)
  o=R.mean(0);e=nor((R-o)*A([1,1,0]));prz_w=np.maximum(gladko(.20,.0,u),gladko(.80,1.,u));str_=np.where(u<.5,1,-1.);h=.043+.017*prz_w;m=12;W_=[]
  for i in range(m+1):
    t=i/m;W_.append(R+A([0,0,1])*(h*t-.004*(i==0))[:,None]*(1-.16*prz_w*t)[:,None]+e*(.004*math.sin(t*3)-.004*t*t*(1-prz_w)+.006*t*prz_w)[:,None]+A([1,0,0])*(str_*prz_w**2*.032*t**.85)[:,None]+A([0,-1,0])*(prz_w*(.012*t+.010*t*t))[:,None]-e*(.022*t*gladko(.35,.5,u)*gladko(.65,.5,u))[:,None])
  k=A(W_);wn=[k[-1]-e*.0022+A([0,0,.0014]),k[-1]-e*.0046]+[k[m-1-i]-e*.0046 for i in range(m-1)];k=np.concatenate([k,A(wn)]);mm=len(k);V=k.reshape(-1,3);vv=np.concatenate([np.linspace(0,1,m+1),[1,.99],np.linspace(.92,.02,m-1)]);UVs=np.stack([np.tile(u,mm),np.repeat(vv,n)],1);FF=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(mm-1) for j in range(n-1)];T=troj(FF);N=normalne(V,T)
  if (N[n*3:n*4]*e).sum()<0:N=-N;T=T[:,::-1]
  t=np.repeat(np.clip(vv,0,1),n)[:,None];Ws=np.tile(Wr,(mm,1))*(1-.3*t);Ws[:,KI['neck_01']]+=.3*t[:,0];J,W=czworka(Ws);czesc('stojka','kolnierz',V,N,UVs,T,J,W);t_kolnierz()
  global Vst,KOL_BRZEG;Vst=np.concatenate([k,k[:,:1]],1).reshape(-1,3);KOL_BRZEG=(k[:m+1,0],k[:m+1,-1])
for l in brzegi(FBl):
  c=LB[l].mean(0)
  if abs(c[0])>.15:s=int(np.sign(c[0]));k=KP[KI['hand_l' if s>0 else 'hand_r']]-KP[KI['lowerarm_l' if s>0 else 'lowerarm_r']];sciagacz('mankiet_'+('l' if s>0 else 'p'),LB,FBl,WBl,l,k,.034,.006,.004,GRAN)
  elif c[2]>1.2:kolnierz(LB,WBl,l);LSt=l
  else:sciagacz('dol_bluzy',LB,FBl,WBl,l,(0,0,-1),.050,.006,.004,GRAN)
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
  S=512;X,M=ml.raster(uv,T,np.concatenate([P[src],N[src]],1),S);Q=ml.rozlej(X,M)[...,:3];y0,y1=P[:,1].min(),P[:,1].max();t=(Q[...,1]-y0)/(y1-y0);h=Q[...,2];C=np.broadcast_to(hx('#968d80'),Q.shape).copy();mix=lambda C,k,m:C+(k-C)*np.clip(m,0,1)[...,None]
  sia=.5+.5*np.sin(Q[...,1]/.0022*math.pi)*np.sin(h/.0022*math.pi);C*=(.9+.12*sia)[...,None];nos_=gladko(.24,.20,t+h*1.6);C=mix(C,hx('#c4bbab'),np.maximum(nos_*.8,gladko(.70,.74,t-h*1.2+.05)*.7));C=mix(C,hx('#7b7164'),gladko(.018,.014,h));bok=(abs(Q[...,0]-(P[:,0].max()+P[:,0].min())/2)>.022)
  for i in range(3):C=mix(C,hx('#3c5a86'),bok*gladko(.004,-.004,abs(t-.50-.065*i+(h-.045)*2.6)*(y1-y0)-.0048)*gladko(.018,.022,h)*gladko(.082,.076,h))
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
  KO=np.broadcast_to(hx('#c9c0b0'),VV.shape).copy();KO[:(n+1)*3]=hx('#3a3f49');J,W=czworka(wagi(VV,np.where(v[:NC,2]<.12)[0]));czesc('podeszwa_'+z,'guma',VV,N,np.zeros((len(VV),2)),T,J,W,kolor=KO)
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
zf=float(KOL_BRZEG[0][0][2]);zz=zf-.05;zs=zf-.20;pv=A([0,prz_(0,zz)-.012,zz]);KOL.append('stoper');KI['stoper']=len(KOL)-1;RODZ.append(KI['spine_03']);KP=np.concatenate([KP,[pv]]);KK=np.concatenate([KK,[pv-[0,0,.1]]]);WM=np.concatenate([WM,np.zeros((len(v),1),np.float32)],1)
for c_ in CZ:pass
st=Vst.reshape(-1,113,3)[1][:-1];os_s=st.mean(0);yw=prz_(0,zs)-.0165;P_=[]
for t in np.linspace(-1,1,61):
  a=t*math.pi*.80;d=A([math.sin(a),math.cos(a)*1.0,0]);r=max((st-os_s)@d)*1.0+.003;P_.append(os_s+d*r+A([0,0,.004+.010*math.cos(a)]))
def zwis(p):
  L_=[]
  for t in np.linspace(0,1,16)[1:]:
    x=p[0]*(1-t)**1.15;z=p[2]+(zs+.036-p[2])*t;L_.append(A([x,min(prz_(x,z)-.0045,p[1]*(1-t)+(yw+.004)*t) if t<.93 else yw+.004,z]))
  return L_
sc=ml.nd.gaussian_filter1d(A(zwis(P_[0])[::-1]+P_+zwis(P_[-1])),2.2,axis=0,mode='nearest');sc=[p if abs(p[0])<.05 or p[1]>os_s[1]-.06 else p for p in sc];tors=np.where((WM[:NC,KI['spine_03']]+WM[:NC,KI['neck_01']]+WM[:NC,KI['spine_02']])>.6)[0];Ms=wagi(A(sc),tors);q=gladko(zz+.02,zs+.03,A(sc)[:,2])[:,None];Ms=Ms*(1-q);Ms[:,KI['stoper']]+=q[:,0]
rura('sznurek','%s'%'' or sc,.0021,hx('#17181b'),None,M=Ms)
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

if POZA:   # dłonie i stopy w tej samej pozie co ubranie
  c=[c for c in CZ if c['naz']=='dlonie'][0];Wd=WM[S2][:,:len(KLU[-1][0])];c['P']=poz(c['P'],Wd,KLU[-1]);c['N']=poz_n(c['N'],Wd,KLU[-1])
  for c in CZ:
    if c['naz'][:4] in('but_','pode','sznu') and c['naz']!='sznurek':
      M=np.zeros((len(c['P']),len(KLU[-1][0])),np.float32);[np.add.at(M,(np.arange(len(M)),np.minimum(c['J'][:,i],M.shape[1]-1)),c['W'][:,i]) for i in range(4)];c['P']=poz(c['P'],M,KLU[-1]);c['N']=poz_n(c['N'],M,KLU[-1])
