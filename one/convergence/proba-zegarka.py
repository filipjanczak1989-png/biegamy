"""Zegarek w Control Center, w prawdziwym Chromium: informacja o danych, zgoda u próbnego intervals.icu w nowej karcie,
powrót, lista treningów, decyzja o parze z dwóch urządzeń, biegi z zegarka na ekranach One, wklejenie kodu bez wspólnego kanału
i rozłączenie. Serwer działa jak w Becie, więc One nie może nazywać tych biegów próbnymi.
Każde żądanie poza dwa lokalne adresy kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import json, os, re

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy, adresy = [], [], []

def karta(b, szer, wys, bez_kanalu=False):
    k = b.new_context(viewport={'width': szer, 'height': wys})
    if bez_kanalu:
        k.add_init_script('window.BroadcastChannel=class{postMessage(){}close(){}}')
    def trasa(route):
        u = route.request.url
        if u.startswith(url + '/') or u.startswith(icu + '/'):
            adresy.append((u, route.request.post_data or ''))
            return route.continue_()
        obce.append(u)
        route.abort()
    k.route('**/*', trasa)
    k.on('page', lambda p: (p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' else None), p.on('pageerror', lambda e: bledy.append(str(e)))))
    return k.new_page()

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=20000)

def zakladka(p, nazwa):
    p.locator('#zakladki').get_by_role('button', name=nazwa, exact=True).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(nazwa)

def foto(p, nazwa):
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)

def wejdz(p, dowod):
    p.goto(url + '/genesis')
    p.get_by_label('Dowód logowania').first.fill(dowod)
    klik(p, 'Wejdź')
    zakladka(p, 'Zegarek')

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--zegarek', '--beta'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        dowody = json.loads(serwer.stdout.readline())
        icu = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:') and icu.startswith('http://127.0.0.1:'), (url, icu)
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            a = karta(b, 390, 844)
            wejdz(a, dowody['b2'][0])
            widok = a.locator('#widok')
            expect(widok).to_contain_text('Nie zapisujemy tętna, snu, tras ani notatek.')
            foto(a, 'zegarek-przed')
            with a.context.expect_page() as nowa:
                a.get_by_role('button', name='Zgadzam się i łączę zegarek').click()
            z = nowa.value
            expect(z.locator('h1')).to_have_text('Próbny intervals.icu')
            assert z.evaluate('window.opener') is None, 'obca strona nie dostaje dostępu do naszej karty'
            expect(widok).to_contain_text('Zgódź się w karcie intervals.icu i wróć tutaj.')
            z.get_by_role('link', name='Zezwól jako').first.click()
            expect(z.locator('#co')).to_have_text('Gotowe. Wróć do karty BiegaMy One, tę możesz zamknąć.')
            assert z.url == url + '/zegarek', 'kod znika z paska adresu: ' + z.url
            foto(z, 'zegarek-powrot')
            z.close()
            expect(a.locator('#komunikat')).to_have_text('Połączono zegarek. Pobieramy treningi.')
            expect(widok).to_contain_text('Czekają na Twoją decyzję', timeout=20000)
            expect(widok).to_contain_text('Garmin fenix 7')
            expect(widok).to_contain_text('Rower · 31,2 km')
            expect(widok).to_contain_text('COROS PACE 3')
            expect(widok).to_contain_text('W dzienniku: 61 · inne dyscypliny: 2 · bez szczegółów: 1')
            assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'strona nie wystaje poza telefon'
            foto(a, 'zegarek-lista')
            expect(widok).to_contain_text('Wybierasz Ty.')
            expect(widok.get_by_role('button', name=re.compile('^Ten sam trening, weź .* z nowego pomiaru$'))).to_have_count(1)
            expect(widok.get_by_role('button', name='To osobny trening', exact=True)).to_have_count(1)
            klik(a, re.compile('^Ten sam trening, zostaw .* z dziennika$'))
            expect(a.locator('#komunikat')).to_have_text('Został jeden wpis. Pomiar w dzienniku bez zmian.')
            expect(widok).not_to_contain_text('Czekają na Twoją decyzję')
            # Te same biegi w One: dziennik na ekranie głównym i porównanie z planem w historii.
            o = karta(b, 390, 844)
            wejdz(o, dowody['b2'][1])
            zakladka(o, 'Konto')
            o.get_by_role('button', name='Otwórz One', exact=True).click()
            expect(o.locator('main')).to_have_attribute('aria-busy', 'false', timeout=20000)
            expect(o.locator('main')).to_contain_text('Twój dziennik biegów')
            expect(o.locator('.importy details[data-dzien]')).to_have_count(10)
            expect(o.locator('.importy details[data-dzien] summary').first).to_have_text(re.compile(r'^\S+\., \d+ \S+( 20\d\d)? · 8,24 km · Zegarek$'))
            expect(o.locator('.importy')).not_to_contain_text('Wkład do celu')
            o.get_by_role('button', name='Pokaż wcześniejsze biegi · 51', exact=True).click()
            expect(o.locator('.importy details[data-dzien]')).to_have_count(20)
            daty = [d.get_attribute('data-dzien') for d in o.locator('.importy details[data-dzien]').all()]
            assert len(daty) == 20 and daty == sorted(daty, reverse=True), daty
            for ekran in ['tydzień', 'Historia']:
                if ekran == 'Historia':
                    o.locator('main').get_by_role('button', name='Historia', exact=True).click()
                    expect(o.locator('main h1')).to_have_text('Historia')
                    expect(o.locator('main')).to_have_attribute('aria-busy', 'false', timeout=20000)
                slowa = re.findall(r'.*(?:\btestow|\bpróbn|próby|symulac|demonstrac|na tym komputerze).*', o.locator('body').inner_text(), re.I)
                assert not slowa, (ekran, slowa)
                foto(o, 'zegarek-one-' + ekran)
            klik(a, 'Pobierz teraz')
            expect(widok).to_contain_text('Ostatnio sprawdzono', timeout=20000)
            # Ktoś przesunął i usunął bieg w intervals.icu. One pokazuje różnicę, a dziennik zmienia się dopiero po wyborze (Dyrektor, 31.12.2026).
            for polecenie in ['przesun i77 5', 'usun i77 6']:
                serwer.stdin.write(polecenie + '\n')
                serwer.stdin.flush()
                serwer.stdout.readline()
            klik(a, 'Pobierz teraz')
            expect(widok).to_contain_text('W intervals.icu zmieniła się chwila startu.', timeout=20000)
            expect(widok).to_contain_text('Tego treningu nie ma już w intervals.icu.')
            expect(widok).to_contain_text('Dziennik zmienia się tylko wtedy, gdy tak wybierzesz.')
            expect(widok).to_contain_text('W dzienniku: 61')
            expect(widok.get_by_role('button', name='Zostaw jak w dzienniku', exact=True)).to_have_count(2)
            assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'strona nie wystaje poza telefon'
            foto(a, 'zegarek-roznice')
            o.reload()
            expect(o.locator('main')).to_have_attribute('aria-busy', 'false', timeout=20000)
            klik(a, 'Przyjmij zmianę')
            expect(a.locator('#komunikat')).to_have_text('Przyjęto zmianę. Poprzednie dane zostają w historii dziennika.')
            expect(widok).not_to_contain_text('zmieniła się chwila startu')
            expect(widok).to_contain_text('W dzienniku: 61')
            klik(a, 'Zostaw jak w dzienniku')
            expect(a.locator('#komunikat')).to_have_text('Dziennik bez zmian.')
            expect(widok).not_to_contain_text('Zmiany w intervals.icu')
            klik(a, 'Pobierz teraz')
            expect(widok).to_contain_text('Ostatnio sprawdzono', timeout=20000)
            expect(widok).not_to_contain_text('Zmiany w intervals.icu')
            # Plan na zegarek: osobna zgoda i osobne prawo do kalendarza. Rezygnacja w połowie drogi zostawia połączenie bez zmian.
            expect(widok).to_contain_text('Siły, roweru i odpoczynku nie wysyłamy.')
            with a.context.expect_page():
                a.get_by_role('button', name='Zgadzam się, wysyłaj plan na zegarek').click()
            a.get_by_role('button', name='Przerwij').click()
            expect(a.locator('#komunikat')).to_have_text('Plan nie trafia na zegarek. Połączenie zegarka zostało bez zmian.')
            expect(widok).to_contain_text('Ostatnio sprawdzono')
            foto(a, 'zegarek-plan-przed')
            with a.context.expect_page() as nowa:
                a.get_by_role('button', name='Zgadzam się, wysyłaj plan na zegarek').click()
            z = nowa.value
            expect(z.locator('body')).to_contain_text('Aplikacja prosi o: ACTIVITY:READ,CALENDAR:WRITE')
            z.get_by_role('link', name='Zezwól jako').first.click()
            expect(a.locator('#komunikat')).to_have_text('Włączono. Biegi z planu trafią na zegarek przy najbliższej synchronizacji.')
            expect(a.get_by_role('button', name='Przestań wysyłać plan')).to_be_visible()
            expect(widok).to_contain_text(re.compile('Wysłane biegi: |nie ma biegów do wysłania'))
            assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'strona nie wystaje poza telefon'
            foto(a, 'zegarek-plan')
            # Alarm w rozmowie zatrzymuje wysyłkę. Ekran nie podaje powodu, a po wyjaśnieniu niczego sam nie wznawia (RC XXXIV).
            wejscie = [json.loads(d) for u, d in adresy if u == url + '/v1' and '"sesja"' in d and '"rewizja"' in d][-1]
            def one(typ, q):
                r = o.context.request.post(url + '/v1', data={'typ': typ, 'q': q, 'sesja': wejscie['sesja'], 'rewizja': wejscie['rewizja']}, headers={'Origin': url})
                assert r.status == 200, (typ, r.status, r.text()[:200])
                return r.json()
            assert one('kontekst', {})['rola'] == 'zawodnik'
            one('czeslaw', {'miejsce': 'ogolne', 'tekst': 'Mam silny ból w klatce piersiowej'})
            zakladka(a, 'Konto')
            zakladka(a, 'Zegarek')
            expect(widok).to_contain_text('Wysyłanie planu jest wstrzymane.')
            assert not re.search('klat|112|alarm', widok.inner_text(), re.I), widok.inner_text()
            assert a.get_by_role('button', name='Wznów wysyłanie tego planu').count() == 0
            assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'strona nie wystaje poza telefon'
            foto(a, 'zegarek-wstrzymany')
            sprawa = one('czeslawStart', {'miejsce': 'ogolne'})['wyjasnienie']
            one('czeslawWyjasnij', {'nr': sprawa['nr'], 'powod': 'lekarz', 'potwierdzam': True})
            zakladka(a, 'Konto')
            zakladka(a, 'Zegarek')
            expect(widok).to_contain_text('Wysyłanie planu nadal stoi.')
            foto(a, 'zegarek-do-wznowienia')
            klik(a, 'Wznów wysyłanie tego planu')
            klik(a, 'Tak, wysyłaj')
            expect(a.locator('#komunikat')).to_have_text('Wznowiono. Stan każdego treningu zobaczysz tutaj.')
            expect(widok).not_to_contain_text('Wysyłanie planu')
            klik(a, 'Przestań wysyłać plan')
            expect(a.locator('#komunikat')).to_have_text('Wyłączono. Przyszłe treningi zniknęły z kalendarza intervals.icu.')
            klik(a, 'Zgadzam się, wysyłaj plan na zegarek')
            expect(a.locator('#komunikat')).to_have_text('Włączono. Biegi z planu trafią na zegarek przy najbliższej synchronizacji.')
            klik(a, 'Rozłącz zegarek')
            expect(a.locator('#komunikat')).to_have_text('Rozłączono zegarek.')
            expect(widok).to_contain_text('Zanim się zgodzisz')

            # Przeglądarka, w której karty się nie słyszą (aplikacja na iPhonie): kod przenosi się ręcznie.
            c = karta(b, 1100, 900, bez_kanalu=True)
            wejdz(c, dowody['f1'][0])
            with c.context.expect_page() as nowa:
                c.get_by_role('button', name='Zgadzam się i łączę zegarek').click()
            z = nowa.value
            z.get_by_role('link', name='Zezwól jako').first.click()
            expect(z.get_by_label('Kod łączenia')).to_be_visible(timeout=10000)
            kod = z.get_by_label('Kod łączenia').input_value()
            foto(z, 'zegarek-kod')
            pole = c.get_by_label('wklej kod z tamtej karty')
            pole.fill('zly-kod~zly-znak')
            expect(c.locator('#widok')).to_contain_text('Zgódź się w karcie intervals.icu')
            pole.fill(kod)
            # Jeden z 61 biegów usunięto wyżej w tym samym próbnym intervals.icu.
            expect(c.locator('#widok')).to_contain_text('W dzienniku: 60', timeout=20000)
            klik(c, 'Rozłącz zegarek')
            # Rezygnacja nie zostawia połączenia.
            with c.context.expect_page():
                c.get_by_role('button', name='Zgadzam się i łączę zegarek').click()
            c.get_by_role('button', name='Przerwij').click()
            expect(c.locator('#komunikat')).to_have_text('Nie połączono zegarka.')
            b.close()
        assert not obce, obce
        assert not bledy, bledy
        # Token i sekret aplikacji nie przechodzą przez przeglądarkę.
        assert not [u for u in adresy if 'sekret' in u[0] + u[1] or 'zt-' in u[0] + u[1]]
        assert not [u for u in adresy if u[0].startswith(icu) and '/api/' in u[0]], 'przeglądarka rozmawia z intervals.icu tylko na stronie zgody'
        print('PROBA zegarek: zgoda, powrót, lista, decyzja, biegi w One, plan na zegarek, kod ręczny, rozłączenie · obce żądania 0 · błędy strony 0')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
