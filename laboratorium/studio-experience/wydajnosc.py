from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
out=Path(os.environ.get('OUT','/tmp/wieslaw-studio'));out.mkdir(exist_ok=True)
html=(out/'Studio.html').read_text()
rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for rate in [1,4]:
  for i in range(3):
   p=b.new_page(viewport=dict(width=360,height=800))
   p.on('pageerror',lambda e:print(e))
   p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.endswith('Studio.html') else r.abort())
   s=p.context.new_cdp_session(p)
   s.send('Emulation.setCPUThrottlingRate',{'rate':rate})
   p.goto('http://127.0.0.1:8327/Studio.html')
   p.evaluate('document.fonts.ready')
   p.wait_for_timeout(300)
   row=p.evaluate("""()=>({paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,load:performance.getEntriesByType('navigation')[0].loadEventEnd,resources:performance.getEntriesByType('resource').map(e=>e.name.slice(0,25))})""")
   for k in ['studio0','studio1','studio2']:
    p.click('[data-a='+k+']')
    row[k]=p.evaluate("""async()=>{const t=performance.now();document.querySelector('[data-a=voice]').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const ms=performance.now()-t;const anim=document.getAnimations().length;document.querySelector('[data-a=voice]').click();return {ms,anim}}""")
   row['cpu']=rate
   rows.append(row);p.close()
 (out/'wydajnosc.json').write_text(json.dumps(rows,indent=1))
