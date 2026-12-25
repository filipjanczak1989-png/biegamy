from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
import {DatabaseSync} from 'node:sqlite'
const s=serwer(null,null,undefined,null,undefined,null,new DatabaseSync(':memory:')).listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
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
    n=int(sys.argv[1])
    if n==3:
        click('Wyzwania');expect(p.get_by_text('Obramowanie awatara',exact=False).first).to_be_visible()
    elif n==6:click('Arena')
    else:
        click('World')
        f=p.frame_locator('iframe')
        expect(f.locator('#start')).to_be_enabled(timeout=20000)
        f.locator('#etapy').select_option('6')
        if n==1:f.locator('#atlas summary').click()
        else:
            f.locator('#naped').select_option('symulator')
            f.locator('#tryb').select_option('rower')
            f.locator('#format').select_option('interwaly')
            f.locator('#partner').select_option('5')
            if n==7:f.locator('#grafika').select_option('Potato')
            f.locator('#start').click()
            p.wait_for_timeout(2500)
            emit(progress=f.locator('#metry').inner_text(),gpu=f.locator('canvas').get_attribute('data-scena'))
            assert int(f.locator('#metry').inner_text().split()[0])>0
    p.wait_for_timeout(850)
    p.screenshot(path=out/(str(n)+'.png'),full_page=True)
    assert not errors,errors
finally:
 s.stdin.close()
 s.wait()
