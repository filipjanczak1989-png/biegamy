import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {portImportu,sprawdzKontraktFit,decyzjaImportu,BRAMKA_FIT} from './genesis/most-fit.mjs'

// Kontrakt bramki FIT po stronie tożsamości. Bramka One jest tu zastąpiona wiernym modelem jej reguł
// (transakcja, potwierdzenie przed COMMIT). Prawdziwą bramkę sprawdza ten sam kontrakt w Convergence.
function model({lista=null,przed=true,transakcja=true}={}){
  const zapisy=new Map()
  return {zapisy,utworz:kontekst=>({
    kontekst,
    wykonaj:(id,typ)=>{assert.equal(typ,'porownaj');return zapisy.get(kontekst(id).konto)??[]},
    zatwierdz(id,ref,potwierdz){
      const k=kontekst(id)
      if(k.rola!=='zawodnik')throw Object.assign(Error(),{kod:403})
      if(lista&&!lista.includes(k.org))throw Object.assign(Error(),{kod:403})
      const stare=zapisy.get(k.konto)??[]
      if(!stare.includes(ref.id))zapisy.set(k.konto,[...stare,ref.id])
      try{if(przed)potwierdz()}catch(e){if(transakcja)zapisy.set(k.konto,stare);throw e}
      return {id:ref.id,stan:'zatwierdzona'}
    }
  })}
}
function probka(most=portImportu,opcje){
  return ()=>{
    const g=genesis(':memory:')
    for(const id of ['ewa','tomek','ola','iza'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    for(const org of ['syntetyczna','nowa'])g.utworzOrganizacje(SYSTEM,{id:org,nazwa:org,wlasciciel:'ewa'})
    g.nadajRole(SYSTEM,{org:'syntetyczna',konto:'tomek',rola:'trener'})
    g.nadajRole(SYSTEM,{org:'syntetyczna',konto:'ola',rola:'zawodnik'})
    g.nadajRole(SYSTEM,{org:'nowa',konto:'iza',rola:'zawodnik'})
    const sesje={zawodnik:'s1',trener:'s2',inna:'s3'}
    const kto={s1:['ola','syntetyczna','zawodnik'],s2:['tomek','syntetyczna','trener'],s3:['iza','nowa','zawodnik']}
    const sesja=id=>{const [konto,org,rola]=kto[id];return {konto,org,rola,rewizja:g.kontekst(konto).rewizja}}
    const m=model(opcje),one=m.utworz(sesja)
    return {g,SYSTEM,org:'syntetyczna',inna:'nowa',sesje,port:most(g,{sesja,port:one}),ref:{id:'a'},refInnej:{id:'b'},
      wpisy:id=>(m.zapisy.get(sesja(id).konto)??[]).length}
  }
}
test('most spełnia kontrakt, a wadliwe mosty i bramki są wykrywane',async()=>{
  assert.deepEqual(await sprawdzKontraktFit(probka()),[])
  const wady={
    'przepuszcza bez pytania Genesis':(g,{port})=>port,
    'pyta tylko raz, przed transakcją':(g,o)=>{const m=portImportu(g,o);return {...m,zatwierdz:(id,ref,p)=>{m.prawo(id);return o.port.zatwierdz(id,ref,p)}}},
    'pyta tylko w potwierdzeniu, połyka odmowę':(g,o)=>{const m=portImportu(g,o);return {...m,zatwierdz:(id,ref,p)=>o.port.zatwierdz(id,ref,()=>{p();try{m.prawo(id)}catch{}})}},
    'pomija potwierdzenie One':(g,o)=>{const m=portImportu(g,o);return {...m,zatwierdz:(id,ref)=>m.zatwierdz(id,ref,()=>{})}},
    'zamienia odmowę na sukces':(g,o)=>{const m=portImportu(g,o);return {...m,zatwierdz:(id,ref,p)=>{try{return m.zatwierdz(id,ref,p)}catch{return {stan:'zatwierdzona'}}}}}
  }
  for(const [opis,most] of Object.entries(wady))assert.ok((await sprawdzKontraktFit(probka(most))).length>0,opis)
  assert.ok((await sprawdzKontraktFit(probka(portImportu,{lista:['syntetyczna']}))).some(b=>b.includes('nowa organizacja')),'bramka ze stałą listą organizacji')
  assert.ok((await sprawdzKontraktFit(probka(portImportu,{przed:false}))).length>0,'bramka bez potwierdzenia przed zapisem')
  assert.ok((await sprawdzKontraktFit(probka(portImportu,{transakcja:false}))).length>0,'bramka bez wycofania transakcji')
})
test('decyzja importu dotyczy wyłącznie własnego konta i aktywnej roli zawodnika',()=>{
  const p=probka()()
  p.g.dopusc(SYSTEM,{org:'syntetyczna',bramka:BRAMKA_FIT,tryb:'syntetyczny',powod:'test'})
  assert.equal(decyzjaImportu(p.g,{konto:'ola',org:'syntetyczna',rola:'zawodnik'}).ok,true)
  for(const u of [{konto:'tomek',org:'syntetyczna',rola:'trener'},{konto:'ola',org:'syntetyczna',rola:'trener'},{konto:'ola',org:'nowa',rola:'zawodnik'},
    {konto:'iza',org:'nowa',rola:'zawodnik'},{konto:'nikt',org:'syntetyczna',rola:'zawodnik'},{konto:'ewa',org:'syntetyczna',rola:'wlasciciel'}]){
    assert.equal(decyzjaImportu(p.g,u).ok,false,JSON.stringify(u))
  }
  assert.throws(()=>portImportu(p.g,{sesja:()=>null,port:{}}).prawo('brak'),e=>e.kod===401)
})
test('dopuszczenie na dane syntetyczne nie otwiera bramki w środowisku z prawdziwymi osobami',async()=>{
  const ola={konto:'ola',org:'syntetyczna',rola:'zawodnik'},prawdziwe=(g,o)=>portImportu(g,{...o,tryb:'rzeczywisty'}),p=probka(prawdziwe)()
  p.g.dopusc(SYSTEM,{org:'syntetyczna',bramka:BRAMKA_FIT,tryb:'syntetyczny',powod:'test'})
  assert.deepEqual(['syntetyczny',undefined,'rzeczywisty',null,''].map(t=>decyzjaImportu(p.g,ola,t).ok),[true,true,false,false,false])
  assert.throws(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,()=>{}),e=>e.kod===403)
  assert.equal(p.wpisy(p.sesje.zawodnik),0)
  assert.ok((await sprawdzKontraktFit(probka(prawdziwe))).some(b=>b.includes('z dopuszczeniem')),'w tym trybie nie przechodzi dziś nikt')
  // Tryb dla prawdziwych biegów wymaga osobnej decyzji dyrekcji i zmiany kontraktu.
  assert.throws(()=>p.g.dopusc(SYSTEM,{org:'nowa',bramka:BRAMKA_FIT,tryb:'rzeczywisty',powod:'test'}),e=>e.kod===400)
})
