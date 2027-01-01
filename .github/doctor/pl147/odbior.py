"""Porównanie jednego wejścia w dwóch kopiach serwera, Chromium en-US."""
from pathlib import Path
import os,subprocess as sp,sys
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
def check(root,after):
    rev=sp.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    if not after:assert rev=='4a26efa24c374c6832dfd71c248f0777e93240ae'
    server=sp.Popen(['node','--no-warnings','proba-serwer.mjs','--beta'],cwd=root/'one/convergence',stdin=sp.PIPE,stdout=sp.PIPE,text=True)
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        for width in [390,1040]:
            p=b.new_page(viewport={'width':width,'height':910},locale='en-US',service_workers='block')
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url.rstrip('/')+'/') else r.abort())
            p.set_default_timeout(10000)
            p.goto(url)
            assert p.evaluate('navigator.language')=='en-US'
            p.locator('.konta button').filter(has_text='Zawodnik 02').click()
            expect(p.locator('[inert]')).to_have_count(0)
            for name in ['Wróć do tygodnia','Całe menu','Dziennik treningów']:
                cmd=p.get_by_role('button',name=name,exact=True)
                if cmd.count() or name=='Dziennik treningów':
                    cmd.first.click()
                    expect(p.locator('[inert]')).to_have_count(0)
            print(p.locator('summary').all_inner_texts()[:8])
            for typ,title,label in [('jeden','Dodaj bieg z pliku','Plik do zapisania w dzienniku'),('wiele','Analiza treningu z pliku','Plik z treningiem')]:
                d=p.locator('details').filter(has=p.locator('> summary',has_text=title)).first
                if d.get_attribute('open') is None:d.locator('> summary').click()
                f=p.get_by_label(label,exact=True)
                expect(f).to_be_visible()
                p.evaluate('document.fonts.ready')
                if after:
                    box=d.locator('.pl-plik-opis').first
                    expect(box).to_have_attribute('data-wybor','Wybierz plik' if typ=='jeden' else 'Wybierz pliki')
                    expect(box).to_have_attribute('data-stan','Nie wybrano pliku')
                    expect(f).to_have_accessible_name(label)
                    f.focus()
                    f.scroll_into_view_if_needed()
                    expect(f).to_be_focused()
                    print('fokus',typ,f.evaluate('e=>[e.multiple,e.disabled,e.matches(":focus")]'))
                    with p.expect_file_chooser() as picker:f.press('Space' if typ=='wiele' else 'Enter')
                    assert picker.value.is_multiple()==(typ=='wiele')
                    picker.value.set_files([])
                    f.focus()
                    assert f.evaluate('e=>e===document.activeElement&&getComputedStyle(e.parentElement).outlineStyle!="none"')
                    print(typ,width,f.aria_snapshot(),flush=True)
                d.scroll_into_view_if_needed()
                d.screenshot(path=str(here/'galeria'/f'{typ}-{width}-{"po" if after else "przed"}.png'))
                if after:
                    f.set_input_files(dict(name='błędny.'+'fit',mimeType='application/octet-stream',buffer=b'bad'))
                    if typ=='jeden':
                        expect(box).to_have_attribute('data-stan','błędny.fit')
                        expect(d.get_by_text('Plik FIT musi mieć',exact=False).first).to_be_visible()
                    else:
                        expect(d.get_by_text('błędny.fit',exact=False).first).to_be_visible()
                        expect(box).to_have_attribute('data-stan','Nie wybrano pliku')
                    d.screenshot(path=str(here/'galeria'/f'{typ}-{width}-blad.png'))
                d.locator('> summary').click()
            assert not errors,errors
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            print('PO' if after else 'PRZED',width,rev,flush=True)
            p.close()
    finally:
        server.terminate()
        server.wait()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'),args=['--lang=en-US'])
 check(Path(sys.argv[1]),False)
 check(here.parents[2],True)
 print('OK',b.version)
