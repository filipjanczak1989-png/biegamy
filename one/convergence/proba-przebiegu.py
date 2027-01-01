"""Analiza treningu z pliku w przeglądarce: mapa, wykresy, fragmenty, interwały, multisport, komentarz i brak wysyłki. Tylko lokalny serwer i zmyślone pliki."""
import os
import re
import subprocess
import tempfile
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

PLIKI="""
import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,interwaly,doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'
const [katalog,dzien]=process.argv.slice(-2),utc=Date.parse(dzien+'T09:00:00Z'),z=(n,b)=>writeFileSync(katalog+'/'+n,b)
z('teraz.fit',doFit(swiatPrzebiegu(interwaly({ile:6,s:222,v:4.5}),{utc,moc:true,temperatura:true}),{kroki:true}))
z('dawniej.gpx',doGpx(swiatPrzebiegu(interwaly({ile:6,s:232,v:4.3,zmiana:-.01}),{utc:utc-28*864e5,ziarno:5})))
const r=swiatPrzebiegu([{s:1800,v:8}],{utc:utc-864e5,kadencja:false}),b=swiatPrzebiegu([{s:900,v:3.5}],{utc:utc-864e5+19e5,ziarno:3})
z('rower-bieg.fit',doFit([{...r,sport:2},{...b,sport:1}]))
z('bieznia.tcx',doTcx(swiatPrzebiegu([{s:1500,v:3}],{utc:utc-2*864e5,gps:false,tetno:false,wysokosc:false})))
z('zepsuty.fit',new Uint8Array(500))
"""

def pliki(p, *nazwy):
    if p.locator('.jr').count():
        if p.locator('[data-blok=przebieg-pliku]').count():
            przycisk='Dodaj źródło do porównania'
        else:
            d=p.locator('.jr-alt')
            if not d.evaluate('e=>e.open'): d.locator('summary').click()
            przycisk='Plik prywatny Native Run lub kilka źródeł'
        with p.expect_file_chooser() as browser:
            klik(p,przycisk)
        browser.value.set_files([str(Path(katalog)/n) for n in nazwy])
    else:
        p.get_by_label('Plik z treningiem', exact=True).set_input_files([str(Path(katalog)/n) for n in nazwy])

def otworz(p):
    ekran(p, 'Dziennik treningów')
    if not p.locator('.jr').count(): rozwin(p, 'Analiza treningu z pliku')

def analiza(a):
    otworz(a)
    b = a.locator('[data-blok=przebieg-pliku]')
    wyslane = []
    a.on('request', lambda r: wyslane.append((r.url, r.post_data or '')) if r.method == 'POST' else None)
    pliki(a, 'teraz.fit')
    expect(b.locator('[data-blok=mapa] svg')).to_be_visible()
    expect(b.locator('figure[data-wykres]')).to_have_count(3)
    expect(b.locator('.sig-kafel').first).to_contain_text('Czas ruchu')
    i = b.locator('[data-blok=interwaly]')
    expect(i.locator('table').first.locator('tbody tr')).to_have_count(6)
    expect(i).to_contain_text('Podział z kroków treningu')
    # Wskazanie punktu działa na wszystkich wykresach i na trasie naraz.
    b.locator('figure[data-wykres="Tempo"] svg').focus()
    for _ in range(40):
        a.keyboard.press('ArrowRight')
    expect(b.locator('.sig-dymek:not([hidden])')).to_have_count(3)
    expect(b.locator('[data-blok=mapa] circle').nth(1)).to_have_attribute('visibility', 'visible')
    foto(a, 'przebieg-telefon')
    # Zaznaczenie przeciągnięciem i to samo suwakiem z klawiatury.
    w = b.locator('figure[data-wykres="Tętno"] svg')
    w.scroll_into_view_if_needed()
    o = w.bounding_box()
    a.mouse.move(o['x']+o['width']*.3, o['y']+60)
    a.mouse.down()
    a.mouse.move(o['x']+o['width']*.6, o['y']+60, steps=6)
    a.mouse.up()
    f = b.locator('[data-blok=fragment]')
    expect(f.locator('h4')).not_to_contain_text('Fragment 0:00')
    przed = f.locator('h4').inner_text()
    klik(a, 'Porównaj z następnym fragmentem', b)
    s = b.get_by_label('Początek fragmentu', exact=True)
    s.focus()
    for _ in range(30):
        a.keyboard.press('ArrowRight')
    assert f.locator('h4').inner_text() != przed
    expect(f.locator('[data-roznica]')).to_contain_text('tętno')
    klik(a, 'Powiększ fragment', b)
    stan(a, 'Wykresy pokazują')
    b.get_by_label('Moc', exact=True).check()
    b.get_by_label('Wysokość', exact=True).uncheck()
    expect(b.locator('figure[data-wykres="Moc"]')).to_be_visible()
    expect(b.locator('figure[data-wykres="Wysokość"]')).to_have_count(0)
    klik(a, 'Pokaż cały trening', b)
    # Założenie, zły zapis tempa i odpowiedzi.
    i.get_by_label('Założone tempo od (min:s)', exact=True).fill('3:35')
    i.get_by_label('do', exact=True).fill('3:40')
    klik(a, 'Porównaj z założeniem', i)
    expect(i.locator('[data-pytanie="Czy tempo zgadzało się z założeniem?"]')).to_contain_text('z 6')
    for t in ('kontuzj', 'przetrenow'):
        assert t not in i.inner_text().lower()
    # TRIMP liczy się tylko w karcie.
    t = rozwin(a, 'Obciążenie z tętna (TRIMP)', b)
    t.get_by_label('Tętno maksymalne', exact=True).fill('225')
    t.get_by_label('Tętno spoczynkowe', exact=True).fill('50')
    klik(a, 'Policz TRIMP', t)
    expect(t).to_contain_text('inna skala niż punkty BiegaMy')
    wybor(b, 'Podziel co').select_option('500')
    expect(b.locator('[data-blok=odcinki] table').first.locator('tbody tr').first).to_contain_text('0,5 km')
    foto(a, 'przebieg-interwaly')
    # Porównanie z wcześniejszym treningiem, ten sam plik drugi raz i zepsuty plik.
    pliki(a, 'dawniej.gpx', 'teraz.fit', 'zepsuty.fit')
    expect(b.locator('p[role=status]').first).to_contain_text('drugi raz')
    expect(b.locator('p[role=status]').first).to_contain_text('zepsuty.fit')
    expect(wybor(b, 'Otwarty trening').locator('option')).to_have_count(2)
    wybor(b, 'Otwarty trening').select_option('0')
    i = b.locator('[data-blok=interwaly]')
    wybor(i, 'Porównaj z treningiem').select_option('1')
    expect(i.locator('[data-pytanie^="Czy jest lepiej"]')).to_contain_text('szybsze')
    # Multisport i bieżnia bez GPS i tętna.
    pliki(a, 'rower-bieg.fit')
    expect(b.locator('h3').first).to_contain_text('bieg')
    wybor(b, 'Otwarty trening').select_option('2')
    expect(b.locator('figure[data-wykres="Prędkość"]')).to_be_visible()
    foto(a, 'przebieg-rower')
    pliki(a, 'bieznia.tcx')
    expect(b).to_contain_text('nie ma śladu GPS')
    expect(b.locator('[data-blok=mapa]')).to_have_count(0)
    expect(b.locator('.sig-kafel').filter(has_text='Tętno')).to_have_count(0)
    # Pytania do serwera pobierają plan. Żaden pomiar nie wychodzi z przeglądarki.
    for url_, tresc in wyslane:
        assert not re.search(r'lat|lon|tetno|trkpt|zapisz', tresc), tresc
    return b

def odcinek(a):
    b = a.locator('[data-blok=przebieg-pliku]')
    pliki(a, 'teraz.fit')
    d = rozwin(a, 'Najszybsze odcinki tego treningu', b)
    wybor(d, 'Odcinek do rekordów').select_option('1000')
    klik(a, 'Zapisz odcinek w rekordach treningowych', d)
    stan(a, 'Zapisano wynik na 1 km w rekordach treningowych.')
    ekran(a, 'Forma i analiza')
    r = rozwin(a, 'Rekordy na wszystkich dystansach')
    expect(r).to_contain_text('1000 m')
    foto(a, 'rekord-z-pliku')

def komentarz(a):
    f = rozwin(a, 'Dodaj trening inny niż bieg')
    f.get_by_label('Dzień', exact=True).fill(str(dzis))
    f.get_by_label('Czas trwania (minuty)', exact=True).fill('45')
    klik(a, 'Zapisz trening', f)
    b = a.locator('[data-blok=przebieg-pliku]')
    pliki(a, 'teraz.fit')
    # Widok rysuje się od nowa po odczytaniu pliku. Formularz otwarty chwilę wcześniej należał jeszcze do poprzedniego.
    expect(b.locator('p[role=status]').first).to_contain_text('drugi raz')
    # Zgubiona odpowiedź przy otwieraniu zamyka formularz, a drugie otwarcie działa. Wcześniej na stałe zostawało „Szukam tego treningu…”.
    a.route('**/v1', lambda r: r.abort() if '"treningi"' in (r.request.post_data or '') else r.continue_())
    rozwin(a, 'Napisz komentarz do zaznaczonego', b)
    # To był sam odczyt, więc od 1.3.6 ekran nie pyta, czy coś się zapisało. Zostaje na miejscu i mówi, że widać ostatni odczyt.
    stan(a, 'Brak połączenia. Widzisz ostatni odczyt.')
    a.unroute('**/v1')
    d = rozwin(a, 'Napisz komentarz do zaznaczonego', b)
    expect(d.get_by_label('Komentarz', exact=True)).to_be_visible()
    d.get_by_label('Komentarz', exact=True).fill('Tu wiał wiatr <b>w twarz</b>')
    klik(a, 'Zapisz komentarz', d)
    stan(a, 'Komentarz jest przy treningu')
    otworz(a)
    k = a.locator('[data-fragment]')
    expect(k).to_have_count(1)
    expect(k).to_contain_text('<b>w twarz</b>')
    foto(a, 'przebieg-komentarz')
    klik(a, 'Usuń komentarz', k)
    expect(a.locator('[data-fragment]')).to_have_count(0)

def szeroko(p):
    otworz(p)
    pliki(p, 'teraz.fit')
    expect(p.locator('[data-blok=interwaly] table').first).to_be_visible()
    foto(p, 'przebieg-komputer')

bledy=[]
with tempfile.TemporaryDirectory() as katalog, Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--bez-plikow'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None)
            a=konto('Zawodnik 02',360)
            dzis=date.fromisoformat(a.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
            subprocess.run(['node','--no-warnings','--input-type=module','-e',PLIKI,'--',katalog,str(dzis)],cwd=Path(__file__).parent,check=True)
            for krok in (analiza,komentarz,odcinek):
                krok(a)
                print('  '+krok.__name__, flush=True)
            szeroko(konto('Zawodnik 02',1280))
            assert not bledy,bledy
            print('OK · analiza treningu z pliku: trasa, wykresy, fragmenty, interwały, multisport, bieżnia i komentarz')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
