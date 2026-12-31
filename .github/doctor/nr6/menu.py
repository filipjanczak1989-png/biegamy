"""Exercise existing role navigation on local synthetic accounts only."""
import sys,tempfile,json,os
from pathlib import Path
from micro import clean
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr5'))
import ui
from playwright.sync_api import sync_playwright
roles=['ania','piotr','ewa','op']
def create(tmp):
    source=(A.parent/'nr5/host.mjs').read_text()
    source=source.replace("send(await x.wejdz(arg,arg==='piotr'?'trener':'zawodnik'))","send(await x.s.zaloguj(arg,arg==='op'?'platforma':'bm',({piotr:'trener',tola:'trener',ewa:'wlasciciel',op:'operator'})[arg]??'zawodnik'))")
    source=source.replace("  if(cmd==='mail')", """  if(cmd==='depart'){x.g.odbierzRole('ewa',{org:'bm',konto:'piotr',rola:'trener',powod:'zmiana'});send(true)}
  if(cmd==='mail')""")
    (tmp/'host.mjs').write_text(source)
    ui.A=tmp
def headings(p):
    return [s[:80] for s in p.locator('h1:visible,h2:visible,h3:visible').all_inner_texts()][:8]
def main(out):
    out.mkdir()
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
        create(Path(tmp))
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for user in roles:
            with ui.scene(b,sys.argv[1],user) as (p,ask,login):
                p.wait_for_timeout(650)
                d=dict(user=user,sha=sys.argv[1],h=headings(p),buttons=p.locator('button:visible').all_inner_texts(),paths={})
                print(user,d['buttons'][:65],flush=True)
                def save():(out/(user+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
                save()
                if len(sys.argv)<4:continue
                allowed=json.loads(Path(sys.argv[3]).read_text())[user]
                for title in allowed:
                    record=d['paths'][title]=dict(status='INCOMPLETE')
                    try:
                        if len(sys.argv)>4:
                            p.close()
                            p=login(user)
                        else:p=login(user,p)
                        p.wait_for_timeout(350)
                        before=p.locator('main').inner_text()
                        errors=[]
                        def observe(r):
                            if r.status>=400:errors.append(r.status)
                        p.on('response',observe)
                        ui.click(p,title)
                        p.wait_for_timeout(650)
                        p.remove_listener('response',observe)
                        body=p.locator('main').inner_text()
                        record.update(page=headings(p),text=body[:240],errors=errors,actions=p.locator('main button:visible').all_inner_texts()[:20])
                        if body.strip() and body!=before and not errors and 'nie udało' not in body.lower():record['status']='OPEN'
                    except Exception as e:record['error']=str(e)[:165]
                    save()
if __name__=='__main__':
    clean(sys.argv[1])
    assert not os.getenv('NR5_OVERLAY')
    main(Path(sys.argv[2]))
