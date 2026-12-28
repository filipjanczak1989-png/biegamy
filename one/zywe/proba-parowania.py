"""Próba laboratoryjna w Chromium. Tylko lokalny serwer i testowy certyfikat."""
from pathlib import Path
import subprocess as sp,os,json
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[2]
assert os.environ['BM_TLS_HOST']=='localhost'
js="""
import {brama} from './one/zywe/brama.mjs'
import {createHash,X509Certificate} from 'node:crypto'
import {readFileSync} from 'node:fs'
const pin=createHash('sha256').update(new X509Certificate(readFileSync(process.env.BM_TLS_DIR+'/serwer.pem')).publicKey.export({type:'spki',format:'der'})).digest('base64')
const b=await brama({dom:'localhost',dir:process.env.BM_ZYWE,tlsDir:process.env.BM_TLS_DIR})
console.log(JSON.stringify([b.origin,pin,b.zapros('filip'),b.zapros('kasia')]))
for await(const _ of process.stdin)break
await b.zamknij()
"""
proc=sp.Popen(['node','--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs','--input-type=module','-e',js,'--','--director'],cwd=root,stdin=sp.PIPE,stdout=sp.PIPE,text=True)
try:
 url,pin,*codes=json.loads(next(l for l in proc.stdout if l.startswith('["https://localhost:')))
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--ignore-certificate-errors-spki-list='+pin])
  pages=[]
  for name,code in zip(['Filip','Kasia'],codes):
   p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
   pages.append(p)
   p.set_default_timeout(10000)
   p.on('response',lambda r:print('HTTP',r.status,r.url.split('?')[0], (r.request.post_data_json or {}).get('typ') if r.request.method=='POST' else '-') if r.status>=400 else None)
   p.on('pageerror',lambda e: print(str(e)[:120]))
   p.once('dialog',lambda d,code=code:d.accept(code))
   p.on('response',lambda r,p=p: p.brief.append(r.status) if r.url.endswith('/v1') and r.request.post_data_json.get('typ')=='czeslawStart' else None)
   def sesja(r,p=p):
    if r.url.endswith('/v1') and r.method=='POST' and r.post_data_json.get('sesja') and 'rewizja' in r.post_data_json:
     p.auth={k:r.post_data_json[k] for k in ('sesja','rewizja')}
   p.on('request',sesja)
   p.brief=[]
   p.goto(url+'/para#'+name.lower())
   p.get_by_text('Połącz telefon').click()
   p.wait_for_selector('.osoby article, .pf-view')
   if p.locator('.osoby article').count():
    expect(p.locator('.osoby article')).to_have_count(1)
    p.get_by_role('heading',name=name,exact=True).wait_for()
    p.get_by_role('button',name='Zawodnik' if name=='Filip' else 'Wejdź',exact=True).click()
   p.wait_for_selector('.pf-view')
   p.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>!!r?.active)')
   print(name,'widok i worker OK')
  for p in pages:
   p.reload()
   p.wait_for_selector('.pf-view, .osoby article')
   p.wait_for_selector('.pf-view')
   p.wait_for_timeout(1200)
   assert p.brief==[200,200],p.brief
   print('odświeżenie i Wiesław',p.brief)
   for typ,q in [('udzialUlica',{'op':'id-czytaj'}),('czeslaw',{'miejsce':'ogolne','powierzchnia':'one','tylkoRozmowa':True,'tekst':'Co mam dziś w planie?'})]:
    result=p.evaluate('''async data=>{
      const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},body:JSON.stringify(data)})
      return [r.status,r.ok && (data.typ!=='czeslaw'||!!(await r.json()).tresc)]
    }''',{**p.auth,'typ':typ,'q':q})
    print(typ,result)
    assert result==[200,True]
  assert pages[0].auth['sesja']!=pages[1].auth['sesja']
  b.close()
finally:
 proc.stdin.close()
 proc.wait(timeout=15)
