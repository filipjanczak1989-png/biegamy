from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
import {DatabaseSync} from 'node:sqlite'
import {rejestrUlic} from './one/heritage/organizator.mjs'
import {portAktywnosci} from './one/heritage/aktywnosci.mjs'
import {readFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
const zegar=()=>Date.parse('2026-03-30T12:00Z')
const odczyt=portAktywnosci(db,{zegar,autoryzuj:u=>({org:'test',konto:u.konto,uzytkownik:u.konto,rewizja:1,prawa:['akcja']}),
pobierz:k=>({...k,kompletna:true,wersja:1,zmiany:[{id:'a',konto:k.konto,org:'test',zatwierdzona:true,typ:'Spokojny',utc:zegar(),metry:5000,zrodlo:'gps',wersja:1,aktywna:true}]})})
const r=rejestrUlic(db,{zegar,odczyt,uczestnicy:()=>['a','b','c'].map(konto=>({konto,druzyna:'a',bieg:true,publikacja:true}))})
r.zapisz(JSON.parse(readFileSync(process.argv[1])))
const s=serwer(null,null,undefined,null,undefined,null,db,null,r.publiczny).listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume(); process.stdin.on('end',()=>process.exit(0))"""
s=sp.Popen(['node','--no-warnings','--input-type=module','-e',srv,str(out/'ulica.json')],stdout=sp.PIPE,stdin=sp.PIPE,text=True)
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
    p.goto(url+'/wydarzenia/szlak')
    expect(p.locator('h2').first).to_have_text('15 km / 15 km')
    assert p.locator('img').count()==4 and p.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.naturalWidth>0)')
    emit(view=p.inner_text('body'))
    p.screenshot(path=out/'ulica.png',full_page=True)
    assert not errors,errors
finally:
 s.stdin.close()
 s.wait()
