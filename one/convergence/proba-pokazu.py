"""Pokaz w studiu na cały ekran, w prawdziwym Chromium. Przeglądarka może dać pełny ekran, odmówić, nie znać tej funkcji albo w ogóle nie
odpowiedzieć. W każdym przypadku gość ma zobaczyć pokaz na całym oknie i dać się z niego wyprowadzić. Spóźniona zgoda nie może
zaskoczyć kogoś, kto pokaz już zamknął."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright
import os, re, sys

ONE = Path(__file__).parent.parent
SERWER = "import {serwer} from './serwer.mjs';const s=serwer(...Array(9).fill(undefined),{wieslaw:true}).listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))"
GLUCHA = "Element.prototype.requestFullscreen=function(){window.prosby=(window.prosby??0)+1;return new Promise(()=>{})}"
ODMOWA = "Element.prototype.requestFullscreen=()=>Promise.reject(new TypeError('odmowa'))"
BEZ_FUNKCJI = "delete Element.prototype.requestFullscreen;Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false})"
# Zgoda przychodzi dopiero na polecenie próby.
SPOZNIONA = """let element=null
Element.prototype.requestFullscreen=function(){return new Promise(ok=>{window.zgoda=()=>{element=this;document.dispatchEvent(new Event('fullscreenchange'));ok()}})}
Object.defineProperty(Document.prototype,'fullscreenElement',{get:()=>element})
Document.prototype.exitFullscreen=()=>{window.wyjscia=(window.wyjscia??0)+1;element=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()}"""
wyniki = []

def krok(nazwa, ok, szczegol=''):
    wyniki.append(ok)
    print('OK ' if ok else 'BŁĄD ', nazwa, szczegol, flush=True)

with Popen(['node', '--no-warnings', '--input-type=module', '-e', SERWER], cwd=ONE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=os.environ.get('BM_OKNO') != '1', executable_path=os.environ.get('BM_CHROMIUM') or None)

            def strona(skrypt=None, telefon=False):
                k = b.new_context(viewport={'width': 390, 'height': 844} if telefon else {'width': 1366, 'height': 900})
                k.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
                if skrypt:
                    k.add_init_script(skrypt)
                p = k.new_page()
                p.goto(url)
                p.locator('main button', has_text='Studio • trzy role').click()
                p.get_by_text('Plan tygodnia').first.wait_for(timeout=15000)
                p.locator('nav select').select_option(index=2)
                p.locator('main button', has_text='Oprowadź gościa').click()
                p.locator('.pokazStudia').wait_for()
                return p

            def zakrywa(p):
                return p.evaluate("""() => {
                    const r = document.querySelector('.pokazStudia').getBoundingClientRect()
                    return Math.abs(r.top) < 2 && Math.abs(r.left) < 2 && r.width >= innerWidth - 2 && r.height >= innerHeight - 2
                }""")

            def czekaj(p, warunek, ms=4000):
                for _ in range(ms // 100):
                    if warunek():
                        return True
                    p.wait_for_timeout(100)
                return False

            przycisk = lambda p, t: p.locator('main button', has_text=re.compile('^' + t + '$'))
            klik = lambda p, t: przycisk(p, t).click()

            for nazwa, skrypt in [('przeglądarka milczy', GLUCHA), ('przeglądarka odmawia', ODMOWA), ('przeglądarka nie zna pełnego ekranu', BEZ_FUNKCJI)]:
                p = strona(skrypt)
                if not przycisk(p, 'Pełny ekran').count():
                    krok(nazwa, False, 'nie ma przycisku')
                    continue
                klik(p, 'Pełny ekran')
                krok(nazwa + ' · pokaz wypełnia okno', czekaj(p, lambda: zakrywa(p)))
                krok(nazwa + ' · osoba wie dlaczego', czekaj(p, lambda: p.get_by_text('Pokaz wypełnia okno').is_visible()))
                if not zakrywa(p):
                    continue
                klik(p, 'Rozpocznij pokaz')
                p.get_by_text('1 / 10 · Poznajmy się').wait_for()
                klik(p, 'Stop')
                krok(nazwa + ' · Stop wraca na stronę', czekaj(p, lambda: not zakrywa(p)))
                klik(p, 'Rozpocznij pokaz')
                klik(p, 'Pełny ekran')
                krok(nazwa + ' · pokaz trwa dalej', czekaj(p, lambda: zakrywa(p)) and p.get_by_text('1 / 10 · Poznajmy się').is_visible()
                    and not p.get_by_text('Pokaz wypełnia okno').is_visible())
                p.keyboard.press('Escape')
                krok(nazwa + ' · Escape wraca na stronę', czekaj(p, lambda: not zakrywa(p)))
                klik(p, 'Pełny ekran')
                czekaj(p, lambda: zakrywa(p))
                klik(p, 'Zamknij pełny ekran')
                krok(nazwa + ' · zamyka też przycisk na ekranie', czekaj(p, lambda: not zakrywa(p)))
                p.close()

            p = strona(SPOZNIONA)
            klik(p, 'Pełny ekran')
            krok('zgoda się spóźnia · pokaz wypełnia okno', czekaj(p, lambda: zakrywa(p)))
            if zakrywa(p):
                p.evaluate('zgoda()')
                krok('spóźniona zgoda przejmuje obraz', czekaj(p, lambda: p.evaluate("document.fullscreenElement?.className") == 'pokazStudia'))
                klik(p, 'Zamknij pełny ekran')
                krok('zamknięcie kończy pełny ekran', p.evaluate('wyjscia') == 1)
                klik(p, 'Pełny ekran')
                czekaj(p, lambda: zakrywa(p))
                klik(p, 'Zamknij pełny ekran')
                p.evaluate('zgoda()')
                krok('zgoda po zamknięciu jest odsyłana', czekaj(p, lambda: p.evaluate('wyjscia') == 2 and p.evaluate('document.fullscreenElement') is None))
            p.close()

            p = strona(GLUCHA, telefon=True)
            klik(p, 'Pełny ekran')
            krok('telefon · pokaz wypełnia okno', czekaj(p, lambda: zakrywa(p)))
            krok('telefon · nic nie wystaje poza ekran', p.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            p.close()

            p = strona()
            klik(p, 'Pełny ekran')
            czekaj(p, lambda: p.evaluate('!!document.fullscreenElement') or zakrywa(p))
            prawdziwy = p.evaluate("document.fullscreenElement?.className")
            krok('ta przeglądarka · ' + ('prawdziwy pełny ekran' if prawdziwy else 'bez odpowiedzi, pokaz na całe okno'), prawdziwy == 'pokazStudia' or zakrywa(p), b.version)
            klik(p, 'Rozpocznij pokaz')
            p.get_by_text('1 / 10 · Poznajmy się').wait_for()
            klik(p, 'Stop')
            krok('ta przeglądarka · Stop wraca na stronę', czekaj(p, lambda: p.evaluate('!document.fullscreenElement') and not zakrywa(p)))
            b.close()
    finally:
        serwer.terminate()
print('POKAZ', sum(wyniki), 'z', len(wyniki))
sys.exit(0 if wyniki and all(wyniki) else 1)
