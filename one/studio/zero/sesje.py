"""QA w czasie ściennym. Wyłącznie lokalny symulator Centrum i HOME bez kamery."""
import json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import psutil
from playwright.sync_api import sync_playwright

probe="""
const pending=new Map(),add=requestAnimationFrame,drop=cancelAnimationFrame
let stops=[],frames=0,last=0,peak=0,ts=0,count=0,lag=[],gap=[],maxLoops=0
window.requestAnimationFrame=f=>{
 const id=add(t=>{
  pending.delete(id)
  if(f.name==='pulsWorld'||f.name==='klatka'){
   frames++
   if(last)peak=Math.max(peak,t-last)
   last=t
  }
  f(t)
 })
 if(f.name==='pulsWorld'||f.name==='klatka')pending.set(id,1)
 maxLoops=Math.max(maxLoops,pending.size)
 return id
}
window.cancelAnimationFrame=id=>{pending.delete(id);drop(id)}
window.EventSource=class extends EventSource{
 constructor(...args){
  super(...args)
  this.addEventListener('message',e=>{
   const n=JSON.parse(e.data)[1]
   if(ts)gap.push(n-ts)
   ts=n;count++
   lag.push(+(performance.timeOrigin+performance.now()-n).toFixed(2))
  })
 }
}
window.initProbe=()=>{
         if(!window.observer){
          window.observer=new MutationObserver(()=>{
           if(!q('start').disabled&&q('start').textContent==='Wznów')
            stops.push([performance.timeOrigin+performance.now(),ts,q('komunikat').textContent])
          })
          window.observer.observe(q('komunikat'),{childList:true})
         }
         last=ts=0
}
window.stats=()=>{
 const a={stops,frames,peak,loops:pending.size,maxLoops,count,lag,gap}
 stops=[];frames=peak=count=maxLoops=0;lag=[];gap=[]
 return a
}
window.q=n=>document.querySelector('#wynik').nextElementSibling.shadowRoot.getElementById(n)
"""
def log(**args):
    print(json.dumps(args,ensure_ascii=False),flush=True)

def metrics(c):
    m={x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
    procs=[p for p in psutil.Process().children(recursive=True) if p.is_running() and 'chrom' in p.name()]
    rss=uss=0
    for p in procs:
        try:
            a=p.memory_full_info()
            rss+=a.rss
            uss+=a.uss
        except psutil.Error:pass
    return dict(heap=round(m['JSHeapUsedSize']/1048576,2),nodes=m['Nodes'],listeners=m['JSEventListeners'],docs=m['Documents'],rss=round(rss/1048576,1),uss=round(uss/1048576,1))

def test(pw,url,hz,cel,ile,lustro):
    b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'),args=['--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':1366,'height':768})
    ctx.add_init_script(probe)
    for i in range(ile):
        t=time.monotonic()
        if lustro or not i:
            p=ctx.new_page()
            p.on('pageerror',lambda e:log(error=str(e)))
            c=ctx.new_cdp_session(p)
            c.send('Performance.enable')
            p.goto(url)
        if lustro:
            if not i:p.locator('#szybki button').first.click()
            p.locator('#sygnal').wait_for()
            p.wait_for_timeout(500)
            log(n=i,open=time.monotonic()-t,**metrics(c),**p.evaluate('stats()'))
            p.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
            p.wait_for_timeout(250)
            a=p.evaluate('stats()')
            p.close()
            log(n=i,closed=len(ctx.pages),**a)
            assert not a['loops'] and not ctx.pages
            continue
        p.locator('#panel summary').click()
        p.locator('#panel #start').wait_for()
        p.evaluate("""hz=>{
         initProbe()
         q('hz').value=hz;q('hz').dispatchEvent(new Event('change'))
         q('ciagly').checked=true;q('tempo').value='8';q('dodaj').click()
         q('start').click();q('world').scrollIntoView()
        }""",hz)
        p.wait_for_timeout(2400 if cel>=10 else 850)
        p.evaluate("q('start').click()")
        start=time.monotonic()
        ruch=False
        while True:
            p.wait_for_timeout(5000 if cel>=10 else 300)
            a=p.evaluate("""()=>({m:q('licznik').textContent,msg:q('komunikat').textContent,
             ready:!q('start').disabled,...stats()})""")
            dt=time.monotonic()-start
            s=float(re.search(r'([\d.]+) s ·',a['m'])[1])
            if s and not ruch:
                log(n=i,first=time.monotonic()-t)
                ruch=True
            log(n=i,wall=round(dt,3),**a,**metrics(c))
            if s>=cel and dt>=cel:break
            if dt>cel*1.2+40:raise RuntimeError('brak postępu')
            if a['ready']:
                log(resume=a['msg'])
                p.evaluate("q('start').click()")
        end=time.monotonic()
        p.evaluate("q('koniec').click();q('czysc').click();q('panel').open=false")
        close=time.monotonic()-end
        p.wait_for_timeout(400)
        p.evaluate('stats()')
        p.wait_for_timeout(1200 if cel>=10 else 450)
        c.send('HeapProfiler.collectGarbage')
        a=p.evaluate('stats()')
        log(n=i,closed=close,**metrics(c),**a)
        assert not a['frames'] and not a['count'] and not a['loops']
    b.close()

if __name__=='__main__':
    hz,cel,ile=sys.argv[1:]
    lustro=hz=='home'
    host="""import {centrum} from './one/delivery/centrum.mjs'
    const profil=process.env.TEST_ZERO
    const c=await centrum({profil,root:profil,start:()=>{},refs:async()=>[]})
    console.log(c.adres)"""
    with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
        proc=subprocess.Popen(['node',str(Path(__file__).resolve().parents[2]/'mirror/serwer.mjs')] if lustro else ['node','--input-type=module','-e',host],
            env=dict(os.environ,TEST_ZERO=d),cwd=os.environ['BM_CENTRUM'],stdout=subprocess.PIPE,text=True)
        try:test(pw,proc.stdout.readline().strip(),hz,int(cel),int(ile),lustro)
        finally:proc.terminate();proc.wait()
