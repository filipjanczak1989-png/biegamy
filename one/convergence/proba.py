"""Próba Genesis Control Center w prawdziwym Chromium. Serwer w katalogu tymczasowym, dane syntetyczne.
Każde żądanie poza adres lokalny jest blokowane i kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import os, sys, json

zrzuty = os.environ.get('BM_ZRZUTY')
obce = []

def karta(przegladarka, szer=1100, wys=900):
    k = przegladarka.new_context(viewport={'width': szer, 'height': wys})
    def trasa(route):
        if route.request.url.startswith(url):
            return route.continue_()
        obce.append(route.request.url)
        route.abort()
    k.route('**/*', trasa)
    p = k.new_page()
    p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

def klik(p, nazwa, nr=0):
    p.get_by_role('button', name=nazwa, exact=True).nth(nr).click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy', 'false')

def zaloguj(p, konto):
    p.goto(url + '/genesis')
    p.get_by_label('Dowód logowania').fill(dowody[konto].pop())
    klik(p, 'Wejdź')
    expect(p.locator('#zakladki')).to_contain_text('Konto')

def zakladka(p, nazwa):
    assert 'undefined' not in p.locator('#widok').inner_text() and 'null' not in p.locator('#widok').inner_text(), 'surowa wartość w widoku'
    p.locator('#zakladki').get_by_role('button', name=nazwa, exact=True).click()
    expect(p.locator('#zakladki button[aria-current=page]')).to_have_text(nazwa)

def wiersz(p, tekst):
    return p.locator('.wiersz', has_text=tekst).first

def foto(p, nazwa):
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)

bledy = []
with Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        dowody = json.loads(serwer.stdout.readline())
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            # Odmowa: zły dowód nie zdradza niczego.
            x = karta(b)
            x.goto(url + '/genesis')
            expect(x.locator('#widok')).to_contain_text('Tryb laboratoryjny')
            x.get_by_label('Dowód logowania').fill('zly.dowod')
            klik(x, 'Wejdź')
            expect(x.locator('#komunikat')).to_have_text('Sesja wygasła albo dostęp się zmienił. Zaloguj się ponownie.')
            # Nowa osoba: rejestracja, brak ról, własna organizacja niezależnego trenera.
            n = karta(b)
            n.goto(url + '/genesis')
            n.get_by_label('Dowód rejestracji').fill(dowody['nowa'].pop())
            n.get_by_label('Identyfikator konta').fill('nowa')
            n.get_by_label('Imię lub pseudonim').fill('Nowa <b>Trenerka</b>')
            klik(n, 'Załóż konto')
            expect(n.locator('#kto')).to_have_text('Nowa <b>Trenerka</b> · bez organizacji')
            expect(n.locator('#widok')).to_contain_text('Nie masz jeszcze żadnej roli')
            assert n.locator('#widok b').count() == 0, 'nazwa trafiła do DOM jako znaczniki'
            zakladka(n, 'Nowa organizacja')
            n.get_by_label('Rodzaj').select_option('trener')
            n.get_by_label('Identyfikator').fill('nowa-biega')
            n.get_by_label('Nazwa', exact=True).fill('Nowa Biega')
            klik(n, 'Załóż')
            expect(n.locator('#komunikat')).to_have_text('Organizacja założona. Pakiet startowy: pro.')
            expect(n.locator('#kto')).to_have_text('Nowa <b>Trenerka</b> · Właściciel · Nowa Biega')
            expect(n.locator('#widok')).to_contain_text('Rodzaj: Niezależny trener · pakiet Coach Pro. Pakietem zarządza One.')
            expect(n.locator('#widok')).to_contain_text('Zatwierdzanie biegów FIT: organizacja niedopuszczona')
            n.get_by_label('Nazwa organizacji').fill('Nowa Biega Dalej')
            klik(n, 'Zmień nazwę organizacji')
            expect(n.locator('#kto')).to_contain_text('Nowa Biega Dalej')
            # Zaproszenie zawodniczki z innej organizacji. Rola powstaje po jej zgodzie.
            zakladka(n, 'Zaproszenia organizacji')
            n.get_by_label('Identyfikator konta').fill('b2')
            n.get_by_label('Rola w organizacji').select_option('zawodnik')
            klik(n, 'Wyślij zaproszenie')
            expect(n.locator('#komunikat')).to_have_text('Wysłano zaproszenie.')
            expect(wiersz(n, 'b2 · Zawodnik')).to_contain_text('Czeka na odpowiedź')
            n.get_by_label('Identyfikator konta').fill('b2')
            n.get_by_label('Rola w organizacji').select_option('zawodnik')
            klik(n, 'Wyślij zaproszenie')
            expect(n.locator('#komunikat')).to_contain_text('Stan zmienił się')
            zakladka(n, 'Członkowie')
            expect(n.locator('#widok')).not_to_contain_text('(b2)')
            foto(n, 'centrum-organizacja')
            # Zawodniczka: zaproszenie, zmiana organizacji, zgody per zakres, powiadomienia, historia.
            z = karta(b)
            zaloguj(z, 'b2')
            expect(z.locator('#kto')).to_have_text('Zawodnik 02 · Zawodnik · BiegaMy Studio')
            z.get_by_label('Imię lub pseudonim').fill('Basia Biegaczka')
            klik(z, 'Zapisz nazwę')
            expect(z.locator('#kto')).to_contain_text('Basia Biegaczka')
            zakladka(z, 'Zgody')
            expect(wiersz(z, 'Plan treningowy')).to_contain_text('udzielona')
            expect(wiersz(z, 'Tętno')).to_contain_text('brak')
            klik(z, 'Cofnij: Treningi i raporty')
            expect(z.locator('#komunikat')).to_have_text('Cofnięto zgodę.')
            expect(wiersz(z, 'Treningi i raporty')).to_contain_text('brak')
            expect(wiersz(z, 'Plan treningowy')).to_contain_text('udzielona')
            klik(z, 'Udziel: Tętno')
            expect(wiersz(z, 'Tętno')).to_contain_text('udzielona')
            expect(z.locator('section', has_text='Historia zgód')).to_contain_text('wersja 2')
            foto(z, 'centrum-zgody')
            zakladka(z, 'Powiadomienia')
            expect(z.locator('#widok')).to_contain_text('Przypisano trenera')
            expect(z.locator('#widok')).to_contain_text('Stan przeczytania jest wspólny')
            nowe = z.locator('.znak.nowa').count()
            assert nowe >= 1
            klik(z, 'Przeczytane')
            expect(z.locator('.znak.nowa')).to_have_count(nowe - 1)
            zakladka(z, 'Zaproszenia (1)')
            expect(wiersz(z, 'Nowa Biega Dalej · Zawodnik')).to_be_visible()
            klik(z, 'Przyjmij')
            expect(z.locator('#komunikat')).to_have_text('Dołączono do Nowa Biega Dalej.')
            expect(z.locator('#kto')).to_have_text('Basia Biegaczka · Zawodnik · Nowa Biega Dalej')
            zakladka(z, 'Zgody')
            expect(z.locator('#widok')).to_contain_text('Nie masz przypisanego trenera')
            zakladka(z, 'Historia')
            expect(z.locator('#widok li')).to_have_count(1)
            expect(z.locator('#widok li')).to_contain_text('Zawodnik · rola nadana')
            zakladka(z, 'Konto')
            wiersz(z, 'BiegaMy Studio · Zawodnik').get_by_role('button', name='Przełącz').click()
            expect(z.locator('#kto')).to_have_text('Basia Biegaczka · Zawodnik · BiegaMy Studio')
            # Właścicielka nowej organizacji: członkini jest od razu, relacja, podopieczni bez zgody.
            zakladka(n, 'Zaproszenia organizacji')
            expect(wiersz(n, 'b2 · Zawodnik')).to_contain_text('Przyjęte')
            zakladka(n, 'Relacje')
            klik(n, 'Połącz')
            expect(wiersz(n, 'Basia Biegaczka → Nowa')).to_be_visible()
            zakladka(n, 'Konto')
            wiersz(n, 'Nowa Biega Dalej · Trener').get_by_role('button', name='Przełącz').click()
            expect(n.locator('#kto')).to_contain_text('Trener')
            expect(n.locator('#zakladki')).not_to_contain_text('Członkowie')
            zakladka(n, 'Podopieczni')
            expect(n.locator('#widok')).to_contain_text('Nikt nie udzielił Ci jeszcze zgody')
            zakladka(n, 'Powiadomienia')
            expect(n.locator('#widok')).to_contain_text('Zaproszenie przyjęte')
            # Właściciel dużego studia: grupy, dodatkowa rola, odebranie, zmiana trenera, historia członka.
            t = karta(b)
            zaloguj(t, 'demo')
            zakladka(t, 'Konto')
            wiersz(t, 'BiegaMy Studio · Właściciel').get_by_role('button', name='Przełącz').click()
            expect(t.locator('#kto')).to_contain_text('Właściciel')
            zakladka(t, 'Organizacja')
            expect(t.locator('#widok')).to_contain_text('Zatwierdzanie biegów FIT: organizacja dopuszczona, tylko dane syntetyczne.')
            zakladka(t, 'Członkowie')
            for grupa in ['Właściciele i administratorzy', 'Pracownicy', 'Trenerzy', 'Zawodnicy']:
                expect(t.locator('#widok h3', has_text=grupa)).to_be_visible()
            expect(t.locator('#widok')).not_to_contain_text('Spokojny bieg')
            t.get_by_label('Członek').select_option('recepcja')
            t.get_by_label('Dodatkowa rola').select_option('trener')
            klik(t, 'Nadaj rolę')
            expect(t.locator('#komunikat')).to_have_text('Nadano rolę.')
            t.locator('.wiersz', has_text='(recepcja)').get_by_role('button', name='Odbierz: Trener').click()
            klik(t, 'Tak, odbieram')
            expect(t.locator('#komunikat')).to_have_text('Odebrano rolę.')
            t.get_by_label('Historia osoby').select_option('recepcja')
            klik(t, 'Pokaż historię')
            expect(t.locator('#widok ul').last).to_contain_text('Trener · rola odebrana · decyzja zarządcy')
            zakladka(t, 'Relacje')
            rel = wiersz(t, 'Basia Biegaczka → Zawodnik 01')
            rel.get_by_label('Nowy trener dla Basia Biegaczka').select_option('solo')
            # Pierwsze kliknięcie tylko mówi, co się stanie. „Zostaw bez zmian” niczego nie wysyła i oddaje przycisk.
            rel.get_by_role('button', name='Zmień trenera').click()
            expect(rel.locator('.pewny p')).to_contain_text('od razu straci dostęp do danych tej osoby')
            expect(rel.get_by_role('button', name='Zostaw bez zmian')).to_be_focused()
            rel.get_by_role('button', name='Zostaw bez zmian').click()
            expect(rel.get_by_role('button', name='Zmień trenera')).to_be_focused()
            expect(rel).to_contain_text('Basia Biegaczka → Zawodnik 01')
            rel.get_by_role('button', name='Zmień trenera').click()
            rel.get_by_role('button', name='Tak, zmieniam').click()
            expect(t.locator('#komunikat')).to_contain_text('Zmieniono trenera')
            expect(wiersz(t, 'Basia Biegaczka → Konto solo')).to_be_visible()
            foto(t, 'centrum-relacje')
            # Otwarta sesja zawodniczki widzi zmianę bez logowania od nowa: stare zgody wygasły.
            zakladka(z, 'Zgody')
            expect(z.locator('#widok h3').first).to_have_text('Konto solo')
            expect(z.locator('.znak.tak')).to_have_count(0)
            # Odejście z organizacji: role znikają, konto zostaje, panel przechodzi na drugą organizację.
            zakladka(z, 'Organizacja')
            klik(z, 'Opuść organizację')
            expect(z.locator('.pewny p')).to_contain_text('Wrócisz tylko z nowym zaproszeniem.')
            klik(z, 'Tak, opuszczam')
            expect(z.locator('#komunikat')).to_have_text('Opuszczono organizację.')
            expect(z.locator('#kto')).to_have_text('Basia Biegaczka · Zawodnik · Nowa Biega Dalej')
            expect(z.locator('#widok')).not_to_contain_text('BiegaMy Studio')
            zakladka(t, 'Członkowie')
            expect(t.locator('#widok')).not_to_contain_text('(b2)')
            # Wylogowanie kończy sesję tożsamości.
            klik(z, 'Wyloguj')
            expect(z.get_by_role('button', name='Wejdź', exact=True)).to_be_visible()
            # Telefon: bez przewijania w poziomie.
            m = karta(b, 390, 844)
            zaloguj(m, 'f1')
            for nazwa in ['Organizacja', 'Zgody', 'Nowa organizacja']:
                zakladka(m, nazwa)
                assert m.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa
            foto(m, 'centrum-telefon')
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not [e for e in bledy if 'status of 4' not in e], bledy
        print('OK · Control Center Pro: wejście, rejestracja, nowa organizacja, zaproszenia, członkowie, role, relacje, zgody per zakres, zmiana organizacji, odejście, powiadomienia, telefon')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=10)
