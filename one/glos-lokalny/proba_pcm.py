"""Próba mostu na syntetycznym strumieniu Web Audio, bez prawdziwego wejścia."""
from proba import route,here
from egzamin import audio
from playwright.sync_api import sync_playwright
import sys,os,base64,json,subprocess
from time import perf_counter

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    p=browser.new_page()
    p.route('**/*',route)
    p.goto('http://127.0.0.1/')
    with subprocess.Popen([sys.executable,'-u',str(here/'rozpoznaj.py'),sys.argv[1]],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as child:
        def cmd(op,data=''):
            child.stdin.write(json.dumps(dict(op=op,data=data))+'\n')
            child.stdin.flush()
            return json.loads(child.stdout.readline())
        cmd('cancel')
        p.expose_function('pcmLab',cmd)
        p.evaluate("""async()=>{
          const {lokalnyVosk}=await import('/vosk.mjs')
          const port={zakres:'lokalny-proces',ready:async()=>true,open:()=>({
            start:()=>pcmLab('start'),end:()=>pcmLab('end'),cancel:()=>pcmLab('cancel'),
            accept:b=>pcmLab('pcm',btoa(String.fromCharCode(...new Uint8Array(b.buffer))))
          })}
          window.Engine=lokalnyVosk(port)
        }""")
        for text in ['przerwa powinna trwać trzydzieści sekund','zróbmy jedenaście spokojnych oddechów']:
            raw=audio(text,170,False)
            t=perf_counter()
            result=p.evaluate("""async b64=>{
              const ctx=new AudioContext({sampleRate:16000})
              await ctx.resume()
              const dest=ctx.createMediaStreamDestination(),s=ctx.createBufferSource()
              const words=new Int16Array(Uint8Array.from(atob(b64),x=>x.charCodeAt(0)).buffer)
              s.buffer=ctx.createBuffer(1,words.length,16000)
              s.buffer.copyToChannel(Float32Array.from(words,x=>x/32768),0)
              s.connect(dest)
              const r=new Engine(),track=dest.stream.getAudioTracks()[0]
              r.lang='pl-PL';r.processLocally=true
              let partials=0,final='',timer
              const status=await new Promise(resolve=>{
                r.onresult=e=>{const a=e.results[0];if(a.isFinal)final=a[0].transcript;else partials++}
                r.onend=()=>resolve('end')
                r.onerror=e=>resolve(e.error)
                r.onstart=()=>s.start(ctx.currentTime+0.15)
                timer=setTimeout(()=>resolve('timeout'),17000)
                r.start(track)
              })
              clearTimeout(timer);r.abort();track.stop();await ctx.close()
              return {partials,final,status,track:track.readyState}
            }""",base64.b64encode(raw).decode())
            print(text,result,round(perf_counter()-t,2),flush=True)
            assert result['status']=='end' and result['final'] and result['track']=='ended'
    browser.close()
