"""STA-01 i RC2-12: co widzi człowiek, gdy serwer milczy. Dane zmyślone, tylko 127.0.0.1.
1. Bez dotykania aplikacja prawie nie pyta serwera: zmianę dostępu zgłasza otwarty nasłuch.
2. Zawodnik na swoim urządzeniu dalej widzi ostatni odczyt i pola, które wypełnia. Po powrocie sieci komunikat znika sam.
3. Dotknięcie menu bez sieci nie zabiera ekranu.
4. Po pięciu minutach ciszy widok się zamyka, a po powrocie sieci otwiera się sam, bez przycisku.
5. Trener widzi cudze dane, a urządzenie wspólne może trzymać ktoś inny: tam widok zamyka się od razu, jak dotąd. Też wraca sam."""
from pathlib import Path
import json, os, re, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
OSTATNI = 'Brak połączenia. Widzisz ostatni odczyt. Zapis poczeka, aż wróci sieć.'
ZAMKNIETY = 'Nie można potwierdzić dostępu. Widok został zamknięty.'

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        bledy = []
        def wejdz(osoba, rola, telefon=True):
            c = b.new_context(viewport={'width': 390 if telefon else 1366, 'height': 800}, is_mobile=telefon, has_touch=telefon, locale='pl-PL', timezone_id='Europe/Warsaw')
            p = c.new_page()
            p.set_default_timeout(30000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.goto(url + '/genesis')
            p.locator('.osoby article', has=p.get_by_role('heading', name=osoba, exact=True)).get_by_role('button', name=rola, exact=True).click()
            p.wait_for_selector('main h1')
            spokoj(p)
            p.wait_for_timeout(2500)
            return p
        def spokoj(p):
            p.wait_for_function("()=>document.querySelector('main').getAttribute('aria-busy')!=='true'")
        # Telefon traci sieć. Komputer ma sieć, ale serwer przyjmuje pytania i milczy, na przykład gdy brakuje pamięci.
        def cisza(p, milczy=False):
            if milczy:
                p.route('**/v1', lambda r: None)
            else:
                p.context.set_offline(True)
        def wraca(p):
            p.unroute_all(behavior='ignoreErrors')
            p.context.set_offline(False)
        # Minęło sześć minut: przesuwamy zegar strony, zamiast czekać.
        def szesc_minut(p):
            p.evaluate("()=>{const t=Date.now.bind(Date);Date.now=()=>t()+360000}")

        # O 5, 12 i 18 ekran sam zmienia porę dnia i powitanie (TEST-11). Porównujemy wszystko poza tymi słowami.
        def ekran(p):
            return re.sub(r'(?i)\b(poranek|popołudnie|wieczór|noc)(?= · )|dzień dobry|dobry wieczór', 'PORA', p.locator('main').inner_text())

        for telefon in (True, False):
            p = wejdz('Kasia', 'Wejdź', telefon)
            ile = []
            p.on('request', lambda r: ile.append(r.url.split('/', 3)[3]))
            p.wait_for_timeout(30000)
            pytania = [x for x in ile if x == 'v1']
            assert len(pytania) <= 5, ('za dużo pytań w spoczynku', len(pytania))
            przed = ekran(p)
            assert len(przed) > 200, przed
            cisza(p, not telefon)
            expect(p.locator('aside')).to_have_text(OSTATNI, timeout=35000)
            p.wait_for_timeout(8000)
            assert ekran(p) == przed, 'ekran zmienił się podczas ciszy'
            print('OK ', 'telefon' if telefon else 'komputer', '· w spoczynku', len(pytania), 'pytań na 30 s, a podczas ciszy ekran stoi')
            p.evaluate("()=>[...document.querySelectorAll('nav button')].find(e=>e.textContent.trim()==='Trening').click()")
            p.wait_for_timeout(1000)
            expect(p.locator('aside')).to_have_text(OSTATNI, timeout=30000)
            assert len(p.locator('main').inner_text()) > 200, 'dotknięcie menu zabrało ekran: ' + p.locator('main').inner_text()
            print('OK   · dotknięcie menu bez sieci nie zabiera ekranu')
            wraca(p)
            expect(p.locator('aside')).not_to_have_text(OSTATNI, timeout=25000)
            spokoj(p)
            print('OK   · po powrocie sieci komunikat znika sam')
            cisza(p, not telefon)
            expect(p.locator('aside')).to_have_text(OSTATNI, timeout=35000)
            szesc_minut(p)
            expect(p.locator('aside')).to_have_text(ZAMKNIETY, timeout=35000)
            assert 'Twój plan' not in p.locator('main').inner_text()
            wraca(p)
            p.wait_for_selector('main h1', timeout=25000)
            spokoj(p)
            assert len(p.locator('main').inner_text()) > 200
            print('OK   · po pięciu minutach widok się zamyka, a z siecią wraca bez przycisku')
            p.context.close()

        p = wejdz('Filip', 'Trener')
        cisza(p)
        expect(p.locator('aside')).to_have_text(ZAMKNIETY, timeout=20000)
        wraca(p)
        p.wait_for_selector('main h1', timeout=25000)
        print('OK  trener · cudze dane znikają po dwóch pytaniach bez odpowiedzi, potem widok wraca sam')
        p.context.close()

        p = wejdz('Kasia', 'Wejdź')
        p.evaluate("()=>localStorage.setItem('one-wspolne-urzadzenie','1')")
        cisza(p)
        expect(p.locator('aside')).to_have_text(ZAMKNIETY, timeout=20000)
        print('OK  urządzenie wspólne · bez wydłużonego czasu')
        p.context.close()
        assert not bledy, bledy
        print('ŁĄCZE OK')
    finally:
        serwer.stdin.close()
        serwer.wait(20)
