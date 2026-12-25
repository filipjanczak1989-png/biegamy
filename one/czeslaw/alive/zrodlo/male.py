# Mniejsze tekstury dla wariantów z pobieraniem: python -I male.py <katalog>
import sys,os;from PIL import Image
k=sys.argv[1];os.makedirs(k+'/m',exist_ok=True)
for p in os.listdir(k):
  if not p.endswith('.webp') or p in('wieslaw-swiat.webp',):continue
  n=p[:-5];i=Image.open(f'{k}/{p}').convert('RGB');m={'skora':1024,'skora-n':1024,'bluza':1024,'bluza-n':1024,'spodnie':512,'spodnie-n':512,'czapka':512,'czapka-n':512,'sciagacz':128,'sciagacz-n':128}.get(n,256);i=i.resize((min(m,i.width),)*2,Image.LANCZOS) if i.width>m else i;i.save(f'{k}/m/{p}',quality=86 if n.endswith('-n') else 82,method=5)
