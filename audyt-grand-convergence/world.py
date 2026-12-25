from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,time,sys
out=Path(__file__).parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 p=b.new_page(viewport={'width':960,'height':840})
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:','blob:','data:')) else r.abort())
 p.on('pageerror',lambda e: print('error',str(e)))
 p.on('response', lambda r:print('http',r.status) if r.status>=400 else None)
 p.goto(sys.argv[1])
 p.get_by_text('Wejdź',exact=True).first.click()
 p.locator('[data-drzwi=jezioro]').click()
 f=p.frame_locator('iframe[title=World]')
 q=f.locator
 q('#start:not([disabled])').wait_for(timeout=90000)
 for id,v in [('grafika','Potato'),('tryb','rower'),('naped','symulator'),('etapy','10')]:q('#'+id).select_option(v)
 q('#start').click()
 q('#kadencja').fill('85')
 canvas=q('canvas')
 print(canvas.evaluate("""c=>{let gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');window.d=[];let last;requestAnimationFrame(function tick(t){if(last)d.push(t-last);last=t;requestAnimationFrame(tick)});return x&&gl.getParameter(x.UNMASKED_RENDERER_WEBGL)}"""))
 t=time.monotonic();seen=set()
 while time.monotonic()-t<902:
  p.wait_for_timeout(5000)
  if not p.locator('iframe[title=World]').count():
   print('przerwanie',p.inner_text('body')[:600]);p.screenshot(path=out/'img'/'przerwanie.png');raise RuntimeError('brak World')
  row=canvas.evaluate("""c=>({frames:d.splice(0).map(x=>+x.toFixed(1)),heap:performance.memory.usedJSHeapSize,id:c.dataset.trasa,pause:c.dataset.pauza,scene:c.dataset.scena,fps:document.querySelector('#fps').textContent,m:document.querySelector('#metry').textContent})""")
  row['t']=round(time.monotonic()-t,2)
  row['available']=next(l.split()[1] for l in open('/proc/meminfo') if l.startswith('MemAvailable'))
  print(json.dumps(row),flush=True)
  if q('#pauza').is_visible() and q('#pauza').inner_text()=='Wznów':
   print('resume');q('#pauza').click()
  if q('#wezel button').first.is_visible():q('#wezel button').first.click()
  if q('#rozwidlenie button').first.is_visible() and q('#rozwidlenie button').first.get_attribute('aria-pressed')=='false':q('#rozwidlenie button').first.click()
  if row['id'] not in seen:
   seen.add(row['id']);p.screenshot(path=out/'img'/('jazda-'+row['id']+'.png'))
  if len(seen)==1 and row['t']<10:
   q('#obraz').click();q('#kamera').select_option(index=1);q('#obraz').click()
 if q('#stop').is_visible():q('#stop').click()
 p.wait_for_timeout(1200)
 print(q('body').inner_text()[:600])
 p.screenshot(path=out/'img'/'koniec.png')
 b.close()
