"""Isolated black-box Alive package. Only speech devices and delivery timing are simulated."""
import sys,os,subprocess as sp,tempfile,json,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
bundle=Path(sys.argv[1]).resolve()
stub=(here.parent/'zero-ghost/events.js').read_text()
cases=['mic-stop','mic-offline','tts-stop','tts-route','tts-break','tts-late-start',
       'profile-access','consent-access','delay-profile','delay-revoke','delay-stop',
       'delay-break','delay-offline-stop','spoken-stop','offline-stop','network-only','alarm-stop']
def trial(name):
    errors=[]
    posts=[]
    def record(r):
        if r.url==url+'/turn' and r.method=='POST':
            q=r.post_data_json
            posts.append(q['action']+':'+q['account'])
    p=b.new_page()
    p.set_default_timeout(3000)
    p.on('request',record)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.add_init_script('window.slow='+json.dumps(name.startswith('mic-'))+';window.delay='+json.dumps(name.startswith('delay-') or name=='alarm-stop')+';'+stub)
    def wait(expr):
        for _ in range(140):
            if p.evaluate(expr):return
            p.wait_for_timeout(40)
        raise AssertionError(expr)
    try:
        p.goto(url)
        wait('seen.includes("state:kasia")')
        assert p.locator('.mouth').count()>0 and not p.is_checked('#consent')
        p.click('#settings summary')
        p.check('#consent')
        p.click('#talk')
        wait('!!window.unlock' if name.startswith('mic-') else 'live.size===1')
        if name.startswith(('delay-','tts-')) or name=='alarm-stop':
            p.evaluate('t=>say(t)','Mam silny ból w klatce piersiowej' if name=='alarm-stop' else 'Mój rower to Szafir.')
            wait('words.length>0' if name.startswith('tts-') else '!!window.deliver')
        if 'offline' in name or name=='network-only':p.context.set_offline(True)
        access=None
        if name in ['profile-access','consent-access']:
            if p.is_visible('#settings summary'):p.click('#settings summary')
            access=p.is_visible('#account' if name=='profile-access' else '#consent')
        elif name=='delay-profile':
            p.evaluate("()=>{const a=document.querySelector('#account');a.value='filip';a.dispatchEvent(new Event('change'))}")
            p.wait_for_timeout(600)
            wait('snapshot().account==="filip"&&seen.includes("state:filip")')
        elif name=='delay-revoke':
            p.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
            wait('seen.includes("revoke:kasia")')
        elif name=='spoken-stop':p.evaluate("say('STOP')")
        elif name in ['tts-route','tts-late-start']:p.evaluate("navigator.mediaDevices.dispatchEvent(new Event('devicechange'))")
        elif name.endswith('-break'):p.click('#talk')
        elif name!='network-only':p.click('#stop')
        if name.startswith('mic-'):p.evaluate("unlock('available')")
        if name.startswith('tts-'):
            if name=='tts-late-start':p.evaluate("words[0].dispatchEvent(new Event('start'))")
            else:p.evaluate('finish()')
        if p.evaluate('!!window.deliver'):p.evaluate('deliver()')
        p.wait_for_timeout((26700 if name=='delay-revoke' else 1100))
        o=p.evaluate('snapshot()')
        if name=='delay-revoke' and o['spoken']:
            o['timeoutNotice']=p.evaluate("words.some(u=>u.text.includes('Nie mam teraz odpowiedzi'))")
            p.evaluate("endAll()")
            p.wait_for_timeout(1200)
            o['afterEnd']=p.evaluate('snapshot()')
        ok=not errors and not o['playing'] and not o['face'] and o['mic']==int(name.endswith('-break'))
        if access is not None:ok=access and not errors
        elif name=='network-only':ok=not errors and o['mic']==0
        elif name.startswith('mic-'):ok &= o['starts']==0
        elif name.startswith('delay-'):ok &= not o['spoken'] and not o['reply'] and o['state']!='przetwarzam'
        elif name=='alarm-stop':ok &= o['held'] and not o['spoken']
        if name.endswith('stop') or name=='mic-offline':ok &= 'potwierdz' in o['receipt'].lower()
        if name=='delay-profile':ok &= 'interrupt:kasia' in posts and 'interrupt:filip' not in posts
        return dict(case=name,ms=(26700 if name=='delay-revoke' else 1100),ok=ok,access=access,errors=errors,posts=posts,**o)
    finally:p.close()
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    env=dict(PATH=os.environ['PATH'],LOCALAPPDATA=tmp,HOME=tmp)
    proc=sp.Popen(['node','server.mjs'],cwd=bundle,env=env,stdout=sp.PIPE,text=True)
    try:
        url=proc.stdout.readline().split()[0]
        assert url.startswith('http://127.0.0.1:')
        b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
        print(json.dumps(dict(chromium=b.version,server=hashlib.sha256((bundle/'server.mjs').read_bytes()).hexdigest())),flush=True)
        passed=0
        for name in sys.argv[2:] or cases:
            try:result=trial(name)
            except Exception as e:result=dict(case=name,ok=None,error=str(e)[:200])
            print(json.dumps(result,ensure_ascii=False),flush=True)
            passed+=result['ok'] is True
        b.close()
        sys.exit(int(passed!=len(sys.argv[2:] or cases)))
    finally:
        proc.terminate()
        proc.wait(timeout=4)
