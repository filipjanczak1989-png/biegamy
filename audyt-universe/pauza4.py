from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
import {DatabaseSync} from 'node:sqlite'
import {seriaSQLite} from './one/seria-sqlite.mjs'
const s=serwer(null,seriaSQLite(':memory:'),undefined,null,undefined,null,new DatabaseSync(':memory:')).listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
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
    p.set_default_timeout(12000)
    p.goto(url)
    p.wait_for_timeout(900);print(p.inner_text('body')[:400],errors,flush=True)
    emit(aria=p.get_by_text('Zawodnik 02',exact=True).aria_snapshot())
    def click(x):p.get_by_text(x,exact=True).first.click()
    click('Zawodnik 02')
    click('World')
    f=p.frame_locator('iframe')
    expect(f.locator('#start')).to_be_enabled(timeout=24000)
    f.locator('#grafika').select_option('Potato')
    f.locator('#naped').select_option('symulator')
    f.locator('#format').select_option('progresja')
    f.locator('#czestosc').select_option('-1')
    f.locator('#start').click()
    p.wait_for_timeout(3400)
    f.locator('canvas').evaluate("c=>window.dispatchEvent(new Event('blur'))")
    expect(f.locator('canvas')).to_have_attribute('data-pauza','widok')
    m=int(f.locator('#metry').inner_text().split()[0])
    emit(blur=m)
    assert m>0
    p.wait_for_timeout(750)
    p.reload()
    click('Zawodnik 02')
    click('World')
    expect(f.locator('#start')).to_be_enabled(timeout=30000)
    f.locator('#grafika').select_option('Potato')
    f.locator('#wznow').click()
    p.wait_for_timeout(1400)
    d=int(f.locator('#metry').inner_text().split()[0])
    emit(wznow=d,etap=f.locator('#roznica').inner_text())
    assert d>m
    p.screenshot(path=out/'wznow.png')
    f.locator('canvas').evaluate("c=>{const t=performance.now();while(performance.now()-t<700){}}")
    expect(f.locator('canvas')).to_have_attribute('data-pauza','klatka')
    emit(stop=f.locator('canvas').get_attribute('data-opoznienie'))
    p.goto('about:blank')
    b.close()
    assert not errors,errors
finally:
 s.stdin.close()
 s.wait()
