"""Kalendarz okresu, sprzęt, siła, plan startu, nawodnienie i panel zespołu w przeglądarce. Tylko lokalny serwer w ustawieniu Bety z danymi prób."""
import os
import re
import subprocess
from datetime import date, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

def klik(p, nazwa, gdzie=None):
    (gdzie or p).get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[inert]')).to_have_count(0)

def wybor(p, nazwa):
    return p.locator('label').filter(has_text=re.compile('^'+re.escape(nazwa))).locator('select').first

def rozwin(p, tekst, gdzie=None):
    d=(gdzie or p).locator('details').filter(has=p.locator('> summary', has_text=tekst)).first
    if d.get_attribute('open') is None:
        d.locator('> summary').click()
    expect(p.locator('[inert]')).to_have_count(0)
    return d

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa

def konto(nazwa, szer):
    p = browser.new_page(viewport={'width':szer,'height':920}, accept_downloads=True)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status)+' '+r.url+' '+(r.request.post_data or '')[:160]) if r.status >= 400 else None)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

def ekran(p, nazwa):
    if p.get_by_role('button', name='Wróć do tygodnia', exact=True).count():
        klik(p, 'Wróć do tygodnia')
    if p.get_by_role('button', name='Całe menu', exact=True).count():
        klik(p, 'Całe menu')
    klik(p, nazwa)

def stan(p, tekst):
    expect(p.locator('[role=status]').filter(has_text=tekst).first).to_be_visible()

def plan(a):
    ekran(a, 'Plan i wykonanie')
    for i, km in enumerate((8, 10)):
        f = rozwin(a, 'Zaplanuj własny trening')
        f.get_by_label('Dzień', exact=True).fill(str(dzis+timedelta(days=1+i)))
        f.get_by_label('Dystans w km', exact=True).fill(str(km))
        wybor(f, 'Pora dnia').select_option('rano')
        klik(a, 'Dodaj do planu', f)
        stan(a, 'Dodano własny trening')
    okres = rozwin(a, 'Miesiąc, sezon i zmiana wielu treningów')
    b = okres.locator('[data-blok=okres]')
    wybor(b, 'Okres kalendarza').select_option('mezocykl')
    expect(a.locator('[inert]')).to_have_count(0)
    pola = b.locator('input[data-trening]')
    expect(pola).to_have_count(2)
    expect(b).to_contain_text('rano')
    for i in range(2):
        pola.nth(i).check()
    expect(b).to_contain_text('Zaznaczone treningi · 2')
    b.get_by_label('Liczba dni (minus cofa)', exact=True).fill('7')
    klik(a, 'Sprawdź zmianę', b)
    expect(b.locator('[data-podglad]')).to_contain_text('Zmieni się · 2')
    foto(a, 'okres-podglad')
    klik(a, 'Zatwierdź zmianę', b)
    stan(a, 'Zapisano · 2 treningi')
    rozwin(a, 'Ostatnie wspólne zmiany', b)
    klik(a, 'Cofnij tę zmianę', b)
    stan(a, 'Cofnięto · 2')
    expect(b.locator('[data-dzien="'+str(dzis+timedelta(days=1))+'"] input[data-trening]')).to_have_count(1)
    d = rozwin(a, 'Niedostępność, wyjazdy i obozy', b)
    wybor(d, 'Co planujesz').select_option('Wyjazd')
    d.get_by_label('Do dnia', exact=True).fill(str(dzis+timedelta(days=2)))
    d.get_by_label('Nazwa (opcjonalnie)', exact=True).fill('Góry z rodziną')
    klik(a, 'Zapisz te dni', d)
    expect(b).to_contain_text('dni z treningiem w planie: 2')
    wybor(b, 'Okres kalendarza').select_option('rok')
    expect(a.locator('[inert]')).to_have_count(0)
    foto(a, 'okres-rok')

def sprzet(a):
    ekran(a, 'Sprzęt')
    f = rozwin(a, 'Dodaj buty albo inny sprzęt')
    f.get_by_label('Marka i model', exact=True).fill('Buty próbne')
    f.get_by_label('Używany od', exact=True).fill(str(dzis-timedelta(days=60)))
    f.get_by_label('Przebieg na początku (km)', exact=True).fill('120')
    f.get_by_label('Przypomnij przy (km, opcjonalnie)', exact=True).fill('700')
    klik(a, 'Dodaj sprzęt', f)
    k = a.locator('[data-sprzet="Buty próbne"]')
    expect(k).to_contain_text('z 700 km')
    foto(a, 'sprzet')

def sila(a):
    ekran(a, 'Siła')
    f = rozwin(a, 'Nowy zestaw')
    f.get_by_label('Nazwa zestawu', exact=True).fill('Nogi A')
    f.get_by_label('Ćwiczenie', exact=True).fill('Przysiad ze sztangą')
    f.get_by_label('Ciężar (kg)', exact=True).fill('60')
    klik(a, 'Utwórz zestaw', f)
    z = a.locator('[data-zestaw="Nogi A"]')
    expect(z).to_contain_text('3 × 8 × 60 kg')
    t = rozwin(a, 'Trenuję teraz', z)
    t.get_by_label('Czas całości (minuty)', exact=True).fill('45')
    foto(a, 'sila-trening')
    klik(a, 'Zapisz trening siłowy', t)
    expect(a.locator('[data-sesja]')).to_contain_text('3 serie · 1440 kg łącznie')
    expect(a.locator('[data-blok=rekordy-cwiczen]')).to_contain_text('60 kg × 8')
    foto(a, 'sila')
    ekran(a, 'Dziennik treningów')
    w = a.locator('[data-trening^="aktywnosc/"]').first
    expect(w).to_contain_text('Trening siłowy')
    s = rozwin(a, 'Teren, pogoda i sprzęt', a.locator('[data-trening][data-grupa=sila]').first)
    wybor(s, 'Teren').select_option('Hala')
    s.get_by_label('Temperatura (°C)', exact=True).fill('18')
    klik(a, 'Zapisz szczegóły', s)
    expect(a.locator('[data-szczegoly]').first).to_have_text('Hala · 18 °C')
    with a.expect_download() as d:
        klik(a, 'Pobierz dziennik (CSV)')
    tresc = Path(d.value.path()).read_text(encoding='utf-8')
    assert tresc.startswith('\ufeffDzień;Grupa;Rodzaj') and 'Trening siłowy' in tresc, tresc[:200]
    foto(a, 'dziennik-szczegoly')

def start(a):
    ekran(a, 'Starty')
    f = rozwin(a, 'Dodaj start')
    f.get_by_label('Nazwa zawodów', exact=True).fill('Dycha próbna')
    f.get_by_label('Dzień startu', exact=True).fill(str(dzis+timedelta(days=20)))
    f.get_by_label('Docelowy czas startu (opcjonalny)', exact=True).fill('45:00')
    klik(a, 'Dodaj start', f)
    expect(a.locator('body>aside')).to_contain_text('Wybierz dystans startu')
    expect(a.locator('[data-start="Dycha próbna"]')).to_have_count(0)
    expect(f.get_by_label('Nazwa zawodów',exact=True)).to_have_value('Dycha próbna')
    f.get_by_label('Dystans startu',exact=True).select_option('10000')
    klik(a, 'Dodaj start', f)
    k = lambda: a.locator('[data-start="Dycha próbna"] [data-blok=plan-startu]')
    rozwin(a, 'Plan startu', a.locator('[data-start="Dycha próbna"]'))
    rozwin(a, 'Ułóż plan startu', k())
    wybor(k(), 'Ważność').select_option('A')
    wybor(k(), 'Strategia').select_option('negatywny')
    k().locator('textarea').nth(0).fill('5; Woda; 0,5; 20; żel')
    k().locator('textarea').nth(1).fill('+numer, żele')
    # Trasa 10 km na południku: 100 m w górę do połowy, potem w dół. Punkty z profilu dochodzą do wpisanych ręcznie.
    trasa = '<gpx><rte>'+''.join('<rtept lat="%.6f" lon="20"><ele>%d</ele></rtept>' % (50+i*50/111194.93, i if i<=100 else 200-i) for i in range(201))+'</rte></gpx>'
    k().get_by_label('Profil trasy z pliku GPX (zostaje na tym urządzeniu)', exact=True).set_input_files({'name':'trasa.gpx','mimeType':'application/gpx+xml','buffer':trasa.encode()})
    klik(a, 'Dopisz punkty z profilu', k())
    stan(a, 'Dopisano punkty. Trasa w pliku ma 10 km')
    pkt = k().locator('textarea').nth(0).input_value().split('\n')
    assert pkt[0].startswith('5; Woda') and len(pkt)==3 and 'Profil' in pkt[1], pkt
    klik(a, 'Zapisz plan startu', k())
    stan(a, 'Zapisano plan startu')
    rozwin(a, 'Plan startu', a.locator('[data-start="Dycha próbna"]'))
    rozwin(a, 'Międzyczasy na 45:00', k())
    tab = k().locator('[data-blok=miedzyczasy]')
    expect(tab).to_contain_text('5 km · Woda')
    expect(tab.locator('tbody tr').last).to_contain_text('45:00')
    foto(a, 'start-plan')

def woda(a):
    ekran(a, 'Dziennik żywieniowy')
    b = a.locator('[data-blok=nawodnienie]')
    klik(a, '+250 ml', b)
    klik(a, '+500 ml', b)
    expect(b).to_contain_text('0,75 l')
    foto(a, 'nawodnienie')
    klik(a, 'Poprzedni dzień')
    f = rozwin(a, 'Dodaj posiłek na ten dzień')
    f.get_by_label('Nazwa (opcjonalnie)', exact=True).fill('Owsianka')
    f.get_by_label('Masa porcji w gramach', exact=True).fill('250')
    for pole, ile in (('Kalorie', 120), ('Białko', 5), ('Tłuszcz', 3), ('Węglowodany', 18)):
        f.get_by_label(pole+' w 100 g', exact=True).fill(str(ile))
    klik(a, 'Zapisz posiłek', f)
    klik(a, 'Zapisz też dziś · Owsianka')
    stan(a, 'Skopiowano na dziś')
    klik(a, 'Następny dzień')
    expect(a.get_by_role('button', name='Popraw · Owsianka', exact=True)).to_have_count(1)
    expect(a.locator('body')).to_contain_text('300')

TCX='''import('/lapy.mjs').then(m=>{
  const punkty=(s,n,f)=>Array.from({length:n},(_,i)=>f(new Date(Date.UTC(2026,8,1,6,0,s+i*5)).toISOString(),(52+(s/5+i)*.0002).toFixed(6))).join('')
  const tp=(c,l)=>'<Trackpoint><Time>'+c+'</Time><Position><LatitudeDegrees>'+l+'</LatitudeDegrees><LongitudeDegrees>17.0</LongitudeDegrees></Position></Trackpoint>'
  const tcx=(sport,l)=>'<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="'+sport+'"><Id>x</Id>'+l.map(x=>'<Lap><Track>'+x+'</Track></Lap>').join('')+'</Activity></Activities></TrainingCenterDatabase>'
  const gpx='<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="x"><trk><trkseg>'+punkty(0,100,(c,l)=>'<trkpt lat="'+l+'" lon="17.0"><time>'+c+'</time></trkpt>')+'</trkseg></trk></gpx>'
  const b=t=>new TextEncoder().encode(t),blad=t=>{try{m.czytajTcx(b(t));return null}catch(e){return e.message}}
  const dwa=[punkty(0,50,tp),punkty(250,50,tp)]
  return {tcx:m.podsumujGpx(m.czytajTcx(b(tcx('Running',dwa)))),gpx:m.podsumujGpx(m.czytajGpx(b(gpx))),przerwa:m.czytajTcx(b(tcx('Running',[punkty(0,50,tp),punkty(600,50,tp)]))).length,
    rower:blad(tcx('Biking',dwa)),bezTrasy:blad(tcx('Running',['<Trackpoint><Time>2026-09-01T06:00:00Z</Time></Trackpoint>'])),encja:blad('<!DOCTYPE x>'+tcx('Running',dwa)),cofniety:blad(tcx('Running',[dwa[1],dwa[0]]))}
})'''

def tcx(a):
    r = a.evaluate(TCX)
    assert r['tcx'] == r['gpx'] and r['tcx']['metry'] > 1500, r
    assert r['przerwa'] == 2, r
    assert 'tylko bieg' in r['rower'] and 'nie ma śladu' in r['bezTrasy'] and 'Niedozwolona' in r['encja'] and 'kolejność' in r['cofniety'], r

def uklad(a):
    if a.get_by_role('button', name='Wróć do tygodnia', exact=True).count():
        klik(a, 'Wróć do tygodnia')
    a.locator('[data-kafel=tydzien]').wait_for()
    d = rozwin(a, 'Ułóż swój dzień')
    klik(a, 'Ukryj · Forma', d)
    expect(a.locator('[data-kafel=forma]')).to_have_count(0)
    klik(a, 'Wyżej · Plan tygodnia', d)
    expect(a.locator('[data-kafel]').first).to_have_attribute('data-kafel', 'tydzien')
    foto(a, 'uklad-dnia')
    a.reload()
    wejscie = a.locator('.konta button').filter(has_text='Zawodnik 02')
    wejscie.or_(a.locator('[data-kafel=tydzien]')).first.wait_for()
    if wejscie.count():
        wejscie.click()
    a.locator('[data-kafel=tydzien]').wait_for()
    expect(a.locator('[data-kafel=forma]')).to_have_count(0)
    expect(a.locator('[data-kafel]').first).to_have_attribute('data-kafel', 'tydzien')

def raport(a):
    ekran(a, 'Plan i wykonanie')
    wybor(a, 'Okres raportu').select_option('miesiac')
    klik(a, 'Pokaż raport')
    with a.expect_download() as pobrany:
        klik(a, 'Pobierz tygodnie (CSV)')
    tresc = Path(pobrany.value.path()).read_text(encoding='utf-8')
    assert tresc.startswith('\ufeffOd;Do;Biegi') and len(tresc.splitlines()) >= 5, tresc[:200]
    okres = rozwin(a, 'Miesiąc, sezon i zmiana wielu treningów')
    # Plan zaczyna się jutro, więc ostatniego dnia miesiąca cały miesiąc nie ma go wcale. Dwa tygodnie od poniedziałku mają go zawsze.
    wybor(okres, 'Okres kalendarza').select_option('dwa')
    expect(okres.locator('h3').first).to_contain_text('Dwa tygodnie')
    with a.expect_download() as pobrany:
        klik(a, 'Pobierz plan (CSV)', okres)
    assert 'Dzień;Rodzaj;Odmiana' in Path(pobrany.value.path()).read_text(encoding='utf-8')
    a.evaluate('window.print=()=>{window.wydrukowano=1}')
    klik(a, 'Drukuj albo zapisz PDF')
    assert a.evaluate('window.wydrukowano') == 1
    a.emulate_media(media='print')
    w = a.locator('.wydruk')
    expect(w).to_be_visible()
    expect(w).to_contain_text('Raport treningów')
    assert w.locator('button').count() == 0 and not a.locator('.wydruk ~ *, body > *:not(.wydruk)').filter(visible=True).count()
    if os.getenv('BM_ZRZUTY'):
        a.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / 'wydruk.png'), full_page=True)
    a.emulate_media(media='screen')
    a.evaluate("dispatchEvent(new Event('afterprint'))")
    expect(w).to_have_count(0)

def cisza(a):
    ekran(a, 'Powiadomienia')
    klik(a, 'Zapisz godziny ciszy', rozwin(a, 'Ustawienia powiadomień'))
    stan(a, 'Zapisano godziny ciszy')
    rozwin(a, 'Ustawienia powiadomień')
    expect(a.get_by_role('button', name='Wyłącz godziny ciszy', exact=True)).to_be_visible()
    foto(a, 'godziny-ciszy')

def trener(t):
    klik(t, 'Rozmowy')
    d = t.locator('[data-blok=do-wielu]')
    if d.count():
        d.locator('> summary').click()
        klik(t, 'Wszyscy', d)
        d.locator('textarea').fill('W sobotę spotykamy się o 9:00.')
        klik(t, 'Wyślij do wybranych', d)
        stan(t, 'Wysłano · ')
        foto(t, 'do-wielu')
    klik(t, 'Wróć do planowania')
    klik(t, 'Zespół')
    osoba = t.locator('[data-osoba]').first
    nazwa = osoba.get_attribute('data-osoba')
    ile = t.locator('[data-osoba]').count()
    klik(t, 'Dodaj do ulubionych · '+nazwa)
    wybor(t, 'Pokaż').select_option('ulubieni')
    klik(t, 'Pokaż grupę')
    expect(t.locator('[data-osoba]')).to_have_count(1)
    wybor(t, 'Pokaż').select_option('')
    t.get_by_label('Szukaj osoby', exact=True).fill('nie ma takiej')
    klik(t, 'Pokaż grupę')
    expect(t.get_by_text('Nikt nie pasuje do tego wyboru.')).to_be_visible()
    t.get_by_label('Szukaj osoby', exact=True).fill('')
    wybor(t, 'Kolejność').select_option('kontakt')
    klik(t, 'Pokaż grupę')
    expect(t.locator('[data-osoba]')).to_have_count(ile)
    foto(t, 'zespol')
    klik(t, 'Plan · Zawodnik 02')
    b = rozwin(t, 'Miesiąc, sezon i zmiana wielu treningów').locator('[data-blok=okres]')
    # Własne treningi zawodnika trener widzi, ale ich nie zaznaczy.
    expect(b).to_contain_text('Wyjazd · Góry z rodziną')
    expect(b.locator('input[data-trening]')).to_have_count(0)
    foto(t, 'okres-trener')
    klik(t, 'Wróć · Zespół')
    klik(t, 'Siła · Zawodnik 02')
    expect(t.locator('[data-zestaw="Nogi A"]')).to_contain_text('60 kg')
    expect(t.get_by_role('button', name='Usuń zestaw · Nogi A')).to_have_count(0)
    klik(t, 'Wróć · Zespół')
    klik(t, 'Sprzęt · Zawodnik 02')
    expect(t.locator('[data-sprzet="Buty próbne"]')).to_be_visible()
    klik(t, 'Wróć · Zespół')
    klik(t, 'Starty · Zawodnik 02')
    expect(t.locator('[data-blok=plan-startu]')).to_contain_text('najważniejszy start', ignore_case=True)
    klik(t, 'Wróć · Zespół')
    klik(t, 'Dziennik · Zawodnik 02')
    s = rozwin(t, 'Szablony odpowiedzi')
    s.get_by_label('Nazwa szablonu', exact=True).fill('Pochwała')
    s.get_by_label('Treść', exact=True).fill('Dobra robota, tak trzymaj.')
    klik(t, 'Dodaj szablon', s)
    expect(t.locator('[data-blok=szablony]')).to_contain_text('Szablony odpowiedzi · 1')
    foto(t, 'dziennik-trenera')

bledy=[]
with Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--bez-plikow'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None)
            a=konto('Zawodnik 02',360)
            dzis=date.fromisoformat(a.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
            for krok in (plan,sprzet,sila,start,woda,tcx,raport,cisza,uklad):
                krok(a)
                print('  '+krok.__name__, flush=True)
            trener(konto('Studio • trzy role',1280))
            assert not bledy,bledy
            print('OK · kalendarz okresu, sprzęt, siła, plan startu, nawodnienie, raporty, TCX, cisza, układ dnia i panel zespołu')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
