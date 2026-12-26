"""Flagship Studio w prawdziwym Chromium: jedno polecenie startu, wejście w każdej z dziewięciu ról, od właścicielki po klientkę,
do pełnej siłowni z ruchem na żywo. BM_FLAGSHIP: gotowy katalog, inaczej próba buduje klub od zera (półtorej minuty)."""
from pathlib import Path
from subprocess import Popen, PIPE, STDOUT
from playwright.sync_api import sync_playwright, expect
import importlib.util, os, re, sys, tempfile, time

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('silownia', Path(__file__).with_name('proba-silowni.py'))
G = importlib.util.module_from_spec(spec)
spec.loader.exec_module(G)
P = G.P

def okno(b, url, szer, wys):
    k = b.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw')
    k.set_default_timeout(15000)
    obce = []
    k.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('http://127.0.0.1:', 'data:', 'blob:')) else (obce.append(r.request.url), r.abort()))
    p = k.new_page()
    p.on('pageerror', lambda e: obce.append(str(e)))
    # Pozycja w menu, której serwer tej roli odmawia, jest martwym wejściem.
    p.on('response', lambda r: obce.append(str(r.status) + ' ' + (r.request.post_data or '')[:120]) if r.status >= 400 and '/v1' in r.url else None)
    p.obce = obce
    return p

def wejdz(b, url, kto, przycisk='Studio OS', szer=1360, wys=900):
    p = okno(b, url, szer, wys)
    p.goto(url)
    p.locator('.osoby article', has=p.get_by_role('heading', name=re.compile('^' + kto))).get_by_role('button', name='Wejdź', exact=True).click()
    expect(p.locator('main h1').first).to_be_visible()
    P.gotowe(p)
    P.gotowe(p)
    P.klik(p, przycisk)
    expect(p.locator('.studio-menu')).to_be_visible()
    return p

def foto(p, nazwa):
    P.foto(p, 'flagship-' + nazwa)

def przejdz(p, kto):
    """Każdy ekran roli na pełnych danych: ma treść, mieści się i otwiera w rozsądnym czasie."""
    czasy = {}
    for n in p.locator('.studio-menu button').all_inner_texts():
        t = time.time()
        P.ekran(p, n)
        P.gotowe(p)
        czasy[n] = round((time.time() - t) * 1000)
        tekst = p.locator('.studio-ekran').inner_text()
        assert 'Nie udało się odczytać' not in tekst and 'nie ma dostępu' not in tekst, (kto, n, tekst[:300])
        ucieta = p.evaluate("[...document.querySelectorAll('.studio-miary strong')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)")
        assert not ucieta, (kto, n, 'ucięte liczby', ucieta)
        gdzie = p.evaluate("()=>{const b=document.querySelector('.studio-menu [aria-current]').getBoundingClientRect(),m=document.querySelector('.studio-menu').getBoundingClientRect();return [b.top>=m.top-1&&b.bottom<=innerHeight,b.left>=-1&&b.right<=innerWidth+1]}")
        assert all(gdzie), (kto, n, 'wybrany ekran zaznaczony poza oknem', gdzie)
        foto(p, kto + '-' + re.sub(r'\W+', '-', n.lower()))
    najwolniejsze = sorted(czasy.items(), key=lambda x: -x[1])[:3]
    print(kto, len(czasy), 'ekranów, najwolniejsze:', najwolniejsze)
    assert najwolniejsze[0][1] < 8000, najwolniejsze
    assert not p.obce, p.obce[:3]
    p.context.close()

def main():
    gotowy = os.getenv('BM_FLAGSHIP')
    with tempfile.TemporaryDirectory(prefix='one-flagship-', ignore_cleanup_errors=True) as tmp:
        with Popen(['node', '--no-warnings', 'one/zywe/start.mjs', '--flagship'], cwd=Path(__file__).parent.parent.parent, env={**os.environ, 'BM_ZYWE': gotowy or tmp, 'TZ': 'Europe/Warsaw'}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8') as s:
            try:
                wydruk = []
                for linia in s.stdout:
                    wydruk.append(linia.strip())
                    if linia.startswith('http://127.0.0.1:'):
                        break
                url = re.match(r'http://127\.0\.0\.1:\d+', wydruk[-1] if wydruk else '')
                assert url, wydruk[-20:]
                url = url.group(0)
                # Budowa klubu idzie prawdziwymi poleceniami. Odmowa znaczy, że klub powstał bez czegoś, co miał mieć. Wolno odmówić tylko zajętej maszyny.
                odmowy = [x for x in wydruk if re.search(r'→ \d', x) and not x.endswith('przydzielTrening → 409')]
                assert not odmowy, odmowy
                with sync_playwright() as pw:
                    b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
                    try:
                        w = wejdz(b, url, 'Flora')
                        P.ekran(w, 'Mapa')
                        # Klub żyje: po chwili maszyny są w użyciu, a mapa pokazuje to słowem, nie tylko kolorem.
                        for _ in range(20):
                            if w.locator('.studio-ekran').get_by_text('W użyciu').count() and len(re.findall('W użyciu', w.locator('.studio-ekran').inner_text())) >= 5:
                                break
                            time.sleep(3)
                            P.ekran(w, 'Mapa')
                        assert len(re.findall('W użyciu', w.locator('.studio-ekran').inner_text())) >= 5
                        # Lustra pracują: ktoś ma trening siłowy, a mapa mówi to słowem.
                        for _ in range(20):
                            m = w.locator('.studio-ekran').inner_text()
                            if re.search(r'Smart Mir\S* \d\s+W użyciu', m):
                                break
                            time.sleep(3)
                            P.ekran(w, 'Mapa')
                        else:
                            raise AssertionError('żadne lustro nie pracuje: ' + m[:1500])
                        # Klub całodobowy ma w kreatorze godzinę zamknięcia, którą formularz przyjmuje.
                        P.ekran(w, 'Kreator klubu')
                        P.klik(w, 'Pokaż, co powstanie')
                        expect(w.get_by_role('heading', name='Powstanie')).to_be_visible()
                        przejdz(w, 'wlascicielka')
                        for kto, klucz, przycisk, rozmiar in [('Maks', 'manager', 'Studio OS', (1360, 900)), ('Ada', 'administratorka', 'Studio OS', (1360, 900)), ('Rita', 'recepcja', 'Studio OS', (1360, 900)), ('Sewer', 'technik', 'Studio OS', (1360, 900)), ('Fela', 'ksiegowosc', 'Studio OS', (1360, 900)),
                                                          ('Lena', 'trenerka', 'Zajęcia w studiu', (1360, 900)), ('Pola', 'instruktorka', 'Zajęcia w studiu', (1360, 900)), ('Ola', 'klientka', 'Moje studio', (390, 844))]:
                            przejdz(wejdz(b, url, kto, przycisk, *rozmiar), klucz)
                    finally:
                        b.close()
            finally:
                s.stdin.close()
                s.wait(timeout=30)
    print('OK flagship')

if __name__ == '__main__':
    main()
