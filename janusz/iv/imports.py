from lab import *
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from datetime import datetime,timedelta
tag,key=sys.argv[1:3]
out=W/'wyniki'/key;out.mkdir()
for name,txt in [('clear','7,31 km     43:00'),('doubt','7,?1 km     4?:00'),('lap','1 km     05:20')]:
 im=Image.new('RGB',(640,300),'#102238');d=ImageDraw.Draw(im)
 d.multiline_text((35,35),('Okrążenie' if name=='lap' else 'Bieg')+'\n22.12.2026    07:17\n'+txt,font=ImageFont.truetype('DejaVuSans.ttf',43),fill='white',spacing=16)
 if name=='doubt':im=im.filter(ImageFilter.GaussianBlur(5))
 im.save(out/(name+'.png'))
points=''.join(f'<trkpt lat="{52+i*.0001:.4f}" lon="21"><ele>100</ele><time>{(datetime(2026,12,22,6,17)+timedelta(seconds=i*4)).isoformat()}Z</time></trkpt>' for i in range(101))
good=out/'1km.gpx';good.write_text('<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="Janusz"><trk><trkseg>'+points+'</trkseg></trk></gpx>')
bad=out/'bad.gpx';bad.write_text('<gpx/>')
with env(tag) as (b,u,sha):
 p=page(b,u)
 click(p,'^Dodaj')
 if not p.locator('input[accept*="image"]').count():click(p,'Analizuj plik')
 p.wait_for_timeout(2400);print(p.locator('input[type=file]').evaluate_all('els=>els.map(x=>x.accept)'))
 for i,f in enumerate([good,good,bad]+[out/(n+'.png') for n in ('clear','clear','lap','doubt')]):
  row=dict(sha=sha,file=f.name,status='NOT TESTED')
  loc=p.locator('input[accept*="image"],input[accept*="png"]' if f.suffix=='.png' else 'input[accept*="gpx"]')
  if loc.count():
   row['status']='INCOMPLETE';loc.first.set_input_files([]);loc.first.set_input_files(f)
   p.wait_for_timeout(1200);row['text']=body(p)[:2400];p.screenshot(path=out/f'probe{i}.png')
  put(out/f'{i}.json',row)
