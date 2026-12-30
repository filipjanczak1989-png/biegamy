from pathlib import Path
src=Path('flow.py').resolve()
exec(src.read_text().split('with sync_playwright() as pw:')[0].replace('Path(__file__)','src').replace("'serwer.mjs'","'serwer.mjs','--tryb',mode"))
def run(case):
    a=page()
    a.click('#sound summary');a.select_option('#voiceMode',mode);a.click('#sound summary')
    a.click('#settings summary')
    a.check('#consent')
    if not a.is_visible('#message'):a.click('#write summary')
    a.fill('#message','Co sądzisz o jazzie?')
    with a.expect_response('**/turn') as rr:
        a.press('#message','Enter')
        if case=='stale':
            for _ in range(120):
                if trace.stat().st_size:break
                a.wait_for_timeout(40)
            assert trace.stat().st_size
            a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
    a.wait_for_timeout(3000 if case=='stale' else 500)
    x=a.evaluate('snapshot()')
    if case=='revoke':
        a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        a.wait_for_timeout(500)
    y=a.evaluate('snapshot()')
    if y['spoken']:a.evaluate('endAll()')
    a.wait_for_timeout(1100)
    z=a.evaluate('snapshot()')
    available=a.is_visible('#write summary') and 'Myślę' not in a.inner_text('#label')
    ok=not z['starts'] and available and not z['playing']
    if case=='stale':ok &= not z['spoken'] and not z['reply'] and 'revoke:kasia' in z['seen']
    else:ok &= x['reply'] and bool(x['spoken'])==(mode!='pisze') and (case!='revoke' or not y['playing'])
    a.context.close()
    return dict(case=case,mode=mode,available=available,x=x,y=y,z=z,ok=ok)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for mode in ['pisze-glos','rozmowa','pisze']:
        for case in ['normal','stale','revoke']:
            with tempfile.TemporaryDirectory() as tmp:
                trace=Path(tmp)/'trace';trace.touch()
                start(hold='yes' if case=='stale' else 'no')
                try:print(json.dumps(run(case)),flush=True)
                finally:stop()
