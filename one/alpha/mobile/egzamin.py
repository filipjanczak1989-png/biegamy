"""QA tylko 127.0.0.1. Uruchom w czystym checkout z zależnościami One, Playwright i Node 24."""
import os,subprocess,tempfile,json,time,shutil,hashlib,sys
from pathlib import Path
from datetime import date,timedelta
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[3]
url='http://127.0.0.1:8191'
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
tmp=tempfile.TemporaryDirectory()
work=Path(tmp.name)
repo=work/'repo'
subprocess.run(['git','clone','-q','--shared',str(root),str(repo)],check=True)
subprocess.run(['node','--input-type=module','-e',"import {kopiujZaleznosci} from './one/kopiuj-zaleznosci.mjs';kopiujZaleznosci(process.cwd(),process.argv[1])",str(repo)],check=True,cwd=root)
mobile=repo/'one/alpha/mobile'
test=work/'studio'
if os.getenv('BM_ALPHA_SEED'):shutil.copytree(os.environ['BM_ALPHA_SEED'],test)
config=work/'manifest.json'
proc=None
def stop():
 global proc
 if proc:
  proc.stdin.close()
  proc.wait(25)
  proc=None
def release(k):
 global proc
 # Każda wersja działa z innego kodu w nietrwałej kopii. D wraca do B.
 i=min(k,2) if k!=3 else 1
 m=json.loads((mobile/'przyklad.json').read_text())
 m.update(version='1.0.'+str(i),sequence=k+1,rollback=k==3,changes=[['Kontrola wersji i instalacja.','Diagnostyka orientacji ekranu.','Diagnostyka okna i trybu aplikacji.','Powrót do poprzedniego widoku diagnostyki.'][k]])

 js=(root/'one/alpha/mobile/mobile.mjs').read_text()
 css=(root/'one/alpha/mobile/mobile.css').read_text()
 if i:
  js+="""
const testInfo=document.createElement('p')
testInfo.id='parametr'
el('#a-info').after(testInfo)
const wymiar=()=>testInfo.textContent="""+("""innerWidth>innerHeight?'Ekran poziomy':'Ekran pionowy'""" if i==1 else """innerWidth+' × '+innerHeight+' · '+(zainstalowana()?'Aplikacja':'Przeglądarka')""")+"""
addEventListener('resize',wymiar)
wymiar()
"""
 (mobile/'mobile.mjs').write_text(js)
 (mobile/'mobile.css').write_text(css+'\n#one-mobile{--proba:'+str(i)+'}\n')
 (work/'next').write_text(json.dumps(m))
 (work/'next').replace(config)
 if proc:
  print('WYDANIE',m['version'],k+1,flush=True)
  return
 proc=subprocess.Popen(['node','--no-warnings','--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs','one/zywe/start.mjs','--director','--port-8191'],cwd=repo,env=dict(os.environ,BM_ONE_ALPHA=str(config),BM_ZYWE=str(test)),stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
 for l in proc.stdout:
  if l.startswith(url):break
 else:raise RuntimeError('Brak startu Director III')
 print('SERWER',m['version'],k+1,flush=True)
def api(p,typ,q):
 return p.evaluate("""async b=>{
 const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},body:JSON.stringify(b)})
 if(!r.ok)throw Error(b.typ+' '+r.status)
 return await r.json()
 }""",{**p.auth,'typ':typ,'q':q})
def login(p):
 p.wait_for_selector('.osoby article, .pf-view')
 if p.locator('.osoby article').count():
  p.locator('.osoby article',has=p.get_by_role('heading',name=p.imie,exact=True)).get_by_role('button',name='Zawodnik' if p.imie=='Filip' else 'Wejdź',exact=True).click()
 p.wait_for_selector('.pf-view')
 p.wait_for_timeout(600)
# Film jest dowodem dla człowieka i wymaga ffmpeg z Playwrighta. Zbiorcze próby (convergence/proby.mjs) sprawdzają to samo bez nagrania.
FILM=os.getenv('BM_FILM')!='0'
def profile(imie,width):
 ctx=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,locale='pl-PL',timezone_id='Europe/Warsaw',record_video_dir=str(out) if FILM and imie=='Filip' else None,record_video_size={'width':width,'height':844})
 p=ctx.new_page()
 p.imie=imie
 p.metry=31217 if imie=='Filip' else 24131
 p.set_default_timeout(12000)
 def sesja(r):
  if r.url.endswith('/v1') and r.method=='POST' and r.post_data_json.get('sesja') and 'rewizja' in r.post_data_json:
   p.auth={k:r.post_data_json[k] for k in ('sesja','rewizja')}
 p.on('request',sesja)
 p.on('pageerror',lambda e:errors.append(str(e)[:120]))
 p.goto(url)
 login(p)
 p.evaluate('navigator.serviceWorker.ready.then(r=>true)')
 p.locator('#ds-jasny').evaluate('(x,v)=>{x.checked=v;x.dispatchEvent(new Event("change"))}',imie=='Kasia')
 api(p,'zapiszAktywnosc',dict(id='0000000000000000000000000000000'+('7' if imie=='Filip' else '8'),wersja=0,rodzaj='Rower',dzien=str(date.today()-timedelta(days=1)),minuty=75,metry=p.metry))
 return p
def instalacja(p):
 c=p.context.new_cdp_session(p)
 d=c.send('Page.getAppManifest')
 assert not [e for e in d['errors'] if e.get('critical')],d['errors']
 m=json.loads(d['data'])
 assert (m['name'],m['short_name'],m['scope'],m['id'],m['start_url'],m['display'])==('BiegaMy','BiegaMy','/','/','/','standalone')
 assert len(m['icons'])==4
 assert p.locator('link[rel=manifest]').count()==1
 for x in m['icons']+[dict(src='/ikona-ios.png',sizes='180x180')]:
  r=p.request.get(url+x['src'])
  assert r.ok and r.headers['content-type'].startswith('image/png')
  png=r.body()
  assert 'x'.join(str(int.from_bytes(png[i:i+4],'big')) for i in [16,20])==x['sizes']
 assert p.evaluate('navigator.serviceWorker.getRegistrations().then(l=>l.length)')==1
 print('PWA',p.imie,c.send('Page.getInstallabilityErrors'),flush=True)
 c.detach()
def verify(p,i):
 login(p)
 expect(p.locator('#one-mobile strong')).to_contain_text('Uruchomiono')
 a=p.evaluate(r"""()=>({ver:document.querySelector('meta[name=one-alpha]').content,hash:document.querySelector('meta[name=one-alpha]').dataset.build,
 css:getComputedStyle(document.getElementById('one-mobile')).getPropertyValue('--proba'),
 raport:document.getElementById('parametr')?.textContent??'',jasny:document.getElementById('ds-jasny').checked,
 pliki:performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(x=>/\.(css|mjs)$/.test(x))})""")
 assert a['ver']=='1.0.'+str(i) and a['css']==str(i) and a['jasny']==(p.imie=='Kasia'),a['ver']
 assert ['','Ekran pionowy',' × '][i] in a['raport']
 assert any(f.endswith('/panel.mjs')for f in a['pliki'])
 assert all('/alpha/v/'+a['hash']+'/' in f for f in a['pliki']),[f for f in a['pliki']if a['hash'] not in f]
 rows=[]
 q={}
 for j in range(20):
  r=api(p,'treningi',q)
  rows+=r['wpisy']
  if not r.get('dalej'):break
  q={'od':r['dalej']}
 assert [w['metry'] for w in rows if w.get('metry') in [31217,24131]]==[p.metry]
 keys=p.evaluate("""async()=>{const a=[];for(const k of await caches.keys())for(const r of await(await caches.open(k)).keys())a.push(new URL(r.url).pathname);return a}""")
 assert sorted(keys)==sorted(['/bez-internetu','/zapas/strona.css','/zapas/strona.mjs','/zapas/plan.mjs','/zapas/ikona.png']),keys
 print('OK',p.imie,a['ver'],a['hash'],len(a['pliki']),p.metry,a['jasny'],a['raport'],flush=True)
 p.screenshot(path=out/(p.imie+'-'+str(step)+'.png'))
def openpanel(p):
 if not p.locator('#one-mobile').evaluate('e=>e.open'):p.locator('#one-mobile>summary').click()
def check(p):
 openpanel(p)
 p.locator('#one-mobile .a-actions button').nth(1).click()
 expect(p.locator('#one-mobile .glowny')).to_be_visible()
 p.wait_for_timeout(500)
def apply(p,powrot=False):
 # Powrót do wydania, które nie czyta rozszerzonego szkicu, pyta o zgodę (kontrakt.mjs, ostrzezenieSzkicu). Aktualizacja w przód nie pyta.
 pytania=[]
 def odpowiedz(d):
  pytania.append(d.message);d.accept()
 if powrot:
  p.on('dialog',odpowiedz)
 try:
  with p.expect_navigation(timeout=25000):
   p.locator('#one-mobile .glowny').click()
   # Czekanie na nową stronę nie obsługuje pytań na stronie. Pyta powrót do starszego wydania i niepewny wynik ostatniej operacji.
   d=p.locator('dialog.one-pytanie[open]')
   for _ in range(20):
    try:
     if d.count():pytania.append(d.locator('p').inner_text());d.get_by_role('button').first.click();break
     p.wait_for_timeout(150)
    except Exception:break
 finally:
  if powrot:p.remove_listener('dialog',odpowiedz)
 if powrot:assert any('nie otworzy rozszerzonego szkicu' in x for x in pytania),pytania
 p.wait_for_timeout(750)
def show(p,msg):
 expect(p.locator('#one-mobile strong')).to_contain_text(msg,timeout=16000)
 print('OK',msg,flush=True)
try:
 release(0)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  errors=[]
  f=profile('Filip',390);k=profile('Kasia',412)
  step=0
  for p in (f,k):
   instalacja(p)
   verify(p,0)
  for step in (1,2,3):
   release(step)
   check(f)
   f.screenshot(path=out/('oferta'+str(step)+'.png'))
   if step==1:
    if os.getenv("BM_AWARIE"):
     from awarie import sprawdz
     sprawdz(f,out,url)
    f.locator('#one-mobile .a-actions button').last.click()
    expect(f.locator('#one-mobile .glowny')).to_be_hidden()
    check(f)
   if step==2:
    f.route('**/alpha/v/*/styl.css',lambda r:r.abort(),times=1)
    f.locator('#one-mobile .glowny').click()
    show(f,'połączyć')
    f.screenshot(path=out/'przerwa.png')
    assert f.locator('meta[name=one-alpha]').get_attribute('content')=='1.0.1'
    f.wait_for_timeout(950)
   apply(f,powrot=step==3)
   assert k.locator('meta[name=one-alpha]').get_attribute('content')=='1.0.'+str(step-1)
   verify(f,min(step,2) if step<3 else 1)
   check(k);apply(k,powrot=step==3);verify(k,min(step,2) if step<3 else 1)
  if os.getenv("BM_AWARIE"):
   from awarie import telefon
   telefon(k,out,url)
  assert not errors,errors[:3]
  video=f.video
  f.context.close();k.context.close()
  if FILM:video.save_as(out/'aktualizacje.webm')
  b.close()
finally:
 stop()
 tmp.cleanup()
