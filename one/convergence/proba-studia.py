"""Nowe studio od pierwszego dnia, w prawdziwym Chromium: pusty grafik, własne zajęcia i terminy, wejścia na karnet, wizyta
klientki na telefonie, jej cel tygodnia i plan, który zostaje po rozstaniu z trenerką. Dane syntetyczne, katalog tymczasowy.
Serwer działa jak w Becie, więc żaden odwiedzony ekran nie może mówić o próbach i danych testowych.
Każde żądanie poza adres lokalny jest blokowane i kończy próbę błędem."""
from datetime import datetime, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect
import json, os, re

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy, slowa = [], [], []
dzis = datetime.now(ZoneInfo('Europe/Warsaw')).date()

def karta(b, szer=1100, wys=900):
    k = b.new_context(viewport={'width': szer, 'height': wys})
    def trasa(route):
        if route.request.url.startswith(url):
            return route.continue_()
        obce.append(route.request.url)
        route.abort()
    k.route('**/*', trasa)
    p = k.new_page()
    # Odmowa zapisu (400, 409) jest w tej próbie celowa. Inny błąd strony kończy próbę.
    p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' and 'status of 40' not in m.text else None)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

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

def wejdz(b, kto, rola, szer=1100, wys=900):
    """Otwarta sesja trafia na stronę One tak samo jak z ekranu logowania."""
    sesja = tozsamosc(kto, {'typ': 'wejdz', 'org': 'las', 'rola': rola})['sesja']
    p = karta(b, szer, wys)
    p.goto(url + '/odbior')
    p.evaluate("s => sessionStorage.setItem('one-wejscie', s)", sesja)
    p.goto(url)
    expect(p.locator('main h1')).to_be_visible()
    gotowe(p)
    return p

def gotowe(p):
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

def klik(p, nazwa, gdzie=None):
    (gdzie or p.locator('main')).get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def stan(p, tekst):
    expect(p.locator('[role=status]').first).to_have_text(tekst)

def otworz(p, klasa):
    d = p.locator('details.' + klasa)
    if d.get_attribute('open') is None:
        d.locator('summary').first.click()
    return d

LABORATORIUM = re.compile(r'\btestow|\bpróbn|próby|syntetyczn|fikcyj|symulac|demonstrac|na tym komputerze|1 stycznia 2026', re.I)
def bez_prob(p, nazwa):
    tekst = p.locator('body').inner_text()
    znalezione = [w for w in tekst.splitlines() if LABORATORIUM.search(w)]
    if znalezione:
        slowa.append((nazwa, znalezione))

def foto(p, nazwa):
    bez_prob(p, nazwa)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)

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
                      for k, n in [('nowa', 'Nowa Właścicielka'), ('druga', 'Druga Klientka')]}
            tozsamosc('nowa', {'typ': 'zaloz', 'id': 'las', 'nazwa': 'Studio Las', 'rodzaj': 'studio', 'klucz': 'org'})
            # Pierwszy dzień: żadnych zajęć, maszyn ani wejść, których nikt nie dodał.
            w = wejdz(b, 'nowa', 'wlasciciel')
            expect(w.locator('main')).to_contain_text('Brak klientów w tej lokalizacji. Grafik możesz przygotować wcześniej.')
            expect(w.locator('main')).to_contain_text('Zacznij od dodania zajęć.')
            for obcy in ['Stabilizacja', 'Mobilność', 'Wolne maszyny', 'undefined', 'null']:
                expect(w.locator('main')).not_to_contain_text(obcy)
            assert w.locator('details.cykl-grafiku').count() == 0
            foto(w, 'studio-puste')
            def dodaj(nazwa, godzina='23:59', miejsc='2'):
                d = otworz(w, 'nowe-zajecia')
                d.get_by_label('Nazwa zajęć').fill(nazwa)
                d.get_by_label('Godzina').fill(godzina)
                d.get_by_label('Liczba miejsc').fill(miejsc)
                klik(w, 'Dodaj zajęcia', d)
            dodaj('<b>Joga</b>')
            stan(w, 'W nazwie użyj liter, cyfr, spacji i znaków . , ( ) + / -')
            dodaj('Joga poranna')
            stan(w, 'Dodano zajęcia. Teraz wybierz dni, w których się odbywają.')
            dodaj('Joga poranna')
            stan(w, 'Takie zajęcia o tej godzinie już są w grafiku.')
            expect(w.locator('.linia', has_text='Joga poranna')).to_contain_text('Wzór zajęć · miejsc 2')
            c = otworz(w, 'cykl-grafiku')
            c.get_by_label('Pierwszy termin').fill(dzis.isoformat())
            c.get_by_label('Liczba tygodni (1–12)').fill('2')
            klik(w, 'Pokaż terminy', c)
            klik(w, 'Zapisz wybrane terminy', c)
            stan(w, 'Dodano do grafiku · 2')
            expect(w.locator('.linia b', has_text='Joga poranna')).to_have_count(3)
            assert w.get_by_role('button', name='Zarezerwuj', exact=True).count() == 0, 'bez klientów nie ma komu rezerwować'
            foto(w, 'studio-grafik')
            # Klientka dołącza. Bez wejść na karnecie nie ma rezerwacji.
            tozsamosc('nowa', {'typ': 'polecenie', 'org': 'las', 'rola': 'wlasciciel', 'q': {'typ': 'zapros', 'konto': 'druga', 'rola': 'zawodnik', 'klucz': 'z'}})
            tozsamosc('druga', {'typ': 'odpowiedz', 'org': 'las', 'rola': 'zawodnik', 'tak': True, 'klucz': 'z'})
            w = wejdz(b, 'nowa', 'wlasciciel')
            expect(w.get_by_label('Klient')).to_have_text('Druga Klientka')
            k = otworz(w, 'karnet')
            assert k.get_by_role('button', name='Odejmij wejścia').count() == 0
            k.get_by_label('Liczba wejść').fill('3')
            klik(w, 'Dodaj wejścia', k)
            stan(w, 'Dodano wejścia. To zapis w studiu, bez płatności.')
            expect(w.get_by_label('Klient')).to_contain_text('Druga Klientka · wejścia 3')
            termin = w.locator('.linia[data-dzien="' + dzis.isoformat() + '"]').first
            klik(w, 'Zarezerwuj', termin)
            klik(w, 'Potwierdź wejście', termin)
            klik(w, 'Rozpocznij sesję', termin)
            stan(w, 'Sesja trwa.')
            expect(w.locator('details.karnet summary')).to_have_text('Pojedyncze wejścia poza karnetem · 2')
            foto(w, 'studio-wizyta')
            # Klientka na telefonie: trwająca wizyta bez ćwiczeń z Wiesławem i zapis na kolejny termin.
            z = wejdz(b, 'druga', 'zawodnik', 390, 844)
            expect(z.locator('main')).to_contain_text('Nie masz jeszcze celu na ten tydzień.')
            cel = otworz(z, 'cel-tygodnia')
            cel.get_by_label('Cel tygodnia (km)').fill('25.5')
            klik(z, 'Zapisz cel', cel)
            stan(z, 'Nowy cel obowiązuje od tego tygodnia.')
            expect(z.locator('.miary')).to_contain_text('25,5 km')
            expect(z.locator('.miary')).not_to_contain_text('Tempo docelowe')
            cel = otworz(z, 'cel-tygodnia')
            expect(cel.locator('summary')).to_have_text('Zmień cel tygodnia')
            foto(z, 'zawodniczka-cel')
            # Wszystkie sekcje zawodnika w nowym koncie: otwierają się i nie mówią o próbach.
            for sekcja in ['Mój dzień', 'Historia', 'Jedzenie', 'Odznaki', 'Miasto Dobra', 'Społeczność', 'Profil', 'Cele', 'Wyzwania', 'Pojedynki', 'Starty']:
                klik(z, sekcja)
                expect(z.locator('main h1').first).to_be_visible()
                bez_prob(z, sekcja)
                klik(z, 'Wróć do tygodnia')
            klik(z, 'Moje wizyty')
            expect(z.locator('main')).to_contain_text('Pozostałe wejścia na karnecie · 2')
            expect(z.locator('main')).to_contain_text('Sesja trwa.')
            expect(z.locator('main')).not_to_contain_text('Potwierdzenia ręczne')
            expect(z.locator('main')).not_to_contain_text('Ćwicz z Wiesławem')
            nastepny = (dzis + timedelta(days=7)).isoformat()
            z.locator('[data-termin="' + nastepny + ' 23:59"]').click()
            expect(z.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
            stan(z, 'Zarezerwowano miejsce.')
            foto(z, 'zawodniczka-wizyty')
            # Trenerka zleca bieg, a potem współpraca się kończy. Plan zostaje u zawodniczki.
            po = lambda q: tozsamosc('nowa', {'typ': 'polecenie', 'org': 'las', 'rola': 'wlasciciel', 'q': q})
            po({'typ': 'nadaj', 'konto': 'nowa', 'rola': 'trener', 'klucz': 'tr'})
            po({'typ': 'polacz', 'zawodnik': 'druga', 'trener': 'nowa', 'klucz': 'para'})
            zaw = tozsamosc('druga', {'typ': 'wejdz', 'org': 'las', 'rola': 'zawodnik'})['sesja']
            wyslij('genesis', {'typ': 'udziel', 'odbiorca': 'nowa', 'zakresy': ['plan', 'treningi'], 'klucz': 'u'}, zaw)
            tren = tozsamosc('nowa', {'typ': 'wejdz', 'org': 'las', 'rola': 'trener'})['sesja']
            wyslij('zlecBieg', {'cel': 'druga', 'data': nastepny, 'typ': 'Rytmy', 'metry': 8123, 'id': None, 'wersja': 0}, tren)
            t = wejdz(b, 'nowa', 'trener')
            expect(t.locator('.miary')).to_contain_text('25,5 km')
            foto(t, 'trenerka-pulpit')
            for sekcja in ['Raport sezonu', 'Analiza serii', 'Wiadomości']:
                klik(t, sekcja)
                bez_prob(t, 'trenerka: ' + sekcja)
                t.get_by_role('button', name=re.compile('^Wróć')).first.click()
                gotowe(t)
            po({'typ': 'rozlacz', 'zawodnik': 'druga', 'trener': 'nowa', 'klucz': 'koniec'})
            z = wejdz(b, 'druga', 'zawodnik', 390, 844)
            klik(z, 'Historia')
            dawny = z.locator('.linia', has_text='8,123 km')
            expect(dawny).to_have_count(1)
            expect(dawny).to_have_attribute('data-dzien', nastepny)
            expect(dawny).to_contain_text(' · Rytmy')
            expect(dawny).to_contain_text('Z wcześniejszej współpracy')
            assert dawny.get_by_role('button').count() == 0, 'dawna jednostka nie otwiera pomiarów bieżącego planu'
            foto(z, 'zawodniczka-dawny-plan')
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not slowa, 'słowa laboratoryjne: ' + json.dumps(slowa, ensure_ascii=False, indent=1)
        assert not bledy, 'błędy strony: ' + ' | '.join(bledy)
        print('OK: puste studio, własne zajęcia i terminy, karnet, wizyta, cel tygodnia i plan po rozstaniu z trenerką')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
