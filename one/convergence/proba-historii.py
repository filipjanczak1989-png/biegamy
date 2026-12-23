"""Pierwsze wejście do One po przejściu z BiegaMy.run, w prawdziwym Chromium: to samo hasło, jedno pytanie o trenera, dawne treningi, plany
i rozmowy do czytania. Baza BiegaMy.run jest syntetyczna, wydawca logowania próbny. Każde żądanie poza dwa lokalne adresy jest błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import json, os

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy = [], []
SMIECI = ['undefined', 'null', 'NaN', '[object', 'TAJNE', 'Invalid']

with Popen(['node', '--no-warnings', 'one/migracja/serwer-probny.mjs'], cwd=Path(__file__).parent.parent.parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        opis = json.loads(serwer.stdout.readline())
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)

            def wejdz(kto, szer=1100):
                k = b.new_context(viewport={'width': szer, 'height': 900})
                def trasa(r):
                    if r.request.url.startswith((url + '/', opis['wydawca'])):
                        return r.continue_()
                    obce.append(r.request.url)
                    r.abort()
                k.route('**/*', trasa)
                p = k.new_page()
                p.on('pageerror', lambda e: bledy.append(str(e)))
                p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' else None)
                p.goto(url + '/genesis')
                p.get_by_label('E-mail').fill(opis['konta'][kto]['email'])
                p.get_by_label('Hasło').fill(opis['konta'][kto]['haslo'])
                klik(p, 'Zaloguj się')
                expect(p.locator('#zakladki')).to_contain_text('Historia BiegaMy.run', timeout=15000)
                return p

            def klik(p, nazwa):
                p.get_by_role('button', name=nazwa, exact=True).first.click()
                expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=20000)

            def czysto(p):
                t = p.locator('body').inner_text()
                assert not [x for x in SMIECI if x in t], [x for x in SMIECI if x in t]
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')

            def foto(p, nazwa):
                if zrzuty:
                    p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)

            pytanie = lambda p: p.get_by_text('Jedno pytanie, zanim zobaczysz swoje treningi')

            # Ala prosiła w BiegaMy.run o tego trenera, więc nikt jej o nic nie pyta.
            ala = wejdz('ala')
            assert pytanie(ala).count() == 0
            klik(ala, 'Historia BiegaMy.run')
            wiersze = ala.locator('#widok li')
            expect(wiersze.first).to_be_visible()
            ile = wiersze.count()
            assert ile == 30, ile
            assert ala.get_by_text('w dzienniku', exact=True).count() > 20
            foto(ala, 'historia-treningi')
            klik(ala, 'Pokaż starsze')
            assert wiersze.count() > ile
            rodzaje = ala.locator('#widok select option').all_text_contents()
            assert len(rodzaje) >= 8, rodzaje
            for r in rodzaje:
                ala.locator('#widok select').select_option(label=r)
                ala.wait_for_timeout(250)
                assert wiersze.count() > 0, r
                czysto(ala)
            foto(ala, 'historia-ostatni-rodzaj')
            klik(ala, 'Zgody')
            czysto(ala)

            # Bartka do trenera przypisał trener. Dopóki Bartek nie odpowie, jego biegi czekają.
            bartek = wejdz('bartek', 390)
            expect(pytanie(bartek)).to_be_visible()
            foto(bartek, 'historia-pytanie-telefon')
            klik(bartek, 'Nie, tylko ja')
            expect(bartek.locator('#komunikat')).to_contain_text('trener ich nie widzi')
            assert pytanie(bartek).count() == 0
            klik(bartek, 'Historia BiegaMy.run')
            assert bartek.get_by_text('w dzienniku', exact=True).count() > 5
            assert bartek.get_by_text('dlatego nie ma go w dzienniku One').count() > 0, 'powód braku w dzienniku'
            czysto(bartek)
            foto(bartek, 'historia-telefon')

            zwykla = wejdz('zwykla')
            expect(pytanie(zwykla)).to_be_visible()
            klik(zwykla, 'Tak, trener widzi')
            expect(zwykla.locator('#komunikat')).to_contain_text('Trener widzi plan i treningi')
            klik(zwykla, 'Zgody')
            tekst = zwykla.locator('#widok').inner_text()
            assert 'Plan treningowy' in tekst and 'Treningi i raporty' in tekst, tekst
            foto(zwykla, 'historia-zgody')

            celina = wejdz('celina', 390)
            assert pytanie(celina).count() == 0
            celina.get_by_role('button', name='Otwórz One', exact=True).click()
            expect(celina.locator('main h1')).to_be_visible(timeout=20000)
            czysto(celina)
            b.close()
        assert not obce, obce[:3]
        assert not bledy, bledy[:3]
        print('OK: to samo hasło, jedno pytanie o trenera, ' + str(len(rodzaje)) + ' rodzajów historii, telefon i komputer · obce żądania 0 · błędy strony 0')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
