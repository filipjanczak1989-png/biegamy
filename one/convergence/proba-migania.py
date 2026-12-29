"""RC2-12: ekran nie może sam z siebie gasnąć ani się przerysowywać. Dane zmyślone, tylko 127.0.0.1.
1. Nieruchomy ekran przez 25 s: żadnej ciemnej klatki i żadnej podmiany treści, choć aplikacja co 2 s pyta serwer.
2. Komputer: system zgłasza „okno zasłonięte” na chwilę, a człowiek na nie patrzy. Treść zostaje.
3. Komputer po dłuższej nieobecności i telefon od razu: zasłona działa, a treść wraca dopiero z potwierdzeniem serwera."""
from pathlib import Path
import json, os, re, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ZASLON = """v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}"""
SONDA = """()=>{const s=window.__m={czarne:0,podmiany:[]},m=document.querySelector('main');let o=performance.now()
  new MutationObserver(l=>{for(const x of l)if([...x.removedNodes].some(n=>n.nodeType===1&&n.children.length>2))s.podmiany.push(x.target.className||x.target.tagName)}).observe(m,{subtree:true,childList:true})
  const f=()=>{const n=performance.now(),w=getComputedStyle(m);if(w.visibility==='hidden'||+w.opacity<1||!m.innerText.trim())s.czarne+=n-o;o=n;requestAnimationFrame(f)};requestAnimationFrame(f)}"""
SPIS = """()=>getComputedStyle(document.querySelector('main')).visibility"""

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        bledy = []
        def wejdz(telefon):
            c = b.new_context(viewport={'width': 390 if telefon else 1366, 'height': 800}, is_mobile=telefon, has_touch=telefon, locale='pl-PL', timezone_id='Europe/Warsaw')
            p = c.new_page()
            p.set_default_timeout(30000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.goto(url + '/genesis')
            p.locator('.osoby article', has=p.get_by_role('heading', name='Filip', exact=True)).get_by_role('button', name='Zawodnik', exact=True).click()
            p.wait_for_selector('.pf-view')
            p.wait_for_function("()=>document.querySelector('main').getAttribute('aria-busy')!=='true'")
            p.wait_for_timeout(2500)
            return p
        for telefon in (False, True):
            p = wejdz(telefon)
            p.evaluate(SONDA)
            p.wait_for_timeout(25000)
            m = p.evaluate('window.__m')
            assert m['czarne'] == 0 and not m['podmiany'], ('nieruchomy ekran', telefon, m)
            print('OK ', 'telefon' if telefon else 'komputer', '· 25 s bez dotykania: żadnej ciemnej klatki, żadnej podmiany treści')
            p.evaluate(ZASLON, True)
            p.wait_for_timeout(600)
            assert p.evaluate(SPIS) == ('hidden' if telefon else 'visible'), telefon
            p.evaluate(ZASLON, False)
            p.wait_for_function("()=>getComputedStyle(document.querySelector('main')).visibility==='visible'")
            if telefon:
                print('OK  telefon · zasłona od razu, treść wraca po potwierdzeniu')
                p.context.close()
                continue
            assert p.evaluate('window.__m.czarne') == 0, 'komputer zgasł przy chwilowym zasłonięciu'
            print('OK  komputer · chwilowe „okno zasłonięte” niczego nie gasi')
            # Dłuższa nieobecność i serwer, który nie odpowiada od razu: treści nie widać, dopóki nie potwierdzi dostępu.
            p.evaluate(ZASLON, True)
            p.wait_for_function("()=>getComputedStyle(document.querySelector('main')).visibility==='hidden'", timeout=20000)
            czeka = []
            p.route('**/v1', lambda r: czeka.append(r) if '"kontekst"' in (r.request.post_data or '') else r.continue_())
            p.evaluate(ZASLON, False)
            p.wait_for_timeout(800)
            assert czeka and p.evaluate(SPIS) == 'hidden', 'treść wróciła bez potwierdzenia serwera'
            p.unroute('**/v1')
            p.wait_for_function("()=>getComputedStyle(document.querySelector('main')).visibility==='visible'")
            print('OK  komputer · po dłuższej nieobecności treść wraca dopiero z potwierdzeniem serwera')
            p.context.close()
        assert not bledy, bledy
        print('MIGANIE OK')
    finally:
        serwer.stdin.close()
        serwer.wait(20)
