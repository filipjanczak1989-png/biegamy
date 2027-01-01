"""Trzy prawdziwe wydania z Git na tym samym adresie, tych samych danych i tych samych profilach przeglądarki.
A → B → C → powrót do B. Filip i Kasia, każde z własnym profilem na dysku, przeglądarka zamykana i otwierana między krokami.
Użycie: python3 one/alpha/mobile/proba-wydan.py <A> <B> <C> [katalog na zrzuty]. Pełne numery Git. Dane zmyślone, tylko 127.0.0.1."""
from datetime import date, timedelta
from pathlib import Path
import json, os, shutil, subprocess as sp, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[3]
numery = sys.argv[1:4]
assert len(numery) == 3 and len(set(numery)) == 3 and all(len(n) == 40 for n in numery), 'Podaj trzy różne, pełne numery Git'
zrzuty = Path(sys.argv[4]) if len(sys.argv) > 4 else None
ADRES = 'http://127.0.0.1:8191'
kat = Path(tempfile.mkdtemp(prefix='wydania-'))
git = lambda *a, cwd=ROOT: sp.run(['git', *a], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()
proc = None
PRACOWNIK = """navigator.serviceWorker.ready.then(async r=>({stan:r.active?.state,czeka:!!(r.waiting||r.installing),pamieci:(await caches.keys()).filter(x=>x.startsWith('one-bez-internetu-')).length}))"""

def kopia(sha):
    k = kat / sha[:8]
    if not k.exists():
        git('-c', 'core.hooksPath=/dev/null', 'worktree', 'add', '--detach', str(k), sha)
        assert git('rev-parse', 'HEAD', cwd=k) == sha
        r = sp.run(['node', '--no-warnings', 'one/instaluj.mjs'], cwd=k, capture_output=True, text=True, timeout=600)
        assert r.returncode == 0, (r.stdout + r.stderr)[-600:]
    return k

def uruchom(sha, sekwencja=None):
    """Serwer z tego numeru. sekwencja: powrót, czyli ten sam kod z wyższą sekwencją i znacznikiem powrotu."""
    global proc
    zatrzymaj()
    k = kopia(sha)
    opis = json.loads((k / 'one/alpha/mobile/wydanie.json').read_text(encoding='utf-8')) | {'sha': sha}
    if sekwencja:
        opis |= {'sequence': sekwencja, 'rollback': True, 'changes': ['Powrót do poprzedniej wersji. Twoje dane zostają.']}
    plik = kat / 'wydanie.json'
    plik.write_text(json.dumps(opis), encoding='utf-8')
    env = {**os.environ, 'BM_ONE_ALPHA': str(plik), 'BM_ZYWE': str(kat / 'studio'), 'BM_DIRECTOR_OPEN': '0'}
    proc = sp.Popen(['node', '--no-warnings', '--import=./one/product-first/para.mjs', '--import=./one/product-first/obsada.mjs', 'one/zywe/start.mjs', '--director', '--port-8191'],
                    cwd=k, stdin=sp.PIPE, stdout=open(kat / 'serwer.log', 'w'), stderr=sp.STDOUT, env=env)
    for _ in range(1200):
        try:
            m = json.loads(urllib.request.urlopen(ADRES + '/alpha/release', timeout=2).read())
            assert m['sha'] == sha, m['sha']
            return m
        except (OSError, ValueError):
            assert proc.poll() is None, 'Serwer nie wstał: ' + sha[:8] + ' ' + (kat / 'serwer.log').read_text()[-500:]
            time.sleep(.25)
    raise AssertionError('Serwer milczy')

def zatrzymaj():
    global proc
    if proc:
        proc.stdin.close()
        proc.wait(40)
        proc = None

def ok(t):
    print('OK ', t, flush=True)

with sync_playwright() as pw:
    bledy, pytania, samo, otwarcia = [], [], [], []
    def profil(imie):
        c = pw.chromium.launch_persistent_context(kat / ('profil-' + imie), executable_path=os.environ.get('BM_CHROMIUM'), viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='pl-PL', timezone_id='Europe/Warsaw')
        p = c.pages[0] if c.pages else c.new_page()
        p.imie = imie
        p.set_default_timeout(30000)
        # Stare wydania pytają o zgodę na przeładowanie po wygaśnięciu sesji. Człowiek ją potwierdza.
        p.on('dialog', lambda d: (pytania.append(imie + ': ' + d.message[:120]), d.accept()))
        p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: (pytania.append(imie + ': ' + d.locator('p').inner_text()[:120]), d.get_by_role('button').first.click()))
        p.on('pageerror', lambda e: bledy.append(imie + ': ' + str(e)[:140]))
        p.on('request', lambda r: setattr(p, 'auth', {k: r.post_data_json[k] for k in ('sesja', 'rewizja')}) if r.url.endswith('/v1') and r.method == 'POST' and (r.post_data_json or {}).get('sesja') and 'rewizja' in r.post_data_json else None)
        return p
    def wejdz(p):
        p.wait_for_selector('.osoby article, .pf-view')
        if p.locator('.osoby article').count():
            p.locator('.osoby article', has=p.get_by_role('heading', name=p.imie, exact=True)).get_by_role('button', name='Zawodnik' if p.imie == 'Filip' else 'Wejdź', exact=True).click()
        p.wait_for_selector('.pf-view')
        p.wait_for_timeout(1200)
    def numer(p):
        return p.locator('meta[name=one-alpha]').get_attribute('data-sha')
    def api(p, typ, q):
        r = p.evaluate("""async d=>{const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},body:JSON.stringify(d)});return [r.status,await r.json().catch(()=>null)]}""", {**p.auth, 'typ': typ, 'q': q})
        assert r[0] == 200, (p.imie, typ, r)
        return r[1]
    def jazdy(p):
        w, q = [], {}
        while True:
            s = api(p, 'treningi', q)
            w += s['wpisy']
            if not s.get('dalej'):
                return sorted(x['metry'] for x in w if x.get('metry') and 24000 < x['metry'] < 24100)
            q = {'od': s['dalej']}
    def dodaj(p, nr, metry):
        api(p, 'zapiszAktywnosc', {'id': ('1' if p.imie == 'Filip' else '2') + str(nr).zfill(31), 'wersja': 0, 'rodzaj': 'Rower', 'dzien': str(date.today() - timedelta(days=1)), 'minuty': 60, 'metry': metry})
    def aktualizuj(p, sha):
        pasek = p.locator('#one-mobile')
        glowny = pasek.locator('.glowny')
        # Serwer wstał na nowo, więc sesja wygasła. Kto w tym czasie wrócił przez logowanie, ma już nowe wydanie bez pytania.
        p.wait_for_timeout(1500)
        if numer(p) == sha:
            samo.append(p.imie + ' ' + sha[:8])
            return wejdz(p)
        try:
            glowny.wait_for(state='visible', timeout=25000)
        except Exception:
            if not pasek.evaluate('e=>e.open'):
                pasek.locator('summary').first.click()
            pasek.locator('.a-actions button').nth(1).click()
            try:
                glowny.wait_for(state='visible')
            except Exception as e:
                raise AssertionError('Brak oferty ' + sha[:8] + ' dla ' + p.imie + ': ' + pasek.locator('strong').inner_text()) from e
        if zrzuty:
            zrzuty.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=zrzuty / ('oferta-' + p.imie + '-' + sha[:8] + '.png'))
        try:
            with p.expect_navigation(timeout=60000):
                glowny.click()
                # Czekanie na nową stronę nie obsługuje pytań na stronie, więc odpowiadamy tutaj.
                d = p.locator('dialog.one-pytanie[open]')
                for _ in range(20):
                    if d.count():
                        pytania.append(p.imie + ': ' + d.locator('p').inner_text()[:120]); d.get_by_role('button').first.click(); break
                    if glowny.count() == 0 or p.is_closed(): break
                    p.wait_for_timeout(150)
        except Exception as e:
            if zrzuty:
                p.screenshot(path=zrzuty / ('stop-' + p.imie + '-' + sha[:8] + '.png'), full_page=True)
            raise AssertionError('Brak przejścia do ' + sha[:8] + ' · blokada: ' + str(pasek.get_attribute('data-blokada')) + ' · ' + pasek.locator('strong').inner_text() + ' · ' + str(p.locator('aside').first.inner_text())[:200]) from e
        wejdz(p)
        assert numer(p) == sha, (numer(p), sha)
    try:
        A, B, C = numery
        wersje = {}
        wersje['A'] = uruchom(A)
        osoby = [profil('Filip'), profil('Kasia')]
        for i, p in enumerate(osoby):
            p.goto(ADRES)
            wejdz(p)
            assert numer(p) == A
            dodaj(p, 1, 24010 + i)
        spodziewane = {'Filip': [24010], 'Kasia': [24011]}
        ok('A ' + wersje['A']['version'] + ' ' + A[:8] + ': dwa profile, dwa wpisy')
        najwyzsza = wersje['A']['sequence']
        for nazwa, sha, cofniecie in (('B', B, False), ('C', C, False), ('B po powrocie', B, True)):
            m = wersje[nazwa] = uruchom(sha, najwyzsza + 1 if cofniecie else None)
            assert m['sequence'] > najwyzsza, 'sekwencja musi rosnąć'
            najwyzsza = m['sequence']
            for i, p in enumerate(osoby):
                aktualizuj(p, sha)
                assert jazdy(p) == spodziewane[p.imie], (p.imie, jazdy(p))
                nowe = 24010 + 10 * (len(spodziewane[p.imie])) + i
                dodaj(p, len(spodziewane[p.imie]) + 1, nowe)
                spodziewane[p.imie] = sorted(spodziewane[p.imie] + [nowe])
                assert jazdy(p) == spodziewane[p.imie]
                # Dwie pamięci są tu w porządku tylko wtedy, gdy następca czeka na zamknięcie starej karty.
                sw = p.evaluate(PRACOWNIK)
                assert sw['pamieci'] == 1 or sw['czeka'] and sw['pamieci'] == 2, sw
            ok(nazwa + ' ' + m['version'] + ' ' + sha[:8] + ' sekwencja ' + str(m['sequence']) + ': oba telefony po aktualizacji, dawne i nowe wpisy, bez ponownej instalacji')
            # Zamknięta i otwarta aplikacja nadal jest w tym samym wydaniu, a dane są te same. Strona „bez internetu” z nowego wydania
            # czeka na zamknięcie wszystkich okien, więc najpóźniej przy drugim otwarciu nie może być śladu po starej.
            for otwarcie in (1, 2):
                for p in osoby:
                    p.wait_for_timeout(1500)
                    p.context.close()
                osoby = [profil('Filip'), profil('Kasia')]
                stany = []
                for p in osoby:
                    p.goto(ADRES)
                    wejdz(p)
                    assert numer(p) == sha and jazdy(p) == spodziewane[p.imie]
                    p.wait_for_timeout(2000)
                    stany.append(p.evaluate(PRACOWNIK))
                if all(x == {'stan': 'activated', 'czeka': False, 'pamieci': 1} for x in stany):
                    otwarcia.append(otwarcie)
                    break
            else:
                raise AssertionError('po drugim otwarciu został stary pracownik: ' + json.dumps(stany))
        ok('po zamknięciu i otwarciu przeglądarki ten sam numer i te same dane')
        for p in osoby:
            assert not [x for x in jazdy(p) if x not in spodziewane[p.imie]], 'cudze dane'
            p.context.close()
        assert not bledy, bledy[:4]
        print('WESZŁY PRZY PONOWNYM LOGOWANIU', samo)
        print('STRONA BEZ INTERNETU Z NOWEGO WYDANIA PO OTWARCIU NR', otwarcia)
        print('PYTANIA PRZY AKTUALIZACJI', len(pytania), pytania[:4])
        print('WYDANIA', json.dumps({k: [v['version'], v['sha'][:8], v['sequence'], bool(v.get('rollback'))] for k, v in wersje.items()}, ensure_ascii=False))
    finally:
        zatrzymaj()
        for k in kat.iterdir():
            if (k / '.git').exists():
                sp.run(['git', 'worktree', 'remove', '--force', str(k)], cwd=ROOT, capture_output=True)
        shutil.rmtree(kat, ignore_errors=True)
