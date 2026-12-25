"""Pierwsze wejście do One po przejściu z BiegaMy.run, w prawdziwym Chromium: to samo hasło, jedno pytanie o trenera, dawne treningi, plany
i rozmowy do czytania. Baza BiegaMy.run jest syntetyczna, wydawca logowania próbny. Każde żądanie poza dwa lokalne adresy jest błędem."""
from pathlib import Path
from subprocess import Popen, PIPE, run
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright, expect
from zoneinfo import ZoneInfo
import json, os, sys
from datetime import date, datetime, timedelta

# Próba sama ustawia zegar serwera, przeglądarki i swój, więc wynik nie zależy od dnia, w którym ktoś ją uruchomi. Cały obieg idzie w każdej z tych chwil.
CHWILE = {
    '2026-12-22T12:00:00Z': 'zwykłe południe',
    '2026-12-24T23:30:00Z': 'po północy, a 60 i 61 dni wcześniej wypada zmiana czasu',
    '2026-12-31T23:10:00Z': 'w Polsce już nowy rok, w UTC jeszcze stary',
    '2027-01-31T23:10:00Z': 'w Polsce już nowy miesiąc, w UTC jeszcze stary',
}
chwila = os.environ.get('BM_TERAZ')
if not chwila:
    def jedna(t):
        # Zrzuty są z pierwszej chwili, żeby pozostałe ich nie nadpisały.
        srodowisko = {**os.environ, 'BM_TERAZ': t, 'BM_ZRZUTY': os.environ.get('BM_ZRZUTY', '') if t == next(iter(CHWILE)) else ''}
        return t, run([sys.executable, __file__], env=srodowisko, capture_output=True, text=True)
    with ThreadPoolExecutor(2) as pula:
        wyniki = list(pula.map(jedna, CHWILE))
    for t, w in wyniki:
        print(t, '·', CHWILE[t], '·', 'OK' if w.returncode == 0 else 'BŁĄD')
        print(w.stdout, w.stderr, sep='')
    sys.exit(any(w.returncode for _, w in wyniki))
teraz = datetime.fromisoformat(chwila.replace('Z', '+00:00'))
dzis = teraz.astimezone(ZoneInfo('Europe/Warsaw')).date()

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy = [], []
SMIECI = ['undefined', 'null', 'NaN', '[object', 'TAJNE', 'Invalid']

with Popen(['node', '--no-warnings', '--import', './one/convergence/zegar-proby.mjs', 'one/migracja/serwer-probny.mjs'], cwd=Path(__file__).parent.parent.parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        opis = json.loads(serwer.stdout.readline())
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)

            def wejdz(kto, szer=1100):
                k = b.new_context(viewport={'width': szer, 'height': 900})
                k.clock.install(time=teraz)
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
                # Konto przeszło ze starej aplikacji, ale regulaminu nikt za tę osobę nie przyjął. Do tej chwili dostępne są tylko jej dane.
                expect(p.locator('#widok h2')).to_have_text('Regulamin zamkniętej Bety')
                assert p.locator('#zakladki button').all_text_contents() == ['Regulamin', 'Moje dane']
                if kto == 'bartek':
                    foto(p, 'historia-regulamin')
                p.get_by_label('Akceptuję regulamin Bety').check()
                klik(p, 'Akceptuję i wchodzę')
                expect(p.locator('#zakladki')).to_contain_text('Historia BiegaMy.run', timeout=15000)
                # Zgody na dane o zdrowiu też nikt za tę osobę nie udzielił. Pyta o nią osobny ekran, który można pominąć.
                expect(p.locator('#widok h2').first).to_have_text('Dane o zdrowiu')
                assert p.locator('#widok').get_by_text('nie ma zgody', exact=True).count() == 3
                if kto == 'bartek':
                    foto(p, 'historia-dane-o-zdrowiu')
                klik(p, 'Pomiń, dalej bez zgód')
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
            # Dwie pary jej zapisów mogą być jednym treningiem. Decyduje ona, przycisk mówi, co z tego wyniknie, a zdanie może zmienić.
            pary, dawne = ala.locator('#widok > section > fieldset'), ala.locator('#widok details fieldset')
            karta = lambda: ala.locator('#zakladki button[aria-current=page]').inner_text()
            foto(ala, 'powtorzenia-konto')
            # Na co dzień Ala siedzi w One, więc tam też widzi, że ktoś czeka na jej słowo.
            ala.get_by_role('button', name='Otwórz One', exact=True).click()
            expect(ala.locator('main .uwaga').filter(has_text='zapisać się dwa razy')).to_have_text('Kilka Twoich treningów mogło zapisać się dwa razy. Wiesz to tylko Ty. Sprawdź w Moim koncie', timeout=20000)
            foto(ala, 'powtorzenia-w-one')
            ala.get_by_role('link', name='Sprawdź w Moim koncie').click()
            expect(ala.locator('#widok')).to_have_attribute('aria-busy', 'false', timeout=20000)
            klik(ala, 'Sprawdź treningi (2)')
            assert karta() == 'Historia BiegaMy.run (2)', karta()
            expect(pary).to_have_count(2)
            expect(dawne).to_have_count(0)
            kopia, reczne = pary.nth(0), pary.nth(1)
            assert [x.is_checked() for x in kopia.get_by_role('checkbox').all()] == [True, False], 'podpowiedź: zostaje zegarek'
            assert [x.is_checked() for x in reczne.get_by_role('checkbox').all()] == [False, False], 'dwa równe wpisy z ręki bez podpowiedzi'
            expect(reczne.get_by_role('button', name='Zaznacz choć jeden trening')).to_be_disabled()
            for x in reczne.get_by_role('checkbox').all():
                x.check()
            expect(reczne.get_by_role('button')).to_have_text('Zapisz: osobne treningi: 2, razem 10 km')
            foto(ala, 'powtorzenia-pytania')
            czysto(ala)
            klik(ala, 'Zapisz: osobne treningi: 2, razem 10 km')
            expect(ala.locator('#komunikat')).to_have_text('Zapisano: to osobne treningi.')
            assert karta() == 'Historia BiegaMy.run (1)', karta()
            klik(ala, 'Zapisz: jeden trening, 10,02 km')
            expect(ala.locator('#komunikat')).to_have_text('Zapisano: to jeden trening.')
            assert karta() == 'Historia BiegaMy.run', karta()
            expect(pary).to_have_count(0)
            ala.set_viewport_size({'width': 390, 'height': 844})
            for zmiana, wynik in (('Zapisz: osobne treningi: 2, razem 20,02 km', 'Zapisano: to osobne treningi.'), ('Zapisz: jeden trening, 10,02 km', 'Zapisano: to jeden trening.')):
                ala.locator('summary').filter(has_text='Twoje odpowiedzi o powtórzonych treningach (2)').click()
                expect(ala.get_by_role('button', name='Tak zostało zapisane')).to_have_count(2)
                kopia = dawne.filter(has_text='10,02 km')
                expect(kopia.get_by_role('button')).to_be_disabled()
                kopia.get_by_role('checkbox').nth(1).click()
                foto(ala, 'powtorzenia-odpowiedzi-telefon')
                czysto(ala)
                klik(ala, zmiana)
                expect(ala.locator('#komunikat')).to_have_text(wynik)
            ala.set_viewport_size({'width': 1100, 'height': 900})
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
            klik(ala, 'Konto')
            ala.get_by_role('button', name='Otwórz One', exact=True).click()
            def ekran(nazwa):
                ala.get_by_role('button', name=nazwa, exact=True).click(timeout=10000)
                expect(ala.locator('[inert]')).to_have_count(0)
            # Plan zadany jeszcze w BiegaMy.run: słowa trenera, tempo, siła i odpoczynek, dzień po dniu.
            ekran('Plan i wykonanie')
            za = lambda n: date.fromisoformat(opis['dzienDanych']) + timedelta(days=n)
            tydzien = dzis - timedelta(days=dzis.weekday())
            def dzien(n):
                global tydzien
                while za(n) > tydzien + timedelta(days=6):
                    ala.get_by_role('button', name='Następny tydzień', exact=True).click()
                    tydzien += timedelta(days=7)
                d = ala.locator('[data-dzien="%s"]' % za(n).isoformat())
                expect(d).to_be_visible(timeout=10000)
                return d
            for n, slowa in ((1, ('Bieg ciągły', '2 km rozgrzewki, 5 km w 4:50', 'Tempo: 4:50', 'Tętno: 160-168')), (3, ('Interwały', '6 x 1 km, przerwa 2 min', '6 × (1 km mocno')),
                             (4, ('Dzień wolny',)), (5, ('Trening siłowy', '40 min', 'Przysiady <b>i deska</b>')), (6, ('Długi bieg', '18 km'))):
                d = dzien(n)
                for s in slowa:
                    expect(d).to_contain_text(s)
                foto(ala, 'plan-ze-starej-%d' % n)
            czysto(ala)
            ala.set_viewport_size({'width': 390, 'height': 844})
            czysto(ala)
            foto(ala, 'plan-ze-starej-telefon')
            ala.set_viewport_size({'width': 1100, 'height': 900})
            ekran('Wróć do tygodnia')
            foto(ala, 'plan-ze-starej-start')
            ekran('Miasto Dobra')
            wybor = ala.get_by_label('Wybierz akcję')
            wybor.select_option(label='Dla Fabianka', timeout=8000)
            expect(ala.get_by_text('Deklaracja · 0,25 zł/km', exact=False)).to_be_visible()
            expect(ala.get_by_role('link', name='strona akcji')).to_have_attribute('href', 'https://biegamy.run/dla-fabianka')
            foto(ala, 'akcja-udzial')
            wybor.select_option(label='Bieg Mikołajkowy')
            expect(ala.locator('article[aria-live]').get_by_text('Wirtualny Bieg Mikołajkowy', exact=False)).to_be_visible()
            expect(ala.get_by_text('Deklaracja · 0,25 zł/km', exact=False)).to_have_count(0)
            expect(ala.get_by_role('link', name='strona akcji')).to_have_count(0)
            foto(ala, 'akcja-archiwum')
            ekran('Wróć do tygodnia')
            ekran('Starty')
            # Zapis ze starej aplikacji jest zwykłym startem w One, z przygotowaniami. Celowi bez dystansu osoba dopisuje go sama.
            maraton = ala.locator('[data-start="Maraton Wiosenny"]')
            expect(maraton).to_have_count(1, timeout=10000)
            for s in ('Maraton', 'Zapisany', 'Ułóż plan do startu'):
                expect(maraton).to_contain_text(s)
            cel = ala.locator('[data-dawny-cel="Ultra nad rzeką"]')
            expect(ala.locator('[data-dawny-cel]')).to_have_count(1)
            cel.locator('summary').click()
            expect(cel).to_contain_text('Nie było przy nim dystansu')
            foto(ala, 'starty-uzupelnij')
            cel.get_by_role('button', name='Dodaj do moich startów', exact=True).click()
            expect(ala.locator('[data-start="Ultra nad rzeką"]')).to_have_count(0)
            cel.get_by_label('Dystans w km').fill('62')
            ala.set_viewport_size({'width': 390, 'height': 844})
            czysto(ala)
            foto(ala, 'starty-uzupelnij-telefon')
            ala.set_viewport_size({'width': 1100, 'height': 900})
            cel.get_by_role('button', name='Dodaj do moich startów', exact=True).click()
            expect(ala.locator('[data-start="Ultra nad rzeką"]')).to_contain_text('62 km', timeout=10000)
            expect(ala.locator('[data-dawny-cel]')).to_have_count(0)
            expect(ala.locator('[data-zawody-nazwa="Maraton Wiosenny"]')).to_contain_text('Twój start · zapisany')
            czysto(ala)
            # W dawnych zawodach zostaje tylko to, co minęło. Przyszły start ma na ekranie jeden stan.
            expect(ala.locator('main')).to_contain_text('2026-11-11 · cel · Bieg „Dziesiątka”')
            expect(ala.locator('main')).not_to_contain_text('2027-04-18 · ')
            foto(ala, 'starty-na-liscie')
            ekran('Wróć do tygodnia')
            ekran('Odznaki')
            ala.get_by_label('Szukaj odznaki').fill('pierwszy_krok')
            expect(ala.get_by_text('Widoczne odznaki · 1–1 z 1', exact=True)).to_be_visible()
            ala.get_by_text('Odznaki archiwalne', exact=False).first.click(timeout=5500)
            expect(ala.get_by_text('odznaka_z_dawnych_lat', exact=False).first).to_be_visible()
            foto(ala, 'odznaka')
            ekran('Wróć do tygodnia')
            ekran('Pojedynki')
            expect(ala.get_by_text('Wynik końcowy · wygrana', exact=True).first).to_be_visible()
            foto(ala, 'pojedynek')
            ekran('Wróć do tygodnia')
            ekran('Społeczność')
            foto(ala, 'wpisy')
            wpis = ala.locator('article').filter(has_text='Ze zdjęciem').first
            expect(wpis).to_be_visible()
            wpis.get_by_role('button', name='Powiększ zdjęcie').click(timeout=5000)
            expect(wpis.locator('img.pelne')).to_be_visible()
            assert wpis.locator('img.pelne').evaluate('async e=>{await e.decode();return e.naturalWidth>0}')
            foto(ala, 'zdjecie')
            print('OK · akcje, start, odznaka archiwalna, wynik pojedynku i zdjęcie po migracji')
            b.close()
        assert not obce, obce[:3]
        assert not bledy, bledy[:3]
        print('OK: to samo hasło, jedno pytanie o trenera, pytania o powtórzone treningi i zmiana odpowiedzi, ' + str(len(rodzaje)) + ' rodzajów historii, telefon i komputer · obce żądania 0 · błędy strony 0')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
