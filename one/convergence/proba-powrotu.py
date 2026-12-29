"""RC1-PWA: zamknięte okno aplikacji i ponowne wejście wracają do tego samego miejsca w dzienniku. Dane zmyślone, tylko 127.0.0.1.
Inna osoba na tym samym urządzeniu i urządzenie wspólne zaczynają od ekranu Dzisiaj, a na urządzeniu nie zostają słowa osoby."""
from pathlib import Path
import json, os, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
        def okno():
            c = pw.chromium.launch_persistent_context(Path(d) / 'telefon', executable_path=os.environ.get('BM_CHROMIUM'), viewport={'width': 390, 'height': 844},
                is_mobile=True, has_touch=True, locale='pl-PL', timezone_id='Europe/Warsaw')
            p = c.new_page()
            p.set_default_timeout(20000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            return c, p
        def wejdz(p, osoba, rola='Wejdź'):
            p.goto(url)
            p.wait_for_selector('.osoby article, .pf-view')
            if p.locator('.osoby article').count():
                p.locator('.osoby article', has=p.get_by_role('heading', name=osoba, exact=True)).get_by_role('button', name=rola, exact=True).click()
            p.wait_for_selector('main[aria-busy=false] h1')
            p.wait_for_timeout(2500)
        STAN = """()=>{const e=document.querySelector('.pf-screen:not([hidden])'),f=e?.querySelector('.ds-filtr input[type=search]')
            return {tytul:e?.querySelector('h1,h2')?.textContent??'',filtr:f?.value??null,y:Math.round(scrollY),wybrany:e?.querySelector('[data-wybrany]')?.dataset.trening??null}}"""
        def dziennik(p, slowo):
            p.get_by_role('button', name='Trening', exact=True).filter(visible=True).last.click()
            p.wait_for_selector('main[aria-busy=false]')
            p.get_by_role('button', name='Dziennik', exact=True).or_(p.get_by_role('button', name='Historia', exact=True)).filter(visible=True).first.click()
            p.wait_for_selector('.pf-screen:not([hidden]) [data-trening]')
            p.wait_for_timeout(1200)
            pole = p.locator('.ds-filtr input[type=search]').first
            pole.evaluate("e=>{const d=e.closest('details');if(d)d.open=true}")
            pole.fill(slowo)
            p.wait_for_timeout(500)
            p.evaluate("()=>{const l=[...document.querySelectorAll('.pf-screen:not([hidden]) [data-trening]')].filter(e=>e.offsetHeight),e=l[Math.min(2,l.length-1)];scrollTo(0,scrollY+e.getBoundingClientRect().top-200)}")
            p.wait_for_timeout(400)
            return p.evaluate(STAN)

        c, p = okno()
        wejdz(p, 'Kasia')
        przed = dziennik(p, 'Tempo')
        assert przed['filtr'] == 'Tempo' and przed['y'] > 100, przed
        p.close(run_before_unload=True)
        p.wait_for_event('close') if not p.is_closed() else None
        zapis = c.new_page()
        # Obrazek spod tego samego adresu: ta sama pamięć przeglądarki, a aplikacja się nie otwiera, nie loguje i nie zużywa zapisanego miejsca.
        zapis.goto(url.rstrip('/') + '/ikona-192.png')
        miejsce = zapis.evaluate("localStorage.getItem('one-powrot-v2')")
        assert miejsce and 'kasia' not in miejsce.lower(), miejsce
        c.close()
        c, p = okno()
        wejdz(p, 'Kasia')
        po = p.evaluate(STAN)
        assert po['filtr'] == 'Tempo' and abs(po['y'] - przed['y']) < 60 and po['wybrany'], (przed, po)
        print('OK po zamknięciu aplikacji wraca dziennik, filtr „Tempo”, wskazany bieg i przewinięcie', flush=True)

        # Słowo wpisane przez osobę nie zostaje na urządzeniu. Miejsce wraca bez niego.
        p.locator('.ds-filtr input[type=search]').first.fill('Kasi')
        p.close(run_before_unload=True)
        c.close()
        c, p = okno()
        p.goto(url)
        p.wait_for_selector('.osoby article, .pf-view')
        assert 'Kasi' not in (p.evaluate("localStorage.getItem('one-powrot-v2')") or '')
        wejdz(p, 'Filip', 'Zawodnik')
        assert p.evaluate(STAN)['filtr'] is None, p.evaluate(STAN)
        print('OK inna osoba zaczyna od Dzisiaj, słów osoby nie ma na urządzeniu', flush=True)

        dziennik(p, 'Tempo')
        p.evaluate("localStorage.setItem('one-wspolne-urzadzenie','1')")
        p.close(run_before_unload=True)
        c.close()
        c, p = okno()
        p.goto(url)
        p.wait_for_selector('.osoby article, .pf-view')
        assert p.evaluate("localStorage.getItem('one-powrot-v2')") is None
        print('OK urządzenie wspólne nie zachowuje miejsca', flush=True)
        c.close()
        assert not bledy, bledy[:3]
    finally:
        serwer.stdin.close()
        serwer.wait(30)
