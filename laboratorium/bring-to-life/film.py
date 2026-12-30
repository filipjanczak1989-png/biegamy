from playwright.sync_api import sync_playwright
from pathlib import Path
import os,subprocess
out=Path(os.environ['OUT'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for name,w,h,actions in [
  ('Studio-World-Lite',390,844,'maps zone-2 zone-1 download 1200 pauseMap 700 pauseMap 5700 close library pick-10 variant-11 guide 2600 talk 1800 correct submit 800 talk play 1200 halt resumeNow 900 halt end'),
  ('Coach',1366,584,'quick1 quick2 Esc scroll simulate alerts dialogQuick read 1200'),
  ('Studio-World',1366,768,'talk 1800 correct submit 1000 talk hosts close robot talk 6200 quiet write submit 2000 world play 8800 halt end'),
  ('Studio-World-Lite',360,800,'robot talk 4200 mirror play 5500 halt end breath play 7800 play')]:
  if os.getenv('RC16') and w!=390:continue
  size={'width':w,'height':h}
  c=b.new_context(viewport=size,record_video_dir=str(out),record_video_size=size,locale='pl-PL')
  p=c.new_page();p.set_default_timeout(3900)
  p.add_init_script('Object.defineProperty(navigator,"deviceMemory",{get:()=>8})')
  p.route('**/*',lambda r:r.fulfill(body=(out/(name+'.html')).read_text(),content_type='text/html'))
  p.goto('http://127.0.0.1:8431/'+name+'.html')
  if name=='Coach':p.select_option('#size','100')
  p.wait_for_timeout(1500)
  for a in actions.split():
   if a=='Esc':p.keyboard.press('Escape');continue
   if a=='scroll':p.mouse.wheel(0,1250);p.wait_for_timeout(1300);continue
   if a.isdigit():p.wait_for_timeout(int(a));continue
   if a=='pick-10':p.fill('input','pompki');p.wait_for_timeout(650)
   el=p.locator({'dialogQuick':'dialog [data-a^=quick]','read':'dialog [data-a^=read-]','submit':'form .primary','correct':'form button:first-of-type'}.get(a,'[data-a="'+a+'"]:visible')).last
   el.scroll_into_view_if_needed()
   el.evaluate("""e=>{const r=e.getBoundingClientRect(),d=document.createElement('span')
   d.style='position:fixed;pointer-events:none;z-index:9;border:3px solid white;box-shadow:0 0 0 2px black;border-radius:50%;width:30px;height:30px;left:'+(r.x+r.width/2-15)+'px;top:'+(r.y+r.height/2-15)+'px'
   ;(e.closest('dialog')||document.body).append(d);setTimeout(()=>d.remove(),330)}""")
   p.wait_for_timeout(240);el.click();p.wait_for_timeout(1020)
  c.close()
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p.video.path(),'-preset','veryfast','-c:v','libx264','-crf','19','-movflags','faststart',out/(name+str(w)+'.mp4')],check=True)
