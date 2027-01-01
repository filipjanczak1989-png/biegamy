"""INDEPENDENT ONE: podstawowe One z całkowicie wyłączonym Wiesławem, w prawdziwym Chrome. Telefon i komputer, trwający alarm, wyjaśnienie go
w „Pomoc i bezpieczeństwo”, awaria serwera i brak sieci na ekranie pomocy, praca trenera, gra bez przewodnika.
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
        def bez_imienia(p, gdzie):
            calosc = p.locator('body').inner_text() + ' ' + ' '.join(p.evaluate("()=>[...document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')].filter(e=>e.getClientRects().length).flatMap(e=>['aria-label','title','alt','placeholder'].map(a=>e.getAttribute(a)).filter(Boolean))"))
            sprawdz(gdzie + ': ani słowa o Wiesławie', not re.search('wies.aw|czes.aw', calosc, re.I), [w for w in calosc.splitlines() if re.search('wies.aw|czes.aw', w, re.I)][:5])
        def foto(p, n):
            if zrzuty:
                p.screenshot(path=str(Path(zrzuty) / (n + '.png')), full_page=True)

        k = wejdz('Kasia', 'Wejdź', 360, 800)
        sprawdz('strona nie ma znacznika pomocnika', not k.evaluate("document.documentElement.hasAttribute('data-czeslaw')"))
        sprawdz('Wiesława nie ma w trasach ani w dolnym menu', not k.evaluate("document.querySelector('main').pf.trasy?.includes('Wiesław')"))
        for e in ['Dzisiaj', 'Plan i wykonanie', 'Dziennik treningów', 'Forma i analiza', 'Kalendarz', 'Ja', 'Społeczność', 'Miasto Dobra', 'Odznaki', 'Starty', 'Powiadomienia', 'Ból i dyskomfort', 'Pomoc i bezpieczeństwo']:
            idz(k, e)
            bez_imienia(k, 'telefon · ' + e)
            sprawdz('telefon · ' + e + ': mieści się w szerokości', miesci(k))
        sprawdz('spokojny ekran pomocy: numery i brak wstrzymania', k.locator('main a[href^="tel:"]').count() == 3 and 'nic nie wstrzymuje' in tekst(k), tekst(k)[:400])
        foto(k, 'pomoc-spokojna')

        konto = api(k, 'kontekst', {})['konto']
        w = api(k, 'ochrona', {'ostroznosc': {'dla': konto, 'poziom': '112', 'nr': '112-' + str(int(time.time() * 1000) - 60000)}})
        sprawdz('alarm trwa', w['wstrzymane'])
        k.reload()
        gotowe(k, 2500)
        idz(k, 'Dzisiaj')
        sprawdz('Dzisiaj: treningi są wstrzymane', 'treningi są wstrzymane' in tekst(k), tekst(k)[:400])
        bez_imienia(k, 'telefon · Dzisiaj w alarmie')
        k.get_by_role('button', name='Zobacz, co dalej').first.click()
        gotowe(k, 1500)
        sprawdz('przycisk prowadzi do pomocy z numerem 112 i sprawą', k.locator('main a[href="tel:112"]').first.is_visible() and 'treningi są wstrzymane' in tekst(k), tekst(k)[:400])
        foto(k, 'pomoc-alarm')
        for e in ['Plan i wykonanie', 'Kalendarz']:
            idz(k, e)
            if e == 'Kalendarz' and 'wstrzyman' not in tekst(k):
                # W niedzielę w tym tygodniu nie ma już czego wstrzymywać. Uwaga stoi przy najbliższych treningach.
                k.get_by_role('button', name='Następny tydzień').first.click()
                gotowe(k, 1200)
            sprawdz(e + ' odsyła do pomocy', 'pomoc i bezpieczeństwo' in tekst(k), tekst(k)[:400])
            bez_imienia(k, 'telefon · ' + e + ' w alarmie')
        idz(k, 'Pomoc i bezpieczeństwo')
        k.evaluate("document.documentElement.style.setProperty('font-size','200%','important')")
        k.wait_for_timeout(400)
        r = k.locator('main a[href="tel:112"]').first.bounding_box()
        sprawdz('tekst 200 %: przycisk 112 ma wygodny rozmiar i nic nie wystaje', r['height'] >= 44 and miesci(k), r)
        foto(k, 'pomoc-alarm-200')
        k.evaluate("document.documentElement.style.removeProperty('font-size')")
        k.get_by_role('button', name='To już wyjaśnione').click()
        k.wait_for_timeout(400)
        k.get_by_role('button', name='Jeszcze nie').click()
        k.wait_for_timeout(600)
        sprawdz('„Jeszcze nie” niczego nie zamyka', api(k, 'ochrona', {})['wstrzymane'] and 'treningi są wstrzymane' in tekst(k))
        k.get_by_role('button', name='To już wyjaśnione').click()
        k.get_by_role('button', name=re.compile('lekarz', re.I)).first.click()
        sprawdz('pierwsze dotknięcie powodu jeszcze niczego nie zamyka', api(k, 'ochrona', {})['wstrzymane'])
        k.get_by_role('button', name='Tak, potwierdzam').click()
        k.wait_for_timeout(1500)
        sprawdz('po potwierdzeniu treningi wracają', not api(k, 'ochrona', {})['wstrzymane'] and 'nic nie wstrzymuje' in tekst(k), tekst(k)[:500])
        foto(k, 'pomoc-wyjasnione')
        idz(k, 'Dzisiaj')
        sprawdz('Dzisiaj znów pokazuje dzień', 'treningi są wstrzymane' not in tekst(k), tekst(k)[:300])

        # Serwer nie odpowiada na pytanie o sprawę, a potem nie ma sieci: numery i rada zostają.
        k.context.route('**/v1', lambda r: r.fulfill(status=503, json={}) if (r.request.post_data_json or {}).get('typ') == 'ochrona' else r.fallback())
        idz(k, 'Pomoc i bezpieczeństwo')
        sprawdz('awaria: numery są, a ekran nie twierdzi, że wszystko w porządku', k.locator('main a[href^="tel:"]').count() == 3 and 'nie mogę teraz sprawdzić' in tekst(k) and 'nic nie wstrzymuje' not in tekst(k), tekst(k)[:400])
        foto(k, 'pomoc-awaria')
        k.context.unroute_all(behavior='ignoreErrors')
        k.get_by_role('button', name='Sprawdź jeszcze raz').click()
        k.wait_for_timeout(1000)
        sprawdz('po awarii odpowiedź wraca', 'nic nie wstrzymuje' in tekst(k), tekst(k)[:400])

        # Zgłoszenie z przycisku: jedno zdanie, treningi stoją od razu. Bez odpowiedzi serwera pamięta je to urządzenie i oddaje samo.
        k.locator('main summary', has_text='Coś mi dolega').click()
        k.wait_for_timeout(300)
        sprawdz('zgłoszenie mieści się w szerokości', miesci(k))
        foto(k, 'pomoc-zgloszenie')
        k.get_by_role('button', name=re.compile('Choruję')).click()
        k.wait_for_timeout(1200)
        sprawdz('zgłoszenie wstrzymuje treningi od razu', 'treningi są wstrzymane' in tekst(k) and api(k, 'ochrona', {})['wstrzymane'], tekst(k)[:500])
        nowy = wejdz('Kasia', 'Wejdź', 390, 844)
        idz(nowy, 'Dzisiaj')
        sprawdz('drugi telefon widzi wstrzymanie', 'treningi są wstrzymane' in tekst(nowy), tekst(nowy)[:300])
        idz(nowy, 'Pomoc i bezpieczeństwo')
        nowy.get_by_role('button', name='To już wyjaśnione').click()
        nowy.get_by_role('button', name=re.compile('Choroba minęła')).click()
        nowy.get_by_role('button', name='Tak, potwierdzam').click()
        nowy.wait_for_timeout(1200)
        sprawdz('drugi telefon może je świadomie wyjaśnić', not api(nowy, 'ochrona', {})['wstrzymane'])
        nowy.context.close()
        zly = {'zly': True}
        k.context.route('**/v1', lambda r: r.fulfill(status=503, json={}) if zly['zly'] and (r.request.post_data_json or {}).get('typ') in ('ochrona', 'ochronaZglos') else r.fallback())
        k.reload()
        gotowe(k, 2500)
        zly['zly'] = False
        idz(k, 'Pomoc i bezpieczeństwo')
        zly['zly'] = True
        k.locator('main summary', has_text='Coś mi dolega').click()
        k.get_by_role('button', name=re.compile('Mam inny ból')).click()
        k.wait_for_timeout(1500)
        sprawdz('bez serwera zgłoszenie zostaje na urządzeniu, a nad ekranem stoi ostrzeżenie z numerem', 'przerwij-' in (k.evaluate("localStorage.getItem('one-ochrona')") or '') and k.locator('.ochrona-urzadzenia a[href="tel:112"]').is_visible())
        bez_imienia(k, 'telefon · ostrzeżenie z urządzenia')
        foto(k, 'pomoc-bez-serwera')
        zly['zly'] = False
        k.wait_for_selector('.ochrona-urzadzenia', state='detached')
        sprawdz('po powrocie serwera zgłoszenie samo dociera', api(k, 'ochrona', {})['wstrzymane'] and k.evaluate("localStorage.getItem('one-ochrona')") is None)
        k.context.unroute_all(behavior='ignoreErrors')

        t = wejdz('Filip', re.compile('^Trener$'), 1366, 768)
        bez_imienia(t, 'komputer · trener')
        for e in ['Poranny przegląd', 'Zespół', 'Kalendarz', 'Warsztat planów', 'Porównanie zawodników', 'Rozmowy']:
            p = t.get_by_role('button', name=e, exact=True)
            if p.count():
                p.first.click()
                gotowe(t, 1200)
                bez_imienia(t, 'komputer · ' + e)
                t.reload()
                gotowe(t, 2000)
        r = k.context.request.get(url + '/world/styl.css')
        sprawdz('gra ma styl, który chowa jej przewodnika', r.status in (200, 503) and (r.status == 503 or '.trener,' in r.text()))
        zle = sorted({z for z in zapytania if z.startswith('czeslaw')})
        sprawdz('żaden ekran nie zapytał o Wiesława', not zle, zle)
        sprawdz('bez błędów strony', not bledy, bledy)
        print('PROBA niezalezne: One bez Wiesława, alarm, wyjaśnienie, awaria, 200 %, telefon i komputer')
        b.close()
    finally:
        serwer.stdin.close()
        try:
            serwer.wait(20)
        except sp.TimeoutExpired:
            serwer.kill()
