from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
out=Path(os.environ.get('OUT','/tmp/wieslaw-studio'));out.mkdir(exist_ok=True)
url=os.getenv('STUDIO','http://127.0.0.1:8327/laboratorium/studio-experience/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for n,steps in [('rozmowa','voice 7800 history close studio1 voice 1100 voice studio2 text pick1 send 5400 history close'),('sesja','training lesson0 pause 3200 pause repeat 1800 next 2300 finish close pause 1200 finish complete back')]:
  size={'width':390,'height':844}
  c=b.new_context(viewport=size,record_video_dir=str(out),record_video_size=size,has_touch=True)
  p=c.new_page();p.set_default_timeout(3900);p.goto(url);p.wait_for_timeout(1200)
  for a in steps.split():
   if a.isdigit():p.wait_for_timeout(int(a));continue
   el=p.locator('button[type=submit]' if a=='send' else '[data-a="'+a+'"]:visible').first
   el.scroll_into_view_if_needed()
   el.evaluate("""e=>{const r=e.getBoundingClientRect(),d=document.createElement('span')
    d.style='position:fixed;pointer-events:none;z-index:9;border:3px solid white;box-shadow:0 0 0 2px black;border-radius:50%;width:30px;height:30px;left:'+(r.x+r.width/2-15)+'px;top:'+(r.y+r.height/2-15)+'px'
    ;(e.closest('dialog')||document.body).append(d);setTimeout(()=>d.remove(),280)}""")
   p.wait_for_timeout(210);el.tap();p.wait_for_timeout(700)
  p.wait_for_timeout(1100);c.close();Path(p.video.path()).rename(out/(n+'.webm'))
  print(n,flush=True)
