from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent/sys.argv[1]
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
    emit(browser=b.version,viewport=[w,h],renderer=p.evaluate("()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"))
    for q in sys.argv[4:]:
        if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
        p.select_option('#grafika',q)
        p.select_option('#naped','klawisze')
        p.wait_for_timeout(1200)
        p.screenshot(path=out/(q+'-menu.png'))
        p.click('#start')
        p.wait_for_timeout(650)
        p.keyboard.down('w')
        p.keyboard.press('Equal')
        p.keyboard.press('Equal')
        p.wait_for_timeout(4200)
        def read():
            return p.evaluate("""()=>{const canvas=document.querySelector('canvas');const $=n=>document.getElementById(n).textContent;return {stats:JSON.parse(canvas.dataset.scena),actual:$('kmh'),target:$('cel'),m:$('metry'),score:$('punkty'),pause:canvas.dataset.pauza,metrics:JSON.parse(canvas.dataset.pomiar),heap:performance.memory?.usedJSHeapSize,fps:$('fps')}}""")
        v=read()
        emit(first=v)
        if v['pause']:
            p.keyboard.up('w')
            p.click('#pauza')
            p.keyboard.down('w')
            p.wait_for_timeout(3200)
        p.screenshot(path=out/(q+'.png'))
        p.wait_for_timeout(2600)
        p.keyboard.up('w')
        p.wait_for_timeout(3000)
        emit(stop=read())
        p.click('#stop')
        p.wait_for_timeout(700)
    emit(errors=errors)
    b.close()
    assert not errors
finally:
 s.stdin.close()
 s.wait()
