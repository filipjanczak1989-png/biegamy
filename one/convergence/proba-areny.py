"""Arena na wspólnym wydaniu: trener zakłada pokój, dwie osoby startują z telefonów, jedna biegnie w World, wszyscy widzą to samo.
Nikt nie widzi nazwisk, wycofany udział znika, zamknięty pokój mówi o tym wprost, a dziennik biegów się nie zmienia."""
import os, subprocess, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

bledy = []


def strona(browser, url, konto, szer, rola=None):
    p = browser.new_context(viewport={'width': szer, 'height': 860}).new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else (bledy.append(r.request.url), r.abort()))
    p.set_default_timeout(12000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=konto).click()
    expect(p.locator('[inert]')).to_have_count(0)
    if rola:
        p.locator('header select').select_option(label=rola)
        expect(p.locator('[inert]')).to_have_count(0)
    return p


def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()


def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        Path(os.environ['BM_ZRZUTY']).mkdir(parents=True, exist_ok=True)
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / ('arena-' + nazwa + '.png')), full_page=True)


with subprocess.Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=Path(__file__).parent, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as serwer, sync_playwright() as pw:
    url = serwer.stdout.readline().strip()
    serwer.stdout.readline()
    b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
    try:
        trener = strona(b, url, 'Studio • trzy role', 1100, 'BiegaMy Studio / Trener')
        ala = strona(b, url, 'Zawodnik 02', 412)
        ola = strona(b, url, 'Studio • trzy role', 412, 'BiegaMy Studio / Zawodnik')
        for p in (trener, ala, ola):
            klik(p, 'Arena')
            expect(p.get_by_role('heading', name='Arena · 800 m')).to_be_visible()
        # Zły kod to zdanie na ekranie, a nie wyrzucenie z Areny.
        ala.get_by_label('Kod pokoju').fill('nie-ma-takiego')
        klik(ala, 'Zgadzam się i startuję')
        expect(ala.get_by_text('Nie ma teraz takiego pokoju. Sprawdź kod.')).to_be_visible()
        expect(ala.get_by_label('Kod pokoju')).to_be_visible()
        trener.get_by_label('Rodzaj pokoju').select_option('bieg')
        klik(trener, 'Utwórz pokój')
        expect(trener.get_by_role('heading', name='Zapisy otwarte')).to_be_visible()
        kod = trener.get_by_label('Kod pokoju').input_value()
        assert re.fullmatch('[0-9a-f]{20}', kod), kod
        for p in (ala, ola):
            p.get_by_label('Kod pokoju').fill(kod)
            klik(p, 'Zgadzam się i startuję')
            expect(p.locator('.arena3')).to_contain_text('· Ty')
        # Każdy widzi oba tory i nikt nie widzi, kto na nich stoi.
        for p in (trener, ala, ola):
            tab = p.locator('.arena3')
            expect(tab.locator('progress')).to_have_count(2, timeout=8000)
            t = tab.inner_text()
            assert 'S1 / Tor 1' in t and 'S1 / Tor 2' in t and 'Zawodnik' not in t and 'trzy role' not in t, t
        klik(trener, 'Rozgrzewka')
        expect(ala.get_by_text('Wspólna rozgrzewka · bez naliczania')).to_be_visible(timeout=8000)
        foto(trener, 'zapisy')
        klik(trener, 'Start za 5 sekund')
        # Bieg w World: metry z gry idą do pokoju, a trener i druga osoba widzą je u siebie.
        klik(ala, 'Do World')
        f = ala.frame_locator('iframe[title=World]')
        expect(f.locator('#start')).to_be_enabled(timeout=40000)
        expect(f.locator('#szlak')).to_be_disabled()
        if not f.locator('#konfiguracja').evaluate('e=>e.open'): f.locator('#konfiguracja > summary').click()
        f.locator('#grafika').select_option('Potato')
        for _ in range(40):
            f.locator('#start').click()
            if f.locator('#hud').is_visible():
                break
            ala.wait_for_timeout(400)
        expect(f.locator('#hud')).to_be_visible()
        f.locator('#kadencja').fill('190')
        metry = lambda p: [int(x) for x in re.findall(r'Tor \d+ · symulacja(?: · Ty)? · (\d+) m', p.locator('.arena3').inner_text())]
        for _ in range(60):
            if max(metry(trener) or [0]) >= 30:
                break
            trener.wait_for_timeout(500)
        assert max(metry(trener)) >= 30, metry(trener)
        gra = int(f.locator('#metry').inner_text().split()[0])
        assert max(metry(trener)) <= gra
        ola.wait_for_timeout(2600)
        assert max(metry(ola)) >= 30 and min(metry(ola)) == 0, metry(ola)
        klik(ola, 'Dopinguj')
        expect(trener.locator('.arena3')).to_contain_text('Brawo!', timeout=6000)
        foto(trener, 'bieg')
        foto(ala, 'world')
        # Kto nie biegnie, nie blokuje innych: po dwudziestu sekundach ciszy gospodarz może odłączyć tor.
        odlacz = trener.get_by_role('button', name='Odłącz tor 2', exact=True)
        expect(odlacz).to_be_visible(timeout=30000)
        odlacz.click()
        expect(trener.locator('.arena3 progress')).to_have_count(1)
        expect(ola.locator('.arena3 progress')).to_have_count(1, timeout=8000)
        expect(ola.get_by_text('· Ty')).to_have_count(0)
        # Zamknięcie pokoju widać u wszystkich od razu i nikt nie pyta serwera w kółko.
        klik(trener, 'Zamknij pokój')
        expect(ola.get_by_text('Ten pokój jest już zamknięty. Poproś o nowy kod.')).to_be_visible(timeout=8000)
        foto(ola, 'zamkniety')
        klik(ala, 'Wróć do tygodnia')
        expect(ala.locator('[inert]')).to_have_count(0)
        klik(ala, 'Dziennik')
        expect(ala.locator('[inert]')).to_have_count(0)
        assert 'Arena' not in ala.locator('main').inner_text()
        assert not bledy, bledy
        print('Arena: wspólny pokój, %d m z World u trenera i u drugiej osoby, doping, odłączony tor i zamknięcie' % max(gra, 30))
    finally:
        b.close()
        serwer.stdin.close()
