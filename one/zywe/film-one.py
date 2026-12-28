"""Przejście przez całe One na filmie: prawdziwy serwer, prawdziwe ekrany w Chromium, zmyśleni ludzie. Bez głosu, z podpisami.
  python3 one/zywe/film-one.py <plik.mp4>
Wymaga Node 24, Playwright i ffmpeg. Oba studia powstają od nowa w katalogu tymczasowym. Film klubu i lustra osobno: film.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import importlib.util, json, os, re, sys, tempfile, time

TU = Path(__file__).parent
sys.dont_write_bytecode = True
def wczytaj(nazwa, plik):
    s = importlib.util.spec_from_file_location(nazwa, TU / plik)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m
F, G = wczytaj('film', 'film.py'), wczytaj('galeria', 'galeria.py')

def pisz(p, tekst):
    """Pytanie wpisane w tempie człowieka, z odpowiedzią na ekranie."""
    i = p.locator('[data-kto=czeslaw]').count()
    pole = p.get_by_label('Pytanie do Wiesława')
    pole.click()
    pole.press_sequentially(tekst, delay=45)
    p.wait_for_timeout(300)
    p.keyboard.press('Enter')
    expect(p.locator('[data-kto=czeslaw]')).to_have_count(i + 1)
    G.gotowe(p, 200)
    p.locator('[data-kto=czlowiek]').last.evaluate("e=>e.scrollIntoView({block:'start',behavior:'smooth'})")

def world(b, kat):
    """Sześć środowisk klatka po klatce. Zegar strony stoi, a każdy krok to 40 ms, więc ruch jest dokładnie ten, który liczy gra. Na żywo, bez karty
    graficznej, nagranie by skakało. O płynności na prawdziwym komputerze ten film nic nie mówi: mierzy ją odbiór na Windows."""
    klatki, nr = kat / 'world', 0
    klatki.mkdir()
    with G.sam_world() as adres:
        p = b.new_page(viewport={'width': 1440, 'height': 720})
        p.on('pageerror', lambda e: G.wady.append('World: ' + str(e)[:200]))
        p.clock.install()
        p.goto(adres)
        for i, _ in enumerate(G.srodowiska(p)):
            if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
            if not p.locator('#trasaPF').is_visible(): p.locator('#wybierzPF').click()
            p.locator('#szlak').select_option(index=i)
            p.locator('#tryb').select_option('trening')
            p.locator('#naped').select_option('symulator')
            G.staly_obraz(p)
            p.wait_for_timeout(500)
            p.clock.pause_at(p.evaluate('Date.now()') / 1000 + 1)
            p.locator('#start').click()
            for krok in range(190):
                p.clock.run_for(40)
                if krok >= 90:
                    p.screenshot(path=str(klatki / ('%05d.jpg' % nr)), type='jpeg', quality=92)
                    nr += 1
            p.locator('#stop').click()
            p.clock.resume()
            p.wait_for_timeout(300)
        p.close()
    F.ff('-framerate', 25, '-i', klatki / '%05d.jpg', '-c:v', 'libx264', '-crf', 16, '-pix_fmt', 'yuv420p', kat / 'world.mp4')
    return kat / 'world.mp4', nr / 25

def main():
    wynik, ujecia = sys.argv[1], []
    os.environ['TZ'] = 'Europe/Warsaw'
    with tempfile.TemporaryDirectory(prefix='one-film-', ignore_cleanup_errors=True) as tmp, sync_playwright() as pw:
        kat = Path(tmp)
        b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None, args=['--enable-unsafe-swiftshader', '--lang=pl-PL'], env=G.PO_POLSKU())
        k = F.Kamera(b, str(kat / 'nagrania'))
        def wejdz(url, osoba, rola=None, szer=1440, wys=720, motyw='ciemny'):
            c = k.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw')
            p = c.new_page()
            p.set_default_timeout(30000)
            p.on('pageerror', lambda e: G.wady.append('błąd strony: ' + str(e)[:200]))
            p.on('response', lambda r: G.wady.append('HTTP %d %s' % (r.status, (r.request.post_data or r.url)[:160])) if r.status >= 400 else None)
            p.goto(url)
            p.wait_for_selector('.osoby article')
            if osoba:
                kliknij_osobe(p, osoba, rola)
            return p
        def kliknij_osobe(p, osoba, rola=None):
            g = p.locator('.osoby article').filter(has=p.get_by_role('heading', name=re.compile('^' + re.escape(osoba)))).get_by_role('button')
            (g.filter(has_text=rola) if rola else g).first.click()
            p.wait_for_selector('header select')
            G.gotowe(p)
        def scena(p, duze, male, sekund, co=None):
            u = F.Ujecie(p)
            p.wait_for_timeout(400)
            u.start()
            co and co()
            p.wait_for_timeout(int(sekund * 1000))
            u.stop()
            ujecia.append((u, duze, male))
            print('ujęcie: %s, %.0f s' % (duze, u.do - u.od), flush=True)
        with G.Studio(kat / 'studio') as s:
            t = wejdz(s.url, None)
            scena(t, 'Jedno kliknięcie i jesteś w środku', 'Żywe studio: ludzie, plany i historia powstały poleceniami produktu. Wszyscy są zmyśleni.', 1.5, lambda: (t.wait_for_timeout(2500), kliknij_osobe(t, 'Filip', 'Trener')))
            scena(t, 'Trener zaczyna dzień', 'Kto dziś trenuje, kto czeka na odpowiedź i kto wymaga uwagi.', 2, lambda: F.przewin(t, 750, 4))
            G.menu(t, 'Wiesław')
            scena(t, 'Wiesław zna zespół po imieniu', 'Odpowiada tylko z danych, na które zawodnik się zgodził.', 5, lambda: pisz(t, 'Jak idzie Ani?'))
            scena(t, 'Zmianę przygotowuje, zatwierdza człowiek', 'Nic się nie zmienia, dopóki trener nie kliknie „Zatwierdź”.', 2.5, lambda: (pisz(t, 'Skróć Ani jutrzejszy bieg do 10 km'), t.wait_for_timeout(3500), t.locator('[data-propozycja]').last.scroll_into_view_if_needed(), t.wait_for_timeout(1200), t.locator('[data-propozycja]').last.get_by_role('button', name='Zatwierdź', exact=True).click(), G.gotowe(t)))
            a = wejdz(s.url, 'Ania Jarzębina')
            scena(a, 'Zawodniczka widzi swój dzień', 'Trening, tydzień, forma, start i jedzenie na jednym ekranie.', 2, lambda: F.przewin(a, 900, 5))
            G.menu(a, 'Plan i wykonanie')
            scena(a, 'Zmiana trenera jest już w planie', 'Jeden plan dla trenera, zawodniczki, kalendarza i studia.', 2.5, lambda: F.przewin(a, 700, 4))
            G.menu(a, 'Wiesław')
            scena(a, 'Analiza treningu, a nie gotowy wierszyk', 'Fakty, hipoteza i rada są osobno. Czego nie ma w danych, tego nie zgaduje.', 6, lambda: pisz(a, 'Jak poszły ostatnie interwały?'))
            G.menu(a, 'Forma i analiza')
            scena(a, 'Forma bez magii', 'Obciążenie, tygodnie, wskaźniki i lista tego, czego brakuje.', 2, lambda: F.przewin(a, 1500, 7))
            G.menu(a, 'Dziennik żywieniowy')
            scena(a, 'Dwa motywy, jeden produkt', 'Jasny i ciemny na każdym ekranie.', 3, lambda: (a.wait_for_timeout(1500), a.locator('.ds-motyw').click(), a.wait_for_timeout(1200), F.przewin(a, 600, 3)))
            a.evaluate('scrollTo(0,0)')
            a.locator('.ds-motyw').click()
            G.menu(a, 'Miasto Dobra')
            scena(a, 'Miasto Dobra', 'Ulica rośnie z prawdziwych kilometrów osób, które się na to zgodziły.', 3, lambda: F.przewin(a, 500, 4))
            for p in (t, a):
                p.context.close()
            plik, dlugosc = world(b, kat)
            ujecia.append((plik, 'World: sześć środowisk, jedna symulacja', 'Metry w World są wirtualne i nigdy nie trafiają do dziennika. Nagrane klatka po klatce.'))
            print('ujęcie: World, %.0f s' % dlugosc, flush=True)
            f = wejdz(s.url, 'Ania Jarzębina', szer=390, wys=844)
            scena(f, 'To samo w telefonie', 'Bez osobnej aplikacji i bez ponownej instalacji.', 2, lambda: (F.przewin(f, 700, 4), f.evaluate('scrollTo(0,0)'), G.menu(f, 'Wiesław'), pisz(f, 'Co mam jutro?'), f.wait_for_timeout(2500)))
            f.context.close()
        with G.Studio(kat / 'klub', '--flagship') as s:
            w = wejdz(s.url, 'Flora')
            G.w_pracy(w)
            G.studio(w, 'Pulpit')
            scena(w, 'Ten sam produkt prowadzi duży klub', '500 klientów, 26 osób zespołu i 56 stanowisk. Kwoty i ludzie są zmyśleni.', 2.5, lambda: F.przewin(w, 700, 4))
            G.studio(w, 'Mapa')
            scena(w, 'Mapa klubu na żywo', 'Kolor, ikona i słowo na każdym stanowisku. Maszyny to symulatory.', 3, lambda: F.przewin(w, 450, 4))
            w.context.close()
            e = k.new_context(viewport={'width': 1440, 'height': 720}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            G.ekran_sali(e, s, kat / 'klub')
            scena(e, 'Arena na ekranie sali', 'Wspólny cel, a każdy ma własny dystans. Na ekranie są pseudonimy, nie nazwiska.', 7)
            e.context.close()
        assert not G.wady, G.wady
        czesci = []
        def z_planszy(nazwa, duze, male, sekund):
            o = F.plansza(b, kat, nazwa, duze, male)
            F.ff('-loop', 1, '-t', sekund, '-i', o, '-vf', 'fade=in:0:12', *F.NA, kat / (nazwa + '.mp4'))
            czesci.append(kat / (nazwa + '.mp4'))
        z_planszy('start', 'BiegaMy One', 'Wydanie laboratoryjne. Ekrany są prawdziwe, ludzie zmyśleni.', 3.5)
        for i, (u, duze, male) in enumerate(ujecia):
            o, gotowe = F.plansza(b, kat, 'pas%d' % i, duze, male, True), isinstance(u, Path)
            uklad = '[0:v]scale=1920:960:flags=lanczos,setsar=1[a]' if gotowe or u.p.viewport_size['width'] > 700 else '[0:v]scale=-2:960:flags=lanczos,setsar=1,pad=1920:960:(ow-iw)/2:0:color=0x141416[a]'
            wejscie, czas = (['-i', u], dlugosc) if gotowe else (['-ss', round(u.od, 2), '-t', round(u.do - u.od, 2), '-i', u.p.video.path()], u.do - u.od)
            F.ff(*wejscie, '-loop', 1, '-i', o, '-filter_complex', uklad + ';[a][1:v]vstack=shortest=1', *F.NA, '-t', round(czas, 2), kat / ('u%d.mp4' % i))
            czesci.append(kat / ('u%d.mp4' % i))
        z_planszy('koniec', 'Jeden trener. Jeden produkt. Jeden Wiesław.', 'Do odbioru w Centrum II.', 3.5)
        (kat / 'lista').write_text(''.join("file '%s'\n" % c for c in czesci))
        F.ff('-f', 'concat', '-safe', 0, '-i', kat / 'lista', '-c', 'copy', '-movflags', '+faststart', wynik)
        b.close()
    print('Film: ' + wynik)

if __name__ == '__main__':
    main()
