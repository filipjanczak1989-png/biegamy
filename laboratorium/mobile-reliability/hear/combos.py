"""Lifecycle and transport with the real Alive browser UI. No external API."""
exec((__import__('pathlib').Path(__file__).with_name('flow.py')).read_text().split('with sync_playwright() as pw:')[0])
def wait(p,expr):
    for _ in range(130):
        if p.evaluate(expr):return
        p.wait_for_timeout(50)
    raise AssertionError(expr)
def exercise(case):
    a=page()
    a.click('#settings summary')
    a.check('#consent')
    if case=='phones':a.check('#phones')
    second=None
    if case=='tabs':
        second=a.context.new_page()
        a.context.add_init_script('window.delay=false;window.slow=false;'+stub)
        second.goto(url)
        second.wait_for_selector('#remember')
        a.bring_to_front()
    if case=='burst':a.evaluate("for(let i=0;i<12;i++)document.querySelector('#talk').click()")
    else:a.click('#talk')
    wait(a,'live.size===1')
    if case in ('tts-revoke','phones','two-replies','old-ack'):
        a.evaluate("say('Mój rower to Bursztyn.')")
        wait(a,'words.length===1')
    if case in ('listen-revoke','tts-revoke'):
        a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        wait(a,'seen.includes("revoke:kasia")')
    if case=='phones':a.evaluate("navigator.mediaDevices.dispatchEvent(new Event('devicechange'))")
    if case in ('background','lock'):
        a.evaluate("""()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}""")
        if case=='lock':a.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
        a.wait_for_timeout(600)
        a.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    if case=='tabs':
        second.click('#talk')
        second.wait_for_timeout(750)
    if case.startswith('wait-'):
        a.evaluate("say('Mój rower to Bursztyn.')")
        for _ in range(120):
            if trace.stat().st_size:break
            a.wait_for_timeout(50)
        assert trace.stat().st_size
        if case=='wait-profile':
            a.evaluate("()=>{const c=document.querySelector('#account');c.value='filip';c.dispatchEvent(new Event('change'))}")
        elif case=='wait-revoke':
            a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        elif case=='wait-lost':
            a.context.set_offline(True)
            a.click('#stop')
            a.wait_for_timeout(700)
            a.context.set_offline(False)
        elif case=='wait-slow':pass
        else:a.click('#stop')
        a.wait_for_timeout(2850)
    if case=='restart':
        stop();start(url.split(':')[-1])
        a.click('#stop')
    if case=='burst':a.evaluate("for(let i=0;i<10;i++)document.querySelector('#stop').click()")
    if case in ('old-ack',):
        a.click('#stop')
        a.evaluate("finish()")
    a.wait_for_timeout(1100)
    snap=a.evaluate('snapshot()')
    peer=second.evaluate('snapshot()') if second else None
    ok=not snap['mic'] and not snap['playing'] and not snap['face']
    if case=='tabs':ok=snap['mic']+peer['mic']<=1
    if case=='burst':ok &= snap['starts']==1 and snap['seen'].count('stop:kasia')<=1
    if case=='restart':ok &= 'brak potwierdzenia' in snap['receipt'].lower()
    if case.startswith('wait-'):
        if case=='wait-slow':ok=snap['spoken']==1 and not snap['mic']
        else:ok &= not snap['spoken'] and not snap['reply']
        if case=='wait-profile':ok &= snap['account']=='filip'
    return dict(case=case,ok=ok,first=snap,second=peer)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for case in sys.argv[2:] or ['listen-revoke','tts-revoke','background','lock','phones','burst','tabs','restart','old-ack','wait-profile','wait-revoke','wait-lost','wait-stop','wait-slow']:
        with tempfile.TemporaryDirectory() as tmp:
            trace=Path(tmp)/'trace';trace.touch()
            start(hold='yes' if case.startswith('wait-') else 'no')
            try:print(json.dumps(exercise(case)),flush=True)
            except Exception as e:print(json.dumps(dict(case=case,error=str(e)[:150],ok=None)),flush=True)
            finally:
                for c in b.contexts:c.close()
                stop()
    b.close()
