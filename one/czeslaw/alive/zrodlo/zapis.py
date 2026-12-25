if 'CZ' not in globals():
  # samodzielnie: python -I zapis.py <katalog> po wcześniejszym buduj.py
  import sys,os,json,math,pickle,numpy as np,bpy
  from PIL import Image
  WY=sys.argv[1];globals().update(pickle.load(open(WY+'/czesci.pkl','rb')));A=np.array;nor=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
  def czworka(M):
    J=np.argsort(-M,1)[:,:4];W=np.take_along_axis(M,J,1);s=W.sum(1,keepdims=True);W=np.where(s>0,W/np.maximum(s,1e-9),[1,0,0,0]);J=np.where(W>0,J,0);return J.astype(np.uint8),W.astype(np.float32)
else:MOR=list(mim)
# Zapis GLB bez obrazów w środku: polityka One nie dopuszcza adresów blob:, więc tekstury leżą obok i wczytuje je silnik postaci.
import struct
yup=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1);PRZ=A([0,0,POD])
for c in CZ:   # kość stopera doszła na końcu, starsze części mają te same numery kości
  c['P']=np.asarray(c['P'],float)
def zapisz_glb(sc,CZ,mor=MOR,KOL=KOL,KP=KP,RODZ=RODZ,obraz=None):
  KI={k:i for i,k in enumerate(KOL)}
  bufs=[];views=[];acc=[]
  def dodaj(a,typ,tar=None,norm=False,mm=False):
    b=a.tobytes();off=sum(len(x) for x in bufs);pad=(-len(b))%4;vw=dict(buffer=0,byteOffset=off,byteLength=len(b))
    if tar:vw['target']=tar
    if tar==34962 and a.ndim>1:vw['byteStride']=a.shape[1]*a.itemsize
    bufs.append(b+b'\0'*pad);views.append(vw);n=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)[typ];x=dict(bufferView=len(views)-1,componentType={'f4':5126,'u4':5125,'u2':5123,'u1':5121,'i1':5120,'i2':5122}[a.dtype.str[1:]],count=len(a),type=typ)
    if norm:x['normalized']=True
    if mm:x['min']=a[:,:n].min(0).tolist();x['max']=a[:,:n].max(0).tolist()
    acc.append(x);return len(acc)-1
  wez=[];mats=[];meshes=[];nodes=[]
  for i,k in enumerate(KOL):nodes.append(dict(name=k,translation=(yup((KP[i]+(PRZ if RODZ[i]<0 else 0)-(KP[RODZ[i]] if RODZ[i]>=0 else 0))[None])[0]).tolist()))
  for i,r in enumerate(RODZ):
    if r>=0:nodes[r].setdefault('children',[]).append(i)
  nk=len(nodes);ibm=np.tile(np.eye(4,dtype=np.float32),(nk,1,1));ibm[:,3,:3]=-yup(KP+PRZ);ib=dodaj(ibm.reshape(nk,16),'MAT4');acc[ib].pop('byteStride',None);tri=0
  for c in CZ:
    P,N,UVc,T,K=c['P'],c['N'],c['UV'],c['T'],c.get('kolor');J,W=c['J'],c['W'];m=c['m']
    if c['mat'] not in mats:mats.append(c['mat'])
    at={'POSITION':dodaj((yup(P+PRZ) if 'kosc' not in c else yup(P)).astype('<f4'),'VEC3',34962,mm=True)};n8=np.zeros((len(P),4),'i1');n8[:,:3]=np.round(yup(np.asarray(N))*127);at['NORMAL']=dodaj(n8,'VEC3',34962,True)
    if abs(np.asarray(UVc)).sum()>0:at['TEXCOORD_0']=dodaj(np.asarray(UVc).astype('<f4'),'VEC2',34962)
    if K is not None:
      lin=np.where(K<=.04045,K/12.92,((K+.055)/1.055)**2.4);k8=np.full((len(P),4),255,'u1');k8[:,:3]=np.round(np.clip(lin,0,1)*255);at['COLOR_0']=dodaj(k8,'VEC4',34962,True)
    pr=dict(attributes=at,material=mats.index(c['mat']));T=np.asarray(T);pr['indices']=dodaj(T.reshape(-1).astype('<u2' if len(P)<65535 else '<u4'),'SCALAR',34963);tri+=len(T);me=dict(name=c['naz'],primitives=[pr]);nd_=dict(name=c['naz'],mesh=len(meshes))
    ms=[k for k in mor if k in m]
    if ms:
      pr['targets']=[]
      for k in ms:
        d=yup(m[k]);i2=np.zeros((len(P),4),'<i2');i2[:,:3]=np.clip(np.round(d*32767),-32767,32767);pr['targets'].append({'POSITION':dodaj(i2,'VEC3',34962,True,True)});a=acc[-1]
      me['extras']={'targetNames':ms};me['weights']=[0]*len(ms)
    if 'kosc' in c:
      nd_['translation']=yup((c['srodek']-KP[KI[c['kosc']]])[None])[0].tolist();nodes.append(nd_);nodes[KI[c['kosc']]].setdefault('children',[]).append(len(nodes)-1)
    else:
      at['JOINTS_0']=dodaj(J,'VEC4',34962);w8=np.round(W*255).astype(int);w8[:,0]+=255-w8.sum(1);at['WEIGHTS_0']=dodaj(np.clip(w8,0,255).astype('u1'),'VEC4',34962,True);nd_['skin']=0;nodes.append(nd_);wez.append(len(nodes)-1)
    meshes.append(me)
  g=dict(asset=dict(version='2.0',generator='BiegaMy, Wieslaw',copyright='Siatka bazowa i jednostki mimiki: MakeHuman, CC0'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0]+wez)],nodes=nodes,meshes=meshes,skins=[dict(inverseBindMatrices=ib,joints=list(range(nk)),skeleton=0)],materials=[dict(name=x) for x in mats],accessors=acc,bufferViews=views,buffers=[dict(byteLength=sum(map(len,bufs)))])
  if obraz:g['extensionsUsed'].append('EXT_texture_webp');g['images']=[dict(uri=obraz,mimeType='image/webp')];g['textures']=[dict(extensions=dict(EXT_texture_webp=dict(source=0)))];g['materials']=[dict(name='wieslaw',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.82))]
  js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((-len(js))%4);bi=b''.join(bufs);open(sc,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(bi))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bi),b'BIN\0')+bi);print(os.path.basename(sc),'trojkaty',tri,'MB',round(os.path.getsize(sc)/1e6,2),'czesci',len(meshes))

# --- odchudzanie: siatka jest spawana po położeniu, upraszczana w Blenderze, a morfy, wagi i normalne wracają z najbliższego miejsca oryginału
def odetnij(c,ulamek,poszerz):
  b=2*(c['seg']+1);n=max(1,int(c['pasm']*ulamek));N0=c['pasm'];kto=np.sort(np.random.default_rng(2).permutation(N0)[:n]);ix=(kto[:,None]*b+np.arange(b)).ravel();P=c['P'][ix].copy();sr=(P[0::2]+P[1::2])/2;P[0::2]=sr+(P[0::2]-sr)*poszerz;P[1::2]=sr+(P[1::2]-sr)*poszerz
  sg=c['seg'];i=np.arange(n)[:,None]*b+2*np.arange(sg)[None];i=i.ravel();T=np.concatenate([np.stack([i,i+1,i+2],1),np.stack([i+1,i+3,i+2],1)]);return dict(c,P=P,N=c['N'][ix],UV=c['UV'][ix],T=T,J=c['J'][ix],W=c['W'][ix],kolor=c['kolor'][ix],m={k:m[ix] for k,m in c['m'].items()},pasm=n)
def uprosc(c,cel,chron=None,szwy=True):
  T=np.asarray(c['T']);P=c['P']
  if len(T)<=cel:return c
  kl,inv=np.unique(np.round(P,6),axis=0,return_inverse=True);inv=inv.ravel();pr=np.zeros(len(kl),int);pr[inv]=np.arange(len(P));Tw=inv[T];ok=(Tw[:,0]!=Tw[:,1])&(Tw[:,1]!=Tw[:,2])&(Tw[:,0]!=Tw[:,2]);T=T[ok];Tw=Tw[ok]
  me=bpy.data.meshes.new('u');me.from_pydata(P[pr].tolist(),[],Tw.tolist());uv=me.uv_layers.new()
  if len(me.polygons)!=len(T):print('UWAGA',c['naz'],len(me.polygons),len(T))
  uv.data.foreach_set('uv',np.asarray(c['UV'],np.float32)[T].reshape(-1));o=bpy.data.objects.new('u',me);bpy.context.collection.objects.link(o);mo=o.modifiers.new('d','DECIMATE')
  szew=(np.bincount(inv,minlength=len(kl))>1)&szwy
  if chron is not None or szew.any():
    g=o.vertex_groups.new(name='g');w=(np.ones(len(kl)) if chron is None else chron(P[pr]))*np.where(szew,.0,1);[g.add([i],float(x),'REPLACE') for i,x in enumerate(w)];mo.vertex_group='g';mo.vertex_group_factor=8
  mo.ratio=cel/len(T);mo.use_collapse_triangulate=True;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;e.calc_loop_triangles();PP=np.zeros(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',PP);PP=PP.reshape(-1,3);NE=np.zeros_like(PP);e.vertices.foreach_get('normal',NE.reshape(-1)) if 0 else None;NE=np.array([x.normal[:] for x in e.vertices]);U=np.zeros(len(e.loops)*2,np.float32);e.uv_layers[0].data.foreach_get('uv',U);U=U.reshape(-1,2);d={};src=[];uu=[];TT=[]
  for t in e.loop_triangles:
    q=[]
    for l in t.loops:
      a=e.loops[l].vertex_index;k=(a,round(float(U[l,0]),4),round(float(U[l,1]),4))
      if k not in d:d[k]=len(src);src.append(a);uu.append(U[l])
      q.append(d[k])
    TT.append(q)
  bpy.data.objects.remove(o);src=np.array(src);PQ=PP[src].astype(float);from scipy.spatial import cKDTree
  S=.012;D,I=cKDTree(np.concatenate([P,c['N']*S],1)).query(np.concatenate([PQ,NE[src]*S],1),k=3);w=1/(D+1e-4)**2;w/=w.sum(1,keepdims=True);mieszaj=lambda A_:(np.asarray(A_)[I]*w[...,None]).sum(1);r=dict(c,P=PQ,N=nor(mieszaj(c['N'])),UV=np.array(uu),T=np.array(TT),m={k:mieszaj(m).astype(np.float32) for k,m in c['m'].items()})
  if c.get('kolor') is not None:r['kolor']=np.asarray(c['kolor'])[I[:,0]]
  if c['J'] is not None:
    M=np.zeros((len(PQ),len(KOL)))
    for q in range(3):
      for h in range(4):np.add.at(M,(np.arange(len(PQ)),c['J'][I[:,q],h]),w[:,q]*c['W'][I[:,q],h])
    r['J'],r['W']=czworka(M)
  return r
# oddech i bezwładność brzucha: jeden wspólny morf bluzy i ściągacza
for c in CZ:
  if c['naz'] in('bluza','dol_bluzy','stojka'):
    P=c['P'];k=np.exp(-((P[:,2]-1.10)/.16)**2)*(np.abs(P[:,0])<.26)*np.clip((.10-P[:,1])/.12,0,1);kp=np.exp(-((P[:,2]-1.33)/.10)**2)*(np.abs(P[:,0])<.2)*np.clip((.05-P[:,1])/.1,0,1)
    if c['naz']!='stojka':c['m']=dict(c['m'],brzuch=(np.stack([P[:,0]*.10,-np.ones(len(P))*.012,np.ones(len(P))*.003],1)*k[:,None]).astype(np.float32),piers=(np.stack([P[:,0]*.03,-np.ones(len(P))*.006,np.ones(len(P))*.005],1)*kp[:,None]).astype(np.float32))
MOR=MOR+[k for k in('brzuch','piers') if k not in MOR]
twarzy=lambda P:np.clip(1-np.minimum(np.linalg.norm((P-A([0,-.135,1.545]))/[1.2,1,.7],axis=1)/.045,np.linalg.norm((np.abs(P*[1,0,0])+P*[0,1,1]-A([.031,-.125,1.60]))/[1.3,1,.9],axis=1)/.022),0,1)
def zestaw(cele,wl,szwy=True):
  R=[]
  for c in CZ:
    n=c['naz'];b=n.split('_')[0].rstrip('0123456789')
    if n in wl or b in wl:
      u,p_=wl.get(n,wl.get(b));
      if u:R.append(odetnij(c,u,p_))
      continue
    k=cele.get(n,cele.get(b));
    if k==0:continue
    R.append(uprosc(c,k,(lambda P:1-twarzy(P)) if n=='glowa' else None,szwy) if k else c)
  return R
zapisz_glb(WY+'/wieslaw-wysoki.glb',CZ)
if not os.environ.get('TYLKO_WYSOKI'):
  zapisz_glb(WY+'/wieslaw-pelny.glb',zestaw(dict(glowa=4500,dlonie=2700,oko=320,usta=1000,czapka=1300,wywiniecie=700,bluza=3000,spodnie=1900,stojka=520,mankiet=240,dol=460,sciagacz=170,but=640,podeszwa=280,sznur=44,sznurek=420,stoper=260,koronka=40,guzik=40,uszko=60),dict(was=(.20,2.3),brwi=(.28,1.9),boki=(.13,3))))
  # świat: jedna tekstura, jeden materiał, bez kości palców
  AT=512;at=Image.new('RGB',(AT,AT),'white');PO=dict(skora=(0,0,256),bluza=(256,0,256),spodnie=(0,256,128),czapka=(128,256,128),but_l=(256,256,128),but_r=(384,256,128),oko=(0,384,64),tarcza=(64,384,64))
  for k,(x,y,s_) in PO.items():at.paste(Image.open(f'{WY}/{k}.webp').convert('RGB').resize((s_,s_),Image.LANCZOS),(x,y))
  at.save(WY+'/wieslaw-swiat.webp',quality=88);Z=zestaw(dict(glowa=1250,dlonie=520,oko=70,usta=120,czapka=320,wywiniecie=200,bluza=780,spodnie=460,stojka=110,mankiet=48,dol=100,sciagacz=44,but=150,podeszwa=90,sznur=0,sznurek=90,stoper=70,koronka=0,guzik=0,uszko=0),dict(was=(.03,6.5),brwi=(.035,6),boki=(.018,8)),False)
  pal=[i for i,k in enumerate(KOL) if k.split('_')[0] in('thumb','index','middle','ring','pinky')];kosci=[i for i in range(len(KOL)) if i not in pal];nowa={o_:n_ for n_,o_ in enumerate(kosci)}
  for i in pal:nowa[i]=nowa[KI['hand_'+KOL[i][-1]]]
  MS=['usta_otwarte','powieka_l','powieka_p','usmiech','brew_gora_l','brew_gora_p','brew_dol_l','brew_dol_p'];bufor=dict(P=[],N=[],UV=[],T=[],J=[],W=[],kolor=[],m={k:[] for k in MS});nn=0
  for c in Z:
    n=len(c['P']);P=c['P'];J,W=c['J'],c['W']
    if 'kosc' in c:P=P+c['srodek'];J=np.zeros((n,4),np.uint8);J[:,0]=KI['head'];W=np.zeros((n,4),np.float32);W[:,0]=1
    M=np.zeros((n,len(kosci)))
    for h in range(4):np.add.at(M,(np.arange(n),[nowa[int(x)] for x in J[:,h]]),W[:,h])
    J,W=czworka(M);x,y,s_=PO.get(c['mat'],(200,400,1));U=(np.clip(np.asarray(c['UV']),.004,.996)*s_+[x,y])/AT if c['mat'] in PO else np.full((n,2),(200/AT,420/AT));K=c.get('kolor');K=np.ones((n,3)) if K is None else np.asarray(K)*(.75 if c['mat']=='sciagacz' else 1)
    for k,q in dict(P=P,N=c['N'],UV=U,T=np.asarray(c['T'])+nn,J=J,W=W,kolor=K).items():bufor[k].append(q)
    for k in MS:bufor['m'][k].append(c['m'].get(k,np.zeros((n,3),np.float32)))
    nn+=n
  sw={k:np.concatenate(q) for k,q in bufor.items() if k!='m'};sw.update(naz='wieslaw',mat='wieslaw',m={k:np.concatenate(q) for k,q in bufor['m'].items()})
  zapisz_glb(WY+'/wieslaw-swiat.glb',[sw],MS,[KOL[i] for i in kosci],KP[kosci],[nowa[RODZ[i]] if RODZ[i]>=0 else -1 for i in kosci],obraz='wieslaw-swiat.webp')
