"""One w Chromium przez prawdziwe HTTPS, za Caddy z konfiguracją z repozytorium. Pozostałe próby chodzą po http://127.0.0.1 i nie
zobaczą błędu, który istnieje dopiero za pośrednikiem. Tak umknęły Kalendarz i World: ich polityka bezpieczeństwa wymieniała adres
lokalny, więc na serwerze przeglądarka zablokowałaby ich skrypty. Dane syntetyczne, próbny wydawca logowania."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import base64, hashlib, hmac, json, os, re, struct, time

zrzuty = os.environ.get('BM_ZRZUTY')
bledy, obce = [], []

def totp(sekret):
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def spodziewany(m):
    # Kalendarz pochodzi z BiegaMy.run i jest tylko do czytania: jego wbudowane przyciski i style mają zostać zablokowane.
    # Wiesław Next prosi o fokus w ramce, której przeglądarka go nie daje.
    skad = m.location.get('url', '')
    return skad.endswith('/tydzien.js') and ('inline event handler' in m.text or 'inline style' in m.text) or skad.endswith('/next.html') and 'focus-without-user-activation' in m.text

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def zakladka(p, nazwa):
    p.locator('#zakladki').get_by_role('button', name=nazwa, exact=True).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(nazwa)
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def one(p):
    expect(p.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

with Popen(['node', '--no-warnings', 'strona-https.mjs'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('https://localhost:'), url
        opis = json.loads(serwer.stdout.readline())
        wydawca, wiola = opis['wydawca'].removesuffix('/auth/v1'), opis['osoby'][0]
        with sync_playwright() as pw:
            # Pracownik ze stroną zapasową nie zarejestruje się przy certyfikacie, którego przeglądarka nie zna. Flaga dotyczy tylko tej próby.
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None, args=['--ignore-certificate-errors'])
            # Certyfikat wystawia lokalny urząd Caddy. Jego sprawdzanie ma osobny krok w proba.mjs.
            k = b.new_context(ignore_https_errors=True, viewport={'width': 390, 'height': 844})
            def trasa(route):
                if route.request.url.startswith((url + '/', wydawca + '/')):
                    return route.continue_()
                obce.append(route.request.url)
                route.abort()
            k.route('**/*', trasa)
            p = k.new_page()
            # Pierwsze logowanie konta bez profilu One to celowe 401.
            p.on('console', lambda m: bledy.append(m.location.get('url', '')[len(url):] + ' ' + m.text[:220]) if m.type == 'error' and not spodziewany(m) and 'status of 401' not in m.text else None)
            p.on('pageerror', lambda e: bledy.append(str(e)))
            p.goto(url + '/')
            p.get_by_role('link', name='Zaloguj się').click()
            p.get_by_label('E-mail').fill(wiola['email'])
            p.get_by_label('Hasło').fill(wiola['haslo'])
            p.get_by_label('Kod z aplikacji').fill(totp(wiola['totp']))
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
            p.get_by_role('button', name='Otwórz One').click()
            one(p)
            for nazwa, dowod in [('Kalendarz', 'Wolny dzień.'), ('World', 'Trzymaj W lub ↑, puść, by zwolnić.')]:
                p.get_by_role('button', name=nazwa, exact=True).click()
                tresc = p.locator('main') if nazwa == 'Kalendarz' else p.frame_locator('main iframe').locator('body')
                if nazwa == 'World':
                    # Domyślnie działa symulator. Instrukcja klawiatury należy do napędu klawiaturowego.
                    gra = p.frame_locator('main iframe')
                    expect(gra.locator('#info')).to_contain_text('Symulacja bez sprzętu', timeout=20000)
                    gra.locator('#konfiguracja > summary').click()
                    gra.locator('#naped').select_option('klawisze')
                expect(tresc).to_contain_text(dowod, timeout=20000)
                if nazwa == 'Kalendarz':
                    # Zawodnik nie ma jeszcze planu. Pusty dzień nie może udawać zaleconego odpoczynku.
                    expect(tresc).not_to_contain_text(re.compile('odpoczynek', re.I))
                if zrzuty:
                    p.screenshot(path=str(Path(zrzuty) / ('https-' + nazwa.replace(' ', '-') + '.png')))
                p.reload()
                one(p)
            # Hosting podaje podstawowe One: opcjonalnego Wiesława nie ma na ekranach.
            assert p.get_by_role('button', name=re.compile('Wiesław')).count() == 0
            c = k.new_cdp_session(p)
            m = c.send('Page.getAppManifest')
            assert m['errors'] == [] and json.loads(m['data'])['name'] == 'BiegaMy One', m
            p.get_by_role('link', name='Moje konto').click()
            expect(p.locator('#kto')).to_have_text('Wiola Właścicielka · Zawodnik · Biegi Las', timeout=15000)
            b.close()
        assert not obce, 'żądania poza komputer: ' + ', '.join(sorted(set(obce)))
        assert not bledy, 'błędy strony: ' + ' | '.join(dict.fromkeys(bledy))
        print('OK: przez HTTPS działa logowanie, One, Kalendarz, World, Wiesław Next, instalacja i powrót do konta')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=30)
