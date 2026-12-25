"""Publiczna strona BiegaMy i droga nowej osoby, w prawdziwym Chromium. Najpierw wszystkie strony na pięciu szerokościach, potem pełny obieg:
trener wybiera cel na stronie „Zacznij”, loguje się i zakłada organizację, a zawodnik z celem 10 km przyjmuje zaproszenie i widzi go w One.
Wydawca logowania jest próbny i lokalny. Obce żądanie, błąd skryptu i przewijanie w bok kończą próbę błędem."""
import base64, hashlib, hmac, json, os, re, struct, time
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

SZEROKOSCI = {360: 780, 390: 844, 768: 1024, 1080: 900, 1920: 1080}
STRONY = ['witaj', 'o-biegamy', 'dla-zawodnikow', 'dla-trenerow', 'dla-klubow', 'trenerzy', 'trenerzy/filip', 'trenerzy/kasia', 'czeslaw', 'world', 'miasto-dobra', 'aktualnosci', 'pomoc', 'kontakt', 'zacznij', 'powitanie']
bledy = []

def totp(sekret):
    h = hmac.new(base64.b32decode(sekret), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
    i = h[-1] & 15
    return str((struct.unpack('>I', h[i:i + 4])[0] & 0x7fffffff) % 1000000).zfill(6)

def karta(szer):
    k = b.new_context(viewport={'width': szer, 'height': SZEROKOSCI[szer]}, reduced_motion='reduce')
    def trasa(r):
        if r.request.url.startswith((url + '/', wydawca + '/')):
            return r.continue_()
        bledy.append('obce ' + r.request.url)
        r.abort()
    k.route('**/*', trasa)
    p = k.new_page()
    p.set_default_timeout(12000)
    # Odmowa z /v1 jest tu zwykłą odpowiedzią: brak sesji przed logowaniem i rola, która czeka na kod z telefonu.
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url) if r.status >= 400 and not (r.status in (401, 403) and r.url == url + '/v1') else None)
    return p

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa.replace('/', '-') + '.png')), full_page=True)

def strony():
    for szer in SZEROKOSCI:
        p = karta(szer)
        for n in STRONY:
            p.goto(url + '/' + n)
            expect(p.locator('h1')).to_have_count(1)
            zle = p.evaluate("""async () => {
                for (const i of document.images) i.loading = 'eager'
                await Promise.all([...document.images].map(i => i.decode().catch(() => {})))
                await document.fonts.ready
                const zle = []
                if (document.documentElement.scrollWidth > innerWidth) zle.push('przewijanie w bok')
                for (const i of document.images) if (!i.naturalWidth) zle.push('brak obrazu ' + i.src)
                for (const a of document.querySelectorAll('.guzik,nav a,summary,.opcje a')) {
                    const r = a.getBoundingClientRect()
                    if (r.width && r.height < 40) zle.push('mały cel dotyku ' + a.textContent.trim() + ' ' + Math.round(r.height))
                }
                return zle
            }""")
            assert not zle, (n, szer, zle)
            if szer in (390, 1080):
                foto(p, 'publiczna-' + n + '-' + str(szer))
        p.goto(url + '/witaj')
        # Skrót do treści jest pierwszy na klawiaturze, a menu na telefonie działa bez skryptów.
        p.keyboard.press('Tab')
        expect(p.locator('.przeskocz')).to_be_focused()
        # O tym, od jakiej szerokości menu jest rozwinięte, decyduje wygląd. Na telefonie i na szerokim ekranie nie ma wyboru.
        waskie = p.locator('.waska summary').is_visible()
        assert waskie == (szer < 1060) or 1060 <= szer < 1300, szer
        if waskie:
            p.locator('.waska summary').click()
            p.get_by_role('navigation', name='Menu na telefonie').get_by_role('link', name='Miasto Dobra').click()
        else:
            p.get_by_role('navigation', name='Główna').get_by_role('link', name='Miasto Dobra').click()
        expect(p).to_have_url(url + '/miasto-dobra')
        p.context.close()

def spokoj(p):
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=15000)

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    spokoj(p)

def zakladka(p, nazwa):
    p.locator('#zakladki').get_by_role('button', name=re.compile('^' + nazwa + r'( \(\d+\))?$')).click()
    spokoj(p)

def teraz(p, tekst):
    expect(p.locator('.droga [aria-current=step]')).to_contain_text(tekst)

def bez_przewijania(p):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), p.url

def wejscie(p, wybor, o, kod):
    p.goto(url + '/witaj')
    p.locator('header').get_by_role('link', name='Zacznij', exact=True).click()
    p.locator('.opcje').get_by_role('link', name=re.compile('^' + wybor)).click()
    expect(p.locator('.droga')).to_be_visible(timeout=15000)
    assert p.url == url + '/genesis', p.url
    teraz(p, 'Zaloguj się')
    bez_przewijania(p)
    p.get_by_label('E-mail').fill(o['email'])
    p.get_by_label('Hasło').fill(o['haslo'])
    klik(p, 'Zaloguj się')
    p.get_by_label('Kod zaproszenia').fill(kod)
    p.get_by_label('Akceptuję regulamin Bety').check()
    klik(p, 'Utwórz profil One')
    klik(p, 'Pomiń, dalej bez zgód')
    zakladka(p, 'Konto')
    return re.search(r'Konto (k\w+)', p.locator('#widok').inner_text()).group(1)

def nowe_osoby(trener, zawodnik, kod_t, kod_z):
    t = karta(1080)
    wejscie(t, 'Prowadzę zawodników', trener, kod_t)
    teraz(t, 'Załóż organizację')
    foto(t, 'start-trener')
    klik(t, 'Załóż organizację')
    expect(t.get_by_label('Rodzaj')).to_have_value('trener')
    t.get_by_label('Identyfikator').fill('zespol-probny')
    t.get_by_label('Nazwa').fill('Zespół Próbny')
    klik(t, 'Załóż')
    zakladka(t, 'Konto')
    teraz(t, 'Ustaw kod z aplikacji')
    klik(t, 'Ustaw kod')
    t.get_by_role('button', name='Dodaj urządzenie').click()
    sekret = t.locator('.mfa-klucz').inner_text()
    t.get_by_label('Kod z aplikacji (6 cyfr)').fill(totp(sekret))
    t.get_by_role('button', name='Potwierdź').click()
    expect(t.locator('.mfa-wiersz')).to_have_count(1)
    zakladka(t, 'Konto')
    expect(t.locator('.droga')).to_have_count(0)

    a = karta(390)
    nr = wejscie(a, 'Przebiec 5 lub 10 km', zawodnik, kod_z)
    teraz(a, 'Przyjmij zaproszenie')
    foto(a, 'start-zawodnik')
    # Wybór celu niczego nie nadaje: bez zaproszenia nie ma roli ani wejścia do One.
    assert a.get_by_role('button', name='Otwórz One').count() == 0
    zakladka(t, 'Zaproszenia organizacji')
    t.get_by_label('Identyfikator konta').fill(nr)
    t.get_by_label('Rola w organizacji').select_option('zawodnik')
    klik(t, 'Wyślij zaproszenie')
    klik(a, 'Zobacz zaproszenia')
    klik(a, 'Przyjmij')
    a.get_by_role('button', name='Otwórz One').click()
    expect(a.locator('main')).to_contain_text('Mój tydzień', timeout=15000)
    expect(a.locator('main')).to_contain_text('Pierwsze kroki · Przebiec 5 lub 10 km')
    foto(a, 'start-pierwszy-ekran')
    a.locator('main').get_by_role('button', name='Profil sportowy', exact=True).first.click()
    a.get_by_text('Wypełnij profil').click()
    expect(a.locator('main')).to_contain_text('Podpowiadamy cel wybrany na starcie: Przebiec 5 lub 10 km.')
    expect(a.get_by_label('Mój cel')).to_have_value('Pierwszy start')
    expect(a.get_by_label('Główny dystans')).to_have_value('10 km')
    bez_przewijania(a)

def powrot():
    p = karta(390)
    p.goto(url + '/powitanie')
    p.locator('main').get_by_role('link', name='Zaloguj się do One').first.click()
    expect(p.locator('.droga')).to_contain_text('Wrócić z kontem BiegaMy.run', timeout=15000)
    expect(p.locator('.droga')).to_contain_text('E-mail i hasło zostają te same.')
    foto(p, 'start-powrot')
    # Obcy wybór w adresie niczego nie zmienia.
    q = karta(390)
    q.goto(url + '/genesis#start=trener/%3Cimg%3E')
    spokoj(q)
    expect(q.locator('.droga')).to_have_count(0)

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--konta', '--beta', '--regulamin'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        opis = json.loads(serwer.stdout.readline())
        wydawca = opis['wydawca'].removesuffix('/auth/v1')
        ania, ela, piotr, wiola = opis['konta']
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            try:
                czesci = os.getenv('BM_CZESCI', 'strony,osoby').split(',')
                if 'strony' in czesci:
                    strony()
                if 'osoby' in czesci:
                    nowe_osoby(ela, ania, opis['zaproszenia'][0], opis['zaproszenia'][1])
                    powrot()
                assert not bledy, bledy
                print('OK ·', ' · '.join({'strony': str(len(STRONY)) + ' stron publicznych na ' + ', '.join(map(str, SZEROKOSCI)) + ' px', 'osoby': 'wybór celu i roli, pierwsze wejście trenera i zawodnika, powrót'}[c] for c in czesci))
            except BaseException:
                for p in [p for c in b.contexts for p in c.pages]:
                    print('-----', p.url, p.locator('body').inner_text()[:700])
                print(bledy)
                raise
            finally:
                b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
