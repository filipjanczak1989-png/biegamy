# Stoper A: czarny elektroniczny stoper trenerski z LCD, trzema przyciskami i pomarańczową smyczą. Wariant C to ta sama bryła w dłoni.
SMY=os.environ.get('SMYCZ','czarna')
def lcd(p):
  from PIL import ImageDraw
  W,H=768,512;im=Image.new('RGB',(W,H),'#b4bfa6');d=ImageDraw.Draw(im);SEG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'}
  def cyf(z,x,y,w,h,g,k):
    s=.10*h
    def pl(q):d.polygon([(x+w*a+(h-h*b)*.10,y+h*b) for a,b in q],fill=k)
    t=g/w;u=g/h;R=dict(a=[(.08,0),(.92,0),(.92-t,u),(.08+t,u)],g=[(.08,.5),(.08+t*.6,.5-u/2),(.92-t*.6,.5-u/2),(.92,.5),(.92-t*.6,.5+u/2),(.08+t*.6,.5+u/2)],d=[(.08+t,1-u),(.92-t,1-u),(.92,1),(.08,1)],f=[(0,.03),(t,.03+u),(t,.48-u/2),(0,.48)],b=[(1,.03),(1,.48),(1-t,.48-u/2),(1-t,.03+u)],e=[(0,.52),(t,.52+u/2),(t,.97-u),(0,.97)],c=[(1,.52),(1,.97),(1-t,.97-u),(1-t,.52+u/2)])
    for c in SEG[z]:pl(R[c])
  def napis(tx,x,y,w,h,g):
    for z in tx:
      if z in':.':
        for yy in((.3,.7) if z==':' else (.94,)):d.ellipse([x+4,y+h*yy-g*.6,x+4+g*1.2,y+h*yy+g*.6],fill='#1b2119')
        x+=g*2.4
      else:cyf(z,x,y,w,h,g,'#1b2119');x+=w*1.24
  napis('03:12',48,190,92,220,22);napis('48',590,300,60,110,14);napis('1',60,50,40,84,11);napis('03:15',400,50,46,84,11);d.rectangle([40,155,W-40,159],fill='#5d6755');im.save(p,quality=92)
lcd(WY+'/lcd.png')
def bryla(obrys,prof,n=72):
  # obrys: funkcja kąta → (x,z); prof: lista (skala do środka w m, y)
  a=np.linspace(0,2*math.pi,n,endpoint=False);B=A([obrys(x) for x in a]);t=np.roll(B,-1,0)-np.roll(B,1,0);k=nor(np.stack([t[:,1],-t[:,0]],1));k*=np.sign((k*B).sum());V=[];F=[]
  for o,y in prof:V+= [[*(B[i]+k[i]*o)[:1],y,(B[i]+k[i]*o)[1]] for i in range(n)]
  m=len(prof);F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)];V+=[[0,prof[0][1],0],[0,prof[-1][1],0]];F2=[(len(V)-2,(j+1)%n,j) for j in range(n)]+[(len(V)-1,(m-1)*n+j,(m-1)*n+(j+1)%n) for j in range(n)];return A(V),np.concatenate([troj(F),A(F2)])
def nadel(w,h,p,zw=0):
  def f(a):s,c=math.sin(a),math.cos(a);r=(abs(s/w)**p+abs(c/h)**p)**(-1/p);z=r*c;return (r*s*(1+zw*z/h),z)
  return f
def stoper_a(poz,obr=None):
  W_=.0315;H_=.0355;G=[]
  cz,_,_=mat('st_korpus',Base_Color='#101113',Roughness=.42,Coat_Weight=.15);gu,_,_=mat('st_guma',Base_Color='#1c1d20',Roughness=.7);pom,_,_=mat('st_pom',Base_Color='#f0601a' if SMY=='pom' else '#26282c',Roughness=.5);zol,_,_=mat('st_zol',Base_Color='#b79a3c',Roughness=.5);sz,_,_=mat('st_szara',Base_Color='#b9bdc2',Roughness=.35,Metallic=.7);ek,te,be=mat('st_lcd',Roughness=.18,Coat_Weight=1.,Coat_Roughness=.02);te.links.new(obr_(te,WY+'/lcd.png').outputs[0],be.inputs['Base Color'])
  def d(n,V,F,m,sub=1,UV=None):o=dodaj(n,V,F,m,UV,sub,spaw=False);G.append(o);return o
  V,F=bryla(nadel(W_,H_,3.2,.10),[(-.004,.0085),(-.0008,.0078),(0,.005),(0,-.003),(-.0010,-.0062),(-.0032,-.0076),(-.0045,-.0078)]);d('st_korpus',V,F,cz)
  V,F=bryla(nadel(W_,H_,3.2,.10),[(.0002,.0022),(.0013,.0018),(.0013,-.0008),(.0002,-.0012)]);d('st_pas',V,F,pom)
  # ramka i szkło wyświetlacza
  V,F=bryla(nadel(.0250,.0178,5),[(.0008,-.0074),(.0008,-.0088),(-.0008,-.0092),(-.0014,-.0084)]);V[:,2]+=-.0035;d('st_ramka',V,F,sz)
  e=.0232;f=.0157;V=A([[-e,-.0087,-f],[e,-.0087,-f],[e,-.0087,f],[-e,-.0087,f]]);V[:,2]+=-.0035;d('st_lcd',V,A([[0,1,2],[0,2,3]]),ek,0,A([[0,1],[1,1],[1,0],[0,0]]))
  # trzy przyciski na górze, środkowy z uchem na smycz
  for x,r,k,m in((-.0195,.0056,-26,zol),(.0195,.0056,26,zol),(0,.0062,0,gu)):
    V,F=bryla(nadel(r,r,2),[(-.001,0),(0,.0006),(0,.0058),(-.0009,.0072),(-.0022,.0077)],32);q=math.radians(k);z=.0335 if x==0 else .0300;V=np.stack([V[:,0]*math.cos(q)+V[:,1]*math.sin(q)+x,V[:,2]*.95,-V[:,0]*math.sin(q)+V[:,1]*math.cos(q)+z],1);d('st_przycisk',V,F,m)
  import bmesh
  a=np.linspace(0,2*math.pi,25)[:-1];b=np.linspace(0,2*math.pi,11)[:-1];V=A([[(.0052+.0011*math.cos(y))*math.sin(x),.0011*math.sin(y),.0455+(.0052+.0011*math.cos(y))*math.cos(x)] for x in a for y in b]);F=troj([(i*10+j,((i+1)%24)*10+j,((i+1)%24)*10+(j+1)%10,i*10+(j+1)%10) for i in range(24) for j in range(10)]);d('st_kolko',V,F,sz)
  e_=bpy.data.objects.new('stoper',None);SC.collection.objects.link(e_)
  for o in G:o.parent=e_
  e_.location=poz;e_.rotation_euler=obr or (0,0,0);return e_
def smycz(P,sz_=.0095,gr=.0011):
  P=A(P);t=nor(np.gradient(P,axis=0));n=[]
  for p in P:q=BL_.find_nearest(Vector(p));n.append(A(q[1]))
  n=nor(ml.nd.gaussian_filter1d(A(n),2,axis=0,mode='nearest'));b=nor(np.cross(t,n));n=np.cross(b,t);L=[]
  for x,y in((-1,0),(-.8,1),(.8,1),(1,0),(.8,-1),(-.8,-1)):L.append(P+b*x*sz_/2+n*(y*gr/2+gr))
  V=A(L).transpose(1,0,2).reshape(-1,3);k=len(P);F=troj([(i*6+j,i*6+(j+1)%6,(i+1)*6+(j+1)%6,(i+1)*6+j) for i in range(k-1) for j in range(6)]);m,tt,bb=mat('smycz',Base_Color='#ee5a14' if SMY=='pom' else '#1a1b1e',Roughness=.8,Sheen_Weight=.3);w=tt.nodes.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=260;c=tt.nodes.new('ShaderNodeTexCoord');tt.links.new(c.outputs['Object'],w.inputs['Vector']);garb(tt,bb,w.outputs[1],.5,.0004);dodaj('smycz',V,F,m,None,1,spaw=False)
bl=C2['bluza'];BL_=BVHTree.FromPolygons(bl['P'].tolist(),np.asarray(bl['T']).tolist());KOLN=pickle.load(open(WY+'/czesci.pkl','rb')).get('KOLN');zs_=float(KOLN[0][0][2])-.20
h=BL_.ray_cast(Vector((0,-1,zs_)),Vector((0,1,0)));h2=BL_.ray_cast(Vector((0,-1,zs_-.03)),Vector((0,1,0)));h3=BL_.ray_cast(Vector((0,-1,zs_+.03)),Vector((0,1,0)));poch=math.atan2(h3[0][1]-h2[0][1],.06)
if os.environ.get('STOPER','A')=='A':
  y0=h[0][1]-.0115;stoper_a((0,y0,zs_),(-poch*1.0,0,math.radians(3)));sn=C2['sznurek']['P'].reshape(7,-1,3)[:-1].mean(0);k=len(sn);uch=A([0,y0-.0455*math.sin(-poch)*-1*0+poch*0,zs_+.047]);T_=[]
  # smycz idzie śladem dawnego sznurka, ale zbiega się w kółku stopera
  for i,p in enumerate(sn):
    q=BL_.find_nearest(Vector(p));T_.append(p)
  T_=A(T_);dol=T_[:,2]<uch[2]+.012;T_=T_[~dol];g=np.linspace(0,1,8)[1:,None];pocz=T_[0]+(uch-T_[0])*g;kon=T_[-1]+(uch-T_[-1])*g;T_=np.concatenate([pocz[::-1],T_,kon]);T_=ml.nd.gaussian_filter1d(T_,1.2,axis=0,mode='nearest')
  for i in range(len(T_)):
    q=BL_.ray_cast(Vector((T_[i,0],-1,T_[i,2])),Vector((0,1,0)))
    if q[0] and T_[i,1]<0:T_[i,1]=min(T_[i,1],q[0][1]-.0015)
  smycz(T_,*((.0095,.0011) if SMY=='pom' else (.0046,.0032)))
