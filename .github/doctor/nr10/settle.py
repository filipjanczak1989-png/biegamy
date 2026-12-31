"""Diagnostic counter-run, not a replacement of the timed snapshot."""
import sys,json,time,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nr6'))
from menu import create,ui,clean,sync_playwright,headings
from navigation import E
sha=sys.argv[1]
clean(sha)
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    create(Path(tmp))
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for who,names in [('ania',['Arena','Moje studio','Plan i wykonanie','Plan','Dziennik','Forma','Żywienie']),('piotr',['Poranny przegląd','Wiesław','Warsztat','Arena'])]:
        old=json.loads((E/('new145' if who=='piotr' else 'nav145')/(who+'.json')).read_text())['paths']
        with ui.scene(b,sha,who) as (p,ask,login):
            for name in names:
                d=dict(user=who,title=name,sha=sha,expected=old[name]['page'][0],errors=[])
                try:
                    p.close()
                    p=login(who)
                    if 'ready' in sys.argv:
                        p.locator('main[aria-busy=false]').wait_for()
                        p.wait_for_timeout(1200)
                    p.on('response',lambda r:d['errors'].append(r.status) if r.status>=400 else None)
                    start=time.monotonic()
                    ui.click(p,name)
                    p.wait_for_function("""h => document.querySelector('main').ariaBusy==='false' &&
                        [...document.querySelectorAll('h1,h2,h3')].filter(e=>e.offsetWidth)[0]?.innerText===h""",arg=d['expected'],timeout=15000)
                    d.update(ms=int(1000*(time.monotonic()-start)),head=headings(p)[0],actions=p.locator('main button:visible').all_inner_texts()[:20])
                    d['lost']=list(sorted(set(old[name]['actions'])-set(d['actions'])))
                except Exception as e:d.update(error=str(e)[:125],headings=headings(p))
                print(json.dumps(d,ensure_ascii=False),flush=True)
