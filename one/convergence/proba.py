"""Próba Genesis Control Center w prawdziwym Chromium. Serwer w katalogu tymczasowym, dane syntetyczne.
Każde żądanie poza adres lokalny jest blokowane i kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import os, sys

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
    p.get_by_label('Konto').select_option(konto)
    klik(p, 'Wejdź')
    expect(p.locator('#zakladki')).to_contain_text('Konto')

def zakladka(p, nazwa):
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
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True)
            # Zawodniczka: konto, zgody per zakres, historia, powiadomienia.
            z = karta(b)
            zaloguj(z, 'b2')
            expect(z.locator('#kto')).to_contain_text('Zawodnik 02 · Zawodnik · BiegaMy Studio · tryb demonstracyjny')
            z.get_by_label('Nazwa wyświetlana').fill('Basia Biegaczka')
            klik(z, 'Zapisz nazwę')
            expect(z.locator('#komunikat')).to_have_text('Nazwa zapisana.')
            expect(z.locator('#kto')).to_contain_text('Basia Biegaczka')
            zakladka(z, 'Zgody')
            expect(wiersz(z, 'Plan treningowy')).to_contain_text('udzielona')
            expect(wiersz(z, 'Tętno')).to_contain_text('do potwierdzenia')
            foto(z, 'centrum-zgody')
            wiersz(z, 'Treningi i raporty').get_by_role('button', name='Cofnij').click()
            expect(z.locator('#komunikat')).to_have_text('Cofnięto zgodę · Treningi i raporty')
            expect(wiersz(z, 'Treningi i raporty')).to_contain_text('brak zgody')
            expect(wiersz(z, 'Plan treningowy')).to_contain_text('udzielona')
            wiersz(z, 'Tętno').get_by_role('button', name='Udziel').click()
            expect(wiersz(z, 'Tętno')).to_contain_text('udzielona')
            expect(z.locator('section', has_text='Historia zgód')).to_contain_text('wersja 2 · cofnieta')
            zakladka(z, 'Powiadomienia')
            expect(z.locator('#widok')).to_contain_text('Przypisano trenera')
            klik(z, 'Oznacz jako przeczytane')
            expect(z.locator('.wiersz', has_text='przeczytane').first).to_be_visible()
            zakladka(z, 'Historia')
            expect(z.locator('#widok')).to_contain_text('nadano · Zawodnik · przez system')
            # Trener: widzi zakresy, przełącza aktywną rolę.
            t = karta(b)
            zaloguj(t, 'demo')
            expect(t.locator('#kto')).to_contain_text('Trener')
            zakladka(t, 'Podopieczni')
            w = wiersz(t, 'Basia Biegaczka')
            expect(w).to_contain_text('Plan treningowy')
            expect(w).to_contain_text('Tętno')
            expect(w).not_to_contain_text('Treningi i raporty')
            zakladka(t, 'Konto')
            wiersz(t, 'Właściciel · bm').get_by_role('button', name='Przełącz').click()
            expect(t.locator('#kto')).to_contain_text('Właściciel')
            expect(t.locator('#zakladki')).not_to_contain_text('Podopieczni')
            # Właściciel: członkowie, nadanie roli, zmiana trenera.
            zakladka(t, 'Członkowie')
            expect(wiersz(t, 'Zawodnik 02')).not_to_be_visible()
            expect(wiersz(t, 'Basia Biegaczka (b2)')).to_be_visible()
            t.get_by_label('Identyfikator konta').fill('s1')
            t.get_by_label('Rola').select_option('pracownik')
            klik(t, 'Nadaj rolę')
            expect(t.locator('#komunikat')).to_have_text('Nadano rolę.')
            expect(wiersz(t, '(s1)')).to_contain_text('Pracownik')
            t.get_by_label('Identyfikator konta').fill('nie ma takiego')
            klik(t, 'Nadaj rolę')
            expect(t.locator('#komunikat')).to_have_text('Sprawdź wpisane dane.')
            rel = wiersz(t, 'b2 → trener demo')
            rel.get_by_label('Nowy trener').select_option('solo')
            rel.get_by_role('button', name='Zmień trenera').click()
            expect(t.locator('#komunikat')).to_contain_text('Zmieniono trenera')
            expect(wiersz(t, 'b2 → trener solo')).to_be_visible()
            foto(t, 'centrum-czlonkowie')
            # Sesja zawodniczki po zmianie trenera: wymagane ponowne logowanie, stare zgody wygasły.
            z.locator('#zakladki').get_by_role('button', name='Zgody', exact=True).click()
            expect(z.locator('#komunikat')).to_contain_text('Zaloguj się ponownie')
            expect(z.get_by_role('button', name='Wejdź')).to_be_visible()
            zaloguj(z, 'b2')
            zakladka(z, 'Zgody')
            expect(z.locator('section', has_text='Trener · Konto solo')).to_contain_text('brak zgody')
            expect(z.locator('section', has_text='Trener · Konto solo')).not_to_contain_text('udzielona')
            # Odejście z organizacji wymaga potwierdzenia.
            zakladka(z, 'Organizacje')
            odejdz = z.get_by_role('button', name='Odejdź z organizacji')
            expect(odejdz).to_be_disabled()
            z.get_by_label('Rozumiem skutki').check()
            odejdz.click()
            expect(z.get_by_role('button', name='Wejdź')).to_be_visible()
            expect(z.get_by_label('Konto').locator('option', has_text='b2')).to_have_count(0)
            # Telefon: bez przewijania w poziomie.
            m = karta(b, 390, 844)
            zaloguj(m, 'f1')
            zakladka(m, 'Organizacje')
            assert m.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie'
            foto(m, 'centrum-telefon')
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not [e for e in bledy if 'status of 4' not in e], bledy
        print('OK · Control Center: konto, rola, zgody per zakres, podopieczni, członkowie, zmiana trenera, odejście, powiadomienia, telefon')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=10)
