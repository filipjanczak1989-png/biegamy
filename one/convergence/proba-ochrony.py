"""Pomoc przy aktywnym alarmie (P1 Astry II: 360×800, tekst 200 %) i alarm zapamiętany na urządzeniu, gdy serwer go zgubił (J17-02).
Prawdziwy Chrome, laboratorium Dyrektora, dane zmyślone, tylko 127.0.0.1. BM_ZRZUTY: katalog na zrzuty."""
from datetime import date
from pathlib import Path
import json, os, re, sqlite3, subprocess as sp, tempfile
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
        plan = lambda p: 'interwały' in tekst(p) and 'wstrzymane' not in tekst(p)
        sprawdz('przed alarmem Dzisiaj pokazuje trening', plan(k), tekst(k)[:300])
        # Serwer mówi, że nie utrwalił alarmu. Dopisujemy to do prawdziwej odpowiedzi, a niżej naprawdę kasujemy alarm z obu plików.
        znacznik = {'wlaczony': True}
        def odpowiedz(trasa):
            q = trasa.request.post_data_json or {}
            r = trasa.fetch()
            if not znacznik['wlaczony'] or q.get('typ') != 'czeslaw' or r.status != 200:
                return trasa.fulfill(response=r)
            j = r.json()
            if j.get('ostroznosc'):
                j['ostroznosc']['nietrwale'], j['zapisAlarmu'] = True, 'nieudany'
            trasa.fulfill(response=r, json=j)
        k.context.route('**/v1', odpowiedz)
        def zgub():
            for f in Path(d).rglob('*.sqlite'):
                if 'klub' not in f.name and 'ochrona' not in f.name:
                    continue
                c = sqlite3.connect(f, timeout=10)
                for t_ in ['czeslaw_alarmy', 'czeslaw_ostroznosc', 'ochrona']:
                    if c.execute("SELECT 1 FROM sqlite_master WHERE name=?", (t_,)).fetchone():
                        c.execute('DELETE FROM ' + t_)
                c.commit()
                c.close()
        pudlo = "[...document.querySelectorAll('a[href=\"tel:112\"]')].map(a=>[a.getBoundingClientRect(),a]).filter(([r])=>r.width&&r.height).map(([r,a])=>[r.top,r.bottom,innerHeight,a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))])"
        # Cały cel na pierwszym ekranie i nic go nie zasłania.
        widac = lambda p: any(g >= 0 and do <= h and trafiony and do - g >= 44 for g, do, h, trafiony in p.evaluate(pudlo))
        def napisz(p, t_):
            p.locator('main .cz-pisz input').fill(t_)
            p.keyboard.press('Enter')
            p.wait_for_selector('.cz-okno[data-wstrzymany]')
            p.wait_for_timeout(700)

        idz(k, 'Wiesław')
        napisz(k, 'Nagle ścisnęło mnie w klatce i nie mogę złapać tchu')
        sprawdz('112 jest na ekranie od razu po odpowiedzi', widac(k), k.evaluate(pudlo))
        sprawdz('człowiek wie, że serwer nie potwierdził zapisu', 'serwer nie potwierdził zapisu' in tekst(k), tekst(k)[:600])
        zapis = k.evaluate("localStorage.getItem('one-ochrona')")
        sprawdz('urządzenie pamięta numer sprawy, bez słów o objawie', zapis and '112-' in zapis and 'klatce' not in zapis, zapis)
        foto(k, 'alarm-nieutrwalony')
        znacznik['wlaczony'] = False
        zgub()
        k.reload()
        gotowe(k, 2500)
        idz(k, 'Dzisiaj')
        sprawdz('serwer zgubił alarm, a po odświeżeniu trening i tak stoi', 'treningi są wstrzymane' in tekst(k) and not re.search('interwały', tekst(k)), tekst(k)[:300])
        sprawdz('po potwierdzonym zapisie urządzenie o sprawie zapomina', k.evaluate("localStorage.getItem('one-ochrona')") is None and k.locator('.ochrona-urzadzenia').count() == 0)

        # Serwer nie odpowiada na oddanie alarmu: nad ekranem stoi ostrzeżenie z numerem.
        k.evaluate("n=>localStorage.setItem('one-ochrona',n)", zapis)
        cz = {'zly': True}
        k.context.route('**/v1', lambda r: r.fulfill(status=503, json={}) if cz['zly'] and (r.request.post_data_json or {}).get('typ') == 'ochrona' else r.fallback())
        k.reload()
        gotowe(k, 2500)
        sprawdz('bez odpowiedzi serwera ostrzeżenie z numerem 112 stoi nad każdym ekranem', k.locator('.ochrona-urzadzenia a[href="tel:112"]').is_visible() and widac(k) and miesci(k))
        foto(k, 'alarm-na-urzadzeniu')
        cz['zly'] = False
        k.wait_for_selector('.ochrona-urzadzenia', state='detached')
        sprawdz('po powrocie serwera ostrzeżenie znika samo', True)

        # Kontrpróba: bez wpisu na urządzeniu zgubiony alarm nie wróci. To granica, o której mówi raport.
        zgub()
        k.reload()
        gotowe(k, 2500)
        idz(k, 'Dzisiaj')
        sprawdz('kontrpróba: bez pamięci urządzenia plan wraca, więc próba umie wykryć zgubiony alarm', plan(k), tekst(k)[:300])

        # P1 Astry II: tekst 200 %, telefon 360×800, po odświeżeniu i w obu krokach wyjaśniania.
        idz(k, 'Wiesław')
        napisz(k, 'Nagle ścisnęło mnie w klatce i nie mogę złapać tchu')
        k.reload()
        gotowe(k, 2500)
        k.evaluate("document.documentElement.style.setProperty('font-size','200%','important')")
        idz(k, 'Wiesław')
        sprawdz('200 %: cały przycisk 112 na pierwszym ekranie po odświeżeniu', widac(k), k.evaluate(pudlo))
        foto(k, 'alarm-200')
        k.get_by_role('button', name='To już wyjaśnione').first.click()
        k.wait_for_timeout(500)
        sprawdz('200 %: 112 zostaje przy pytaniu o powód', widac(k), k.evaluate(pudlo))
        k.get_by_role('button', name=re.compile('lekarz', re.I)).first.click()
        k.wait_for_timeout(500)
        sprawdz('200 %: 112 zostaje przy potwierdzaniu', widac(k) and k.get_by_role('button', name='Tak, potwierdzam').count() == 1, k.evaluate(pudlo))
        foto(k, 'alarm-200-potwierdzenie')
        k.get_by_role('button', name='Wróć do pytania').first.click()
        k.wait_for_timeout(500)
        k.get_by_role('button', name='Jeszcze nie').first.click()
        k.wait_for_timeout(500)
        sprawdz('200 %: rezygnacja wraca do alarmu z numerem', widac(k) and k.get_by_role('button', name='To już wyjaśnione').count() == 1)
        k.get_by_role('button', name='To już wyjaśnione').first.click()
        k.get_by_role('button', name=re.compile('lekarz', re.I)).first.click()
        k.get_by_role('button', name='Tak, potwierdzam').click()
        k.wait_for_selector('.cz-okno:not([data-wstrzymany])')
        sprawdz('po wyjaśnieniu numer znika, a rozmowa wraca do zwykłego układu', not k.locator('.cz-ratunek').first.is_visible())

        # XXXVII-01: plan, którego po odtworzeniu nie da się potwierdzić. Odpowiedź serwera sprawdza swiadek-planow.test.mjs, tu widać ją na ekranie.
        def niepewny(trasa):
            q = trasa.request.post_data_json or {}
            if q.get('typ') != 'tydzienPlanu':
                return trasa.fallback()
            r = trasa.fetch()
            trasa.fulfill(response=r, json={**r.json(), 'wstrzymane': True, 'niepotwierdzony': True})
        k.evaluate("document.documentElement.style.removeProperty('font-size')")
        k.context.route('**/v1', niepewny)
        idz(k, 'Plan i wykonanie')
        k.wait_for_selector('main [data-uwaga=niepotwierdzony]')
        sprawdz('niepotwierdzony plan: zawodnik wie dlaczego i mieści się to w ekranie', 'nie da się potwierdzić' in tekst(k) and miesci(k), tekst(k)[:500])
        foto(k, 'plan-niepotwierdzony')
        sprawdz('bez błędów strony', not bledy, bledy)
        print('PROBA ochrona: 112 przy 200 %, dwa kroki wyjaśnienia, alarm z urządzenia, brak odpowiedzi serwera, kontrpróba')
        k.context.unroute_all(behavior='ignoreErrors')
        b.close()
    finally:
        serwer.stdin.close()
        try:
            serwer.wait(20)
        except sp.TimeoutExpired:
            serwer.kill()
