"""Pierwszy start na koncie bez treningów. Ustaw PYTHONPATH na one/convergence."""
from datetime import datetime, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect
import json, os, re, sys

LABORATORIUM = re.compile(r'\btestow|\bpróbn|próby\b|syntetyczn|fikcyj|symulac|demonstrac|laborator|na tym komputerze|\blokaln|uruchom serwer|1 stycznia 2026|undefined|\bnull\b|\bNaN\b|\[object', re.I)
# Głos z tego urządzenia naprawdę jest lokalny.
GLOS = re.compile(r'Automatyczny · lokalny|Brak lokalnego głosu')
# Pokazy bez integracji z treningami mają być podpisane. Dozwolone są dokładnie te dwa napisy, całą linią.
# Nagłówki mają w nowym wyglądzie wielkie litery, więc porównanie ich nie rozróżnia.
OZNACZENIA = {'laboratorium', 'laboratorium · gra', 'pokaz · dane przykładowe', 'world · wynik wirtualny'}
# Dwa moduły One same mówią na wstępie, że pokazują wymyślone postacie albo osobne dane. Do nich nie zaglądamy.
OSOBNE = {'Podcast Studio', 'Wiesław Next'}
POMIN = re.compile(r'^(Zmień konto|Odśwież|Wróć|Pobierz|Wyloguj|Usuń konto)')
obce, bledy, wady = [], [], []
# Część przeglądu, np. las/zawodnik/b2. Z „bez:” na początku wszystko poza nią. Bez argumentu cały przegląd.
tylko = sys.argv[1] if len(sys.argv) > 1 else ''
# INDEPENDENT ONE: ten sam przegląd bez Wiesława. Wtedy jego imienia nie może być nigdzie: ani w tekście, ani w opisach dla czytnika.
NIEZALEZNE = os.environ.get('BM_BEZ_WIESLAWA') == '1'
WIESLAW = re.compile(r'Wies.aw|Czes.aw', re.I)
bez = tylko.removeprefix('bez:') if tylko.startswith('bez:') else None

def wyslij(typ, q, sesja=None):
    r = serwis.evaluate("""async ([typ, q, sesja]) => {
        const post = async tresc => fetch('/v1', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(tresc)})
        const rewizja = sesja ? (await (await post({typ: 'kontekst', q: {}, sesja})).json()).rewizja : undefined
        const r = await post({typ, q, sesja, rewizja})
        return [r.status, await r.json().catch(() => null)]
    }""", [typ, q, sesja])
    assert r[0] == 200, (typ, q, r)
    return r[1]

def tozsamosc(kto, q):
    return wyslij('wejscie', {**q, 'zeton': zetony[kto]})

def zarzadca(kto, org, q):
    return tozsamosc(kto, {'typ': 'polecenie', 'org': org, 'rola': 'wlasciciel', 'q': q})

def dolacz(org, kto, konto, rola):
    zarzadca(kto, org, {'typ': 'zapros', 'konto': konto, 'rola': rola, 'klucz': org + konto + rola})
    tozsamosc(konto, {'typ': 'odpowiedz', 'org': org, 'rola': rola, 'tak': True, 'klucz': org + konto + rola})

def sesja(kto, org, rola):
    return tozsamosc(kto, {'typ': 'wejdz', 'org': org, 'rola': rola})['sesja']

def zablokowane(m):
    # Kalendarz pochodzi z BiegaMy.run i jest tylko do czytania: jego wbudowane przyciski i style mają zostać zablokowane.
    return m.location.get('url', '').endswith('/tydzien.js') and ('inline event handler' in m.text or 'inline style' in m.text)

def karta(b):
    k = b.new_context(viewport={'width': 390, 'height': 844})
    def trasa(route):
        if route.request.url.startswith(url + '/'):
            return route.continue_()
        obce.append(route.request.url)
        route.abort()
    # Nie transportuj każdego lokalnego pliku i odczytu do Pythona.
    k.route(re.compile('^(?!' + re.escape(url + '/') + ')'), trasa)
    p = k.new_page()
    p.on('dialog', lambda d: d.dismiss())
    p.on('console', lambda m: bledy.append(m.location.get('url', '')[len(url):] + ' ' + m.text[:220]) if m.type == 'error' and 'status of 4' not in m.text and not awaria and not zablokowane(m) else None)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

def spokoj(p):
    p.wait_for_function("() => document.querySelector('main')?.getAttribute('aria-busy') !== 'true'", timeout=15000)
    p.evaluate("() => document.querySelectorAll('main details:not([open])').forEach(d => d.open = true)")

from pulpit import do_pulpitu

def wejdz(p, id):
    if getattr(p, 'ostatnia_sesja', None) != id or not do_pulpitu(p):
        p.evaluate("s => sessionStorage.setItem('one-wejscie', s)", id)
        p.goto(url)
        p.ostatnia_sesja = id
    expect(p.locator('main h1')).to_be_visible(timeout=15000)
    spokoj(p)

ekrany, ile, awaria = 0, 0, False
with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta'], cwd=Path('one/convergence'), stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        dowody = json.loads(serwer.stdout.readline())
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            serwis = karta(b)
            serwis.goto(url + '/odbior')
            zetony = {k: wyslij('wejscie', {'typ': 'zarejestruj', 'dostawca': 'test', 'dowod': dowody[k].pop(), 'id': k, 'nazwa': n})['zeton']
                      for k, n in [('nowa', 'Nowa Właścicielka'), ('druga', 'Druga Trenerka')]}
            zetony |= {k: wyslij('wejscie', {'typ': 'zaloguj', 'dostawca': 'test', 'dowod': dowody[k].pop()})['zeton'] for k in ['demo', 'b2', 'solo', 'f1', 'operator']}
            for kto, org, nazwa, rodzaj in [('nowa', 'las', 'Studio Las', 'studio'), ('nowa', 'rzeka', 'Klub Rzeka', 'klub'), ('druga', 'gorka', 'Biegi z Drugą', 'trener')]:
                tozsamosc(kto, {'typ': 'zaloz', 'id': org, 'nazwa': nazwa, 'rodzaj': rodzaj, 'klucz': org})
            for org, kto, konto, rola in [('las', 'nowa', 'b2', 'zawodnik'), ('las', 'nowa', 'f1', 'zawodnik'), ('las', 'nowa', 'solo', 'trener'), ('las', 'nowa', 'demo', 'pracownik'),
                                          ('rzeka', 'nowa', 'f1', 'klub'), ('gorka', 'druga', 'b2', 'zawodnik')]:
                dolacz(org, kto, konto, rola)
            p=karta(b)
            p.goto(url+'/odbior')
            id=sesja('b2','gorka','zawodnik')
            print('empty',len(wyslij('treningi',{},id)['wpisy']))
            wejdz(p,id)
            print(p.locator('main').inner_text()[:460])
            for w,h in [(360,800),(1366,584),(320,568)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_timeout(600)
                p.screenshot(path=os.environ['BM_ZRZUTY']+'/empty-'+str(w)+'.png')
                print(w,p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
