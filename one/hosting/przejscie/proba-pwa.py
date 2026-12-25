"""Dzień przejścia na telefonie, w prawdziwym Chromium przez HTTPS: stara aplikacja z prawdziwym service workerem, potem One pod tym samym
adresem, potem powrót. Nikt nie wpisuje hasła drugi raz, nikt nie zostaje ze starą stroną z pamięci, a publiczne strony działają cały czas.
Ekrany starej aplikacji są zastępcze, baza syntetyczna, wydawca logowania próbny. Obce żądanie jest błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import base64, hashlib, hmac, json, os, struct, sys, time

KLUCZ = 'sb-127-auth-token'
obce, bledy, wyniki = [], [], []

def totp(sekret):
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def krok(nazwa, ok, szczegol=''):
    wyniki.append(bool(ok))
    print('OK ' if ok else 'BŁĄD ', nazwa, szczegol, flush=True)

with Popen(['node', '--no-warnings', 'serwer-probny.mjs'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('https://localhost:'), url
        opis = json.loads(serwer.stdout.readline())
        ala, trener = opis['konta']['ala'], opis['konta']['trener']

        def przelacz(tryb):
            serwer.stdin.write(tryb + '\n')
            serwer.stdin.flush()
            assert serwer.stdout.readline().strip() == 'gotowe'

        with sync_playwright() as pw:
            # Certyfikat wystawia lokalny urząd Caddy. Bez tej flagi przeglądarka nie zainstaluje service workera.
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None, args=['--ignore-certificate-errors'])
            dozwolone = (url + '/', opis['wydawca'])

            def telefon():
                t = b.new_context(ignore_https_errors=True, viewport={'width': 390, 'height': 844})
                t.on('request', lambda r: obce.append(r.url) if not r.url.startswith(dozwolone) and not r.url.startswith(('data:', 'blob:', 'about:')) else None)
                return t

            k, kt = telefon(), telefon()

            def karta(t=None):
                p = (t or k).new_page()
                p.on('pageerror', lambda e: bledy.append(str(e)))
                return p

            def czekaj(p, warunek, ms=15000):
                for _ in range(ms // 100):
                    try:
                        if warunek():
                            return True
                    except Exception:
                        pass  # strona właśnie się przeładowuje
                    p.wait_for_timeout(100)
                return False

            tresc = lambda p: p.locator('body').inner_text()
            pamieci = lambda p: p.evaluate('caches.keys()')
            sesja = lambda p: p.evaluate("k => JSON.parse(localStorage.getItem(k))", KLUCZ)
            # Wiadomość wysłana w chwili wymiany workera przepada, więc pytanie ma swój limit.
            wersja = lambda p: p.evaluate("""() => new Promise(ok => {const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data)
                setTimeout(ok, 1000); navigator.serviceWorker.controller.postMessage({type: 'BM_WERSJA'}, [c.port2])})""")
            # Człowiek nie stuka kilkadziesiąt milisekund po wczytaniu ekranu, a wtedy trwa wymiana workera. Co się dzieje, gdy trafi: proba-wymiany.py.
            # Dawnego workera nie odpytujemy w kółko, bo każde pytanie odkłada jego wymianę. Zajęty ustępuje najpóźniej po pół minucie ciszy.
            def wymiana(p, na='przejscie-do-one'):
                p.evaluate("""() => {navigator.serviceWorker.addEventListener('controllerchange', () => {window.wymieniony = true})
                    navigator.serviceWorker.getRegistration().then(r => r.update())}""")
                nastepca = lambda: wersja(p) == na
                return nastepca() or czekaj(p, lambda: p.evaluate('window.wymieniony'), 45000) and nastepca()
            numer = lambda p: p.evaluate("""async () => {const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json()
                const start = new URL(m.start_url, l); return [new URL(m.id ?? start, start.origin).href, new URL(m.scope, l).href]}""")

            # Dzień wcześniej: zalogowana osoba, zainstalowana aplikacja, działa bez sieci, ma zapisany utwór z radia.
            p = karta()
            p.goto(url)
            p.evaluate('([e, h]) => stara.zaloguj(e, h)', [ala['email'], ala['haslo']])
            p.goto(url + '/zawodnik.html')
            expect(p.locator('#kto')).to_have_text('zalogowana')
            krok('stara aplikacja zainstalowana', czekaj(p, lambda: p.evaluate('!!navigator.serviceWorker.controller'), 30000) and any(n.endswith('-static') for n in pamieci(p)))
            stara_wersja, tozsamosc, przed = wersja(p), numer(p), sesja(p)
            p.evaluate("caches.open('biegamy-radio-v1').then(c => c.put('/utwor', new Response('radio')))")
            k.set_offline(True)
            p.reload()
            krok('stara aplikacja działa bez sieci', 'Stara aplikacja' in tresc(p))
            k.set_offline(False)
            p.reload()

            # Trener ma w starej aplikacji sesję z samego hasła, choć włączył już kod.
            r = karta(kt)
            r.goto(url)
            r.evaluate('([e, h]) => stara.zaloguj(e, h)', [trener['email'], trener['haslo']])
            czekaj(r, lambda: r.evaluate('!!navigator.serviceWorker.controller'), 30000)

            # Przełączenie. Ekran, który ktoś miał otwarty, sam przechodzi do One i osoba jest zalogowana.
            przelacz('one')
            p.locator('#notatka').fill('niedokończona notatka')
            # Nikt nie traci tego, co właśnie pisze. Stara aplikacja sama pokaże pasek „Nowa wersja”, a przeładowanie prowadzi do One.
            krok('nowy service worker przejmuje otwarty ekran', wymiana(p))
            krok('otwarty stary ekran nie znika podczas pisania', p.locator('#notatka').input_value() == 'niedokończona notatka')
            p.reload()
            krok('po przeładowaniu jest One', czekaj(p, lambda: 'mój tydzień' in tresc(p).casefold(), 30000), p.url.removeprefix(url))
            krok('bez hasła, na tym samym koncie', sesja(p)['user']['id'] == ala['id'] and p.evaluate("localStorage.getItem('one-konto')") is None)
            krok('sesja odnowiona w dawnym miejscu', sesja(p)['refresh_token'] != przed['refresh_token'])
            krok('zostaje tylko pamięć radia', pamieci(p) == ['biegamy-radio-v1'], str(pamieci(p)))
            krok('ta sama aplikacja na telefonie', numer(p) == tozsamosc, str(tozsamosc[0].removeprefix(url)))

            # Ikona na telefonie otwiera stronę główną. Zakładki i stare powiadomienia prowadzą do dawnych ekranów.
            q = karta()
            q.goto(url)
            krok('ikona otwiera One', czekaj(q, lambda: 'mój tydzień' in tresc(q).casefold(), 30000))
            for adres in ['/zawodnik.html?wpis=1', '/kalendarz.html', '/trener']:
                q.goto(url + adres)
                krok('dawny adres ' + adres + ' prowadzi do One', czekaj(q, lambda: 'mój tydzień' in tresc(q).casefold(), 30000))
            q.goto(url + '/index.html?reset=1')
            krok('link z e-maila o nowym haśle otwiera stronę konta', 'Konto BiegaMy.run' in q.content())
            q.goto(url + '/dla-fabianka.html')
            krok('strona akcji działa dalej', 'Strona akcji' in tresc(q))
            q.goto(url + '/privacy')
            krok('dokumenty działają dalej', 'Polityka' in q.title())
            q.goto(url)
            czekaj(q, lambda: 'mój tydzień' in tresc(q).casefold(), 30000)
            k.set_offline(True)
            try:
                q.reload()
                bez = tresc(q)
            except Exception:
                bez = ''
            krok('bez sieci nie wraca stara strona', 'Stara aplikacja' not in bez)
            k.set_offline(False)

            # Trener wchodzi bez hasła, a rolę z danymi innych osób otwiera kodem.
            r.goto(url + '/genesis#konto')
            krok('trener: następca wchodzi także u niego', wymiana(r))
            krok('trener: bez kodu rola jest zamknięta', czekaj(r, lambda: 'wymaga drugiego składnika' in tresc(r), 30000))
            r.get_by_role('button', name='Podaj albo ustaw kod').click()
            r.get_by_label('Kod z aplikacji').fill(totp(trener['totp']))
            r.get_by_role('button', name='Potwierdź').click()
            krok('trener: kod otwiera rolę bez ponownego logowania', czekaj(r, lambda: 'Wybierz rolę' in tresc(r) and 'wymaga drugiego składnika' not in tresc(r)))
            przelacznik = r.locator('.wiersz').filter(has_text='· Trener').get_by_role('button', name='Przełącz')
            if przelacznik.count():
                przelacznik.click()
            r.get_by_role('button', name='Otwórz One').click()
            krok('trener: widzi swoich zawodników', czekaj(r, lambda: 'Trener' in tresc(r) and 'BiegaMy' in tresc(r), 30000))
            kt.close()

            # Powrót do starej aplikacji tą samą drogą.
            q.close()
            wspolna = sesja(p)
            przelacz('stara')
            p.goto(url + '/zawodnik.html')
            krok('powrót: stara aplikacja i nadal zalogowana', 'Stara aplikacja' in tresc(p) and p.locator('#kto').inner_text() == 'zalogowana')
            krok('powrót: sesja odnawiana przez One działa w starej aplikacji', p.evaluate('stara.odnow()') == ala['id'] and sesja(p)['refresh_token'] != wspolna['refresh_token'])
            krok('powrót: dawny service worker wraca sam', wymiana(p, stara_wersja))
            czekaj(p, lambda: any(n.endswith('-static') for n in pamieci(p)))
            k.set_offline(True)
            p.reload()
            krok('powrót: znowu działa bez sieci', 'Stara aplikacja' in tresc(p))
            k.set_offline(False)
            krok('powrót: utwór z radia został', p.evaluate("caches.match('/utwor').then(r => r?.text())") == 'radio')
            p.goto(url + '/genesis')
            krok('powrót: adres One prowadzi na początek', czekaj(p, lambda: 'Stara aplikacja' in tresc(p)))

            # Drugie przejście. Wylogowanie w One kończy też sesję starej aplikacji na tym telefonie.
            przelacz('one')
            p.goto(url)
            czekaj(p, lambda: 'mój tydzień' in tresc(p).casefold(), 30000)
            krok('drugie przejście: następca wchodzi znowu', wymiana(p))
            p.goto(url + '/genesis#konto')
            p.get_by_role('button', name='Wyloguj', exact=True).click()
            krok('wylogowanie czyści telefon', czekaj(p, lambda: p.evaluate('k => localStorage.getItem(k)', KLUCZ) is None))
            p.goto(url)
            krok('po wylogowaniu One prosi o logowanie', czekaj(p, lambda: 'Zaloguj się' in tresc(p)))
            p.goto(url + '/genesis')
            for napis, adres in (('Nie pamiętasz hasła?', '/index.html'), ('Nie masz konta?', '/index.html#dolacz')):
                krok(napis + ' prowadzi na stronę konta', p.get_by_role('link', name=napis).get_attribute('href') == url + adres)
            p.get_by_role('link', name='Nie masz konta?').click()
            krok('strona konta działa w trybie One', czekaj(p, lambda: 'Konto BiegaMy.run' in tresc(p)))
            krok('obce żądania i błędy strony: brak', not obce and not bledy, str((obce + bledy)[:3]) if obce or bledy else '')
            b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=30)
print('PRZEJŚCIE NA TELEFONIE', sum(wyniki), 'z', len(wyniki))
sys.exit(0 if wyniki and all(wyniki) else 1)
