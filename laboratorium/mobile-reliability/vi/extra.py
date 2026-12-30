exec(open('combos.py').read().split('def exercise')[0])
def run(case):
    a=page()
    if case=='typed':
        a.click('#write summary')
        a.fill('#message','Co sądzisz o jazzie?')
        a.press('#message','Enter')
        wait(a,'seen.includes("ask:kasia")')
        a.wait_for_timeout(1100)
        x=a.evaluate('snapshot()')
        return dict(case=case,x=x,ok=x['starts']==0 and x['reply'] and x['spoken']>0)
    a.click('#settings summary')
    a.check('#consent')
    a.click('#talk')
    wait(a,'live.size===1')
    a.evaluate("say('Co sądzisz o jazzie?')")
    wait(a,'words.length>0')
    if case=='revoke':
        a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        wait(a,'seen.includes("revoke:kasia")')
    x=a.evaluate('snapshot()')
    if case=='silent':
        a.wait_for_timeout(a.evaluate('Math.min(120000,Math.max(12000,5000+document.querySelector("#reply").textContent.length*150))')+1400)
    else:a.evaluate('finish();endAll()')
    a.wait_for_timeout(1500)
    y=a.evaluate('snapshot()')
    return dict(case=case,x=x,y=y,ok=y['mic']==int(case=='normal') and not y['playing'] and (case!='revoke' or not x['playing']))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for case in sys.argv[2:] or ['typed','normal','revoke','silent']:
        with tempfile.TemporaryDirectory() as tmp:
            trace=Path(tmp)/'trace';trace.touch()
            start()
            try:print(json.dumps(run(case)),flush=True)
            finally:stop()
