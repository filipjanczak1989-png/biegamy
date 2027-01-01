"""Dodatkowe próby Chromium. Zatrzymanie lub podstawienie odpowiedzi wyłącznie w kontekście próby."""
import json
from playwright.sync_api import expect

def sprawdz(p,out,url):
 def stan(s):
  expect(p.locator('#one-mobile strong')).to_contain_text(s,timeout=14000)
  print('PRÓBA',s,flush=True)
 def button(i):return p.locator('#one-mobile .a-actions button').nth(i)
 def otworz():
  if not p.locator('#one-mobile').evaluate('e=>e.open'):p.locator('#one-mobile>summary').click()
 def klik(i=0,czekaj=False):
  otworz()
  if czekaj: p.wait_for_function("dispatchEvent(new Event('one-przed-aktualizacja',{cancelable:true}))",timeout=8000)
  button(i).click()
 def praca(t,v):p.evaluate("""a=>dispatchEvent(new CustomEvent('one-alpha-praca',{detail:{typ:a[0],aktywna:a[1]}}))""",[t,v])
 def oferta():klik(1);stan('Dostępna jest nowa wersja')
 def start():klik(czekaj=True)
 for typ in ['trening','glos','sync','zapis','plan','notatka']:
  praca(typ,True);klik();stan('Dokończ')
  praca(typ,False)
  print('BLOKADA',typ)
 p.evaluate("""()=>{const t=document.createElement('textarea');t.id='proba-pola';document.querySelector('main').append(t)}""")
 p.locator('#proba-pola').fill('Niezapisany szkic testowy')
 klik();stan('Dokończ')
 expect(p.locator('#proba-pola')).to_have_value('Niezapisany szkic testowy')
 p.locator('#proba-pola').evaluate('e=>e.remove()')
 meta=p.request.get(url+'/alpha/release').json()
 for zmiana,msg in [({'api':8},'API'),({'approved':False},'niezatwierdzone'),({'files':{}},'Niepełny'),({'sequence':1},'kolejność')]:
  p.route('**/alpha/release',lambda r:r.fulfill(json={**meta,**zmiana}),times=1)
  klik(1);stan(msg)
 p.route('**/alpha/release',lambda r:r.fulfill(status=503),times=1)
 klik(1);stan('niedostępny')
 p.route('**/alpha/release',lambda r:r.abort(),times=1)
 klik(1);stan('połączyć')
 oferta()
 p.route('**/alpha/v/*/styl.css',lambda r:r.fulfill(content_type='text/css',body='/* inne wydanie */'),times=1)
 start();stan('różnych wydań')
 p.route('**/alpha/v/*/panel.mjs',lambda r:r.fulfill(status=404),times=1)
 start();stan('Brak składnika')
 p.route(url+'/',lambda r:r.fulfill(status=200,content_type='text/html',body='<html lang="pl"></html>'),times=1)
 start();stan('Nieaktualna strona')
 p.route('**/alpha/release',lambda r:r.fulfill(json={**meta,'sequence':3,'build':'f'*64}),times=1)
 start();stan('zmieniło')
 p.evaluate("""()=>{window.poprzedni=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){if(k==='one-alpha-cel')throw new DOMException('limit','QuotaExceededError');return poprzedni.call(this,k,v)}}""")
 start();stan('mało miejsca')
 p.evaluate('()=>{Storage.prototype.setItem=poprzedni}')
 # Zmiana stanu po rozpoczęciu transferu.
 def blokada(route):
  praca('sync',True)
  route.continue_()
 p.route('**/alpha/v/*/mobile.css',blokada,times=1)
 start();stan('Dokończ');praca('sync',False)
 assert p.evaluate("""async()=> (await fetch('/v1',{method:'POST',headers:{'X-One-API':'99','Content-Type':'application/json'},body:'{}'})).status""")==426
 print('PRÓBA stary klient HTTP 426')
 for kod,s in [('409','Porównaj'),('401','Zaloguj'),('500','Nie znam wyniku'),('403','Brak uprawnień')]:
  p.evaluate("k=>dispatchEvent(new CustomEvent('one-alpha-wynik',{detail:k}))",kod)
  expect(p.locator('#one-sync')).to_contain_text(s)
  print('KOMUNIKAT',kod)
 assert p.locator('meta[name=one-alpha]').get_attribute('content')=='1.0.0'
 p.on('dialog',lambda d:d.accept())
 p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: d.get_by_role('button').first.click())
 oferta()

def telefon(p,out,url):
 ctx=p.context
 karta=ctx.new_page()
 karta.goto(url+'/genesis')
 karta.wait_for_selector('#one-mobile')
 karta.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 for w,h in [(320,640),(390,844),(844,390),(412,600)]:
  karta.set_viewport_size(dict(width=w,height=h))
  karta.evaluate("document.getElementById('one-mobile').open=true")
  karta.wait_for_timeout(250)
  z=karta.evaluate('''()=>[document.documentElement.scrollWidth,innerWidth,document.getElementById("one-mobile").scrollWidth]''')
  print('EKRAN',w,h,z)
  assert z[0]<=z[1]+1
 karta.set_viewport_size(dict(width=390,height=844))
 karta.evaluate("document.documentElement.style.fontSize='125%'")
 karta.screenshot(path=out/'tekst.png')
 assert karta.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 karta.evaluate("""()=>{history.pushState({test:true},'','#proba');history.back()}""")
 expect(karta).to_have_url(url+'/genesis')
 print('PRÓBA powrót w historii, skala tekstu, orientacja')
 ctx.set_offline(True)
 try:
  karta.reload(wait_until='domcontentloaded')
  expect(karta.locator('#tytul')).to_contain_text('połączenia')
  assert not karta.locator('#plan').is_visible()
  karta.screenshot(path=out/'offline.png')
 finally:ctx.set_offline(False)
 karta.wait_for_selector('#one-mobile')
 print('PRÓBA strona zapasowa, powrót sieci')
 karta.close()
