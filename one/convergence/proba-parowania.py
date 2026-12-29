"""Połączenie dwóch telefonów w prawdziwym Chromium: HTTPS, strona łączenia, wejście, odświeżenie, nowa karta z ikony, wylogowanie i odwołanie.
Telefon jest tu emulowany (ekran, dotyk). To nie jest próba na fizycznym urządzeniu."""
from pathlib import Path
import json,os,shutil,subprocess as sp,sys,tempfile
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
ZDJECIA=Path(os.getenv('BM_ZDJECIA') or tempfile.mkdtemp(prefix='para-widoki-'))
ZDJECIA.mkdir(parents=True,exist_ok=True)
kat=Path(tempfile.mkdtemp(prefix='para-'))
if not shutil.which('openssl'):sys.exit('Brak openssl: próba pominięta.')
tls=kat/'tls'
sp.run(['node','one/zywe/certyfikat-probny.mjs','--katalog',str(tls)],cwd=ROOT,check=True)
opis=json.loads((ROOT/'one/alpha/mobile/wydanie.json').read_text(encoding='utf-8'))|{'sha':sp.run(['git','rev-parse','HEAD'],cwd=ROOT,capture_output=True,text=True).stdout.strip() or 'a'*40}
(kat/'wydanie.json').write_text(json.dumps(opis),encoding='utf-8')
studio=Path(os.getenv('BM_ZYWE') or kat/'studio')
sp.run(['node','--no-warnings','--import=./one/product-first/para.mjs','one/zywe/zbuduj.mjs',str(studio),'--director'],cwd=ROOT,check=True,stdout=sp.DEVNULL)
js="""
import {brama} from './one/zywe/brama.mjs'
import {createHash,X509Certificate} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const pin=createHash('sha256').update(new X509Certificate(readFileSync(process.env.BM_TLS_DIR+'/serwer.pem')).publicKey.export({type:'spki',format:'der'})).digest('base64')
const b=await brama({dom:'localhost',dir:process.env.BM_ZYWE,tlsDir:process.env.BM_TLS_DIR})
console.log(JSON.stringify([b.origin,pin]))
for await(const l of createInterface({input:process.stdin})){
  const [co,co2]=l.split(' ')
  if(co==='koniec')break
  console.log(JSON.stringify([co==='zapros'?b.zapros(co2):co==='telefony'?b.telefony():b.odwolaj(co2)]))
}
await b.zamknij()
"""
proc=sp.Popen(['node','--no-warnings','--import=./one/product-first/para.mjs','--input-type=module','-e',js,'--','--director'],cwd=ROOT,stdin=sp.PIPE,stdout=sp.PIPE,text=True,encoding='utf-8',
  env={**os.environ,'BM_ZYWE':str(studio),'BM_ONE_ALPHA':str(kat/'wydanie.json'),'BM_TLS_DIR':str(tls)})
def odczyt():return json.loads(next(l for l in proc.stdout if l.startswith('[')))
def centrum(*a):
  proc.stdin.write(' '.join(a)+'\n');proc.stdin.flush();return odczyt()[0]
def ok(t):print('OK  '+t,flush=True)
try:
  url,pin=odczyt()
  with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--ignore-certificate-errors-spki-list='+pin])
    telefony={}
    for imie,id_,rola in [('Filip','filip','Zawodnik'),('Kasia','kasia',None)]:
      k=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='pl-PL',timezone_id='Europe/Warsaw')
      k.set_default_timeout(20000)
      # Zbieramy wszystko, co strona dostaje od bramy. Treści odpowiedzi znikają przy przejściu na inną stronę, więc odkłada je sama strona.
      k.add_init_script('''const f=window.fetch;window.fetch=async(...a)=>{const r=await f(...a);if(/\\/(v1|para)$/.test(r.url))r.clone().text().then(t=>sessionStorage.setItem('proba',(sessionStorage.getItem('proba')??'')+t));return r}''')
      adresy=[];p=k.new_page()
      p.on('request',lambda r,t=adresy:t.append(r.url))
      p.on('pageerror',lambda e:print('BŁĄD STRONY',str(e)[:160]))
      p.goto(url+'/')
      expect(p.get_by_role('heading',name='Połącz telefon')).to_be_visible()
      if id_=='filip':
        p.screenshot(path=str(ZDJECIA/'para-1-polacz.png'))
        p.get_by_label('Kod z komputera').fill('AAAAA-AAAAA');p.get_by_role('button',name='Połącz').click()
        expect(p.get_by_text('Ten kod nie działa')).to_be_visible();ok('zły kod: jasna odmowa')
      p.get_by_label('Kod z komputera').fill(centrum('zapros',id_).lower())
      p.get_by_role('button',name='Połącz').click()
      expect(p.get_by_role('heading',name='Cześć, '+imie+'!')).to_be_visible()
      p.screenshot(path=str(ZDJECIA/('para-2-'+id_+'.png')))
      p.get_by_role('button',name=rola or 'Wejdź',exact=True).click()
      p.wait_for_selector('.pf-view')
      p.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>!!r?.active)')
      p.screenshot(path=str(ZDJECIA/('para-3-'+id_+'-dzisiaj.png')))
      cale=p.evaluate("sessionStorage.getItem('proba')");assert 'dostawcy' in cale
      for zle in ('osobyProbne','"haslo"','"totp"','@example.test'):assert zle not in cale,zle
      assert p.evaluate('document.cookie')=='','znak urządzenia widoczny dla skryptu'
      assert not any('kod' in a.lower() for a in adresy)
      telefony[id_]=(k,p);ok(imie+': połączenie, wejście jednym kliknięciem, bez haseł w odpowiedziach')
    for id_,(k,p) in telefony.items():
      p.reload();p.wait_for_selector('.pf-view');ok(id_+': odświeżenie nie wylogowuje')
      p.close();n=k.new_page();n.goto(url+'/');n.wait_for_selector('.pf-view');telefony[id_]=(k,n);ok(id_+': nowe otwarcie (jak z ikony) wraca do tej samej osoby i roli')
    # Dyktowanie na telefonie: pod adresem podpisanym przez bramę działa adapter lokalnej mowy i mówi, czego naprawdę brakuje.
    p=telefony['kasia'][1]
    p.locator('.pf-nav button',has_text='Wiesław').click();p.wait_for_selector('.rozmowa-one');p.wait_for_timeout(2500)
    g=p.evaluate("()=>({podpis:document.documentElement.dataset.glosOrigin,adres:location.origin,stan:document.getElementById('stan-mikrofonu')?.textContent??'',tytul:[...document.querySelectorAll('.rozmowa-one button')].map(b=>b.title).join('|')})")
    assert g['podpis']==g['adres'] and 'przez aplikację wyłączone' not in g['tytul'] and g['stan'],g
    ok('Wiesław na telefonie używa adaptera lokalnej mowy: '+g['stan'])
    k,p=telefony['filip']
    k2,p2=telefony['kasia']
    p2.goto(url+'/genesis#konto');p2.get_by_role('button',name='Wyloguj',exact=True).click()
    expect(p2.get_by_role('heading',name='Ten telefon jest połączony')).to_be_visible();p2.screenshot(path=str(ZDJECIA/'para-4-po-wylogowaniu.png'))
    p2.reload();expect(p2.get_by_role('button',name='Wejdź',exact=True)).to_be_visible();ok('wylogowanie zostaje wylogowaniem, także po odświeżeniu')
    p2.get_by_role('button',name='Wejdź',exact=True).click();p2.get_by_role('button',name='Wyloguj',exact=True).wait_for();ok('powrót bez kodu, bo telefon nadal jest połączony')
    nr=next(t['nr'] for t in centrum('telefony') if t['id']=='filip')
    assert centrum('odwolaj',nr) is True
    p.reload();expect(p.get_by_role('heading',name='Połącz telefon')).to_be_visible()
    assert p.evaluate("['one-konto','one-plan-bez-internetu','one-rola-telefon'].every(k=>localStorage.getItem(k)===null)")
    p2.reload();p2.get_by_role('button',name='Wyloguj',exact=True).wait_for();ok('odwołany telefon Filipa wraca do strony łączenia, telefon Kasi działa dalej')
    p2.get_by_role('button',name='Wyloguj',exact=True).click();p2.get_by_role('button',name='Odłącz ten telefon').click()
    expect(p2.get_by_role('heading',name='Połącz telefon')).to_be_visible();assert centrum('telefony')==[];ok('telefon odłącza się też sam')
    b.close()
  print('PAROWANIE: wszystko OK. Obrazy: '+str(ZDJECIA))
finally:
  try:proc.stdin.write('koniec\n');proc.stdin.close();proc.wait(timeout=20)
  except Exception:proc.kill()
  shutil.rmtree(kat,ignore_errors=True)
