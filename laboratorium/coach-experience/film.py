"""Nagranie lokalnej interakcji. Kółko wskazuje aktywację."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.environ['OUT'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 size={'width':1366,'height':768}
 c=b.new_context(viewport=size,record_video_dir=str(out),record_video_size=size,locale='pl-PL')
 p=c.new_page();p.set_default_timeout(3900)
 p.route('**/*',lambda r:r.fulfill(body=(out/'Coach.html').read_text(),content_type='text/html'))
 p.goto('http://127.0.0.1:8431/Coach.html')
 p.wait_for_timeout(1700)
 def press(a):
  if a.isdigit():p.wait_for_timeout(int(a));return
  el=p.locator(a if a.startswith(('#','[')) else '[data-a="'+a+'"]:visible').first
  el.scroll_into_view_if_needed()
  el.evaluate("""e=>{const r=e.getBoundingClientRect(),d=document.createElement('span')
  d.style='position:fixed;pointer-events:none;z-index:9;border:3px solid white;box-shadow:0 0 0 2px black;border-radius:50%;width:30px;height:30px;left:'+(r.x+r.width/2-15)+'px;top:'+(r.y+r.height/2-15)+'px'
  ;(e.closest('dialog')||document.body).append(d);setTimeout(()=>d.remove(),330)}""")
  p.wait_for_timeout(240);el.click();p.wait_for_timeout(1020)
 for a in 'priority1 person1 900 contact back priority3 person3 1000 back clear [data-id="1"] [data-id="2"] compare 1600 back deselect priority2 #all preview 1600 report 2200 approve 4100 history 1400 home'.split():press(a)
 p.wait_for_timeout(1400);c.close();Path(p.video.path()).rename(out/'Poranek.webm')
