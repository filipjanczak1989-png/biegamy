"""Izolowany Director. Uruchom z katalogu repozytorium, z opcją scan, day lub focus."""
import sys
from pathlib import Path
import json, os, re, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[3])
zrzuty = os.environ.get('BM_ZRZUTY')
Path(zrzuty).mkdir(parents=True,exist_ok=True)
wariant=sys.argv[1]
assert wariant in ('scan','day','focus')

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT/'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        def gotowe(p, ms=600):
            p.wait_for_timeout(150)
            p.wait_for_selector('main[aria-busy=false] h1, main[aria-busy=false] .pf-screen')
            p.wait_for_timeout(ms)
        def wejdz(kto, przycisk, szer, wys):
            p = b.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            p.set_default_timeout(20000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.on('dialog', lambda x: x.accept())
            p.goto(url)
            p.wait_for_selector('.osoby article')
            p.locator('.osoby article', has=p.get_by_role('heading', name=kto, exact=True)).get_by_role('button', name=przycisk).first.click()
            gotowe(p, 2500)
            return p
        tekst = lambda p: p.locator('main').inner_text().lower()
        miesci = lambda p: p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if wariant=='scan':
            import time
            out=Path(zrzuty)
            for who in ['Filip','Kasia','Trener','Igor Modrzew']:
                p=wejdz('Filip' if who=='Trener' else who,re.compile('^Trener$') if who=='Trener' else ('Zawodnik' if who=='Filip' else 'Wejdź'),1366,584)
                routes=p.evaluate('document.querySelector("main").pf?.trasy||[]')
                print(who,routes)
                for i,t in enumerate(['Start']+(routes if who in ['Filip','Kasia','Igor Modrzew'] else [])):
                    start=time.monotonic()
                    if i:
                        p.evaluate("n=>document.querySelector('main').pf.idz(n)",t)
                        gotowe(p,155)
                    name=who.split()[0]+str(i)
                    (out/(name+'.txt')).write_text(p.locator('body').inner_text()[:3500])
                    for w,h in [(1366,584),(360,800),(320,568),(375,812),(390,844),(412,915),(430,932),(800,360)]:
                        p.set_viewport_size(dict(width=w,height=h))
                        p.wait_for_timeout(55)
                        if w in [1366,360]:p.screenshot(path=str(out/f'{name}-{w}.png'))
                        if not miesci(p):print('overflow',name,w)
                    print(name,t,round(time.monotonic()-start,2))
                    p.set_viewport_size(dict(width=1366,height=584))
                p.context.close()
            print(bledy)
        if wariant=='day':
            p=wejdz('Filip','Zawodnik',360,800)
            def save(n):
                gotowe(p,400)
                Path(zrzuty,n+'.txt').write_text(p.locator('body').inner_text()[:2500])
                p.screenshot(path=str(Path(zrzuty,n+'.png')))
            def click(t):
                p.get_by_role('button',name=t,exact=True).first.click(timeout=4000)
            save('home')
            click('Otwórz trening')
            save('today')
            click('Dodaj aktywność')
            save('form')
            d=p.locator('dialog.pf-add')
            p.emulate_media(reduced_motion='reduce',contrast='more')
            c=p.context.new_cdp_session(p)
            c.send('Emulation.setCPUThrottlingRate',{'rate':4})
            c.send('Performance.enable')
            p.evaluate("document.documentElement.style.fontSize='200%'")
            p.set_viewport_size(dict(width=360,height=420))
            d.locator('[data-pole=dystans]').first.fill('10')
            p.keyboard.press('Tab')
            p.wait_for_timeout(500)
            print('keyboard',miesci(p),p.evaluate('document.activeElement.outerHTML.slice(0,120)'),p.evaluate('document.activeElement.getBoundingClientRect().bottom'))
            p.screenshot(path=zrzuty+'/keys.png')
            p.evaluate("document.documentElement.style.fontSize=''")
            p.set_viewport_size(dict(width=360,height=800))
            d.get_by_label('Czas (minuty)',exact=True).fill('50')
            d.locator('input[type=time]').first.fill('07:10')
            d.locator('summary',has_text='Samopoczucie').first.click()
            d.locator('[data-pole=samopoczucie]').select_option('good')
            click('Sprawdź bieg')
            print(d.inner_text()[-580:])
            click('Zapisz bieg ręczny')
            save('saved')
            print(tekst(p)[:550])
            print({m['name']:m['value'] for m in c.send('Performance.getMetrics')['metrics'] if m['name'] in ['TaskDuration','Nodes','LayoutDuration','JSHeapUsedSize']})
            click('Dzisiaj')
            save('result')
            click('Zobacz trening')
            save('details')
            print(tekst(p)[:420])
            click('Dzisiaj')
            gotowe(p)
            p.locator('.pf-week').first.click()
            save('week')
            print(tekst(p)[:220])
            p.go_back()
            gotowe(p)
            print('back',p.locator('main').get_attribute('data-ekran'))
            print(bledy)
        if wariant=='focus':
            p=wejdz('Kasia','Wejdź',360,800)
            p.evaluate(Path(os.environ['AXE']).read_text())
            print('axe',p.evaluate('axe.version'))
            def audit(name):
                print(name,p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,125)])"""))
            def btn(name):
                p.get_by_role('button',name=name,exact=True).first.click(timeout=5500)
                gotowe(p,380)
            def pic(name):p.screenshot(path=zrzuty+'/'+name+'.png')
            pic('testheader')
            audit('dom')
            btn('Napisz do trenera')
            print('focus',p.evaluate('document.activeElement.tagName'))
            p.locator('textarea[maxlength="1000"]').first.fill('Czy możemy omówić jutrzejszy plan?')
            btn('Wyślij tekst')
            print('message','Czy możemy omówić jutrzejszy plan?' in p.locator('main').inner_text())
            pic('message')
            btn('Dzisiaj')
            btn('Pomoc i bezpieczeństwo')
            audit('pomoc')
            pic('help-final')
            print('112',p.locator('a[href="tel:112"]').first.evaluate('(e)=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]'))
            p.go_back()
            gotowe(p)
            print('back',p.locator('main').get_attribute('data-ekran'))
            btn('Dodaj aktywność')
            audit('dodaj')
            p.keyboard.press('Escape')
            gotowe(p)
            print('escape',p.locator('dialog[open]').count(),p.evaluate('document.activeElement.textContent.slice(0,28)'))
            p.locator('#ds-jasny').evaluate('(e)=>e.click()')
            p.wait_for_timeout(350)
            pic('light')
            audit('jasny')
            p.locator('#ds-jasny').evaluate('(e)=>e.click()')
            p.emulate_media(contrast='more',reduced_motion='reduce')
            pic('sun')
            p.evaluate("document.documentElement.style.fontSize='200%'")
            for w,h in [(320,568),(360,800),(800,360),(1366,584)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_timeout(250)
                pic('large'+str(w))
                print(w,'large',miesci(p),p.evaluate('document.documentElement.scrollWidth'))
            print(bledy)
    finally:
        serwer.stdin.close()
        try:
            serwer.wait(20)
        except sp.TimeoutExpired:
            serwer.kill()
