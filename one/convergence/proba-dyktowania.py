"""Lokalny moduł One, symulowane zdarzenia Chrome. Bez dostępu do mikrofonu."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
one = Path(__file__).resolve().parents[1]
def route(r):
    name = r.request.url.split('/')[-1]
    if name in ('mowa.mjs','wymowa.mjs','glos.mjs'):
        return r.fulfill(path=one/name, content_type='text/javascript')
    if not name:
        return r.fulfill(content_type='text/html',body='<div class="cz-pisz"><div id="miejsce"><button id="mic"></button></div><input maxlength="1000"><button id="send"></button></div><div id="opcje"></div><div id="chat"></div>')
    r.abort()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
    p=b.new_page()
    p.route('**/*',route)
    p.goto('http://127.0.0.1:3210/')
    p.evaluate("""async()=>{
      const {zamontuj}=await import('/mowa.mjs')
      window.n=0;window.stops=0
      window.SpeechRecognition=class {
        static async available(){return 'available'}
        get processLocally(){return this.l}
        set processLocally(v){this.l=v}
        start(){if(this.l)window.rec=this}
        abort(){}
      }
      navigator.mediaDevices.getUserMedia=async()=>{
        const t={stop(){stops++}}
        return {getTracks:()=>[t],getAudioTracks:()=>[t]}
      }
      send.onclick=()=>n++
      zamontuj({miejsce,pole:document.querySelector('input'),rozmowa:chat,signal:new AbortController().signal,mikrofon:mic,opcje,ustawStan:t=>window.info=t})
    }""")
    for i,typ in enumerate(['cisza','szkic','odmowa','pełne'],1):
        p.click('#mic',timeout=3000)
        p.wait_for_function('!!window.rec',timeout=2000)
        value,info,n,stops=p.evaluate("""typ=>{
          const r=window.rec;window.rec=null
          if(typ==='odmowa')r.onerror({error:'not-allowed'})
          if(['szkic','pełne'].includes(typ))r.onresult({results:[{0:{transcript:'Co dziś?'},isFinal:typ==='pełne'}]})
          r.onend()
          return [document.querySelector('input').value,info,n,stops]
        }""",typ)
        print(typ,value,info,n,stops)
        assert stops==i and n==int(typ=='pełne')
        if typ=='cisza':assert 'Nie rozpoznano' in info
        if typ=='szkic':assert value=='Co dziś?' and 'Sprawdź' in info
        if typ=='odmowa':assert 'odmówił' in info
        p.fill('input','')
    b.close()
