"""Kalendarz z przenoszeniem, sezon, trendy, rekordy, zespół i pliki wymiany w przeglądarce. Tylko lokalny serwer i zmyślone treningi."""
import json
import os
import re
import subprocess
from datetime import date, timedelta
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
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


def api(typ, q=None, kto='b2', _s={}):
    if kto not in _s:
        _s[kto] = json.load(urlopen(Request(url+'/v1', json.dumps({'typ':'demo','q':{'konto':kto}}).encode(), {'Content-Type':'application/json','Origin':url,'Sec-Fetch-Site':'same-origin'})))
        _s[kto] = _s[kto]['sesja'] if isinstance(_s[kto], dict) else _s[kto]
    wezel = lambda t, d: json.load(urlopen(Request(url+'/v1', json.dumps({'typ':t,'q':d,'sesja':_s[kto],'rewizja':_s.get(kto+'/r')}).encode(), {'Content-Type':'application/json','Origin':url,'Sec-Fetch-Site':'same-origin'})))
    _s[kto+'/r'] = wezel('kontekst', {})['rewizja']
    try:
        return wezel(typ, q or {})
    except HTTPError as e:
        raise AssertionError(typ+' '+str(q)+' '+str(e.code)+' '+e.read().decode()[:200])

def dane():
    nr = 0
    for t in range(14, 0, -1):
        for i, km in enumerate((8, 10, 14)):
            d = PON - timedelta(days=7*t-2*i)
            if t in (6, 7):
                continue
            api('zapiszReczny', {'utc':int((d-date(1970,1,1)).total_seconds()*1000)+8*3600000,'metry':(km*1000+(14-t)*150),'czas':km*330,'wersja':nr,'potwierdzam':True})
            nr += 1
    wersja = 0
    for i, (typ, metry) in enumerate((('Spokojny bieg',9000),('Bieg ciągły',10000),('Długi bieg',18000))):
        api('zlecBieg', {'cel':'b2','id':None,'data':str(PON+timedelta(days=8+2*i)),'typ':typ,'metry':metry,'wersja':wersja}, 'demo')
        wersja += 1
    api('zapiszStart', {'id':'5'*32,'wersja':0,'nazwa':'Półmaraton Wiosenny','dzien':str(PON+timedelta(days=7*16+6)),'metry':21098,'cel':None})
    api('zapiszStart', {'id':'6'*32,'wersja':0,'nazwa':'Dycha po drodze','dzien':str(PON+timedelta(days=7*9+6)),'metry':10000,'cel':None})
    api('zapiszTeczke', {'rodzaj':'planStartu','id':'5'*32,'wersja':0,'dane':{'priorytet':'A','strategia':'rowno','rozrzut':0,'limit':None,'punkty':[],'wyposazenie':[],'logistyka':'','raport':None}})
    api('zapiszTeczke', {'rodzaj':'wynik','id':'7'*32,'wersja':0,'dane':{'metry':10000,'setne':262000,'dzien':str(PON-timedelta(days=400)),'zrodlo':'zawody','nazwa':'Bieg Jesienny'}})

def plan(t):
    klik(t, 'Zespół')
    klik(t, 'Plan · Zawodnik 02')
    return rozwin(t, 'Miesiąc, sezon i zmiana wielu treningów').locator('[data-blok=okres]')

def siatka(t):
    b = plan(t)
    wybor(t, 'Okres kalendarza').select_option('dwa')
    s = b.locator('[data-blok=siatka]')
    dzien = lambda n: s.locator('[data-dzien="'+str(PON+timedelta(days=n))+'"]')
    expect(dzien(8)).to_contain_text('9 km Spokojny bieg')
    # Mysz: przeciągnięcie pokazuje skutek i czeka na zgodę.
    dzien(8).locator('[data-trening]').drag_to(dzien(9))
    expect(s.locator('[data-podglad-siatki]')).to_contain_text('Spokojny bieg')
    expect(dzien(8).locator('[data-trening]')).to_have_count(1)
    foto(t, 'siatka-podglad')
    klik(t, 'Zatwierdź przeniesienie')
    stan(t, 'Przeniesiono trening.')
    expect(dzien(9)).to_contain_text('9 km')
    # Klawiatura: wybór treningu, wybór dnia, kopia.
    wybor(t, 'Po wskazaniu dnia').select_option('kopiuj')
    dzien(9).locator('[data-trening]').focus()
    t.keyboard.press('Enter')
    expect(dzien(9).locator('[data-trening]')).to_have_attribute('aria-pressed', 'true')
    t.keyboard.press('Escape')
    expect(dzien(9).locator('[data-trening]')).to_have_attribute('aria-pressed', 'false')
    t.keyboard.press('Enter')
    dzien(13).get_by_role('button', name=re.compile('^Przenieś tutaj')).click()
    expect(t.locator('[inert]')).to_have_count(0)
    klik(t, 'Zatwierdź kopię')
    expect(dzien(13)).to_contain_text('9 km')
    expect(dzien(9)).to_contain_text('9 km')
    for okres in ('dzien', 'tydzien', 'miesiac', 'mezocykl', 'kwartal'):
        wybor(t, 'Okres kalendarza').select_option(okres)
        expect(t.locator('[inert]')).to_have_count(0)
        klik(t, 'Później')
        klik(t, 'Dziś')

def sezon(t):
    b = t.locator('[data-blok=okres]')
    wybor(t, 'Okres kalendarza').select_option('sezon')
    expect(b.locator('[data-blok=os-sezonu] figure')).to_be_visible()
    with t.expect_download() as d:
        klik(t, 'Pobierz do kalendarza (ICS)')
    tekst = Path(d.value.path()).read_text()
    assert tekst.count('BEGIN:VEVENT') >= 4 and 'Półmaraton Wiosenny' in tekst, (tekst.count('BEGIN:VEVENT'), re.findall('SUMMARY.*', tekst))
    u = rozwin(t, 'Ułóż sezon do startu')
    expect(u.get_by_label('Kilometry na tydzień teraz', exact=True)).not_to_have_value('')
    u.get_by_label('Kilometry w najcięższym tygodniu', exact=True).fill('50')
    klik(t, 'Pokaż propozycję', u)
    expect(u.locator('section[data-blok]').first).to_be_visible()
    foto(t, 'sezon-propozycja')
    klik(t, 'Zapisz bloki sezonu', u)
    stan(t, 'Zapisano sezon')
    expect(b.locator('.pas-blokow li').first).to_be_visible()
    expect(b.locator('.pas-blokow li[data-start=A]')).to_have_count(1)
    foto(t, 'sezon-os')

def zespol(t):
    klik(t, 'Wróć · Zespół')
    k = rozwin(t, 'Kalendarz całego zespołu').locator('[data-blok=kalendarz-zespolu]')
    expect(k.locator('tr[data-osoba="Zawodnik 02"]')).to_be_visible()
    klik(t, 'Późniejsze dni', k)
    expect(k.locator('tr[data-osoba="Zawodnik 02"]')).to_contain_text('9 km')
    wybor(t, 'Zakres').select_option('28')
    expect(t.locator('[inert]')).to_have_count(0)
    expect(k.locator('thead').first.locator('th')).to_have_count(29)
    rozwin(t, 'Podsumowanie grupy w tym okresie')
    expect(k.locator('[data-blok=raport-grupy]')).to_contain_text('Trenowało')
    foto(t, 'zespol-kalendarz')
    wybor(t, 'Pokaż').select_option('plan się kończy')
    d = rozwin(t, 'Zapisane widoki')
    d.get_by_label('Nazwa widoku', exact=True).fill('Do dopisania planu')
    klik(t, 'Zapisz obecny wybór', d)
    stan(t, 'Zapisano widok.')
    rozwin(t, 'Zapisane widoki')
    klik(t, 'Otwórz widok · Do dopisania planu')
    expect(wybor(t, 'Pokaż')).to_have_value('plan się kończy')

def tydzien_i_bloki(t):
    """Reality Check XIV: nazwa bloku nie rusza celów, a „bez planu” dotyczy wybranego tygodnia."""
    klik(t, 'Wyczyść filtry')
    klik(t, 'Notatki i bloki · Zawodnik 02')
    blok = t.locator('[data-blok]').filter(has_text='cele tygodni').first
    nazwa = blok.get_attribute('data-blok')
    cele = re.search(r'cele tygodni ([^b]+) km', blok.inner_text()).group(1)
    assert cele.count('/') > 0, cele
    d = rozwin(t, 'Zmień blok', blok)
    d.get_by_label('Nazwa bloku').fill('Po zmianie nazwy')
    klik(t, 'Zapisz blok', d)
    stan(t, 'Zmieniono blok.')
    expect(t.locator('[data-blok="Po zmianie nazwy"]')).to_contain_text('cele tygodni '+cele)
    foto(t, 'blok-po-zmianie-nazwy')
    # Inna liczba kilometrów pyta, zanim zastąpi cele. Odmowa niczego nie zapisuje.
    pytania = []
    t.add_locator_handler(t.locator('dialog.one-pytanie[open]'), lambda okno: (pytania.append(okno.locator('p').inner_text()), okno.get_by_role('button').last.click()))
    d = rozwin(t, 'Zmień blok', t.locator('[data-blok="Po zmianie nazwy"]'))
    d.get_by_label('Kilometry biegu na tydzień (opcjonalnie)').fill('99')
    klik(t, 'Zapisz blok', d)
    stan(t, 'Nie zapisano. Cele tygodni zostają.')
    assert len(pytania) == 1 and cele in pytania[0], pytania
    klik(t, 'Wróć · Zespół')
    wybor(t, 'Pokaż').select_option('bez planu')
    klik(t, 'Pokaż grupę')
    puste = 'W tym tygodniu nie ma planu.'
    for krok in range(8):
        for osoba in t.locator('[data-osoba]').all():
            expect(osoba).to_contain_text(re.compile(re.escape(puste)+'|Planu od trenera w tym tygodniu nie ma'))
        klik(t, 'Następny tydzień')
    expect(t.locator('[data-osoba="Zawodnik 02"]')).to_contain_text(puste)
    foto(t, 'bez-planu-w-tygodniu')
    klik(t, 'Wyczyść filtry')

def przeglad_bez_zgody(t):
    klik(t, 'Wróć do planowania')
    klik(t, 'Poranny przegląd')
    glowny = t.locator('main')
    expect(glowny).to_contain_text('O zdrowiu i samopoczuciu przegląd nigdy nic nie mówi.')
    foto(t, 'przeglad-pelny')
    klik(t, 'Zespół', glowny)
    expect(t.locator('[data-osoba]').first).to_be_visible()
    api('genesis', {'typ': 'cofnij', 'odbiorca': 'demo', 'zakresy': ['treningi'], 'klucz': 'cofniecie-w-probie'})
    p = konto('Studio • trzy role', 390)
    # Zmiana zgody zamyka otwartą kartę trenera. Jej 401 jest spodziewane.
    bledy[:] = [b for b in bledy if not b.startswith('401 ')]
    klik(p, 'Poranny przegląd')
    glowny = p.locator('main')
    expect(glowny).to_contain_text(re.compile('Bez pełnej zgody|Nie wiadomo'))
    for zdanie in ('Dziś nikt nie ma treningu w planie', 'nikt nie miał treningu'):
        expect(glowny).not_to_contain_text(zdanie)
    expect(glowny).to_contain_text('Brak zgody na treningi · Zawodnik 02')
    # Podpowiedź Wiesława nie ściska tekstu do kolumny po ukrytym portrecie.
    for tekst in p.locator('.w-obecnosc:visible > div:not(.w-postac):not(.wiersz)').all():
        assert tekst.bounding_box()['width'] > 250, tekst.bounding_box()
    foto(p, 'przeglad-bez-zgody')
    klik(p, 'Zespół', glowny)
    expect(p.locator('[data-osoba="Zawodnik 02"]')).to_contain_text('Brak zgody na treningi')

def analityka(a):
    ekran(a, 'Forma i analiza')
    rozwin(a, 'Tygodnie, miesiące i lata')
    w = a.locator('[data-blok=trendy]')
    expect(w.locator('figure')).to_have_count(1)
    expect(w).to_contain_text('Przerwa od')
    foto(a, 'trendy')
    for s in ('miesiac', 'rok'):
        wybor(a, 'Porównuj').select_option(s)
        expect(a.locator('[inert]')).to_have_count(0)
    rozwin(a, 'Rekordy na wszystkich dystansach')
    r = a.locator('[data-blok=rekordy-wszystkie]')
    expect(r.locator('[data-dystans="10 km"]')).to_contain_text('43:40')
    d = rozwin(a, 'Dodaj wynik')
    d.get_by_label('Wynik (np. 58,42 albo 3:05,10)', exact=True).fill('3:05,10')
    klik(a, 'Zapisz wynik', d)
    expect(r.locator('[data-dystans="1000 m"]')).to_contain_text('3:05,10')
    r.locator('[data-dystans="10 km"] > summary').click()
    foto(a, 'rekordy')

def telefon(a):
    ekran(a, 'Plan i wykonanie')
    b = rozwin(a, 'Miesiąc, sezon i zmiana wielu treningów').locator('[data-blok=okres]')
    expect(b.locator('[data-blok=siatka]')).to_be_visible()
    wybor(a, 'Okres kalendarza').select_option('sezon')
    expect(b.locator('.pas-blokow li').first).to_be_visible()
    expect(b.get_by_text('Ułóż sezon do startu')).to_have_count(0)
    foto(a, 'sezon-telefon')

bledy=[]
with Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--bez-plikow'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None)
            t=konto('Studio • trzy role',1280)
            dzis=date.fromisoformat(t.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
            PON=dzis-timedelta(days=dzis.weekday())
            dane()
            for krok in (siatka,sezon,zespol):
                krok(t)
                print('  '+krok.__name__, flush=True)
            a=konto('Zawodnik 02',360)
            for krok in (analityka,telefon):
                krok(a)
                print('  '+krok.__name__, flush=True)
            tydzien_i_bloki(t)
            przeglad_bez_zgody(t)
            print('  przeglad_bez_zgody', flush=True)
            assert not bledy,bledy
            print('OK · kalendarz z przenoszeniem, sezon, zespół, trendy i rekordy')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
