__file__=str(__import__('pathlib').Path('../vi/multi.py').resolve())
from pathlib import Path
src0=Path('../hear/gate.py').read_text()
src0=src0.replace("open('combos.py')","open('../vi/combos.py')")
exec(src0[:src0.index('def gate')])
exec(src0[src0.index('src=(here'):src0.index('with tempfile.TemporaryDirectory() as tmp')])
# Only a local function implements ask. live selects the real reservation arithmetic, no SDK or key.
src=src.replace("live:false,model:'fake'","live:true,model:'claude-haiku-4-5-20251001'").replace("const calls=[]","const calls=[],peak=[]").replace("calls.push(","peak.push(app.open('kasia').state().reserved);calls.push(").replace("return {lost()","return {app,peak,lost()").replace("const n=t.calls.length","const room=t.app.open('kasia'),hist=JSON.stringify(room.memory.historia()).includes(marker),booked=room.state().reserved,n=t.calls.length,peak=t.peak.slice()").replace("print({calls:n,history:t.calls[n]", "print({hist,booked,peak,calls:n,next:t.calls[n]??null").replace("if(cmd==='probe'){","if(cmd==='forget')await t.post('forget');if(cmd==='probe'){")
src=src.replace('hist=JSON.stringify','memory=JSON.stringify(room.memory.wykaz()).includes(marker),hist=JSON.stringify').replace('print({hist,','print({memory,hist,')
if 'iv' in sys.argv[2:]:
    root=Path(sys.argv[3]).resolve()
    src=src.replace('const s=serve(app,{extra:widok().pliki,index:widok().index})',"""const {readFileSync}=await import('node:fs'),read=n=>readFileSync('%s/'+n,'utf8')
 const {refine}=await import('%s/portrait.mjs')
 const extra=new Map()
 for(const name of ['sterownik.mjs','lacze.mjs','ucho-chrome.mjs','usta-chrome.mjs'])extra.set('/'+name,readFileSync(new URL('../one-button/'+name,'%s/')))
 for(const n of ['view.mjs','pocket.mjs','persona.mjs','memory.mjs','diagnostics.mjs','style.css','expression.mjs'])extra.set('/'+n,Buffer.from(read(n)))
 extra.set('/rozmowa.html',Buffer.from(read('studio.html').replace('PORTRAIT',refine(read('portrait.svg'))).replace('LAB_TEST','no')))
 extra.set('/index.html',extra.get('/rozmowa.html'))
 const s=serve(app,{extra,index:'/rozmowa.html'})"""%(root,root.as_uri(),bundle.resolve().as_uri()))
src="import {pamiecHttp} from '"+bundle.parent.as_uri()+"/one-button-3/serwer.mjs'\n"+src.replace("serve(app,{extra","serve(app,{routes:new Map([['/memory',pamiecHttp()]]),extra")
if (bundle.parent/"sports-brain/most2.mjs").exists():src=src.replace("import {portySportsBrain}","import {portySportsBrain2 as portySportsBrain}").replace("/sports-brain/most.mjs","/sports-brain/most2.mjs")
def trial(k):
    global proc,url
    proc=sp.Popen(['node',str(script),'reader'],stdin=sp.PIPE,stdout=sp.PIPE,text=True,env={'PATH':os.environ['PATH'],'NODE_NO_WARNINGS':'1'})
    try:
        url=read()
        assert url.startswith('http://127.0.0.1:')
        a=page()
        requests=[]
        def track(r):
            if r.url.endswith(('/turn','/memory')) and r.method=='POST':
                requests.append(r.post_data_json.get('action'))
        a.context.on('request',track)
        peers=[]
        n={'solo':1,'three':3,'five':5}.get(k,2)
        for i in range(n-1):
            c=b.new_context() if k=='isolated' else a.context
            if k=='window':
                session=c.new_cdp_session(a)
                tid=session.send('Target.createTarget',{'url':'about:blank','newWindow':True,'browserContextId':session.send('Target.getTargetInfo')['targetInfo']['browserContextId']})['targetId']
                a.wait_for_timeout(300)
                p=c.pages[-1]
                def win(page):return c.new_cdp_session(page).send('Browser.getWindowForTarget')['windowId']
                assert win(p)!=win(a),(win(p),win(a))
            else:p=c.new_page()
            p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
            p.add_init_script('window.delay=false;window.slow=false;'+stub)
            p.goto(url);p.wait_for_selector('#remember',timeout=4000)
            if k=='other':
                p.click('#settings summary');p.select_option('#account','filip')
                p.wait_for_timeout(750)
                assert p.input_value('#account')=='filip'
            peers.append(p)
        a.bring_to_front();a.click('#settings summary');a.check('#consent');a.click('#talk')
        wait(a,'live.size===1')
        a.evaluate("say('Mój rower to Szafir.')")
        for _ in range(120):
            a.wait_for_timeout(50)
            if select.select([proc.stdout],[],[],0)[0]:break
        assert read()=='blocked'
        offline=k not in ['uiDelete','deleteAll','online','forget','revoke','account','close','reload','positive']
        if offline:
            a.route('**/turn',lambda r:r.abort())
            a.evaluate("Object.defineProperty(navigator,'onLine',{value:false,configurable:true});dispatchEvent(new Event('offline'))")
        if k=='uiDelete':
            p=peers[0];p.set_default_timeout(3700)
            p.click('#remember');p.get_by_text('Kopia i usuwanie',exact=True).click()
            p.get_by_text('Usuń całą pamięć',exact=True).click()
            p.get_by_text('Potwierdzam',exact=True).click()
            p.get_by_text('Pamięć usunięta.',exact=True).wait_for()
        elif k=='deleteAll':
            status=a.evaluate("""async()=>{const r=await fetch('/memory',{method:'POST',headers:{'x-lab':document.querySelector('meta[name=lab]').content,'content-type':'application/json'},body:JSON.stringify({action:'deleteAll',confirm:true,account:'kasia'})});return r.ok&&!(await r.json()).blad}""")
            assert status
        elif k=='forget':print('forget',file=proc.stdin,flush=True)
        elif k in ['revoke','offlineRevoke']:a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        elif k=='account':a.evaluate("()=>{const c=document.querySelector('#account');c.value='filip';c.dispatchEvent(new Event('change'))}")
        elif k=='close':a.close()
        elif k=='reload':a.reload()
        elif k!='positive':a.click('#stop')
        clock=peers[0] if peers else a
        clock.wait_for_timeout(550)
        def restore():
            a.unroute('**/turn');a.evaluate("delete navigator.onLine;dispatchEvent(new Event('online'))")
        if k=='recover':restore();clock.wait_for_timeout(550)
        print('release',file=proc.stdin,flush=True)
        clock.wait_for_timeout(1450)
        if offline and k!='recover':restore();clock.wait_for_timeout(500)
        x=None if a.is_closed() else a.evaluate('snapshot()')
        other=[p.evaluate('snapshot()') for p in peers]
        print('probe',file=proc.stdin,flush=True)
        r=read()
        return dict(case=k,requests=requests,n=n,x=x,peerMic=sum(p['mic'] for p in other),peerTTS=sum(p['spoken'] for p in other),**r)
    finally:
        proc.terminate();proc.wait()
        for c in b.contexts:c.close()
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    script=Path(tmp)/'server.mjs';script.write_text(src)
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for k in sys.argv[4:] or ['positive','solo','two','three','five','other','isolated','window','close','reload','recover','online','revoke','offlineRevoke','forget','account']:
        try:print(json.dumps(trial(k)),flush=True)
        except Exception as e:print(json.dumps(dict(case=k,error=repr(e)[:165])),flush=True)
    b.close()
