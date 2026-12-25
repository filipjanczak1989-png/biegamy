from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume(); process.stdin.on('end',()=>process.exit(0))"""
s=sp.Popen(['node','--no-warnings','--input-type=module','-e',srv],stdout=sp.PIPE,stdin=sp.PIPE,text=True)
url=s.stdout.readline().strip()
errors=[]
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
    p=b.new_page(viewport=dict(width=w,height=h))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (errors.append('external'),r.abort()))
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:emit(console=m.text[:155]) if m.type=='error' else None)
    p.goto(url+'/world/index.html')
    p.set_default_timeout(20000)
    expect(p.locator('#start')).to_be_enabled(timeout=20000)
    p.select_option('#grafika','Potato')
    p.select_option('#tryb','trening')
    p.select_option('#naped','symulator')
    p.select_option('#pogoda','cykl')
    p.click('#start')
    p.locator('#kadencja').fill('32')
    start=time.monotonic()
    for i in range(1,91):
        p.wait_for_timeout(max(1,round((10*i+start-time.monotonic())*1000)))
        v=p.evaluate("""()=>({fps:document.querySelector('#fps').textContent,ms:performance.now(),heap:performance.memory?.usedJSHeapSize,d:document.querySelector('#metry').textContent,status:document.querySelector('#pauza').textContent,profil:document.querySelector('canvas').dataset.profil})""")
        emit(elapsed=time.monotonic()-start,**v)
        assert v['status']=='Pauza' and not errors,errors
    p.screenshot(path=out/'15min.png')
finally:
 s.stdin.close()
 s.wait()
