"""Existing One Button page with synthetic browser API events, never physical audio."""
from playwright.sync_api import sync_playwright
import subprocess as sp,sys
proc=sp.Popen(['node','offline.mjs'],cwd=sys.argv[1],stdout=sp.PIPE,text=True)
try:
    url=proc.stdout.readline().split()[0]
    assert url=='http://127.0.0.1:18146'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        p=b.new_page()
        requests=[];errors=[]
        p.on('request',lambda r:requests.append(r.url))
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(4000)
        p.add_init_script("""()=>{
          window.talk=[]
          window.live=new Set()
          window.SpeechRecognition=class extends EventTarget{
            static async available(){return 'available'}
            get processLocally(){return this.local}
            set processLocally(x){this.local=x}
            start(){if(!this.local)throw Error('online');live.add(this);this.dispatchEvent(new Event('audiostart'))}
            abort(){live.delete(this)}
            stop(){live.delete(this)}
          }
          navigator.permissions.query=async()=>({state:'granted'})
          Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(u){talk.push(u)},getVoices(){return [{lang:'pl-PL',name:'test',localService:true}]},addEventListener(){}}})
          window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
        }""".replace('()=>{','(()=>{',1)+')()')
        p.goto(url)
        def wait(expr):
            for i in range(120):
                if p.evaluate(expr):return
                p.wait_for_timeout(50)
            raise AssertionError((expr,errors,p.locator("#stan").inner_text()))
        wait("document.querySelector('#tryb').textContent.includes('Tryb:')")
        def start():
            p.click('#rozmowa')
            wait("live.size===1")
        def speak():
            p.evaluate("""()=>{let x=[{transcript:'Cześć Wiechu',confidence:.9}];x.isFinal=true;[...live][0].onresult({results:[x]})}""")
            wait("talk.length>0")
        start();speak()
        assert p.evaluate('live.size')==0
        p.evaluate("talk.at(-1).onerror({error:'interrupted'})")
        wait("document.body.dataset.stan==='wstrzymana'")
        print('PASS C1 interrupted')
        p.wait_for_timeout(400)
        p.evaluate("document.getElementById('sluchawki').click();talk.length=0")
        start();speak()
        assert p.evaluate('live.size')==1
        p.evaluate("""()=>{let x=[{transcript:'Dobra, wystarczy',confidence:.8}];x.isFinal=true;[...live][0].onresult({results:[x]})}""")
        wait("talk.at(-1).text==='Jasne.'")
        print('PASS C2 headphones interrupt')
        p.evaluate("navigator.mediaDevices.dispatchEvent(new Event('devicechange'))")
        assert p.evaluate("live.size===0&&!document.getElementById('sluchawki').checked")
        print('PASS C3 devicechange')
        p.wait_for_timeout(400);start()
        p.context.set_offline(True)
        p.click('#stop')
        wait("live.size===0&&document.body.dataset.stan==='wstrzymana'")
        print('PASS C4 STOP offline, no device ACK')
        assert not errors,errors
        assert all(r.startswith(url+'/') for r in requests)
        print('Chromium',b.version,'external page requests: 0')
        b.close()
finally:
    proc.terminate();proc.wait()
