"""Granice lokalnego widoku. Rejestr z prób, bez lokalizacji. Nie jest testem głosu ani serwera."""
from chromium import *
with sync_playwright() as pw:
 b=browser(pw)
 ctx=b.new_context(locale='en-US')
 pages=[ctx.new_page(),ctx.new_page()]
 for p in pages:
  p.add_init_script("""window.metryka={mic:0,speech:0,net:0}
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{metryka.mic++;throw Error()}
  if(window.speechSynthesis)window.speechSynthesis.speak=()=>{metryka.speech++}
  window.fetch=()=>{metryka.net++;throw Error()}""")
  p.goto(url)
 cases=['kontrola','przewijanie','następne pytanie','wybór 3–5 km','inna karta B','korekta i nowe pytanie','STOP offline','zmiana konta','zmiana trenera','zmiana klubu','usunięcie treningu','cofnięcie sportu','wyłączenie','zmiana A na B przed odpowiedzią','korekta przed odpowiedzią','zmiana źródła','deleteAll','brak zgody modelu','wznowienie po STOP','brak próbki bez obliczenia']
 for name in cases:
  p=pages[int(name=='inna karta B')]
  print(json.dumps(p.evaluate("""async nazwa=>{
   const {otworz}=await import('./widok.mjs'),{proba}=await import('./scenariusze.mjs')
   const dane=proba(3),host=document.createElement('div')
   const raw=dane.raw,przed=JSON.stringify(raw)
   document.body.append(host)
   const ref={...dane.ref,trening:nazwa==='inna karta B'?'B':'A',wersja:nazwa==='korekta i nowe pytanie'?'2':'1',organizacja:'O',relacja:'T',rewizjaZgody:'1'}
   const stan={...ref,dostep:true,wieslaw:true,zgodaAnaliza:nazwa!=='brak zgody modelu'}
   const calls=[]
   let koniec
   const ctl=new AbortController()
   const ui=otworz(host,raw,ref,{signal:ctl.signal,aktywny:()=>stan,zapytaj:(txt,q)=>new Promise(resolve=>{calls.push(q);koniec=()=>resolve('REZULTAT')})})
   let brak=false
   try{
    if(nazwa==='brak próbki bez obliczenia')ui.czas(50000)
    else if(nazwa==='wybór 3–5 km')ui.czas(750,1250)
    else ui.czas(nazwa==='inna karta B'?900:2220)
   }catch{brak=true}
   if(nazwa==='następne pytanie')ui.czas(300)
   const z=ui.stan().z,button=host.querySelector('aside > button')
   if(!brak)button?.click()
   if(nazwa==='przewijanie')ui.kursor(300)
   if(nazwa==='zmiana konta')stan.konto='inny'
   if(nazwa==='zmiana trenera')stan.relacja='inny'
   if(nazwa==='zmiana klubu')stan.organizacja='inna'
   if(nazwa==='usunięcie treningu')stan.usuniety=true
   if(nazwa==='cofnięcie sportu')stan.rewizjaZgody='2'
   if(nazwa==='wyłączenie')stan.wieslaw=false
   if(nazwa==='zmiana A na B przed odpowiedzią')stan.trening='B'
   if(nazwa==='korekta przed odpowiedzią')stan.wersja='2'
   if(nazwa==='zmiana źródła')stan.zrodlo='nowe'
   if(nazwa==='deleteAll')ctl.abort()
   if(nazwa.includes('STOP')){stan.stop=true;ui.sprawdz();if(nazwa==='wznowienie po STOP')stan.stop=false}
   koniec?.()
   await new Promise(r=>setTimeout(r,0))
   const odczyt=host.innerText.includes('REZULTAT')
   const q=calls[0]
   const scope=odczyt?z.trening+'@'+z.wersja+'/'+(q.od===q.koniec?q.od:q.odM+'-'+q.doM+'m'):''
   const wynik={case:nazwa,scope,probe:!!button||!stan.zgodaAnaliza,calls:calls.length,
    retainedRevoked:(!stan.wieslaw||!stan.zgodaAnaliza||!ui.stan())&&host.querySelector('aside')?.innerText?.includes('REZULTAT')===true,
    gpsSent:window.metryka.net!==0||/lat|lon|probki|GPS/.test(JSON.stringify(calls)),crossAccount:odczyt&&stan.konto!==ref.konto,
    mutation:przed!==JSON.stringify(raw),unrequestedMic:!!metryka.mic,lateSpeech:!!metryka.speech,autoRetry:calls.length>1}
   ui.zamknij();host.remove();return wynik
  }""",name),ensure_ascii=False),flush=True)
