"""Lokalny Chromium, syntetyczny plan, bez prawdziwych kont i bez dostępu do sieci."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
files = {'/plan.mjs': root/'convergence/bez-internetu.mjs', '/odcinki.mjs': root/'odcinki.mjs'}

def serve(route):
    path = route.request.url.removeprefix('http://127.0.0.1/')
    if path == '':
        return route.fulfill(content_type='text/html', body='<meta name="one-plan-alpha" content="tak">')
    if '/'+path in files:
        return route.fulfill(content_type='text/javascript', body=files['/'+path].read_text())
    route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    context = browser.new_context()
    context.route('**/*', serve)
    a, b = context.new_page(), context.new_page()
    for page in [a,b]:
        page.goto('http://127.0.0.1/')
        page.evaluate("""async()=>{
          window.plan=await import('/plan.mjs')
          window.key='one-plan-bez-internetu'
        }""")
    a.evaluate("""async()=>{
      const k={rola:'zawodnik',konto:'kasia',org:'lab',rewizja:1}
      const api=(typ,{od}={})=>typ==='kontekst'?k:{od,do:new Date(Date.parse(od)+518400000).toISOString().slice(0,10),
        wersje:{v:1},jednostki:['rano','wieczorem'].map(pora=>({pora,data:od,typ:'Spokojny bieg',metry:5000,opis:'sekret'}))}
      window.haslo=crypto.randomUUID()
      window.zapis=async()=>plan.synchronizuj(k,api,await plan.zgoda(k,haslo))
      window.sprawdz=async()=>!!await plan.otworz(haslo)
      window.odswiez=()=>plan.synchronizuj(k,api)
    }""")
    assert a.evaluate('zapis()')
    a.evaluate("window.stara=localStorage[key];localStorage.removeItem(key)")
    assert a.evaluate('sprawdz()')
    assert a.evaluate("!['Spokojny','sekret',haslo,'wieczorem'].some(x=>stara.includes(x))")
    assert a.evaluate("""async()=>{
      const orig=IDBObjectStore.prototype.put
      try{
        IDBObjectStore.prototype.put=function(s,k){
          if(s.plan!==stara)throw new DOMException('test','QuotaExceededError')
          return orig.call(this,s,k)
        }
        return !await odswiez()
      }finally{IDBObjectStore.prototype.put=orig}
    }""")
    assert a.evaluate("localStorage[key]===stara && sprawdz()")
    print('OK utrata lustra i błąd zapisu podczas odświeżenia')
    a.evaluate("localStorage.removeItem(key)")
    b.evaluate("plan.tylkoDla('filip')")
    assert not a.evaluate("localStorage[key]=stara;sprawdz()")
    print('OK zmiana konta bez lustra, stare dane nie wracają')
    assert a.evaluate('zapis()')
    assert b.evaluate('plan.usunPlan()')
    assert not a.evaluate("localStorage.removeItem('one-plan-wylaczony');localStorage[key]=stara;sprawdz()")
    print('OK trwałe cofnięcie zgody w innej karcie')
    assert a.evaluate('zapis()')
    b.evaluate("plan.transakcjaKopii(s=>{s.wspolne=true})")
    b.evaluate("plan.transakcjaKopii(s=>{s.wspolne=false})")
    assert not a.evaluate('sprawdz()')
    print('OK tryb wspólny i powrót do prywatnego')
    browser.close()
