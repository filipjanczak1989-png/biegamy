# Wzorzec jakości: render śledzeniem promieni (Cycles), bez ograniczeń przeglądarki. python -I wzorzec.py <katalog> <kadr,kadr…> [próbki] [szer]
import os,sys,math,numpy as np
KAT=os.path.dirname(os.path.abspath(__file__));KADRY,PROB,SZER=sys.argv[2].split(','),int((sys.argv+['64']*3)[3]) if len(sys.argv)>3 else 64,int(sys.argv[4]) if len(sys.argv)>4 else 700
Z=open(KAT+'/buduj.py').read();Z=Z[:Z.index("# --- włosy: pojedyncze")];os.environ['WZORZEC']='1';exec(compile(Z,KAT+'/buduj.py','exec'))
import pickle;C2={c['naz']:c for c in pickle.load(open(WY+'/czesci.pkl','rb'))['CZ']}
bpy.ops.wm.read_factory_settings(use_empty=True);SC=bpy.context.scene
# wyraz twarzy wpisany w siatkę: życzliwy, lekko niesymetryczny
WYR=dict(usmiech=1.25,policzki_gora=1.0,mruz_l=.30,mruz_p=.42,brew_gora_l=.75,brew_gora_p=.45,oko_szeroko_l=.55,oko_szeroko_p=.5,usta_otwarte=.0)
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
# skóra: rozpraszanie pod powierzchnią, pory i drobna siateczka jako prawdziwa nierówność
m,t,b=mat('skora',Roughness=.44,Subsurface_Weight=.9,Subsurface_Scale=.0032,Subsurface_Radius=(1,.32,.16),Coat_Weight=.06,Coat_Roughness=.35);i=obr_(t,WY+'/skora.webp');t.links.new(i.outputs[0],b.inputs['Base Color']);
nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.45;t.links.new(obr_(t,WY+'/skora-n.webp',False).outputs[0],nm.inputs['Color'])
vo=t.nodes.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=900;c=t.nodes.new('ShaderNodeTexCoord');t.links.new(c.outputs['Object'],vo.inputs['Vector']);n1=garb(t,b,vo.outputs['Distance'],.5,.0005,nm.outputs[0]);garb(t,b,szum_(t,260,6).outputs[0],.28,.0009,n1)
g=dodaj('glowa',v[S1],T1,m,U1,2);dodaj('dlonie',C2['dlonie']['P'],C2['dlonie']['T'],m,C2['dlonie']['UV'],2)
for s in 'lp':
  c=[c for c in CZ if c['naz']=='oko_'+s][0];mo,to,bo=mat('oko'+s,Roughness=.12,Coat_Weight=1.,Coat_Roughness=.0,Coat_IOR=1.376,Subsurface_Weight=.25,Subsurface_Scale=.002);to.links.new(obr_(to,WY+'/oko.webp').outputs[0],bo.inputs['Base Color']);dodaj('oko'+s,c['P']+c['srodek'],c['T'],mo,c['UV'],1)
c=[c for c in CZ if c['naz']=='usta'][0];P=c['P'].copy()
for k,x in WYR.items():P=P+c['m'].get(k,0)*x
me_,te,be=mat('emalia',Roughness=.22,Subsurface_Weight=.4,Subsurface_Scale=.002);a=te.nodes.new('ShaderNodeVertexColor');a.layer_name='kolor';te.links.new(a.outputs[0],be.inputs['Base Color']);dodaj('usta',P,c['T'],me_,None,1,c['kolor'])
# --- włosy jako krzywe z prawdziwym modelem włosa
def wlos_mat(n,mel,rz=.32):
  m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();h=t.nodes.new('ShaderNodeBsdfHairPrincipled');h.parametrization='COLOR';h.inputs['Color'].default_value=(*A([1,.985,.95])*mel,1);h.inputs['Roughness'].default_value=rz;h.inputs['Radial Roughness'].default_value=.5;h.inputs['Random Roughness'].default_value=.3;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(h.outputs[0],o.inputs[0]);return m
def krzywe(n,C,r,m):
  N,K,_=C.shape;h=bpy.data.hair_curves.new(n);h.add_curves([K]*N);h.attributes['position'].data.foreach_set('vector',C.astype(np.float32).ravel());a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');pr=(1-np.linspace(0,1,K)**2.2*.88)[None]*np.asarray(r).reshape(-1,1);a.data.foreach_set('value',np.broadcast_to(pr,(N,K)).astype(np.float32).ravel());h.materials.append(m);o=bpy.data.objects.new(n,h);SC.collection.objects.link(o);return o
TG=TB[(glowa_w[TB]).all(1)];cent=v[TG].mean(1);pole=np.linalg.norm(np.cross(v[TG[:,1]]-v[TG[:,0]],v[TG[:,2]]-v[TG[:,0]]),axis=1);x_,y_,z_=cent.T;Nc=NB[TG].mean(1)
def korz(maska,n):
  k=np.where(maska)[0];i=rng.choice(k,n,p=pole[k]/pole[k].sum());a=rng.random((n,2));a=np.where(a.sum(1,keepdims=True)>1,1-a,a);b=np.stack([1-a.sum(1),a[:,0],a[:,1]],1);tr=TG[i];return (v[tr]*b[...,None]).sum(1),nor((NB[tr]*b[...,None]).sum(1))
def rosnij(P0,N0,kier,dl,seg=9,odst=.002,ciez=.1,skret=.08,kepki=0,zbicie=.5,fala=.0):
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
  return C
gora=nos[2]-.0125+WYR['usmiech']*.001;uz=usta_z+.002
mw=(z_<gora+.003)&(z_>uz+.0025)&(abs(x_)<.040)&(y_<nos[1]+.055)&(Nc[:,1]<-.05)&(z_<gora+.003-(abs(x_)/.040)**2*.008)
siwy=wlos_mat('siwy',.80,.28);ciem=wlos_mat('szpak',.20)
def was():
  P,N=korz(mw,5200);s=P[:,0]/.036;k=np.stack([np.sign(s)*(.06+1.30*abs(s)**.8),-.42+.25*abs(s),-.95+.18*abs(s)],1);d=.0155+.010*abs(s)+.005*rng.random(len(s));C=rosnij(P,N,k,d,10,.0050,.10,.09,240,.55);jas=rng.random(len(s))<.86;krzywe('was',C[jas],.000062+.00002*rng.random(jas.sum()),siwy);krzywe('was2',C[~jas],.00006*np.ones((~jas).sum()),ciem)
was();ol=OS['l']
def brwi_():
  dz=WYR['brew_gora_l']*.0025;u=(abs(x_)-(ol[0]-.021))/.047;luk=brew_z-.0045+dz+.007*np.sin(np.clip(u,0,1)*2.2)-.004*np.clip(u,0,1);P,N=korz((u>0)&(u<1)&(abs(z_-luk)<.0066*(1-.5*np.clip(u,0,1)))&(y_<ol[1]+.014),2300);u=(abs(P[:,0])-ol[0]+.021)/.047;k=np.stack([np.sign(P[:,0])*(.30+1.1*u),-.35+0*u,.95-1.35*u],1);C=rosnij(P,N,k,.0085+.0055*rng.random(len(u)),7,.0028,.05,.14,130,.4);j=rng.random(len(u))<.58;krzywe('brwi',C[j],.000095*np.ones(j.sum()),siwy);krzywe('brwi2',C[~j],.00009*np.ones((~j).sum()),ciem)
brwi_()
def reszta():
  # boki i tył, zarost jednodniowy, meszek na policzkach i uszach
  uy=v[np.argmax(v[:NC,0]*glowa_w),1];mb=(abs(x_)>.052)&(z_>ol[2]-.055)&(z_<ol[2]+.05)&(y_>uy-.045)&(abs(x_)<v[:NC][glowa_w][:,0].max()-.012)&((y_>uy+.022)|(y_<uy-.012));P,N=korz(mb,6500);k=np.stack([np.sign(P[:,0])*.1,.55+0*P[:,0],-.95+0*P[:,0]],1);C=rosnij(P,N,k,.016+.008*rng.random(len(P)),7,.0025,.05,.12,300,.4);j=rng.random(len(P))<.7;krzywe('boki',C[j],.000045*np.ones(j.sum()),siwy);krzywe('boki2',C[~j],.000045*np.ones((~j).sum()),ciem)
  mz=(z_<usta_z+.012)&(z_>szyja_z+.005)&(y_<uy-.02)&~mw;P,N=korz(mz,5200);C=rosnij(P,N,N*.9+A([0,-.1,-.5]),.0011+.0007*rng.random(len(P)),2,.0,.0,.25);krzywe('zarost',C,.00004*np.ones(len(P)),siwy)
  P,N=korz((y_<uy+.03)&(z_<brew_z+.03),15000);C=rosnij(P,N,N*.35+A([0,.1,-.9]),.0014+.0012*rng.random(len(P)),3,.0002,.0,.3);krzywe('meszek',C,.000009*np.ones(len(P)),siwy)
reszta()
def rzesy():
  # brzeg powieki: punkty skóry najbliższe gałce
  for s,zn in(('l',1),('p',-1)):
    c0=OS[s];d=np.linalg.norm(v[:NC]-c0,axis=1);k=np.where((d<OR*1.12)&(v[:NC,1]<c0[1]-OR*.45)&(v[:NC,2]>c0[2]+.001))[0]
    if len(k)<6:print('rzesy brak',len(k));continue
    q=v[k][np.argsort(v[k,0])];xs=rng.uniform(q[0,0],q[-1,0],80);P=np.stack([np.interp(xs,q[:,0],q[:,i]) for i in range(3)],1);N=nor(P-c0);C=np.stack([P+N*(.0062*t)+A([0,-.0012*t,.0025*t*t-.0012*t]) for t in np.linspace(0,1,6)],1);krzywe('rzesy'+s,C,.000035*np.ones(len(P)),ciem)
rzesy()
# --- odzież
for nz,ile in(('czapka',2),('wywiniecie',2),('bluza',1),('spodnie',1)):
  c=C2[nz];m,t,b=mat(nz,Roughness=.9,Sheen_Weight=.22 if nz in('bluza','spodnie') else .12,Sheen_Roughness=.4);i=obr_(t,f"{WY}/{c['mat']}.webp");t.links.new(i.outputs[0],b.inputs['Base Color']);nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=1. if nz in('bluza','spodnie') else .7;t.links.new(obr_(t,f"{WY}/{c['mat']}-n.webp",False).outputs[0],nm.inputs['Color']);garb(t,b,szum_(t,1500,2).outputs[0],.35,.0006,nm.outputs[0]);dodaj(nz,c['P'],c['T'],m,c['UV'],ile)
def wloczka():
  # wystające włókna: bez nich dzianina wygląda jak guma
  m,t,b=mat('wlokno',Base_Color='#3a4a72',Roughness=.8)
  for nz,ile in(('czapka',7000),('wywiniecie',8000)):
    c=C2[nz];T=np.asarray(c['T']);p=np.linalg.norm(np.cross(c['P'][T[:,1]]-c['P'][T[:,0]],c['P'][T[:,2]]-c['P'][T[:,0]]),axis=1);i=rng.choice(len(T),ile,p=p/p.sum());w=rng.dirichlet([1,1,1],ile);P=(c['P'][T[i]]*w[...,None]).sum(1);N=nor((c['N'][T[i]]*w[...,None]).sum(1));k=nor(np.cross(N,rng.normal(0,1,(ile,3))));dl=.0018+.0028*rng.random(ile);C=np.stack([P+k*(dl*t)[:,None]+N*(dl*(.9*np.sin(t*2.6)))[:,None]+rng.normal(0,.00012,(ile,3)) for t in np.linspace(0,1,5)],1);krzywe('fuz_'+nz,C,.000014*np.ones(ile),m)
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
# --- światło portretowe i kamera
def swiatlo(p,cel,e,s,k):
  l=bpy.data.lights.new('s','AREA');l.energy=e;l.size=s;l.color=k;o=bpy.data.objects.new('s',l);o.location=p;o.rotation_euler=(Vector(cel)-Vector(p)).to_track_quat('-Z','Y').to_euler();SC.collection.objects.link(o)
swiatlo((1.3,-1.9,2.35),(0,0,1.45),46,.9,(1,.93,.84));swiatlo((-1.9,-1.5,1.6),(0,0,1.4),13,1.6,(.86,.92,1));swiatlo((-1.2,1.4,2.3),(0,0,1.5),26,.6,(1,.86,.72));swiatlo((1.5,1.3,1.9),(0,0,1.4),10,.6,(.9,.95,1));swiatlo((0,-1.6,.75),(0,0,1.5),5,1.2,(1,.95,.9))
w=bpy.data.worlds.new('w');SC.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.46,.52,1);w.node_tree.nodes['Background'].inputs[1].default_value=.38
mt,_,_=mat('tlo',Base_Color='#8f979d',Roughness=1.);tl=dodaj('tlo',A([[-9,3.2,-1],[9,3.2,-1],[9,3.2,7],[-9,3.2,7]]),[[0,1,2],[0,2,3]],mt)
if 'postac' in KADRY:dodaj('ziemia',A([[-9,-9,-.024],[9,-9,-.024],[9,4,-.024],[-9,4,-.024]]),[[0,1,2],[0,2,3]],mt)
ka=bpy.data.cameras.new('k');ko=bpy.data.objects.new('k',ka);SC.collection.objects.link(ko);SC.camera=ko;R=SC.render;R.engine='CYCLES';SC.cycles.samples=PROB;SC.cycles.use_denoising=True;SC.cycles.max_bounces=8;SC.cycles.transparent_max_bounces=8;SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=.05;R.threads_mode='AUTO'
UST=dict(przod=((.10,-1.9,1.60),(0,-.03,1.572),150,1.,1),polprofil=((1.18,-1.45,1.62),(0,-.02,1.572),150,1.,1),profil=((1.9,-.05,1.60),(0,-.03,1.572),150,1.,1),popiersie=((.35,-2.5,1.50),(0,-.03,1.38),70,1.25,1),stoper=((.18,-.75,1.36),(0,-.17,1.262),95,1.,1),postac=((1.4,-4.6,1.15),(0,0,.86),70,1.5,1))
for k in KADRY:
  p,c,f,asp,_=UST[k];ko.location=p;ko.rotation_euler=(Vector(c)-Vector(p)).to_track_quat('-Z','Y').to_euler();ka.lens=f;ka.dof.use_dof=True;ka.dof.focus_distance=(Vector(p)-Vector((0,-.13,c[2]))).length;ka.dof.aperture_fstop=5.6;R.resolution_x=SZER;R.resolution_y=int(SZER*asp);R.filepath=f'{WY}/w_{k}.png';bpy.ops.render.render(write_still=True);print('gotowe',k,flush=True)
