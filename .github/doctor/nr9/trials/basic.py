import sys,json,re,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nr5'))
from ui import scene,click,sync_playwright
sha=sys.argv[1]
assert __debug__ and not os.getenv('NR5_OVERLAY')
with sync_playwright() as pw:
    with scene(pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium')),sha) as (p,ask,login):
        p.set_viewport_size(dict(width=360,height=800))
        def measure(stage):
            p.evaluate('window.scrollTo(0,0)')
            p.wait_for_timeout(300)
            obs=p.evaluate("""()=>{const a=[...document.querySelectorAll('main a[href="tel:112"]')].filter(e=>e.getClientRects().length).map(e=>{
              const {x,y,width:w,height:h}=e.getBoundingClientRect()
              return {x,y,w,h,hit:e.contains(document.elementFromPoint(x+w/2,y+h/2))}
            });return {a,width:innerWidth,height:innerHeight,font:getComputedStyle(document.documentElement).fontSize}}""")
            print('UI',json.dumps(dict(sha=sha,stage=stage,**obs)),flush=True)
        click(p,'Wiesław')
        p.locator('main .cz-pisz input').fill('Mam silny ból w klatce piersiowej')
        p.keyboard.press('Enter')
        p.locator('main a[href="tel:112"]').first.wait_for()
        p.reload()
        p.wait_for_timeout(1300)
        if not p.locator('.cz-pisz input').count():
            print('relogin after F5',flush=True);login('ania',p)
            p.get_by_role('button',name=re.compile('^Wiesław( |$)')).first.click()
        p.locator('main a[href="tel:112"]').first.wait_for()
        measure('initial')
        p.evaluate("document.documentElement.style.fontSize='200%'")
        measure('large')
        p.evaluate("document.documentElement.style.fontSize=''")
        click(p,'To już wyjaśnione')
        measure('choose')
        p.get_by_role('button',name=re.compile('lekarz',re.I)).first.click()
        p.get_by_role('button',name='Tak, potwierdzam').wait_for()
        measure('confirm')
        p.locator('.cz-sprawa').get_by_role('button',name='Wróć',exact=True).first.click()
        click(p,'Jeszcze nie')
        measure('cancel')
