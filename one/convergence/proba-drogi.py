"""BRING EVERYONE HOME: jedna droga od „Dzisiaj” do trenera, w prawdziwym Chrome. Bieg z aplikacji na telefon wchodzi z pliku, zegarek zmierzył ten sam bieg,
wieczorny bieg jest osobny, trener widzi wynik i wiadomość. Pliki: koordynacja/zestaw-probny.mjs. Pomiaru GPS w telefonie ta próba nie obejmuje.
Laboratorium Dyrektora, dane zmyślone, tylko 127.0.0.1. BM_ZRZUTY: katalog na zrzuty."""
from pathlib import Path
import json, os, re, subprocess as sp, tempfile, time
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[2])
zrzuty = os.environ.get('BM_ZRZUTY')
def sprawdz(nazwa, dobrze, szczegol=''):
    print(('OK   · ' if dobrze else 'BŁĄD · ') + nazwa + ('' if dobrze else ' · ' + str(szczegol)[:600]), flush=True)
    assert dobrze, nazwa

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    srodowisko = {k: v for k, v in os.environ.items() if k != 'BM_WIESLAW'}
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**srodowisko, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy, zapytania = [], []
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        def gotowe(p, ms=600):
            p.wait_for_timeout(150)
            p.wait_for_selector('main[aria-busy=false] h1, main[aria-busy=false] .pf-screen')
            p.wait_for_timeout(ms)
        def wejdz(kto, przycisk, szer, wys):
            p = b.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            p.set_default_timeout(20000)
            p.sesja = None
            def slad(r):
                if r.url.endswith('/v1') and r.method == 'POST':
                    q = r.post_data_json or {}
                    zapytania.append(str(q.get('typ')))
                    if q.get('sesja'):
                        p.sesja, p.rewizja = q['sesja'], q.get('rewizja')
            p.on('request', slad)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.on('dialog', lambda x: x.accept())
            p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: d.get_by_role('button').first.click())
            p.goto(url)
            p.wait_for_selector('.osoby article')
            p.locator('.osoby article', has=p.get_by_role('heading', name=kto, exact=True)).get_by_role('button', name=przycisk).first.click()
            gotowe(p, 2500)
            return p
        def api(p, typ, q):
            r = p.context.request.post(url + '/v1', data={'typ': typ, 'q': q, 'sesja': p.sesja, 'rewizja': p.rewizja}, headers={'Origin': url.rstrip('/')})
            assert r.status == 200, (typ, r.status, r.text()[:200])
            return r.json()
        idz = lambda p, t: (p.wait_for_selector('main[aria-busy=false]'), p.evaluate("n=>document.querySelector('main').pf.idz(n)", t), gotowe(p, 1200))
        tekst = lambda p: p.locator('main').inner_text().lower()
        miesci = lambda p: p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def foto(p, n):
            if zrzuty:
                p.screenshot(path=str(Path(zrzuty) / (n + '.png')), full_page=True)

        zest = Path(d) / 'zestaw'
        sp.run(['node', '--no-warnings', 'one/koordynacja/zestaw-probny.mjs', str(zest)], cwd=ROOT, check=True, stdout=sp.DEVNULL)
        ile = lambda: sorted(w['metry'] for w in api(k, 'porownaj', {})['wpisy'])
        def telefon(plik):
            k.get_by_role('button', name='Pomiar biegu na Androidzie').click()
            k.wait_for_selector('input[type=file]')
            sprawdz('ekran mówi, że bieg mierzy osobna aplikacja, i nie ma łączenia kodem', 'osobna aplikacja' in tekst(k) and not k.get_by_role('button', name='Zgadzam się, pokaż kod').count() and miesci(k), tekst(k)[:400])
            foto(k, 'droga-telefon')
            k.set_input_files('input[type=file]', str(zest / plik))
            k.get_by_text('Bieg jest w dzienniku.').wait_for()
            k.get_by_role('button', name='Wróć do One').click()
            gotowe(k, 2500)
            idz(k, 'Dzisiaj')

        k = wejdz('Kasia', 'Wejdź', 390, 844)
        idz(k, 'Dzisiaj')
        przed = ile()
        telefon('1-rano-telefon.json')
        sprawdz('bieg z telefonu jest w dzienniku', len(ile()) == len(przed) + 1 and 11940 in ile(), ile())

        k.get_by_role('button', name='Dodaj aktywność').first.click()
        k.on('filechooser', lambda o: None)
        k.wait_for_timeout(500)
        with k.expect_file_chooser() as okno:
            k.get_by_role('button', name='Wczytaj plik').click()
        sprawdz('z ekranu Dzisiaj do okna wyboru pliku są dwa dotknięcia', True)
        okno.value.set_files(str(zest / '2-rano-zegarek.fit'))
        k.get_by_role('button', name='Zapisz trening').click()
        k.wait_for_timeout(1500)
        pytanie = k.locator('.samodzielny-gpx').inner_text()
        sprawdz('drugi pomiar tego samego biegu: One pyta i niczego nie dopisuje', 'podobny trening' in pytanie and len(ile()) == len(przed) + 1, pytanie[-500:])
        foto(k, 'droga-pytanie')
        k.get_by_role('button', name='To ten sam trening, ale weź pomiar z pliku').click()
        k.wait_for_timeout(2000)
        sprawdz('po wyborze zostaje jeden wpis, z pomiarem zegarka', len(ile()) == len(przed) + 1 and 12000 in ile() and 11940 not in ile(), ile())
        idz(k, 'Dzisiaj')
        telefon('3-wieczor-telefon.json')
        sprawdz('wieczorny bieg wchodzi osobno, bez pytania', len(ile()) == len(przed) + 2 and 5000 in ile(), ile())
        for e, co in [('Dziennik treningów', '12 km'), ('Plan i wykonanie', ''), ('Forma i analiza', 'km')]:
            idz(k, e)
            sprawdz(e + ': otwiera się i mieści', co in tekst(k) and miesci(k), tekst(k)[:500])
        idz(k, 'Dzisiaj')
        k.get_by_role('button', name='Napisz do trenera').first.click()
        gotowe(k, 1200)
        k.locator('textarea[maxlength="1000"]').first.fill('Wczoraj dwa biegi, rano 12 km. Nogi w porządku.')
        k.get_by_role('button', name='Wyślij', exact=False).first.click()
        k.wait_for_timeout(1500)
        konto = api(k, 'kontekst', {})['konto']
        t = wejdz('Filip', re.compile('^Trener$'), 1366, 800)
        if t.get_by_role('button', name='Pomiń').count():
            t.get_by_role('button', name='Pomiń').first.click()
            t.wait_for_timeout(500)
        ona = api(t, 'treningi', {'cel': konto})['wpisy']
        sprawdz('trener widzi oba biegi według zgód zawodniczki', {12000, 5000} <= {w['metry'] for w in ona} and 11940 not in {w['metry'] for w in ona}, [w['metry'] for w in ona][:10])
        t.get_by_role('button', name=re.compile('^Nowe wiadomości od podopiecznych')).first.click()
        gotowe(t, 1500)
        sprawdz('trener czyta wiadomość zawodniczki', 'rano 12 km' in tekst(t), tekst(t)[:500])
        foto(t, 'droga-trener')
        k.context.set_offline(True)
        k.reload()
        k.wait_for_timeout(2500)
        bez = k.locator('body').inner_text().lower()
        sprawdz('bez internetu: strona mówi, co się dzieje, i ma numer 112', 'nie masz teraz połączenia' in bez and k.locator('a[href="tel:112"]').count() == 1, bez[:400])
        sprawdz('bez błędów strony', not bledy, bledy)
        print('PROBA droga: Dzisiaj, aplikacja na telefon, zegarek, dziennik, analiza, trener, brak sieci')
        b.close()
    finally:
        serwer.stdin.close()
        try:
            serwer.wait(20)
        except sp.TimeoutExpired:
            serwer.kill()
