"""Studio OS w prawdziwym Chromium: jeden dzień studia z dwoma miesiącami zmyślonej historii.
Właścicielka, recepcja, trener, technik, klienci na telefonach, operator i cztery urządzenia działają naraz, każde w osobnej przeglądarce.
Potem drugie, puste studio: pierwsze uruchomienie. Każde żądanie poza adres lokalny kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import csv, io, json, os, re, struct, zlib

zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy = [], []
# Ekrany studia odświeżają się same co pięć sekund. Czekanie równe temu okresowi raz zdąży, a raz nie, więc trwa dłużej niż dwa takie okresy.
expect.set_options(timeout=12000)
SMIECI = re.compile(r'undefined|NaN|\bnull\b|\[object|Invalid Date|Nie udało')

def serwer(*flagi):
    s = Popen(['node', '--no-warnings', 'proba-serwer.mjs', *flagi], cwd=Path(__file__).parent.parent / 'studio', stdin=PIPE, stdout=PIPE, text=True, env={**os.environ, 'TZ': 'Europe/Warsaw'})
    s.info = json.loads(s.stdout.readline())
    return s

def polecenie(s, tekst):
    s.stdin.write(tekst + '\n')
    s.stdin.flush()
    return json.loads(s.stdout.readline())

def karta(b, s, szer, wys):
    k = b.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw', accept_downloads=True)
    k.set_default_timeout(12000)
    # Przeglądarka ma ten sam dzień co serwer próby.
    k.add_init_script('{const P=Date,o=%d;globalThis.Date=class extends P{constructor(...a){a.length?super(...a):super(P.now()+o)}static now(){return P.now()+o}}}' % s.info['przesuniecie'])
    def trasa(route):
        if route.request.url.startswith(s.info['url']):
            return route.continue_()
        obce.append(route.request.url)
        route.abort()
    k.route('**/*', trasa)
    p = k.new_page()
    # Odmowy 40x są tu celowe. Każdy inny błąd strony kończy próbę.
    p.on('console', lambda m: bledy.append(m.text) if m.type == 'error' and 'status of 40' not in m.text else None)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

def gotowe(p):
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

def klik(p, nazwa, gdzie=None):
    (gdzie or p.locator('main')).get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def stan(p, tekst):
    expect(p.locator('[role=status]').first).to_have_text(tekst)

def wejdz(b, s, kto, przycisk='Studio OS', szer=1360, wys=900):
    p = karta(b, s, szer, wys)
    sesja = polecenie(s, 'sesja ' + kto)
    p.goto(s.info['url'] + '/odbior')
    p.evaluate("x => sessionStorage.setItem('one-wejscie', x)", sesja)
    p.goto(s.info['url'])
    expect(p.locator('main h1').first).to_be_visible()
    gotowe(p)
    klik(p, przycisk)
    expect(p.locator('.studio-menu')).to_be_visible()
    return p

def ekran(p, nazwa):
    klik(p, nazwa, p.locator('.studio-menu'))
    expect(p.locator('.studio-ekran h1')).to_have_text(nazwa)

def rozwin(p, tekst):
    d = p.locator('details', has=p.locator('summary', has_text=tekst)).last
    if d.get_attribute('open') is None:
        d.locator('summary').first.click()
    return d

def pole(gdzie, etykieta, wartosc):
    # Etykieta obejmuje listę wyboru razem z jej opcjami, więc liczy się początek napisu.
    f = gdzie.get_by_label(re.compile('^' + re.escape(etykieta) + r'(?![a-ząćęłńóśźż ])')).or_(gdzie.get_by_label(etykieta, exact=True)).first
    if f.evaluate('e => e.tagName') == 'SELECT':
        o = f.locator('option', has_text=wartosc).first.get_attribute('value')
        f.select_option(o)
    else:
        f.fill(wartosc)

def sekcja(p, tytul):
    return p.locator('.studio-karta', has=p.locator('h2', has_text=tytul)).first

def foto(p, nazwa, urzadzenie=False):
    tekst = p.locator('body').inner_text()
    assert not SMIECI.search(tekst), (nazwa, SMIECI.search(tekst).group(), tekst[:1500])
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / ('studio-os-' + nazwa + '.png')), full_page=not urzadzenie)

def png(n=64):
    kaw = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    wiersz = b'\0' + b'\x20\xa0\x60' * n
    return b'\x89PNG\r\n\x1a\n' + kaw(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + kaw(b'tEXt', b'Comment\0miejsce wykonania') + kaw(b'IDAT', zlib.compress(wiersz * n)) + kaw(b'IEND', b'')

def urzadzenie(b, s, wlas, rola, nazwa, stanowisko=None, szer=1280, wys=720):
    ekran(wlas, 'Stanowiska')
    d = rozwin(wlas, 'Dodaj urządzenie')
    pole(d, 'Co to jest', rola)
    pole(d, 'Nazwa', nazwa)
    if stanowisko:
        pole(d, 'Stanowisko', stanowisko)
    klik(wlas, 'Dodaj urządzenie', d)
    stan(wlas, 'Dodano. Teraz je sparuj.')
    klik(wlas, 'Sparuj', sekcja(wlas, 'Urządzenia').locator('li', has_text=nazwa))
    kod = wlas.locator('[data-kod] strong').inner_text()
    p = karta(b, s, szer, wys)
    p.goto(s.info['url'] + '/stanowisko')
    p.get_by_label('Kod parowania').fill('00000000')
    p.get_by_role('button', name='Połącz').click()
    expect(p.locator('#stan')).not_to_be_empty()
    p.get_by_label('Kod parowania').fill(kod)
    p.get_by_role('button', name='Połącz').click()
    expect(p.locator('main')).not_to_have_attribute('data-widok', 'parowanie')
    return p

def dzien_studia(b):
    s = serwer()
    try:
        # Właścicielka: pulpit, zmiana struktury bez wyrzucenia z ekranu, marka i logo.
        w = wejdz(b, s, 'wiola')
        expect(w.locator('.studio-miary')).to_contain_text('Aktywni w 28 dni')
        expect(sekcja(w, 'Warto się odezwać')).to_contain_text('Marta Wierzba')
        foto(w, 'pulpit')
        ekran(w, 'Obiekt')
        r = rozwin(w, 'Zmień adres i godziny')
        pole(r, 'Adres', 'ul. Leśna 7')
        klik(w, 'Zapisz lokalizację', r)
        stan(w, 'Zapisano lokalizację.')
        r = rozwin(w, 'Dodaj lokalizację')
        pole(r, 'Nazwa', 'Las · Brzeg')
        klik(w, 'Dodaj lokalizację', r)
        stan(w, 'Dodano lokalizację z salą główną.')
        w.wait_for_timeout(2500)
        expect(w.locator('.studio-ekran h1')).to_have_text('Obiekt')
        expect(w.locator('.studio-ekran')).to_contain_text('ul. Leśna 7')
        expect(w.locator('.studio-ekran')).to_contain_text('Codziennie 06:00–22:00')
        foto(w, 'obiekt')
        ekran(w, 'Marka')
        pole(w.locator('main'), 'Powitanie', '<b>Las</b> wita!')
        assert w.locator('.studio-podglad b').count() == 0, 'powitanie jest tekstem, nie znacznikiem'
        expect(w.locator('.studio-podglad')).to_contain_text('<b>Las</b> wita!')
        pole(w.locator('main'), 'Powitanie', 'Las wita!')
        klik(w, 'Zapisz markę')
        stan(w, 'Zapisano markę. Widać ją w panelu, u klientów i na ekranach.')
        w.locator('input[type=file]').set_input_files({'name': 'logo.png', 'mimeType': 'image/png', 'buffer': png()})
        klik(w, 'Wyślij logo')
        stan(w, 'Zapisano logo. Usunęliśmy z pliku opisy i miejsce wykonania.')
        assert w.locator('.studio-podglad img').evaluate('i => i.naturalWidth') == 64
        foto(w, 'marka')
        # Raport do pobrania i model abonamentów. Model jest zawsze podpisany jako syntetyczny.
        ekran(w, 'Raporty')
        klik(w, 'Wcześniej')
        expect(w.locator('.studio-ekran')).to_contain_text('luty 2027')
        with w.expect_download() as pobrane:
            w.get_by_role('button', name='Pobierz raport (CSV)').click()
        gotowe(w)
        wiersze = list(csv.reader(io.StringIO(Path(pobrane.value.path()).read_text('utf-8-sig')), delimiter=';'))
        assert any(x and 'Wejścia' in x[0] for x in wiersze), wiersze[:4]
        foto(w, 'raport')
        ekran(w, 'Modele abonamentów')
        expect(w.locator('.studio-syntetyczne')).to_contain_text('DANE SYNTETYCZNE')
        przed = w.locator('.studio-tabela').last.inner_text()
        pole(w.locator('main'), 'Karnet miesięczny, zł', '249')
        klik(w, 'Przelicz')
        assert w.locator('.studio-tabela').last.inner_text() != przed, 'zmiana ceny zmienia wynik'
        w.locator('.studio-wykres svg').first.hover()
        expect(w.locator('.studio-dymek').first).to_be_visible()
        foto(w, 'modele')

        # Cztery urządzenia mówią tym samym kontraktem.
        sciana = urzadzenie(b, s, w, 'Ekran informacyjny', 'Ekran przy wejściu')
        kiosk = urzadzenie(b, s, w, 'Ekran recepcji', 'Kiosk')
        tablet = urzadzenie(b, s, w, 'Tablet', 'Tablet bieżni', 'Bieżnia 1', 1024, 768)
        glos = urzadzenie(b, s, w, 'Ekran prowadzącego', 'Głos sali')
        expect(sciana.locator('.u-marka')).to_contain_text('Las wita!')
        expect(sciana.locator('.u-marka img')).to_be_visible()
        expect(sciana.locator('main')).to_contain_text('Interwały z Tomkiem')
        for nazwisko in ['Lis', 'Wilk', 'Klon']:
            expect(sciana.locator('main')).not_to_contain_text(nazwisko)
        foto(sciana, 'sciana', True)
        expect(tablet.locator('main')).to_contain_text('Wolne stanowisko')

        # Klientka pokazuje kod przy kiosku. Ten sam kod drugi raz nie działa.
        h = wejdz(b, s, 'k1', 'Moje studio', 390, 844)
        klik(h, 'Pokaż mój kod')
        expect(h.locator('.studio-qr')).to_be_visible()
        kod = h.locator('.studio-kod strong').inner_text().replace(' ', '')
        assert re.fullmatch(r'\d{8}', kod), kod
        foto(h, 'kod')
        kiosk.get_by_label('Kod wejścia').fill('BMS1-' + kod)
        kiosk.get_by_label('Kod wejścia').press('Enter')
        expect(kiosk.locator('main')).to_contain_text('Cześć, Hania!')
        foto(kiosk, 'kiosk', True)
        kiosk.get_by_role('button', name='18:00 · Interwały z Tomkiem').click()
        expect(kiosk.locator('main')).to_contain_text('Wejście zapisane. Miłego treningu, Hania!')
        expect(kiosk.locator('main')).not_to_contain_text('Miłego treningu', timeout=9000)
        kiosk.get_by_label('Kod wejścia').fill(kod)
        kiosk.get_by_role('button', name='Dalej').click()
        expect(kiosk.locator('#stan')).not_to_be_empty()

        # Recepcja: rejestr widzi kiosk, kod ze skanera kończy Enter, wejście można cofnąć.
        r = wejdz(b, s, 'rita', szer=1100)
        expect(sekcja(r, 'Weszli dzisiaj')).to_contain_text('Hania Lis')
        assert r.locator('.studio-menu').get_by_role('button', name='Raporty').count() == 0
        q = wejdz(b, s, 'k2', 'Moje studio', 390, 844)
        klik(q, 'Pokaż mój kod')
        kod = q.locator('.studio-kod strong').inner_text().replace(' ', '')
        r.get_by_label('Kod z telefonu klienta').fill('BMS1-' + kod)
        r.get_by_label('Kod z telefonu klienta').press('Enter')
        r.get_by_role('button', name='Wpuść na zajęcia · 18:00 Interwały z Tomkiem').click()
        stan(r, 'Kuba Wilk · obecność na zajęciach: Interwały z Tomkiem')
        foto(r, 'recepcja')

        # Komplet, kolejka i automatyczny awans po zwolnieniu miejsca.
        ekran(r, 'Kalendarz')
        r.locator('.studio-termin', has_text='Interwały').first.click()
        gotowe(r)
        for kto in ['Piotr Olcha', 'Marta Wierzba', 'Jan Grab']:
            pole(sekcja(r, 'Interwały'), 'Zapisz klienta', kto)
            klik(r, 'Zapisz na zajęcia')
            stan(r, 'Zapisano na zajęcia.')
        o = wejdz(b, s, 'k9', 'Moje studio', 390, 844)
        ekran(o, 'Zajęcia')
        klik(o, 'Stań w kolejce', o.locator('li', has_text='18:00'))
        expect(o.locator('li', has_text='18:00').first).to_contain_text('kolejka: 1.')
        klik(r, 'Kalendarz', r.locator('.studio-menu'))
        r.locator('.studio-termin', has_text='Interwały').first.click()
        gotowe(r)
        klik(r, 'Zwolnij miejsce', r.locator('li', has_text='Marta Wierzba'))
        stan(r, 'Zwolniono miejsce · Marta Wierzba')
        expect(sekcja(r, 'Interwały')).to_contain_text('Ola Kalina')
        ekran(o, 'Zajęcia')
        expect(o.locator('li', has_text='18:00').first).to_contain_text('masz miejsce')
        foto(o, 'zajecia')
        # Marta wypisana i zapisana ponownie: drugi cykl działa z tego samego ekranu.
        klik(o, 'Zwolnij miejsce', o.locator('li', has_text='18:00').first)
        klik(r, 'Kalendarz', r.locator('.studio-menu'))
        r.locator('.studio-termin', has_text='Interwały').first.click()
        gotowe(r)
        pole(sekcja(r, 'Interwały'), 'Zapisz klienta', 'Marta Wierzba')
        klik(r, 'Zapisz na zajęcia')
        stan(r, 'Zapisano na zajęcia.')

        # Rezerwacja stanowiska z telefonu, widoczna w recepcji.
        ekran(o, 'Stanowiska')
        pole(o.locator('main'), 'Stanowisko', 'Rower 1')
        pole(o.locator('main'), 'Od', '20:00')
        klik(o, 'Zarezerwuj stanowisko')
        stan(o, 'Zarezerwowano stanowisko.')
        expect(o.locator('.studio-ekran')).to_contain_text('20:00–20:30 Twoja rezerwacja')
        foto(o, 'rezerwacja')
        ekran(r, 'Stanowiska')
        expect(sekcja(r, 'Rezerwacje stanowisk')).to_contain_text('Ola Kalina')

        # Właścicielka przypisuje trening. Tablet prowadzi, panel widzi stan na żywo.
        ekran(w, 'Stanowiska')
        k = sekcja(w, 'Przypisz trening')
        pole(k, 'Kto trenuje', 'Hania Lis')
        pole(k, 'Stanowisko', 'Bieżnia 1')
        pole(k, 'Trening', 'Pierwszy raz na bieżni')
        klik(w, 'Przypisz trening', k)
        stan(w, 'Trening czeka przy stanowisku.')
        expect(tablet.locator('main')).to_contain_text('Cześć, Hania!')
        tablet.get_by_role('button', name='Zacznij').click()
        expect(tablet.locator('main')).to_contain_text('Krok 1 z')
        foto(tablet, 'tablet', True)
        expect(w.locator('.studio-stanowisko', has_text='Bieżnia 1')).to_contain_text('trening trwa')
        expect(w.locator('.studio-stanowisko', has_text='Bieżnia 1')).to_contain_text('działa')
        foto(w, 'stanowiska')
        tablet.get_by_role('button', name='Zakończ trening').click()
        expect(tablet.locator('main')).to_contain_text('Wolne stanowisko')
        # Usterka z tabletu trafia do technika, a stanowisko wraca po naprawie.
        tablet.locator('summary').click()
        tablet.get_by_label('Opis usterki').fill('Piszczy pas')
        tablet.get_by_role('button', name='Zgłoś obsłudze').click()
        expect(tablet.locator('#stan')).to_have_text('Zgłoszono obsłudze. Dziękujemy!')
        t = wejdz(b, s, 'serwis', szer=1000)
        ekran(t, 'Wyposażenie')
        expect(t.locator('.studio-ekran')).to_contain_text('Piszczy pas')
        klik(t, 'Zajmę się tym')
        expect(t.locator('.studio-ekran')).to_contain_text('zajmuje się Sewer Kruk')
        rozwin(t, 'Zamknij zgłoszenie')
        t.get_by_label('Co zrobiono').first.fill('Wyregulowano pas')
        t.locator('button', has_text='Zamknij · ').first.click()
        stan(t, 'Zgłoszenie zamknięte.')
        foto(t, 'technik')

        # Plan zawodniczki ustawiony na maszynie: z telefonu, bez wpisywania.
        z = wejdz(b, s, 'k3', 'Moje studio', 390, 844)
        klik(r, 'Recepcja', r.locator('.studio-menu'))
        pole(r.locator('main'), 'Albo wybierz klienta', 'Zosia Klon')
        klik(r, 'Sprawdź klienta')
        r.get_by_role('button', name='Wpuść na zajęcia · 18:00 Interwały z Tomkiem').click()
        gotowe(r)
        ekran(z, 'Dziś')
        expect(sekcja(z, 'Plan od trenera')).to_contain_text('Spokojny bieg')
        expect(sekcja(z, 'Kiedy jest spokojnie')).to_contain_text('Najluźniej')
        foto(z, 'dzis')
        pole(z.locator('main'), 'Wolne teraz', 'Bieżnia 1')
        klik(z, 'Ustaw na stanowisku')
        stan(z, 'Trening czeka przy stanowisku.')
        expect(tablet.locator('main')).to_contain_text('Cześć, Zosia!')
        klik(z, 'Nie teraz')

        # Zajęcia na żywo: trener prowadzi, sala widzi ekran, uczestniczka potwierdza kroki.
        c = wejdz(b, s, 'tomek', 'Zajęcia w studiu', 1200)
        assert c.locator('.studio-menu').get_by_role('button', name='Klienci').count() == 0
        c.locator('.studio-termin', has_text='Interwały').first.click()
        gotowe(c)
        d = rozwin(c, 'Poprowadź na żywo')
        pole(d, 'Gdzie są uczestnicy', 'W sali i zdalnie')
        pole(d, 'Kto mówi', 'Wiesław')
        klik(c, 'Zacznij zajęcia', d)
        expect(c.locator('.studio-ekran h1')).to_have_text('Na żywo')
        ekran(h, 'Na żywo')
        pole(h.locator('main'), 'Pseudonim na ekranie, jeśli chcesz', 'Sarna')
        klik(h, 'Dołącz')
        klik(h, 'Zrobione')
        expect(h.locator('.studio-ekran')).to_contain_text('krok potwierdzony')
        klik(c, 'Następny krok')
        klik(h, 'Zrobione')
        expect(sciana.locator('main')).to_contain_text('Sarna')
        expect(sciana.locator('main')).to_contain_text('Krok 2 z')
        expect(sciana.locator('main')).not_to_contain_text('Hania')
        expect(glos.locator('.u-kwestia')).to_be_visible()
        foto(sciana, 'sciana-zajecia', True)
        foto(glos, 'glos', True)
        foto(c, 'prowadzenie')
        foto(h, 'na-zywo')
        klik(c, 'Zakończ zajęcia')
        expect(sekcja(c, 'Podsumowania')).to_contain_text('krócej niż minutę')
        expect(sekcja(c, 'Podsumowania')).to_contain_text('Interwały z Tomkiem')
        ekran(h, 'Na żywo')
        klik(h, 'Zrób to samo')
        klik(h, 'Start')
        expect(h.locator('.studio-krok .czas').last).to_be_visible()
        foto(h, 'powtorka')

        # Wspólne wyzwanie i liga dwóch studiów.
        ekran(w, 'Razem')
        d = rozwin(w, 'Dodaj wyzwanie')
        pole(d, 'Nazwa', 'Marcowa setka')
        klik(w, 'Dodaj wyzwanie', d)
        d = rozwin(w, 'Załóż ligę')
        pole(d, 'Nazwa', 'Las kontra Bór')
        klik(w, 'Załóż ligę', d)
        kod = re.search(r'innego studia: (\S+)', w.locator('main').inner_text()).group(1)
        v = wejdz(b, s, 'wera')
        assert 'Hania' not in v.locator('main').inner_text(), 'drugie studio nie widzi cudzych klientów'
        ekran(v, 'Razem')
        d = rozwin(v, 'Dołącz kodem')
        pole(d, 'Kod od drugiego studia', kod)
        klik(v, 'Dołącz do ligi', d)
        stan(v, 'Studio dołączyło do ligi.')
        expect(v.locator('main')).to_contain_text('za mało osób')
        ekran(h, 'Razem')
        klik(h, 'Dołącz · Marcowa setka')
        expect(h.locator('main')).to_contain_text('Las kontra Bór')
        foto(h, 'razem')
        foto(v, 'liga')

        # Odwołane zajęcia: klientka dostaje wiadomość i od razu widzi, co zamiast.
        ekran(z, 'Zajęcia')
        klik(z, 'Zapisz mnie', z.locator('li', has_text='Siła dla biegaczy').first)
        stan(z, 'Masz miejsce. Wejście potwierdzisz w recepcji.')
        ekran(w, 'Kalendarz')
        w.locator('.studio-termin', has_text='Siła dla biegaczy').first.click()
        gotowe(w)
        d = rozwin(w, 'Odwołaj ten termin')
        pole(d, 'Powód, który zobaczą klienci', 'Przerwa techniczna')
        klik(w, 'Odwołaj zajęcia', d)
        stan(w, 'Zajęcia odwołane. Powiadomionych osób: 1')
        foto(w, 'kalendarz')
        ekran(z, 'Dziś')
        expect(z.locator('main')).to_contain_text('Przerwa techniczna')
        klik(z, 'Co zamiast?')
        expect(z.locator('.studio-ekran')).to_contain_text('Co zamiast odwołanych zajęć')
        foto(z, 'zamiast')

        # Klient widzi całą swoją kartotekę. Dziennik właściciela mówi po polsku.
        ekran(w, 'Klienci')
        w.get_by_label('Szukaj').fill('zosia')
        klik(w, 'Kartoteka')
        pole(w.locator('main'), 'Uwaga organizacyjna', 'Woli rower przy oknie')
        klik(w, 'Zapisz kartotekę')
        stan(w, 'Zapisano kartotekę.')
        foto(w, 'kartoteka')
        ekran(z, 'O mnie')
        expect(z.locator('main')).to_contain_text('Woli rower przy oknie')
        ekran(w, 'Ustawienia')
        expect(w.locator('main')).to_contain_text('Odwołano zajęcia')
        foto(w, 'ustawienia')

        # Operator zmienia pakiet drugiego studia. Funkcje znikają bez utraty danych.
        a = wejdz(b, s, 'nadzor', 'Studio OS · pakiety funkcji')
        assert 'Hania' not in a.locator('main').inner_text(), 'operator nie widzi klientów'
        pole(a.locator('main'), 'Pakiet · Studio Bór', 'Studio OS Start')
        klik(a, 'Zastosuj', a.locator('tr', has_text='Studio Bór'))
        foto(a, 'platforma')
        v = wejdz(b, s, 'wera')
        assert v.locator('.studio-menu').get_by_role('button', name='Stanowiska').count() == 0, 'funkcja poza pakietem'
        # Usunięte urządzenie traci dostęp od razu.
        ekran(w, 'Stanowiska')
        klik(w, 'Usuń', sekcja(w, 'Urządzenia').locator('li', has_text='Kiosk'))
        expect(kiosk.locator('main')).to_have_attribute('data-widok', 'parowanie')
    finally:
        # Karty zamykają się przed serwerem, żeby ich nasłuch nie był liczony jako błąd strony.
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def pierwszy_dzien(b):
    s = serwer('--puste')
    try:
        w = wejdz(b, s, 'wiola')
        expect(sekcja(w, 'Uruchomienie studia')).to_be_visible()
        foto(w, 'pierwszy-dzien')
        for nazwa in w.locator('.studio-menu button').all_inner_texts():
            ekran(w, nazwa)
            foto(w, 'puste-' + re.sub(r'\W', '', nazwa))
        ekran(w, 'Pulpit')
        d = rozwin(w, 'Zacznij od gotowego zestawu')
        d.get_by_role('button', name=re.compile('^Użyj zestawu')).first.click()
        gotowe(w)
        expect(w.locator('[role=status]').first).to_contain_text('Dodano · ')
        ekran(w, 'Karnety')
        assert w.locator('details').count() > 2, 'zestaw dodał ofertę'
        ekran(w, 'Kalendarz')
        d = rozwin(w, 'Zaplanuj zajęcia')
        pole(d, 'Nazwa zajęć', 'Pierwszy bieg')
        klik(w, 'Zapisz w kalendarzu', d)
        stan(w, 'Zaplanowane terminy · 4')
        expect(w.locator('.studio-termin')).to_contain_text('Pierwszy bieg')
        z = wejdz(b, s, 'k1', 'Moje studio', 360, 740)
        for nazwa in z.locator('.studio-menu button').all_inner_texts():
            ekran(z, nazwa)
            foto(z, 'puste-klient-' + re.sub(r'\W', '', nazwa))
    finally:
        # Karty zamykają się przed serwerem, żeby ich nasłuch nie był liczony jako błąd strony.
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        czesci = {'dzien': dzien_studia, 'puste': pierwszy_dzien}
        wybor = os.environ.get('BM_CZESC')
        for nazwa, f in czesci.items():
            if not wybor or wybor == nazwa:
                f(b)
        b.close()
    assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
    assert not bledy, 'błędy strony: ' + ' | '.join(bledy)
    print('OK: dzień studia z urządzeniami, zajęciami na żywo i ligą oraz pierwszy dzień pustego studia')
