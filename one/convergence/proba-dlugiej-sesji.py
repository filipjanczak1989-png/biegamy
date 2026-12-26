"""World dłużej, niż żyje jedna sesja. Ania z żywego studia jedzie rowerem bez przerwy, a w tym czasie jej logowanie odnawia się co dziesięć minut.
Sprawdza, że gra nie znika, licznik się nie cofa, żadne odnowienie nie dostaje odmowy, a na końcu jest jeden wynik.
Sesja żyje trzydzieści minut, więc krótsza jazda niczego tu nie dowodzi. Nie należy do odbioru, bo trwa ponad pół godziny.
  BM_CHROMIUM=<chrome> python3 one/convergence/proba-dlugiej-sesji.py [minuty, domyślnie 37]"""
from pathlib import Path
from subprocess import Popen, PIPE, STDOUT
from playwright.sync_api import sync_playwright, expect
import json, os, re, sys, tempfile, time

GLOWNY = Path(__file__).resolve().parents[2]
MINUTY = float(sys.argv[1]) if len(sys.argv) > 1 else 37
SEKTOROW = min(50, max(2, round((MINUTY + 3) * 60 / 84)))
odnowienia, bledy = [], []

def odpowiedz(r):
    if not r.url.endswith('/v1') or r.request.method != 'POST':
        return
    q = r.request.post_data_json or {}
    if q.get('typ') == 'wejscie' and (q.get('q') or {}).get('typ') == 'odnow':
        odnowienia.append(r.status)
    elif r.status >= 400:
        bledy.append((r.status, q.get('typ')))

with tempfile.TemporaryDirectory(prefix='one-dluga-', ignore_cleanup_errors=True) as tmp:
    serwer = Popen(['node', '--no-warnings', 'one/zywe/start.mjs'], cwd=GLOWNY, env={**os.environ, 'BM_ZYWE': tmp}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8')
    try:
        adres = next(m.group(0) for m in (re.match(r'http://127\.0\.0\.1:\d+', w) for w in serwer.stdout) if m)
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None, args=['--enable-unsafe-swiftshader'])
            p = b.new_context(viewport={'width': 830, 'height': 840}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            p.on('response', odpowiedz)
            p.on('pageerror', lambda e: bledy.append(('strona', str(e)[:200])))
            p.goto(adres)
            p.locator('.osoby article', has=p.get_by_role('heading', name='Ania Jarzębina', exact=True)).get_by_role('button', name='Wejdź', exact=True).click()
            p.locator('[data-drzwi=jezioro]').click()
            f = p.frame_locator('iframe[title=World]')
            expect(f.locator('#start')).to_be_enabled(timeout=60000)
            if not f.locator('#konfiguracja').evaluate('e=>e.open'): f.locator('#konfiguracja > summary').click()
            for pole, wartosc in [('#grafika', 'Potato'), ('#tryb', 'rower'), ('#naped', 'symulator'), ('#format', 'trening')]:
                f.locator(pole).select_option(wartosc)
            if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
            f.locator('#atlas summary').click()
            f.locator('#marszruta').fill(''.join(str(i % 6 + 1) for i in range(SEKTOROW)))
            f.locator('#dodaj').click()
            expect(f.locator('#trasy button').first).to_be_visible()
            if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
            f.locator('#atlas summary').click()
            f.locator('#start').click()
            f.locator('#kadencja').evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
            start, metry, pauzy = time.monotonic(), 0, 0
            while time.monotonic() - start < MINUTY * 60:
                p.wait_for_timeout(5000)
                z = f.locator('canvas').evaluate("c=>({gra:document.body.classList.contains('gra'),m:parseInt(document.querySelector('#metry').textContent),pauza:c.dataset.pauza})", timeout=20000)
                assert z['gra'] and z['m'] >= metry, (metry, z)
                metry = z['m']
                if z['pauza']:
                    pauzy += 1
                    f.locator('#pauza').click()
            f.locator('#stop').click()
            expect(f.locator('#info')).to_contain_text('Twój wynik w grze')
            b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(30)
assert MINUTY < 31 or len(odnowienia) >= 3, odnowienia
assert set(odnowienia) <= {200} and not bledy, (odnowienia, bledy)
print('Długa sesja: %g min w World, %d m, pauz %d, odnowień logowania %d, gra nie zniknęła' % (MINUTY, metry, pauzy, len(odnowienia)))
