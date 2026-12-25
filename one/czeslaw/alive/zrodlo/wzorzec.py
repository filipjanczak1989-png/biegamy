# Wzorzec jakości: render śledzeniem promieni (Cycles), bez ograniczeń przeglądarki. python -I wzorzec.py <katalog> <kadr,kadr…> [próbki] [szer]
import os,sys,math,numpy as np
KAT=os.path.dirname(os.path.abspath(__file__));KADRY,PROB,SZER=sys.argv[2].split(','),int((sys.argv+['64']*3)[3]) if len(sys.argv)>3 else 64,int(sys.argv[4]) if len(sys.argv)>4 else 700
Z=open(KAT+'/buduj.py').read();Zp=Z;Z=Z[:Z.index("# --- włosy: pojedyncze")].replace('\nskora()\n','\n').replace("ml.zapisz(WY+'/oko.webp',C,512)",'0');os.environ['WZORZEC']='1';exec(compile(Z,KAT+'/buduj.py','exec'))
import pickle;C2={c['naz']:c for c in pickle.load(open(WY+'/czesci.pkl','rb'))['CZ']}
bpy.ops.wm.read_factory_settings(use_empty=True);SC=bpy.context.scene
# wyraz twarzy wpisany w siatkę: życzliwy, lekko niesymetryczny
hw_=np.where(glowa_w)[0];PRZ=(v[hw_]-cialo.GLOWA*cialo.PUNKTY['v0'][hw_]).mean(0);przen=lambda p:np.asarray(p)*cialo.GLOWA+PRZ;MINA=os.environ.get('MINA','usmiech')
WYR=dict(cialo.PUNKTY['mina']);WYR.update(powieka_l=.25,powieka_p=.25,brew_srodek_l=.60,brew_srodek_p=.62,brew_gora_l=.22,brew_gora_p=.20,brew_dol_l=0,brew_dol_p=0)
if MINA=='neutral':WYR=dict(usmiech=.28,policzki_gora=.10,mruz_l=.22,mruz_p=.25,powieka_l=.34,powieka_p=.36,brew_gora_l=.22,brew_gora_p=.15,brew_srodek_l=.3,brew_srodek_p=.3)
def obszar(n,X=None):q=foto.rzut(cialo.PUNKTY['vs'][:NC] if X is None else X,'A');return foto.probka(foto.maska(n),q)
for k,x in WYR.items():v=v+mim[k]*x
NB=normalne(v,TB);BB=BVHTree.FromPolygons(v[:NC].tolist(),TB.tolist())
def mat(n,**k):
  m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
  for a,x in k.items():b.inputs[a.replace('_',' ')].default_value=x if not isinstance(x,str) else (*[(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in hx(x)],1)
  return m,m.node_tree,b
def obr_(t,p,barwa=True):
  n=t.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(p);n.image.colorspace_settings.name='sRGB' if barwa else 'Non-Color';return n
def szum_(t,skala,det=3):
  c=t.nodes.new('ShaderNodeTexCoord');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=skala;n.inputs['Detail'].default_value=det;t.links.new(c.outputs['Object'],n.inputs['Vector']);return n
def garb(t,b,wej,sila,odl,pod=None):
  g=t.nodes.new('ShaderNodeBump');g.inputs['Strength'].default_value=sila;g.inputs['Distance'].default_value=odl;t.links.new(wej,g.inputs['Height']);
  if pod:t.links.new(pod,g.inputs['Normal'])
  t.links.new(g.outputs['Normal'],b.inputs['Normal']);return g.outputs['Normal']
def dodaj(n,P,T,m,UV=None,sub=0,kolor=None,spaw=True):
  T=np.asarray(T);me=bpy.data.meshes.new(n)
  if spaw:kl,i=np.unique(np.round(P,6),axis=0,return_inverse=True);i=i.ravel();Tw=i[T];ok=(Tw[:,0]!=Tw[:,1])&(Tw[:,1]!=Tw[:,2])&(Tw[:,0]!=Tw[:,2]);T=T[ok];Tw=Tw[ok];me.from_pydata(kl.tolist(),[],Tw.tolist())
  else:Tw=T;me.from_pydata(np.asarray(P).tolist(),[],T.tolist())
  if UV is not None:u=me.uv_layers.new();U=np.asarray(UV,np.float32)[T].reshape(-1,2).copy();U[:,1]=1-U[:,1];u.data.foreach_set('uv',U.ravel())
  if kolor is not None:
    a=me.color_attributes.new('kolor','FLOAT_COLOR','CORNER');K=np.asarray(kolor,float)[T].reshape(-1,3);K=np.where(K<=.04045,K/12.92,((K+.055)/1.055)**2.4);a.data.foreach_set('color',np.concatenate([K,np.ones((len(K),1))],1).astype(np.float32).ravel())
  me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(n,me);SC.collection.objects.link(o)
  if sub:s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
  return o
gl_w=np.zeros(NC)   # łagodniejsza fałda przy skrzydełkach nosa
for s in 'lp':gl_w=np.maximum(gl_w,np.exp(-((v[:NC]-v[cialo.PUNKTY['idx']['skrz'+s]])**2).sum(1)/2/.010**2))
kr1=np.concatenate([TB[:,[0,1]],TB[:,[1,2]],TB[:,[2,0]]])
for _ in range(5):
  su=np.zeros((NC,3));il=np.zeros(NC)
  for a_,b_ in((0,1),(1,0)):np.add.at(su,kr1[:,a_],v[kr1[:,b_]]);np.add.at(il,kr1[:,a_],1)
  v[:NC]+=.6*gl_w[:,None]*(su/np.maximum(il,1)[:,None]-v[:NC])
for s in 'lp':   # gałka staje w szczelinie powiek, a powieki opinają gałkę
  I_=cialo.PUNKTY['idx'];sr_=(v[I_['pg'+s]]+v[I_['pd'+s]])/2;dd=sr_-OS[s];OS[s]=OS[s]+A([dd[0]*.92,0,dd[2]*.85]);r_=v[:NC]-OS[s];q_=np.linalg.norm(r_,axis=1);kk=np.where((q_<OR*1.055)&(r_[:,1]<OR*.15)&glowa_w)[0];nr=OR*(1.012+.043*np.clip((q_[kk]/OR-.72)/.33,0,1));NB_=normalne(v,TB);wn_=(NB_[kk]*r_[kk]).sum(1)/q_[kk]<.05;nr=np.where(wn_,OR*.97,nr);v[kk]=OS[s]+r_[kk]/q_[kk,None]*nr[:,None]
  print('powieka mm',s,round((v[I_['pg'+s]]-v[I_['pd'+s]])[2]*1000,1),len(kk));[c for c in CZ if c['naz']=='oko_'+s][0]['srodek']=OS[s].copy()
NB=normalne(v,TB);BB=BVHTree.FromPolygons(v[:NC].tolist(),TB.tolist())
# skóra: rozpraszanie pod powierzchnią, pory i drobna siateczka jako prawdziwa nierówność
m,t,b=mat('skora',Roughness=.52,Subsurface_Weight=.75,Subsurface_Scale=.0022,Subsurface_Radius=(1,.35,.2),Coat_Weight=.0);i=obr_(t,WY+'/skora.webp');t.links.new(i.outputs[0],b.inputs['Base Color']);
nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.45;t.links.new(obr_(t,WY+'/skora-n.webp',False).outputs[0],nm.inputs['Color'])
vo=t.nodes.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=900;c=t.nodes.new('ShaderNodeTexCoord');t.links.new(c.outputs['Object'],vo.inputs['Vector']);n1=garb(t,b,vo.outputs['Distance'],.5,.0005,nm.outputs[0]);garb(t,b,szum_(t,260,6).outputs[0],.28,.0009,n1)
g=dodaj('glowa',v[S1],T1,m,U1,2);dodaj('dlonie',C2['dlonie']['P'],C2['dlonie']['T'],m,C2['dlonie']['UV'],2)
for s in 'lp':
  c=[c for c in CZ if c['naz']=='oko_'+s][0];mo,to,bo=mat('oko'+s,Roughness=.12,Coat_Weight=1.,Coat_Roughness=.0,Coat_IOR=1.376);mi_=to.nodes.new('ShaderNodeMix');mi_.data_type='RGBA';mi_.blend_type='MULTIPLY';mi_.inputs[0].default_value=1;mi_.inputs[7].default_value=(.66,.62,.60,1);to.links.new(obr_(to,WY+'/oko.webp').outputs[0],mi_.inputs[6]);to.links.new(mi_.outputs[2],bo.inputs['Base Color']);ob_=dodaj('oko'+s,c['P'],c['T'],mo,c['UV'],1);ob_.location=c['srodek'];GALKI=globals().setdefault('GALKI',[]);GALKI.append(ob_)
c=[c for c in CZ if c['naz']=='usta'][0];P=c['P'].copy()
for k,x in WYR.items():P=P+c['m'].get(k,0)*x
me_,te,be=mat('emalia',Roughness=.22,Subsurface_Weight=.4,Subsurface_Scale=.002);a=te.nodes.new('ShaderNodeVertexColor');a.layer_name='kolor';te.links.new(a.outputs[0],be.inputs['Base Color']);c['kolor']=np.clip(c['kolor']*A([.90,.83,.68]),0,1);dodaj('usta',P,c['T'],me_,None,1,c['kolor'])
# --- włosy jako krzywe z prawdziwym modelem włosa
def wlos_mat(n,mel,rz=.32):
  m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();h=t.nodes.new('ShaderNodeBsdfHairPrincipled');h.parametrization='COLOR';h.inputs['Color'].default_value=(*A([1,.985,.95])*mel,1);h.inputs['Roughness'].default_value=rz;h.inputs['Radial Roughness'].default_value=.5;h.inputs['Random Roughness'].default_value=.3;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(h.outputs[0],o.inputs[0]);return m
GRUB=1.7 if cialo.STYL=='stylizowany' else 1.
def krzywe(n,C,r,m):
  r=np.asarray(r)*(GRUB if n[:3] in('was','bre','bok') else 1)
  N,K,_=C.shape;h=bpy.data.hair_curves.new(n);h.add_curves([K]*N);h.attributes['position'].data.foreach_set('vector',C.astype(np.float32).ravel());a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');pr=(1-np.linspace(0,1,K)**2.2*.88)[None]*np.asarray(r).reshape(-1,1);a.data.foreach_set('value',np.broadcast_to(pr,(N,K)).astype(np.float32).ravel());h.materials.append(m);o=bpy.data.objects.new(n,h);SC.collection.objects.link(o);return o
exec(Zp[Zp.index('cz=v[glowa_w'):Zp.index('def promien')]);TG=TB[(glowa_w[TB]).all(1)];cent=v[TG].mean(1);pole=np.linalg.norm(np.cross(v[TG[:,1]]-v[TG[:,0]],v[TG[:,2]]-v[TG[:,0]]),axis=1);x_,y_,z_=cent.T;Nc=NB[TG].mean(1)
def korz(maska,n):
  k=np.where(maska)[0];i=rng.choice(k,n,p=pole[k]/pole[k].sum());a=rng.random((n,2));a=np.where(a.sum(1,keepdims=True)>1,1-a,a);b=np.stack([1-a.sum(1),a[:,0],a[:,1]],1);tr=TG[i];return (v[tr]*b[...,None]).sum(1),nor((NB[tr]*b[...,None]).sum(1))
def rosnij(P0,N0,kier,dl,seg=9,odst=.002,ciez=.1,skret=.08,kepki=0,zbicie=.5,fala=.0):
  global rng
  n=len(P0);d=nor(nor(kier)+rng.normal(0,skret,(n,3)));kr=np.asarray(dl)/seg;C=[P0-N0*.0006];wys=odst*(.3+.9*rng.random(n));faz=rng.random(n)*6.28
  for s in range(seg):
    p=C[-1]+d*kr[:,None]
    for i in range(n):
      q,nn,_,_=BB.find_nearest(p[i]);h=(p[i]-A(q))@A(nn);ce=wys[i]*math.sin(min(1,(s+1)/3)*1.57)
      if h<ce:p[i]+=A(nn)*(ce-h)
    C.append(p);d=nor(d+A([0,0,-ciez/ seg*4])+rng.normal(0,skret*.22,(n,3)))
  C=np.stack(C,1)
  if kepki:
    l=rng.choice(n,kepki,False);k=drzewo(P0[l]);w=A([k.find(p)[1] for p in P0]);tt=(np.linspace(0,1,seg+1)**1.4)[None,:,None]*zbicie*(.5+.5*rng.random((n,1,1)));C=C*(1-tt)+(C[l][w]+(P0-P0[l][w])[:,None]*.35)*tt
  if fala:
    f_=np.linspace(0,1,seg+1)[None,:,None];a_=nor(rng.normal(0,1,(n,3)));C=C+a_[:,None]*np.sin(f_*(7+5*rng.random((n,1,1)))+faz[:,None,None])*fala*f_
  return C
csr=cialo.PUNKTY['vs'][TG].mean(1);w_cent=cent-SR;wk=(cent-prz)@NP;mw=(obszar('was',csr)>.4)&(Nc[:,1]<-.02)&(y_<nos[1]+.07)&(z_<nos[2]+.004)
siwy=wlos_mat('siwy',.40,.30);ciem=wlos_mat('szpak',.09,.3)
def was():
  P,N=korz(mw,4600);s=P[:,0]/.050;gr=nos[2]-.010;h=np.clip((gr-P[:,2])/.022,0,1);k=np.stack([np.sign(s)*(.10+.80*abs(s)**.8),-.50+.32*abs(s),-1.0+.22*abs(s)],1);d=(.0170+.0065*np.clip(abs(s),0,1)+.006*rng.random(len(s)))*(1-.22*h);C=rosnij(P,N,k,d,12,.0062,.17,.24,260,.45,.0009);jas=rng.random(len(s))<.36+.40*np.clip(abs(s)*1.4,0,1);krzywe('was',C[jas],.000085+.000040*rng.random(jas.sum()),siwy);krzywe('was2',C[~jas],.000080*np.ones((~jas).sum()),ciem)
was();ol=OS['l']
def brwi_():
  for n,zn in(('brew_p',-1),('brew_l',1)):
    P,N=korz((obszar(n,csr)>.35)&(x_*zn>0)&(Nc[:,1]<.2),1000);ax=abs(P[:,0]);u=np.clip((ax-ax.min())/np.ptp(ax),0,1);k=np.stack([zn*(.55+.75*u),-.55+0*u,.55-1.55*u],1);C=rosnij(P,N,k,.0085+.005*rng.random(len(u)),8,.0042,.20,.24,120,.4,.0006);j=rng.random(len(u))<.62;krzywe(n,C[j],.000095*np.ones(j.sum()),siwy);krzywe(n+'2',C[~j],.000085*np.ones((~j).sum()),ciem)
brwi_()
def reszta():
  # boki i tył, zarost jednodniowy, meszek na policzkach i uszach
  uy=v[np.argmax(v[:NC,0]*glowa_w),1];ucx=v[:NC][glowa_w];usz=A([ucx[:,0].max(),uy,ucho-.036]);ux=np.hypot((y_-uy)/.026,(z_-usz[2])/.044)<1
  mb=(wk<.016)&(wk>-.040)&(y_>ol[1]+.052)&~((abs(x_)>usz[0]-.022)&ux);P,N=korz(mb,8000);bok=np.clip(abs(P[:,0])/.07,0,1);k=np.stack([np.sign(P[:,0])*.55*bok,.75-.25*bok,-1.0+0*bok],1);C=rosnij(P,N,k,.022+.017*rng.random(len(P)),11,.0065,-.015,.16,420,.45);t=np.linspace(0,1,C.shape[1])[None,:,None];C=C+t**2.2*np.stack([np.sign(P[:,0])*.007*bok,.004+0*bok,.006+0*bok],1)[:,None]*(.3+rng.random((len(P),1,1)));j=rng.random(len(P))<.58;krzywe('boki',C[j],.000070*np.ones(j.sum()),siwy);krzywe('boki2',C[~j],.000070*np.ones((~j).sum()),ciem)
  mz=(z_<usta_z+.004)&(z_>szyja_z+.005)&(y_<uy-.02)&~mw;P,N=korz(mz,900);C=rosnij(P,N,N*.9+A([0,-.1,-.5]),.0011+.0007*rng.random(len(P)),2,.0,.0,.25);krzywe('zarost',C,.00003*np.ones(len(P)),ciem)
  P,N=korz((y_<uy+.03)&(z_<brew_z+.03),200);C=rosnij(P,N,N*.35+A([0,.1,-.9]),.0014+.0012*rng.random(len(P)),3,.0002,.0,.3);krzywe('meszek',C,.000006*np.ones(len(P)),siwy)
reszta()
def rzesy():
  # brzeg powieki: punkty skóry najbliższe gałce
  for s,zn in(('l',1),('p',-1)):
    c0=OS[s];d=np.linalg.norm(v[:NC]-c0,axis=1);k=np.where((d<OR*1.12)&(v[:NC,1]<c0[1]-OR*.45)&(v[:NC,2]>c0[2]+.001))[0]
    if len(k)<6:print('rzesy brak',len(k));continue
    q=v[k][np.argsort(v[k,0])];xs=rng.uniform(q[0,0],q[-1,0],80);P=np.stack([np.interp(xs,q[:,0],q[:,i]) for i in range(3)],1);N=nor(P-c0);C=np.stack([P+N*(.0062*t)+A([0,-.0012*t,.0025*t*t-.0012*t]) for t in np.linspace(0,1,6)],1);krzywe('rzesy'+s,C,.000035*np.ones(len(P)),ciem)
rzesy()
# --- odzież
for nz,ile in(('czapka',2),('wywiniecie',2),('bluza',1),('spodnie',1),('stojka',2)):
  c=C2[nz];m,t,b=mat(nz,Roughness=.9,Sheen_Weight=.10 if nz in('bluza','spodnie','stojka') else .12,Sheen_Roughness=.4);i=obr_(t,f"{WY}/{c['mat']}.webp");t.links.new(i.outputs[0],b.inputs['Base Color']);nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=1. if nz in('bluza','spodnie') else .7;t.links.new(obr_(t,f"{WY}/{c['mat']}-n.webp",False).outputs[0],nm.inputs['Color']);garb(t,b,szum_(t,1500,2).outputs[0],.35,.0006,nm.outputs[0]);dodaj(nz,c['P'],c['T'],m,c['UV'],ile)
def wloczka():
  # wystające włókna: bez nich dzianina wygląda jak guma
  m,t,b=mat('wlokno',Base_Color='#343b58',Roughness=.8)
  for nz,ile in(('czapka',12000),('wywiniecie',16000)):
    c=C2[nz];T=np.asarray(c['T']);p=np.linalg.norm(np.cross(c['P'][T[:,1]]-c['P'][T[:,0]],c['P'][T[:,2]]-c['P'][T[:,0]]),axis=1);i=rng.choice(len(T),ile,p=p/p.sum());w=rng.dirichlet([1,1,1],ile);P=(c['P'][T[i]]*w[...,None]).sum(1);N=nor((c['N'][T[i]]*w[...,None]).sum(1));k=nor(np.cross(N,rng.normal(0,1,(ile,3))));dl=.0014+.0016*rng.random(ile);C=np.stack([P+k*(dl*t)[:,None]+N*(dl*(.9*np.sin(t*2.6)))[:,None]+rng.normal(0,.00012,(ile,3)) for t in np.linspace(0,1,5)],1);krzywe('fuz_'+nz,C,.000014*np.ones(ile),m)
wloczka()
for nz in C2:
  c=C2[nz]
  if c['mat'] in('sciagacz','guma','but_l','but_r') and nz not in('sznurek',):
    m,t,b=mat(nz,Roughness=.85,Sheen_Weight=.2)
    if c['mat']=='guma':a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='kolor';t.links.new(a.outputs[0],b.inputs['Base Color'])
    else:
      i=obr_(t,f"{WY}/{c['mat']}.webp");mi=t.nodes.new('ShaderNodeMix');mi.data_type='RGBA';mi.blend_type='MULTIPLY';mi.inputs[0].default_value=1;t.links.new(i.outputs[0],mi.inputs[6]);
      if c.get('kolor') is not None:a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='kolor';t.links.new(a.outputs[0],mi.inputs[7])
      else:mi.inputs[7].default_value=(1,1,1,1)
      t.links.new(mi.outputs[2],b.inputs['Base Color']);nm=t.nodes.new('ShaderNodeNormalMap');t.links.new(obr_(t,f"{WY}/{c['mat']}-n.webp",False).outputs[0],nm.inputs['Color']);t.links.new(nm.outputs[0],b.inputs['Normal'])
    dodaj(nz,c['P'],c['T'],m,c['UV'] if c['mat']!='guma' else None,1 if c['mat']!='but_l' else 0,c.get('kolor'))
exec(open(KAT+'/stoper.py').read())
# --- suwak: prawdziwe ząbki i zawieszka
def zamek():
  x0=float(KOLN[0][0][2]);B=BVHTree.FromPolygons(C2['bluza']['P'].tolist(),np.asarray(C2['bluza']['T']).tolist());V,F=[],[];mz,_,_=mat('zab',Base_Color='#4a4d52',Roughness=.35,Metallic=.85);mj,_,_=mat('ciagadlo',Base_Color='#b9bcc0',Roughness=.28,Metallic=1.);b0_=C2['dol_bluzy']['P'][:,2].min()
  def blok(c,ex,ey,ez,w,g,h):
    n=len(V)
    for a in(-1,1):
      for b in(-1,1):
        for d in(-1,1):V.append(c+ex*a*w+ey*b*g+ez*d*h)
    F.extend(troj([[n+i for i in q] for q in([0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3])]).tolist())
  zz_=np.arange(b0_+.004,x0-.002,.0019);pop=None;Yk=[]
  for z in zz_:
    h=B.ray_cast(Vector((0,-1,z)),Vector((0,1,0)));Yk.append(h[0][1] if h[0] else np.nan)
  Yk=A(Yk);ok=~np.isnan(Yk);Yk=ml.nd.gaussian_filter1d(np.interp(zz_,zz_[ok],Yk[ok]),2)
  for i,z in enumerate(zz_):blok(A([(.0011 if i%2 else -.0011),Yk[i]-.0012,z]),A([1,0,0]),A([0,1,0]),A([0,0,1]),.0017,.0010,.0007)
  for s,kr in((1,KOLN[0]),(-1,KOLN[1])):
    L=np.stack([np.interp(np.linspace(0,1,40),np.linspace(0,1,len(kr)),kr[:,i]) for i in range(3)],1)
    for p in L:blok(p+A([-.0012*s,-.0012,0]),A([1,0,0]),A([0,1,0]),A([0,0,1]),.0016,.0010,.0007)
  dodaj('zabki',A(V),A(F),mz,None,0,spaw=False);V.clear();F.clear();c=A([0,Yk[-1]-.0042,x0-.004]);blok(c,A([1,0,0]),A([0,1,0]),A([0,0,1]),.0034,.0018,.0046);blok(c+A([0,-.0030,-.010]),A([1,0,0]),A([0,1,.1]),A([0,0,1]),.0014,.0010,.0070);blok(c+A([0,-.0032,-.022]),A([1,0,0]),A([0,1,.1]),A([0,0,1]),.0026,.0010,.0062);o=dodaj('suwak',A(V),A(F),mj,None,0,spaw=False);q=o.modifiers.new('b','BEVEL');q.width=.0009;q.segments=3
KOLN=pickle.load(open(WY+'/czesci.pkl','rb'))['KOLN'];zamek()
# --- światło jak w pochmurny dzień i kamery
def swiatlo(p,cel,e,s,k):
  l=bpy.data.lights.new('s','AREA');l.energy=e;l.size=s;l.color=k;o=bpy.data.objects.new('s',l);o.location=p;o.rotation_euler=(Vector(cel)-Vector(p)).to_track_quat('-Z','Y').to_euler();SC.collection.objects.link(o)
HZ=float(OS['l'][2])-.018;SW=os.environ.get('SWIATLO','dzien');TLO=os.environ.get('TLO','#9aa0a0')
UKL=dict(dzien=([((.5,-1.9,3.1),34,2.8,(.97,.99,1)),((1.7,-1.9,1.9),14,1.6,(1,.97,.93)),((-1.5,1.5,2.4),22,1.,(1,.96,.9))],.95),film=([((1.7,-1.0,2.15),78,.7,(1,.86,.68)),((-2.1,-.6,1.5),9,1.2,(.55,.75,1)),((-1.3,1.6,2.2),95,.5,(1,.72,.45)),((1.2,1.7,1.9),30,.5,(.6,.8,1))],.10),studio=([((1.2,-1.9,2.3),58,1.5,(1,.96,.9)),((-1.9,-1.5,1.7),22,2.,(.92,.96,1)),((-1.1,1.5,2.2),40,.7,(1,.9,.8)),((0,-1.6,.6),8,1.3,(1,.95,.9))],.45))[SW]
for p,e,s_,k in UKL[0]:swiatlo(p,(0,0,HZ-.05),e,s_,k)
w=bpy.data.worlds.new('w');SC.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.88,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=UKL[1]
mt,_,_=mat('tlo',Base_Color=TLO,Roughness=1.);n_=24;kr_=[(-9,-.024)]+[(2.2+1.6*math.sin(t),1.576-1.6*math.cos(t)) for t in np.linspace(0,1.5708,n_)]+[(3.8,9)];dodaj('tlo',A([[x,y,z] for y,z in kr_ for x in(-14,14)]),troj([(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(kr_)-1)]),mt)
ka=bpy.data.cameras.new('k');ko=bpy.data.objects.new('k',ka);SC.collection.objects.link(ko);SC.camera=ko;R=SC.render;R.engine='CYCLES';SC.cycles.samples=PROB;SC.cycles.use_denoising=True;SC.cycles.max_bounces=8;SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=float(os.environ.get('EKSP','.12'))
d_=1.9;st_=C2['korpus_stopera']['P'].mean(0) if 'korpus_stopera' in C2 else A([0,-.2,zs_]);dl_=C2['dlonie']['P'];dl_=dl_[(dl_[:,0]>0) if os.environ.get('POZA')!='macha' else (dl_[:,0]<0)].mean(0)
def z_kata(k,cel,odl,wys=0):k=math.radians(k);return (cel[0]+odl*math.sin(k),cel[1]-odl*math.cos(k),cel[2]+wys)
OC=(0,-.13,HZ+.022);G_=(0,-.045,HZ);PO=(0,-.02,HZ-.13);CA=(0,0,.80)
UST=dict(oczy=(z_kata(12,OC,1.2,.02),OC,210,.5),przod=(z_kata(0,G_,d_,.02),G_,150,1.),polprofil=(z_kata(38,G_,d_,.02),G_,150,1.),profil=(z_kata(90,G_,d_,.02),G_,150,1.),popiersie=(z_kata(-14,PO,2.6,.03),PO,105,1.25),stoper=(z_kata(12,(0,-.24,zs_),.8,.06),(0,-.24,zs_),95,1.),postac=(z_kata(22,CA,5.2,.25),CA,106,1.5),postac_b=(z_kata(90,CA,5.2,.1),CA,106,1.5),dlon=(z_kata(35 if os.environ.get('POZA')!='macha' else -5,tuple(dl_),1.1,.02),tuple(dl_),95,1.))
for i in range(72):UST[f'obr{i:02d}']=(z_kata(i*5,(0,0,HZ-.10),3.,.05),(0,0,HZ-.10),105,1.)
for k in KADRY:
  if k in('refA','refB','refC'):
    from mathutils import Matrix
    q=cialo.PUNKTY['kamery']['ABC'.index(k[-1])];Rm=foto.Ro.from_rotvec(q[:3]).as_matrix();s_=np.exp(q[5]);x0,y0,w_,h_=dict(refA=(1,0,240,358),refB=(244,0,275,358),refC=(521,0,197,358))[k];M=np.eye(4);M[:3,:3]=np.stack([Rm[0],Rm[2],-Rm[1]],1);M[:3,3]=przen(foto.O_-Rm[1]*q[6]);ko.matrix_world=Matrix(M.tolist());ka.sensor_fit='HORIZONTAL';ka.lens=s_*q[6]*36/w_;ka.shift_x=(x0+w_/2-q[3])/w_;ka.shift_y=-(y0+h_/2-q[4])/w_;asp=h_/w_;ka.dof.use_dof=False
  else:
    p,c,f_,asp=UST[k];ka.sensor_fit='AUTO';ka.shift_x=ka.shift_y=0;ko.location=p;ko.rotation_euler=(Vector(c)-Vector(p)).to_track_quat('-Z','Y').to_euler();ka.lens=f_;ka.dof.use_dof=not k.startswith('obr');ka.dof.focus_distance=(Vector(p)-Vector(c)).length-(.10 if k in('przod','polprofil','popiersie') else 0);ka.dof.aperture_fstop=8
  bpy.context.view_layer.update();pk=A(ko.matrix_world.translation)
  for g_ in GALKI:
    dk=nor(pk-A(g_.location));az=np.clip(math.atan2(dk[0],-dk[1]),-.40,.40)*(.8 if abs(dk[0])<.3 else .45);el=np.clip(math.asin(dk[2])*.4,-.05,.05);g_.rotation_euler=(-el*.9,0,az*.9)
  dz_=A(ko.matrix_world.to_3x3()@Vector((0,0,-1)));bpy.data.objects['tlo'].rotation_euler=(0,0,math.atan2(-dz_[0],dz_[1]))   # tło zawsze za postacią
  R.resolution_x=SZER;R.resolution_y=int(SZER*asp);R.filepath=f"{WY}/w_{k}{'_n' if MINA=='neutral' else ''}.png";bpy.ops.render.render(write_still=True);print('gotowe',k,flush=True)
