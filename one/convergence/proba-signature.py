"""Signature na pięciu szerokościach: 360, 390, 768, 1080 i 1920 px, w prawdziwym Chromium, na ekranach takich jak w Becie.
Zawodnik z dwoma miesiącami dziennika, planem, startem i posiłkami, trener ze zgodą, właściciel studia i osoba bez żadnych danych.
Dane syntetyczne, katalog tymczasowy. Żądanie poza lokalny serwer, błąd skryptu i przewijanie w bok kończą próbę błędem."""
import os, sys
from datetime import date, datetime, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect

SZEROKOSCI = {360: 780, 390: 844, 768: 1024, 1080: 900, 1920: 1080}
bledy = []

def gotowe(p):
    expect(p.locator('[inert]')).to_have_count(0)
    p.wait_for_function("() => document.querySelector('main')?.getAttribute('aria-busy') !== 'true'")

def klik(p, nazwa):
    p.locator('main').get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def polecenie(p, typ, q):
    return p.evaluate("""async([dane,typ,q])=>{const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...dane,typ,q})});return {s:r.status,j:await r.json().catch(()=>null)}}""",
        [{k: v for k, v in p.ostatnie.items() if k not in ('typ', 'q')}, typ, q])

def zrob(p, typ, q):
    w = polecenie(p, typ, q)
    assert w['s'] == 200, (typ, q, w)
    return w['j']

def konto(nazwa, szer=390, rola=None):
    p = browser.new_context(viewport={'width': szer, 'height': SZEROKOSCI[szer]}).new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url + ' ' + str(r.request.post_data)[:200]) if r.status >= 400 else None)
    def trasa(r):
        if r.request.url.startswith(url + '/'):
            return r.continue_()
        bledy.append(r.request.url)
        r.abort()
    p.route('**/*', trasa)
    def zapamietaj(r):
        if r.url.endswith('/v1') and r.method == 'POST' and (r.post_data_json or {}).get('sesja'):
            p.ostatnie = r.post_data_json
    p.on('request', zapamietaj)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    gotowe(p)
    if rola:
        p.get_by_label('Kontekst').select_option(label=rola)
        gotowe(p)
    return p

# Dwa miesiące zwykłego biegacza: cztery biegi w tygodniu, siła, własny plan z wykonaniem, rekordy, dwa minione starty i jeden przed nim.
def zasiej(a, dzis):
    d = lambda n: (dzis + timedelta(days=n)).isoformat()
    rodzaje = {1: ('Interwały', 9000, 50), 3: ('Spokojny', 8000, 48), 5: ('Długi', 16000, 98), 6: ('Spokojny', 6000, 37)}
    for n in range(-62, 0):
        dzien = dzis + timedelta(days=n)
        if dzien.weekday() == 0:
            zrob(a, 'zapiszAktywnosc', {'id': str(n + 100).zfill(32), 'wersja': 0, 'rodzaj': 'Trening siłowy', 'dzien': dzien.isoformat(), 'minuty': 40, 'metry': None})
        if dzien.weekday() not in rodzaje or n == -9:
            continue
        rodzaj, metry, minuty = rodzaje[dzien.weekday()]
        fala = (n + 62) // 7
        metry += fala * 250 - (3000 if fala % 4 == 3 else 0)
        utc = int(datetime(dzien.year, dzien.month, dzien.day, 7, 15, tzinfo=ZoneInfo('Europe/Warsaw')).timestamp() * 1000)
        zrob(a, 'zapiszReczny', {'utc': utc, 'metry': metry, 'czas': round(minuty * 60 * metry / rodzaje[dzien.weekday()][1]) - fala * 20, 'wersja': zrob(a, 'porownaj', {})['wersja'], 'potwierdzam': True})
    od = 0
    while od is not None:
        t = zrob(a, 'treningi', {'od': od} if od else {})
        for w in t['wpisy']:
            if w['grupa'] == 'bieg' and not w['rodzaj']:
                zrob(a, 'rodzajBiegu', {'dostawca': w['dostawca'], 'id': w['id'], 'rodzaj': rodzaje[date.fromisoformat(w['dzien']).weekday()][0], 'wersja': w['rewizja']})
        od = t.get('dalej') or None
    plan = {1: 'Interwały', 3: 'Spokojny bieg', 5: 'Długi bieg', 6: 'Spokojny bieg'}
    for n in range(-dzis.weekday() - 14, 14):
        dzien = dzis + timedelta(days=n)
        typ = plan.get(dzien.weekday()) or ('Spokojny bieg' if n == 0 else None)
        if typ:
            t = zrob(a, 'tydzienPlanu', {'od': (dzien - timedelta(days=dzien.weekday())).isoformat()})
            zrob(a, 'wlasnyTrening', {'id': None, 'wersja': t['wersje']['wlasny'], 'data': dzien.isoformat(), 'typ': typ, 'metry': {1: 9000, 5: 18000}.get(dzien.weekday(), 8000), 'opis': 'Równo i z zapasem'})
    # Jeden trening z planu zawodnik opuścił i sam to zaznaczył. Bez tego forma czekałaby na rozliczenie planu.
    for tyg in (-14, -7, 0):
        for j in zrob(a, 'tydzienPlanu', {'od': (dzis + timedelta(days=tyg - dzis.weekday())).isoformat()})['jednostki']:
            if j['stan'] == 'brak danych' and j['data'] < dzis.isoformat():
                zrob(a, 'wykonanieTreningu', {'id': j['id'], 'wersja': j['wersja'], 'nr': j['decyzja'], 'stan': 'niewykonany', 'dostawca': None, 'wpis': None})
    for i, (n, nazwa, wynik) in enumerate(((-250, 'Bieg wiosenny', 2925), (-130, 'Bieg letni', 2818), (-41, 'Bieg jesienny', 2730), (45, 'Bieg zimowy', None))):
        nr = str(i) * 32
        w = zrob(a, 'zapiszStart', {'id': nr, 'wersja': 0, 'nazwa': nazwa, 'dzien': d(n), 'metry': 10000, 'cel': None})['wersja']
        if wynik:
            zrob(a, 'zapiszWynik', {'id': nr, 'wersja': w, 'stan': 'ukończony', 'wynik': wynik})
    zrob(a, 'zapiszRekord', {'dystans': '10 km', 'wersja': 0, 'czas': 2730, 'dzien': d(-40)})
    zrob(a, 'celTygodnia', {'metry': 40000, 'wersja': zrob(a, 'wlasne', {'tydzien': True})['wersjaCelu']})
    for i, (nazwa, kcal) in enumerate((('Owsianka z bananem', 480), ('Makaron z kurczakiem', 720))):
        zrob(a, 'wpisPosilku', {'data': d(0), 'klucz': str(i) * 32, 'wersja': None, 'pora': i, 'nazwa': nazwa, 'kcal': kcal, 'etykieta': None, 'mikro': None})

def foto(p, nazwa):
    for szer, wys in SZEROKOSCI.items():
        p.set_viewport_size({'width': szer, 'height': wys})
        p.wait_for_timeout(120)
        if os.getenv('BM_ZRZUTY'):
            p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '-' + str(szer) + '.png')), full_page=True, animations='disabled')
        poza = p.evaluate("""() => document.documentElement.scrollWidth <= innerWidth ? [] :
            [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map(e => e.tagName + '.' + (e.getAttribute('class') || '') + ' ' + e.textContent.slice(0, 40))""")
        assert not poza, ('przewijanie w bok', nazwa, szer, poza)
    p.set_viewport_size({'width': 390, 'height': 844})

def profil(p, nazwa, widok):
    klik(p, 'Profil')
    p.get_by_label('Moja nazwa').fill(nazwa)
    p.get_by_label('Widoczność').select_option(widok)
    if widok == 'publiczny':
        p.get_by_label('Pokazuj w organizacji').check()
    klik(p, 'Zapisz profil')
    expect(p.locator('[data-wizytowka] h2')).to_have_text(nazwa)

# Wizytówka obiecuje, kto co widzi. Druga osoba z organizacji sprawdza, czy to prawda.
def osoby(a):
    profil(a, 'Ola Próbna', 'publiczny')
    a.get_by_text('Tak widzą Cię inni').click()
    kartka = a.locator('.sig-podglad')
    expect(kartka).to_contain_text('Ola Próbna')
    expect(kartka).to_contain_text('Widzi to cała organizacja.')
    foto(a, 'zawodnik-profil-pelny')
    b = konto('Studio • trzy role', rola='BiegaMy Studio / Zawodnik')
    profil(b, 'Druga Osoba', 'publiczny')
    ola = b.locator('.sig-osoby article').filter(has_text='Ola Próbna')
    expect(ola).to_have_count(1)
    for tajne in ('45:30', '40 km', 'rekord'):
        expect(ola).not_to_contain_text(tajne)
    ola.get_by_role('button', name='Zaproś', exact=True).click()
    gotowe(b)
    foto(b, 'zawodnik-osoby')
    klik(a, 'Odśwież widok')
    a.locator('.sig-osoby article').filter(has_text='Druga Osoba').get_by_role('button', name='Przyjmij', exact=True).click()
    gotowe(a)
    expect(a.locator('.sig-relacje')).to_contain_text('Znajomi · 1')
    a.get_by_label('Widoczność').select_option('prywatny')
    klik(a, 'Zapisz profil')
    expect(a.locator('[data-widocznosc]')).to_contain_text('Nikt w organizacji nie widzi Twojego profilu.')
    klik(b, 'Odśwież widok')
    expect(b.locator('.sig-osoby article').filter(has_text='Ola Próbna')).to_have_count(0)
    b.locator('.sig-przejscia').get_by_text('Odznaki').click()
    gotowe(b)
    expect(b.locator('main h1')).to_have_text('Odznaki')
    klik(a, 'Wróć do tygodnia')

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta', '--bez-plikow'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            try:
                a = konto('Zawodnik 02')
                dzis = date.fromisoformat(a.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
                zasiej(a, dzis)
                a.reload()
                a.locator('.konta button').filter(has_text='Zawodnik 02').click()
                gotowe(a)
                foto(a, 'zawodnik-start')
                tylko = os.getenv('BM_EKRANY', '').split(',') if os.getenv('BM_EKRANY') else None
                for ekran in ('Mój dzień', 'Plan i wykonanie', 'Dziennik treningów', 'Forma i analiza', 'Dziennik żywieniowy', 'Starty', 'Odznaki', 'Profil', 'Społeczność', 'Cele', 'Wyzwania'):
                    if tylko and ekran not in tylko:
                        continue
                    klik(a, ekran)
                    foto(a, 'zawodnik-' + ekran.replace(' ', '-').lower())
                    klik(a, 'Wróć do tygodnia')
                if not tylko or 'Profil' in tylko:
                    osoby(a)
                t = konto('Studio • trzy role')
                foto(t, 'trener-start')
                klik(t, 'Zawodnik 02')
                foto(t, 'trener-zawodnik')
                for ekran in ('Poranny przegląd', 'Zespół', 'Kalendarz treningowy'):
                    if tylko and ekran not in tylko:
                        continue
                    klik(t, ekran)
                    foto(t, 'trener-' + ekran.replace(' ', '-').lower())
                    klik(t, 'Wróć do planowania')
                w = konto('Studio • trzy role', rola='BiegaMy Studio / Właściciel')
                foto(w, 'wlasciciel-start')
                assert not bledy, bledy
                print('OK · Signature na', ', '.join(map(str, SZEROKOSCI)), 'px')
            except BaseException:
                for p in [p for c in browser.contexts for p in c.pages]:
                    print('-----', p.locator('body').inner_text()[:900])
                print(bledy)
                raise
            finally:
                browser.close()
    finally:
        server.stdin.close()
        server.wait(timeout=20)
