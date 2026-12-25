# Portrety WebP i paski Lite: python -I warstwy.py <katalog roboczy> <katalog alive>
import sys,os,json,glob,numpy as np
from PIL import Image
R,C=sys.argv[1:3];O={}
def zap(im,p,gran,q=84):
  while True:
    im.save(p,quality=q,method=6,alpha_quality=88)
    if os.path.getsize(p)<=gran or q<45:return os.path.getsize(p),q
    q-=6
wcz=lambda f:Image.open(f).convert('RGBA').resize((640,800),Image.LANCZOS)
for f in sorted(glob.glob(R+'/*.png')):
  n=os.path.basename(f)[:-4]
  if '-' in n:continue
  im=wcz(f);print(n,zap(im,f'{C}/portrety/{n}.webp',58000))
  if not os.path.exists(f'{R}/{n}-u0.png'):continue
  w=[wcz(f'{R}/{n}-{k}.png') for k in('u0','u1','u2','u3','u4','m')];a=[np.asarray(x).astype(int) for x in w];d=np.max([abs(x-a[0]).max(2) for x in a[1:5]],0)>5;e=abs(a[5]-a[0]).max(2)>5
  def ram(m):
    y=np.where(m.sum(1)>1)[0];x=np.where(m.sum(0)>1)[0];return [int(max(0,x[0]-2))//2*2,int(max(0,y[0]-2))//2*2,int(min(640,x[-1]+4))//2*2,int(min(800,y[-1]+4))//2*2]
  ru,ro=ram(d),ram(e);uw,uh=ru[2]-ru[0],ru[3]-ru[1];ow,oh=ro[2]-ro[0],ro[3]-ro[1];pas=Image.new('RGBA',(max(uw*2,ow),uh*3+oh));
  for i in range(5):pas.paste(w[i].crop(ru),((i%2)*uw,(i//2)*uh))
  pas.paste(w[5].crop(ro),(0,uh*3));w[0].save(f'{C}/lite/{n}.webp',quality=80,method=6,alpha_quality=88) if 0 else None
  r=zap(pas,f'{C}/lite/{n}.webp',30000,80);O[n]=dict(usta=ru,oczy=ro,pas=list(pas.size));print('  pas',pas.size,r,ru,ro)
json.dump(O,open(C+'/lite/warstwy.json','w'),separators=(',',':'))
