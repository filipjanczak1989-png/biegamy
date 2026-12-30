"""Start the Windows entry module without flags, with a disposable profile on Linux."""
from pathlib import Path
import tempfile,subprocess as sp,sys,os,re,json
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
sha=sys.argv[1]
assert re.fullmatch('[a-f0-9]{40}',sha)
stub=(here.parent/'ui.py').read_text().split('stub="""')[1].split('"""')[0]
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    with sp.Popen(['git','archive',sha,'one','js','wieslaw-lab'],cwd=here.parents[4],stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    proc=sp.Popen(['node','wieslaw-lab/one-button-3/serwer.mjs'],cwd=tmp,env={'PATH':os.environ['PATH'],'LOCALAPPDATA':tmp},stdout=sp.PIPE,text=True)
    try:
        url=proc.stdout.readline().split()[0]
        assert url.startswith('http://127.0.0.1:')
        b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
        print(sha,b.version,flush=True)
        for case in ['slow-stop','spoken-stop','offline-stop','tts-stop','devicechange','headphones']:
            p=b.new_page()
            p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
            p.add_init_script('window.slow='+json.dumps(case=='slow-stop')+';window.delay=false;'+stub)
            p.goto(url)
            def wait(expr):
                for _ in range(120):
                    if p.evaluate(expr):return
                    p.wait_for_timeout(50)
                raise AssertionError((case,expr,p.evaluate('[seen,document.body.dataset.stan]')))
            def say(text):
                p.evaluate("t=>{const x=[{transcript:t,confidence:.98}];x.isFinal=true;[...live][0].onresult({results:[x]})}",text)
            wait('seen.includes("state:filip")')
            assert not p.is_checked('#zgoda')
            if case=='headphones':
                p.click('#ustawienia summary')
                p.check('#sluchawki')
            p.click('#rozmowa')
            wait('!!window.unlock' if case=='slow-stop' else 'live.size===1')
            if case in ['tts-stop','devicechange','headphones']:
                say('Cześć Wiechu')
                wait('talk.length>0')
                assert p.evaluate('live.size')==int(case=='headphones')
            if case=='offline-stop':p.context.set_offline(True)
            if case=='spoken-stop':say('STOP')
            elif case in ['devicechange','headphones']:p.evaluate("navigator.mediaDevices.dispatchEvent(new Event('devicechange'))")
            else:p.click('#stop')
            if case=='slow-stop':p.evaluate('unlock("available")')
            p.evaluate('talk[0]?.onend();talk[0]?.onend()')
            p.wait_for_timeout(1000)
            obs=p.evaluate('''()=>({seen,mic:live.size,starts,playing,headphones:document.querySelector('#sluchawki').checked,state:document.body.dataset.stan,unconfirmed:/brak potwierdzenia/i.test(document.body.innerText)})''')
            print(case,json.dumps(obs),flush=True)
            assert not any(obs[k] for k in ['mic','playing','headphones'])
            assert obs['state'] in ('zakonczona','wstrzymana')
            if case=='slow-stop':assert obs['starts']==0
            if case not in ['devicechange','headphones']:assert obs['unconfirmed']
            p.close()
        b.close()
    finally:
        proc.terminate()
        proc.wait(timeout=4)
