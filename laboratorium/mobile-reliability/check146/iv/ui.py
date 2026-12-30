"""Real localhost page with deterministic speech, reader and model barriers."""
from playwright.sync_api import sync_playwright
import subprocess as sp,json,select,os
def read():
    assert select.select([proc.stdout],[],[],6)[0], 'barrier timeout'
    return json.loads(proc.stdout.readline())
def command(c):
    proc.stdin.write(c+'\n')
    proc.stdin.flush()
def wait(expr):
    for _ in range(150):
        if p.evaluate(expr):return
        p.wait_for_timeout(30)
    raise AssertionError((phase,action,expr,p.evaluate('[document.body.dataset.stan,seen]'),errors))
def check():
    url=read()
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(4000)
    p.add_init_script('window.delay='+json.dumps(phase=='delivery')+';window.slow='+json.dumps(phase=='mic')+';'+stub)
    p.goto(url)
    wait('seen.includes("state:filip")')
    p.check('#zgoda')
    wait('seen.length===2')
    p.click('#rozmowa')
    if phase=='mic':
        wait('window.unlock!==undefined')
    else:
        wait('live.size===1')
        p.click('#napisz summary')
        p.fill('#tekst','Mój rower to Szafir.')
        p.press('#tekst','Enter')
        if phase=='tts':
            wait('talk.length===1')
        elif phase=='delivery':wait('!!window.deliver')
        else:
            assert read()=='blocked'
    if action=='usun':p.click('#ustawienia summary')
    if action=='profile':p.select_option('#konto','kasia')
    elif action=='offline':
        p.context.set_offline(True)
        p.click('#stop')
    elif action=='revoke':p.uncheck('#zgoda')
    else:p.click('#'+action)
    if action!='offline' and (phase,action)!=('tts','przerwij'):
        expected={'stop':'stop:filip','przerwij':'interrupt:filip','usun':'forget:filip','profile':'state:kasia','revoke':'revoke:filip'}[action]
        wait('seen.includes('+json.dumps(expected)+')')
    probe={}
    if phase=='mic':p.evaluate('unlock("available")')
    elif phase=='delivery':p.evaluate('deliver()')
    elif phase=='tts':
        p.evaluate('talk[0].onend();talk[0].onend()')
    else:
        command('lost' if action=='offline' else 'release')
        if action!='offline':wait('seen.includes("ask:filip")')
        else:assert read()=='done'
        command('probe')
        reply=read()
        if reply=='done':reply=read()
        probe=reply
        assert 'history' in probe
    p.wait_for_timeout(650)
    obs=p.evaluate('''()=>({seen,mic:live.size,starts,said:talk.length,playing,visible:document.body.innerText.includes("Opowiadaj dalej"),state:document.body.dataset.stan})''')
    ok=not errors and not obs['playing'] and obs['mic']==int(action=='przerwij')
    if phase=='mic':ok &= obs['starts']==0
    if phase=='delivery':ok &= not obs['said'] and not obs['visible']
    if phase=='tts':ok &= obs['said']==1
    if probe:
        ok &= not probe['history'] and probe['calls']==int(phase=='model') and not obs['visible'] and not obs['said']
        if action=='revoke':ok &= obs['state']!='przetwarzam'
    print(json.dumps(dict(phase=phase,action=action,**obs,**probe,errors=errors,ok=ok)),flush=True)
    return ok
stub="""
window.seen=[];window.starts=0;window.playing=false
const original=window.fetch
window.fetch=async(...args)=>{
 const r=await original(...args)
 if(args[0]==='/turn'){
   const q=JSON.parse(args[1].body)
   await r.clone().text()
   seen.push(q.action+':'+q.account)
   if(delay&&q.action==='ask')await new Promise(r=>window.deliver=r)
 }
 return r
}
          window.talk=[]
          window.live=new Set()
          window.SpeechRecognition=class extends EventTarget{
            static async available(){return slow?new Promise(r=>window.unlock=r):'available'}
            get processLocally(){return this.local}
            set processLocally(x){this.local=x}
            start(){if(!this.local)throw Error('online');starts++;live.add(this);this.dispatchEvent(new Event('audiostart'))}
            abort(){live.delete(this)}
            stop(){live.delete(this)}
          }
          navigator.permissions.query=async()=>({state:'granted'})
          Object.defineProperty(window,'speechSynthesis',{value:{cancel(){playing=false},speak(u){playing=true;talk.push(u)},getVoices(){return [{lang:'pl-PL',name:'test',localService:true}]},addEventListener(){}}})
          window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    print('Chromium',b.version,flush=True)
    failures=0
    for phase in ['mic','reader','model','delivery','tts']:
        for action in ['stop','usun','profile','offline','przerwij','revoke']:
            if phase=='mic' and action in ('przerwij','revoke'):continue
            if phase=='tts' and action=='revoke':continue
            proc=sp.Popen(['node','race.mjs',phase],stdin=sp.PIPE,stdout=sp.PIPE,text=True)
            p=b.new_page()
            errors=[]
            try:failures+=not check()
            finally:
                p.close()
                proc.terminate()
                proc.wait(timeout=3)
    b.close()
    raise SystemExit(int(failures>0))
