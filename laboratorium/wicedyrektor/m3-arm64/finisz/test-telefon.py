"""Run from one/ with three generated samples as arguments."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
files=[Path(n).resolve() for n in sys.argv[1:]]
assert len(files)==3
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in (360,1280):
        page=browser.new_page(viewport=dict(width=width,height=820))
        page.set_default_timeout(4000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def route(r):
            path=Path(r.request.url.split('one.test/')[-1])
            if str(path)=='.':
                r.fulfill(body='<main></main>',content_type='text/html')
            elif path.suffix in ('.mjs','.css','.js') and Path.cwd() in path.resolve().parents and path.exists():
                r.fulfill(path=path,content_type='text/css' if path.suffix=='.css' else 'text/javascript')
            else:
                errors.append(str(path))
                r.abort()
        page.route('**/*',route)
        page.goto('https://one.test/')
        body=Path('panel.mjs').read_text()
        helpers=body[body.index('function el(p,t,v='):body.index('// Odczyty całego zespołu')]
        page.evaluate("""async()=>{const {samodzielnyGpx}=await import('/widok-fit.mjs')
          window.calls=[]
          const api=async(t)=>{calls.push(t);if(window.brak)throw Error('offline');return {wersja:1,wpisy:[]}}
          const wykonaj=f=>f()
        """+helpers+"""
          samodzielnyGpx(document.querySelector('main'),{api,el,przycisk,lista}).open=true
        }""")
        page.locator('input[type=file]').wait_for()
        page.get_by_text('Analizuj na urządzeniu',exact=True).click()
        page.locator('[data-lokalnie=gotowe]').wait_for()
        page.wait_for_load_state('networkidle')
        page.on('request',lambda r:errors.append(r.url))
        page.context.set_offline(True)
        for f in files:
            page.locator('input[type=file]').set_input_files(f)
            page.wait_for_function('n=>document.querySelector("input[type=file]").dataset.wczytany===n',arg=f.name)
            page.get_by_text('Co sądzisz o tym biegu?',exact=True).click()
            page.get_by_label('Zapytaj o ten bieg').fill('Który kilometr był najszybszy?')
            page.get_by_text('Zapytaj',exact=True).click()
            page.locator('[data-czesc]').first.wait_for()
            answer=page.locator('[data-blok=co-sadzisz]').inner_text()
            assert '4:54' in answer,answer[:220]
            assert page.locator('.sig-wykres').count()
            assert not page.locator('[data-blok=zapis-treningu]').count()
            assert not page.evaluate('calls') and not errors,errors
            print(width,f.suffix,'odpowiedź 4:54, API 0, sieć 0')
        page.evaluate('window.brak=true')
        page.get_by_text('Połącz z dziennikiem',exact=True).click()
        page.get_by_text('Brak połączenia z dziennikiem.',exact=False).wait_for()
        assert page.evaluate('calls')==['kontekst']
        page.evaluate('window.brak=false;calls.length=0')
        page.context.set_offline(False)
        page.get_by_text('Połącz z dziennikiem',exact=True).click()
        page.wait_for_function('calls.includes("porownaj")')
        assert page.evaluate('calls')[:2]==['kontekst','porownaj']
        assert not errors,errors
        print(width,'po decyzji odczyt wersji, bez ponownego wyboru pliku')
        page.close()
    browser.close()
