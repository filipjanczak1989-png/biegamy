import json,sys
from playwright.sync_api import sync_playwright
origin,a,b,c=json.load(sys.stdin)
def api(page,token,typ,q):
    return page.evaluate("""async ([sesja,typ,q])=>{
     async function post(data){
       const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sesja,...data})})
       if(!r.ok)throw Error('http '+r.status)
       return r.json()
     }
     return post({typ,q,rewizja:(await post({typ:'kontekst'})).rewizja})
    }""",[token,typ,q])
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx=browser.new_context(service_workers='block')
    ctx.route('**/*',lambda r:r.fulfill(body='<html></html>',content_type='text/html') if r.request.url==origin+'/' else r.continue_() if r.request.url==origin+'/v1' else r.abort())
    first,second,athlete=[ctx.new_page() for _ in range(3)]
    for p in ctx.pages:p.goto(origin+'/')
    data=api(first,a,'panelTrenera',{'strona':0,'uklad':None})
    seq=[r['id'] for r in data['osoby']]
    for i in range(10,18):
        result=api(second,b,'panelTrenera',{'szukaj':'Osoba test%04d'%i})
        assert [x['id'] for x in result['osoby']]==['test%04d'%i]
    api(athlete,c,'zapiszBol',dict(id='4'*32,wersja=0,dzien='2026-12-23',miejsce='Kolano',strona='lewa',nasilenie='Silny',wplyw='Trenuję mniej',opis='NR4',stan='trwa',koniec=None,dlaTrenera=True))
    for j in range(1,data['stron']):
        data=api(first,a,'panelTrenera',{'strona':j,'uklad':data['uklad']})
        seq.extend(x['id'] for x in data['osoby'])
    fresh=api(first,a,'panelTrenera',{'strona':0,'uklad':None})['osoby'][0]
    print(json.dumps(dict(seq=seq,fresh=fresh['id'],unique=len(set(seq)),chromium=browser.version)))
    browser.close()
