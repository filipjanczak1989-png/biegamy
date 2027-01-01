"""Konto BiegaMy.run w One, w prawdziwym Chromium: logowanie tym samym e-mailem i hasłem, pierwsze wejście bez
rejestracji, drugi składnik, przejście do ekranów One, kopia danych i usunięcie konta. Wydawca logowania jest próbny
i działa na tym komputerze. Sesja przeżywa przeładowanie, przedłuża się w tle i kończy razem z sesją BiegaMy.run.
Każde żądanie poza dwa lokalne adresy kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect, Error
import base64, hashlib, hmac, json, os, re, struct, tempfile, time

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy, do_one = [], [], []

def totp(sekret):
    # Niezależna implementacja RFC 6238. Potwierdza zgodność próbnego wydawcy.
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def karta(b, szer=1100, wys=900):
    k = b.new_context(viewport={'width': szer, 'height': wys}, accept_downloads=True)
    def trasa(route):
        r = route.request
        if r.url.startswith(url + '/'):
            do_one.append((r.url, r.post_data or ''))
            return route.continue_()
        if r.url.startswith(wydawca + '/'):
            return route.continue_()
        obce.append(r.url)
        route.abort()
    k.route('**/*', trasa)
    p = k.new_page()
    # Odmowa logowania to spodziewane 400 lub 401, a nie błąd strony.
    p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' and 'the server responded with a status of 4' not in m.text else None)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def zakladka(p, nazwa):
    # Zakładka zaproszeń pokazuje liczbę oczekujących.
    wzor = re.compile('^' + nazwa + r'( \(\d+\))?$')
    p.locator('#zakladki').get_by_role('button', name=wzor).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(wzor)

def dane_konta(p, o, haslo=None, kod=None):
    p.get_by_label('E-mail').fill(o['email'])
    p.get_by_label('Hasło').fill(haslo or o['haslo'])
    p.get_by_label('Kod z aplikacji').fill(kod or '')

def przeladuj(p):
    # Po zmianie dostępu otwarte One samo wczytuje się od nowa (pwa.mjs). Gdy zacznie w tej samej chwili co próba, przeglądarka odrzuca
    # nasze przeładowanie, a strona i tak wraca. Każdy inny błąd kończy próbę.
    try:
        p.reload()
    except Error as e:
        if 'Not attached to an active page' not in str(e):
            raise
        p.wait_for_load_state('load')

def rola_w_one(p, nazwa):
    expect(p.get_by_label('Kontekst')).to_contain_text(nazwa, timeout=15000)
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)
    p.get_by_label('Kontekst').select_option(label=nazwa)

def komunikat(p, tekst):
    expect(p.locator('#komunikat')).to_have_text(tekst)

def foto(p, nazwa):
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)

def regulamin(p):
    p.get_by_label('Akceptuję regulamin Bety').check()

def dokument(p, nazwa, tytul):
    # Otwiera się w nowej karcie, więc to, co osoba już wpisała, zostaje.
    with p.context.expect_page() as nowa:
        p.get_by_role('link', name=nazwa, exact=True).click()
    d = nowa.value
    expect(d.locator('h1')).to_have_text(tytul)
    assert d.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa
    foto(d, 'konta-' + d.url.rsplit('/', 1)[1])
    d.close()

def numer(p):
    zakladka(p, 'Konto')
    t = p.locator('#widok p').first.inner_text()
    assert t.startswith('Konto k'), t
    return t.split()[1]

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--konta', '--beta', '--regulamin'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        opis = json.loads(serwer.stdout.readline())
        wydawca = opis['wydawca'].removesuffix('/auth/v1')
        ania, ela, piotr, wiola = opis['konta']
        kod_ani, kod_wioli, kod_eli, kod_nowy = opis['zaproszenia']
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            a = karta(b, 390, 844)
            a.clock.install()
            a.goto(url + '/')
            expect(a.locator('main')).to_contain_text('Zaloguj się tym samym kontem, którego używasz w BiegaMy.run.')
            assert 'testow' not in a.locator('main').inner_text(), 'tryb docelowy nie pokazuje person próbnych'
            a.get_by_role('link', name='Zaloguj się').click()
            expect(a.locator('#widok')).to_contain_text('Zaloguj się kontem BiegaMy.run')
            assert 'Dowód' not in a.locator('#widok').inner_text() and 'Kod operatora' not in a.locator('#widok').inner_text()
            foto(a, 'konta-logowanie')
            dane_konta(a, ania, 'zle-haslo')
            klik(a, 'Zaloguj się')
            komunikat(a, 'Nieprawidłowy e-mail lub hasło.')
            # Pierwsze wejście: to samo konto, tylko nazwa w One.
            dane_konta(a, ania)
            a.get_by_label('Hasło').press('Enter')
            expect(a.locator('#widok')).to_contain_text('Pierwsze wejście do One')
            expect(a.get_by_label('Jak mamy Cię nazywać w One?')).to_have_value('Ania Zawodniczka')
            a.get_by_label('Kod zaproszenia').fill(kod_ani)
            klik(a, 'Utwórz profil One')
            komunikat(a, 'Zaznacz, że akceptujesz regulamin.')
            dokument(a, 'regulamin Bety', 'Regulamin zamkniętej Bety BiegaMy One')
            dokument(a, 'politykę prywatności', 'Polityka prywatności BiegaMy One, zamknięta Beta')
            expect(a.get_by_label('Kod zaproszenia')).to_have_value(kod_ani)
            regulamin(a)
            # Zamknięta Beta: samo konto nie wystarcza, a błędny kod nie każe logować się od nowa.
            for zly in ('', 'aaaa-bbbb-cccc-dddd'):
                a.get_by_label('Kod zaproszenia').fill(zly)
                regulamin(a)
                klik(a, 'Utwórz profil One')
                komunikat(a, 'To zaproszenie jest nieważne albo już wykorzystane. Sprawdź kod albo poproś o nowy.')
            a.get_by_label('Kod zaproszenia').fill(kod_ani.upper().replace('-', ' '))
            regulamin(a)
            foto(a, 'konta-pierwsze-wejscie')
            klik(a, 'Utwórz profil One')
            # Po profilu są trzy osobne pytania o dane o zdrowiu (proba-zdrowia.py). Tutaj osoba je pomija.
            komunikat(a, 'Profil One gotowy. Zostały trzy pytania o dane o zdrowiu. Możesz je pominąć.')
            klik(a, 'Pomiń, dalej bez zgód')
            nr_ani = numer(a)

            # Właścicielka ma drugi składnik. Bez kodu nie wejdzie.
            w = karta(b)
            # Link z zaproszeniem: kod sam trafia do pola, a po użyciu znika z adresu.
            w.goto(url + '/genesis#zaproszenie=' + kod_wioli)
            expect(w.locator('#widok')).to_contain_text('Masz zaproszenie do Bety.')
            dane_konta(w, wiola)
            klik(w, 'Zaloguj się')
            komunikat(w, 'To konto ma drugi składnik. Podaj kod z aplikacji.')
            dane_konta(w, wiola, kod='000000')
            klik(w, 'Zaloguj się')
            komunikat(w, 'Nieprawidłowy kod z aplikacji.')
            dane_konta(w, wiola, kod=totp(wiola['totp']))
            klik(w, 'Zaloguj się')
            expect(w.get_by_label('Kod zaproszenia')).to_have_value(kod_wioli)
            regulamin(w)
            klik(w, 'Utwórz profil One')
            assert w.url == url + '/genesis', w.url
            zakladka(w, 'Nowa organizacja')
            w.get_by_label('Rodzaj').select_option('studio')
            w.get_by_label('Identyfikator').fill('studio-las')
            w.get_by_label('Nazwa').fill('Studio Las')
            klik(w, 'Załóż')
            zakladka(w, 'Zaproszenia organizacji')
            w.get_by_label('Identyfikator konta').fill(nr_ani)
            w.get_by_label('Rola w organizacji').select_option('zawodnik')
            klik(w, 'Wyślij zaproszenie')
            komunikat(w, 'Wysłano zaproszenie.')

            zakladka(a, 'Zaproszenia')
            klik(a, 'Przyjmij')
            # Drugie wejście: bez pytania o nazwę, od razu to samo konto.
            zakladka(a, 'Konto')
            klik(a, 'Wyloguj')
            dane_konta(a, ania)
            klik(a, 'Zaloguj się')
            assert numer(a) == nr_ani, 'ten sam profil po ponownym logowaniu'
            expect(a.locator('#widok')).to_contain_text('Studio Las · Zawodnik')
            foto(a, 'konta-role')

            # Prawdziwe ekrany One na tej samej sesji.
            a.get_by_role('button', name='Otwórz One').click()
            expect(a.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
            expect(a.locator('main')).to_contain_text('Studio Las')
            # Nowa osoba nie dostaje cudzego planu, celu ani tempa.
            expect(a.locator('main')).to_contain_text('Nie masz jeszcze celu na ten tydzień.')
            assert 'Długi bieg' not in a.locator('main').inner_text() and '5:35' not in a.locator('main').inner_text()
            assert a.get_by_role('button', name='Moderacja').count() == 0, 'bez wyznaczenia nie ma kolejki'
            assert a.evaluate("localStorage.length") == 0, 'bez zgody nic nie zostaje na urządzeniu po zamknięciu karty'
            assert a.evaluate("sessionStorage.getItem('one-wejscie')") is None, 'sesja One jest przekazywana raz'
            foto(a, 'konta-one')
            # Przeładowanie: bez hasła z powrotem do tej samej osoby i roli.
            przeladuj(a)
            expect(a.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
            expect(a.locator('main')).to_contain_text('Studio Las')
            assert a.url == url + '/', a.url
            # Zgody, zegarek i usunięcie konta są na stronie konta. Prowadzi tam link z One, bez hasła, a powrót jest do tej samej roli.
            zakladka(w, 'Członkowie')
            w.get_by_label('Członek').select_option(nr_ani)
            w.get_by_label('Dodatkowa rola').select_option('pracownik')
            klik(w, 'Nadaj rolę')
            komunikat(w, 'Nadano rolę.')
            # Obserwacja dostępu sama odnawia sesję. Drugie reload w połowie /genesis#one
            # gubi jednorazową nawigację. Najpierw wymagamy nowej roli bez ręcznej pomocy.
            expect(a.get_by_label('Kontekst')).to_contain_text('Studio Las / Recepcja', timeout=15000)
            expect(a.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)
            przeladuj(a)
            rola_w_one(a, 'Studio Las / Recepcja')
            expect(a.locator('main small').first).to_have_text(re.compile('Recepcja'), timeout=15000)
            przeladuj(a)
            expect(a.locator('main small').first).to_have_text(re.compile('Recepcja'), timeout=15000)
            a.get_by_role('link', name='Moje konto').click()
            expect(a.locator('#kto')).to_have_text('Ania Zawodniczka · Pracownik · Studio Las', timeout=15000)
            assert a.url == url + '/genesis', a.url
            a.get_by_role('button', name='Otwórz One').click()
            rola_w_one(a, 'Studio Las / Zawodnik')
            expect(a.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
            klik(w, 'Odbierz: Pracownik')
            expect(w.locator('.pewny p')).to_have_text('Ania Zawodniczka od razu straci tę rolę.')
            klik(w, 'Tak, odbieram')
            a.get_by_role('link', name='Moje konto').click()
            for nazwa in ('Zgody', 'Zegarek', 'Moje dane'):
                expect(a.locator('#zakladki')).to_contain_text(nazwa, timeout=15000)
            a.get_by_role('button', name='Otwórz One').click()
            expect(a.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
            # Zegar przesuwamy dopiero na gotowej stronie. Inaczej skok o 11 minut przerywa jej własne żądania.
            expect(a.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)
            foto(a, 'konta-moje-konto')
            # Otwarta strona One przedłuża sesję sama, bez udziału osoby.
            odnowien = lambda: len([x for x in do_one if '"typ":"odnow"' in x[1]])
            ile = odnowien()
            a.clock.fast_forward('11:00')
            for _ in range(50):
                if odnowien() > ile:
                    break
                a.wait_for_timeout(100)
            assert odnowien() == ile + 1, 'strona One przedłuża sesję'
            expect(a.locator('main')).to_contain_text('Mój tydzień')
            # Wspólny komputer: "Zmień konto" kończy logowanie na tym urządzeniu, następna osoba widzi puste pola.
            a.get_by_role('button', name='Zmień konto').click()
            expect(a.locator('main')).to_contain_text('Zaloguj się tym samym kontem')
            a.get_by_role('link', name='Zaloguj się').click()
            expect(a.locator('#widok')).to_contain_text('Zaloguj się kontem BiegaMy.run')
            dane_konta(a, ania)
            klik(a, 'Zaloguj się')
            assert numer(a) == nr_ani

            # Moderator: wyznacza właścicielka, osoba widzi zmianę u siebie.
            zakladka(w, 'Moderatorzy')
            expect(w.locator('#widok')).to_contain_text('Nikt nie jest wyznaczony.')
            w.get_by_label('Osoba').select_option(nr_ani)
            klik(w, 'Wyznacz do moderacji')
            komunikat(w, 'Wyznaczono moderatora.')
            expect(w.locator('#widok')).to_contain_text('tylko zdjęcia')
            klik(w, 'Zmień na: zdjęcia i zgłoszenia')
            komunikat(w, 'Zmieniono zakres moderacji.')
            expect(w.get_by_role('button', name='Zmień na: tylko zdjęcia')).to_be_visible()
            foto(w, 'konta-moderatorzy')

            a.goto(url + '/genesis')
            expect(a.locator('#widok')).to_contain_text('Konto ' + nr_ani)
            a.get_by_role('button', name='Otwórz One').click()
            a.get_by_role('button', name='Moderacja').click()
            expect(a.locator('main')).to_contain_text('Brak', timeout=10000)
            foto(a, 'konta-moderacja')

            # Właścicielka nie może usunąć konta, dopóki zarządza sama. Organizacji z ludźmi nie da się zamknąć.
            zakladka(w, 'Moje dane')
            expect(w.locator('#widok')).to_contain_text('Jesteś jedyną osobą, która zarządza organizacją Studio Las.')
            assert w.get_by_role('button', name='Usuń konto na zawsze').count() == 0
            zakladka(w, 'Organizacja')
            klik(w, 'Zamknij organizację')
            klik(w, 'Tak, zamykam na zawsze')
            komunikat(w, 'W organizacji są jeszcze inne osoby. Najpierw zakończ ich członkostwo albo przekaż własność.')

            # Kopia danych: ponowne hasło, dwa pliki.
            a.goto(url + '/genesis')
            zakladka(a, 'Moje dane')
            foto(a, 'konta-moje-dane')
            dane_konta(a, ela)
            klik(a, 'Pobierz kopię danych')
            komunikat(a, 'Sesja wygasła albo dostęp się zmienił. Zaloguj się ponownie.')
            dane_konta(a, ania)
            pliki = []
            a.on('download', lambda d: pliki.append(d))
            klik(a, 'Pobierz kopię danych')
            komunikat(a, 'Pobrano dwa pliki: do przeczytania (HTML) i do przeniesienia (JSON).')
            for _ in range(50):
                if len(pliki) == 2:
                    break
                a.wait_for_timeout(100)
            tresc = {d.suggested_filename: Path(d.path()).read_text(encoding='utf-8') for d in pliki}
            assert sorted(tresc) == ['biegamy-one-kopia-danych.html', 'biegamy-one-kopia-danych.json'], sorted(tresc)
            kopia = json.loads(tresc['biegamy-one-kopia-danych.json'])
            assert kopia['tozsamosc']['konto']['nazwa'] == 'Ania Zawodniczka'
            for t in tresc.values():
                assert 'Ania Zawodniczka' in t and 'Studio Las' in t and 'Wiola' not in t and ania['email'] not in t
            h = karta(b)
            h.set_content(tresc['biegamy-one-kopia-danych.html'])
            expect(h.locator('h1')).to_have_text('Kopia danych BiegaMy One')
            assert all(x in h.locator('body').inner_text() for x in ('przyjęto zaproszenie', 'wykonane przez', 'Zdjęcia i zgłoszenia')) and 'zaproszenie.przyjete' not in h.locator('body').inner_text()
            foto(h, 'konta-kopia')

            # Usunięcie: dokładny napis i hasło.
            dane_konta(a, ania)
            klik(a, 'Usuń konto na zawsze')
            komunikat(a, 'Wpisz dokładnie: USUŃ KONTO')
            dane_konta(a, ania)
            a.get_by_label('Wpisz USUŃ KONTO').fill('USUŃ KONTO')
            klik(a, 'Usuń konto na zawsze')
            komunikat(a, 'Konto One i jego dane zostały usunięte.')
            foto(a, 'konta-po-usunieciu')
            zakladka(w, 'Członkowie')
            assert nr_ani not in w.locator('#widok').inner_text() and 'Ania' not in w.locator('#widok').inner_text()
            # Konto BiegaMy.run działa dalej, a profil One zaczyna się od zera.
            dane_konta(a, ania)
            klik(a, 'Zaloguj się')
            expect(a.locator('#widok')).to_contain_text('Pierwsze wejście do One')
            a.get_by_label('Kod zaproszenia').fill(kod_ani)
            regulamin(a)
            klik(a, 'Utwórz profil One')
            komunikat(a, 'To zaproszenie jest nieważne albo już wykorzystane. Sprawdź kod albo poproś o nowy.')
            a.get_by_label('Kod zaproszenia').fill(kod_nowy)
            regulamin(a)
            klik(a, 'Utwórz profil One')
            assert numer(a) != nr_ani
            expect(a.locator('#widok')).to_contain_text('Nie masz jeszcze żadnej roli.')

            # Droga właścicielki: organizacja jest pusta, więc można ją zamknąć i usunąć konto.
            zakladka(w, 'Organizacja')
            klik(w, 'Zamknij organizację')
            klik(w, 'Tak, zamykam na zawsze')
            komunikat(w, 'Organizacja zamknięta.')
            zakladka(w, 'Moje dane')
            w.get_by_label('Wpisz USUŃ KONTO').fill('USUŃ KONTO')
            dane_konta(w, wiola, kod=totp(wiola['totp']))
            klik(w, 'Usuń konto na zawsze')
            komunikat(w, 'Konto One i jego dane zostały usunięte.')

            # Zwykłe logowanie kończy się razem z wylogowaniem, także po przeładowaniu.
            e = karta(b)
            e.clock.install()
            e.goto(url + '/genesis')
            dane_konta(e, ela)
            klik(e, 'Zaloguj się')
            e.get_by_label('Kod zaproszenia').fill(kod_eli)
            regulamin(e)
            klik(e, 'Utwórz profil One')
            klik(e, 'Dalej')
            klik(e, 'Wyloguj')
            e.reload()
            expect(e.locator('#widok')).to_contain_text('Zaloguj się kontem BiegaMy.run')

            # "Zapamiętaj mnie": druga karta wchodzi bez hasła, a sesja przedłuża się w tle.
            dane_konta(e, ela)
            e.get_by_label('Zapamiętaj mnie na tym urządzeniu').check()
            klik(e, 'Zaloguj się')
            nr_eli = numer(e)
            druga = e.context.new_page()
            druga.goto(url + '/genesis')
            expect(druga.locator('#widok')).to_contain_text('Konto ' + nr_eli)
            druga.close()
            ile = odnowien()
            e.clock.fast_forward('11:00')
            for _ in range(50):
                if odnowien() > ile:
                    break
                e.wait_for_timeout(100)
            assert odnowien() == ile + 1, 'jedno przedłużenie po dziesięciu minutach'
            assert numer(e) == nr_eli
            # Hasło zmienione w BiegaMy.run na innym urządzeniu: ta strona traci sesję przy najbliższym przedłużeniu.
            serwer.stdin.write('haslo ' + ela['email'] + ' nowe-haslo-eli\n')
            serwer.stdin.flush()
            e.clock.fast_forward('11:00')
            komunikat(e, 'Sesja w BiegaMy.run została zamknięta. Zaloguj się ponownie.')
            assert e.evaluate('localStorage.length') == 0
            foto(e, 'konta-sesja-zamknieta')
            dane_konta(e, ela, 'nowe-haslo-eli')
            klik(e, 'Zaloguj się')
            assert numer(e) == nr_eli, 'po zmianie hasła ten sam profil One'
            # Zawodniczka zakłada klub. Rola właściciela czeka na kod z aplikacji, a ustawia go tutaj, na dwóch urządzeniach.
            zakladka(e, 'Nowa organizacja')
            e.get_by_label('Rodzaj').select_option('klub')
            e.get_by_label('Identyfikator').fill('klub-rzeka')
            e.get_by_label('Nazwa').fill('Klub Rzeka')
            klik(e, 'Załóż')
            zakladka(e, 'Konto')
            expect(e.locator('#widok')).to_contain_text('wymaga drugiego składnika')
            klik(e, 'Podaj albo ustaw kod')
            expect(e.locator('.mfa')).to_contain_text('Wyłączone.')
            urzadzenia = []
            for ile in (1, 2):
                e.get_by_role('button', name='Dodaj urządzenie').click()
                expect(e.locator('.mfa-qr')).to_be_visible()
                assert e.locator('.mfa-qr').evaluate('i => i.complete && i.naturalWidth > 0'), 'obraz z kodem QR'
                urzadzenia.append(e.locator('.mfa-klucz').inner_text())
                if ile == 1:
                    foto(e, 'konta-kod-z-aplikacji')
                    e.get_by_label('Kod z aplikacji (6 cyfr)').fill('000000')
                    e.get_by_role('button', name='Potwierdź').click()
                    expect(e.locator('.mfa')).to_contain_text('Zły kod.')
                e.get_by_label('Kod z aplikacji (6 cyfr)').fill(totp(urzadzenia[-1]))
                e.get_by_role('button', name='Potwierdź').click()
                expect(e.locator('.mfa-wiersz')).to_have_count(ile)
                komunikat(e, 'Urządzenie dodane')
            expect(e.locator('.mfa')).to_contain_text('włączone, 2 urządzenia')
            zakladka(e, 'Konto')
            assert 'wymaga drugiego składnika' not in e.locator('#widok').inner_text(), 'rola otwarta bez ponownego logowania'
            klik(e, 'Wyloguj')
            # Zgubiony pierwszy telefon: wpuszcza kod z drugiego. Zgubione urządzenie można usunąć.
            dane_konta(e, ela, 'nowe-haslo-eli', totp(urzadzenia[1]))
            klik(e, 'Zaloguj się')
            assert numer(e) == nr_eli
            assert 'wymaga drugiego składnika' not in e.locator('#widok').inner_text()
            zakladka(e, 'Kod z aplikacji')
            e.locator('.mfa-wiersz').filter(has_text='Urządzenie 1').get_by_role('button', name='Usuń').click()
            e.locator('dialog.one-pytanie').get_by_role('button', name='Tak').click()
            expect(e.locator('.mfa-wiersz')).to_have_count(1)
            zakladka(e, 'Konto')
            klik(e, 'Wyloguj')
            b.close()
            # Czy telefon zaproponuje instalację, mówi sama przeglądarka. Pyta zwykły profil, bo okno prywatne nie instaluje niczego.
            with tempfile.TemporaryDirectory() as profil:
                k = pw.chromium.launch_persistent_context(profil, headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
                p = k.new_page()
                for strona in ('/', '/genesis'):
                    p.goto(url + strona)
                    c = k.new_cdp_session(p)
                    assert c.send('Page.getAppManifest')['errors'] == []
                    przeszkody = c.send('Page.getInstallabilityErrors')['installabilityErrors']
                    assert przeszkody == [], (strona, przeszkody)
                k.close()
        assert not obce, 'żądania poza komputer: ' + str(obce)
        assert not bledy, bledy
        # Serwer One nie dostał ani razu hasła, adresu e-mail ani kodu.
        assert not any(k in adres for k in opis['zaproszenia'] for adres, _ in do_one), 'kod zaproszenia nie idzie w adresie'
        tajne = urzadzenia + [o['haslo'] for o in opis['konta']] + [o['email'] for o in opis['konta']] + ['zle-haslo', 'refresh_token']
        for adres, tresc in do_one:
            assert not any(t in adres + tresc for t in tajne), 'dane logowania trafiły do serwera One: ' + adres
        assert sum('zaloguj' in t for _, t in do_one) >= 4
        print('Konta BiegaMy.run w One: logowanie, pierwsze wejście, drugi składnik i jego ustawienie, ekrany One, przeładowanie, odnawianie i unieważnienie sesji, moderator, kopia danych, usunięcie. Żądań do One: %d, poza komputer: 0.' % len(do_one))
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
