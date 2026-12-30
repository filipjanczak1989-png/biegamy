from pathlib import Path
import tempfile,subprocess as sp,sys,os,json
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
bundle=Path(sys.argv[1]).resolve()
stub=(here.parent/'zero-ghost/events.js').read_text()
def start(port='0',hold='no'):
    global proc,url
    proc=sp.Popen(['node','--no-warnings','--import',str(here/'observe.mjs'),'serwer.mjs'],cwd=bundle,env=dict(PATH=os.environ['PATH'],LOCALAPPDATA=tmp,HOME=tmp,QA_TRACE=str(trace),WIESLAW_PORT=port,QA_HOLD=hold),stdout=sp.PIPE,text=True)
    url=proc.stdout.readline().split()[0]
    assert url.startswith('http://127.0.0.1:')
def stop():
    proc.terminate()
    proc.wait(timeout=4)
def page():
    p=b.new_context().new_page()
    p.set_default_timeout(5000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.add_init_script("window.delay=false;window.slow=false;"+stub)
    p.goto(url)
    assert p.locator('.mouth').count()>0
    p.wait_for_selector('#remember')
    return p
def mem(**settings):
    p.click('#remember')
    p.wait_for_selector('#z-trwala')
    for k,v in settings.items():
        field=p.locator('#z-'+k)
        if field.is_checked()!=v:
            with p.expect_response('**/memory') as r:field.click()
            assert r.value.ok
            p.wait_for_selector('#z-'+k+(':checked' if v else ':not(:checked)'))
    out={k:p.is_checked('#z-'+k) for k in ['trwala','kontekst','sport']}
    p.click('#back')
    return out
def ask(text,consent):
    if p.is_checked('#consent')!=consent:
        if not p.is_visible('#consent'):p.click('#settings summary')
        p.set_checked('#consent',consent)
    if not p.is_visible('#message'):p.click('#write summary')
    p.fill('#message',text)
    with p.expect_response('**/turn') as rr:p.press('#message','Enter')
    assert rr.value.ok
    answer=rr.value.json()['answer']['text']
    p.wait_for_selector('#remember')
    assert answer and p.inner_text('#reply').strip()==answer.strip()
    return answer
def trial(case):
    global p
    p=page()
    sport=case.startswith('sport')
    mem(trwala=True,kontekst=case not in ['later','off'],sport=case in ['sportOn','sportRevoked'])
    if sport:
        mark=ask('Co mam dzisiaj w planie?',True)
        assert len(mark)>10 and 'km' in mark
    else:
        mark='Bursztyn'
        ask(('Mój' if case=='plain' else 'Zapamiętaj, że mój')+' rower nazywa się '+mark+'.',case=='positive')
    if case=='restart':
        p.close();stop();start();p=page()
    flags=mem(**({'sport':False} if case=='sportRevoked' else {'kontekst':True} if case=='later' else {}))
    initial=len(trace.read_text().splitlines())
    ask('Co sądzisz o jazzie?',True)
    calls=trace.read_text().splitlines()
    assert len(calls)==initial+1
    messages=json.loads(calls[-1])
    present=any(mark in m['content'] for m in messages)
    expected=case in ['positive','sportOn']
    return dict(case=case,flags=flags,initial=initial,marker=present,expected=expected,ok=present==expected and (not initial or expected or sport))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for case in sys.argv[2:] or ['plain','command','later','off','positive','restart','sportOff','sportRevoked','sportOn']:
        with tempfile.TemporaryDirectory() as tmp:
            trace=Path(tmp)/'trace';trace.touch()
            start()
            try:print(json.dumps(trial(case)),flush=True)
            except Exception as e:print(json.dumps(dict(case=case,error=str(e)[:150],ok=None)),flush=True)
            finally:p.close();stop()
    b.close()
