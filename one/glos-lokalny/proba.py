"""Próby stanów czatu. Tylko atrapy zdarzeń STT/TTS, bez sprzętu i bez usług."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
html="""<meta charset=utf-8><div class=cz-pisz><textarea maxlength=1000></textarea><button id=send>Wyślij</button><div id=slot><button id=mic></button></div><div id=settings></div></div><div id=dialog><span></span></div>"""
def route(r):
    f=r.request.url.split('/')[-1]
    if not f:return r.fulfill(content_type='text/html',body=html)
    if f=='glos-telefon.mjs':return r.fulfill(content_type='text/javascript',body=(here.parent/'alpha/mobile/glos-telefon.mjs').read_text())
    if f in ('mowa.mjs','wymowa.mjs','glos.mjs','vosk.mjs'):
        return r.fulfill(content_type='text/javascript',body=((here if f=='vosk.mjs' else here.parent)/f).read_text())
    r.abort()

mount="""async origin=>{
 const m=await import('/mowa.mjs')
 window.pole=document.querySelector('textarea')
 window.ctrl=new AbortController()
 window.state=''
 window.events=[]
 document.addEventListener('one-glos',e=>events.push(e.detail.faza))
 const active=origin?(await import('/glos-telefon.mjs')).zatwierdzonyTelefon(origin):m.adapterPL()
 window.adapter=await active.zamontuj({miejsce:slot,pole,rozmowa:dialog,
   signal:ctrl.signal,mikrofon:mic,opcje:settings,ustawStan:t=>window.state=t,bezposrednio:true})
 window.sent=[]
 send.onclick=()=>{
  sent.push(pole.value)
  pole.value=''
  const answer=adapter.pytanie()
  answer({tresc:'Dzisiaj pobiegnij pięć kilometrów.'})
  answer({tresc:'Powtórne wywołanie'})
 }
 window.press=text=>[...settings.querySelectorAll('button')].find(x=>x.textContent.startsWith(text)).click()
 await new Promise(r=>setTimeout(r,20))
}"""

def run():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        p=browser.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.route('**/*',route)
        p.add_init_script(path=str(here/'atrapy.js'))
        q=p.evaluate
        def enter(host='http://127.0.0.1',origin=None):
            p.goto(host+'/')
            q(mount,origin)
        enter()
        assert q('!mic.disabled')
        q("press('Odśwież listę')")
        p.locator('select').first.select_option('test')
        q("mic.click()")
        assert q("lab.opts.audio.deviceId.exact==='test'")
        q("lab.stt.part('mam')")
        assert q("pole.readOnly&&pole.value==='mam'")
        q("lab.stt.part('mam biec',true);lab.stt.onspeechend();lab.stt.onend()")
        assert q("!pole.readOnly&&pole.value==='mam biec'&&!sent.length&&!lab.tracks")
        p.locator('textarea').fill('mam biec jutro?')
        q("send.click()")
        assert q("sent.length===1&&sent[0]==='mam biec jutro?'&&!lab.reads")
        q("mic.click()")
        q("lab.stt.part('fragment');mic.click()")
        assert q("pole.value==='fragment'&&!pole.readOnly&&sent.length===1&&!lab.tracks")
        enter()
        for i in range(20):
            q("press('Rozpocznij rozmowę')")
            for j in range(3):
                assert q('lab.tracks===1')
                q("""n=>{
                  const r=lab.stt
                  r.part('Co mam w planie')
                  r.part('Co mam w planie na dzień '+n,true)
                  r.onspeechend();r.onend();r.part('echo',true)
                }""",j+1)
                assert q('[sent.length,lab.reads,lab.tracks,lab.echo,lab.voice]')==[3*i+j+1,3*i+j+1,0,0,'adam']
                if j==2:
                    q('mic.click();lab.u.onend()')
                    assert q('!speechSynthesis.speaking&&!lab.tracks')
                else:
                    q('lab.end()')
                    p.wait_for_function('lab.tracks===1',timeout=4000)
        assert q("['gotowy','nasluch','fragment','finalizacja','oczekiwanie','odpowiedz','synteza','stop'].every(f=>events.includes(f))"),q('events.slice(-18)')
        print('20 rozmów × 3 tury',q('[sent.length,lab.reads,lab.echo,lab.tracks]'))
        enter()
        for code in ['aborted','no-speech','network','not-allowed','service-not-allowed','language-not-supported','audio-capture']:
            q('mic.click()')
            q("code=>{lab.stt.onerror({error:code});lab.stt.onend()}",code)
            assert q("!lab.tracks&&!sent.length&&state.length>8"),code
            print(code,q('state'))
        enter()
        for error in ['NotAllowedError','NotFoundError','NotReadableError','OverconstrainedError']:
            q("e=>{lab.error=e;mic.click()}",error)
            assert q("!lab.tracks&&!sent.length&&['blad','uprawnienie'].includes(events.at(-1))"),error
            print(error,q('state'))
        enter()
        q("lab.hold=true;mic.click()")
        q('mic.click();lab.release()')
        assert q('!lab.tracks&&!lab.started')
        q("lab.hold=false;mic.click()")
        q("lab.stt.onend()")
        assert q('!lab.tracks&&!sent.length')
        q("press('Rozpocznij rozmowę')")
        q("dispatchEvent(new Event('offline'))")
        assert q('!lab.tracks&&!sent.length')
        q('mic.click()')
        q("Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))")
        assert q('!lab.tracks&&!sent.length')
        enter()
        q('mic.click()')
        q('ctrl.abort()')
        assert q('!lab.tracks&&!sent.length')
        enter()
        q("mic.click()")
        q("lab.stt.part('pytanie bez speechend',true)")
        p.wait_for_function('!lab.tracks',timeout=3000)
        assert q("pole.value==='pytanie bez speechend'&&!sent.length")
        enter()
        q("mic.click()")
        q("lab.stt.part('zostaw tekst');lab.stt.onerror({error:'aborted'})")
        assert q("pole.value==='zostaw tekst'&&!sent.length&&!lab.tracks")
        enter()
        q("lab.pack='downloadable';dispatchEvent(new Event('focus'))")
        assert q('mic.disabled&&!lab.requests')
        enter()
        q("speechSynthesis.getVoices=()=>[{lang:'pl',localService:false,name:'remote'}];speechSynthesis.dispatchEvent(new Event('voiceschanged'))")
        q("press('Rozpocznij rozmowę')")
        assert q("!lab.requests&&!lab.tracks&&!mic.disabled")
        p.goto('http://127.0.0.1/')
        q(mount.replace('m.adapterPL()',"""m.adapterPL({vosk:(await import('/vosk.mjs')).lokalnyVosk({
          zakres:'lokalny-proces',ready:async()=>false,open(){throw Error('brak modelu')}
        })})"""),None)
        p.locator('select:has(option[value=vosk])').select_option('vosk')
        assert q("mic.disabled&&!lab.requests&&state.includes('Vosk')")
        print('brak speechend, aborted, ponowna kontrola profilu, brak głosu i brak modelu OK')
        enter('https://telefon.test')
        assert q('mic.disabled&&!lab.requests')
        enter('https://telefon.test','https://other.test')
        assert q('mic.disabled&&!lab.requests')
        enter('https://telefon.test','https://telefon.test')
        assert q('!mic.disabled&&!lab.requests')
        q("lab.pack='downloadable';press('Sprawdź pakiet')")
        assert q('mic.disabled')
        p.once('dialog',lambda a:a.accept())
        q("press('Pobierz polski')")
        assert q('!mic.disabled&&!lab.requests')
        q("lab.pack='unavailable';mic.click()")
        assert q('mic.disabled&&!lab.requests')
        assert not errors,errors
        print('OK · zdarzenia syntetyczne, bez mikrofonu')
        browser.close()
if __name__=='__main__':run()
