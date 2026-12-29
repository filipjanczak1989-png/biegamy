"""120 tur i 30 prób awarii. Bez audio. Trzy procesy, dwa profile i trzy origin."""
from proba import route,here,mount
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import os,json

with TemporaryDirectory() as d,sync_playwright() as pw:
 for i,origin in enumerate(['http://127.0.0.1:8137','http://localhost:8238','https://telefon.test:8443']):
    b=pw.chromium.launch_persistent_context(d+('/A' if i<2 else '/B'),executable_path=os.getenv('BM_CHROMIUM'))
    p=b.pages[0];p.route('**/*',route);p.add_init_script(path=str(here/'atrapy.js'))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    q=p.evaluate
    def enter():
        p.goto(origin+'/')
        q(mount,origin if i==2 else None)
        assert q('!lab.requests&&!lab.tracks&&!mic.disabled')
    enter()
    q("mic.click()")
    q("lab.stt.stop=()=>{};lab.stt.part('fragment');lab.stt.onspeechend()")
    p.wait_for_function('!lab.tracks',timeout=6500)
    assert q("!pole.readOnly&&pole.value==='fragment'&&!sent.length")
    enter()
    q("""async()=>{
      for(let j=0;j<10;j++){
        press('Rozpocznij rozmowę')
        await new Promise(ok=>setTimeout(ok,15))
        if(lab.tracks!==1)throw Error('brak nasłuchu')
        const r=lab.stt
        if(j<7)r.onerror({error:['aborted','no-speech','audio-capture','network','not-allowed','service-not-allowed','language-not-supported'][j]})
        if(j===7)r.onend()
        if(j===8)mic.click()
        if(j===9)dispatchEvent(new Event('offline'))
        r.part('spóźniony fragment',true);r.onend()
        if(lab.tracks||sent.length||lab.reads)throw Error('awaria '+j)
      }
    }""")
    print(i,'awarie i anulowanie 10/10, utrata onend OK')
    enter()
    q("press('Rozpocznij rozmowę')")
    for j in range(40):
        if j%5==0 and j:q("press('Rozpocznij rozmowę')")
        p.wait_for_function('lab.tracks===1',timeout=4000)
        q("""n=>{
          const r=lab.stt
          r.part('Kiedy mam')
          r.part('Kiedy mam trening numer '+n,true)
          r.onspeechend();r.onend();r.part('echo',true);r.onend()
          if(sent.length!==n||lab.reads!==n||lab.echo||lab.tracks||!speechSynthesis.speaking)throw Error('tura '+n)
          const u=lab.u
          if(n%5===0)mic.click()
          lab.end();u.onend();u.onerror({error:'canceled'})
        }""",j+1)
        if j%5==4:
            p.wait_for_timeout(620)
            assert q('!lab.tracks&&!speechSynthesis.speaking')
    result=q('({wyslano:sent.length,unikalne:new Set(sent).size,odczyty:lab.reads,echo:lab.echo,otwarte:lab.tracks,starty:lab.started})')
    print(origin,json.dumps(result))
    assert list(result.values())==[40,40,40,0,0,40] and not errors
    b.close()
