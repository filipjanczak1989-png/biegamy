"""One jako aplikacja na telefonie, w prawdziwym Chromium. System zasłania stronę na czas wyboru pliku, aparatu i innej aplikacji,
a sieć na chwilę znika. Osoba ma wrócić do tego samego ekranu z tym, co wpisała, ale dopiero gdy serwer potwierdzi dostęp.
Odebrany dostęp i dłuższy brak sieci zamykają widok. Dane syntetyczne, katalog tymczasowy."""
from pathlib import Path
from subprocess import Popen, PIPE, run
from playwright.sync_api import sync_playwright, expect
import json, os

ONE = Path(__file__).parent.parent
obce, bledy = [], []

def node(kod):
    return run(['node', '--no-warnings', '--input-type=module', '-e', kod], cwd=ONE, capture_output=True, check=True).stdout

def wyslij(typ, q, sesja=None):
    r = serwis.evaluate("""async ([typ, q, sesja]) => {
        const post = async tresc => fetch('/v1', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(tresc)})
        const rewizja = sesja ? (await (await post({typ: 'kontekst', q: {}, sesja})).json()).rewizja : undefined
        const r = await post({typ, q, sesja, rewizja})
        return [r.status, await r.json().catch(() => null)]
    }""", [typ, q, sesja])
    assert r[0] == 200, (typ, q, r)
    return r[1]

def karta(b):
    k = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    def trasa(route):
        if route.request.url.startswith(url):
            return route.continue_()
        obce.append(route.request.url)
        route.abort()
    k.route('**/*', trasa)
    # Chromium bez okna nie zasłania stron, więc stan widoczności podstawia próba. Zdarzenie jest to samo co na telefonie.
    k.add_init_script("""
        let zaslonieta = false
        Object.defineProperty(document, 'hidden', {configurable: true, get: () => zaslonieta})
        Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => zaslonieta ? 'hidden' : 'visible'})
        window.zaslon = x => {zaslonieta = x; document.dispatchEvent(new Event('visibilitychange'))}""")
    p = k.new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    return p

def gotowe(p):
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false', timeout=15000)

def otworz(p, kto, rola, sekcja):
    id = wejdz(kto, rola)
    p.goto(url + '/odbior')
    p.evaluate("s => sessionStorage.setItem('one-wejscie', s)", id)
    p.goto(url)
    expect(p.locator('main h1')).to_be_visible(timeout=15000)
    gotowe(p)
    p.get_by_role('button', name=sekcja, exact=True).click()
    gotowe(p)

def widac(p):
    return p.evaluate("getComputedStyle(document.querySelector('main')).visibility") == 'visible'

def wpisz(p, tekst):
    pole = p.get_by_label('Moja nazwa')
    pole.fill(tekst)
    return pole

# Minęło sześć minut: przesuwamy zegar strony, zamiast czekać.
MINELO = "()=>{const t=Date.now.bind(Date);Date.now=()=>t()+360000}"
with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:'), url
        dowody = json.loads(serwer.stdout.readline())
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
            serwis = karta(b)
            serwis.goto(url + '/odbior')
            zetony = {k: wyslij('wejscie', {'typ': 'zarejestruj', 'dostawca': 'test', 'dowod': dowody[k].pop(), 'id': k, 'nazwa': n})['zeton']
                      for k, n in [('nowa', 'Nowa Właścicielka'), ('druga', 'Druga Zawodniczka')]}
            po = lambda q: wyslij('wejscie', {'typ': 'polecenie', 'org': 'las', 'rola': 'wlasciciel', 'zeton': zetony['nowa'], 'q': q})
            wyslij('wejscie', {'typ': 'zaloz', 'id': 'las', 'nazwa': 'Studio Las', 'rodzaj': 'studio', 'klucz': 'o', 'zeton': zetony['nowa']})
            po({'typ': 'zapros', 'konto': 'druga', 'rola': 'zawodnik', 'klucz': 'z'})
            wyslij('wejscie', {'typ': 'odpowiedz', 'org': 'las', 'rola': 'zawodnik', 'tak': True, 'klucz': 'z', 'zeton': zetony['druga']})

            # Trening z odcinkami od trenera. Tylko do takiego One przyjmuje plik z zegarka.
            po({'typ': 'nadaj', 'konto': 'nowa', 'rola': 'trener', 'klucz': 't'})
            po({'typ': 'polacz', 'zawodnik': 'druga', 'trener': 'nowa', 'klucz': 'p'})
            wejdz = lambda kto, rola: wyslij('wejscie', {'typ': 'wejdz', 'org': 'las', 'rola': rola, 'zeton': zetony[kto]})['sesja']
            wyslij('genesis', {'typ': 'udziel', 'odbiorca': 'nowa', 'zakresy': ['plan', 'treningi'], 'klucz': 'u'}, wejdz('druga', 'zawodnik'))
            wyslij('zlecBieg', json.loads(node("import {zlecenie} from './convergence/fit-probny.mjs';console.log(JSON.stringify(zlecenie('druga','2026-03-03')))")), wejdz('nowa', 'trener'))
            bieg = node("import {probaFit} from './syntetyczny-fit.mjs';process.stdout.write(Buffer.from(probaFit()))")

            # Inna aplikacja na chwilę: treść znika od razu, a po powrocie jest to samo pole z tym samym tekstem.
            p = karta(b)
            otworz(p, 'druga', 'zawodnik', 'Profil')
            pole = wpisz(p, 'Druga w trakcie pisania')
            p.evaluate('zaslon(true)')
            assert not widac(p), 'zasłonięta strona nie pokazuje treści'
            p.evaluate('zaslon(false)')
            expect(p.locator('main')).to_be_visible(timeout=5000)
            expect(pole).to_have_value('Druga w trakcie pisania')

            # Chwilowy brak sieci, krótszy niż dwa sprawdzenia dostępu.
            for _ in range(3):
                p.context.set_offline(True)
                p.wait_for_timeout(1200)
                p.context.set_offline(False)
                p.wait_for_timeout(2600)
            expect(pole).to_have_value('Druga w trakcie pisania')

            # Wybór pliku: telefon zasłania stronę, plik wraca do tej samej sekcji i zostaje sprawdzony.
            otworz(p, 'druga', 'zawodnik', 'Historia')
            p.get_by_role('button', name='Odcinki z biegu nr 1', exact=True).click()
            gotowe(p)
            p.locator('.fit-lapy summary').first.click()
            with p.expect_file_chooser() as okno:
                p.locator('.fit-lapy input[type=file]').click()
            p.evaluate('zaslon(true)')
            p.wait_for_timeout(2500)
            okno.value.set_files({'name': 'bieg.fit', 'mimeType': 'application/octet-stream', 'buffer': bieg})
            p.evaluate('zaslon(false)')
            expect(p.locator('main')).to_contain_text('13 okrążeń', timeout=8000)
            expect(p.locator('main')).to_be_visible(timeout=5000)

            # Edytowane pola znikają z DOM. Tylko ten sam kontekst może je odzyskać.
            otworz(p, 'druga', 'zawodnik', 'Profil')
            pole = wpisz(p, 'Odzyskaj po sprawdzeniu')
            p.context.set_offline(True)
            # Najpierw pięć minut cierpliwości: pole stoi z tym samym tekstem. Potem jak dotąd.
            expect(p.locator('aside')).to_contain_text('Widzisz ostatni odczyt', timeout=12000)
            expect(pole).to_have_value('Odzyskaj po sprawdzeniu')
            p.evaluate(MINELO)
            expect(p.locator('main .pf-odzysk h1')).to_have_text('Formularz nie jest zapisany', timeout=9000)
            expect(p.locator('main .pf-odzysk [role=status]')).to_contain_text('Brak połączenia')
            expect(pole).to_have_count(0)
            p.get_by_role('button', name='Odzyskaj formularz').click()
            expect(p.locator('aside')).to_contain_text('Nadal brak połączenia')
            expect(pole).to_have_count(0)
            p.context.set_offline(False)
            p.get_by_role('button', name='Odzyskaj formularz').click()
            expect(pole).to_have_value('Odzyskaj po sprawdzeniu')

            # Bez niezapisanych zmian nadal obowiązuje pełne zamknięcie widoku.
            otworz(p, 'druga', 'zawodnik', 'Profil')
            # Zostaje najwyżej pusty formularz biegu bez sieci, a z zamkniętego ekranu nic.
            pole = p.locator('main input:not([data-bez-sieci] *)')
            p.context.set_offline(True)
            p.evaluate(MINELO)
            expect(p.locator('aside')).to_have_text('Nie można potwierdzić dostępu. Widok został zamknięty.', timeout=9000)
            expect(pole).to_have_count(0)
            p.context.set_offline(False)
            p.get_by_role('button', name='Sprawdź dostęp').click()
            expect(p.locator('main')).to_contain_text('Mój tydzień', timeout=15000)

            # Dostęp odebrany, gdy aplikacja była w tle. Po powrocie nie ma ani treści, ani wpisanego tekstu.
            otworz(p, 'druga', 'zawodnik', 'Profil')
            pole = wpisz(p, 'Nie do pokazania')
            p.evaluate('zaslon(true)')
            po({'typ': 'odbierz', 'konto': 'druga', 'rola': 'zawodnik', 'powod': 'próba', 'klucz': 'x'})
            p.evaluate("""() => {
                window.przeblysk = false
                const patrz = () => {
                    const m = document.querySelector('main')
                    if (getComputedStyle(m).visibility === 'visible' && m.querySelector('input')) window.przeblysk = true
                    requestAnimationFrame(patrz)
                }
                patrz()
            }""")
            p.evaluate('zaslon(false)')
            expect(pole).to_have_count(0, timeout=15000)
            gotowe(p)
            expect(p.locator('main')).to_be_visible(timeout=5000)
            assert 'Studio Las' not in p.locator('main').inner_text(), 'bez roli nie ma ekranów organizacji'
            assert not p.evaluate('window.przeblysk'), 'treść mignęła przed sprawdzeniem dostępu'
            b.close()
        assert not obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(obce)))
        assert not bledy, 'błędy strony: ' + ' | '.join(bledy)
        print('OK: powrót do aplikacji, wybór pliku, chwilowy i dłuższy brak sieci, dostęp odebrany w tle')
    finally:
        serwer.stdin.close()
        serwer.wait(timeout=20)
