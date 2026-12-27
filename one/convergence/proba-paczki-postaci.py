"""Nowy wygląd Wiesława jako paczka, w prawdziwym Chromium. Paczka jest zmyślona: kolorowe plansze z nazwą stanu i dwa małe moduły.
Sprawdza drogę, którą wejdzie praca Klaudiusza V: portrety, lekka i pełna animacja, zejście niżej, pauza i sprzątanie. Lokalny serwer, bez modeli."""
import base64, hashlib, json, os, subprocess, tempfile
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

PORTRETY = ['spoczynek', 'sluchanie', 'namysl', 'radosc', 'troska']
TWARZ = [.25, .1, .5, .4]
PLANSZA = """([nazwa,barwa])=>{const c=document.createElement('canvas');c.width=640;c.height=800;const x=c.getContext('2d');x.fillStyle=barwa;x.fillRect(0,0,640,800)
 x.fillStyle='#ffe0c0';x.fillRect(160,80,320,320);x.fillStyle='#111';x.font='bold 56px sans-serif';x.textAlign='center';x.fillText(nazwa,320,250);x.fillText('tułów',320,640);return c.toDataURL('image/webp',.8).split(',')[1]}"""
# Lite zapisuje, co dostaje od One. Pełna wersja celowo nie daje się uruchomić.
LITE = """export async function zbuduj({kontener,adres,kadr,ograniczony,sygnal}){
  const d=globalThis.dziennikPostaci??=[],zapisz=(...x)=>d.push(x),e=document.createElement('div')
  zapisz('zbuduj',kadr,ograniczony,adres('lite/x.webp'),sygnal instanceof AbortSignal,kontener.childElementCount)
  e.dataset.lite='';e.style.cssText='position:absolute;inset:0;background:#2a7';kontener.append(e)
  return {stan(n,o){zapisz('stan',n,o.sila);e.dataset.stan=n},usta(n){zapisz('usta',n)},mow(t){zapisz('mow',t)},pauza(t){zapisz('pauza',t)},zwolnij(){zapisz('zwolnij',sygnal.aborted)}}
}
"""
FULL = "export async function zbuduj(){throw Error('karta graficzna odmówiła')}\n"
bledy = []

def suma(b):
    return hashlib.sha256(b).hexdigest()

def paczka(b, kat):
    p = b.new_page()
    pliki = {'lite/lite.mjs': LITE.encode(), 'full/full.mjs': FULL.encode()}
    for i, n in enumerate(PORTRETY):
        pliki['portrety/' + n + '.webp'] = base64.b64decode(p.evaluate(PLANSZA, [n, 'hsl(%d 60%% 45%%)' % (i * 70)]))
    p.close()
    for n, t in pliki.items():
        (kat / n).parent.mkdir(parents=True, exist_ok=True)
        (kat / n).write_bytes(t)
    (kat / 'manifest.json').write_text(json.dumps({'format': 'czeslaw-alive', 'wersja': 1, 'wydanie': '2026-12-26.7', 'referencja': {'zatwierdzili': 'próba', 'dnia': '2026-12-26'},
        'portrety': {n: {'plik': 'portrety/' + n + '.webp', 'szer': 640, 'wys': 800, 'twarz': TWARZ, 'sha256': suma(pliki['portrety/' + n + '.webp'])} for n in PORTRETY},
        'lite': {'modul': 'lite/lite.mjs', 'pliki': [], 'sha256': {'lite/lite.mjs': suma(pliki['lite/lite.mjs'])}},
        'full': {'modul': 'full/full.mjs', 'sha256': {'full/full.mjs': suma(pliki['full/full.mjs'])}}}), encoding='utf-8')

def karta(b, zerwij=(), skrypt='', **opcje):
    k = b.new_context(viewport={'width': 1280, 'height': 900}, locale='pl-PL', **opcje)
    if skrypt:
        k.add_init_script(skrypt)
    p = k.new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    p.route('**/*', lambda r: r.abort() if any(z in r.request.url for z in zerwij) else r.continue_() if r.request.url.startswith(url + '/') else (bledy.append(r.request.url), r.abort()))
    p.set_default_timeout(12000)
    p.goto(url)
    p.locator('.konta button').filter(has_text='Zawodnik 02').click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
    expect(p.locator('[inert]')).to_have_count(0)

def figura(p):
    return p.locator('.cz-kto .w-postac').first

def zapis(p, co=None):
    return p.evaluate("co=>(globalThis.dziennikPostaci??[]).filter(x=>!co||x[0]===co)", co)

def obraz(f):
    """Nazwa pokazanego portretu i to, czy cała twarz jest w ramce i ją wypełnia."""
    f.locator('img').last.wait_for(state='attached')
    return f.evaluate("""(e,t)=>{const i=[...e.shadowRoot.querySelectorAll('img')].at(-1),a=e.getBoundingClientRect(),o=i.getBoundingClientRect()
      const x=o.left+t[0]*o.width,y=o.top+t[1]*o.height,w=t[2]*o.width,h=t[3]*o.height
      return {stan:i.dataset.stan,wczytany:i.complete&&i.naturalWidth===640,wymiar:i.naturalWidth+'x'+i.naturalHeight,wRamce:x>=a.left-1&&y>=a.top-1&&x+w<=a.right+1&&y+h<=a.bottom+1,czesc:w/a.width,proporcje:Math.abs(o.width/o.height-.8)<.01,ile:e.shadowRoot.querySelectorAll('img').length}}""", TWARZ)

with tempfile.TemporaryDirectory(prefix='one-wyglad-') as tmp, sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
    try:
        paczka(b, Path(tmp))
        with Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=Path(__file__).parent, env={**os.environ, 'BM_POSTAC': tmp}, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), stdin=PIPE, stdout=PIPE, text=True) as server:
            try:
                url = server.stdout.readline().strip()
                assert url.startswith('http://127.0.0.1:')
                server.stdout.readline()

                # 1. Automat bierze lekką animację. Pełna istnieje, ale ten komputer nie ma karty, na której by poszła.
                a = karta(b)
                assert a.evaluate("document.documentElement.dataset.postac") == '2026-12-26.7'
                klik(a, 'Wiesław')
                f = figura(a)
                expect(f).to_have_attribute('data-wariant', 'lite')
                z = zapis(a, 'zbuduj')
                assert z and z[-1] == ['zbuduj', 'popiersie', False, '/czeslaw/alive/lite/x.webp?v=2026-12-26.7', True, 0], z
                a.get_by_label('Pytanie do Wiesława').fill('Co mam')
                expect(f).to_have_attribute('data-stan', 'sluchanie')
                assert zapis(a, 'stan')[-1] == ['stan', 'sluchanie', 1], zapis(a, 'stan')
                assert not f.locator('#scena').count(), 'dawny rysunek stoi obok nowego'
                print('OK lekka animacja z paczki dostaje kadr, stan i nic więcej')

                # 2. Pełna animacja wybrana przez osobę nie daje się uruchomić: bez błędu na ekranie wraca lekka.
                wybor = a.get_by_label('Postać na tym urządzeniu')
                assert wybor.locator('option').all_inner_texts()[1].startswith('Pełna animacja')
                wybor.select_option('full')
                a.wait_for_timeout(500)
                expect(f).to_have_attribute('data-wariant', 'lite')
                assert len(zapis(a, 'zbuduj')) == len(zapis(a, 'zwolnij')) + a.evaluate("document.querySelectorAll('.w-postac').length&&[...document.querySelectorAll('.w-postac')].filter(e=>e.dataset.wariant==='lite').length"), zapis(a)

                # 3. Portret: właściwy stan, twarz cała w ramce i nieściśnięta, a stan bez portretu bierze najbliższy.
                wybor.select_option('static')
                expect(f).to_have_attribute('data-wariant', 'static')
                a.get_by_label('Pytanie do Wiesława').fill('')
                a.wait_for_timeout(500)
                o = obraz(f)
                assert o['stan'] == 'spoczynek' and o['wczytany'] and o['wRamce'] and o['proporcje'] and o['ile'] == 1 and o['czesc'] > .3, o
                a.get_by_label('Pytanie do Wiesława').fill('Co mam')
                a.wait_for_timeout(500)
                assert obraz(f)['stan'] == 'sluchanie', obraz(f)
                a.get_by_label('Pytanie do Wiesława').fill('Jestem smutna, nie idzie mi')
                a.keyboard.press('Enter')
                expect(f).to_have_attribute('data-stan', 'troska')
                a.wait_for_timeout(500)
                o = obraz(f)
                assert o['stan'] == 'troska' and o['ile'] == 1, o
                # Obraz starszego stanu potrafi dojść ostatni. Zdejmował wtedy nowszy, a z postaci zostawała pusta ramka.
                zwloka = []
                a.route('**/portrety/radosc.webp*', lambda r: zwloka.append(r))
                a.evaluate("""async()=>{
                  const {paczka,portret}=await import('/widok-paczki.mjs'),d=document.createElement('div');d.id='kolejnosc';d.style.cssText='width:80px;height:80px';document.body.append(d)
                  const p=portret(d,await paczka(),'portret');p.stan('radosc');p.stan('spoczynek')
                }""")
                a.wait_for_function("document.querySelector('#kolejnosc').shadowRoot.querySelector('[data-stan=spoczynek]').naturalWidth")
                assert len(zwloka) == 1, zwloka
                zwloka[0].continue_()
                a.wait_for_timeout(1000)
                zostaly = a.evaluate("[...document.querySelector('#kolejnosc').shadowRoot.querySelectorAll('img')].map(i=>i.dataset.stan)")
                assert zostaly == ['spoczynek'], zostaly
                wybor.select_option('text')
                expect(f).to_be_hidden()
                print('OK portrety: stan, kadr twarzy, zastępstwo, sam tekst')

                # 4. Dwadzieścia wejść i wyjść: każdy moduł zbudowany jest zwolniony, a poza ekranem stoi.
                wybor.select_option('lite')
                expect(f).to_be_visible()
                for _ in range(20):
                    klik(a, 'Wróć')
                    klik(a, 'Wiesław')
                    expect(figura(a)).to_have_attribute('data-wariant', 'lite')
                a.evaluate("()=>{const w=document.querySelector('.cz-kto');w.style.marginTop='3000px'}")
                a.wait_for_timeout(400)
                assert zapis(a, 'pauza')[-1] == ['pauza', True], zapis(a, 'pauza')[-3:]
                klik(a, 'Wróć')
                # Moduł ekranu, którego już nie ma, ma na to najwyżej sekundę.
                a.wait_for_timeout(1500)
                zywe = a.evaluate("[...document.querySelectorAll('.w-postac')].filter(e=>e.shadowRoot?.querySelector('[data-lite]')).length")
                assert len(zapis(a, 'zbuduj')) - len(zapis(a, 'zwolnij')) == zywe, [len(zapis(a, 'zbuduj')), len(zapis(a, 'zwolnij')), zywe]
                assert all(x[1] is True for x in zapis(a, 'zwolnij')), 'sygnał przerwania ma być przed zwolnieniem'
                # Trzy zniknięcia, o których przeglądarka nie mówi: krócej niż klatka, spoza okna i ekran, który nigdy nie stanął na stronie.
                a.evaluate("""async()=>{
                  const {postac}=await import('/widok-postaci.mjs'),czekaj=ms=>new Promise(r=>setTimeout(r,ms)),miejsce=styl=>{const d=document.createElement('div');d.style.cssText=styl;return d}
                  const mig=miejsce('width:80px;height:80px');document.body.append(mig);postac(mig);await czekaj(0);mig.remove()
                  const nisko=miejsce('position:absolute;top:9000px;width:80px;height:80px');document.body.append(nisko);postac(nisko);await czekaj(700);nisko.remove()
                  postac(miejsce('width:80px;height:80px'))
                }""")
                a.wait_for_timeout(1500)
                zywe = a.evaluate("[...document.querySelectorAll('.w-postac')].filter(e=>e.shadowRoot?.querySelector('[data-lite]')).length")
                assert len(zapis(a, 'zbuduj')) - len(zapis(a, 'zwolnij')) == zywe, [len(zapis(a, 'zbuduj')), len(zapis(a, 'zwolnij')), zywe]
                a.context.close()
                print('OK dwadzieścia wejść i wyjść bez pozostałości, ciche zniknięcia, pauza poza ekranem')

                # 5. Mniej ruchu w systemie: portret. Wolne klatki: lekka animacja schodzi do portretu i nie wraca.
                m = karta(b, reduced_motion='reduce')
                klik(m, 'Wiesław')
                expect(figura(m)).to_have_attribute('data-wariant', 'static')
                assert not zapis(m, 'zbuduj'), 'przy ograniczonym ruchu moduł animacji nie jest nawet pobierany'
                m.context.close()
                w = karta(b, skrypt="{const r=globalThis.requestAnimationFrame;globalThis.requestAnimationFrame=f=>setTimeout(()=>r(f),70)}")
                klik(w, 'Wiesław')
                expect(figura(w)).to_have_attribute('data-wariant', 'static', timeout=15000)
                klik(w, 'Wróć')
                klik(w, 'Wiesław')
                expect(figura(w)).to_have_attribute('data-wariant', 'static')
                w.context.close()
                print('OK ograniczony ruch i wolny komputer dostają portret')

                # 6. Paczka przestaje odpowiadać: zostaje stały portret, który jest tą samą twarzą, a rozmowa działa.
                c = karta(b, ['/czeslaw/alive/'])
                klik(c, 'Wiesław')
                expect(figura(c).locator('img')).to_be_visible()
                assert figura(c).locator('img').evaluate("e=>e.naturalWidth+'x'+e.naturalHeight") == '640x800'
                c.get_by_label('Pytanie do Wiesława').fill('Co mam dziś w planie?')
                c.keyboard.press('Enter')
                expect(c.locator('[data-kto=czeslaw]')).to_have_count(1)
                c.context.close()
                assert not bledy, bledy
                print('OK bez paczki zostaje ten sam portret i pełna rozmowa')
            finally:
                server.stdin.close()
                server.wait(15)
    finally:
        b.close()
