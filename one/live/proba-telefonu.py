"""Dwa telefony i jeden prywatny serwer. Prawdziwe kliknięcia w Chrome 360×800 przez HTTPS, tak jak przez Tailscale Serve (zastępuje je proba-wejscie.mjs).
Osoby i treningi są zmyślone. Użycie: python3 one/live/proba-telefonu.py [katalog rozpakowanego wydania]. Bez katalogu działa kod z repozytorium."""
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
    s.c=s.pw.chromium.launch_persistent_context(str(s.d/s.nazwa),executable_path=os.getenv('BM_CHROMIUM'),viewport={'width':360,'height':800},has_touch=True,is_mobile=True,device_scale_factor=2,locale='pl-PL',timezone_id='Europe/Warsaw',ignore_https_errors=True,user_agent='Mozilla/5.0 (Linux; Android 13; SM-M127F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      args=['--host-resolver-rules=MAP '+HOST+' 127.0.0.1','--ignore-certificate-errors','--no-proxy-server','--disable-background-networking'])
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
    assert s.p.get_by_label('Nie wylogowuj mnie na tym urządzeniu').is_checked();s.foto('t-konto-'+imie);s.klik('Załóż konto')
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
    f.zaloz('Filip','sosnowy las 77');t=f.tekst();assert 'Dane przykładowe' not in t and 'Demonstracja' not in t;f.foto('t01-dzisiaj');krok('Filip: konto i ekran Dzisiaj')
    f.dziennik();assert 'km' not in p.locator('main').inner_text() or 'Nie masz jeszcze' in p.locator('main').inner_text(),p.locator('main').inner_text()[:400];krok('Dziennik nowego konta jest pusty')
    b=p.locator('details.samodzielny-gpx').first;b.locator('> summary').click();b.locator('input[type=file]').set_input_files(str(d/'zegarek.fit'));b.locator('[data-gotowe=calosc]').wait_for();f.foto('t02-plik');f.klik('Zapisz trening',b)
    expect(p.locator('body')).to_contain_text('zapisany w dzienniku');krok('Plik FIT z zegarka: mapa, wykresy i zapis')
    p.reload();f.dzisiaj();assert p.locator('.osoba').count()==0;krok('Odświeżenie strony zostawia zalogowanym')
    f.dziennik();assert 'km' in p.locator('main').inner_text()
    # Nowe wydanie na serwerze: serwer staje i wstaje. Nikt nie podaje hasła.
    s.stop();s.wstan();p.wait_for_timeout(9000);f.spokoj();assert p.locator('.osoba').count()==0 and 'Hasło' not in f.tekst(),f.tekst()[:300];krok('Serwer uruchomiony od nowa: otwarta aplikacja wraca bez hasła')
    f.zamknij();s.stop();s.wstan();f.otworz();p=f.p;p.goto(URL+'/');f.dzisiaj();assert p.locator('.osoba').count()==0;krok('Zamknięta aplikacja, restart, ponowne otwarcie z ikony: bez hasła')
    # Telefon w kieszeni: sesja One wygasła, a strona żyje. Zapamiętane logowanie ma zostać.
    s.stop();s.wstan();p.evaluate("(()=>{const D=Date.now;Date.now=()=>D()+2400000;document.dispatchEvent(new Event('visibilitychange'))})()");p.wait_for_timeout(9000);assert p.locator('.osoba').count()==0 and 'Hasło' not in f.tekst(),f.tekst()[:300];p.goto(URL+'/');f.dzisiaj();assert p.locator('.osoba').count()==0;krok('Czterdzieści minut w kieszeni nie kasuje logowania')
    # Wpisywany trening przeżywa restart serwera.
    f.klik('Trening');f.klik('Dodaj aktywność');p.wait_for_timeout(300);f.foto('t03-dodaj')
    x=p.locator('dialog[open]');pole=x.get_by_label('Dystans biegu (km)',exact=True)
    if not pole.is_visible():x.locator('summary',has_text='Dodaj bieg ręcznie').click()
    pole.click();p.keyboard.type('7.3');p.wait_for_timeout(1200);w,zaj=s.wersja(True);assert zaj=='1','serwer nie wie, że ktoś pisze';krok('Gdy ktoś pisze, serwer odkłada aktualizację')
    s.stop();s.wstan();p.wait_for_timeout(7000);zost=pole.input_value() if pole.count() and pole.is_visible() else '';print('       po restarcie pole:',repr(zost),flush=True)
    if zost!='7.3':
      f.foto('t04-po-restarcie');assert re.search('Przywróć|szkic|zachowan',f.tekst()),f.tekst()[:600]
    krok('Wpisywany trening po restarcie serwera: '+('został w polu' if zost=='7.3' else 'czeka jako szkic'))
    # Tryb zawodów.
    p.goto('about:blank');p.goto(URL+'/');f.dzisiaj();f.dziennik();b=p.locator('details.samodzielny-gpx').first
    if b.get_attribute('open') is None:b.locator('> summary').click()
    f.klik('Analizuj na urządzeniu',b);b.locator('[data-lokalnie=gotowe]').wait_for();s.stop();b.locator('input[type=file]').set_input_files(str(d/'las.gpx'));b.locator('[data-gotowe=calosc]').wait_for()
    b.get_by_role('button',name='Co sądzisz o tym biegu?',exact=True).click();expect(b.locator('[data-blok=co-sadzisz]')).to_contain_text('km');assert b.get_by_role('button',name='Zapisz trening',exact=True).count()==0;f.foto('t05-zawody');krok('Tryb zawodów: serwer wyłączony, a plik, mapa i analiza działają')
    p.evaluate("(()=>{const D=Date.now;Date.now=()=>D()+3*3600000})()");p.wait_for_timeout(8000);assert b.locator('[data-gotowe=calosc]').count(),'podgląd zniknął w czasie zawodów: '+f.tekst()[:300];krok('Trzy godziny bez serwera: podgląd zostaje')
    UKRYJ="h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}"
    p.evaluate(UKRYJ,True);p.wait_for_timeout(300);p.evaluate(UKRYJ,False);p.wait_for_timeout(3000);assert 'ukryte' not in (p.locator('body').get_attribute('class') or '') and b.locator('[data-gotowe=calosc]').is_visible(),'po schowaniu telefonu podgląd zniknął';krok('Telefon schowany i wyjęty bez serwera: podgląd wraca')
    s.wstan();p.wait_for_timeout(6000);print('       podgląd po powrocie serwera:',b.locator('[data-gotowe=calosc]').count(),flush=True)
    f.klik('Połącz z dziennikiem',b);f.klik('Zapisz trening',b);expect(p.locator('body')).to_contain_text('zapisany w dzienniku');krok('Po zawodach: zapis bez ponownego wybierania pliku')
    # Opcjonalny Wiesław.
    p.goto(URL+'/');f.dzisiaj();assert p.locator('nav').get_by_role('button',name='Wiesław').count()==0;f.aplikacja();f.foto('t06-aplikacja');t=f.tekst();assert 'Zaktualizowano' in t and 'Wyłączony' in t;krok('Ustawienia: wersja, czas aktualizacji, Wiesław wyłączony')
    f.klik('Włącz Wiesława');p.goto(URL+'/');f.dzisiaj();p.locator('nav').get_by_role('button',name='Wiesław').click();o=p.locator('#wieslaw-sport');o.get_by_role('log').wait_for()
    def pytaj(q):
      n=o.locator('.wl-log p').count();o.get_by_label('Pytanie do Wiesława').fill(q);o.get_by_role('button',name='Wyślij').click();p.wait_for_function('n=>document.querySelectorAll(".wl-log p").length>=n+2&&!/Sprawdzam/.test(document.querySelector(".wl-log").lastElementChild.innerText)',arg=n);return o.locator('.wl-log p').last.inner_text()
    a=pytaj('Ile km w tym tygodniu?');assert 'km' in a,a;print('       Wiesław:',a[:120].replace('\n',' '));a=pytaj('Jakie miałem tempo?');assert '/km' in a,a;print('       Wiesław:',a[:120]);a=pytaj('usuń ten trening');assert 'Tylko odczytuję' in a,a;a=pytaj('boli mnie kolano');assert 'Nie oceniam objawów' in a,a;f.foto('t07-wieslaw');krok('Wiesław: liczy z dziennika, niczego nie zmienia, zdrowia nie ocenia')
    o.get_by_role('button',name='Wyłącz Wiesława').click();p.wait_for_timeout(300);assert p.locator('#wieslaw-sport').count()==0 and p.locator('nav').get_by_role('button',name='Wiesław').count()==0;krok('Wiesław wyłączony jednym przyciskiem')
    # Aplikacja pomiaru: kod na tym samym telefonie, a potem start biegu z ekranu Dzisiaj. Samą aplikację sprawdza emulator (native-run/android/emulator/wysylka.mjs).
    p.goto(URL+'/');f.dzisiaj();assert p.get_by_role('button',name='Zacznij bieg',exact=True).count()==0;p.goto(URL+'/genesis#telefon');p.wait_for_selector('#zakladki button');f.spokoj();p.get_by_role('button',name='Zgadzam się, pokaż kod').click();l=p.get_by_role('link',name='Połącz aplikację na tym telefonie');l.wait_for();h=l.get_attribute('href');assert h.startswith('intent://polacz?adres=https%3A%2F%2Fone.test.ts.net%3A8443&kod=') and 'package=run.biegamy.bieg.lab' in h,h;f.foto('t09-polacz')
    import urllib.parse;kod=urllib.parse.unquote(re.search('kod=([^#]+)#',h).group(1));import http.client;c=http.client.HTTPConnection('127.0.0.1',47313,timeout=5);c.request('POST','/v1/bieg-z-telefonu',json.dumps({'v':1,'typ':'polacz','kod':kod,'nazwa':'Samsung'}),{'Host':HOST+':8443','Tailscale-User-Login':'filip@test','Content-Type':'application/json'});r=c.getresponse();assert r.status==200,(r.status,r.read(),kod)
    p.goto('about:blank');p.goto(URL+'/genesis#telefon');p.wait_for_selector('#zakladki button');f.spokoj();assert 'Samsung' in f.tekst();p.goto(URL+'/');f.dzisiaj();p.get_by_role('button',name='Zacznij bieg',exact=True).wait_for();f.foto('t10-dzisiaj-bieg');krok('Telefon połączony: „Zacznij bieg” jest na ekranie Dzisiaj')
    assert p.get_by_role('button',name='Regeneracja · sen i tętno',exact=True).count()==0,'skrót bez celu'
    # Drugi telefon.
    (d/'cert/kto').write_text('kasia@test');k=Telefon(pw,d,'kasia');k.zaloz('Kasia','biały brzeg 12');k.dziennik();t=k.p.locator('main').inner_text();assert '5,7' not in t and 'FIT' not in t.replace('FIT, GPX','').replace('plik FIT',''),t[:500];k.foto('t08-kasia');krok('Kasia: własne konto, dziennika Filipa nie widzi')
    k.p.goto('about:blank');g=k.p.context.new_page();g.goto(URL+'/');k2=g.locator('body');g.wait_for_selector('main h1');krok('Druga karta Kasi: nadal jej konto')
    k.p.goto(URL+'/genesis');k.p.wait_for_selector('#zakladki button');k.spokoj();k.klik('Wyloguj i zmień osobę');k.p.wait_for_selector('.osoba');assert k.p.get_by_role('button',name='Załóż konto dla kolejnej osoby').count()==0;krok('Wylogowanie działa, a trzeciego konta nie ma')
    k.zamknij();k=Telefon(pw,d,'kasia');k.p.goto(URL+'/');k.p.wait_for_selector('.osoba');krok('Po wylogowaniu nikt nie wchodzi sam')
    w=s.wersja();assert w['version'] and w['uruchomiona'];k.zamknij();f.zamknij()
  finally:
    wej.kill();s.p.poll() is None and s.stop()
  zle=[x for x in bledy if 'net::ERR' not in x and 'Failed to fetch' not in x];print('KROKI %d BŁĘDY %d'%(kroki,len(zle)),*zle[:12],sep='\n');sys.exit(1 if zle else 0)
