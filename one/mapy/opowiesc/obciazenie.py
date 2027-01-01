from chromium import *
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=360,height=800),locale='en-US',reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack));p.goto(url)
 c=p.context.new_cdp_session(p)
 c.send('Performance.enable')
 c.send('Emulation.setCPUThrottlingRate',{'rate':4})
 print('Chromium',b.version,'CPU 4x · pomiar jednorazowy')
 def stats():
  c.send('HeapProfiler.collectGarbage')
  mem=c.send('Memory.getDOMCounters')
  return [mem['jsEventListeners'],mem['nodes'],round(c.send('Runtime.getHeapUsage')['usedSize']/1048576,2),round(next(v['value'] for v in c.send('Performance.getMetrics')['metrics'] if v['name']=='TaskDuration'),3)]
 p.click('#zamknij')
 p.evaluate("""async()=>{
  const {proba}=await import('./scenariusze.mjs'),{otworz}=await import('./widok.mjs'),{indeks}=await import('./os.mjs')
  const root=document.querySelector('#wynik')
  window.test={proba,otworz,indeks,root}
 }""")
 print('Nasłuchy, węzły, sterta MiB, czas zadań s',stats())
 for n in [3000,5000,10000,21097.5,42195,100000,115200,345600]:
  wynik=p.evaluate("""async m=>{
    const {proba,otworz,indeks,root}=window.test
    const {raw,ref}=proba(2,m)
    const klatka=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const now=()=>performance.now()
    const a=now()
    const idx=indeks(raw,ref)
    const b=now()
    const z=otworz(root,raw,ref,{aktywny:()=>({...ref,dostep:true})})
    await klatka()
    const c=now()
    z.wybierz('km-2')
    const d=now()
    await klatka()
    const e=now()
    root.querySelector('.widoki nav:nth-of-type(2) button').click()
    await klatka()
    const f=now()
    let prev=f,count=0,frames=0
    const canvas=root.querySelector('.plot canvas')
    let old=canvas.dataset.i
    while(now()-f<1100){await new Promise(r=>requestAnimationFrame(r));frames++;if(old!==canvas.dataset.i){count++;old=canvas.dataset.i}}
    if(!z.stan().gra)throw Error('brak powtórki')
    const g=now()
    z.zamknij()
    return {m,n:idx.l.length,index:b-a,open:c-b,select:d-c,paint:e-d,replay:f-e,rafPerSecond:frames*1000/(g-f),changesPerSecond:count*1000/(g-f)}
  }""",n)
  p.wait_for_timeout(200)
  print(json.dumps(wynik),stats(),flush=True)
 print('Zmiany',p.evaluate("""async()=>{
  const {proba,otworz,root}=window.test
  const {ref,raw}=proba(2)
  let deltaT=0,deltaM=0
  const a=performance.now()
  for(let k=0;k<20;k++){
   let active={...ref,dostep:true,wieslaw:true}
   const z=otworz(root,raw,ref,{aktywny:()=>active})
   for(let j=0;j<50;j++){
    const n=j%10
    z.wybierz('km-'+(n+1))
    const {i,t,d}=z.stan()
    if(![...root.querySelectorAll('.plot canvas,.mapa-trasy')].every(c=>+c.dataset.i===i))throw Error('różne próbki')
    deltaT=Math.max(deltaT,Math.abs(t-250*n));deltaM=Math.max(deltaM,Math.abs(d-1000*n))
   }
   const key=['konto','sesja','wersja','trening','zrodlo','dostep'][k%6]
   active[key]=key==='dostep'?false:'zmiana'
   if(z.sprawdz()||root.querySelector('canvas'))throw Error('nie wyczyszczono')
   root.replaceChildren()
   await new Promise(r=>requestAnimationFrame(r))
  }
  return {count:1000,deltaT,deltaM,ms:performance.now()-a}
 }"""))
 p.wait_for_timeout(500);print('Po zamknięciu',stats())
 assert not errors,errors
