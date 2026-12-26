"""Próba renderera poza pętlą odtwarzania. Krok symulowany, odstępy wysłania mierzone.
BM_CHROMIUM=... python3 one/world/qa/ogony.py katalog-paczki-demo katalog-wyników Potato Low ...
"""
import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

INIT = """async ()=>{
 const [{krajobraz},{gra,kadr},{szlaki}]=await Promise.all(['swiat','gra','trasy'].map(n=>import('/world/'+n+'.mjs')))
 const c=document.querySelector('canvas')
 document.body.replaceChildren(c)
 const gl=c.getContext('webgl2')
 const renderer=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 const now=()=>performance.now()
 let kompilacje=0,ms=0
 for(const k of ['compileShader','linkProgram']){
   const fn=gl[k]
   gl[k]=function(...args){
     const t=now(),v=fn.apply(this,args)
     kompilacje++;ms+=now()-t
     return v
   }
 }
 let v,g,ujecie=0
 const czekaj=async()=>{do{await new Promise(requestAnimationFrame)}while(!v.gotowa())}
 window.trasa=(i,q,tryb='rower',pora='dzien',kamera='Pościg')=>{
   if(v)v=v.wybierz(szlaki[i].id)
   else v=krajobraz(c,{galeria:true})
   v.jakosc(q)
   v.pora(pora)
   v.opcje.kamera=kamera
   g=gra(tryb)
   g.akcja('start')
   ujecie++
 }
 window.kadrPI=async(dt,speed,n=1)=>{
   for(let j=0;j<n;j++)g.krok(dt,speed)
   v.rysuj(kadr(g,'klub',ujecie),dt)
   await czekaj()
   return v.info()
 }
 window.pomiarPI=async([q,n])=>{
   const start=now(),wyniki=[]
   trasa(0,q)
   await kadrPI(.01,0)
   const startMs=now()-start,kompilacjeStart=kompilacje
   kompilacje=ms=0
   performance.clearResourceTimings()
   let t=now()
   for(let i=0;i<6;i++)for(let j=0;j<n;j++){
     let brama=0,zmiana=0,ladowanie=0
     if(!j&&i){
       const a=now()
       trasa(i,q)
       brama=now()-a
     }
     if(j===Math.floor(n*.75)&&i<5){
       const a=now()
       v.przygotuj(szlaki[i+1].id)
       ladowanie=now()-a
     }
     if(j===30||j===50){
       const a=now()
       c.style.width=(j===30?'94%':'100%')
       v.rozmiar()
       zmiana=now()-a
     }
     g.krok(.5,1600/n)
     v.rysuj(kadr(g,'klub',ujecie),.5)
     const koniec=now(),info=v.info()
     if(info.profil!==q)throw Error('Profil '+info.profil)
     wyniki.push({i,j,dt:koniec-t,koniec,brama,zmiana,ladowanie,kompilacje,ms,heap:performance.memory.usedJSHeapSize,...info})
     kompilacje=ms=0
     t=koniec
     await czekaj()
   }
   return {renderer,q,startMs,kompilacjeStart,zasoby:performance.getEntriesByType('resource').length,wyniki}
 }
 return renderer
}"""


def strona(b, url, w, h):
    p = b.new_page(viewport=dict(width=w, height=h))
    p.route('**/*', lambda r: r.fulfill(body='',content_type='text/javascript') if r.request.url==url+'/world/start.mjs' else r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.goto(url+'/world/index.html')
    print(p.evaluate(INIT), flush=True)
    return p


def wykonaj(katalog, folder, profile):
    folder.mkdir(exist_ok=True, parents=True)
    s=subprocess.Popen(['node','demo.mjs'],cwd=katalog,stdout=subprocess.PIPE,text=True)
    try:
        url=s.stdout.readline().strip().split('/world/')[0]
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'),args=['--enable-precise-memory-info'])
            for q in profile:
                p=strona(b,url,448,252)
                sesja=p.context.new_cdp_session(p)
                pauzy=[]
                def zbierz(msg):
                    for e in msg['value']:
                        if e['name'] in ('MajorGC','MinorGC') and 'dur' in e:
                            pauzy.append([e['name'],e['ts']/1000,e['dur']/1000])
                sesja.on('Tracing.dataCollected',zbierz)
                sesja.send('Performance.enable')
                poczatek=dict((x['name'],x['value']) for x in sesja.send('Performance.getMetrics')['metrics'])['NavigationStart']
                sesja.send('Tracing.start',dict(categories='devtools.timeline',transferMode='ReportEvents'))
                dane=p.evaluate('a=>pomiarPI(a)',[q,int(os.environ.get('KLATEK','180'))])
                koniec=[]
                sesja.on('Tracing.tracingComplete',lambda e:koniec.append(True))
                sesja.send('Tracing.end')
                for _ in range(200):
                    if koniec:break
                    p.wait_for_timeout(50)
                assert koniec
                dane['gc']=[[k,t-poczatek*1000,d] for k,t,d in pauzy]
                dane['browser']=b.version
                (folder/(q+'.json')).write_text(json.dumps(dane))
                print(q,len(dane['wyniki']),dane['wyniki'][-1]['koniec'],len(pauzy),flush=True)
                p.close()
            b.close()
    finally:
        s.terminate()
        s.wait()


if __name__=='__main__':
    wykonaj(sys.argv[1], Path(sys.argv[2]), sys.argv[3:])
