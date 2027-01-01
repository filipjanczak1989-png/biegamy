"""Wszystkie ekrany Bety na telefonie, w prawdziwym Chromium. Każda rola w nowej organizacji, każdy przycisk, a potem każdy przycisk
na otwartym ekranie. Żaden ekran nie może mówić o danych testowych, pokazać śladu błędu ani przewijać się w bok.
Dane syntetyczne, katalog tymczasowy. Żądanie poza adres lokalny kończy próbę błędem."""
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
    p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: d.get_by_role('button').last.click())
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

def przyciski(p):
    lista = p.evaluate("() => [...document.querySelectorAll('main button')].filter(e => e.getClientRects().length && !e.disabled).map(e => e.textContent.trim())")
    return [n for n in dict.fromkeys(lista) if not POMIN.search(n) and n not in OSOBNE and not re.fullmatch(r'\d+ ?•?', n)]

def klik(p, nazwa):
    trafiony = p.evaluate("""n => {
        const b = [...document.querySelectorAll('main button')].find(e => e.textContent.trim() === n && e.getClientRects().length && !e.disabled)
        b?.click()
        return !!b
    }""", nazwa)
    if trafiony:
        spokoj(p)
    return trafiony

def odpowiedz(kod):
    return lambda r: r.fulfill(status=kod, content_type='application/json', body='{}') if kod else r.abort()

def obejrzyj(p, gdzie):
    global ekrany
    ekrany += 1
    if ekrany % 20 == 1:print('Przegląd',ekrany,gdzie,flush=True)
    tekst = p.locator('body').inner_text()
    for w in tekst.splitlines():
        if LABORATORIUM.search(w) and not GLOS.search(w) and w.strip().casefold() not in OZNACZENIA:
            wady.append((gdzie, w.strip()[:200]))
    if NIEZALEZNE:
        opisy = p.evaluate("() => [...document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')].filter(e => e.getClientRects().length).flatMap(e => ['aria-label','title','alt','placeholder'].map(a => e.getAttribute(a)).filter(Boolean))")
        for w in [*tekst.splitlines(), *opisy]:
            if WIESLAW.search(w):
                wady.append((gdzie, 'pomocnik: ' + w.strip()[:200]))
    if not p.evaluate('document.documentElement.scrollWidth <= innerWidth'):
        wady.append((gdzie, 'przewijanie w bok'))

ekrany, ile, awaria = 0, 0, False
with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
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
            zarzadca('nowa', 'las', {'typ': 'nadaj', 'konto': 'demo', 'rola': 'administrator', 'klucz': 'adm'})
            zarzadca('nowa', 'las', {'typ': 'polacz', 'zawodnik': 'b2', 'trener': 'solo', 'klucz': 'para'})
            zarzadca('druga', 'gorka', {'typ': 'polacz', 'zawodnik': 'b2', 'trener': 'druga', 'klucz': 'para'})
            # Studio z jednym terminem i wejściami, zawodnik z trenerem, planem, celem i profilem.
            jutro = (datetime.now(ZoneInfo('Europe/Warsaw')).date() + timedelta(days=1)).isoformat()
            wl, zaw = sesja('nowa', 'las', 'wlasciciel'), sesja('b2', 'las', 'zawodnik')
            wzor = wyslij('noweZajecia', {'nazwa': 'Joga', 'godzina': '17:00', 'limit': 4, 'miejsce': 'a'}, wl)['zajecia']
            wyslij('cyklGrafiku', {'wzor': wzor, 'od': jutro, 'tygodnie': 2, 'wyjatki': []}, wl)
            wyslij('przyznajWejscia', {'klient': 'b2', 'ile': 4, 'wejscia': 0}, wl)
            wyslij('rezerwuj', {'zajecia': wzor + '-' + jutro, 'klient': 'b2'}, wl)
            wyslij('genesis', {'typ': 'udziel', 'odbiorca': 'solo', 'zakresy': ['plan', 'treningi', 'tetno', 'odczucia', 'zywienie', 'wizyty'], 'klucz': 'u'}, zaw)
            wyslij('zlecBieg', {'cel': 'b2', 'data': jutro, 'typ': 'Spokojny bieg', 'metry': 8000, 'id': None, 'wersja': 0}, sesja('solo', 'las', 'trener'))
            wyslij('heritage', {'typ': 'profil', 'nazwa': 'Biegacz', 'widok': 'publiczny', 'klucz': 'p'}, zaw)
            # Kto patrzy i czego na jego pierwszym ekranie nie może zabraknąć albo nie może być.
            role = [('nowa', 'las', 'wlasciciel', ['Dodaj zajęcia'], []), ('demo', 'las', 'administrator', ['Zarządzanie stanowiskami'], []), ('demo', 'las', 'pracownik', ['Grafik zajęć'], []),
                    ('solo', 'las', 'trener', ['Zawodnik 02'], ['Dziennik lokalny']), ('druga', 'gorka', 'trener', ['Nie ma aktywnych zgód'], []), ('operator', 'platforma', 'operator', ['Studio Las', 'Klub Rzeka'], []),
                    ('f1', 'rzeka', 'klub', ['Nie ma jeszcze wydarzeń.'], []),
                    ('b2', 'gorka', 'zawodnik', ['Daj dostęp trenerowi', 'Trener widzi tylko to, na co pozwolisz.'], ['Przywróć dostęp']),
                    ('f1', 'las', 'zawodnik', ['Zegarek połączysz w Moim koncie'], ['dostęp trenerowi']),
                    ('b2', 'las', 'zawodnik', ['Cofnij dostęp trenerowi', 'Wiadomości'], ['Trener widzi tylko'])]
            for kto, org, rola, musi, nie_moze in role:
                gdzie = org + '/' + rola + '/' + kto
                if bez in gdzie if bez else tylko not in gdzie:
                    continue
                ile += 1
                p = karta(b)
                p.goto(url + '/odbior')
                id = sesja(kto, org, rola)
                wejdz(p, id)
                obejrzyj(p, gdzie)
                tekst = p.locator('main').inner_text()
                for t in musi:
                    assert t in tekst, (gdzie, 'brakuje', t)
                for t in nie_moze:
                    assert t not in tekst, (gdzie, 'nie powinno być', t)
                pierwsze, rozwiniete = przyciski(p), set()
                for i,n in enumerate(pierwsze):
                    if i:wejdz(p, id)
                    if not klik(p, n):
                        continue
                    obejrzyj(p, gdzie + ' · ' + n)
                    # Skrót i pozycja menu prowadzą do tego samego ekranu. Oba są kliknięte, a w głąb wchodzimy raz na ekran.
                    dalej = [m for m in przyciski(p) if m not in pierwsze]
                    slad = (*p.locator('main :is(h1, h2)').all_inner_texts(), *dalej)
                    if slad in rozwiniete:
                        continue
                    rozwiniete.add(slad)
                    # Pierwszy przycisk badamy na właśnie otwartym ekranie.
                    # Po każdej zmianie wracamy przez pulpit, bez kopii stanu.
                    for j,m in enumerate(dalej[:12]):
                        if j:
                            wejdz(p, id)
                            if not klik(p, n):
                                continue
                        if klik(p, m):
                            obejrzyj(p, gdzie + ' · ' + n + ' · ' + m)
                p.context.close()
            # Komunikat o błędzie widać dopiero przy awarii, więc awarię podstawiamy: każdy kod serwera i brak sieci.
            p, awaria, komunikaty = karta(b), True, set()
            p.goto(url + '/odbior')
            id = sesja('b2', 'las', 'zawodnik')
            for kod in (400, 401, 403, 404, 409, 429, 500, 503, None):
                wejdz(p, id)
                p.route(url + '/v1', odpowiedz(kod))
                klik(p, 'Historia')
                obejrzyj(p, 'awaria ' + str(kod))
                komunikaty.add(p.locator('aside').inner_text().strip())
                p.unroute(url + '/v1')
            assert len(komunikaty) == 9 and all(komunikaty), komunikaty
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not wady, 'wady ekranów: ' + json.dumps(wady[:40], ensure_ascii=False, indent=1)
        assert not bledy, 'błędy strony: ' + ' | '.join(dict.fromkeys(bledy))
        # Przegląd, który nic nie otworzył, też byłby zielony.
        assert ile and ekrany > (60 if tylko else 120), 'za mało ekranów: ' + str(ekrany)
        print('OK: ekranów', ekrany, '· ról', ile, '· bez słów o danych testowych, śladów błędów i przewijania w bok')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
