"""Utrata sesji w trakcie pisania (XXV-01, XXVI-01, XXVIII-02): szkic wraca temu samemu kontu, tej samej osobie i tylko po naciśnięciu. Dane zmyślone, tylko 127.0.0.1.
Prawdziwa droga: sesja ginie na serwerze, aplikacja sama wraca przez osobną stronę logowania. BM_BADANE wskazuje inną kopię, BM_ZBIERZ=1 liczy dalej po błędzie."""
from pathlib import Path
import os, re, subprocess as sp, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[2])
WSZYSTKO = os.environ.get('BM_ZBIERZ') == '1'
wyniki = []
def sprawdz(nazwa, dobrze, szczegol=''):
    wyniki.append((nazwa, bool(dobrze)))
    print(('OK   · ' if dobrze else 'BŁĄD · ') + nazwa + ('' if dobrze else ' · ' + str(szczegol)[:400]), flush=True)
    if not dobrze and not WSZYSTKO:
        raise AssertionError(nazwa + ' · ' + str(szczegol)[:400])

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        def gotowe(p, ms=500):
            p.wait_for_timeout(150)
            p.wait_for_selector('main[aria-busy=false] h1, main[aria-busy=false] .pf-screen')
            p.wait_for_timeout(ms)
        def wybierz(p, kto, przycisk):
            p.wait_for_selector('.osoby article')
            p.locator('.osoby article', has=p.get_by_role('heading', name=kto, exact=True)).get_by_role('button', name=przycisk).first.click()
            gotowe(p, 2500)
        def wejdz(kto, przycisk):
            p = b.new_context(viewport={'width': 1366, 'height': 768}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            p.set_default_timeout(20000)
            p.sesja = None
            def slad(r):
                if r.url.endswith('/v1') and r.method == 'POST':
                    q = r.post_data_json or {}
                    p.sesja = q.get('sesja') or p.sesja
            p.on('request', slad)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.on('dialog', lambda x: x.accept())
            p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: d.get_by_role('button').first.click())
            p.goto(url)
            wybierz(p, kto, przycisk)
            return p
        # Serwer kończy sesję bez wiedzy tej karty. Dla aplikacji to samo co cofnięta zgoda i wygaśnięcie: następna odpowiedź to 401.
        def zabij(p):
            r = p.context.request.post(url + '/v1', data={'typ': 'wyjdz', 'q': {}, 'sesja': p.sesja, 'rewizja': 0}, headers={'Origin': url.rstrip('/')})
            assert r.status in (200, 401), r.status
        # Nasłuch dostępu często zauważa koniec sesji szybciej niż człowiek. Wtedy przycisku już nie ma i nic się nie dzieje.
        def nacisnij(p, nazwa):
            try:
                p.get_by_role('button', name=nazwa, exact=True).first.click(timeout=700)
            except Exception:
                pass
        def wrocila(p, stara):
            for _ in range(100):
                p.wait_for_timeout(200)
                if p.sesja and p.sesja != stara and p.locator('main[aria-busy=false]').count() and not p.url.rstrip('/').endswith('genesis#one'):
                    break
            gotowe(p, 1500)
        szkic = lambda p: p.locator('.szkic-pol').filter(visible=True)
        odzyskaj = lambda p: szkic(p).get_by_role('button', name='Odzyskaj szkic').click()
        kopia = lambda p: p.evaluate("sessionStorage.getItem('one-szkic-pol')")
        # Dopóki trwa poprzednia czynność, ekran nie przyjmuje następnej. Człowiek też czeka, aż przyciski ożyją.
        idz = lambda p, t: (p.wait_for_selector('main[aria-busy=false]'), p.evaluate("n=>document.querySelector('main').pf.idz(n)", t), gotowe(p, 900))
        pole = lambda p: p.get_by_label('Własna wiadomość').first

        a = wejdz('Kasia', 'Wejdź')
        def wiadomosc(tresc):
            if a.evaluate("document.querySelector('main').dataset.ekran") != 'Wiadomości':
                idz(a, 'Wiadomości')
            pole(a).click()
            pole(a).fill(tresc)
            a.wait_for_timeout(900)
        ile = lambda tresc: a.get_by_text(tresc, exact=True).count()

        wiadomosc('Szkic próbny Szafir')
        sprawdz('kopia w karcie jest zaszyfrowana', kopia(a) and 'Szafir' not in kopia(a) and 'wiadomo' not in kopia(a).lower(), kopia(a))
        stara = a.sesja
        zabij(a)
        nacisnij(a, 'Wyślij tekst')
        wrocila(a, stara)
        sprawdz('po powrocie na to samo konto czeka szkic', szkic(a).count() == 1, a.locator('body').inner_text()[:300])
        sprawdz('szkic nie pokazuje treści, zanim ktoś go odzyska', 'Szafir' not in a.locator('body').inner_text())
        idz(a, 'Ból i dyskomfort')
        odzyskaj(a)
        sprawdz('na innym ekranie szkic się nie wstawia', 'inny ekran' in szkic(a).inner_text() and 'Szafir' not in a.locator('main').inner_text(), szkic(a).inner_text())
        idz(a, 'Wiadomości')
        sprawdz('nic nie wysłało się samo', ile('Szkic próbny Szafir') == 0)
        odzyskaj(a)
        sprawdz('szkic wraca do pola', pole(a).input_value() == 'Szkic próbny Szafir', pole(a).input_value())
        a.get_by_role('button', name='Wyślij tekst', exact=True).first.click()
        gotowe(a, 1200)
        sprawdz('po ręcznym wysłaniu jest jedna wiadomość', ile('Szkic próbny Szafir') == 1, ile('Szkic próbny Szafir'))
        a.wait_for_timeout(700)
        sprawdz('po zapisie kopia znika', kopia(a) is None and szkic(a).count() == 0, kopia(a))

        # Zapis dotarł, odpowiedź zginęła, a zaraz potem padła sesja.
        wiadomosc('Szkic próbny Topaz')
        zgubione = []
        def zgub(r):
            if r.request.method == 'POST' and (r.request.post_data_json or {}).get('typ') == 'wiadomosc' and not zgubione:
                zgubione.append(r.fetch().status)
                r.abort()
            else:
                r.fallback()
        a.route('**/v1', zgub)
        a.get_by_role('button', name='Wyślij tekst', exact=True).first.click()
        a.wait_for_timeout(1500)
        sprawdz('serwer zapisał, a odpowiedź zginęła', zgubione == [200], zgubione)
        stara = a.sesja
        zabij(a)
        nacisnij(a, 'Odzyskaj formularz')
        # Aplikacja wraca sama najwyżej raz na minutę, a to drugi raz. Człowiek naciska wtedy „Zaloguj się”.
        a.wait_for_timeout(1500)
        if a.sesja == stara:
            # „Zaloguj się” przy martwej sesji to powrót, a nie wylogowanie. Wylogowanie kasowało szkic, który ekran przed chwilą obiecał (NR5, typing_probe).
            nacisnij(a, 'Zaloguj się')
            a.wait_for_timeout(600)
            sprawdz('„Zaloguj się” po utracie sesji nie kasuje szkicu', kopia(a) is not None, a.locator('body').inner_text()[:300])
            a.evaluate("sessionStorage.removeItem('one-wrocil')")
            a.goto(url)
        wrocila(a, stara)
        sprawdz('szkic mówi, że zapis mógł dotrzeć', szkic(a).count() == 1 and 'najpierw sprawdź' in szkic(a).inner_text(), a.locator('body').inner_text()[:400])
        idz(a, 'Wiadomości')
        odzyskaj(a)
        a.get_by_role('button', name='Wyślij tekst', exact=True).first.click()
        gotowe(a, 1200)
        sprawdz('ponowienie bez zmian nie tworzy drugiej wiadomości', ile('Szkic próbny Topaz') == 1, ile('Szkic próbny Topaz'))

        # Dostęp znika, gdy ktoś właśnie pisze: ostatnie litery nie doczekały się jeszcze kopii, a karta niczego nie nacisnęła.
        a.evaluate("sessionStorage.removeItem('one-wrocil')")
        if a.evaluate("document.querySelector('main').dataset.ekran") != 'Wiadomości':
            idz(a, 'Wiadomości')
        pole(a).click()
        stara = a.sesja
        for porcja in ['Szkic próbny ', 'Beryl ', 'do ', 'końca']:
            pole(a).press_sequentially(porcja, delay=60)
        zabij(a)
        wrocila(a, stara)
        idz(a, 'Wiadomości')
        sprawdz('szkic pisany w chwili utraty dostępu wraca w całości', szkic(a).count() == 1, a.locator('body').inner_text()[:300])
        odzyskaj(a)
        sprawdz('razem z ostatnimi literami', pole(a).input_value() == 'Szkic próbny Beryl do końca', pole(a).input_value())
        a.get_by_role('button', name='Wyślij tekst', exact=True).first.click()
        gotowe(a, 1200)

        # Inna osoba w tej samej karcie. Zostawiamy jej wszystko, co mogło zostać po poprzedniej.
        wiadomosc('Szkic próbny Rubin')
        stary = kopia(a)
        a.evaluate("()=>{for(const m of [sessionStorage,localStorage])for(const k of Object.keys(m))if(k!=='one-szkic-pol')m.removeItem(k)}")
        a.goto(url)
        a.wait_for_timeout(1500)
        wybierz(a, 'Filip', re.compile('^Trener$'))
        sprawdz('inne konto nie dostaje szkicu ani jego śladu', szkic(a).count() == 0 and kopia(a) is None and 'Rubin' not in a.content(), kopia(a))
        a.evaluate("s=>sessionStorage.setItem('one-szkic-pol',s)", stary)
        a.reload()
        gotowe(a, 2000)
        sprawdz('podłożona cudza kopia też nie otwiera się innej osobie', szkic(a).count() == 0 and kopia(a) is None)
        a.context.close()

        # Zgłoszenie bólu: lista wyboru, tekst i zaznaczenie. Udostępnienie trenerowi ustawia się od nowa.
        a = wejdz('Kasia', 'Wejdź')
        idz(a, 'Ból i dyskomfort')
        def formularz_bolu():
            a.get_by_text('Zgłoś ból lub dyskomfort', exact=True).first.click()
            a.wait_for_timeout(300)
        formularz_bolu()
        a.get_by_label('Miejsce').first.select_option('Kolano')
        a.get_by_label('Opis (opcjonalny)').first.click()
        a.get_by_label('Opis (opcjonalny)').first.fill('Szkic próbny Onyks')
        a.wait_for_timeout(900)
        stara = a.sesja
        zabij(a)
        nacisnij(a, 'Zapisz zgłoszenie')
        wrocila(a, stara)
        if a.evaluate("document.querySelector('main').dataset.ekran") != 'Ból i dyskomfort':
            idz(a, 'Ból i dyskomfort')
        formularz_bolu()
        odzyskaj(a)
        sprawdz('zgłoszenie bólu wraca z miejscem i opisem', [a.get_by_label('Miejsce').first.input_value(), a.get_by_label('Opis (opcjonalny)').first.input_value()] == ['Kolano', 'Szkic próbny Onyks'])
        a.get_by_role('button', name='Zapisz zgłoszenie', exact=True).first.click()
        gotowe(a, 1200)
        sprawdz('po zapisie jest jedno zgłoszenie', a.locator('main').inner_text().count('Szkic próbny Onyks') == 1, a.locator('main').inner_text().count('Szkic próbny Onyks'))

        # Urządzenie wspólne: żadnej kopii poza otwartą kartą.
        a.evaluate("localStorage.setItem('one-wspolne-urzadzenie','1')")
        wiadomosc('Szkic próbny Agat')
        sprawdz('na urządzeniu wspólnym nie ma kopii', kopia(a) is None, kopia(a))
        a.context.close()

        # Trener pisze do jednej osoby. Szkic nie może trafić do drugiej.
        t = wejdz('Filip', re.compile('^Trener$'))
        osoby = t.locator('.zakladki button')
        if osoby.count() > 1:
            def otworz(n):
                wroc = t.get_by_role('button', name=re.compile('^(← )?Wróć')).filter(visible=True)
                if not osoby.count() and wroc.count():
                    wroc.first.click()
                    gotowe(t, 900)
                osoby.nth(n).click()
                gotowe(t, 900)
                t.locator('main').get_by_role('button', name='Wiadomości', exact=True).last.click()
                gotowe(t, 900)
            nazwa = osoby.nth(0).inner_text()
            otworz(0)
            pole(t).click()
            pole(t).fill('Szkic trenera Jaspis')
            t.wait_for_timeout(900)
            sprawdz('trener ma szyfrowaną kopię', kopia(t) and 'Jaspis' not in kopia(t), kopia(t))
            stara = t.sesja
            zabij(t)
            nacisnij(t, 'Wyślij tekst')
            wrocila(t, stara)
            otworz(1)
            odzyskaj(t)
            sprawdz('u innej osoby szkic trenera się nie wstawia', pole(t).input_value() == '' and szkic(t).count() == 1, pole(t).input_value())
            otworz(0)
            odzyskaj(t)
            sprawdz('u właściwej osoby wraca', pole(t).input_value() == 'Szkic trenera Jaspis', nazwa + ' · ' + szkic(t).inner_text() if szkic(t).count() else '')
        else:
            sprawdz('trener ma co najmniej dwie osoby', False)
        sprawdz('strona bez błędów', not bledy, bledy[:3])
        b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(30)
zle = [n for n, ok in wyniki if not ok]
print('RAZEM ' + str(len(wyniki) - len(zle)) + '/' + str(len(wyniki)))
sys.exit(bool(zle))
