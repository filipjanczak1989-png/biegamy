import test from 'node:test'
import assert from 'node:assert/strict'
import {kolejka,otwarcie,polskie} from './glos.mjs'
import {adapter,modele,publiczne} from './piper.mjs'
test('Zegar pomija oczekiwanie i pauzę. Stop odrzuca spóźniony koniec poprzedniego głosu',()=>{
  let t=0
  const glosy=[],zdarzenia=[]
  const k=kolejka((w,f)=>{
    glosy.push(f)
    return {stop(){f('koniec')},pauza(){}}
  },s=>zdarzenia.push(s),()=>t)
  k.dodaj('a')
  k.dodaj('b')
  t=250
  assert.equal(k.ms(),0)
  glosy[0]('start')
  t+=400
  k.pauza()
  t+=600
  assert.equal(k.ms(),400)
  k.pauza()
  t+=45
  assert.equal(k.ms(),445)
  assert.equal(glosy.length,1)
  glosy[0]('koniec')
  assert.equal(glosy.length,2)
  k.dodaj('c')
  k.stop()
  glosy[1]('start')
  glosy[1]('usta',2)
  assert.equal(glosy.length,2)
  assert.equal(zdarzenia.at(-1),'stop')
  assert.equal(k.ms(),0)
})
test('Wyłącznie systemowy polski głos lokalny i otwarcie ust według energii',()=>{
  const v={lang:'pl-PL',localService:true}
  assert.deepEqual(polskie({getVoices:()=>[v,{...v,lang:'en-US'},{lang:'pl'}, {...v,localService:false}]}),[v])
  assert.equal(otwarcie([0,0]),0)
  assert.equal(otwarcie([-.1,.1]),2)
  assert.equal(otwarcie([1]),4)
})
test('Domyślnie brak usług. Dozwolone wyłącznie dwa jawnie włączone profile',async()=>{
  assert.deepEqual(await adapter()({}),[])
  let razy=0
  const p=adapter([...modele,'pl_PL-bass-high'].join(','),async(url,q)=>{
    razy++
    assert.equal(url,'http://127.0.0.1:5000/synthesize')
    assert.equal(q.redirect,'error')
    assert.equal(JSON.parse(q.body).text,publiczne[0])
    return new Response('nieprawidłowy dźwięk')
  })
  assert.deepEqual(await p({}),['pl_PL-darkman-medium','pl_PL-mc_speech-medium'])
  for(const model of modele)assert.equal(await p({model,tekst:publiczne[0]}),null)
  await assert.rejects(p({model:'pl_PL-bass-high',tekst:publiczne[0]}))
  assert.equal(razy,2)
})
test('Brak emisji z planszy lub po cofnięciu zgody w czasie syntezy',async()=>{
  const model=modele[0]
  const stan={wersja:2,zgoda:true,dziennik:[{tekst:'Pytanie?',mowa:false}]}
  const q={tekst:'Pytanie?',model,wersja:2}
  let wywolania=0
  const p=adapter(model,async()=>{
    wywolania++
    stan.zgoda=false
    return new Response('RIFF0000WAVE'+'0'.repeat(100))
  })
  await assert.rejects(p(q,()=>stan),{kod:403})
  stan.dziennik[0].mowa=true
  await assert.rejects(p({...q,wersja:1},()=>stan),{kod:403})
  assert.equal(wywolania,0)
  await assert.rejects(p(q,()=>stan),{kod:403})
  assert.equal(wywolania,1)
})

test('Natychmiastowa odmowa i wyjątek przy starcie nie blokują następnego pytania',()=>{
  const stany=[]
  const k=kolejka((w,f)=>{
    if(w===1)f('blad')
    if(w===2)throw Error('Brak urządzenia')
    if(w===3)f('start')
    return {stop(){}}
  },(stan,w)=>stany.push([stan,w]))
  for(const w of [1,2,3])k.dodaj(w)
  assert.deepEqual(stany,[['czeka',1],['blad',1],['czeka',2],['blad',2],['czeka',3],['start',3]])
  k.stop()
})

test('Pilna wypowiedź przerywa komentarz, a Stop usuwa także kolejkę i ignoruje spóźniony start',()=>{
  const wypowiedzi=[],zdarzenia=[],przerwane=[]
  const k=kolejka((w,f)=>{
    wypowiedzi.push(w.tekst)
    zdarzenia.push(f)
    f('start')
    return {stop(){przerwane.push(w.tekst);f('koniec')},pauza(){}}
  },()=>{})
  const dodaj=(klasa,tekst)=>k.dodaj({klasa,tekst})
  dodaj('komentarz','żart')
  dodaj('promocja','zaproszenie')
  dodaj('trener','instrukcja')
  assert.deepEqual(przerwane,['żart'])
  dodaj('awaria','przerwa')
  dodaj('bezpieczenstwo','ostrzeżenie')
  assert.deepEqual(przerwane,['żart','instrukcja','przerwa'])
  dodaj('sesja','druga seria')
  assert.equal(dodaj('nieznana','obce'),false)
  zdarzenia[0]('start')
  zdarzenia[1]('koniec')
  k.stop()
  zdarzenia.at(-1)('koniec')
  assert.deepEqual(wypowiedzi,['żart','instrukcja','przerwa','ostrzeżenie'])
  assert.equal(k.ms(),0)
  dodaj('promocja','nowy kanał')
  assert.equal(wypowiedzi.at(-1),'nowy kanał')
})
test('Pełna kolejka nie zagłuszy bezpieczeństwa. Równe priorytety zachowują kolejność',()=>{
  const odtworzone=[]
  let koniec
  const k=kolejka((w,f)=>{
    odtworzone.push(w.tekst)
    koniec=()=>f('koniec')
    return {stop(){}}
  },()=>{})
  for(let i=0;i<21;i++)assert.equal(k.dodaj({klasa:'promocja',tekst:i}),true)
  assert.equal(k.dodaj({klasa:'promocja',tekst:21}),false)
  assert.equal(k.dodaj({klasa:'bezpieczenstwo',tekst:'uwaga'}),true)
  k.dodaj({klasa:'komentarz',tekst:'żart'})
  k.dodaj({klasa:'trener',tekst:'raz'})
  k.dodaj({klasa:'trener',tekst:'dwa'})
  for(let i=0;i<5;i++)koniec()
  assert.deepEqual(odtworzone,[0,'uwaga','raz','dwa','żart'])
})

test('Treść znanej kwestii z wersją odcinka nadal wymaga zgody',async()=>{
  const model=modele[0]
  let proby=0
  const p=adapter(model,async()=>{proby++;return new Response('')})
  const tekst=publiczne[0]
  const stan={wersja:5,zgoda:false,dziennik:[{mowa:true,tekst}]}
  await assert.rejects(p({model,tekst,wersja:5},()=>stan),{kod:403})
  assert.equal(proby,0)
})

test('Systemowy lektor sprawdza pytanie przed syntezą. Stop i brak dostępu wykluczają emisję',async t=>{
  const {lektor}=await import('./glos.mjs')
  const sygnal=new AbortController()
  const odegrane=[]
  const syn={getVoices:()=>[{lang:'pl',localService:true,name:'Lokalny'}],
    addEventListener(){},speak(g){odegrane.push(g.text);g.onstart();g.onend()},cancel(){}}
  for(const [n,v] of Object.entries({speechSynthesis:syn,cancelAnimationFrame:()=>{},
    SpeechSynthesisUtterance:class{constructor(text){this.text=text}}})){
    const stary=Object.getOwnPropertyDescriptor(globalThis,n)
    Object.defineProperty(globalThis,n,{configurable:true,value:v})
    t.after(()=>{if(stary)Object.defineProperty(globalThis,n,stary);else delete globalThis[n]})
  }
  const tekst=publiczne[0]
  const stan={wersja:5,zgoda:true,dziennik:[{mowa:true,tekst}]}
  const pytanie={tekst,wersja:5,publiczny:true}
  let odczyt=()=>stan
  const glos=lektor({el:()=>({}),lista:()=>({value:'auto',selectedIndex:0}),pokaz(){},
    sygnal:sygnal.signal,api:async typ=>typ==='odcinek'?odczyt():[]})
  const krok=()=>new Promise(r=>setImmediate(r))
  try{
    glos.mow(pytanie)
    await krok()
    assert.deepEqual(odegrane,[tekst])
    for(const z of [{zgoda:false},{wersja:6},{dziennik:[]},{dziennik:[{tekst,mowa:false}]}]){
      odczyt=()=>({...stan,...z})
      glos.mow(pytanie)
      await krok()
      assert.equal(odegrane.length,1)
    }
    odczyt=()=>{throw Error('offline')}
    glos.mow(pytanie)
    await krok()
    glos.mow({tekst:'Poza listą',publiczny:true})
    await krok()
    assert.equal(odegrane.length,1)
    const czeka=Promise.withResolvers()
    odczyt=()=>czeka.promise
    glos.mow(pytanie)
    await krok()
    glos.stop()
    czeka.resolve(stan)
    await krok()
    assert.equal(odegrane.length,1)
    glos.mow({tekst,publiczny:true})
    await krok()
    assert.equal(odegrane.length,2)
  }finally{sygnal.abort()}
})

test('Spóźniona lista modeli nie nadpisuje komunikatu o braku emisji',async t=>{
  const {lektor}=await import('./glos.mjs')
  const sygnal=new AbortController()
  const modele=Promise.withResolvers()
  const opis={}
  const poprzedni=globalThis.cancelAnimationFrame
  globalThis.cancelAnimationFrame=()=>{}
  t.after(()=>{
    sygnal.abort()
    if(poprzedni)globalThis.cancelAnimationFrame=poprzedni
    else delete globalThis.cancelAnimationFrame
  })
  const glos=lektor({el:(_,typ)=>typ==='output'?opis:{},lista:()=>({value:'auto',selectedIndex:0}),
    pokaz(){},sygnal:sygnal.signal,sterowanie:false,api:()=>modele.promise})
  glos.mow({tekst:publiczne[0],publiczny:true})
  await new Promise(r=>setImmediate(r))
  assert.equal(opis.textContent,'Głos niedostępny · napisy')
  modele.resolve([])
  await new Promise(r=>setImmediate(r))
  assert.equal(opis.textContent,'Głos niedostępny · napisy')
})

test('Wznowienie pytania sprawdza zgodę ponownie. Stop wygrywa z opóźnioną zgodą',async t=>{
  const {lektor}=await import('./glos.mjs')
  const sygnal=new AbortController()
  let wznowienia=0,anulowania=0,odczyty=0
  const syn={getVoices:()=>[{lang:'pl',localService:true,name:'Lokalny'}],
    addEventListener(){},speak(g){g.onstart()},pause(){},resume(){wznowienia++},cancel(){anulowania++}}
  for(const [n,v] of Object.entries({speechSynthesis:syn,cancelAnimationFrame:()=>{},
    SpeechSynthesisUtterance:class{}})){
    const stary=Object.getOwnPropertyDescriptor(globalThis,n)
    Object.defineProperty(globalThis,n,{configurable:true,value:v})
    t.after(()=>{if(stary)Object.defineProperty(globalThis,n,stary);else delete globalThis[n]})
  }
  const tekst='Jak zaczynasz trening?',pytanie={tekst,wersja:5}
  const tak={wersja:5,zgoda:true,dziennik:[{mowa:true,tekst}]}
  let stan=tak
  const glos=lektor({el:()=>({}),lista:()=>({value:'auto',selectedIndex:0}),pokaz(){},
    sygnal:sygnal.signal,api:async typ=>typ==='odcinek'?(odczyty++,stan):[]})
  const krok=()=>new Promise(r=>setImmediate(r))
  try{
    glos.mow(pytanie)
    await krok()
    glos.pauza()
    stan={...tak,zgoda:false}
    glos.pauza()
    await krok()
    assert.equal(wznowienia,0)
    assert.equal(anulowania,1)
    stan=tak
    glos.mow(pytanie)
    await krok()
    glos.pauza()
    const czeka=Promise.withResolvers()
    stan=czeka.promise
    glos.pauza()
    glos.pauza()
    assert.equal(odczyty,4)
    glos.stop()
    stan=tak
    glos.mow(pytanie)
    await krok()
    glos.pauza()
    czeka.resolve(tak)
    await krok()
    assert.equal(wznowienia,0)
    glos.pauza()
    await krok()
    assert.equal(wznowienia,1)
  }finally{sygnal.abort()}
})
