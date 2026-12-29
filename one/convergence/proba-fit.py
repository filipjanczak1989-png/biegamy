"""Pełny przepływ FIT w prawdziwym Chromium, w interfejsie One połączonym z Heritage i Genesis.
Plik FIT jest dekodowany w przeglądarce. Serwer w katalogu tymczasowym, dane syntetyczne.
Każde żądanie poza adres lokalny jest blokowane i kończy próbę błędem."""
import subprocess
from pathlib import Path
from subprocess import Popen, PIPE, run
from playwright.sync_api import sync_playwright, expect
import json, os, tempfile, urllib.error, urllib.request

ONE = Path(__file__).parent.parent
zrzuty = os.environ.get('BM_ZRZUTY')
obce, bledy, odmowy = [], [], []

def node(kod):
    return run(['node', '--no-warnings', '--input-type=module', '-e', kod], cwd=ONE, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), capture_output=True, check=True).stdout

def api(typ, q=None, sesja=None):
    def wyslij(typ, q, rewizja):
        dane = json.dumps({'typ': typ, 'q': q, 'sesja': sesja, 'rewizja': rewizja}).encode()
        z = urllib.request.Request(url + '/v1', dane, {'Content-Type': 'application/json', 'Origin': url})
        with urllib.request.urlopen(z) as o:
            return json.load(o)
    return wyslij(typ, q or {}, wyslij('kontekst', {}, None)['rewizja'] if sesja else None)

def trasa(route):
    if route.request.url.startswith(url):
        return route.continue_()
    obce.append(route.request.url)
    route.abort()

def karta(konto, rola=None, szer=1100):
    k = b.new_context(viewport={'width': szer, 'height': 900})
    k.route('**/*', trasa)
    p = k.new_page()
    p.set_default_timeout(20000)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: odmowy.append((r.status, (r.request.post_data_json or {}).get('typ'))) if r.status >= 400 else None)
    p.goto(url)
    p.locator('.konta button').filter(has_text=konto).click()
    if rola:
        expect(p.get_by_role('heading', name='Planowanie')).to_be_visible()
        gotowe(p)
        wybor = p.get_by_label('Kontekst')
        wybor.select_option(wybor.locator('option').filter(has_text=rola).first.get_attribute('value'))
    gotowe(p)
    return p

def gotowe(p):
    expect(p.locator('[inert]')).to_have_count(0)

def klik(p, nazwa, nr=0):
    p.get_by_role('button', name=nazwa, exact=True).nth(nr).click()
    gotowe(p)

def dom(p):
    klik(p, 'Wróć do tygodnia')

def foto(p, nazwa):
    if zrzuty:
        p.screenshot(path=str(Path(zrzuty) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa

def profil(p, nazwa):
    klik(p, 'Profil')
    p.get_by_label('Moja nazwa').fill(nazwa)
    p.get_by_label('Widoczność').select_option('publiczny')
    klik(p, 'Zapisz profil')

def wczytaj(p, plik, nr):
    klik(p, 'Historia')
    klik(p, 'Odcinki z biegu nr ' + str(nr))
    p.locator('.fit-lapy summary').first.click()
    p.locator('.fit-lapy input[type=file]').set_input_files(plik)
    expect(p.locator('body')).to_contain_text('13 okrążeń')
    klik(p, 'Zatwierdź przypisania')
    expect(p.locator('body')).to_contain_text('Etapy z pomiarem · 8 z 8')

def otworz_fit(p):
    klik(p, 'Moje wpisy FIT i GPX')
    klik(p, 'Sprawdź zapis FIT w dzienniku')

def zlec(konto, trener, org, data):
    q = json.loads(node("import {zlecenie} from './convergence/fit-probny.mjs';console.log(JSON.stringify(zlecenie('%s','%s')))" % (konto, data)))
    api('zlecBieg', q, api('zmien', {'org': org, 'rola': 'trener'}, api('demo', {'konto': trener})))

with tempfile.TemporaryDirectory() as dir, Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=ONE / 'convergence', creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        serwer.stdout.readline()
        plik = Path(dir) / 'syntetyczny.fit'
        plik.write_bytes(node("import {probaFit} from './syntetyczny-fit.mjs';process.stdout.write(Buffer.from(probaFit()))"))
        gpx = Path(dir) / 'syntetyczny.gpx'
        gpx.write_bytes(node("import {probaGpx} from './syntetyczny-fit.mjs';process.stdout.write(Buffer.from(probaGpx()))"))
        # Ten sam bieg z drugiego i trzeciego zegarka: start różni się o sekundy.
        podobne = [Path(dir) / ('podobny-' + s + '.gpx') for s in ('10', '20')]
        for p in podobne:
            p.write_bytes(gpx.read_bytes().replace(b'08:00:00Z', b'08:00:' + p.stem[-2:].encode() + b'Z'))
        zlec('b2', 'demo', 'bm', '2026-03-03')
        zlec('s1', 'solo', 'klub', '2026-03-03')
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            # Zawodniczka i znajomy w tej samej organizacji.
            a = karta('Zawodnik 02')
            profil(a, 'Anna')
            z = karta('Studio • trzy role', 'Zawodnik', 390)
            klik(z, 'Wczytaj dwie próbki')
            klik(z, 'To ten sam trening')
            profil(z, 'Kuba')
            klik(a, 'Odśwież widok')
            klik(a, 'Zaproś')
            klik(z, 'Odśwież widok')
            klik(z, 'Przyjmij')
            dom(a)
            dom(z)
            # Plik FIT, przypisanie etapów. Import niczego jeszcze nie nalicza.
            wczytaj(a, str(plik), 1)
            dom(a)
            klik(a, 'Cele')
            expect(a.locator('body')).to_contain_text('Wkład do celu One w tygodniu importu · 0 km · 0%')
            dom(a)
            # Jawne zatwierdzenie z możliwością rezygnacji.
            klik(a, 'Historia')
            otworz_fit(a)
            klik(a, 'Anuluj dodawanie')
            klik(a, 'Sprawdź zapis FIT w dzienniku')
            expect(a.locator('body')).to_contain_text('12 km. Zapiszesz cały bieg z przerwami')
            klik(a, 'Potwierdzam dodanie FIT do dziennika')
            expect(a.locator('body')).to_contain_text('Zatwierdzono w dzienniku One')
            foto(a, 'fit-zatwierdzony')
            klik(a, 'Odśwież realizację planu')
            otworz_fit(a)
            expect(a.locator('body')).to_contain_text('Zatwierdzono w dzienniku One')
            dom(a)
            # Cel, odznaki, publikacja za osobną zgodą.
            klik(a, 'Cele')
            expect(a.locator('body')).to_contain_text('Wkład do celu One w tygodniu importu · 12 km · 40%')
            foto(a, 'fit-cele')
            dom(a)
            klik(a, 'Odznaki')
            expect(a.locator('.kolekcja article').first).to_be_visible()
            foto(a, 'fit-odznaki')
            dom(a)
            klik(z, 'Społeczność')
            expect(z.locator('body')).not_to_contain_text('12 km')
            klik(a, 'Społeczność')
            a.locator('summary').filter(has_text='Udostępnij').first.click()
            a.get_by_label('Zgadzam się na publikację', exact=False).check()
            klik(a, 'Opublikuj znajomym')
            klik(z, 'Odśwież widok')
            expect(z.locator('body')).to_contain_text('Trening · 12 km')
            z.get_by_label('Komentarz', exact=True).fill('Brawo za interwały!')
            klik(z, 'Dodaj komentarz')
            foto(z, 'fit-spolecznosc-telefon')
            dom(a)
            klik(a, 'Wiadomości')
            klik(a, 'Przeczytano · Komentarz')
            dom(a)
            # Wycofanie przypisania cofa wpis w dzienniku. Cel spada do zera, historia odznak zostaje.
            klik(a, 'Historia')
            klik(a, 'Moje wpisy FIT i GPX')
            klik(a, 'Otwórz wpis FIT nr 1')
            a.locator('summary').filter(has_text='Wycofaj przypisanie FIT').click()
            expect(a.locator('body')).to_contain_text('Zatwierdzony wpis FIT zostanie wycofany z dziennika')
            klik(a, 'Potwierdź wycofanie przypisania')
            dom(a)
            klik(a, 'Cele')
            expect(a.locator('body')).to_contain_text('Wkład do celu One w tygodniu importu · 0 km · 0%')
            dom(a)
            klik(a, 'Odznaki')
            expect(a.locator('.kolekcja article').first).to_be_visible()
            # Bieg GPX bez planu: jest na liście od razu, raz i także po przeładowaniu. Komunikat o duplikacie nie stoi obok pustej listy.
            dom(a)
            klik(a, 'Historia')
            klik(a, 'Moje wpisy FIT i GPX')
            lista = a.locator('.linia').filter(has_text='Bieg bez planu · GPX')
            expect(lista).to_have_count(0)
            a.locator('summary').filter(has_text='Dodaj bieg GPX lub TCX bez planu').click()
            for komunikat in ('Bieg GPX zapisany w dzienniku', 'Ten ślad jest już w dzienniku'):
                a.locator('.samodzielny-gpx input').set_input_files(str(gpx))
                klik(a, 'Potwierdzam zapis GPX do dziennika')
                expect(a.locator('.samodzielny-gpx')).to_contain_text(komunikat)
                expect(lista).to_have_count(1)
                expect(lista).to_contain_text('1,001 km · 3:30 z postojami')
                expect(lista).to_contain_text('W dzienniku. Liczy się raz')
            foto(a, 'gpx-bez-planu')
            dom(a)
            # Wycofanie w dzienniku widać na liście, a pusta lista mówi o obu drogach.
            wpis = a.locator('.importy details').filter(has_text='GPX · szacunek')
            wpis.locator('summary').first.click()
            wpis.get_by_role('button', name='Wycofaj z raportu').click()
            gotowe(a)
            klik(a, 'Historia')
            klik(a, 'Moje wpisy FIT i GPX')
            expect(lista).to_contain_text('Wycofany z dziennika')
            # Podobny trening to pytanie, a nie koniec drogi. Bez odpowiedzi nic się nie zapisuje.
            a.locator('summary').filter(has_text='Dodaj bieg GPX lub TCX bez planu').click()
            a.locator('.samodzielny-gpx input').set_input_files(str(podobne[0]))
            klik(a, 'Potwierdzam zapis GPX do dziennika')
            expect(lista).to_have_count(2)
            assert not odmowy, odmowy
            a.locator('.samodzielny-gpx input').set_input_files(str(podobne[1]))
            klik(a, 'Potwierdzam zapis GPX do dziennika')
            expect(a.locator('.samodzielny-gpx')).to_contain_text('Masz już podobny trening: 3 marca 2026 · 1,001 km · plik GPX. Jeśli to ten sam, nic nie rób, jest już w dzienniku.')
            expect(lista).to_have_count(2)
            foto(a, 'gpx-podobny-trening')
            klik(a, 'To osobny trening, zapisz go')
            expect(a.locator('.samodzielny-gpx')).to_contain_text('Bieg GPX zapisany w dzienniku')
            expect(lista).to_have_count(3)
            dom(a)
            # Przywracany wpis pyta tak samo jak nowy.
            wpis = a.locator('.importy details').filter(has_text='GPX · szacunek').filter(has_text='wycofano')
            wpis.locator('summary').first.click()
            wpis.get_by_role('button', name='Przywróć do raportu').click()
            gotowe(a)
            expect(wpis.locator('.podobne')).to_contain_text('Masz już podobny trening')
            foto(a, 'dziennik-przywroc-podobny')
            wpis.get_by_role('button', name='To osobny trening, zapisz go').click()
            gotowe(a)
            expect(wpis).to_have_count(0)
            # Ręczny wpis tego samego biegu, z godziną z pamięci.
            a.locator('summary').filter(has_text='Dodaj bieg ręcznie').click()
            for pole, wartosc in (('Data biegu', '2026-03-03'), ('Start biegu', '09:10'), ('Dystans biegu (km)', '1'), ('Czas (minuty)', '4')):
                a.get_by_label(pole, exact=True).fill(wartosc)
            klik(a, 'Sprawdź bieg')
            klik(a, 'Zapisz bieg ręczny')
            expect(a.locator('.reczny')).to_contain_text('Masz już podobny trening')
            foto(a, 'reczny-podobny-trening')
            klik(a, 'To osobny trening, zapisz go')
            expect(a.locator('.importy summary').filter(has_text='Wpis ręczny · 2026-03-03 · 1 km')).to_have_count(1)
            assert odmowy == [(409, 'zapiszGpx'), (409, 'koryguj'), (409, 'zapiszReczny')], odmowy
            odmowy.clear()
            klik(z, 'Wróć do tygodnia')
            klik(z, 'Historia')
            klik(z, 'Moje wpisy FIT i GPX')
            expect(z.locator('body')).to_contain_text('Nie masz jeszcze wpisów FIT ani GPX. Otwórz odcinki biegu w kalendarzu i wybierz plik albo dodaj bieg GPX bez planu.')
            assert not odmowy, odmowy
            # Organizacja z listy One, ale bez dopuszczenia w Genesis: zapis odrzucony, dziennik pusty.
            k = karta('Zawodnik klubu')
            wczytaj(k, str(plik), 1)
            klik(k, 'Moje wpisy FIT i GPX')
            # Ekran nie proponuje zapisu, którego serwer nie przyjmie, a serwer pytany wprost nadal odmawia.
            expect(k.locator('body')).to_contain_text('Zapis biegów z plików do dziennika nie jest włączony w tej organizacji.')
            expect(k.get_by_role('button', name='Sprawdź zapis FIT w dzienniku')).to_have_count(0)
            expect(k.get_by_text('Dodaj bieg GPX lub TCX bez planu')).to_have_count(0)
            assert not odmowy, odmowy
            sesja = api('demo', {'konto': 's1'})
            assert api('prawoImportu', {}, sesja) == {'zapis': False}
            [wpis] = api('rejestrFit', {}, sesja)['wpisy']
            for typ, q in (('zapiszGpx', {}), ('heritage', {'typ': 'zatwierdzImport', 'id': wpis['id'], 'plan': wpis['plan'], 'wersja': wpis['wersja'], 'klucz': 'wprost'})):
                try:
                    api(typ, q, sesja)
                    raise AssertionError('serwer przyjął zapis bez dopuszczenia: ' + typ)
                except urllib.error.HTTPError as e:
                    assert e.code == 403, (typ, e.code)
            foto(k, 'fit-bez-dopuszczenia')
            assert api('porownaj', {}, api('demo', {'konto': 's1'}))['wpisy'] == []
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not bledy, bledy
        print('OK · FIT w przeglądarce: plik, przypisanie, rezygnacja, zatwierdzenie, plan, cel, odznaki, publikacja, komentarz, skrzynka, wycofanie, bieg GPX bez planu na liście, podobny trening jako pytanie, organizacja bez dopuszczenia')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=10)
