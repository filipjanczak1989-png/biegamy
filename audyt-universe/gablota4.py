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
    click(p,'Wyzwania')
    expect(p.get_by_text('Gablotka wypraw · tylko World')).to_be_visible()
    expect(p.locator('main')).to_have_attribute('aria-busy','false')

    p.get_by_label('Kod drużyny World').fill('TEST-ATLAS')
    click(p,'Zapisz wybór')
    expect(p.get_by_text('TEST-ATLAS · 1 osób')).to_be_visible()
    p.screenshot(path=out/'gablota.png',full_page=True)
    expect(p.locator('main')).to_have_attribute('aria-busy','false')

    p.get_by_label('Kod drużyny World').fill('')
    click(p,'Zapisz wybór')
    expect(p.get_by_text('TEST-ATLAS · 1 osób')).to_have_count(0)
    expect(p.locator('main')).to_have_attribute('aria-busy','false')
    expect(p.get_by_label('Kod drużyny World')).to_have_value('')
    assert not errors,errors
    print('Gablotka, dołączenie i wyjście z drużyny OK')
finally:
 s.stdin.close()
 s.wait()
