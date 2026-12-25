"""Chromium, lokalne moduły U4, rzeczywiste kadry WebGL, wyłącznie symulacja."""
import subprocess,os,sys,json,statistics,math
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
out=Path(os.environ.get('WYNIKI',root))
out.mkdir(exist_ok=True,parents=True)
ids=['polska','iten','gory','morze','miasto','stadion']
host="""import {serwer} from './one/world/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit())"""
def run(test,w=960,h=540):
 with subprocess.Popen(['node','--input-type=module','-e',host],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as srv:
  url=srv.stdout.readline().strip()
  try:
   with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'] if os.getenv('BM_SOFT') else [])
    p=b.new_page(viewport=dict(width=w,height=h))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda e: errors.append(e.text[:600]) if e.type=='error' else None)
    p.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<body style="margin:0"><canvas style="width:100vw;height:100vh;display:block"></canvas>') if r.request.url==url+'/' else r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    if os.getenv('GALERIA'):p.add_init_script('window.galeria=true')
    p.goto(url)
    print(b.version,p.evaluate("""async()=>{
      const {krajobraz}=await import('./swiat.mjs')
      Object.assign(window,await import('./gra.mjs'))
      window.c=document.querySelector('canvas')
      window.view=krajobraz(c,{galeria:!!window.galeria})
      window.setRoute=(id,q='Low')=>{
        view.przygotuj(id);view=view.wybierz(id);view.jakosc(q);view.rozmiar()
      }
      window.frame=({m=5,mode='trening',cam='Pościg',day='wschod',kit='klub',extra={}}={})=>{
        const g=gra(mode);g.akcja('start')
        const v=mode==='rower'?6:3
        while(g.s.m<m)g.krok(Math.min(.25,(m-g.s.m)/v),v)
        view.pora(day)
        Object.assign(view.opcje||{},{kamera:cam},extra)
        view.rysuj(kadr(g,kit),0)
        return view.info()
      }
      const gl=c.getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }"""),flush=True)
    test(p)
    b.close()
    assert not errors,errors
  finally:srv.stdin.close()
def shot(p,name,**kw):
 info=p.evaluate('opts=>frame(opts)',kw)
 p.screenshot(path=out/(name+'.jpg'),quality=92)
 return info
def metrics(a):
 d=sorted(y-x for x,y in zip(a,a[1:]))
 return dict(n=len(a),fps=round(1000/statistics.median(d),2),low=round(1000/statistics.mean(d[-math.ceil(len(d)*.01):]),2),p95=round(d[math.ceil(len(d)*.95)-1],1))
def stage(p):
 tag=sys.argv[1]
 rows=[]
 for id in sys.argv[2:]:
  p.evaluate('id=>setRoute(id)',id)
  if tag=='G2':
   p.evaluate("view.jakosc('High')")
   shot(p,'G2-odbicie',cam='Panorama',day='wieczor')
   p.evaluate("view.jakosc('Low')")
  extra={'sezon':'Jesień'} if tag=='G4' else {}
  if tag=='G7':p.evaluate('view.arena({moj:1,tor:[{nr:2,m:11},{nr:3,m:16}]})')
  info=shot(p,tag+'-'+id,m=5,day='noc' if id=='miasto' and tag=='G6' else 'wschod',mode='rower' if tag=='G3' else 'trening',extra=extra)
  a=p.evaluate("""async()=>{
    const g=gra('trening');g.akcja('start')
    const times=[]
    for(let i=0;i<32;){
      await new Promise(requestAnimationFrame)
      if(!view.gotowa())continue
      g.krok(.1,3)
      const before=JSON.stringify(g.s)
      view.rysuj(kadr(g,'klub'),.1)
      if(before!==JSON.stringify(g.s))throw Error('Zmiana symulacji')
      if(i++>3)times.push(performance.now())
    }
    return times
  }""")
  rows.append(dict(id=id,**info,**metrics(a)))
  print(rows[-1],flush=True)
 (out/(tag+'.json')).write_text(json.dumps(rows,indent=2))
if __name__=='__main__':run(stage)
