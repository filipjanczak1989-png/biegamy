"""Inteligentna siłownia w prawdziwym Chromium: droga klientki od powitania do wpisu w dzienniku, dzień recepcji i właścicielki,
arena na ścianie, serwis, wdrożenie, księgowość, kierownik i operator. Maszyny udaje symulator, który mówi publicznym kontraktem.
Każde żądanie poza adres lokalny kończy próbę błędem."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import importlib.util, os, re, sys

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('studio_os', Path(__file__).with_name('proba-studio-os.py'))
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
klik, stan, wejdz, rozwin, sekcja, karta, gotowe = P.klik, P.stan, P.wejdz, P.rozwin, P.sekcja, P.karta, P.gotowe
SZER = {'telefon': (390, 844), 'biurko': (1360, 900)}

def pole(gdzie, etykieta, wartosc):
    # Tu etykiety bywają dłuższe niż słowo, od którego się zaczynają. Liczy się pierwsze widoczne pole.
    f = gdzie.get_by_label(re.compile('^' + re.escape(etykieta))).locator('visible=true').first
    if f.evaluate('e => e.tagName') == 'SELECT':
        f.select_option(f.locator('option', has_text=wartosc).first.get_attribute('value'))
    else:
        f.fill(wartosc)

def ekran(p, nazwa):
    P.ekran(p, nazwa)

def foto(p, nazwa, urzadzenie=False):
    P.foto(p, 'silownia-' + nazwa, urzadzenie)

def przeglad(p, kto, pomin=()):
    """Każdy ekran z menu otwiera się, ma treść i nie przewija się w bok."""
    nazwy = p.locator('.studio-menu button').all_inner_texts()
    for n in nazwy:
        if n in pomin:
            continue
        ekran(p, n)
        tekst = p.locator('.studio-ekran').inner_text()
        assert 'Nie udało się odczytać' not in tekst and 'nie ma dostępu' not in tekst, (kto, n, tekst[:300])
        foto(p, kto + '-' + re.sub(r'\W+', '-', n.lower()))
    return nazwy

def symulator(s, kod, rodzaj):
    m = Popen(['node', '--no-warnings', 'symulator.mjs', s.info['url'], kod, rodzaj], cwd=Path(__file__).parent.parent / 'studio', stdout=PIPE, text=True)
    assert m.stdout.readline().strip() == 'sparowano'
    return m

def kod_maszyny(w, nazwa, stanowisko):
    ekran(w, 'Stanowiska')
    d = rozwin(w, 'Dodaj urządzenie')
    pole(d, 'Co to jest', 'Bieżnia albo rower')
    pole(d, 'Nazwa', nazwa)
    pole(d, 'Stanowisko', stanowisko)
    klik(w, 'Dodaj urządzenie', d)
    stan(w, 'Dodano. Teraz je sparuj.')
    klik(w, 'Sparuj', sekcja(w, 'Urządzenia').locator('li', has_text=nazwa))
    return w.locator('[data-kod] strong').inner_text()

def klientka(b):
    """Droga klientki: zgoda, zaproszenie, karta, plan na maszynie, wynik do dziennika i arena."""
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        ekran(w, 'Klub')
        d = w.locator('details', has=w.locator('summary', has_text='Regulamin obiektu')).last
        d.locator('summary').click()
        pole(d, 'Nowa treść', 'Szanujemy siebie i sprzęt. Po treningu wycieramy maszynę.')
        klik(w, 'Opublikuj · Regulamin obiektu', d)
        stan(w, 'Opublikowano nową wersję.')
        d = rozwin(w, 'Zdjęcia')
        pole(d, 'Co jest na zdjęciu', 'Strefa cardio')
        d.locator('input[type=file]').set_input_files({'name': 'z.png', 'mimeType': 'image/png', 'buffer': P.png(320)})
        klik(w, 'Dodaj zdjęcie', d)
        assert w.locator('.studio-galeria img').first.evaluate('i => i.naturalWidth') > 100
        ekran(w, 'Recepcja')
        d = rozwin(w, 'Limit osób i zaproszenia')
        pole(d, 'Najwięcej osób naraz', '40')
        pole(d, 'Ile gości', '2')
        klik(w, 'Zapisz limit', d)
        stan(w, 'Zapisano limit.')

        # Dwie symulowane bieżnie i ekran na ścianie.
        sciana = P.urzadzenie(b, s, w, 'Ekran informacyjny', 'Ekran główny')
        tablet = P.urzadzenie(b, s, w, 'Tablet', 'Tablet przy bieżni', 'Bieżnia 1', 1024, 768)
        maszyny.append(symulator(s, kod_maszyny(w, 'Bieżnia S1', 'Bieżnia 1'), 'bieznia'))

        # Klientka: powitanie, zgoda, wejście kartą, plan na maszynie, wynik do dziennika.
        z = wejdz(b, s, 'k3', 'Moje studio', *SZER['telefon'])
        expect(z.locator('.studio-powitanie')).to_contain_text('Cześć, Zosia! Dzisiaj masz w planie')
        foto(z, 'powitanie')
        ekran(z, 'Konto')
        d = rozwin(z, 'Regulamin obiektu')
        klik(z, 'Akceptuję · Regulamin obiektu', d)
        stan(z, 'Zapisano akceptację.')
        klik(z, 'Utwórz jednorazowe zaproszenie')
        gosc = z.locator('.studio-kod strong').inner_text()
        foto(z, 'konto')
        r = wejdz(b, s, 'rita', szer=1100)
        d = rozwin(r, 'Gość z zaproszeniem')
        pole(d, 'Kod gościa', gosc)
        klik(r, 'Wpuść gościa', d)
        stan(r, 'Gość wpuszczony. Kod już nie zadziała.')
        d = rozwin(r, 'Karta, opaska albo telefon klienta')
        pole(d, 'Klient', 'Zosia Klon')
        pole(d, 'Przyłóż do czytnika', 'KARTA-0451-77')
        klik(r, 'Przypisz identyfikator', d)
        assert 'KARTA-0451' not in r.locator('main').inner_text(), 'numer karty nie wraca na ekran'
        r.get_by_label('Karta, opaska albo kod kreskowy').fill('KARTA-0451-77')
        r.get_by_label('Karta, opaska albo kod kreskowy').press('Enter')
        expect(r.locator('.studio-decyzja')).to_contain_text('Może wejść')
        foto(r, 'decyzja')
        r.get_by_role('button', name='Wpuść na zajęcia · 18:00 Interwały z Tomkiem').click()
        gotowe(r)
        expect(sekcja(r, 'Teraz w obiekcie')).to_contain_text('Zosia Klon')
        ekran(z, 'Dziś')
        klik(z, 'Przygotuj trening')
        pole(z.locator('main'), 'Wolne teraz', 'Bieżnia 1')
        klik(z, 'Ustaw na stanowisku')
        expect(tablet.locator('main')).to_contain_text('Cześć, Zosia!')
        tablet.get_by_role('button', name='Zacznij').click()
        expect(tablet.locator('.u-pomiary')).to_contain_text('km/h')
        ekran(w, 'Mapa')
        w.locator('.studio-plan g[data-cel]', has_text='Bieżnia').first.click()
        expect(w.locator('.studio-szczegoly')).to_contain_text('W użyciu')
        expect(w.locator('.studio-szczegoly')).to_contain_text('km/h')
        foto(w, 'mapa')
        tablet.wait_for_timeout(3500)
        foto(tablet, 'stanowisko', True)
        tablet.get_by_role('button', name='Zakończ trening').click()
        expect(tablet.locator('main')).to_contain_text('Wolne stanowisko')
        assert 'Zosia' not in tablet.locator('main').inner_text(), 'po treningu ekran zapomina osobę'
        ekran(z, 'Dziś')
        k = sekcja(z, 'Trening ze studia czeka')
        expect(k).to_contain_text('wynik z symulatora, nie z maszyny')
        foto(z, 'wynik')
        klik(z, 'Dodaj do dziennika', k)
        stan(z, 'Trening jest w Twoim dzienniku.')
        assert sekcja(z, 'Trening ze studia czeka').count() == 0

        # Arena: każdy ma własny cel, ściana nie zna nazwisk.
        ekran(w, 'Arena')
        klik(w, 'Otwórz arenę')
        ekran(z, 'Arena')
        pole(z.locator('main'), 'Twoja maszyna', 'Bieżnia 1')
        pole(z.locator('main'), 'Twój cel w metrach', '100')
        pole(z.locator('main'), 'Pseudonim na ekran', 'Ważka')
        klik(z, 'Zajmij tor')
        expect(z.locator('.studio-arena')).to_contain_text('Ważka')
        ekran(w, 'Arena')
        klik(w, 'Wspólny start')
        expect(sciana.locator('.studio-arena')).to_contain_text('Ważka')
        expect(sciana.locator('.studio-arena .zrodlo').first).to_have_text('symulacja')
        assert 'Zosia' not in sciana.locator('main').inner_text()
        sciana.wait_for_timeout(5000)
        assert int(re.search(r'\d+', sciana.locator('.studio-tory strong').first.inner_text()).group()) > 0, 'tor rośnie z pomiarów'
        foto(sciana, 'arena-sciana', True)
        foto(w, 'arena')
        foto(z, 'arena-telefon')
        klik(w, 'Zakończ arenę')
        expect(sekcja(w, 'Sezon studia')).to_contain_text('czeka na pierwszy pomiar')

    finally:
        for m in maszyny:
            m.kill()
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def sprzedaz(b):
    """Cennik, sprzedaż próbna, rozrachunek, analizy z wydrukiem i zapytania."""
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        # Oferta z zasadami i cenami, dokumenty, limit gości.
        ekran(w, 'Karnety')
        d = rozwin(w, 'Dodaj do oferty')
        pole(d, 'Nazwa', 'Open miesięczny')
        pole(d, 'Cena', '149')
        klik(w, 'Dodaj karnet do oferty', d)
        ekran(w, 'Cennik')
        k = sekcja(w, 'Open miesięczny')
        k.locator('summary').click()
        pole(k, 'VAT', '8%')
        k.get_by_label('Można odnawiać').check()
        klik(w, 'Zapisz zasady · Open miesięczny', k)
        expect(sekcja(w, 'Open miesięczny')).to_contain_text('odnawialny')
        r = wejdz(b, s, 'rita', szer=1100)
        # Sprzedaż próbna: umowa, wpłata, zaległość, zwrot i kod.
        ekran(w, 'Kasa')
        d = rozwin(w, 'Dodaj kod')
        pole(d, 'Kod', 'START20')
        pole(d, 'Do czego służy', 'Pierwszy miesiąc')
        klik(w, 'Dodaj kod', d)
        ekran(r, 'Kasa')
        k = sekcja(r, 'Nowa sprzedaż')
        pole(k, 'Klient', 'Lech Buk')
        pole(k, 'Co sprzedajesz', 'Open miesięczny')
        pole(k, 'Zapłata', 'Zapłaci później')
        pole(k, 'Kod rabatowy', 'START20')
        k.get_by_label('Odnawiaj co okres').check()
        klik(r, 'Sprzedaj (próba)', k)
        stan(r, 'Sprzedano · Open miesięczny. Do zapłaty: 119,20 zł.')
        klik(r, 'Rozrachunek · Lech Buk')
        klik(r, 'Zapisz wpłatę')
        expect(sekcja(r, 'Do zapłaty')).to_contain_text('Nikt nie ma zaległości')
        foto(r, 'kasa')
        ekran(w, 'Kasa')
        expect(sekcja(w, 'Umowy odnawialne')).to_contain_text('Lech Buk')
        w.get_by_role('button', name=re.compile('^Podgląd dokumentu')).first.click()
        expect(w.locator('.studio-dokument')).to_contain_text('To nie jest faktura')
        ekran(w, 'Analizy')
        expect(sekcja(w, 'Zrealizowane w okresie')).to_contain_text('119,20 zł')
        expect(sekcja(w, 'Prognoza')).to_contain_text('nie przychód')
        with w.expect_download() as pobrane:
            w.get_by_role('button', name='Pobierz CSV').click()
        gotowe(w)
        assert 'SYMULACJA' in Path(pobrane.value.path()).read_text('utf-8-sig')
        w.emulate_media(media='print')
        w.evaluate("document.body.dataset.druk='raport'")
        assert w.locator('.studio-menu').evaluate('e => getComputedStyle(e).visibility') == 'hidden'
        pdf = w.pdf(format='A4')
        assert pdf[:4] == b'%PDF' and len(pdf) > 8000
        if P.zrzuty:
            (Path(P.zrzuty) / 'silownia-raport.pdf').write_bytes(pdf)
        w.evaluate("delete document.body.dataset.druk")
        w.emulate_media(media='screen')

        # Zapytanie: tylko za zgodą, od rozmowy do próby.
        ekran(r, 'Zapytania')
        k = sekcja(r, 'Nowe zapytanie')
        pole(k, 'Imię', 'Ada')
        pole(k, 'Telefon albo e-mail', '600 000 000')
        klik(r, 'Zapisz zapytanie', k)
        expect(r.locator('[role=status]').first).not_to_have_text('Zapisano zapytanie.')
        k.get_by_label('Osoba zgodziła się na kontakt').check()
        klik(r, 'Zapisz zapytanie', k)
        stan(r, 'Zapisano zapytanie.')
        r.locator('.studio-lejek .studio-termin', has_text='Ada').click()
        gotowe(r)
        pole(r.locator('main'), 'O czym', 'Chce zacząć od spokojnych godzin')
        klik(r, 'Dopisz kontakt')
        expect(sekcja(r, 'Historia')).to_contain_text('spokojnych godzin')
        foto(r, 'zapytanie')

    finally:
        for m in maszyny:
            m.kill()
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def obiekt(b):
    """Usterka z naklejki, technik, dopuszczenie, edytor mapy i wgląd operatora za zgodą."""
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        # Naklejka QR, usterka, technik, dopuszczenie przez kierownictwo.
        h = karta(b, s, *SZER['telefon'])
        sesja = P.polecenie(s, 'sesja k1')
        h.goto(s.info['url'] + '/odbior')
        h.evaluate("x => sessionStorage.setItem('one-wejscie', x)", sesja)
        ekran(w, 'Serwis')
        klik(w, 'Pokaż naklejki do druku')
        assert w.locator('.studio-naklejki svg').count() >= 4
        ekran(w, 'Mapa')
        cel = w.locator('.studio-plan g[data-cel]', has_text='Rower').first.get_attribute('data-cel')
        h.goto(s.info['url'] + '/#usterka-' + cel)
        expect(h.locator('.studio-szczegoly')).to_contain_text('Rower 1')
        pole(h.locator('.studio-szczegoly'), 'Co się dzieje', 'Skrzypi korba')
        klik(h, 'Zgłoś obsłudze')
        stan(h, 'Zgłoszono. Dziękujemy!')
        foto(h, 'usterka')
        ekran(w, 'Serwis')
        k = w.locator('.studio-stanowisko', has_text='Skrzypi korba')
        k.locator('summary', has_text='Przydziel technika').click()
        pole(k, 'Kto naprawia', 'Sewer Kruk')
        klik(w, 'Przydziel', k)
        t = wejdz(b, s, 'serwis', szer=1000)
        k = t.locator('.studio-stanowisko', has_text='Skrzypi korba')
        expect(k).to_contain_text('Twoje zadanie')
        k.locator('summary', has_text='Zakończ naprawę').click()
        pole(k, 'Co zrobiono', 'Dokręcono i nasmarowano')
        klik(t, 'Zamknij naprawę', k)
        assert t.get_by_role('button', name='Dopuszczam do użytku').count() == 0
        ekran(w, 'Serwis')
        expect(w.locator('.studio-stanowisko', has_text='Skrzypi korba')).to_contain_text('czeka na dopuszczenie')
        foto(w, 'serwis')
        klik(w, 'Dopuszczam do użytku')
        stan(w, 'Urządzenie wraca do użytku.')

        # Edytor mapy działa z klawiatury i zapisuje układ.
        ekran(w, 'Mapa')
        klik(w, 'Dopasuj mapę do obiektu')
        g = w.locator('.studio-plan g[tabindex]', has_text='Rower').first
        g.focus()
        for _ in range(3):
            w.keyboard.press('ArrowDown')
        foto(w, 'edytor')
        klik(w, 'Zapisz mapę')
        stan(w, 'Zapisano mapę.')
        expect(w.get_by_role('button', name='Zmień układ mapy')).to_be_visible()

        # Operator prosi o wgląd, właścicielka decyduje, każdy odczyt zostawia ślad.
        a = wejdz(b, s, 'nadzor', 'Studio OS · pakiety funkcji')
        ekran(a, 'Chmura')
        k = sekcja(a, 'Studio Las')
        k.locator('summary', has_text='Dostęp wsparcia').click()
        pole(k, 'Po co', 'Tablet przy bieżni milczy')
        klik(a, 'Poproś o dostęp · Studio Las', k)
        ekran(w, 'Wsparcie')
        klik(w, 'Zgadzam się na 30 min')
        ekran(a, 'Chmura')
        k = sekcja(a, 'Studio Las')
        k.locator('summary', has_text='Dostęp wsparcia').click()
        klik(a, 'Obejrzyj ustawienia · Studio Las', k)
        assert not re.search('Zosia|Hania|Lech', a.locator('main').inner_text()), 'operator nie widzi klientów'
        foto(a, 'chmura')
        ekran(w, 'Wsparcie')
        expect(w.locator('.studio-wiersz').first).to_contain_text('Odczyty:')
        expect(w.locator('.studio-wiersz').first).not_to_contain_text('Bez odczytów')

    finally:
        for m in maszyny:
            m.kill()
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def role(b):
    """Każda rola otwiera każdy swój ekran, właścicielka także na telefonie."""
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        # Role: każda widzi swoje ekrany i wszystkie się otwierają.
        n = przeglad(w, 'wlasciciel')
        assert {'Mapa', 'Arena', 'Kasa', 'Zapytania', 'Serwis', 'Urządzenia', 'Analizy', 'Sieć klubów', 'Wdrożenie'} <= set(n), n
        przeglad(wejdz(b, s, 'rita', szer=1100), 'recepcja')
        przeglad(wejdz(b, s, 'k3', 'Moje studio', *SZER['telefon']), 'klient')
        n = przeglad(wejdz(b, s, 'serwis', szer=1000), 'technik')
        assert not {'Kasa', 'Klienci', 'Zapytania', 'Analizy'} & set(n), n
        c = wejdz(b, s, 'tomek', 'Zajęcia w studiu', 1200)
        n = przeglad(c, 'trener')
        assert not {'Kasa', 'Klienci', 'Zapytania', 'Analizy'} & set(n), n
        przeglad(wejdz(b, s, 'nadzor', 'Studio OS · pakiety funkcji'), 'operator')
        # Telefon właścicielki: te same ekrany w wąskim oknie.
        w.set_viewport_size({'width': 390, 'height': 844})
        przeglad(w, 'wlasciciel-telefon')
    finally:
        for m in maszyny:
            m.kill()
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def nowy_klub(b):
    """Pusty klub: wzór, firma, próby i lista gotowości. Następny właściciel przechodzi tę drogę sam."""
    s = P.serwer('--puste')
    try:
        w = wejdz(b, s, 'wiola')
        if 'Wdrożenie' not in w.locator('.studio-menu').inner_text():
            raise AssertionError('brak kreatora')
        ekran(w, 'Wdrożenie')
        k = sekcja(w, 'Dane firmy')
        pole(k, 'Nazwa firmy', 'Świetlik Fitness')
        klik(w, 'Zapisz firmę', k)
        stan(w, 'Zapisano dane firmy.')
        k = sekcja(w, 'Zacznij od wzoru')
        pole(k, 'Wzór', 'Małe studio')
        klik(w, 'Zastosuj wzór', k)
        expect(w.locator('[role=status]').first).to_contain_text('Dodano elementów')
        k = sekcja(w, 'Trzy próby')
        pole(k, 'Co sprawdzić', 'Rezerwację')
        klik(w, 'Zrób próbę', k)
        expect(k).to_contain_text('Wolny termin')
        foto(w, 'wdrozenie')
    finally:
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        for nazwa, f in {'klientka': klientka, 'sprzedaz': sprzedaz, 'obiekt': obiekt, 'role': role, 'klub': nowy_klub}.items():
            if os.environ.get('BM_CZESC', nazwa) == nazwa:
                f(b)
        b.close()
    assert not P.obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(P.obce)))
    assert not P.bledy, 'błędy strony: ' + ' | '.join(P.bledy)
    print('OK: droga klientki, arena, kasa, zapytania, serwis, wsparcie, wszystkie role i wdrożenie nowego klubu')
