from lab import *
from PIL import Image,ImageOps
out=W/'wyniki'/sys.argv[1];out.mkdir()
for path in sorted((W/'wyniki').glob('?4-b/*.png')):
 if path.stem not in ['form','keyboard']:continue
 img=Image.open(path).convert('L')
 data=ImageOps.invert(img).resize((img.width*3,img.height*3))
 import io
 stream=io.BytesIO();data.save(stream,format='PNG')
 text=sp.check_output(['tesseract','stdin','stdout','--psm','11'],input=stream.getvalue()).decode()
 put(out/(path.parent.name+'-'+path.stem+'.json'),dict(source=str(path),text=text,marker=re.findall(r'\d{1,2}[:.]\d{2}\s*[AP]M\b',text,re.I)))
