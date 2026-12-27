"""Normalny profil Chromium, dwie karty tego samego origin i rzeczywisty restart serwera."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

here = Path(__file__).resolve().parent
url = 'http://127.0.0.1:8191'
proc = None

def uruchom(n):
    global proc
    m = json.loads((here / 'przyklad.json').read_text())
    m.update(version='1.0.' + str(n-1), sequence=n, api=n, minClient=n, maxClient=n)
    config.write_text(json.dumps(m))
    proc = subprocess.Popen(['node', '--no-warnings', '--import=./one/product-first/para.mjs',
        '--import=./one/product-first/obsada.mjs', 'one/zywe/start.mjs', '--director', '--port-8191'],
        cwd=here.parents[2], env=dict(os.environ, BM_ONE_ALPHA=str(config), BM_ZYWE=str(work/'studio')),
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    for line in proc.stdout:
        if line.startswith(url):
            return
    raise RuntimeError('Brak startu Director')

def stop():
    global proc
    if proc:
        proc.stdin.close()
        proc.wait(30)
        proc = None

def sprawdz(p):
    p.locator('#one-mobile').evaluate('e=>e.open=true')
    p.locator('#one-mobile .a-actions button').nth(1).click()

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    work = Path(d)
    config = work / 'opis.json'
    try:
        uruchom(1)
        b = pw.chromium.launch_persistent_context(work/'profil', executable_path=os.environ.get('BM_CHROMIUM'),
            viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
        a = b.pages[0]
        a.goto(url)
        a.wait_for_selector('.osoby article')
        a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        a.wait_for_timeout(1200)
        c = b.new_cdp_session(a)
        assert not c.send('Page.getInstallabilityErrors')['installabilityErrors']
        print('OK warunki instalacji Chromium')
        a.evaluate("""async()=>{const cache=await caches.open('test-stare')
            await cache.put('/',new Response('stara strona'))}""")
        a.reload()
        a.wait_for_selector('.osoby article')
        assert a.evaluate("navigator.serviceWorker.controller!==null")
        print('OK stara strona w Cache Storage pominięta')
        t = b.new_page()
        t.goto(url+'/genesis#konto')
        expect(t.locator('#one-mobile strong')).to_contain_text('Uruchomiono')
        expect(t).to_have_url(url+'/genesis')
        t.wait_for_selector('.osoby article')
        # Syntetyczne pole i mniejszy widoczny obszar zamiast systemowej klawiatury.
        t.evaluate("""()=>{const f=document.createElement('textarea')
            f.id='szkic-testowy'; f.style.marginTop='800px'
            document.querySelector('main').append(f)}""")
        f = t.locator('#szkic-testowy')
        f.fill('Szkic w drugiej karcie')
        f.evaluate("e=>e.scrollIntoView({block:'end'})")
        t.set_viewport_size({'width':390,'height':388})
        t.wait_for_timeout(800)
        assert f.evaluate('e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<=visualViewport.height+1')
        print('OK pole po zmniejszeniu widoku')
        old = a.locator('meta[name=one-alpha]').get_attribute('data-build')
        stop()
        sprawdz(a)
        expect(a.locator('#one-mobile strong')).to_contain_text('połączyć')
        uruchom(2)
        assert a.request.get(url+'/alpha/v/'+old+'/panel.mjs').status == 410
        assert a.evaluate("""async()=> (await fetch('/v1',{method:'POST',
            headers:{'X-One-API':'1','Content-Type':'application/json'},body:'{}'})).status""")==426
        sprawdz(a)
        expect(a.locator('#one-mobile strong')).to_contain_text('Wstrzymaj zapisy')
        with a.expect_navigation(timeout=25000):
            a.locator('#one-mobile .glowny').click()
        expect(a.locator('#one-mobile strong')).to_contain_text('Uruchomiono BiegaMy 1.0.1')
        expect(t.locator('meta[name=one-alpha]')).to_have_attribute('data-api','1')
        expect(f).to_have_value('Szkic w drugiej karcie')
        sprawdz(t)
        t.locator('#one-mobile .glowny').click()
        expect(t.locator('#one-mobile strong')).to_contain_text('Dokończ')
        print('OK restart, 410, 426, nowa generacja API, druga karta zachowała szkic')
        b.close()
    finally:
        stop()
