"""Galeria z działającego One: prawdziwy serwer, prawdziwe ekrany w Chromium, zmyśleni ludzie. Nic tu nie jest makietą.
  python3 one/zywe/galeria.py <pusty katalog> [nazwa ujęcia…]
Wymaga Node 24, Playwright i pakietów z one/instaluj.mjs. Oba studia powstają od nowa w katalogu tymczasowym. Zrzut z wadą kończy próbę błędem."""
from contextlib import contextmanager
from pathlib import Path
from subprocess import Popen, PIPE, STDOUT
from playwright.sync_api import sync_playwright, expect
import importlib.util, json, os, re, sys, tempfile, time

TU, ONE = Path(__file__).parent, Path(__file__).parent.parent
sys.dont_write_bytecode = True
SLADY = re.compile(r'undefined|Invalid Date|\bNaN\b|\bnull\b|\[object|(?<![\d.])\d+[.,]\d{4,}|Nie udało się dokończyć')
wady, spis = [], []

class Studio:
    """Jedno żywe studio na czas ujęć. Zatrzymuje się razem z nimi."""
    def __init__(self, kat, *flagi):
        self.p = Popen(['node', '--no-warnings', str(TU / 'start.mjs'), *flagi], env={**os.environ, 'BM_ZYWE': str(kat)}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8')
        self.url = next(re.match(r'http://127\.0\.0\.1:\d+', l).group(0) for l in self.p.stdout if l.startswith('http://127.0.0.1:'))
    def __enter__(self):
        return self
    def __exit__(self, *_):
        self.p.stdin.close()
        self.p.wait(timeout=40)

# Pola daty i godziny rysuje sama przeglądarka, w swoim języku. U Dyrektora mówi po polsku, więc tutaj też.
PO_POLSKU = lambda: {**os.environ, 'LANGUAGE': 'pl', 'LANG': 'pl_PL.UTF-8'}

def gotowe(p, ile=700):
    p.wait_for_function("()=>!document.querySelector('main')?.inert&&!document.querySelector('[aria-busy=true]')")
    p.wait_for_timeout(ile)

def okno(b, url, osoba, rola=None, szer=1366, motyw='ciemny'):
    # Zdjęcie ma pokazać postać w spokojnej pozie, a nie w połowie mrugnięcia. Ruch widać na filmie.
    k = b.new_context(viewport={'width': szer, 'height': 900 if szer > 700 else 844}, device_scale_factor=1 if szer > 700 else 2, locale='pl-PL', timezone_id='Europe/Warsaw', reduced_motion='reduce')
    p = k.new_page()
    p.set_default_timeout(30000)
    p.on('pageerror', lambda e: wady.append('błąd strony: ' + str(e)[:200]))
    p.on('response', lambda r: wady.append('HTTP %d %s' % (r.status, (r.request.post_data or r.url)[:160])) if r.status >= 400 else None)
    p.goto(url)
    p.wait_for_selector('.osoby article')
    if motyw == 'jasny':
        p.locator('#ds-jasny').evaluate('x=>x.checked||x.click()')
    if osoba:
        g = p.locator('.osoby article').filter(has=p.get_by_role('heading', name=re.compile('^' + re.escape(osoba)))).get_by_role('button')
        (g.filter(has_text=rola) if rola else g).first.click()
        p.wait_for_selector('header select')
        gotowe(p)
    return p

def dom(p):
    p.goto(p.url.split('#')[0])
    p.wait_for_selector('header select')
    gotowe(p)

def menu(p, nazwa):
    dom(p)
    ok = p.evaluate("""n=>{const l=[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button,.sig-drzwi button,main button')],x=l.find(b=>b.textContent.trim()===n)||l.find(b=>b.textContent.trim().startsWith(n));x?.click();return !!x}""", nazwa)
    assert ok, 'nie ma ekranu ' + nazwa
    gotowe(p)

def studio(p, nazwa):
    if not p.locator('.studio-menu').count():
        p.locator('[data-drzwi=studio]').first.click()
        gotowe(p)
    p.locator('.studio-menu button').filter(has_text=re.compile('^' + re.escape(nazwa) + '$')).first.click()
    gotowe(p, 1200)

def w_pracy(p):
    """Właścicielka ustawia grafik Wiesława tak, żeby teraz pracował. Klub ma go od 14:00, a galerię robimy o różnej porze."""
    studio(p, 'Wiesław')
    godz = time.localtime().tm_hour
    od = max(0, min(15, godz - 2))
    od, do = ('15:30', '23:59') if godz == 23 else ('%02d:00' % od, '%02d:00' % (od + 8))
    for dzien in ('Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Ndz'):
        p.get_by_label(dzien + ' od', exact=True).fill(od)
        p.get_by_label(dzien + ' do', exact=True).fill(do)
    p.get_by_role('button', name='Zapisz grafik Wiesława', exact=True).click()
    expect(p.locator('.wieslaw-mowi').first).to_have_text('Jestem w pracy.')

def ekran_sali(e, s, dane):
    """Ekran na ścianie klubu w chwili, gdy ludzie na maszynach naprawdę coś już przebiegli."""
    ekran = {u['nazwa']: u for u in json.loads((dane / 'urzadzenia.json').read_text(encoding='utf-8'))}['Ekran główny']
    e.goto(s.url + '/stanowisko')
    e.evaluate("x=>localStorage.setItem('studio-urzadzenie',JSON.stringify(x))", {'zeton': ekran['zeton'], 'rola': 'ekran', 'nazwa': ekran['nazwa']})
    e.reload()
    expect(e.locator('.studio-arena')).to_have_count(1, timeout=180000)
    e.wait_for_function("()=>(document.querySelector('.studio-arena').innerText.match(/(^|\\s)([4-9]|[1-9]\\d)%/g)||[]).length>=6", timeout=240000)

def pytaj(p, *pytania):
    for t in pytania:
        i = p.locator('[data-kto=czeslaw]').count()
        p.get_by_label('Pytanie do Wiesława').fill(t)
        p.keyboard.press('Enter')
        expect(p.locator('[data-kto=czeslaw]')).to_have_count(i + 1)
        gotowe(p, 300)
    p.locator('[data-kto=czlowiek]').last.scroll_into_view_if_needed()

def wiedza(p):
    menu(p, 'Wiesław')
    pytaj(p, 'Co to jest tapering?')
    p.locator('[data-kto=czeslaw] details.wi-zrodlo').last.locator('summary').click()
    gotowe(p, 300)
    p.locator('[data-kto=czlowiek]').last.scroll_into_view_if_needed()

def main():
    kat = Path(sys.argv[1])
    kat.mkdir(parents=True, exist_ok=True)
    assert not any(kat.iterdir()), 'katalog galerii ma być pusty'
    tylko = sys.argv[2:]
    os.environ['TZ'] = 'Europe/Warsaw'
    with tempfile.TemporaryDirectory(prefix='one-galeria-', ignore_cleanup_errors=True) as tmp, sync_playwright() as pw:
        b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None, args=['--enable-unsafe-swiftshader', '--lang=pl-PL'], env=PO_POLSKU())
        def ujecie(nazwa, tytul, p, co=None, gora=True):
            """gora: ujęcie od początku strony. Rozmowa i środek ekranu ustawiają się same."""
            if tylko and nazwa not in tylko:
                return
            if co:
                co()
            if gora:
                p.evaluate('scrollTo(0,0)')
            p.wait_for_timeout(500)
            tekst = p.locator('body').inner_text()
            slad = SLADY.search(tekst)
            if slad:
                wady.append(nazwa + ': ślad kodu „' + tekst[max(0, slad.start() - 30):slad.end() + 30].replace('\n', ' ') + '”')
            if not p.evaluate('document.documentElement.scrollWidth<=innerWidth'):
                wady.append(nazwa + ': przewijanie w bok')
            plik = '%02d-%s.png' % (len(spis) + 1, nazwa)
            p.screenshot(path=str(kat / plik))
            jasny = p.evaluate("!!document.querySelector('#ds-jasny')?.checked")
            spis.append({'plik': plik, 'tytul': tytul, 'szer': p.viewport_size['width'], 'motyw': 'jasny' if jasny else 'ciemny'})
            print(plik, '·', tytul, flush=True)

        with Studio(Path(tmp) / 'studio') as s:
            w = okno(b, s.url, None)
            ujecie('wejscie', 'Wejście: jedno kliknięcie zamiast kodów i haseł', w)
            w.context.close()
            t = okno(b, s.url, 'Filip', 'Trener')
            ujecie('trener-centrum', 'Centrum dnia trenera', t)
            ujecie('trener-odprawa', 'Poranny przegląd zespołu', t, lambda: menu(t, 'Poranny przegląd'))
            ujecie('trener-zespol', 'Zespół: kto wymaga uwagi i dlaczego', t, lambda: menu(t, 'Zespół'))
            ujecie('trener-wieslaw', 'Wiesław trenera: pytanie o osobę po imieniu i propozycja, którą zatwierdza człowiek', t, lambda: (menu(t, 'Wiesław'), pytaj(t, 'Kto ma najwięcej kilometrów w tym tygodniu?', 'Skróć Ani jutrzejszy bieg do 10 km')), False)
            ujecie('trener-plan', 'Plan zawodniczki u trenera', t, lambda: (menu(t, 'Ania Jarzębina'), t.get_by_role('button', name='Plan i wykonanie', exact=True).first.click(), gotowe(t)))
            t.context.close()
            t = okno(b, s.url, 'Filip', 'Trener', motyw='jasny')
            ujecie('trener-kalendarz-jasny', 'Kalendarz trenera, jasny motyw', t, lambda: menu(t, 'Kalendarz'))
            t.context.close()

            a = okno(b, s.url, 'Ania Jarzębina')
            ujecie('ania-tydzien', 'Centrum dnia zawodniczki', a)
            ujecie('ania-dziennik', 'Dziennik treningów', a, lambda: menu(a, 'Dziennik treningów'))
            ujecie('ania-forma', 'Forma i analiza: obciążenie, tygodnie, wskaźniki', a, lambda: menu(a, 'Forma i analiza'))
            ujecie('ania-wieslaw', 'Analiza treningu w rozmowie z Wiesławem', a, lambda: (menu(a, 'Wiesław'), pytaj(a, 'Jak poszły ostatnie interwały?')), False)
            ujecie('miasto-dobra', 'Miasto Dobra: ulica budowana z prawdziwych kilometrów', a, lambda: menu(a, 'Miasto Dobra'))
            a.context.close()
            a = okno(b, s.url, 'Ania Jarzębina', motyw='jasny')
            ujecie('ania-tydzien-jasny', 'Centrum dnia, jasny motyw', a)
            ujecie('ania-plan-jasny', 'Plan i wykonanie, jasny motyw', a, lambda: menu(a, 'Plan i wykonanie'))
            ujecie('ania-zywienie-jasny', 'Dziennik żywieniowy, jasny motyw', a, lambda: menu(a, 'Dziennik żywieniowy'))
            ujecie('ania-odznaki-jasny', 'Odznaki, jasny motyw', a, lambda: menu(a, 'Odznaki'))
            ujecie('ania-wiedza-jasny', 'Wiedza sportowa w rozmowie: pojęcie, szerszy opis i numer publikacji, jasny motyw', a, lambda: wiedza(a), False)
            a.context.close()
            a = okno(b, s.url, 'Ania Jarzębina', szer=390)
            ujecie('telefon-tydzien', 'Telefon: centrum dnia', a)
            ujecie('telefon-wieslaw', 'Telefon: rozmowa z Wiesławem', a, lambda: (menu(a, 'Wiesław'), pytaj(a, 'Co mam jutro?')), False)
            a.context.close()
            a = okno(b, s.url, 'Ania Jarzębina', szer=390, motyw='jasny')
            ujecie('telefon-plan-jasny', 'Telefon: plan tygodnia, jasny motyw', a, lambda: menu(a, 'Plan i wykonanie'))
            a.context.close()
            t = okno(b, s.url, 'Filip', 'Trener', 390)
            ujecie('telefon-trener', 'Telefon: centrum trenera', t)
            t.context.close()

        with Studio(Path(tmp) / 'klub', '--flagship') as s:
            f = okno(b, s.url, 'Flora')
            w_pracy(f)
            for nazwa, ekran, tytul in (('klub-pulpit', 'Pulpit', 'Studio OS: pulpit właścicielki dużego klubu'), ('klub-mapa', 'Mapa', 'Studio OS: mapa klubu na żywo'), ('klub-analizy', 'Analizy', 'Studio OS: analizy, kwoty zmyślone'), ('klub-kreator', 'Kreator klubu', 'Studio OS: kreator nowego klubu')):
                ujecie(nazwa, tytul, f, lambda e=ekran: studio(f, e))
            f.context.close()
            f = okno(b, s.url, 'Flora', motyw='jasny')
            ujecie('klub-kalendarz-jasny', 'Studio OS: kalendarz, jasny motyw', f, lambda: studio(f, 'Kalendarz'))
            f.context.close()
            if not tylko or 'klub-arena' in tylko:
                e = b.new_context(viewport={'width': 1366, 'height': 768}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
                ekran_sali(e, s, Path(tmp) / 'klub')
                ujecie('klub-arena', 'Arena na ekranie sali: wspólny cel, a każdy ma własny dystans', e)
                e.context.close()

        lustro(b, ujecie, tylko)
        jezioro(b, ujecie, tylko)
        b.close()
    (kat / 'spis.json').write_text(json.dumps(spis, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('Ujęć: %d. Wady: %s' % (len(spis), wady or 'brak'))
    sys.exit(1 if wady else 0)

def lustro(b, ujecie, tylko):
    """Smart Mirror w trakcie serii. Ruch udaje symulator, bo prawdziwej kamery nie używamy."""
    if tylko and 'lustro' not in tylko:
        return
    wczytaj = lambda n, plik: (lambda s: (lambda m: (s.loader.exec_module(m), m)[1])(importlib.util.module_from_spec(s)))(importlib.util.spec_from_file_location(n, plik))
    F = wczytaj('film', TU / 'film.py')
    P, Q, M = F.P, F.Q, F.M
    s, maszyny = P.serwer(), []
    try:
        w = P.wejdz(b, s, 'wiola')
        P.ekran(w, 'Wiesław')
        for dzien in ('Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'):
            for pole, godz in ((' od', '10:00'), (' do', '20:00')):
                w.get_by_label(dzien + pole, exact=True).fill(godz)
        P.klik(w, 'Zapisz grafik Wiesława')
        expect(w.locator('.wieslaw-mowi')).to_have_text('Jestem w pracy.')
        l = F.lustro_nagrane(b, b, s, w)
        maszyny.append(Q.symulator_lustra(s, w))
        P.polecenie(s, 'wejscie k3')
        z = P.wejdz(b, s, 'k3', 'Moje studio', 480, 1040)
        P.ekran(z, 'Siła')
        g = P.sekcja(z, 'Gotowe treningi')
        g.locator('summary', has_text='Siła dla biegacza').click()
        d = g.locator('details', has_text='Siła dla biegacza').first
        M.pole(d, 'Gdzie zaczynasz', 'Smart Mirror')
        P.klik(z, 'Zacznij trening', d)
        Q.etap(l, 'prezentacja')
        l.wait_for_timeout(2500)
        ujecie('lustro', 'Smart Mirror: pokaz ćwiczenia przed serią', l)
        for p in (w, l, z):
            p.context.close()
        assert not P.obce and not P.bledy, (P.obce, P.bledy)
    finally:
        for m in maszyny:
            m.kill()
        s.stdin.close()
        s.wait(timeout=30)

def staly_obraz(p):
    """Najwyższa jakość, jaką World daje bez karty graficznej, i bez samoczynnego ujmowania szczegółów. Zdjęciu nie zależy na płynności."""
    p.locator('#grafika').select_option('Low')
    p.locator('#autoJakosc').evaluate("e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}))}")

@contextmanager
def sam_world():
    """Adres World bez ramki One, na czas bloku with."""
    kod = "import {serwer} from './one/serwer.mjs'\nconst s=serwer().listen(0,'127.0.0.1',()=>console.log(s.address().port))\nprocess.stdin.resume();process.stdin.on('end',()=>process.exit(0))"
    s = Popen(['node', '--no-warnings', '--input-type=module', '-e', kod], cwd=ONE.parent, stdin=PIPE, stdout=PIPE, text=True)
    try:
        yield 'http://127.0.0.1:' + s.stdout.readline().strip() + '/world/index.html'
    finally:
        s.stdin.close()
        s.wait(timeout=20)

def srodowiska(p):
    expect(p.locator('#start')).to_be_enabled(timeout=60000)
    if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
    p.locator('#grafika').select_option('High')
    nazwy = p.locator('#szlak option').all_inner_texts()
    assert len(nazwy) == 6, nazwy
    return nazwy

def jezioro(b, ujecie, tylko):
    """Sześć środowisk World. Ten sam World, który otwiera się w One, tylko bez ramki dookoła."""
    if tylko and not any(x.startswith('world') for x in tylko):
        return
    with sam_world() as adres:
        p = b.new_page(viewport={'width': 1366, 'height': 768})
        p.on('pageerror', lambda e: wady.append('World: ' + str(e)[:200]))
        p.goto(adres)
        for i, n in enumerate(srodowiska(p)):
            if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
            if not p.locator('#trasaPF').is_visible(): p.locator('#wybierzPF').click()
            p.locator('#szlak').select_option(index=i)
            p.locator('#tryb').select_option('trening')
            p.locator('#naped').select_option('symulator')
            staly_obraz(p)
            p.locator('#start').click()
            p.wait_for_timeout(9000)
            if p.locator('canvas').get_attribute('data-pauza'):
                p.locator('#pauza').click()
                p.wait_for_timeout(1500)
            ujecie('world-%d' % (i + 1), 'World: ' + n, p, None, False)
            p.locator('#stop').click()
            p.wait_for_timeout(400)
        p.close()

if __name__ == '__main__':
    main()
