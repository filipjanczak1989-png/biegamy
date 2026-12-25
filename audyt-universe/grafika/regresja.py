from proba import run,ids,shot,out,metrics
import json,os
def test(p):
 results=[]
 for i,id in enumerate(ids):
    p.evaluate("([id,q])=>setRoute(id,q)",[id,os.getenv("PROFIL","Low")])
    row=p.evaluate("""async i=>{
      const g=gra(i%2?'rower':'trening')
      g.akcja('start')
      const porownanie=gra(g.s.tryb)
      porownanie.akcja('start')
      const czasy=[], s=g.s, pomiary=[]
      for(let j=0;j<200;j++){
        while(!view.gotowa())await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        g.krok(.5,8);porownanie.krok(.5,8)
        if(j===0)view.pora(i===4?'noc':'dzien')
        if(j===5)view.opcje.kamera='Blisko'
        if(j===18)view.opcje.kamera='Pościg'
        if(j===23)view.opcje.pogoda='Śnieg'
        if(j===48)view.opcje.pogoda='Pogodnie'
        if(j===150){
          const id=c.dataset.trasa
          view.przygotuj('stadion');view.przygotuj('iten');view.przygotuj('iten')
          if(id!==c.dataset.trasa)throw Error('Zmiana przed bramą')
        }
        view.rysuj(kadr(g,'klub'),.5)
        czasy.push(performance.now())
        if(j===99||j===198)pomiary.push(view.info())
        if(JSON.stringify(s)!==JSON.stringify(porownanie.s))throw Error('Zmiana stanu')
      }
      if(s.m!==800||s.bramy!==4||s.stan!=='koniec')throw Error('Niepełny sektor')
      return {czasy,s,pomiary,heap:performance.memory.usedJSHeapSize}
    }""",i)
    row.update(metrics(row.pop('czasy')),id=id)
    print(id,row['fps'],row['low'],row['p95'],flush=True)
    results.append(row)
    (out/'G9.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
 for id in ids[::-1]+ids:
    p.evaluate('id=>setRoute(id,"Potato")',id)
    p.evaluate("frame({m:6})")
 p.evaluate("""()=>{
    view.arena({moj:1,format:'sztafeta',tor:Array.from({length:60},(_,i)=>({nr:i+1,m:6+i,studio:i%2+1}))})
    view.opcje.ubior={gora:'kurtka',dol:'legginsy',numerStartowy:51,rower:'stal'}
 }""")
 shot(p,'G9-arena',m=6,cam='Dron')
 p.evaluate("""()=>{
   view.arena(null)
   const g=gra();g.akcja('start')
   view.rysuj(kadr(g,'klub'),0)
   g.krok(.1,2)
   view.rysuj(kadr(g,'klub'),.1)
   const k=view.info().tlumienie
   if(!(k>0&&k<1))throw Error('Kamera')
   const m=g.s.m
   g.krok(.501,2)
   if(g.s.stan!=='pauza'||g.s.m!==m)throw Error('500 ms')
   view.przygotuj('iten')
   view.zwolnij()
 }""")
run(test)
