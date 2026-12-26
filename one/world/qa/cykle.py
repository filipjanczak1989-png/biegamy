from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent/sys.argv[1]
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
import {klub} from './one/klub.mjs'
import {laboratoriumFit} from './one/dane.mjs'
const s=serwer(undefined,undefined,undefined,undefined,klub(':memory:',laboratoriumFit)).listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume(); process.stdin.on('end',()=>process.exit(0))"""
s=sp.Popen(['node','--no-warnings','--input-type=module','-e',srv],stdout=sp.PIPE,stdin=sp.PIPE,text=True)
url=s.stdout.readline().strip()
errors=[]
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
    p=b.new_page(viewport=dict(width=w,height=h))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (errors.append('external'),r.abort()))
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:emit(console=m.text[:155]) if m.type=='error' else None)
    p.goto(url+'/world/index.html')
    p.set_default_timeout(20000)
    expect(p.locator('#start')).to_be_enabled(timeout=20000)
    emit(browser=b.version,viewport=[w,h],renderer=p.evaluate("()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"))
    if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
    p.select_option('#grafika','Low')
    p.select_option('#naped','klawisze')
    p.wait_for_timeout(1200)
    c=p.context.new_cdp_session(p)
    heaps=[]
    for i in range(10):
        p.click('#start')
        p.wait_for_timeout(700)
        if i==0:
            p.locator('#nastawa').press('End')
            expect(p.locator('#cel')).to_have_text('22,0 km/h')
            p.keyboard.down('w')
            expect(p.locator('#kmh')).to_have_text('22,0',timeout=9000)
            expect(p.locator('#punkty')).to_have_text('10',timeout=4500)
            p.keyboard.up('w')
            expect(p.locator('#kmh')).to_have_text('0,0',timeout=6000)
            before=p.inner_text('#swiatlo')
            p.click('#swiatlo')
            assert p.inner_text('#swiatlo')!=before
            p.keyboard.press('p')
            expect(p.locator('#pauza')).to_have_text('Wznów')
            p.click('#pauza')
        else:
            p.keyboard.down('w')
            p.wait_for_timeout(1200)
            p.keyboard.up('w')
        assert not p.locator('canvas').get_attribute('data-pauza')
        p.click('#stop')
        c.send('HeapProfiler.collectGarbage')
        heaps.append(c.send('Runtime.getHeapUsage')['usedSize'])
        emit(cycle=i+1,heap=heaps[-1],stats=json.loads(p.locator('canvas').get_attribute('data-scena')))
    assert heaps[-1]<max(heaps[1:4])+2_000_000
    p.set_viewport_size(dict(width=1366,height=940))
    p.goto(url)
    p.locator('.konta button').filter(has_text='Studio • trzy role').click()
    expect(p.locator('main')).to_contain_text('Plan tygodnia')
    p.locator('nav select').select_option(index=2)
    def click(t):p.get_by_role('button',name=t,exact=True).first.click()
    click('Oprowadź gościa')
    click('Rozpocznij pokaz')
    click('Pauza')
    expect(p.frame_locator('iframe[title="Wiesław w studiu"]').locator('.cz-postac[data-wariant=recepcja]')).to_be_visible(timeout=10000)
    p.screenshot(path=out/'Recepcja.png')
    click('Pomiń segment')
    click('Powtórz i wznów')
    expect(p.get_by_role('button',name='Pauza',exact=True)).to_be_visible()
    p.keyboard.press('Escape')
    expect(p.locator('main')).to_contain_text('Pokaz zakończony')
    click('Pełny ekran')
    p.wait_for_function("document.fullscreenElement?.classList.contains('pokazStudia')")
    emit(fullscreen=True,errors=errors)
    b.close()
    assert not errors
finally:
 s.stdin.close()
 s.wait()
