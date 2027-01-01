"""Wstrzymany trening na ekranach (RC XXXIV), ból przed zatwierdzeniem (XXXIII-02) i dzień wolny obok własnego biegu (XXXIII-01).
Prawdziwy Chrome, laboratorium Dyrektora, dane zmyślone, tylko 127.0.0.1. BM_ZRZUTY: katalog na zrzuty."""
from datetime import date
from pathlib import Path
import json, os, re, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[2])
zrzuty = os.environ.get('BM_ZRZUTY')
def sprawdz(nazwa, dobrze, szczegol=''):
    print(('OK   · ' if dobrze else 'BŁĄD · ') + nazwa + ('' if dobrze else ' · ' + str(szczegol)[:500]), flush=True)
    assert dobrze, nazwa

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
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
        # Dopóki trwa poprzednia czynność, ekran nie przyjmuje następnej. Człowiek też czeka, aż przyciski ożyją.
        idz = lambda p, t: (p.wait_for_selector('main[aria-busy=false]'), p.evaluate("n=>document.querySelector('main').pf.idz(n)", t), gotowe(p, 1200))
        # Arkusz zmienia wielkość liter, więc porównujemy treść, a nie krój.
        tekst = lambda p: p.locator('main').inner_text().lower()
        miesci = lambda p: p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        def foto(p, n):
            if zrzuty:
                p.screenshot(path=str(Path(zrzuty) / (n + '.png')), full_page=True)

        # Zgoda na wgląd w ból zamyka sesje obu osób, więc wchodzą dopiero potem.
        k = wejdz('Kasia', 'Wejdź', 360, 800)
        zgody = api(k, 'genesis', {'typ': 'zgody'})
        trener = re.search(r'"odbiorca": "([^"]+)"', json.dumps(zgody)).group(1)
        api(k, 'genesis', {'typ': 'udziel', 'odbiorca': trener, 'zakresy': ['bol'], 'klucz': 'proba-bol'})
        k.context.close()
        k, t = wejdz('Kasia', 'Wejdź', 360, 800), wejdz('Filip', re.compile('^Trener$'), 1366, 768)
        cel = next(o['id'] for o in api(t, 'rozmowy', {})['podopieczni'] if 'Kasia' in o['nazwa'])
        dzis = api(k, 'tydzienPlanu', {})['dzis']
        # W niektóre dni tygodnia przykładowa Kasia ma już dziś bieg i nowy trening byłby od razu „zrobiony”. Próba potrzebuje dnia bez biegu.
        for w in [w for w in api(k, 'treningi', {})['wpisy'] if w['dzien'] == dzis]:
            if w['dostawca'] == 'aktywnosc':
                api(k, 'wycofajAktywnosc', {'id': w['id'], 'wersja': w['rewizja'], 'aktywna': False})
            else:
                api(k, 'koryguj', {'wersja': api(k, 'porownaj', {})['wersja'], 'id': w['id'], 'dostawca': w['dostawca'], 'operacja': 'wycofaj'})
        w = api(t, 'tydzienPlanu', {'cel': cel})
        for j in [j for j in w['jednostki'] if j['data'] == dzis and j['autor'] == 'trener']:
            w['wersje']['trener'] = api(t, 'decyzjaBiegu', {'cel': cel, 'id': j['id'], 'wersja': w['wersje']['trener'], 'decyzja': 'odwołano'})['wersja']
        api(t, 'zlecBieg', {'cel': cel, 'id': None, 'data': dzis, 'typ': 'Interwały', 'metry': 8000, 'wersja': w['wersje']['trener']})
        idz(k, 'Dzisiaj')
        sprawdz('przed alarmem Dzisiaj pokazuje trening', 'interwały' in tekst(k) and 'wstrzymane' not in tekst(k), tekst(k)[:300])

        # Alarm zapisany w prawdziwym oknie Wiesława.
        idz(k, 'Wiesław')
        k.locator('main .cz-pisz input').fill('Mam silny ból w klatce piersiowej')
        k.keyboard.press('Enter')
        k.get_by_text(re.compile('Zadzwoń · 112')).first.wait_for()
        idz(k, 'Dzisiaj')
        sprawdz('Dzisiaj: treningi wstrzymane, bez nazwy treningu i bez powodu', 'treningi są wstrzymane' in tekst(k) and 'pomoc i bezpieczeństwo' in tekst(k) and not re.search('interwały|klat|112', k.locator('.pf-hero').inner_text().lower()), k.locator('.pf-hero').inner_text())
        sprawdz('Dzisiaj mieści się na telefonie', miesci(k))
        foto(k, 'wstrzymane-dzisiaj')
        k.get_by_role('button', name='Zobacz, co dalej').first.click()
        gotowe(k, 1200)
        sprawdz('przycisk prowadzi do pomocy z numerem 112, a nie do rozmowy', k.locator('main a[href="tel:112"]').first.is_visible() and k.locator('main .cz-pisz input').count() == 0)
        idz(k, 'Plan i wykonanie')
        sprawdz('plan zostaje, a trening ma napis', 'interwały' in tekst(k) and 'wstrzymany, na razie go nie zaczynaj' in tekst(k) and k.locator('[data-uwaga=wstrzymane]').count() == 1, tekst(k)[:600])
        sprawdz('napis o wstrzymaniu stoi nad listą dni', k.evaluate("document.querySelector('[data-uwaga=wstrzymane]').getBoundingClientRect().top<document.querySelector('.pf-tydzien').getBoundingClientRect().top"))
        sprawdz('plan mieści się na telefonie', miesci(k))
        foto(k, 'wstrzymane-plan')

        # Trener niczego się nie dowiaduje.
        t.evaluate("location.reload()")
        gotowe(t, 2500)
        w = api(t, 'tydzienPlanu', {'cel': cel})
        sprawdz('trener widzi plan bez śladu wstrzymania', 'wstrzym' not in json.dumps(w, ensure_ascii=False) and 'wstrzym' not in t.locator('body').inner_text().lower())

        # Wyjaśnienie przyciskiem. Dzisiaj wraca do planu.
        idz(k, 'Wiesław')
        k.get_by_role('button', name='To już wyjaśnione').first.click()
        k.get_by_role('button', name=re.compile('lekarz', re.I)).first.click()
        k.get_by_role('button', name='Tak, potwierdzam').click()
        gotowe(k, 1200)
        idz(k, 'Dzisiaj')
        sprawdz('po wyjaśnieniu Dzisiaj znów pokazuje plan', 'interwały' in tekst(k) and 'wstrzymane' not in tekst(k), tekst(k)[:300])

        # Ból z formularza: właściciel ma go przy planie, trener tuż przed zatwierdzeniem, także gdy formularz był już otwarty.
        # Ten sam formularz, który trener ma otwarty, zanim zawodniczka zgłosi ból.
        t.locator('.zakladki button', has_text=re.compile('Kasia', re.I)).first.click()
        gotowe(t, 1200)
        t.get_by_role('button', name='Kalendarz treningowy', exact=True).first.click()
        gotowe(t, 1500)
        t.get_by_role('button', name='Zaplanuj pojedynczy dzień').first.click()
        t.wait_for_timeout(500)
        api(k, 'zapiszBol', {'id': 'c' * 32, 'wersja': 0, 'dzien': dzis, 'miejsce': 'Kolano', 'strona': 'prawa', 'nasilenie': 'Silny', 'wplyw': 'Trenuję mniej', 'opis': 'tylko dla mnie', 'stan': 'trwa', 'koniec': None, 'dlaTrenera': True})
        idz(k, 'Plan i wykonanie')
        sprawdz('zgłoszony ból stoi nad planem', 'kolano (silny)' in k.locator('[data-uwaga=bol]').inner_text())
        idz(k, 'Wiesław')
        k.locator('main .cz-pisz input').fill('Co mam dziś w planie?')
        k.keyboard.press('Enter')
        k.get_by_text(re.compile('Masz zgłoszony ból, który trwa: kolano')).first.wait_for()
        sprawdz('Wiesław mówi o bólu przed planem', True)
        foto(t, 'trener-formularz')
        t.get_by_label('Rodzaj treningu').select_option('Spokojny bieg')
        t.locator('main input[type=number]').filter(visible=True).first.fill('6')
        t.get_by_role('button', name=re.compile('^Sprawdź')).filter(visible=True).last.click()
        t.wait_for_timeout(1500)
        sprawdz('trener widzi ból nad przyciskiem „Zatwierdź”', 'trwa zgłoszony ból · kolano, silny' in tekst(t) and t.get_by_role('button', name=re.compile('^Zatwierdź')).filter(visible=True).count() >= 1, tekst(t)[-900:])
        sprawdz('prywatny opis bólu nie stoi przy planie', 'tylko dla mnie' not in tekst(t))
        foto(t, 'trener-bol')
        # Dzień wolny od trenera i własny bieg: zawodniczka widzi oba i pytanie, co obowiązuje.
        w = api(t, 'tydzienPlanu', {'cel': cel})
        numer = next(j['id'] for j in w['jednostki'] if j['data'] == dzis and j['autor'] == 'trener' and j['stan'] == 'zaplanowany')
        wersja = api(t, 'decyzjaBiegu', {'cel': cel, 'id': numer, 'wersja': w['wersje']['trener'], 'decyzja': 'odwołano'})['wersja']
        api(t, 'zlecBieg', {'cel': cel, 'id': None, 'data': dzis, 'typ': 'Dzień wolny', 'metry': None, 'minuty': None, 'wersja': wersja})
        api(k, 'wlasnyTrening', {'id': None, 'data': dzis, 'typ': 'Spokojny bieg', 'metry': 5000, 'wersja': api(k, 'tydzienPlanu', {})['wersje']['wlasny']})
        idz(k, 'Plan i wykonanie')
        sprawdz('sprzeczny dzień ma pytanie, a oba wpisy zostają', 'co obowiązuje' in k.locator('.sig-kolizje').inner_text() and 'spokojny bieg' in tekst(k), tekst(k)[:500])
        foto(k, 'sprzeczny-dzien')
        sprawdz('bez błędów strony', not bledy, bledy)
        print('PROBA wstrzymanie: alarm, plan, trener, wyjaśnienie, ból przed zatwierdzeniem, dzień wolny obok własnego biegu')
        b.close()
    finally:
        serwer.stdin.close()
        try:
            serwer.wait(20)
        except sp.TimeoutExpired:
            serwer.kill()
