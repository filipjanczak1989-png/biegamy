exec(open('combos.py').read().split('def exercise')[0])
import select
def read():
    assert select.select([proc.stdout],[],[],8)[0]
    return json.loads(proc.stdout.readline())
def gate(phase,action):
    global proc,url
    proc=sp.Popen(['node',str(script),phase],stdin=sp.PIPE,stdout=sp.PIPE,env={'PATH':os.environ['PATH'],'NODE_NO_WARNINGS':'1'},text=True)
    try:
        url=read()
        assert url.startswith('http://127.0.0.1:')
        a=page()
        a.click('#settings summary')
        a.check('#consent')
        a.click('#talk')
        wait(a,'live.size===1')
        a.evaluate("say('Mój rower to Szafir.')")
        for _ in range(120):
            a.wait_for_timeout(50)
            if select.select([proc.stdout],[],[],0)[0]:break
        assert read()=='blocked'
        if 'lost' in action:a.context.set_offline(True)
        if 'stop' in action:a.click('#stop')
        if action=='profile':a.wait_for_timeout(150)
        if action=='profile':a.evaluate("()=>{const c=document.querySelector('#account');c.value='filip';c.dispatchEvent(new Event('change'))}")
        if action=='profile':a.wait_for_timeout(850)
        if action=='revoke':a.evaluate("()=>{const c=document.querySelector('#consent');c.checked=false;c.dispatchEvent(new Event('change'))}")
        if action=='interrupt':a.click('#talk')
        if action in ['stop','revoke','interrupt','profile']:
            wait(a,'seen.includes("'+('state:filip' if action=='profile' else action+':kasia')+'")')
        a.wait_for_timeout(350)
        print('release',file=proc.stdin,flush=True)
        if action!='profile':wait(a,'seen.includes("ask:kasia")')
        a.wait_for_timeout(350)
        a.context.set_offline(False)
        a.wait_for_timeout(500)
        x=a.evaluate('snapshot()')
        print('probe',file=proc.stdin,flush=True)
        out=read()
        ok=out['calls']==int(phase=='model') and not out['history'] and (action!='profile' or x['account']=='filip') and not x['spoken'] and not x['reply'] and x['mic']==int(action=='interrupt')
        return dict(phase=phase,action=action,x=x,**out,ok=ok)
    finally:
        proc.terminate();proc.wait()
        for context in b.contexts:context.close()
src=(here.parent/'check146/iv/race.mjs').read_text()
src=src.replace("import {widok} from './wieslaw-lab/one-button/serwer.mjs'","""import {widok} from './wieslaw-lab/wieslaw-4/serwer.mjs'
import {dusza} from './wieslaw-lab/dusza/umysl.mjs'
import {zrodloSyntetyczne} from './wieslaw-lab/rdzen/dane.mjs'
import {portySportsBrain} from './wieslaw-lab/sports-brain/most.mjs'""").replace("const app=lab({path:", "const source=zrodloSyntetyczne(),{ports}=portySportsBrain(source);const app=lab({source,ports,soul:dusza({konfiguracja:'dluga'}),path:").replace("extra:widok(),index:'/rozmowa.html'","extra:widok().pliki,index:widok().index").replace("account='filip'","account='kasia'").replace('./wieslaw-lab/',bundle.parent.as_uri()+'/')
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    script=Path(tmp)/'test.mjs';script.write_text(src)
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for n in range(3):
        for phase in ['reader','model']:
            for action in sys.argv[2:] or ['lost-stop','lost','stop','profile','revoke','interrupt']:
                try:print(json.dumps(dict(n=n,**gate(phase,action))),flush=True)
                except Exception as e:print(json.dumps(dict(n=n,phase=phase,action=action,error=repr(e)[:150])),flush=True)
    b.close()
