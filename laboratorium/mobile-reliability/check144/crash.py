"""Private Chromium laboratory profiles only. Two 5 km runs, kill after sync acknowledgement."""
import tempfile,time,os,secrets,psutil
from pathlib import Path
from playwright.sync_api import sync_playwright
files={'plan.mjs':'one/convergence/bez-internetu.mjs','odcinki.mjs':'one/odcinki.mjs'}
url='http://127.0.0.1/'
def serve(r):
    name=r.request.url.removeprefix(url)
    if name=='':return r.fulfill(content_type='text/html',body='<meta name="one-plan-alpha" content="tak">')
    if name in files:return r.fulfill(content_type='text/javascript',body=Path(files[name]).read_text())
    r.abort()
def launch(d):
    ctx=pw.chromium.launch_persistent_context(d,executable_path=os.environ.get('BM_CHROMIUM','/usr/bin/chromium'))
    ctx.route('**/*',serve)
    ctx.set_offline(True)
    p=ctx.pages[0]
    p.goto(url)
    p.evaluate("async()=>{window.plan=await import('/plan.mjs')}")
    return ctx,p
def crash(d):
    processes=[]
    for proc in psutil.Process().children(recursive=True):
        try:
            args=proc.cmdline()
            if '--user-data-dir='+d in args and proc.name()=='chromium' and not any(x.startswith('--type=') for x in args):
                processes.append(proc)
        except psutil.NoSuchProcess:pass
    assert len(processes)==1
    processes[0].kill()
    processes[0].wait(timeout=10)
    time.sleep(.8)
with sync_playwright() as pw:
 for i in range(3):
    with tempfile.TemporaryDirectory() as d:
        ctx,p=launch(d)
        password=secrets.token_urlsafe(24)
        assert p.evaluate("""async pass=>{
          const k={rola:'zawodnik',konto:'kasia',org:'lab',rewizja:1}
          const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
          const api=(typ,{od}={})=>typ==='kontekst'?k:{od,do:new Date(Date.parse(od)+518400000).toISOString().slice(0,10),
            wersje:{v:1},jednostki:od>today||Date.parse(od)+518400000<Date.parse(today)?[]:['rano','wieczorem'].map(pora=>({pora,data:today,typ:'Spokojny bieg',metry:5000}))}
          return plan.synchronizuj(k,api,await plan.zgoda(k,pass))
        }""",password)
        crash(d)
        ctx,p=launch(d)
        def read(key):
            return p.evaluate("""async pass=>Object.values((await plan.otworz(pass))?.dni||{}).flat().map(x=>x.co)""",key)
        actual=read(password)
        print(i+1,'SIGKILL',actual,flush=True)
        assert actual==['Spokojny bieg · 5 km · rano','Spokojny bieg · 5 km · wieczorem']
        assert p.evaluate("async x=>{try{return !await plan.otworz(x)}catch(e){return e.name==='OperationError'}}",password+'x')
        if i==0:p.evaluate("plan.tylkoDla('filip')")
        else:assert p.evaluate('plan.usunPlan()')
        assert not read(password)
        ctx.close()
        ctx,p=launch(d)
        assert not read(password)
        ctx.close()
        print('PASS isolation after restart',flush=True)
