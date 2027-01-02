"""Rozszerzenie próby serwera One 1.5.0. Uruchom po proba-telefonu.py, na osobnym pustym katalogu dowodów."""
import csv,secrets
import importlib.util,json,os,re,signal,subprocess as sp,sys,tempfile,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2];KOD=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT;ZRZUTY=os.getenv('BM_ZRZUTY');NODE=os.getenv('BM_WEZEL','node')
HOST='one.test.ts.net';URL='https://'+HOST+':8443';t0=time.time();kroki=0;bledy=[]
GEN=re.search(r'GEN="""(.*?)"""',(ROOT/'one/prywatne/proba-domu.py').read_text(encoding='utf-8'),re.S).group(1)
def krok(t):
  global kroki
  kroki+=1;print('%5.1f s  %s'%(time.time()-t0,t),flush=True)
class Serwer:
  def __init__(s,d):s.d=d;s.p=None
  def wstan(s):
    env={**os.environ,'ONE_HOST':HOST+':8443','ONE_USERS':'filip@test,kasia@test','ONE_DATA':str(s.d/'dane'),'TZ':'Europe/Warsaw'}
    s.log=open(s.d/'serwer.log','a');s.p=sp.Popen([NODE,'--no-warnings','one/prywatne/serwer.mjs'],cwd=KOD,env=env,stdout=s.log,stderr=s.log)
    for _ in range(150):
      if s.p.poll() is not None:raise AssertionError((s.d/'serwer.log').read_text()[-900:])
      if s.wersja():return
      time.sleep(.1)
    raise AssertionError('serwer nie wstał')
  def wersja(s,naglowki=False):
    import http.client
    try:
      c=http.client.HTTPConnection('127.0.0.1',47313,timeout=2);c.request('GET','/wersja-live',headers={'Host':HOST+':8443','Tailscale-User-Login':'filip@test'});r=c.getresponse();t=json.loads(r.read());return (t,r.getheader('x-one-busy')) if naglowki else t
    except OSError:return None
  def stop(s):s.p.send_signal(signal.SIGTERM);assert s.p.wait(20)==0,'serwer nie zamknął się porządnie'
class Telefon:
  def __init__(s,pw,d,nazwa):
    s.pw,s.d,s.nazwa=pw,d,nazwa;s.otworz()
  def otworz(s):
    s.c=s.pw.chromium.launch_persistent_context(str(s.d/s.nazwa),executable_path=os.getenv('BM_CHROMIUM'),viewport={'width':360,'height':800},has_touch=True,is_mobile=True,device_scale_factor=1,locale='en-US',timezone_id='Europe/Warsaw',ignore_https_errors=True,
      args=['--js-flags=--max-old-space-size=128','--host-resolver-rules=MAP '+HOST+' 127.0.0.1','--ignore-certificate-errors','--no-proxy-server','--disable-background-networking'])
    s.p=s.c.pages[0];s.p.set_default_timeout(15000);s.p.on('pageerror',lambda e:bledy.append(s.nazwa+': '+str(e)[:200]))
    s.p.on('request',lambda r:bledy.append('ruch poza serwer: '+r.url[:120]) if not re.match(r'(https://'+HOST.replace('.','\\.')+':8443/|data:|blob:)',r.url) else None)
    # Otwarte z ikony, czyli bez paska przeglądarki.
    s.p.add_init_script("const m=window.matchMedia.bind(window);window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){},removeEventListener(){}}:m(q)")
  def zamknij(s):s.c.close()
  def spokoj(s):
    expect(s.p.locator('main [inert]')).to_have_count(0);s.p.wait_for_function("()=>document.querySelector('main')?.getAttribute('aria-busy')!=='true'");s.p.wait_for_timeout(150)
  def klik(s,n,gdzie=None,ktory=0):(gdzie or s.p).get_by_role('button',name=n,exact=True).filter(visible=True).nth(ktory).click();s.spokoj()
  def dzisiaj(s):s.p.wait_for_selector('main[data-ekran=Dzisiaj],main h1');s.spokoj()
  def tekst(s):return s.p.locator('body').inner_text()
  def foto(s,n):
    if ZRZUTY:Path(ZRZUTY).mkdir(parents=True,exist_ok=True);s.p.screenshot(path=ZRZUTY+'/'+n+'.png',full_page=True)
    assert s.p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'ekran szerszy niż telefon: '+n
  def zaloz(s,imie,haslo):
    s.p.goto(URL+'/');s.p.wait_for_selector('.osoby-dom');s.p.wait_for_timeout(200)
    if s.p.locator('.osoba').count():s.klik('Załóż konto dla kolejnej osoby')
    s.p.get_by_label('Imię',exact=True).fill(imie);s.p.get_by_label('Hasło, co najmniej').fill(haslo);s.p.get_by_label('Powtórz hasło').fill(haslo)
    assert s.p.get_by_label('Nie wylogowuj mnie na tym urządzeniu').is_checked();s.klik('Załóż konto')
    s.p.get_by_label('Kod jest zapisany',exact=True).check();s.p.get_by_role('button',name='Dalej').click();s.dzisiaj()
  def aplikacja(s):
    s.p.goto(URL+'/genesis#aplikacja');s.p.wait_for_selector('#zakladki button');s.spokoj();expect(s.p.locator('h2',has_text='BiegaMy 1.')).to_be_visible()
  def dziennik(s):
    s.klik('Trening');s.klik('Historia')
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d,sync_playwright() as pw:
  d=Path(d);(d/'dane').mkdir();(d/'cert').mkdir()
  sp.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',d/'cert/k.pem','-out',d/'cert/c.pem','-days','2','-subj','/CN='+HOST],check=True,capture_output=True)
  sp.run([NODE,'--no-warnings','--input-type=module','-e',GEN.strip(),str(d),str(int(time.time()*1000))],cwd=ROOT,check=True)
  s=Serwer(d);s.wstan();wej=sp.Popen([NODE,str(ROOT/'one/live/proba-wejscie.mjs'),'8443',str(d/'cert'),HOST+':8443'],stdout=sp.PIPE);wej.stdout.readline()
  try:
    f=Telefon(pw,d,'filip');p=f.p
    (d/'cert/kto').write_text('obcy@test');r=p.goto(URL+'/');assert r.status==403;(d/'cert/kto').write_text('filip@test');krok('Osoba spoza listy nie otworzy nawet strony logowania')

    E=Path(os.environ['BM_ZRZUTY']);E.mkdir(exist_ok=True,parents=True)
    f.zaloz('Filip',secrets.token_urlsafe(16))
    cd=f.c.new_cdp_session(p)
    cd.send('Emulation.setCPUThrottlingRate',{'rate':2})
    p.emulate_media(reduced_motion='reduce')
    print(p.evaluate('navigator.language'),p.evaluate('performance.memory.jsHeapSizeLimit'))
    def size(w,h):p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(145)
    def photo(n):p.wait_for_timeout(330);p.screenshot(path=E/(n+'.png'))
    with (E/'matrix.csv').open('w') as out:out.write('widok,szerokosc,wysokosc,tekst,poza_strona,poza_dialogiem\n')
    def matrix(typ):
      with (E/'matrix.csv').open('a') as out:
        for w,h in [(320,568),(360,800),(390,844),(412,915),(768,1024),(1366,584),(800,360)]:
          size(w,h)
          for scale in [100,150,200]:
            p.evaluate('v=>document.documentElement.style.fontSize=v+"%"',scale)
            p.wait_for_timeout(125)
            errors=p.evaluate('''()=>{let doc=document.documentElement,r=document.querySelector('#wieslaw-sport')||doc;
              return [doc.scrollWidth-innerWidth,r.scrollWidth-r.clientWidth,
              ...[...r.querySelectorAll('button,summary,input:not([type=file]),select')].filter(e=>e.offsetWidth&&(!e.closest('details:not([open])')||e.tagName==='SUMMARY')&&e.getBoundingClientRect().right>innerWidth+2).map(x=>x.textContent.trim().slice(0,20))]}''')
            csv.writer(out).writerow([typ,w,h,scale]+errors)
            assert errors==[0,0],(typ,w,scale,errors[:6])
            if w==360 and scale in [100,200] or w in [320,1366,800] and scale==100:photo(f'{typ}{w}-{scale}')
      size(360,800);p.evaluate("document.documentElement.style.fontSize=''")
      print(typ,'OK')
    print('DZIŚ',p.locator('main').inner_text()[:320])
    matrix('start')
    f.klik('Wybierz dzień');photo('plan')
    f.klik('Dzisiaj');f.klik('Dodaj aktywność');photo('dodaj')
    p.keyboard.press('Escape');f.spokoj()
    p.get_by_text('Jak rozpocząć bieg?',exact=True).tap();photo('pomiar')
    f.klik('Wczytaj trening')
    b=p.locator('details.samodzielny-gpx').first
    b.locator('input[type=file]').wait_for(state='attached')
    f.klik('Analizuj na urządzeniu',b);b.locator('[data-lokalnie=gotowe]').wait_for()
    f.c.set_offline(True)
    b.locator('input[type=file]').set_input_files(str(d/'zegarek.fit'))
    b.locator('[data-gotowe=calosc]').wait_for()
    photo('lokalny')
    assert not re.search(r'Choose Files?|No file chosen|Loading|Submit|Replay|undefined|\bNaN\b',b.inner_text(),re.I),[l for l in b.inner_text().splitlines() if re.search('Choose File|No file|Loading|Submit|Replay|undefined|NaN',l,re.I)]
    for nazwa in ['Mapa','Powtórka','Wykresy','Kilometry i odcinki']:
      b.locator('.pf-do-biegu').get_by_text(nazwa,exact=True).tap()
      print(nazwa,p.evaluate('document.activeElement.tagName'))
      if nazwa=='Powtórka':
        b.get_by_text('Odtwórz',exact=True).first.tap();p.wait_for_timeout(1250);photo('replay');b.get_by_text('Wstrzymaj',exact=True).first.tap()
    b.get_by_text('Co sądzisz o tym biegu?',exact=True).tap()
    b.get_by_label('Zapytaj o ten bieg').fill('Który kilometr był najszybszy?')
    b.get_by_text('Zapytaj',exact=True).tap();photo('fragment')
    print(b.locator('[data-blok=co-sadzisz]').inner_text()[:184])
    b.get_by_text('Połącz z dziennikiem',exact=True).tap()
    expect(b).to_contain_text('Po odzyskaniu połączenia');photo('ponow')
    f.c.set_offline(False);p.wait_for_timeout(850)
    f.klik('Połącz z dziennikiem',b)
    b.locator('[data-blok=zapis-treningu] button').first.wait_for()
    b.locator('.pf-stan-biegu').evaluate('e=>e.scrollIntoView()')
    matrix('karta')
    f.klik('Zapisz trening',b)
    expect(b.locator('.pf-stan-biegu')).to_contain_text('Zapisano')
    b.locator('.pf-stan-biegu').evaluate('e=>e.scrollIntoView()');photo('zapis')
    f.klik('Dzisiaj');photo('ostatni')
    f.klik('Regeneracja · sen i tętno')
    p.locator('[data-regeneracja]').wait_for();photo('regeneracja')
    f.aplikacja();f.klik('Włącz Wiesława')
    p.goto(URL+'/');f.dzisiaj()
    if not p.locator('.pf-last button').count():f.klik('Dzisiaj')
    p.locator('.pf-last button').first.tap()
    q=p.locator('[data-pytaj-wieslawa]').first
    q.wait_for();q.scroll_into_view_if_needed();photo('pomocnik')
    q.tap()
    o=p.locator('#wieslaw-sport')
    o.get_by_role('log').wait_for()
    o.locator('.pf-alive svg').wait_for()
    o.get_by_label('Pytanie do Wiesława').fill('Jakie miałem tempo?')
    o.get_by_label('Pytanie do Wiesława').press('Enter')
    expect(o.locator('.wl-log')).to_contain_text('/km')
    matrix('wieslaw')
    size(360,390);o.get_by_label('Pytanie do Wiesława').focus();photo('klawiatura')
    size(360,800)
    o.locator('.wl-options summary').tap()
    o.get_by_label('Wygląd Wiesława').select_option('static')
    assert o.locator('.pf-alive').get_attribute('data-ruch')=='false'
    o.locator('.wl-stop').tap();assert not o.count()
    q.tap();o.get_by_role('log').wait_for()
    o.get_by_text('Wyłącz Wiesława',exact=True).tap()
    expect(q).to_have_count(0)
    p.reload();f.dzisiaj()
    assert not p.locator('nav').get_by_role('button',name='Wiesław',exact=True).count()
    print('Wyłączony po F5. Błędy',bledy)
    assert not bledy
    f.zamknij()
  finally:
    wej.kill();s.p.poll() is None and s.stop()
