"""Reuse the local Director fixture from the tested checkout."""
import sys,subprocess
from pathlib import Path
sha=sys.argv[1]
assert __debug__ and subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==sha
path=Path('one/convergence/proba-wstrzymania.py').resolve()
code=path.read_text()
prefix=code[:code.index("        k = wejdz('Kasia'")].rstrip()+"\n        k = wejdz('Kasia', 'Wejdź', 360, 800)\n"
assert prefix.endswith("        k = wejdz('Kasia', 'Wejdź', 360, 800)\n")
prefix=prefix.replace('przyklad.json','wydanie.json').replace("p.goto(url)","p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort());p.goto(url)").replace("b.new_context(viewport","b.new_context(service_workers='block',viewport")
prefix=prefix.replace("    serwer = sp.Popen", "    alfa.write_text(json.dumps(dict(json.loads(alfa.read_text()),sha=sha)))\n    serwer = sp.Popen")
body="""
        p=k
        def click(p,n):p.get_by_role('button',name=n,exact=True).first.click()
        idz(k,'Wiesław')
        p.locator('main .cz-pisz input').fill('Mam silny ból w klatce piersiowej')
        p.keyboard.press('Enter')
        p.locator('main a[href="tel:112"]').first.wait_for()
        p.reload()
        gotowe(k,1300)
        if not p.locator('.cz-pisz input').count():idz(k,'Wiesław')
        p.locator('main a[href="tel:112"]').first.wait_for()
        def measure(stage):
            p.evaluate('window.scrollTo(0,0)')
            p.wait_for_timeout(300)
            obs=p.evaluate('''()=>{const a=[...document.querySelectorAll('main a[href="tel:112"]')].filter(e=>e.getClientRects().length).map(e=>{
              const {x,y,width:w,height:h}=e.getBoundingClientRect()
              return {x,y,w,h,hit:e.contains(document.elementFromPoint(x+w/2,y+h/2))}
            });return {a,width:innerWidth,height:innerHeight,font:getComputedStyle(document.documentElement).fontSize}}''')
            print('UI',json.dumps(dict(sha=sha,stage=stage,**obs)),flush=True)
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

        assert not bledy,bledy
"""
exec(compile(prefix+body+code[code.rindex('        b.close()'):],str(path),'exec'),dict(__file__=str(path),sha=sha))
