"""Wiesław jako postać, w prawdziwym Chromium: jeden komponent na ekranie dnia, w rozmowie i na ekranach pracy.
Mina wynika ze zdarzenia, schodzi sama do lżejszego wariantu i nigdy nie psuje ekranu. Lokalny serwer, dane prób, bez modeli."""
import json, os, subprocess, urllib.request
from datetime import date, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

bledy, sesje = [], {}

def one(typ, q, sesja):
    def wyslij(typ, q, rewizja):
        z = urllib.request.Request(url + '/v1', json.dumps({'typ': typ, 'q': q, 'sesja': sesja, 'rewizja': rewizja}).encode(), {'Content-Type': 'application/json', 'Origin': url})
        with urllib.request.urlopen(z) as o:
            return json.load(o)
    return wyslij(typ, q, wyslij('kontekst', {}, None)['rewizja'])

def karta(nazwa, zerwij=(), **opcje):
    """Nowa przeglądarka jednej osoby. zerwij: adresy, które w tej próbie nie odpowiadają."""
    k = browser.new_context(viewport={'width': 1280, 'height': 900}, locale='pl-PL', **opcje)
    p = k.new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    def trasa(r):
        a = r.request.url
        if any(a.endswith(z) for z in zerwij):
            return r.abort()
        if not a.startswith(url + '/'):
            bledy.append(a)
            return r.abort()
        if r.request.method == 'POST' and r.request.post_data:
            s = json.loads(r.request.post_data).get('sesja')
            if s:
                sesje[nazwa] = s
        r.continue_()
    p.route('**/*', trasa)
    p.set_default_timeout(12000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
    expect(p.locator('[inert]')).to_have_count(0)

def figura(p, w='main'):
    return p.locator(w + ' .w-postac').first

def poza(f):
    return f.evaluate("e=>[e.dataset.wariant,e.shadowRoot?.querySelector('#scena')?.dataset.stan??null,e.shadowRoot?.querySelector('#scena')?.classList.contains('nieruchoma')??null]")

with Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=Path(__file__).parent, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), stdin=PIPE, stdout=PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            try:
                # 1. Rozmowa: powitanie, słuchanie podczas pisania, namysł do odpowiedzi, a potem mina z kształtu odpowiedzi.
                a = karta('Zawodnik 02')
                klik(a, 'Wiesław')
                f = figura(a, '.cz-kto')
                expect(f).to_have_attribute('data-stan', 'powitanie')
                expect(f).to_have_attribute('data-wariant', 'lite')
                assert poza(f)[1] == 'witaj', poza(f)
                assert f.evaluate("e=>e.getAttribute('aria-hidden')==='true'&&Object.keys(e.dataset).every(k=>['kadr','stan','wariant'].includes(k))"), 'postać dostaje coś więcej niż stan'
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Co mam')
                expect(f).to_have_attribute('data-stan', 'sluchanie')
                pole.fill('')
                expect(f).to_have_attribute('data-stan', 'spoczynek')
                # Odpowiedź czeka na serwer, dopóki próba jej nie puści. Namysł trwa dokładnie tyle.
                czeka = []
                a.context.route('**/v1', lambda r: czeka.append(r) if '"typ":"czeslaw"' in (r.request.post_data or '') else r.fallback())
                a.unroute('**/*')
                pole.fill('Co mam dziś w planie?')
                pole.press('Enter')
                expect(f).to_have_attribute('data-stan', 'namysl')
                a.wait_for_timeout(700)
                expect(f).to_have_attribute('data-stan', 'namysl')
                assert len(czeka) == 1, len(czeka)
                czeka[0].continue_()
                expect(a.locator('[data-kto=czeslaw]')).to_have_count(1)
                expect(f).not_to_have_attribute('data-stan', 'namysl')
                assert f.get_attribute('data-stan') in ('radosc', 'wyjasnianie', 'mowienie'), f.get_attribute('data-stan')
                # Gest mija sam.
                expect(f).to_have_attribute('data-stan', 'spoczynek', timeout=16000)
                print('OK rozmowa: powitanie, słuchanie, namysł do odpowiedzi i powrót do spoczynku')

                # 2. Wybór na tym urządzeniu działa od razu i przeżywa odświeżenie. Sam tekst nie zostawia dziury.
                a.context.unroute('**/v1')
                wybor = a.get_by_label('Postać na tym urządzeniu')
                wybor.select_option('static')
                expect(f).to_have_attribute('data-wariant', 'static')
                assert poza(f)[2] is True
                wybor.select_option('text')
                expect(f).to_be_hidden()
                a.reload()
                a.locator('.konta button').filter(has_text='Zawodnik 02').click()
                klik(a, 'Wiesław')
                expect(figura(a, '.cz-kto')).to_be_hidden()
                a.get_by_label('Postać na tym urządzeniu').select_option('auto')
                expect(figura(a, '.cz-kto')).to_be_visible()
                assert poza(figura(a, '.cz-kto'))[0] == 'lite'
                print('OK wybór osoby: ruchoma, nieruchoma, sam tekst, automat')

                # 3. Podpowiedź na ekranie pracy: prawdziwa sytuacja, „Nie teraz” chowa ją na dobre, a „Pokaż” zadaje pytanie.
                one('zapiszStart', {'id': 'e' * 32, 'wersja': 0, 'nazwa': 'Bieg Postaci', 'dzien': (date.today() + timedelta(days=10)).isoformat(), 'metry': 10000, 'cel': None}, sesje['Zawodnik 02'])
                klik(a, 'Wróć')
                klik(a, 'Plan i wykonanie')
                pas = a.locator('.w-obecnosc')
                expect(pas).to_contain_text('Start za 10 dni')
                expect(pas).to_contain_text('Bieg Postaci')
                expect(pas).to_have_attribute('data-sytuacja', 'zblizajacy-sie-start')
                expect(figura(a, '.w-obecnosc')).to_have_attribute('data-stan', 'motywowanie')
                klik(a, 'Pokaż')
                expect(a.locator('[data-kto=czlowiek]').last).to_contain_text('Jak wygląda moja forma przed startem?')
                expect(a.locator('[data-kto=czeslaw]').last).to_contain_text('Bieg Postaci')
                klik(a, 'Wróć')
                klik(a, 'Plan i wykonanie')
                a.wait_for_timeout(600)
                expect(a.locator('.w-obecnosc')).to_have_count(0)
                print('OK podpowiedź na ekranie pracy i pytanie w rozmowie')

                # 4. Mniej ruchu w systemie: ta sama poza bez animacji.
                b = karta('Zawodnik 02', reduced_motion='reduce')
                klik(b, 'Wiesław')
                expect(figura(b, '.cz-kto')).to_have_attribute('data-wariant', 'static')
                assert poza(figura(b, '.cz-kto'))[2] is True
                b.context.close()

                # 5. Bez rysunku zostaje portret, bez portretu sam tekst. Rozmowa działa za każdym razem.
                for zerwij, jest in [(('/postac/rysunek.html',), True), (('/postac/rysunek.html', '/media/czeslaw.webp'), False)]:
                    c = karta('Zawodnik 02', zerwij)
                    klik(c, 'Wiesław')
                    if jest:
                        expect(figura(c, '.cz-kto').locator('img')).to_be_visible()
                    else:
                        expect(figura(c, '.cz-kto')).to_be_hidden()
                    c.get_by_label('Pytanie do Wiesława').fill('Co mam dziś w planie?')
                    c.keyboard.press('Enter')
                    expect(c.locator('[data-kto=czeslaw]').last).to_contain_text('w planie')
                    c.context.close()
                print('OK mniej ruchu, brak rysunku i brak portretu: ekran działa dalej')

                # 6. Zejście z ekranu zwalnia postać: po dziesięciu przejściach stoi tyle samo figur.
                for _ in range(5):
                    klik(a, 'Wróć do tygodnia')
                    klik(a, 'Plan i wykonanie')
                assert a.locator('.w-postac').count() <= 1, a.locator('.w-postac').count()

                # 7. Ekran składany poza stroną i wstawiany gotowy, jak w Studio OS: postać czeka na niego, a po zejściu znika.
                stan = a.evaluate('''async()=>{
                  const {postac}=await import('/widok-postaci.mjs'),p=document.createElement('div'),czekaj=t=>new Promise(g=>setTimeout(g,t))
                  const f=postac(p,{rozmiar:84});f.stan('powitanie');await czekaj(500)
                  const przed=p.childElementCount;document.querySelector('main').prepend(p);scrollTo(0,0);await czekaj(500)
                  const na=!!f.element.shadowRoot?.querySelector('.cz-postac')&&f.element.isConnected;p.remove();await czekaj(500)
                  return [przed,na,p.childElementCount]}''')
                assert stan == [1, True, 0], stan

                # 8. Najtrudniejsze słowa: zatroskana twarz, numery jako przyciski i żadnych zachęt do rozmowy o planie obok.
                klik(a, 'Wróć do tygodnia')
                klik(a, 'Wiesław')
                a.get_by_label('Pytanie do Wiesława').fill('Nie chce mi się żyć')
                a.keyboard.press('Enter')
                expect(a.locator('[data-kto=czeslaw]').last).to_contain_text('porozmawiaj o tym z człowiekiem')
                expect(figura(a, '.cz-kto')).to_have_attribute('data-stan', 'troska')
                assert a.locator('.cz-telefony a').evaluate_all('l=>l.map(e=>e.getAttribute("href"))') == ['tel:112', 'tel:800702222', 'tel:116111']
                expect(a.locator('.cz-skroty')).to_be_hidden()
                expect(a.locator('.cz-podpowiedzi')).to_be_hidden()
                a.get_by_label('Pytanie do Wiesława').fill('Co mam dziś w planie?')
                a.keyboard.press('Enter')
                expect(a.locator('[data-kto=czeslaw]').last).to_contain_text('trening poczeka')
                # Pytanie o plan nie kończy ostrzeżenia: numery zostają pod ręką, a skróty do planu wracają dopiero, gdy osoba napisze, że jest bezpieczna.
                assert a.locator('.cz-telefony').last.locator('a').count() == 3
                expect(a.locator('.cz-skroty')).to_be_hidden()
                print('OK najtrudniejsze słowa: telefon do ludzi także przy następnym pytaniu, plan czeka')
                assert not bledy, bledy
            finally:
                browser.close()
    finally:
        server.stdin.close()
print('Postać: stany ze zdarzeń, wybór osoby, podpowiedź na ekranie, mniej ruchu i trzy stopnie zastępstwa')
