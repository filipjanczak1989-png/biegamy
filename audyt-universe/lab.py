import json,subprocess,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
out=Path(sys.argv[1])
srv="""import {laboratoriumUniverse} from './one/universe-lab.mjs'
import {readFileSync} from 'node:fs'
const e=JSON.parse(readFileSync('audyt-universe/ulica.json'))
e.org='bm'
e.okno.start='2020-01-01';e.okno.koniec='2035-01-01'
const {http}=laboratoriumUniverse([e])
http.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit(0))"""
s=subprocess.Popen(['node','--no-warnings','--input-type=module','-e',srv],stdout=subprocess.PIPE,stdin=subprocess.PIPE,text=True)
url=s.stdout.readline().strip()
errors=[]
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
    def konto(k,w):
        p=b.new_page(viewport=dict(width=w,height=880))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (errors.append('external'),r.abort()))
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(10000)
        p.goto(url)
        click(p,k)
        return p
    def click(p,x):p.get_by_text(x,exact=True).first.click()
    p=konto('Zawodnik 02',412)
    click(p,'Miasto Dobra')
    p.screenshot(path=out/'miasto-wejscie.png')
    join=p.get_by_text('Dołącz do akcji',exact=True)
    expect(join).to_be_disabled()
    p.get_by_label('Wyrażam zgodę na doliczenie',exact=False).check()
    join.click()
    expect(p.get_by_text('Wycofaj udział',exact=True)).to_be_visible()
    p.screenshot(path=out/'miasto-udzial.png')
    click(p,'Wycofaj udział')
    expect(join).to_be_disabled()
    print('Miasto + zgoda + wycofanie OK',flush=True)
    trener=konto('Studio • trzy role',1080)
    print(trener.inner_text('body')[:190],flush=True)
    click(trener,'Arena')
    click(trener,'Utwórz pokój')
    expect(trener.get_by_text('Zapisy otwarte',exact=True)).to_be_visible()
    kod=trener.get_by_label('Kod pokoju').input_value()
    click(p,'Arena')
    p.get_by_label('Kod pokoju').fill(kod)
    click(p,'Zgadzam się i startuję')
    expect(p.get_by_text('Wycofaj udział')).to_be_visible()
    click(trener,'Start za 5 sekund')
    expect(p.get_by_text('Do World',exact=True)).to_be_visible()
    click(p,'Do World')
    f=p.frame_locator('iframe')
    expect(f.locator('#start')).to_be_enabled(timeout=22000)
    p.wait_for_timeout(5200)
    f.locator('#start').click()
    p.wait_for_timeout(5000)
    print(trener.inner_text('body')[-220:],flush=True)
    expect(trener.locator('progress').first).to_have_js_property('max',800)
    assert float(trener.locator('progress').first.get_attribute('value'))>0
    trener.screenshot(path=out/'arena-trener.png')
    p.screenshot(path=out/'arena-bieg.png')
    assert not errors,errors
    print('Arena • dwie sesje OK')
finally:
 s.stdin.close()
 s.wait()
