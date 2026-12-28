"""Profil procesów Chromium. Sztuczna sylwetka canvas bez strumienia urządzenia."""
import subprocess,os,json,time,psutil
from pathlib import Path
from playwright.sync_api import sync_playwright
proc=subprocess.Popen(['node',str(Path(__file__).with_name('serwer.mjs'))],stdout=subprocess.PIPE,text=True)
def zasoby():
 a=[p for p in psutil.Process().children(recursive=True) if p.name()=='chromium']
 return sum(sum(p.cpu_times()[:2]) for p in a),round(sum(p.memory_info().rss for p in a)/1048576)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  p=b.new_page(viewport=dict(width=1366,height=768))
  p.goto(proc.stdout.readline().strip())
  p.wait_for_timeout(700)
  print(json.dumps({'poczatek':zasoby()[1]}))
  p.evaluate("""async()=>{
   const [{model,rysuj,punkty},{pokaz},{profile,regulator}]=await Promise.all(['/obraz.mjs','/ruch.mjs','/lab.mjs'].map(x=>import(x)))
   const det=await model(),c=document.createElement('canvas'),out=document.createElement('canvas'),src=document.createElement('canvas')
   for(const a of [out,src]){a.width=640;a.height=600}
   const d=c.getContext('2d')
   det.detectForVideo(src,performance.now())
   window.proba=async ([n,szkielet,czas])=>{
    const [w,h,hz,limit]=profile[n],r=regulator(hz)
    c.width=w;c.height=h
    const start=performance.now(),czasy=[],klatki=[]
    let pomiar=-Infinity,ostatni=start,detekcje=0
    document.querySelector('#profil').value=n
    while(performance.now()-start<czas){
     await new Promise(requestAnimationFrame)
     const t=performance.now()
     if(t-ostatni<1000/limit-1)continue
     klatki.push(t-ostatni);ostatni=t
     if(t-pomiar>=1000/r.hz-2){
      pomiar=t
      rysuj(src,pokaz(2,(t-start)/2500),{trener:true})
      d.fillStyle='#cacaca';d.fillRect(0,0,w,h);d.drawImage(src,0,0,w,h)
      const a=performance.now(),wynik=det.detectForVideo(c,a),dt=performance.now()-a
      czasy.push(dt);r.dodaj(dt,t)
      if(wynik.landmarks.length===1)detekcje++
     }
     rysuj(out,pokaz(2,(t-start)/2500),{szkielet,trener:true})
    }
    const s=(performance.now()-start)/1000
    const q=(a,v)=>a.sort((x,y)=>x-y)[Math.ceil(a.length*v)-1]
    return {n,w,h,hz,limit,szkielet,s,ui:klatki.length/s,analiza:czasy.length/s,detekcje,proby:czasy.length,koniec:r.hz,p50:q(czasy,.5),p95:q(czasy,.95),ui99:q(klatki,.99),heap:performance.memory.usedJSHeapSize}
   }
   window.nazwy=Object.keys(profile)
  }""")
  for n in p.evaluate('nazwy')+['Intel UHD 605']:
   for sk in [True,False]:
    a=zasoby();start=time.monotonic()
    v=p.evaluate('v=>proba(v)',[n,sk,10000])
    c=zasoby();v.update(rdzenie=(c[0]-a[0])/(time.monotonic()-start),rss=c[1])
    print(json.dumps(v))
  b.close()
finally:
 proc.terminate()
