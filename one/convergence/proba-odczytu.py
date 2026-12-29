"""Reality Check V: przejściowy błąd odczytu nie zabiera ekranu. Dane zmyślone, tylko 127.0.0.1.
Na każdym przejściu między zakładkami każde polecenie po kolei odpowiada raz błędem: przekroczony czas, 503 i 500. Między klatkami strony sprawdzamy, czy
nawigacja i treść cały czas są na ekranie. Osobno: pola formularza, zmiana tygodnia, odebrany dostęp, wygasła sesja i trener, któremu serwer zamilkł."""
from pathlib import Path
import os, subprocess as sp, sys, tempfile
from playwright.sync_api import sync_playwright

KTO = next((k for k in ('trener', 'telefon') if k in sys.argv[1:]), 'zawodnik')
ROOT = Path(__file__).resolve().parents[2]
PODGLAD = """()=>{
  const f=window.fetch.bind(window),psuj=window.PSUJ={typ:null,jak:null,razy:0},typy=window.TYPY=[]
  window.fetch=async(a,o)=>{
    let t=null;try{t=JSON.parse(o?.body??'null')?.typ}catch{}
    if(t)typy.push(t)
    if(t&&psuj.razy>0&&(psuj.typ===t||psuj.typ==='*')){
      psuj.razy--;psuj.trafione=(psuj.trafione??0)+1
      await new Promise(ok=>setTimeout(ok,60))
      if(psuj.jak==='czas')throw new DOMException('Przekroczony czas','TimeoutError')
      return new Response('{}',{status:Number(psuj.jak),headers:{'Content-Type':'application/json'}})
    }
    return f(a,o)
  }
  // Najgorsza klatka od ostatniego zerowania: ile przycisków nawigacji i ile znaków treści było widać.
  // Po wygaśnięciu sesji strona loguje się ponownie sama, więc stan z chwili zamknięcia zapisujemy obok.
  addEventListener('one-wygasla',()=>{if(psuj.jak==='401')sessionStorage.setItem('proba-401',String(document.querySelector('main').innerText.trim().length))})
  const mierz=()=>{
    if(window.MIARA){
      const widac=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible'
      const nav=[...document.querySelectorAll('nav button')].filter(widac).length,main=document.querySelector('main').innerText.trim().length
      MIARA.nav=Math.min(MIARA.nav,nav);MIARA.main=Math.min(MIARA.main,main);MIARA.klatek++
      const teraz=performance.now()
      if(main>=40)MIARA.od=teraz
      else MIARA.pusto=Math.max(MIARA.pusto,Math.round(teraz-(MIARA.od??=teraz)))
    }
    requestAnimationFrame(mierz)
  }
  mierz()
}"""
with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        bledy, zle = [], []
        def spokoj(p):
            p.wait_for_function("()=>document.querySelector('main').getAttribute('aria-busy')!=='true'")
        def wejdz(osoba, rola, telefon=False):
            c = b.new_context(viewport={'width': 390 if telefon else 1366, 'height': 800}, is_mobile=telefon, has_touch=telefon, locale='pl-PL', timezone_id='Europe/Warsaw')
            p = c.new_page()
            p.set_default_timeout(30000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.goto(url + '/genesis')
            p.locator('.osoby article', has=p.get_by_role('heading', name=osoba, exact=True)).get_by_role('button', name=rola, exact=True).click()
            p.wait_for_selector('main h1')
            spokoj(p)
            p.evaluate(PODGLAD)
            p.wait_for_timeout(1500)
            return p
        def zakladka(p, nazwa):
            p.evaluate("n=>{const e=[...document.querySelectorAll('nav button')].find(e=>e.textContent.trim()===n);e.focus();e.click()}", nazwa)
        def miara(p):
            return p.evaluate("()=>{const m=window.MIARA;window.MIARA=null;return m}")
        def start_miary(p):
            p.evaluate("()=>{window.MIARA={nav:99,main:99999,klatek:0,pusto:0}}")
        def ekran(p):
            return p.evaluate("()=>document.querySelector('main').innerText.trim().slice(0,160)")

        def przejscia(p, kto, zakladki, progi):
            ile = 0
            for skad, dokad in zip(zakladki, zakladki[1:] + zakladki[:1]):
                zakladka(p, skad); p.wait_for_timeout(300); spokoj(p); p.wait_for_timeout(500)
                p.evaluate('()=>{TYPY.length=0}')
                zakladka(p, dokad); p.wait_for_timeout(300); spokoj(p); p.wait_for_timeout(300)
                typy = [t for t in dict.fromkeys(p.evaluate('()=>[...TYPY]')) if t not in ('obserwuj',)]
                for typ in typy:
                    for jak in ('czas', '503', '500'):
                        zakladka(p, skad); p.wait_for_timeout(200); spokoj(p)
                        p.evaluate("([typ,jak])=>Object.assign(PSUJ,{typ,jak,razy:1,trafione:0})", [typ, jak])
                        start_miary(p)
                        zakladka(p, dokad); p.wait_for_timeout(300); spokoj(p); p.wait_for_timeout(150)
                        m = miara(p)
                        p.evaluate('()=>{PSUJ.razy=0}')
                        ile += 1
                        # Zawodnik nie widzi pustej treści ani przez klatkę. Trener rysuje swój ekran w miejscu, więc liczy się czas i wynik na końcu.
                        if m['nav'] < progi[0] or (m['main'] < 40 if not progi[1] else m['pusto'] > progi[1]) or len(ekran(p)) < 40:
                            zle.append((kto, skad + ' → ' + dokad, typ, jak, m['nav'], m['main'], m['pusto'], p.locator('aside').inner_text()[:60], ekran(p)[:90]))
                            print('ŹLE', *zle[-1], flush=True)
                            p.reload(); p.wait_for_selector('main h1'); spokoj(p); p.evaluate(PODGLAD); p.wait_for_timeout(800)
            print('OK ' if not [z for z in zle if z[0] == kto] else 'ŹLE', kto, '·', ile, 'pojedynczych błędów odczytu na przejściach', ' '.join(zakladki))

        # Trzy części, każda we własnym limicie czasu: odczyt (zawodnik na komputerze), odczyt-telefon i odczyt-trener.
        if KTO == 'zawodnik':
            p = wejdz('Kasia', 'Wejdź')
            karty = [t for t in p.evaluate("()=>[...document.querySelectorAll('nav button')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())") if t in ('Dzisiaj', 'Trening', 'Społeczność', 'Ja')]
            assert len(karty) >= 3, karty
            przejscia(p, 'zawodnik, komputer', karty, (3, 0))

            # Zmiana tygodnia w obrębie jednego ekranu: treść jest częściowo wymieniona, zanim odczyt się nie uda.
            zakladka(p, 'Trening'); p.wait_for_timeout(300); spokoj(p)
            przed = p.locator('main').inner_text()
            for jak in ('czas', '503'):
                nast = p.locator('main button', has_text='Następny').first
                if not nast.count():
                    nast = p.get_by_role('button', name='Następny tydzień').first
                if nast.count():
                    p.evaluate("jak=>Object.assign(PSUJ,{typ:'tydzienPlanu',jak,razy:1})", jak)
                    start_miary(p); nast.click(); p.wait_for_timeout(500); spokoj(p); m = miara(p)
                    assert m['nav'] >= 3 and m['main'] >= 40, ('zmiana tygodnia', jak, m)
                    assert p.locator('main').inner_text() == przed, 'po nieudanej zmianie tygodnia ekran powinien wrócić do poprzedniego'
                    print('OK  zmiana tygodnia ·', jak, '· poprzedni tydzień zostaje w całości')
            # Pola formularza podczas błędu odczytu.
            zakladka(p, 'Dzisiaj'); p.wait_for_timeout(300); spokoj(p)
            p.evaluate("()=>[...document.querySelectorAll('button')].find(e=>/^(\\+ ?)?Dodaj( aktywność| bieg)?$/.test(e.textContent.trim())&&e.getClientRects().length)?.click()")
            p.wait_for_timeout(700); spokoj(p)
            r = p.get_by_role('button', name='Wpisz bieg').first
            if r.count() and r.is_visible(): r.click(); p.wait_for_timeout(500); spokoj(p)
            pole = p.locator('dialog[open] input:visible, main .reczny input:visible').first
            assert pole.count(), 'brak formularza biegu'
            pole = p.locator('dialog[open] input[inputmode]:visible, main .reczny input[inputmode]:visible').first
            pole.fill('7,31')
            for jak in ('czas', '503', '500'):
                p.evaluate("jak=>Object.assign(PSUJ,{typ:'*',jak,razy:2})", jak)
                # Błąd musi naprawdę paść. Do 29.12.2026 próba czekała pięć sekund i bywała zielona bez ani jednego błędu.
                p.wait_for_function('()=>PSUJ.razy===0', timeout=60000)
                p.wait_for_timeout(6000 if jak == 'czas' else 3500)
                assert pole.is_visible() and pole.input_value() == '7,31', ('formularz', jak, ekran(p))
            # Nasłuch dostępu zgłasza zmianę odpowiedzią. Błąd serwera w nasłuchu nie jest zmianą dostępu.
            for jak in ('500', '503'):
                p.evaluate("jak=>Object.assign(PSUJ,{typ:'obserwuj',jak,razy:2})", jak)
                p.wait_for_function('()=>PSUJ.razy===0', timeout=90000)
                p.wait_for_timeout(2500)
                assert pole.is_visible() and pole.input_value() == '7,31', ('formularz i nasłuch', jak, ekran(p))
            print('OK  formularz · pola zostają na ekranie przy pojedynczych błędach')
            p.context.close()

        elif KTO == 'telefon':
            p = wejdz('Kasia', 'Wejdź', True)
            przejscia(p, 'zawodnik, telefon', ['Dzisiaj', 'Trening', 'Społeczność', 'Ja'], (3, 0))
            # Wygasła sesja nie jest błędem przejściowym: ekran musi zniknąć.
            zakladka(p, 'Dzisiaj'); p.wait_for_timeout(300); spokoj(p)
            p.evaluate("()=>Object.assign(PSUJ,{typ:'*',jak:'401',razy:50})")
            zakladka(p, 'Trening'); p.wait_for_timeout(2500)
            assert p.evaluate("()=>sessionStorage.getItem('proba-401')") == '0', ('po 401', ekran(p))
            print('OK  wygasła sesja zamyka ekran od razu')
            p.context.close()

        else:
            p = wejdz('Filip', 'Trener')
            menu = p.evaluate("()=>[...document.querySelectorAll('nav button')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())")
            przejscia(p, 'trener', [m for m in menu if m not in ('Zmień konto', 'Więcej', 'Szukaj')][:4], (3, 300))
            # Serwer milczy przez trzy pytania: cudze dane znikają, nawigacja zostaje, a po odpowiedzi wraca ten sam ekran w tym samym miejscu.
            p.evaluate("()=>{const e=document.querySelector('main h1,main h2');e.dataset.ten='tak';scrollTo(0,240)}")
            y = p.evaluate('()=>scrollY')
            p.evaluate("()=>Object.assign(PSUJ,{typ:'*',jak:'czas',razy:9999})")
            p.wait_for_function("()=>document.querySelector('aside').textContent.startsWith('Nie można potwierdzić dostępu.')")
            assert not p.locator('[data-ten]').count(), 'cudze dane zostały na ekranie bez potwierdzonego dostępu'
            assert p.locator('nav button:visible').count() >= 3, 'nawigacja znikła'
            p.evaluate('()=>{PSUJ.razy=0}')
            p.wait_for_selector('[data-ten]', timeout=15000)
            assert abs(p.evaluate('()=>scrollY') - y) < 5, 'ekran wrócił w innym miejscu'
            print('OK  trener · bez odpowiedzi serwera treść jest schowana, nawigacja stoi, a potem wraca ten sam ekran w tym samym miejscu')
            # W czasie ciszy odebrano dostęp: schowany ekran nie ma prawa wrócić.
            p.evaluate("()=>Object.assign(PSUJ,{typ:'*',jak:'czas',razy:9999})")
            p.wait_for_function("()=>document.querySelector('aside').textContent.startsWith('Nie można potwierdzić dostępu.')")
            p.evaluate("()=>Object.assign(PSUJ,{typ:'*',jak:'401',razy:9999})")
            p.wait_for_timeout(5000)
            assert not p.locator('[data-ten]').count() and int(p.evaluate("()=>sessionStorage.getItem('proba-401')") or 999) < 120, ('po odebraniu dostępu', ekran(p))
            print('OK  trener · odebrany dostęp podczas ciszy: schowana treść nie wraca')
            p.context.close()
        assert not zle, len(zle)
        assert not bledy, bledy
        print('ODCZYT OK')
    finally:
        serwer.stdin.close()
        serwer.wait(20)
