"""One na telefonie bez internetu, w prawdziwym Chromium przez HTTPS za Caddy: strona zapasowa, plan na życzenie, przerwa serwera, inne
wydanie i wyłącznik. Dane syntetyczne, próbny wydawca logowania. Zasady: one/convergence/PWA.md."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import base64, hashlib, hmac, json, os, struct, time

zrzuty = os.environ.get('BM_ZRZUTY')
bledy, obce = [], []
PLAN = 'one-plan-bez-internetu'
UWAGA = 'Słowa z opisu treningu'
# Samoczynny powrót działa najwyżej raz na minutę. Próba nie czeka na tę minutę, tylko raz sprawdza, że obowiązuje.
ZAPOMNIJ = "['one-wrocil', 'one-powrot-sieci'].forEach(k => sessionStorage.removeItem(k))"

def totp(sekret):
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def zakladka(p, nazwa):
    p.locator('#zakladki').get_by_role('button', name=nazwa, exact=True).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(nazwa)
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def one(p):
    expect(p.locator('main')).to_contain_text('Mój tydzień', timeout=30000)
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

def konto(p):
    p.goto(url + '/genesis#konto')
    expect(p.locator('#widok')).to_contain_text('One na tym urządzeniu', timeout=20000)

def foto(p, nazwa):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / ('offline-' + nazwa + '.png')), full_page=True)

def pamiec(p):
    return p.evaluate("""async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async n =>
        [n, (await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname)])))""")

def czekaj(p, warunek, ms=15000):
    for _ in range(ms // 100):
        try:
            if warunek():
                return True
        except Exception:
            pass  # strona właśnie się przeładowuje
        p.wait_for_timeout(100)
    return False

with Popen(['node', '--no-warnings', 'strona-https.mjs'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('https://localhost:'), url
        opis = json.loads(serwer.stdout.readline())
        wydawca, wiola = opis['wydawca'].removesuffix('/auth/v1'), opis['osoby'][0]

        def polecenie(slowo):
            serwer.stdin.write(slowo + '\n')
            serwer.stdin.flush()
            assert serwer.stdout.readline().strip() == 'gotowe', slowo

        with sync_playwright() as pw:
            # Certyfikat wystawia lokalny urząd Caddy. Bez tej flagi przeglądarka nie zarejestruje pracownika.
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None, args=['--ignore-certificate-errors'])
            k = b.new_context(ignore_https_errors=True, viewport={'width': 390, 'height': 844})
            k.on('request', lambda r: obce.append(r.url) if not r.url.startswith((url + '/', wydawca + '/', 'data:', 'blob:')) else None)
            p = k.new_page()
            p.on('pageerror', lambda e: bledy.append(str(e)))

            # Pierwsze wejście. Osoba zaznacza „Zapamiętaj mnie”, zakłada organizację i jest w niej też zawodniczką.
            p.goto(url + '/genesis')
            p.get_by_label('E-mail').fill(wiola['email'])
            p.get_by_label('Hasło').fill(wiola['haslo'])
            p.get_by_label('Kod z aplikacji').fill(totp(wiola['totp']))
            p.get_by_label('Zapamiętaj mnie na tym urządzeniu').check()
            klik(p, 'Zaloguj się')
            klik(p, 'Utwórz profil One')
            zakladka(p, 'Nowa organizacja')
            p.get_by_label('Rodzaj').select_option('trener')
            p.get_by_label('Identyfikator').fill('las')
            p.get_by_label('Nazwa').fill('Biegi Las')
            klik(p, 'Załóż')
            zakladka(p, 'Członkowie')
            p.get_by_label('Dodatkowa rola').select_option('zawodnik')
            klik(p, 'Nadaj rolę')
            zakladka(p, 'Konto')
            p.locator('.wiersz', has_text='Zawodnik').get_by_role('button', name='Przełącz').first.click()
            expect(p.locator('#kto')).to_contain_text('Zawodnik ·')

            # Pracownik zna tylko stronę zapasową. Plan jest wyłączony, dopóki osoba sama go nie włączy.
            assert czekaj(p, lambda: p.evaluate('!!navigator.serviceWorker.controller')), 'pracownik nie przejął strony'
            ZAPASOWE = ['/bez-internetu', '/zapas/ikona.png', '/zapas/plan.mjs', '/zapas/strona.css', '/zapas/strona.mjs']
            assert [sorted(v) for v in pamiec(p).values()] == [sorted(ZAPASOWE)], pamiec(p)
            assert p.evaluate('k => localStorage.getItem(k)', PLAN) is None
            klik(p, 'Sprawdź, czy jest nowsze')
            expect(p.locator('#komunikat')).to_have_text('To jest najnowsze wydanie.')
            klik(p, 'Włącz plan bez internetu')
            expect(p.locator('#widok')).to_contain_text('Usuń plan z tego urządzenia')
            foto(p, 'moje-konto')

            # Własny trening na dziś, z opisem. Opis ma nie trafić na urządzenie.
            p.get_by_role('button', name='Otwórz One').click()
            one(p)
            p.get_by_role('button', name='Plan i wykonanie', exact=True).first.click()
            nowy = p.locator('details').filter(has_text='Zaplanuj własny trening').last
            nowy.locator('summary').first.click()
            nowy.get_by_label('Dystans w km').fill('8')
            nowy.get_by_label('Opis (opcjonalny)').fill(UWAGA)
            nowy.get_by_role('button', name='Dodaj do planu').click()
            expect(p.locator('main')).to_contain_text('Dodano własny trening.', timeout=15000) if p.locator('main').get_by_text('Dodano własny trening.').count() else p.wait_for_timeout(800)
            p.evaluate("k => {const w = JSON.parse(localStorage.getItem(k)); if (w.plan) {w.plan.zapisano -= 120000; localStorage.setItem(k, JSON.stringify(w))}}", PLAN)
            p.reload()
            one(p)
            assert czekaj(p, lambda: '8 km' in (p.evaluate('k => localStorage.getItem(k)', PLAN) or '')), 'plan nie trafił na urządzenie'
            zapis = p.evaluate('k => localStorage.getItem(k)', PLAN)
            assert UWAGA not in zapis and 'Wiola' not in zapis, 'na urządzeniu jest coś więcej niż plan'

            # Bez sieci ten sam adres pokazuje stronę zapasową z planem. Po powrocie sieci One otwiera się samo, bez hasła.
            k.set_offline(True)
            p.reload()
            expect(p.locator('#tytul')).to_have_text('Nie masz teraz połączenia', timeout=15000)
            expect(p.locator('#plan')).to_contain_text('Twój plan · Biegi Las')
            dzis = p.locator('.dzis')
            expect(dzis).to_contain_text('Dziś · ')
            expect(dzis).to_contain_text('Spokojny bieg · 8 km')
            expect(dzis).to_contain_text('Opis treningu zobaczysz po połączeniu.')
            expect(p.locator('.dzien')).to_have_count(2)
            expect(p.locator('.dzien').last).to_contain_text('· bez planu')
            foto(p, 'bez-sieci')
            p.get_by_role('button', name='Spróbuj ponownie').click()
            expect(p.locator('#stan')).to_have_text('Nadal bez połączenia. Spróbuję sam, gdy sieć wróci.', timeout=15000)
            q = k.new_page()
            q.goto(url + '/genesis')
            expect(q.locator('#tytul')).to_have_text('Nie masz teraz połączenia')
            q.close()
            assert [sorted(v) for v in pamiec(p).values()] == [sorted(ZAPASOWE)], 'odwiedzony ekran trafił do pamięci'
            k.set_offline(False)
            one(p)

            # Serwer stoi, a sieć jest. Osoba widzi, że to przerwa w One, i wraca bez jej udziału.
            polecenie('przerwa')
            p.reload()
            expect(p.locator('#tytul')).to_have_text('One ma teraz krótką przerwę', timeout=15000)
            expect(p.locator('#plan')).to_contain_text('Spokojny bieg · 8 km')
            foto(p, 'przerwa')
            p.evaluate(ZAPOMNIJ)
            polecenie('start')
            one(p)

            # Połączenie jest, ale nic nie odpowiada. Po ośmiu sekundach osoba dostaje stronę zapasową razem z planem, a nie biały ekran.
            polecenie('cisza')
            poczatek = time.monotonic()
            p.reload(wait_until='commit', timeout=30000)
            expect(p.locator('#plan')).to_contain_text('Spokojny bieg · 8 km', timeout=5000)
            assert 7.5 < time.monotonic() - poczatek < 14, time.monotonic() - poczatek
            assert p.evaluate("getComputedStyle(document.querySelector('.marka')).textTransform") == 'uppercase', 'strona zapasowa bez stylów'
            polecenie('start')
            # Sama wraca najwyżej raz na minutę, więc po niedawnym powrocie czeka na człowieka.
            expect(p.get_by_role('button', name='Otwórz One')).to_be_visible(timeout=40000)
            p.get_by_role('button', name='Otwórz One').click()
            one(p)

            # Serwer wstał od nowa, a osoba miała otwarte One. Sesja One znikła, zapamiętane logowanie nie, więc ekran wraca sam.
            for przerwa in (0, 7000):
                p.evaluate(ZAPOMNIJ)
                p.evaluate('window.dawna = true')
                polecenie('przerwa')
                p.wait_for_timeout(przerwa)
                polecenie('start')
                assert czekaj(p, lambda: not p.evaluate('window.dawna'), 60000), 'One nie wróciło samo po przerwie ' + str(przerwa)
                one(p)
                expect(p.locator('main')).not_to_contain_text('Zaloguj się')

            # Nowy start serwera zauważa raz nasłuch zmian, a raz zwykła kontrola dostępu co dwie sekundy. Powrót nie może zależeć od tego, które z nich było szybsze.
            p.route('**/v1', lambda r: r.abort() if '"obserwuj"' in (r.request.post_data or '') else r.continue_())
            p.evaluate(ZAPOMNIJ)
            p.evaluate('window.dawna = true')
            polecenie('start')
            assert czekaj(p, lambda: not p.evaluate('window.dawna'), 30000), 'One nie wróciło samo, gdy nowy start zauważyła kontrola'
            p.unroute('**/v1')
            one(p)

            # Na serwerze staje inne wydanie, tutaj z wyłączoną stroną zapasową. Otwarty ekran mówi o nim, ale sam się nie przeładowuje.
            konto(p)
            numer = "document.querySelector('meta[name=one-wydanie]').content"
            przed = p.evaluate(numer)
            polecenie('bez-zapasu')
            p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(p.locator('#one-nowe')).to_contain_text('Jest nowa wersja One.', timeout=15000)
            assert p.evaluate(numer) == przed
            foto(p, 'nowa-wersja')
            p.locator('#one-nowe').get_by_role('button', name='Odśwież').click()
            expect(p.locator('#widok')).to_contain_text('One na tym urządzeniu', timeout=20000)
            assert p.evaluate(numer) != przed
            czysto = lambda: p.evaluate("""async k => [(await navigator.serviceWorker.getRegistrations()).length, (await caches.keys()).length, localStorage.getItem(k)]""", PLAN) == [0, 0, None]
            assert czekaj(p, czysto), 'wyłącznik zostawił pracownika, pamięć albo plan'
            expect(p.locator('#widok')).not_to_contain_text('Plan bez internetu')

            # Strona zapasowa wraca z następnym wydaniem. Wylogowanie zabiera plan z urządzenia.
            polecenie('start')
            p.goto(url)
            one(p)
            konto(p)
            assert czekaj(p, lambda: p.evaluate('!!navigator.serviceWorker.controller'))
            klik(p, 'Włącz plan bez internetu')
            p.get_by_role('button', name='Otwórz One').click()
            one(p)
            assert czekaj(p, lambda: '8 km' in (p.evaluate('k => localStorage.getItem(k)', PLAN) or ''))
            konto(p)
            klik(p, 'Wyloguj')
            assert czekaj(p, lambda: p.evaluate('k => localStorage.getItem(k)', PLAN) is None), 'plan został po wylogowaniu'
            k.set_offline(True)
            p.reload()
            expect(p.locator('#tytul')).to_have_text('Nie masz teraz połączenia', timeout=15000)
            expect(p.locator('#plan')).to_be_hidden()
            foto(p, 'po-wylogowaniu')
            p.evaluate(ZAPOMNIJ)
            k.set_offline(False)
            expect(p.locator('#widok')).to_contain_text('E-mail', timeout=30000)
            b.close()
        assert not obce, 'żądania poza komputer: ' + ', '.join(sorted(set(obce)))
        assert not bledy, 'błędy strony: ' + ' | '.join(dict.fromkeys(bledy))
        print('OK: strona zapasowa, plan na życzenie, przerwa serwera, wiadomość o nowym wydaniu, wyłącznik i wylogowanie')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=30)
