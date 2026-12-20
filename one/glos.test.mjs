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
