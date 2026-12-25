"""Zgody na dane o zdrowiu w prawdziwym Chromium, na telefonie 390 px. Osoba zakłada profil, dostaje trzy osobne pytania i idzie dalej bez
odpowiedzi. One działa: plik FIT zapisuje się bez tętna, bieg da się pokazać trenerowi bez oceny, a jedzenie i generator mówią, na co czekają.
Potem osoba zgadza się na wybrane rzeczy, zapisuje je i cofa zgodę. Wydawca logowania jest próbny, dane syntetyczne, a każde żądanie poza
dwa lokalne adresy kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE, run
from playwright.sync_api import sync_playwright, expect
import base64, hashlib, hmac, json, os, struct, tempfile, time, urllib.request

ONE = Path(__file__).parent.parent
zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy, wyslane = [], [], []

def node(kod):
    return run(['node', '--no-warnings', '--input-type=module', '-e', kod], cwd=ONE, capture_output=True, check=True).stdout

def totp(sekret):
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def pytaj(adres, tresc, naglowki):
    z = urllib.request.Request(adres, json.dumps(tresc).encode(), {'Content-Type': 'application/json', **naglowki})
    with urllib.request.urlopen(z) as o:
        return json.load(o)

def one(typ, q=None, sesja=None):
    wyslij = lambda typ, q, r: pytaj(url + '/v1', {'typ': typ, 'q': q, 'sesja': sesja, 'rewizja': r}, {'Origin': url})
    # Odczyt trenerki, który trafi dokładnie w chwilę zapisu zawodniczki, One odrzuca (409). Na ekranie odświeża się wtedy widok, więc próba pyta jeszcze raz.
    for zostalo in range(20, -1, -1):
        try:
            return wyslij(typ, q or {}, wyslij('kontekst', {}, None)['rewizja'] if sesja else None)
        except urllib.error.HTTPError as e:
            if e.code != 409 or typ != 'pomiary' or not zostalo:
                raise
            time.sleep(.1)

def dowod(o):
    # Logowanie trenerki bez przeglądarki: hasło i kod z aplikacji u próbnego wydawcy.
    klucz = next(d for d in one('wejscie', {'typ': 'dostawcy'})['dostawcy'] if d.get('publiczne'))['publiczne']['klucz']
    a = pytaj(opis['wydawca'] + '/token?grant_type=password', {'email': o['email'], 'password': o['haslo']}, {'apikey': klucz})
    n = {'apikey': klucz, 'Authorization': 'Bearer ' + a['access_token']}
    f = opis['wydawca'] + '/factors/' + a['user']['factors'][0]['id']
    c = pytaj(f + '/challenge', {}, n)
    return pytaj(f + '/verify', {'challenge_id': c['id'], 'code': totp(o['totp'])}, n)['access_token']

def trasa(route):
    if route.request.url.startswith(url + '/'):
        wyslane.append(route.request.post_data or '')
        return route.continue_()
    if route.request.url.startswith(opis['wydawca'].removesuffix('/auth/v1') + '/'):
        return route.continue_()
    obce.append(route.request.url)
    route.abort()

def foto(p, nazwa):
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa

def klik(p, nazwa):
    # Strona konta i ekrany One mówią o zajętości inaczej, więc czekamy na jedno i drugie.
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
    expect(p.locator('[inert]')).to_have_count(0)

def zakladka(p, nazwa):
    p.locator('#zakladki').get_by_role('button', name=nazwa, exact=True).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(nazwa)

def karta_zgody(p, nazwa):
    return p.locator('#widok section').filter(has=p.get_by_role('heading', name=nazwa, exact=True))

def do_one(p):
    zakladka(p, 'Konto')
    p.get_by_role('button', name='Otwórz One', exact=True).click()
    expect(p.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

def na_konto(p):
    # Link z ekranu One prowadzi prosto do pytań, bez hasła.
    p.get_by_role('link', name='Zdecyduj w Moim koncie').first.click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text('Dane o zdrowiu', timeout=15000)
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

with tempfile.TemporaryDirectory() as dir, Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--konta', '--beta', '--regulamin'], cwd=ONE / 'convergence', stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        opis = json.loads(serwer.stdout.readline())
        ania, wiola, kod = opis['konta'][0], opis['konta'][3], opis['zaproszenia']
        plik = Path(dir) / 'syntetyczny.fit'
        plik.write_bytes(node("import {probaFit} from './syntetyczny-fit.mjs';process.stdout.write(Buffer.from(probaFit()))"))
        regulamin = one('wejscie', {'typ': 'dostawcy'})['regulamin']
        trenerka = one('wejscie', {'typ': 'zarejestruj', 'dostawca': 'biegamy', 'dowod': dowod(wiola), 'nazwa': 'Wiola Trenerka', 'kod': kod[1], 'regulamin': regulamin})
        jako = lambda typ, **q: one('wejscie', {'typ': typ, 'zeton': trenerka['zeton'], **q})
        jako('zaloz', id='las', nazwa='Bieg w lesie', rodzaj='trener', klucz='las')
        zarzad = lambda **q: jako('polecenie', org='las', rola='wlasciciel', q=q)
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            k = b.new_context(viewport={'width': 390, 'height': 844})
            k.route('**/*', trasa)
            a = k.new_page()
            a.set_default_timeout(20000)
            a.on('pageerror', lambda e: bledy.append(str(e)))
            a.goto(url + '/genesis')
            a.get_by_label('E-mail').fill(ania['email'])
            a.get_by_label('Hasło').fill(ania['haslo'])
            klik(a, 'Zaloguj się')
            a.get_by_label('Kod zaproszenia').fill(kod[0])
            a.get_by_label('Akceptuję regulamin Bety').check()
            klik(a, 'Utwórz profil One')

            # Trzy pytania zaraz po regulaminie. Nic nie jest zaznaczone, a „Dalej” działa bez żadnej odpowiedzi.
            expect(a.locator('#komunikat')).to_have_text('Profil One gotowy. Zostały trzy pytania o dane o zdrowiu. Możesz je pominąć.')
            for nazwa in ('Tętno', 'Odczucia', 'Żywienie'):
                expect(karta_zgody(a, nazwa)).to_contain_text('nie ma zgody')
                expect(karta_zgody(a, nazwa)).to_contain_text('Zgadzam się, żeby BiegaMy One zapisywał')
                expect(karta_zgody(a, nazwa).get_by_role('button')).to_have_count(1)
            assert a.locator('#widok input').count() == 0, 'nie ma czego odznaczać'
            foto(a, 'zdrowie-pytania')
            with k.expect_page() as nowa:
                a.get_by_role('link', name='zgody na dane o zdrowiu').click()
            expect(nowa.value.locator('h1')).to_have_text('Zgody na dane o zdrowiu w BiegaMy One')
            foto(nowa.value, 'zdrowie-dokument')
            nowa.value.close()
            klik(a, 'Dalej')
            numer = a.locator('#widok p').first.inner_text().split()[1]

            # Trenerka zaprasza, łączy i zadaje bieg. Ania udostępnia plan i treningi, a przy tętnie widzi, że najpierw jest inna decyzja.
            zarzad(typ='zapros', konto=numer, rola='zawodnik', klucz='zap')
            a.reload()
            a.locator('#zakladki').get_by_role('button', name='Zaproszenia (1)').click()
            klik(a, 'Przyjmij')
            zarzad(typ='polacz', zawodnik=numer, trener=trenerka['konto'], klucz='pol')
            zakladka(a, 'Zgody')
            klik(a, 'Udziel: Plan treningowy')
            klik(a, 'Udziel: Treningi i raporty')
            expect(a.get_by_role('button', name='Najpierw zgoda na zapisywanie: Tętno')).to_be_visible()
            assert a.get_by_role('button', name='Udziel: Tętno').count() == 0
            foto(a, 'zdrowie-zgody-trenera')
            sesja = jako('wejdz', org='las', rola='trener')['sesja']
            one('zlecBieg', json.loads(node("import {zlecenie} from './convergence/fit-probny.mjs';console.log(JSON.stringify(zlecenie('%s','2026-03-03')))" % numer)), sesja)

            # Jedzenie i generator mówią, na co czekają, i nie zbierają niczego przy okazji.
            do_one(a)
            klik(a, 'Jedzenie')
            expect(a.locator('main')).to_contain_text('Posiłki to dane o zdrowiu. Zapiszemy je dopiero za Twoją zgodą.')
            assert a.get_by_role('button', name='Dodaj posiłek').count() == 0
            foto(a, 'zdrowie-jedzenie')
            klik(a, 'Wróć do tygodnia')
            klik(a, 'Generator planu')
            expect(a.locator('main')).to_contain_text('O ból nie pytamy')
            assert a.get_by_label('Odczuwany ból').count() == 0
            a.get_by_label('Data zawodów').fill('2027-06-06')
            a.get_by_label('Obecne tempo na 10 km (min:ss/km)').fill('5:00')
            a.get_by_label('Obecna objętość (km/tydzień)').fill('30')
            klik(a, 'Ułóż plan')
            expect(a.locator('main')).to_contain_text('Tydzień 1')
            foto(a, 'zdrowie-generator')
            klik(a, 'Wróć do tygodnia')

            # Plik FIT: bieg zapisuje się bez tętna, a tętno nie wychodzi z telefonu.
            klik(a, 'Historia')
            klik(a, 'Odcinki z biegu nr 1')
            a.locator('.fit-lapy summary').first.click()
            a.locator('.fit-lapy input[type=file]').set_input_files(str(plik))
            expect(a.locator('main')).to_contain_text('13 okrążeń')
            expect(a.locator('main')).to_contain_text('Tętna z tego pliku nie zapiszemy')
            foto(a, 'zdrowie-plik')
            klik(a, 'Zatwierdź przypisania')
            expect(a.locator('main')).to_contain_text('Etapy z pomiarem · 8 z 8')
            assert 'ud./min' not in a.locator('main').inner_text()
            [import_] = [json.loads(t)['q'] for t in wyslane if '"importFit"' in t]
            assert all(w[4] is None for w in import_['lapy']) and any(w[5] for w in import_['lapy']), 'tętno zostało w telefonie'
            # Bieg można pokazać trenerce bez oceny.
            a.locator('.odczucia summary').filter(has_text='Pokaż bieg trenerowi').click()
            expect(a.locator('.odczucia')).to_contain_text('Samopoczucie i notatki to dane o zdrowiu.')
            assert a.locator('.odczucia textarea, .odczucia select').count() == 0
            a.get_by_label('Pokaż trenerowi okrążenia z tego biegu, bez oceny').check()
            foto(a, 'zdrowie-bez-oceny')
            a.locator('.odczucia').get_by_role('button', name='Zapisz').click()
            expect(a.locator('[role=status]').first).to_be_attached()
            widzi = lambda: one('pomiary', {'cel': numer, 'plan': 1}, jako('wejdz', org='las', rola='trener')['sesja'])
            for _ in range(50):
                if widzi()['nr'] == 13:
                    break
                a.wait_for_timeout(100)
            u = widzi()
            assert (u['nr'], u['ocena']) == (13, {'feel': None, 'comment': ''}), u['ocena']

            # Zgoda na odczucia i żywienie, bez tętna. Każda osobno.
            klik(a, 'Wróć do tygodnia')
            klik(a, 'Jedzenie')
            na_konto(a)
            klik(a, 'Zgadzam się: Odczucia')
            expect(a.locator('#komunikat')).to_have_text('Zapisano zgodę: Odczucia.')
            klik(a, 'Zgadzam się: Żywienie')
            expect(karta_zgody(a, 'Odczucia')).to_contain_text('zgoda od')
            expect(karta_zgody(a, 'Tętno')).to_contain_text('nie ma zgody')
            foto(a, 'zdrowie-po-zgodzie')
            do_one(a)
            klik(a, 'Jedzenie')
            a.get_by_label('Energia (kcal)').first.fill('700')
            klik(a, 'Dodaj posiłek')
            expect(a.locator('main')).to_contain_text('700 kcal')
            klik(a, 'Wróć do tygodnia')
            klik(a, 'Historia')
            klik(a, 'Odcinki z biegu nr 1')
            a.locator('.odczucia summary').first.click()
            # Zgoda na zapisywanie odczuć to jeszcze nie zgoda dla trenera. Formularz mówi to wprost, tym samym zdaniem, którym kieruje się serwer.
            BEZ_ZAKRESU = 'Trener nie ma dziś Twojej zgody na odczucia'
            expect(a.locator('.odczucia').first).to_contain_text(BEZ_ZAKRESU)
            foto(a, 'zdrowie-trener-bez-odczuc')
            a.locator('.odczucia select').select_option('good')
            a.locator('.odczucia textarea').fill('Lekko do końca')
            a.locator('.odczucia').get_by_role('button', name='Zapisz zmianę').click()
            expect(a.locator('[role=status]').first).to_contain_text('Samopoczucie zapisane.')
            a.wait_for_timeout(500)

            # Zapis dla siebie to jedno, a pokazanie trenerce drugie. Bez zakresu „odczucia” trenerka nie widzi słów, mimo zaznaczonego pola.
            assert widzi()['ocena'] == {'feel': None, 'comment': ''}, widzi()['ocena']
            a.get_by_role('link', name='Moje konto').click()
            expect(a.locator('#zakladki')).to_contain_text('Dane o zdrowiu', timeout=15000)
            zakladka(a, 'Dane o zdrowiu')
            expect(karta_zgody(a, 'Odczucia')).to_contain_text('Trener Wiola Trenerka tych danych nie widzi. To osobna decyzja i obejmie tylko nowe zapisy.')
            assert a.get_by_role('button', name='Pokaż też trenerowi: Żywienie').count() == 0, 'tekst zgody nie zapowiada, że trener zobaczy posiłki'
            klik(a, 'Pokaż też trenerowi: Odczucia')
            expect(a.locator('#komunikat')).to_have_text('Udzielono zgody. Trener zobaczy nowe zapisy: Odczucia.')
            expect(karta_zgody(a, 'Odczucia')).to_contain_text('Trener Wiola Trenerka widzi dane zapisane od chwili, gdy mu na to pozwalasz.')
            foto(a, 'zdrowie-zakres-odczuc')
            # Pierwsze nadanie obejmuje nowe dane. Dawna ocena zostaje zakryta, a zawodnik dowiaduje się o tym przy samym biegu.
            assert widzi()['ocena'] == {'feel': None, 'comment': ''}, widzi()['ocena']
            zakladka(a, 'Zgody')
            expect(a.locator('main')).to_contain_text('Wcześniejszych danych trener nie zobaczy, także gdy zgodę cofniesz i dasz ponownie.')
            expect(a.get_by_role('button', name='Cofnij: Odczucia', exact=True)).to_be_visible()
            # Po nadaniu zakresu formularz przestaje ostrzegać.
            do_one(a)
            klik(a, 'Historia')
            klik(a, 'Odcinki z biegu nr 1')
            a.locator('.odczucia summary').first.click()
            expect(a.locator('.odczucia textarea').first).to_have_value('Lekko do końca')
            expect(a.locator('.odczucia').first).not_to_contain_text(BEZ_ZAKRESU)
            # Świadome pokazanie wcześniejszej oceny: zawodnik zapisuje ją jeszcze raz, już przy zgodzie.
            DAWNA = 'Trener widzi ten bieg, ale nie tę ocenę ani notatkę'
            expect(a.locator('.odczucia').first).to_contain_text(DAWNA)
            foto(a, 'zdrowie-dawna-ocena')
            a.locator('.odczucia').get_by_role('button', name='Zapisz zmianę').click()
            expect(a.locator('[role=status]').first).to_contain_text('Samopoczucie zapisane.')
            assert widzi()['ocena'] == {'feel': 'good', 'comment': 'Lekko do końca'}, widzi()['ocena']
            a.locator('.odczucia summary').first.click()
            expect(a.locator('.odczucia').first).not_to_contain_text(DAWNA)
            a.get_by_role('link', name='Moje konto').click()
            expect(a.locator('#zakladki')).to_contain_text('Dane o zdrowiu', timeout=15000)

            # Cofnięcie: jedno kliknięcie otwiera wyjaśnienie, drugie usuwa. Zostaje to, na co osoba się nie skarży.
            zakladka(a, 'Dane o zdrowiu')
            for nazwa in ('Odczucia', 'Żywienie'):
                pytanie = karta_zgody(a, nazwa)
                usun = pytanie.get_by_role('button', name='Usuń te dane: ' + nazwa)
                expect(usun).to_be_hidden()
                pytanie.locator('summary').click()
                expect(pytanie).to_contain_text('Tego nie da się odwrócić.')
                foto(a, 'zdrowie-cofniecie-' + ('odczucia' if nazwa == 'Odczucia' else 'zywienie'))
                usun.click()
                expect(a.locator('#komunikat')).to_have_text('Usunęliśmy te dane z One: ' + nazwa + '. Z kopii zapasowych znikną za chwilę.', timeout=15000)
                expect(karta_zgody(a, nazwa)).to_contain_text('zgoda cofnięta')
            u = widzi()
            assert (u['nr'], u['ocena']) == (13, {'feel': None, 'comment': ''}), 'okrążenia trenerka widzi dalej, ocena zniknęła'
            do_one(a)
            klik(a, 'Jedzenie')
            expect(a.locator('main')).to_contain_text('Zapiszemy je dopiero za Twoją zgodą.')
            assert '700 kcal' not in a.locator('main').inner_text()
            b.close()
        assert not obce, 'żądania poza komputer: ' + str(obce)
        assert not bledy, bledy
        print('Dane o zdrowiu: trzy osobne pytania, One bez żadnej zgody, plik bez tętna, bieg bez oceny, zgoda, zapis i cofnięcie. Żądań do One: %d, poza komputer: 0' % len(wyslane))
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
