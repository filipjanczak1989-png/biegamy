"""Rozpakowana paczka od pierwszego kliknięcia: Centrum, dwa konta, plik z folderu „przyklady”, kopia na nośnik, nagłe zatrzymania, przywrócenie, aktualizacja, powrót i demonstracja.
python3 proba-centrum.py <folder rozpakowanej paczki> [<paczka nowszej wersji.zip>]. BM_WEZEL wskazuje program wykonawczy, domyślnie ten z paczki."""
import json,os,re,shutil,signal,socket,subprocess as sp,sys,tempfile,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=Path(sys.argv[1]).resolve();NOWSZA=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None
WEZEL=os.getenv('BM_WEZEL') or str(P/'runtime/node.exe');ZRZUTY=os.getenv('BM_ZRZUTY');t0=time.time();kroki=0;bledy=[]
def krok(t):
  global kroki
  kroki+=1;print('%5.1f s  %s'%(time.time()-t0,t),flush=True)
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d,sync_playwright() as pw:
  d=Path(d);baza=d/'Dane BiegaMy';pen=d/'Pendrive';pen.mkdir()
  env={**os.environ,'BIEGAMY_DANE':str(baza),'BIEGAMY_BEZ_OKNA':'1','BIEGAMY_NOSNIKI':str(pen)}
  def centrum():
    p=sp.Popen([WEZEL,'--no-warnings',str(P/'uruchom.mjs')],cwd=P,env=env,stdout=sp.DEVNULL,stderr=sp.PIPE)
    for _ in range(200):
      try:socket.create_connection(('127.0.0.1',47310),.3).close();return p
      except OSError:time.sleep(.1)
      assert p.poll() is None,p.stderr.read().decode()
    raise AssertionError('Centrum nie wstało')
  def zyje(port):
    try:socket.create_connection(('127.0.0.1',port),.3).close();return True
    except OSError:return False
  c=centrum();b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--lang=en-US']);k=b.new_context(viewport={'width':1180,'height':900},locale='en-US',timezone_id='Europe/Warsaw',accept_downloads=True)
  def nowa():
    p=k.new_page();p.set_default_timeout(20000);p.on('pageerror',lambda e:bledy.append(str(e)[:200]));p.on('request',lambda r:bledy.append('ruch poza komputer '+r.url[:90]) if not re.match(r'(http://127\.0\.0\.1:|data:|blob:)',r.url) else None);return p
  m=nowa()
  def foto(p,n):
    if ZRZUTY:Path(ZRZUTY).mkdir(parents=True,exist_ok=True);p.wait_for_timeout(300);p.screenshot(path=ZRZUTY+'/'+n+'.png',full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
  def klik(n,p=None,limit=90000):(p or m).get_by_role('button',name=n,exact=True).filter(visible=True).first.click(timeout=limit)
  def widac(t,limit=90000):expect(m.locator('#glowne')).to_contain_text(t,timeout=limit)
  def dzial(n):
    s=m.locator('details.dzial > summary',has_text=n)
    if s.locator('..').get_attribute('open') is None:s.click()
    m.wait_for_timeout(400)
  try:
    m.goto('http://127.0.0.1:47310/');widac('gotowe do pierwszego uruchomienia');t=m.locator('body').inner_text()
    for zle in ['port','localhost','127.0','node','Node','Git','SHA','JSON','.mjs']:assert zle not in t,'techniczne słowo w Centrum: '+zle
    foto(m,'c01-centrum-pierwszy-raz');krok('Centrum: jeden przycisk, bez technicznych słów')
    klik('Uruchom BiegaMy');widac('działa');foto(m,'c02-centrum-dziala');krok('BiegaMy działa po jednym kliknięciu')
    dr=sp.run([WEZEL,'--no-warnings',str(P/'uruchom.mjs')],cwd=P,env=env,timeout=30);assert dr.returncode==0;krok('Drugie kliknięcie ikony nie uruchamia drugiego programu')
    o=nowa()
    def osoba(n,h):
      o.get_by_label('Imię').fill(n);o.get_by_label('Hasło, co najmniej').fill(h);o.get_by_label('Powtórz hasło').fill(h);klik('Załóż konto',o);kod=o.locator('output.kod').inner_text();o.get_by_label('Kod jest zapisany').check();klik('Dalej',o);o.wait_for_selector('nav.sig-nawigacja, nav');o.wait_for_timeout(1200);return kod
    o.goto('http://127.0.0.1:47311/');osoba('Marek','sosnowy las 77')
    o.on('filechooser',lambda _:None);klik('Dodaj aktywność',o);o.wait_for_timeout(500)
    with o.expect_file_chooser() as w:klik('Wczytaj plik',o)
    w.value.set_files(str(P/'przyklady/przykładowy bieg.fit'));expect(o.locator('[data-blok=mapa] canvas').first).to_be_visible();klik('Zapisz trening',o);expect(o.locator('main')).to_contain_text('zapisany w dzienniku');krok('Plik FIT z folderu „przyklady”: mapa i zapis')
    o.get_by_role('link',name='Moje konto',exact=True).click();klik('Wyloguj i zmień osobę',o);klik('Załóż konto dla kolejnej osoby',o);osoba('Julia','biały brzeg 12');assert 'zegarek' not in o.locator('main').inner_text().lower();krok('Drugie konto na tym samym komputerze')
    m.bring_to_front();widac('Nie ma jeszcze żadnej kopii');dzial('Kopia i przywracanie');b2=m.get_by_role('button',name=re.compile('^Zrób kopię · Nośnik Pendrive'));b2.click();widac('Kopia gotowa i sprawdzona');foto(m,'c03-kopia');kat=next((pen/'BiegaMy kopie').iterdir());krok('Kopia na drugim nośniku, sprawdzona')
    # Zabity serwer.
    WIN=os.name=='nt'
    dzieci=[int(x) for x in sp.run(['powershell','-NoProfile','-Command','Get-CimInstance Win32_Process -Filter "ParentProcessId=%d and Name=\'node.exe\'" | ForEach-Object ProcessId'%c.pid] if WIN else ['pgrep','-P',str(c.pid)],stdout=sp.PIPE,text=True).stdout.split()]
    assert dzieci,'nie widać procesu BiegaMy'
    pam=lambda p:(int(sp.run(['powershell','-NoProfile','-Command','(Get-Process -Id %d).WorkingSet64'%p],stdout=sp.PIPE,text=True).stdout)/1048576 if WIN else int(re.search(r'VmRSS:\s+(\d+)',Path('/proc/%d/status'%p).read_text()).group(1))/1024)
    print('PAMIĘĆ Centrum %d MB, BiegaMy %d MB'%(pam(c.pid),pam(dzieci[0])),flush=True)
    if dzieci:
      sp.run(['taskkill','/F','/PID',str(dzieci[0])],stdout=sp.DEVNULL) if WIN else os.kill(dzieci[0],signal.SIGKILL);widac('zatrzymało się niespodziewanie');foto(m,'c04-padlo');klik('Uruchom BiegaMy');widac('działa');krok('Nagłe zatrzymanie: Centrum to widzi, jeden przycisk przywraca pracę')
    # Zabite Centrum: serwer nie zostaje w pamięci.
    c.kill();c.wait()
    for _ in range(100):
      if not zyje(47311):break
      time.sleep(.1)
    assert not zyje(47311),'serwer został bez opieki';expect(m.locator('#glowne')).to_contain_text('Centrum nie odpowiada',timeout=15000);c=centrum();m.goto('http://127.0.0.1:47310/');widac('zatrzymane');krok('Zabite Centrum nie zostawia niczego w pamięci, a nowe wstaje')
    # Uszkodzone dane: komunikat, a potem powrót z nośnika.
    for f in ['genesis','klub']:
      p=baza/'prywatnie/dane'/(f+'.sqlite');x=bytearray(p.read_bytes());x[:4096]=b'\0'*4096;p.write_bytes(x)
    klik('Uruchom BiegaMy');widac('Dane na dysku są uszkodzone');foto(m,'c05-uszkodzone');krok('Uszkodzone dane: jasny komunikat i droga do kopii')
    dzial('Kopia i przywracanie');m.get_by_role('button',name='Przywróć',exact=True).first.click();m.locator('dialog').get_by_role('button',name='Tak, przywróć').click();widac('Dane przywrócone z');foto(m,'c06-przywrocone');klik('Uruchom BiegaMy');widac('działa')
    # Otwarta karta po powrocie serwera wraca sama i ściga się z adresem wpisanym przez próbę.
    o.goto('about:blank');o.goto('http://127.0.0.1:47311/');o.locator('.osoba').get_by_text('Marek',exact=True).click();o.get_by_label('Hasło',exact=True).fill('sosnowy las 77');o.keyboard.press('Enter');o.wait_for_selector('main h1');o.wait_for_timeout(800);t=o.locator('main').inner_text();assert 'km' in t and 'Nie masz jeszcze treningów' not in t,t[:400];krok('Po przywróceniu: to samo hasło i ten sam trening')
    if NOWSZA:
      m.bring_to_front();dzial('Aktualizacja');stara=m.locator('dd').first.inner_text()
      zla=d/'zla.zip';zla.write_bytes(NOWSZA.read_bytes()[:-3000]);m.locator('input[type=file]').set_input_files(str(zla));widac('niepełn');foto(m,'c07-zla-aktualizacja');krok('Niepełna paczka aktualizacji zostaje odrzucona')
      m.locator('input[type=file]').set_input_files(str(NOWSZA));widac('Zainstalowano wersję',240000);assert m.locator('dd').first.inner_text()!=stara;foto(m,'c08-po-aktualizacji');krok('Aktualizacja po sprawdzeniu na kopii danych')
      o.goto('http://127.0.0.1:47311/');o.locator('.osoba').get_by_text('Julia',exact=True).wait_for();klik('Cofnij aktualizację');m.locator('dialog').get_by_role('button',name='Tak, wróć').click();widac('Działa wersja',240000);assert m.locator('dd').first.inner_text()==stara;krok('Powrót do poprzedniej wersji, dane zostają')
    dzial('Laboratorium');klik('Uruchom demonstrację');widac('Demonstracja jest otwarta',240000);o.goto('http://127.0.0.1:47321/');o.locator('article',has_text='Zawodniczka').get_by_role('button',name='Wejdź').click();o.wait_for_selector('main h1');o.wait_for_timeout(1000);foto(o,'c09-demonstracja-ola');t=o.locator('main').inner_text();assert 'Marek' not in t and 'km' in t;krok('Demonstracja: osobne dane, zawodniczka')
    o.get_by_role('link',name='Moje konto',exact=True).click();klik('Wyloguj i zmień osobę',o);o.locator('article',has_text='Trener Oli').get_by_role('button',name='Wejdź').click();o.wait_for_selector('main h1');o.wait_for_timeout(800);o.get_by_role('link',name='Moje konto',exact=True).click();klik('Przełącz',o);klik('Otwórz One',o);o.wait_for_selector('main h1');o.wait_for_timeout(1000);expect(o.locator('main')).to_contain_text('Ola');foto(o,'c10-demonstracja-trener');krok('Demonstracja: trener z kodem, bez telefonu')
    m.bring_to_front();dzial('Diagnostyka techniczna')
    with m.expect_download() as w:klik('Pobierz diagnostykę')
    x=Path(w.value.path()).read_text();assert 'Marek' not in x and 'Julia' not in x and 'sosnowy' not in x and str(baza) not in x;foto(m,'c11-diagnostyka');krok('Diagnostyka bez imion, haseł i ścieżek')
    klik('Zamknij wszystko');expect(m.locator('body')).to_contain_text('BiegaMy jest zamknięte',timeout=40000);c.wait(30);assert not zyje(47311) and not zyje(47321) and not zyje(47310);krok('Zamknięcie zwalnia wszystko')
  except BaseException:
    for i,q in enumerate(k.pages):
      try:q.screenshot(path=str(Path(tempfile.gettempdir())/('centrum-%d.png'%i)),full_page=True);print('STRONA',q.url,q.locator('body').inner_text()[:1200])
      except Exception:pass
    raise
  finally:
    b.close()
    if c.poll() is None:c.kill();print('DZIENNIK',c.stderr.read().decode()[-1500:])
print('KROKI',kroki,'BŁĘDY',len(bledy));[print('BŁĄD',x) for x in dict.fromkeys(bledy)];assert not bledy
