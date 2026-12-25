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
    click('World')
    f=p.frame_locator('iframe')
    expect(f.locator('#start')).to_be_enabled(timeout=24000)
    f.locator('#grafika').select_option('Potato')
    f.locator('#etapy').select_option('3')
    f.locator('#naped').select_option('symulator')
    f.locator('#tryb').select_option('rower')
    f.locator('#format').select_option('zawody')
    f.locator('#start').click()
    f.locator('#kadencja').fill('120')
    if len(sys.argv)>4 and sys.argv[4]=='rozwidlenie':
        b=f.locator('#rozwidlenie button').first
        expect(b).to_be_visible(timeout=90000)
        b.click()
        expect(b).to_have_attribute('aria-pressed','true')
        p.screenshot(path=out/'kierunek.png')
        expect(f.locator('canvas')).to_have_attribute('data-trasa','iten',timeout=40000)
        p.wait_for_timeout(3000)
        emit(distance=f.locator('#metry').inner_text(),status=f.locator('#pauza').inner_text())
        assert not errors,errors
        assert int(f.locator('#metry').inner_text().split()[0])>=800
        p.screenshot(path=out/'kolejny.png')
        sys.exit(0)
    for i in range(24):
        p.wait_for_timeout(5000)
        emit(distance=f.locator('#metry').inner_text(),status=f.locator('#pauza').inner_text())
        if f.locator('#wezel').is_visible():break
        assert f.locator('#pauza').inner_text()=='Pauza'
    expect(f.locator('#wezel')).to_be_visible()
    p.wait_for_timeout(600)
    emit(gate=f.locator('#wezel').inner_text(),summary=f.locator('#info').inner_text())
    p.screenshot(path=out/'brama.png')
    p.reload()
    click('Zawodnik 02')
    click('World')
    expect(f.locator('#start')).to_be_enabled(timeout=24000)
    f.locator('#naped').select_option('symulator')
    f.locator('#tryb').select_option('rower')
    expect(f.locator('#wczoraj')).to_contain_text('Rekord')
    emit(ghost=f.locator('#wczoraj').inner_text())
    f.locator('#wznow').click()
    f.locator('#wezel button').first.click()
    p.wait_for_timeout(2500)
    assert f.locator('canvas').get_attribute('data-trasa')=='iten'
    emit(resumed=f.locator('#metry').inner_text())
    p.screenshot(path=out/'iten.png')
    assert not errors,errors
finally:
 s.stdin.close()
 s.wait()
