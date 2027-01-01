"""Pierwszy dzień dwóch osób na jednym komputerze. Każdy krok to prawdziwe kliknięcie albo wpisanie w Chrome, a nie samo otwarcie ekranu.
Osoby są zmyślone. Serwer działa na 127.0.0.1 w katalogu tymczasowym. Przeglądarka ma angielski język i godzinę z serwera."""
import json,os,re,subprocess as sp,sys,tempfile,time
from datetime import datetime,timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2];ZRZUTY=os.getenv('BM_ZRZUTY');WARSZAWA=ZoneInfo('Europe/Warsaw')
CZESC=next((a[8:] for a in sys.argv if a.startswith('--czesc=')),None)
# Bez przygotowanego serwera (pakiet Windows) działa ten sam serwer prób z drzewa.
class Serwer:
  def __init__(s,dom,ms=0,**opcje):
    s.dom,s.ms,s.opcje=dom,ms,opcje;s.wstan()
  def wstan(s):
    s.p=sp.Popen(['node','--no-warnings','one/prywatne/proba-serwer.mjs',str(s.dom),str(s.ms),json.dumps(s.opcje)],cwd=ROOT,stdin=sp.PIPE,stdout=sp.PIPE,text=True,encoding='utf-8')
    s.n=0;s.url=s('start')['adres'];return s
  def __call__(s,co,**k):
    s.n+=1;s.p.stdin.write(json.dumps({'nr':s.n,'co':co,**k})+'\n');s.p.stdin.flush()
    w=json.loads(s.p.stdout.readline())
    if 'blad' in w:raise AssertionError(co+': '+w['blad'])
    return w
  def minelo(s,ms):s('dodaj',ms=ms);s.ms+=ms
  def teraz(s):return datetime.fromtimestamp(s('czas')['teraz']/1000,WARSZAWA)
  def zabij(s):s.p.kill();s.p.wait()
  def koniec(s):s.p.stdin.close();s.p.wait(30)
bledy,kroki=[],[]
t0=time.time()
def krok(t):kroki.append(t);print('%5.1f s  %s'%(time.time()-t0,t),flush=True)
class Okno:
  def __init__(s,b,serwer,szer=1280,wys=900):
    s.c=b.new_context(viewport={'width':szer,'height':wys},locale='en-US',timezone_id='Europe/Warsaw',accept_downloads=True);s.p=s.c.new_page();s.s=serwer;s.p.set_default_timeout(10000);s.nr=0;s.nasluchuj()
  def nasluchuj(s):
    s.p.on('pageerror',lambda e:bledy.append('wyjątek: '+str(e)[:200]))
    s.p.on('response',lambda r:bledy.append('serwer %d %s'%(r.status,(r.request.post_data or r.url)[:120])) if r.status>=500 or r.status==404 else None)
    s.p.on('request',lambda r:bledy.append('ruch poza komputer: '+r.url[:120]) if not re.match(r'(http://127\.0\.0\.1:|data:|blob:)',r.url) else None)
  def nowaKarta(s):
    s.p=s.c.new_page();s.p.set_default_timeout(10000);s.nasluchuj()
  def spokoj(s):
    expect(s.p.locator('main [inert]')).to_have_count(0);s.p.wait_for_function("()=>document.querySelector('main')?.getAttribute('aria-busy')!=='true'");s.p.wait_for_timeout(150)
  def foto(s,n):
    if ZRZUTY:Path(ZRZUTY).mkdir(parents=True,exist_ok=True);s.p.screenshot(path=ZRZUTY+'/'+n+'.png',full_page=True)
    assert s.p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'ekran szerszy niż okno: '+n
  def klik(s,n,gdzie=None,ktory=0):(gdzie or s.p).get_by_role('button',name=n,exact=True).filter(visible=True).nth(ktory).click();s.spokoj()
  def pole(s,n,gdzie=None):return (gdzie or s.p).get_by_label(n,exact=True).filter(visible=True).first
  def rozwin(s,n,gdzie=None):
    d=(gdzie or s.p).locator('details').filter(has=s.p.locator('> summary',has_text=n)).filter(visible=True).first
    if d.get_attribute('open') is None:d.locator('> summary').click()
    s.spokoj();return d
  def ekran(s,n):
    DROGA={'Profil sportowy':['Ja','Profil sportowy'],'Cele':['Ja','Cele'],'Sprzęt':['Ja','+Zdrowie, żywienie i sprzęt','Sprzęt'],'Dziennik':['Trening','Historia'],'Plan':['Trening'],'Wiadomości':['Społeczność','Wiadomości'],'Analiza':['Trening','Analiza'],'Medale i odznaki':['Ja','Medale i odznaki'],'Dzisiaj':['Dzisiaj']}
    for k in DROGA[n]:s.rozwin(k[1:]) if k[0]=='+' else s.klik(k)
  def konto(s,zakladka=None):
    if '/genesis' not in s.p.url:s.p.get_by_role('link',name='Moje konto',exact=True).filter(visible=True).first.click();s.p.wait_for_selector('#zakladki button');s.spokoj()
    zakladka=zakladka or 'Konto'
    if zakladka:s.p.locator('#zakladki').get_by_role('button',name=zakladka,exact=True).click();s.spokoj()
  def tekst(s):return s.p.locator('body').inner_text()
  def zaloz(s,imie,haslo):
    if s.p.locator('.osoba').count():s.klik('Załóż konto dla kolejnej osoby')
    s.pole('Imię').fill(imie);s.p.get_by_label('Hasło, co najmniej').fill(haslo);s.p.get_by_label('Powtórz hasło').fill(haslo);s.klik('Załóż konto')
    kod=s.p.locator('output.kod').inner_text();s.pole('Kod jest zapisany').check();s.p.get_by_role('button',name='Dalej').click();s.p.wait_for_selector('main h1');s.spokoj()
    return kod
  def wejdz(s,imie,haslo,kod=None):
    s.p.goto(s.s.url);s.p.locator('.osoba').get_by_text(imie,exact=True).click();s.pole('Hasło').fill(haslo)
    if kod:s.p.get_by_text('Mam też kod z aplikacji').click();s.pole('Kod z aplikacji').fill(kod)
    s.p.keyboard.press('Enter');s.p.wait_for_selector('main h1');s.spokoj()
  def wyjdz(s):s.konto();s.klik('Wyloguj i zmień osobę');s.p.wait_for_selector('.osoba')
FILIP,KASIA=('Marek','sosnowy las 77'),('Julia','biały brzeg 12')
GEN="""
import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from './one/swiat-przebieg.mjs'
const [k,t]=process.argv.slice(-2),z=(n,b)=>writeFileSync(k+'/'+n,b),b=(o,h)=>swiatPrzebiegu(o,{utc:Math.round(Number(t)/1000)*1000-h*36e5})
z('zegarek.fit',doFit(b([{s:900,v:3},{s:60,stop:true},{s:900,v:3.4}],30)));z('las.gpx',doGpx(b([{s:1500,v:2.8}],54)));z('tor.tcx',doTcx(b([{s:1200,v:3.3}],78)))
// Plik „Z trasą” z aplikacji na telefon, kontrakt native-run/kontrakt/native-run-v1.md: 30 minut, pierwszy kilometr wolniejszy.
const utc=Math.round(Number(t)/1000)*1000-102*36e5,pr=[];let d=0;for(let i=0;i<=1800;i++){if(i)d+=i<400?2.5:3.2;pr.push([i,Math.round(d*10)/10,Math.round((52+d/111195)*1e6)/1e6,17,80])}
z('telefon.json',JSON.stringify({v:1,typ:'biegamy-trening',trening:{sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e10',utc,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:Math.round(d),szacowaneM:0,czas:1800,aktywny:1800,ruch:1800,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.4-lab'},slad:{v:1,probki:pr,przerwy:[],okrazenia:[]}}))
z('telefon2.json',JSON.stringify({v:1,typ:'biegamy-trening',trening:{sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e11',utc:utc-24*36e5,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:Math.round(d),szacowaneM:0,czas:1800,aktywny:1800,ruch:1800,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.4-lab'},slad:{v:1,probki:pr,przerwy:[],okrazenia:[]}}))
"""
def pliki(kat,ms):
  kat.mkdir();sp.run(['node','--no-warnings','--input-type=module','-e',GEN,'--',str(kat),str(ms)],cwd=ROOT,check=True);return kat
KAT=None
def zawiera(o,t,gdzie=None):expect(gdzie or o.p.locator('main')).to_contain_text(t)
def wpis(o,n):return o.p.locator('.treningi > section').filter(has_text=n).first
def wpisz(o,x,v):x.click();x.press('Control+A');o.p.keyboard.type(v);x.press('Tab')
def dodaj(o):
  if not o.p.get_by_role('button',name='Dodaj aktywność',exact=True).filter(visible=True).count():o.ekran('Dzisiaj')
  o.klik('Dodaj aktywność');return o.p.locator('dialog.pf-add[open]')
def reczny(o,km,minuty,kiedy,rodzaj=None):
  f=dodaj(o)
  for n,v in [('Data biegu',kiedy.strftime('%d.%m.%Y')),('Start biegu',kiedy.strftime('%H:%M')),('Dystans biegu (km)',km),('Czas (minuty)',minuty)]:wpisz(o,o.pole(n,f),v)
  if rodzaj:o.rozwin('Sekundy i rodzaj biegu',f).locator('select').first.select_option(label=rodzaj)
  o.klik('Sprawdź bieg',f);f.get_by_role('button',name='Zapisz bieg ręczny').click();o.spokoj()
def zPliku(o,nazwa,km):
  f=dodaj(o)
  # Prawdziwy przycisk i okno wyboru pliku, a nie podstawienie pliku z boku.
  o.p.on('filechooser',lambda _:None);o.p.wait_for_timeout(500)
  with o.p.expect_file_chooser() as okno:o.p.get_by_role('button',name='Wczytaj plik',exact=True).filter(visible=True).first.click()
  okno.value.set_files(str(KAT/nazwa));p=o.p;expect(p.locator('main')).to_contain_text('Otwarty: '+nazwa);f=o.rozwin('Wczytaj plik treningu')
  expect(f.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=20000);expect(f.locator('[data-gotowe=calosc]')).to_have_count(1)
  o.klik('Zapisz trening',f);zawiera(o,'zapisany w dzienniku',f);zawiera(o,km,f);return f
def dzienFilipa(b,s):
  o=Okno(b,s);p=o.p
  p.goto(s.url);expect(p.get_by_role('heading',name='Załóż pierwsze konto')).to_be_visible();o.foto('f01-pierwsze-konto')
  kod=o.zaloz(*FILIP);zawiera(o,'Marek',p.locator('header>span'));krok('Marek: pierwsze uruchomienie, własne hasło, kod odzyskania, od razu „Mój tydzień”');o.foto('f02-moj-tydzien')
  o.ekran('Profil sportowy');f=o.rozwin('Wypełnij profil')
  f.locator('select').nth(0).select_option('Poprawa wyniku');f.locator('select').nth(1).select_option('10 km');f.get_by_label('Cel własnymi słowami').fill('10 km poniżej 50 minut')
  for dz in ['Wt','Czw','Ndz']:f.get_by_label(dz,exact=True).check()
  o.klik('Zapisz profil sportowy');zawiera(o,'Dni na trening · Wt, Czw, Ndz');krok('Marek: profil sportowy i preferencje')
  o.ekran('Sprzęt');f=o.rozwin('Dodaj buty');f.get_by_label('Marka i model').fill('Buty szare');f.locator('select').last.select_option(label='Wszystkich pasujących treningów');o.klik('Dodaj sprzęt');zawiera(o,'Buty szare');krok('Marek: buty, domyślne dla biegów')
  t=s.teraz();reczny(o,'6,4','35',t-timedelta(days=4,hours=2),'Spokojny');zawiera(o,(lambda d:f'{d.day}.{d.month}.{d.year}')(t-timedelta(days=4))+' · 6,4 km');krok('Marek: bieg wpisany ręcznie, z przecinkiem')
  o.ekran('Dzisiaj');o.rozwin('Ustal cel tygodnia');wpisz(o,o.pole('Cel tygodnia (km)'),'25');o.klik('Zapisz cel');zawiera(o,'25 km');krok('Marek: cel tygodnia')
  o.klik('Zaplanuj trening') if p.get_by_role('button',name='Zaplanuj trening',exact=True).filter(visible=True).count() else o.ekran('Plan');f=o.rozwin('Zaplanuj własny trening')
  wpisz(o,f.get_by_label('Dystans w km'),'8,5');o.klik('Dodaj do planu',f);zawiera(o,'8,5 km');o.ekran('Dzisiaj');zawiera(o,'8,5 km');
  # Nic na ekranach w domu nie prowadzi do rzeczy, których tu nie ma.
  for droga in [['Dzisiaj'],['Społeczność'],['Ja'],['Ja','+Planowanie i aktywności','Szczegóły dnia'],['Ja','Cele']]:
    for k in droga:o.rozwin(k[1:]) if k[0]=='+' else o.klik(k)
    x=o.tekst()
    for w in ['Miasto Dobra','World','na Androidzie','Intervals','Zamknięta Beta']:assert w not in x,(droga,w)
  o.ekran('Dzisiaj');krok('Marek: trening w planie na dziś, a na ekranach nie ma ślepych przycisków');o.foto('f03-plan-na-dzis')
  f=zPliku(o,'zegarek.fit','5,759');krok('Marek: plik FIT, mapa i zapis');o.foto('f04-karta-po-zapisie')
  expect(f.locator('figure[data-wykres]').first).to_be_visible();f.locator('.bm-pasek label').filter(has_text='Szybkość').locator('select').select_option('50');o.klik('Odtwórz',f);p.wait_for_timeout(900);o.klik('Wstrzymaj',f)
  o.klik('Zapamiętaj trasę na tym urządzeniu',f);zawiera(o,'Trasa zapamiętana',f);krok('Marek: wykresy, międzyczasy, odtwarzanie i trasa zachowana na tym komputerze')
  o.klik('Co sądzisz o tym biegu?',f);x=f.locator('[data-blok=co-sadzisz]');zawiera(o,'Druga połowa była szybsza',x);o.klik('Który kilometr był najszybszy?',x);o.klik('Pokaż na wykresie',x);zawiera(o,'km',x)
  for zle in ['Wiesław','model','API']:assert zle not in x.inner_text(),zle
  krok('Marek: „Co sądzisz o tym biegu?” liczy bez Wiesława i pokazuje fragment na wykresie');o.foto('f05-co-sadzisz')
  for n,k in [('las.gpx','km'),('tor.tcx','3,9')]:zPliku(o,n,k)
  krok('Marek: pliki GPX i TCX')
  f=zPliku(o,'telefon.json','5,4');expect(f.locator('figure[data-wykres]').first).to_be_visible();o.klik('Co sądzisz o tym biegu?',f);zawiera(o,'Druga połowa była szybsza',f);o.foto('f05b-telefon')
  # Ten sam bieg z telefonu przy wpisie z ręki: One pyta i prowadzi tam, gdzie da się odpowiedzieć.
  reczny(o,'5,1','29',s.teraz()-timedelta(hours=126),'Spokojny');dodaj(o);o.p.on('filechooser',lambda _:None)
  with p.expect_file_chooser() as okno:p.get_by_role('button',name='Wczytaj plik',exact=True).filter(visible=True).first.click()
  okno.value.set_files(str(KAT/'telefon2.json'));f=o.rozwin('Wczytaj plik treningu');o.klik('Zapisz trening',f);f.get_by_text('Porównaj i wybierz').click();p.wait_for_selector('#zakladki button');o.spokoj();p.get_by_role('button',name=re.compile('^Ten sam trening, weź')).click();o.spokoj();expect(p.locator('#widok')).not_to_contain_text('Czekają na Twoją decyzję')
  o.konto('Konto');o.klik('Otwórz One');p.wait_for_selector('main h1');o.spokoj();krok('Marek: bieg z telefonu i wpis z ręki to jeden trening, decyzja w jednym miejscu')
  o.ekran('Analiza');zawiera(o,'5 km');krok('Marek: trening z telefonu w jednym pliku, z trasą, wykresami i rekordem')
  o.ekran('Dziennik');k=wpis(o,'plik FIT');d=o.rozwin('Popraw dystans',k);wpisz(o,o.pole('Dystans biegu (km)',d),'5,8');o.klik('Zapisz dystans',d);zawiera(o,'Dystans poprawiony na 5,8 km',p.locator('body'));expect(wpis(o,'plik FIT')).to_contain_text('5,8 km');krok('Marek: poprawiony dystans')
  # Notatka to dane o zdrowiu: One mówi to przy polu i prowadzi do zgody.
  f=o.rozwin('Jak poszło?',wpis(o,'plik FIT'));f.get_by_text('Moim koncie').click();p.wait_for_selector('#zakladki button');o.spokoj();o.konto('Dane o zdrowiu');o.klik('Zgadzam się: Odczucia');o.konto('Konto');o.klik('Otwórz One');p.wait_for_selector('main h1');o.spokoj();o.ekran('Dziennik')
  f=o.rozwin('Jak poszło?',wpis(o,'plik FIT'));f.locator('select').first.select_option(label='Dobrze');f.locator('textarea').fill('Druga połowa poszła lżej.');o.klik('Zapisz ocenę',f);zawiera(o,'Druga połowa poszła lżej.',wpis(o,'plik FIT'));krok('Marek: notatka przy biegu')
  o.ekran('Plan');zawiera(o,'trening poza planem');o.klik('Więcej');o.rozwin('Kalendarz miesięczny');o.klik('Pokaż miesiąc');expect(p.locator('.ds-miesiac input').first).to_have_value(re.compile('^'+s.teraz().strftime('%Y-%m')+'|'+'(styczeń|luty|marzec|kwiecień|maj|czerwiec|lipiec|sierpień|wrzesień|październik|listopad|grudzień) '+str(s.teraz().year)));zawiera(o,'5,8 km');o.foto('f06-miesiac');krok('Marek: tydzień i miesiąc')
  # Karta zamknięta i otwarta od nowa. Logowanie obejmuje jedną kartę, więc One pyta o osobę i hasło, a dane i trasa czekają.
  p.close();o.nowaKarta();o.p.goto(s.url);o.p.wait_for_selector('.osoba');o.wejdz(*FILIP);p=o.p;o.ekran('Dziennik');zawiera(o,'5,8 km');h=o.rozwin('Trasa, wykresy i odtwarzanie',wpis(o,'plik FIT'));expect(h.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=20000);krok('Marek: zamknięta karta, ponowne wejście, trening i trasa na miejscu')
  # Inne urządzenie: wpis jest, trasy nie ma i One mówi dlaczego. Cudzy plik dostaje ostrzeżenie, właściwy przywraca mapę.
  r=Okno(b,s);r.wejdz(*FILIP);r.ekran('Dziennik');h=r.rozwin('Trasa, wykresy i odtwarzanie',wpis(r,'plik FIT'));zawiera(r,'nie została zapamiętana na tym urządzeniu',h)
  for plik,tekst in [('las.gpx','To może być inny bieg'),('zegarek.fit','Wrócić do trasy później?')]:
    with r.p.expect_file_chooser() as okno:h.get_by_role('button',name='Wybierz pliki').click()
    okno.value.set_files(str(KAT/plik));zawiera(r,tekst,h)
  expect(h.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=20000);r.c.close();krok('Marek na drugim urządzeniu: trening jest, trasa wraca po wskazaniu pliku')
  h=wpis(o,'plik FIT');h.get_by_role('button',name='Usuń trasę z tego urządzenia',exact=True).click();o.klik('Usuń',p.locator('dialog[open]'));zawiera(o,'Trasa usunięta z tego urządzenia',p.locator('body'));zawiera(o,'5,8 km',wpis(o,'plik FIT'));krok('Marek: usunięta trasa nie zabiera treningu')
  return o,kod
def dodajTelefon(o,s):
  o.klik('Dodaj telefon');sekret=o.p.locator('.mfa-klucz').inner_text().strip()
  assert o.p.locator('.mfa-qr').evaluate('i=>i.complete&&i.naturalWidth>0'),'kod do zeskanowania się nie pokazał'
  o.pole('Sześć cyfr z telefonu').fill(s('kod',sekret=sekret)['kod']);o.klik('Potwierdź');zawiera(o,'Telefon dodany',o.p.locator('#komunikat'));return sekret
def jakoTrener(o,s,sekret):
  # Kod działa raz, więc przy następnym wejściu aplikacja w telefonie pokazuje już kolejny.
  s.minelo(31000);o.wejdz(*FILIP,s('kod',sekret=sekret)['kod']);o.konto();o.klik('Przełącz');o.klik('Otwórz One');o.p.wait_for_selector('main h1');o.spokoj()
  # Trener wraca na ekran, na którym skończył.
  if o.p.get_by_role('button',name='Wróć do planowania',exact=True).filter(visible=True).count():o.klik('Wróć do planowania')
  zawiera(o,'Planowanie');zawiera(o,'Marek · trener',o.p.locator('header>span'))
def menu(o,n):o.klik(n,o.p.locator('nav').last)
def naSekcji(o,n):o.p.locator('main button').filter(has_text=re.compile('^'+n+'$')).filter(visible=True).first.click();o.spokoj()
def dzienKasi(o,s):
  p=o.p
  # Nowa rzecz na ekranie osoby A nie może zostać dla osoby B.
  o.wyjdz();kodK=o.zaloz(*KASIA);zawiera(o,'Nie masz jeszcze treningów');t=o.tekst()
  zawiera(o,'Julia',p.locator('header>span'))
  for cudze in ['8,5 km','Marek','Buty szare']:assert cudze not in t,'na koncie Julii widać: '+cudze
  krok('Julia: własne konto, pusty dziennik, nic z konta Marka');o.foto('k01-pierwszy-ekran')
  o.ekran('Profil sportowy');f=o.rozwin('Wypełnij profil');f.locator('select').nth(0).select_option(index=1);o.klik('Zapisz profil sportowy');krok('Julia: własny profil')
  t=s.teraz();reczny(o,'5','30',t-timedelta(days=2,hours=3),'Spokojny');o.ekran('Dzisiaj');o.rozwin('Ustal cel tygodnia');wpisz(o,o.pole('Cel tygodnia (km)'),'15');o.klik('Zapisz cel');krok('Julia: samodzielny bieg i cel, bez trenera')
  o.konto('Dom');o.klik('Poproś o prowadzenie');zawiera(o,'prośba czeka');o.foto('k02-prosba');krok('Julia: prosi Marka o prowadzenie')
  o.wyjdz();o.wejdz(*FILIP);zawiera(o,'8,5 km');o.konto('Dom');zawiera(o,'Julia prosi');o.klik('Zgadzam się');sekret=dodajTelefon(o,s);krok('Marek: zgoda, kod z telefonu, otwarta rola trenera')
  o.klik('Przełącz');o.klik('Otwórz One');p.wait_for_selector('main h1');o.spokoj();zawiera(o,'Nie ma jeszcze osób, które dały Ci zgodę');assert '5 km' not in p.locator('main').inner_text();krok('Marek jako trener: bez zgody nie widzi niczego');o.foto('k03-trener-bez-zgody')
  o.wyjdz();o.wejdz(*KASIA);o.konto('Dane o zdrowiu');o.klik('Zgadzam się: Odczucia');p.locator('#zakladki').get_by_role('button',name='Zgody',exact=True).click();o.spokoj()
  for z in ['Plan treningowy','Treningi i raporty','Odczucia']:o.klik('Udziel: '+z)
  o.foto('k04-zgody');krok('Julia: wybrane zgody, każda osobno')
  o.wyjdz();jakoTrener(o,s,sekret);menu(o,'Zespół');naSekcji(o,'Plan');zawiera(o,'Julia')
  assert '5 km' not in p.locator('main').inner_text(),'trener widzi bieg sprzed zgody'
  o.klik('Zaplanuj dzień zawodnika');o.klik('Zaplanuj bieg');expect(o.pole('Dzień biegu')).to_have_value(s.teraz().strftime('%d.%m.%Y'))
  wpisz(o,o.pole('Dystans w km'),'6');o.pole('Opis trenera').fill('Luźno, tempo rozmowy.');o.klik('Sprawdź plan');o.klik('Zatwierdź bieg');zawiera(o,'Spokojny bieg · 6 km');krok('Marek jako trener: układa bieg, a wpisu sprzed zgody nie widzi')
  # Dwie godziny później: trener widzi treningi zaczęte po zgodzie, więc bieg musi odbyć się po niej.
  o.wyjdz();s.minelo(2*3600000);p.clock.install(time=s.teraz());o.wejdz(*KASIA);zawiera(o,'Luźno, tempo rozmowy.');o.foto('k05-trening-od-trenera');krok('Julia: widzi trening od trenera')
  o.ekran('Wiadomości');p.locator('main textarea').filter(visible=True).first.fill('Jutro wolę biec rano.');o.klik('Wyślij tekst');zawiera(o,'Jutro wolę biec rano.');krok('Julia: wiadomość do trenera')
  reczny(o,'6,1','36',s.teraz()-timedelta(hours=1),'Spokojny');o.ekran('Plan');zawiera(o,'✓ zrobione');krok('Julia: wykonanie samo łączy się z planem')
  o.ekran('Dziennik');f=o.rozwin('Jak poszło?',wpis(o,'6,1 km'));f.locator('select').first.select_option(label='Dobrze');f.locator('textarea').fill('Równo i spokojnie.');f.get_by_label('Pokaż ocenę i notatkę trenerowi').check();o.klik('Zapisz ocenę',f);krok('Julia: ocena i notatka, pokazane trenerowi')
  o.wyjdz();jakoTrener(o,s,sekret);menu(o,'Rozmowy');naSekcji(o,'Rozmowa · Julia');zawiera(o,'Jutro wolę biec rano.');menu(o,'Zespół');naSekcji(o,'Dziennik');zawiera(o,'6,1 km');t=p.locator('main').inner_text();assert 'Równo i spokojnie.' in t,t[:800];assert '5 km' not in t.replace('5,54','') or '30:00' not in t,'bieg sprzed zgody u trenera';o.foto('k06-trener-widzi');krok('Marek jako trener: wiadomość, bieg po zgodzie i udostępniona ocena')
  o.wyjdz();o.wejdz(*KASIA);o.konto('Zgody')
  for z in ['Treningi i raporty','Odczucia']:o.klik('Cofnij: '+z)
  krok('Julia: cofa dwie zgody');o.wyjdz();jakoTrener(o,s,sekret);t=p.locator('main').inner_text();assert '6,1' not in t and 'Równo i spokojnie.' not in t,'po cofnięciu zgody trener nadal widzi dane';menu(o,'Zespół');t=p.locator('main').inner_text();assert '6,1' not in t,t[:600];o.foto('k07-po-cofnieciu');krok('Marek jako trener: po cofnięciu nie widzi treningów ani oceny')
  o.wyjdz();o.wejdz(*KASIA);o.ekran('Dziennik');zawiera(o,'6,1 km');krok('Julia: własna historia została')
  return kodK,sekret
def bezpieczenstwo(b,o,s,kodF,sekret):
  p=o.p;o.wyjdz()
  # Wstecz po wyjściu nie pokazuje danych poprzedniej osoby.
  p.go_back();p.wait_for_timeout(1500);t=o.tekst();assert '6,1 km' not in t and 'Równo' not in t,'cofnięcie pokazało dane po wylogowaniu';p.goto(s.url);p.wait_for_selector('.osoba');krok('Przycisk wstecz po wyjściu niczego nie pokazuje')
  p.locator('.osoba').get_by_text('Marek',exact=True).click()
  for i in range(5):o.pole('Hasło').fill('zgaduję %d xx'%i);o.klik('Wejdź')
  zawiera(o,'Nieprawidłowe hasło',p.locator('#komunikat'));o.pole('Hasło').fill(FILIP[1]);o.klik('Wejdź');zawiera(o,'Za dużo prób',p.locator('#komunikat'));o.foto('b01-za-duzo-prob');krok('Pięć złych haseł zatrzymuje próby, nawet dobre hasło czeka')
  o.klik('To nie ja');o.wejdz(*KASIA);krok('Blokada Marka nie zamyka konta Julii')
  # Niezapisany formularz i przerwa: druga osoba nic nie widzi, właścicielka odzyskuje pola.
  o.ekran('Wiadomości');x=p.locator('main textarea').filter(visible=True).first;x.fill('Tajna notatka Julii');p.wait_for_timeout(1200)
  p.clock.fast_forward(16*60000);p.wait_for_selector('.osoba',timeout=15000);zawiera(o,'Kwadrans bez ruchu',p.locator('#komunikat'));o.foto('b02-przerwa');krok('Kwadrans bez ruchu zamyka konto')
  s.minelo(40000);o.wejdz(*FILIP,s('kod',sekret=sekret)['kod']);t=o.tekst();assert 'Tajna' not in t and 'szkic' not in t.lower(),'druga osoba widzi cudzy szkic';zapis=p.evaluate("()=>JSON.stringify({...sessionStorage,...localStorage})");assert 'Tajna' not in zapis;krok('Marek po Julii: nie widzi jej szkicu ani śladu po nim')
  o.wyjdz();o.wejdz(*KASIA);o.ekran('Wiadomości');x=p.locator('main textarea').filter(visible=True).first;x.fill('Druga notatka Julii');p.wait_for_timeout(1200);p.clock.fast_forward(16*60000);p.wait_for_selector('.osoba',timeout=15000);o.wejdz(*KASIA);zawiera(o,'niezapisany szkic',p.locator('body'));o.ekran('Wiadomości');o.klik('Odzyskaj szkic');expect(p.locator('main textarea').filter(visible=True).first).to_have_value('Druga notatka Julii');o.foto('b03-szkic');krok('Julia po przerwie odzyskuje własny szkic')
  p.locator('main textarea').filter(visible=True).first.fill('')
  # Dwie karty i zmiana hasła.
  q=Okno(b,s);q.wejdz(*KASIA);o.konto('Hasło');o.pole('Obecne hasło').fill('złe hasło 123');p.get_by_label('Nowe hasło, co').fill('nowe hasło julii');o.pole('Powtórz hasło').fill('nowe hasło julii');o.klik('Zmień hasło');zawiera(o,'Obecne hasło się nie zgadza',p.locator('#komunikat'))
  for n,v in [('Obecne hasło',KASIA[1]),('Powtórz hasło','nowe hasło julii')]:o.pole(n).fill(v)
  p.get_by_label('Nowe hasło, co').fill('nowe hasło julii');o.klik('Zmień hasło');zawiera(o,'Hasło zmienione',p.locator('#komunikat'));krok('Zmiana hasła wymaga obecnego')
  q.p.get_by_role('link',name='Moje konto',exact=True).filter(visible=True).first.click();q.p.wait_for_selector('.osoba',timeout=15000);krok('Drugie okno z dawnym hasłem jest wylogowane');q.c.close()
  # Odzyskanie dostępu kodem.
  o.wyjdz();p.locator('.osoba').get_by_text('Marek',exact=True).click();o.klik('Nie pamiętam hasła');o.pole('Kod odzyskania').fill('aaaa-bbbb-cccc-dddd-eeee');p.get_by_label('Nowe hasło, co').fill('jeziorna mgła 5');o.pole('Powtórz hasło').fill('jeziorna mgła 5');o.klik('Ustaw nowe hasło');zawiera(o,'nie pasuje',p.locator('#komunikat'))
  o.pole('Kod odzyskania').fill(kodF.upper().replace('-',' '));p.get_by_label('Nowe hasło, co').fill('jeziorna mgła 5');o.pole('Powtórz hasło').fill('jeziorna mgła 5');o.klik('Ustaw nowe hasło');nowy=p.locator('output.kod').inner_text();assert nowy!=kodF;o.pole('Kod jest zapisany').check();p.get_by_role('button',name='Dalej').click();p.wait_for_selector('main h1');o.spokoj();zawiera(o,'5,8 km');krok('Marek: nowe hasło kodem odzyskania, dziennik na miejscu')
  o.konto('Hasło');zawiera(o,'ustawiono nowe hasło kodem odzyskania');zawiera(o,'pięć nieudanych prób hasła');krok('Historia konta mówi, co się z nim działo')
  # Nagła śmierć serwera i ponowny start.
  o.klik('Konto',p.locator('#zakladki'));o.klik('Otwórz One');s.zabij();o.klik('Trening');zawiera(o,'Brak połączenia',p.locator('body'));assert '/genesis' not in p.url,'brak serwera wyrzucił z ekranu';krok('Program się zatrzymał: ekran zostaje i mówi, że nie ma połączenia');s.wstan();p.goto(s.url);p.wait_for_selector('.osoba');krok('Po zabiciu serwera i starcie trzeba zalogować się od nowa')
  o.wejdz('Marek','jeziorna mgła 5');o.ekran('Dziennik');zawiera(o,'5,8 km');assert s('dziennik')['ok'];krok('Dane po nagłym zatrzymaniu są całe')
def glowna():
  global KAT
  with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
    s=Serwer(Path(d)/'dom');KAT=pliki(Path(d)/'pliki',s('czas')['teraz']);b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--lang=en-US']);o=None
    try:
      o,kod=dzienFilipa(b,s)
      kodK,sekret=dzienKasi(o,s)
      if CZESC!='dzien':bezpieczenstwo(b,o,s,kod,sekret)
    except Exception:
      for i,c in enumerate(b.contexts):
        for q in c.pages:
          try:q.screenshot(path='/tmp/domu-%d.png'%i,full_page=True);print('STRONA',i,q.url,'\n',q.locator('body').inner_text()[:3000])
          except Exception:pass
      raise
    finally:b.close();s.koniec() if s.p.poll() is None else None
  print('KROKI',len(kroki),'· BŁĘDY',len(bledy))
  for x in dict.fromkeys(bledy):print('BŁĄD',x)
  assert not bledy
if __name__=='__main__':glowna()
