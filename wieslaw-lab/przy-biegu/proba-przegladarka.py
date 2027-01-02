"""Rozmowa przy biegu w prawdziwym prywatnym One, prawdziwymi kliknięciami. Dane zmyślone, tylko 127.0.0.1, bez mikrofonu i modelu.
python proba-przegladarka.py <kopia One z adaptera> [katalog na zrzuty]. BM_NODE wskazuje node 24."""
import json,os,re,subprocess as sp,sys,tempfile,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
TU=Path(__file__).resolve().parent;KOPIA=sys.argv[1];ZRZUTY=Path(sys.argv[2]) if len(sys.argv)>2 else None;CZESC=os.getenv('CZESC','ab')
bledy,t0=[],time.time()
def krok(t):print('%5.1f s  %s'%(time.time()-t0,t),flush=True)
class Serwer:
  def __init__(s,d):
    s.p=sp.Popen([os.getenv('BM_NODE','node'),'--no-warnings',str(TU/'proba-serwer.mjs'),KOPIA,d],stdin=sp.PIPE,stdout=sp.PIPE,text=True,encoding='utf-8');s.__dict__.update(json.loads(s.p.stdout.readline()))
  def __call__(s,co,**k):
    s.p.stdin.write(json.dumps({'co':co,**k})+'\n');s.p.stdin.flush();w=json.loads(s.p.stdout.readline());assert 'blad' not in w,w;return w['ok']
class Okno:
  def __init__(o,b,s,szer,wys):
    o.s=s;o.c=b.new_context(viewport={'width':szer,'height':wys},locale='pl-PL',timezone_id='Europe/Warsaw',has_touch=szer<600,device_scale_factor=2);o.p=o.c.new_page();o.p.set_default_timeout(12000);o.ruch=[];o.mik=0
    o.c.add_init_script("window.__mik=0;window.__wf=0;const f=fetch;window.fetch=(...a)=>{if(/wiechu/.test(Error().stack))window.__wf++;return f(...a)};const g=navigator.mediaDevices;if(g)g.getUserMedia=()=>{window.__mik++;return Promise.reject(Error('próba'))};for(const n of ['speak'])if(window.speechSynthesis)speechSynthesis[n]=()=>{window.__mik++}")
    o.p.on('pageerror',lambda e:bledy.append('wyjątek: '+str(e)[:200]));o.p.on('request',lambda r:(o.ruch.append((r.method,r.url,r.post_data or '')),None if re.match(r'(http://127\.0\.0\.1:|data:|blob:)',r.url) else bledy.append('poza komputer: '+r.url[:100])))
    o.p.on('response',lambda r:bledy.append('serwer %d %s'%(r.status,r.url[-60:])) if r.status>=500 else None)
  def spokoj(o):
    expect(o.p.locator('main [inert]')).to_have_count(0);o.p.wait_for_function("()=>document.querySelector('main')?.getAttribute('aria-busy')!=='true'");o.p.wait_for_timeout(150)
  def klik(o,n,g=None):(g or o.p).get_by_role('button',name=n,exact=True).filter(visible=True).first.click();o.spokoj()
  def wejdz(o,kto):
    o.p.goto(o.s.adres);o.p.locator('.osoba').get_by_text(kto,exact=True).click();o.p.get_by_label('Hasło',exact=True).filter(visible=True).first.fill(o.s.haslo);o.p.keyboard.press('Enter');o.p.wait_for_selector('main h1');o.spokoj()
  def dziennik(o):o.klik('Trening',o.p.locator('nav.pf-nav'));o.klik('Historia')
  def wczytaj(o,n):
    p=o.p
    if not p.get_by_role('button',name='Dodaj aktywność',exact=True).filter(visible=True).count():o.klik('Dzisiaj',p.locator('nav.pf-nav'))
    o.klik('Dodaj aktywność');p.wait_for_timeout(500)
    with p.expect_file_chooser() as f:p.get_by_role('button',name='Wczytaj plik',exact=True).filter(visible=True).first.click()
    f.value.set_files(o.s.pliki+'/'+n);expect(p.locator('main')).to_contain_text('Otwarty: '+n);d=p.locator('details').filter(has=p.locator('> summary',has_text='Wczytaj plik treningu')).filter(visible=True).first
    if d.get_attribute('open') is None:d.locator('> summary').click()
    expect(d.locator('[data-gotowe=calosc]')).to_have_count(1,timeout=20000);return d
  def zapisz(o,n):d=o.wczytaj(n);o.klik('Zapisz trening',d);expect(d).to_contain_text('zapisany w dzienniku')
  # Po widocznym tekście: zwinięte sekcje karty wymieniają też dystanse innych biegów.
  def karta(o,n):
    l=o.p.locator('[data-trening]');t=[x.replace('\n',' ') for x in l.all_inner_texts()];m=[i for i,x in enumerate(t) if re.search(r'(?<![\d,])'+n+r' km',x)];assert m,('brak karty '+n,t[:12]);return l.nth(m[0])
  def foto(o,n):
    assert o.p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'ekran szerszy niż okno: '+n
    if ZRZUTY:ZRZUTY.mkdir(parents=True,exist_ok=True);o.p.wait_for_timeout(300);o.p.screenshot(path=str(ZRZUTY/(n+'.png')))
  @property
  def box(o):return o.p.locator('#wiechu-live')
  def otwarte(o):expect(o.box).to_be_visible();o.p.wait_for_function("()=>document.querySelectorAll('#wiechu-live .wl-log>div').length>1");o.koniecLiczenia()
  def koniecLiczenia(o):expect(o.box.locator('[data-czeka]')).to_have_count(0,timeout=15000)
  def mow(o,t):
    o.box.get_by_label('Pytanie do Wiesława').fill(t);o.p.keyboard.press('Enter');o.koniecLiczenia();return o.box.locator('.wl-log>div').last.inner_text()
def telefon(b,s):
  o=Okno(b,s,360,760);p=o.p;o.wejdz('Marek');o.zapisz('krotki.fit');o.zapisz('spokojny.fit');krok('Marek na telefonie: dwa pliki z zegarka w dzienniku')
  o.dziennik();k=o.karta('5,385');k.scroll_into_view_if_needed();assert o.box.count()==0;k.get_by_role('button',name='Zapytaj Wiesława o ten bieg').click();o.otwarte()
  a=o.box.locator('.wl-log>div').last.inner_text();assert 'km' in a and '/km' in a,a;krok('Co sądzisz o tym biegu? → '+a.replace('\n',' '));o.foto('01-telefon-rozmowa')
  a=o.mow('A gdzie najbardziej zwolniłem?');assert 'Najwolniejszy był' in a,a;krok('→ '+a.replace('\n',' '))
  o.box.get_by_label('Pytanie do Wiesława').fill('Pokaż.');p.keyboard.press('Enter');expect(o.box).to_have_attribute('data-zwiniete','',timeout=20000)
  expect(k.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=20000);p.wait_for_timeout(1200);z=[k.get_by_label(n,exact=True).first.get_attribute('aria-valuetext') for n in ['Początek fragmentu','Koniec fragmentu']];assert z[0]>='17' and z[1]<='26',z;krok('zaznaczony czwarty kilometr: '+' – '.join(z));o.foto('02-telefon-pokaz')
  w=p.evaluate("()=>{const b=document.querySelector('#wiechu-live').getBoundingClientRect(),n=document.querySelector('nav.pf-nav').getBoundingClientRect();return [b.top,b.bottom,n.top,innerHeight]}");assert w[1]<=w[2]+1 and w[3]-w[0]<190,w
  krok('Pokaż → mapa i wykres widać, rozmowa czeka w pasku, dolne menu wolne');linie=o.box.locator('.wl-log>div').count();o.klik('Wróć do rozmowy',o.box);assert o.box.locator('.wl-log>div').count()==linie and linie>=6
  a=o.mow('A jak to wyglądało miesiąc temu?');assert 'Wtedy (' in a,a;krok('→ '+a.replace('\n',' '))
  a=o.mow('A gdybym tak pobiegł półmaraton?');assert 'półmaraton zająłby' in a and 'rachunek' in a,a;krok('→ '+a.replace('\n',' '));o.foto('03-telefon-polmaraton')
  a=o.mow('Dobra, teraz ten drugi trening.')
  if 'O który bieg chodzi' in a:krok('→ pyta, o który');o.box.locator('.wl-log>div').last.get_by_role('button').filter(has_text='2,4').click();o.koniecLiczenia();a=o.box.locator('.wl-log>div').last.inner_text()
  assert 'Przełączam się na bieg' in a,a;expect(o.box.locator('strong')).to_contain_text('2,4');krok('→ '+a.replace('\n',' '))
  a=o.mow('wróć do tamtego');assert 'Przełączam' in a;a=o.mow('Powiedz po ludzku.');krok('Po ludzku → '+a.replace('\n',' '))
  a=o.mow('zapomnij wszystko');assert o.box.locator('.wl-log>div').count()==1 and 'Dziennik i plan zostają' in a,a;a=o.mow('pokaż');assert 'Powiedz, który moment' in a,a;krok('Zapomnij wszystko: linie i wątek znikają, bieg zostaje')
  # Utrata serwera w trakcie i powrót.
  p.route('**/v1',lambda r:r.abort());a=o.mow('a tętno?');assert 'Spróbuj za chwilę' in a or 'Nie ma połączenia' in a,a;p.unroute('**/v1');a=o.mow('a tętno?');assert 'ud./min' in a,a;krok('Bez serwera: jasny komunikat, po powrocie odpowiada')
  o.box.locator('summary').click();o.box.get_by_label('Mów też o tętnie').uncheck();o.koniecLiczenia();assert 'ud./min' not in o.box.locator('.wl-log').inner_text();a=o.mow('a tętno?');assert 'ud./min' not in a,a;krok('Tętno wyłączone znika z rozmowy → '+a)
  # Uśpienie: niedokończona odpowiedź przepada, po długiej przerwie decyduje człowiek.
  p.evaluate("()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__h});const n=Date.now;window.__h=true;document.dispatchEvent(new Event('visibilitychange'));Date.now=()=>n.call(Date)+31*6e4;window.__h=false;document.dispatchEvent(new Event('visibilitychange'));Date.now=n}")
  expect(o.box.locator('form')).to_be_hidden();o.box.locator('.wl-log').get_by_role('button',name='Wróć do rozmowy').click();expect(o.box.locator('form')).to_be_visible();krok('Po uśpieniu rozmowa czeka na decyzję')
  s('popraw',kto='Marek',z=5385,metry=5300);a=o.mow('jakie miałem tempo?');assert 'poprawiony' in a and 'od nowa' in a,a;krok('Bieg poprawiony w innej karcie → '+a.replace('\n',' '))
  assert p.evaluate("()=>window.__mik")==0
  zle=[u for m,u,d in o.ruch if '/v1' in u and re.search(r'zwolni|półmaraton|po ludzku',d)];assert not zle;krok('Treść rozmowy nie wyszła do serwera, mikrofon i głos: 0 prób')
  a=o.mow('zawroty głowy miałem');expect(o.box.locator('.wl-stop')).to_have_count(1);krok('Objaw → '+a)
  # Alarm zgłoszony w One wstrzymuje gdybanie o starcie.
  s('alarm',kto='Marek');a=o.mow('a gdybym pobiegł maraton?');assert 'zająłby' not in a,a;krok('Po alarmie w One → '+a)
  # Zmiana konta: okno znika razem z rozmową.
  p.goto(s.adres+'/genesis#konto');p.wait_for_selector('#zakladki button');o.spokoj();o.klik('Wyloguj i zmień osobę');p.wait_for_selector('.osoba');assert o.box.count()==0
  o.wejdz('Julia');assert o.box.count()==0;o.klik('Wiesław',p.locator('nav.pf-nav'));expect(o.box).to_contain_text('O którym biegu');t=o.box.inner_text();assert '27 grudnia' in t and '2 stycznia' not in t and '2,43' not in t,t;o.foto('04-julia');krok('Julia widzi tylko swoje biegi i pustą rozmowę');o.c.close()
def komputer(b,s):
  o=Okno(b,s,1280,860);p=o.p;o.wejdz('Julia');d=o.wczytaj('interwaly.fit');przed=0
  for n in ['Analizuj na urządzeniu']:
    if p.get_by_role('button',name=n,exact=True).filter(visible=True).count():krok('tryb zawodów dostępny')
  p.evaluate("()=>import('/wiechu/wiechu.mjs').then(()=>1)");p.wait_for_timeout(300);o.c.set_offline(True);d.get_by_role('button',name='Zapytaj Wiesława o ten bieg').click();o.otwarte();a=o.box.locator('.wl-log>div').last.inner_text();assert 'powtórzeń' in a or 'Seria' in a or 'Odcinki' in a,a
  krok('Sam plik bez internetu → '+a.replace('\n',' '));o.foto('05-plik-offline')
  a=o.mow('które było najwolniejsze?');assert 'powtórzenie' in a.lower(),a;o.mow('pokaż');p.wait_for_timeout(600);assert o.box.get_attribute('data-zwiniete') is None;o.foto('06-komputer-pokaz')
  a=o.mow('miesiąc temu?');assert 'tylko ten jeden plik' in a,a;assert p.evaluate('()=>window.__wf')==0;krok('Poziom A: zero zapytań, historia uczciwie niedostępna')
  o.c.set_offline(False);p.keyboard.press('Escape');expect(o.box).to_have_attribute('data-zwiniete','');o.klik('Zakończ',o.box);assert o.box.count()==0
  # Moduł nie wczytuje się: One działa dalej.
  r=Okno(b,s,1280,860);r.c.route('**/wiechu/wiechu.mjs',lambda x:x.abort());r.wejdz('Julia');r.p.once('dialog',lambda x:(krok('Brak modułu → '+x.message),x.accept()));r.dziennik();k=r.karta('5,2');k.get_by_role('button',name='Zapytaj Wiesława o ten bieg').click();r.p.wait_for_timeout(500);k.get_by_role('button',name='Co sądzisz o tym biegu?').click();expect(k.locator('[data-blok=co-sadzisz]')).to_contain_text('5,2');krok('Podstawowa analiza One odpowiada bez Wiesława');o.c.close();r.c.close()
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  s=Serwer(d);b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
  try:
    if 'a' in CZESC:telefon(b,s)
    if 'b' in CZESC:komputer(b,s)
  finally:b.close();s.p.stdin.close();s.p.terminate();s.p.wait(20)
  assert not bledy,bledy;print('Próba przeszła.')
