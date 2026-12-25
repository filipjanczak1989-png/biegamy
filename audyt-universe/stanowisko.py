from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent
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
    # Syntetyczny, tylko odczyt. Brak sprzętu i sterowania.
    p.evaluate("""() => {
      window.tryb='bieznia'
      window.BM_STUDIO={obserwuj(fn,signal){
        let timer=setInterval(()=>{
          if(!window.tryb)return
          fn({typ:window.tryb,t:performance.timeOrigin+performance.now(),ms:4,
            gest:{osoby:1,jakosc:1,x:0,kadencja:window.bieg?150:0,gest:window.bieg?'bieg':'stoj'}})
        },30)
        signal.addEventListener('abort',()=>clearInterval(timer),{once:true})
      }}
    }""")
    click('World')
    f=p.frame_locator('iframe')
    expect(f.locator('#start')).to_be_enabled(timeout=25000)
    for sensor in ['bieznia','rower','kinect']:
        p.evaluate('(x)=>{window.tryb=x;window.bieg=false}',sensor)
        f.locator('#grafika').select_option('Potato')
        f.locator('#tryb').select_option('rower' if sensor=='rower' else 'trening')
        f.locator('#naped').select_option('studio')
        p.wait_for_timeout(350)
        f.locator('#start').click()
        if sensor=='kinect':
            p.wait_for_timeout(3000)
            p.evaluate('window.bieg=true')
        p.wait_for_timeout(1800)
        emit(sensor=sensor,m=f.locator('#metry').inner_text(),status=f.locator('#pauza').inner_text())
        assert int(f.locator('#metry').inner_text().split()[0])>0
        p.evaluate('window.tryb=null')
        expect(f.locator('#pauza')).to_have_text('Wznów')
        emit(pauza=f.locator('canvas').get_attribute('data-pauza'))
        assert f.locator('canvas').get_attribute('data-pauza')=='sygnal'
        f.locator('#stop').click()
    click('Wróć do tygodnia')
    expect(p.locator('iframe')).to_have_count(0)
    expect(p.locator('main')).to_have_attribute('aria-busy','false')
    p.goto('about:blank')
    p.close()
    b.close()
    assert not errors,errors
finally:
 s.stdin.close()
 s.wait()
