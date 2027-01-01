from ui import *
import csv
enter("Kasia","Wejdź")
with open(e/'sos.csv','w') as f:
 w=csv.writer(f);w.writerow(['szer','wys','procent','srodek','prawa','dol','nadmiar'])
 for width,height in [(320,568),(360,800),(375,812),(390,844),(412,915),(768,1024),(1024,768),(1366,584),(1440,900),(1920,1080),(800,360),(360,420)]:
  size(width,height)
  for z in [100,150,200,300]:
   p.evaluate('z=>{document.documentElement.style.fontSize=z+"%";scrollTo(0,document.body.scrollHeight)}',z);p.wait_for_timeout(125)
   a=p.locator('.pf-sos').evaluate('e=>{let r=e.getBoundingClientRect();return [e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),r.right<=innerWidth,r.bottom<=innerHeight,document.documentElement.scrollWidth-innerWidth]}')
   w.writerow([width,height,z]+a)
   if a!=[True,True,True,0]:print(width,height,z,a)
b.close()
