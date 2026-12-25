from pathlib import Path
import subprocess as sp,json,time,sys,os
from playwright.sync_api import sync_playwright,expect
out=Path(__file__).parent
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])
def emit(**v):print(json.dumps(v,ensure_ascii=False),flush=True)
srv="""import {serwer} from './one/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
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
    for i,name in enumerate(['polska','iten','gory','morze','miasto','stadion','polska']):
        p.select_option('#szlak',name)
        p.select_option('#tryb','rower' if i%2 else 'trening')
        p.select_option('#format',['trening','wyzwanie','zawody'][i%3])
        p.select_option('#naped','symulator')
        p.wait_for_timeout(650)
        p.click('#start')
        p.wait_for_timeout(2000)
        emit(route=name,metry=p.inner_text('#metry'),pauza=p.inner_text('#pauza'),gpu=p.locator('canvas').get_attribute('data-scena'))
        assert int(p.inner_text('#metry').split()[0])>0 and p.inner_text('#pauza')=='Pauza'
        p.screenshot(path=out/(str(w)+'-'+name+'.png'))
        p.click('#stop')
    print(errors)
    assert not errors
finally:
 s.stdin.close()
 s.wait()
