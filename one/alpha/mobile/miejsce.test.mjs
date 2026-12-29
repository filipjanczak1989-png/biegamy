import test from 'node:test'
import assert from 'node:assert/strict'
import {pamiec,powroty,sprawdzStan} from './miejsce.mjs'

const wpis={ekran:'dziennik',data:'2026-02-28',filtry:{sport:'bieg'},przewiniecie:402}
function laboratorium(){
  let dostep=true,pelny=false
  const stan={kopie:{},wspolne:false}
  const opcje={owner:'test',kod:'ab'.repeat(16),aktualna:()=>dostep,transakcjaKopii:async fn=>{
    const temp=structuredClone(stan)
    fn(temp)
    if(pelny)throw new DOMException('Limit','QuotaExceededError')
    Object.assign(stan,temp)
    return stan.wspolne
  }}
  return {stan,port:o=>pamiec({...opcje,...o}),odmowa:()=>dostep=false,limit:x=>pelny=x}
}
test('ostatni zatwierdzony stan przetrwa brak miejsca i zmiany w innych kartach',async()=>{
  const l=laboratorium(),a=await l.port(),b=await l.port()
  await assert.rejects(a.zapisz(wpis),/odczytaj/)
  await Promise.all([a.odczytaj(),b.odczytaj()])
  await a.zapisz(wpis)
  await assert.rejects(b.zapisz(null),/Konflikt/)
  l.limit(true)
  await assert.rejects(a.zapisz(null),{name:'QuotaExceededError'})
  l.limit(false)
  assert.deepEqual(await b.odczytaj(),wpis)
  l.odmowa()
  await assert.rejects(a.odczytaj(),/Dostęp/)
  await a.wycofaj()
  assert.deepEqual(l.stan.kopie,{})
})
test('nowszy format nie znika przy powrocie do starego czytnika',async()=>{
  const l=laboratorium(),a=await l.port()
  await a.odczytaj();await a.zapisz(wpis)
  const k=Object.keys(l.stan.kopie)[0],raw=l.stan.kopie[k]
  l.stan.kopie[k]=JSON.stringify({...JSON.parse(raw),v:2})
  const b=await l.port()
  await assert.rejects(b.odczytaj(),/Wersja/)
  await assert.rejects(b.zapisz(wpis),/odczytaj/)
  assert.equal(JSON.parse(l.stan.kopie[k]).v,2)
  l.stan.kopie[k]=raw
  assert.deepEqual(await b.odczytaj(),wpis)
})
test('osobna zgoda dla formularza, zamknięcie po odmowie, brak załączników',async()=>{
  const l=laboratorium(),typ='formularz'
  await assert.rejects((await l.port({typ})).odczytaj(),/Dostęp/)
  const a=await l.port({typ,zgodaFormularza:()=>true})
  await a.odczytaj()
  await assert.rejects(a.zapisz({rodzaj:'ocr',pola:{obraz:'f'}}),/Pole/)
  await a.zapisz({rodzaj:'ocr',pola:{km:'7,315'},nagrody:false})
  await a.wycofaj()
  await assert.rejects(a.odczytaj(),/Dostęp/)
  assert.throws(()=>sprawdzStan('miejsce',{...wpis,data:'2026-02-29'}))
})
test('wyścig nawigacji kończy się jednym montażem po ACL',async()=>{
  const r=powroty(),wyniki=[],port={odczytaj:async()=>wpis}
  const pokaz=(w,y)=>wyniki.push([w,y])
  const p=Promise.withResolvers()
  const stary=r.przywroc(port,()=>p.promise,pokaz)
  await Promise.resolve()
  await r.przywroc(port,async()=>'nowy',pokaz)
  p.resolve('stary');assert.equal(await stary,false)
  assert.equal(await r.przywroc(port,async()=>null,pokaz),false)
  assert.deepEqual(wyniki,[['nowy',402]])
})
test('brak klucza warsztatu i zmiana sesji podczas pobrania',async()=>{
  const {dlaZawodnika}=await import('./miejsce.mjs')
  let kto=1,licznik=0,rola='trener'
  const api=async typ=>{
    if(typ==='kontekst')return {org:'o',konto:'k',rola}
    licznik++;kto++
    return {owner:JSON.stringify(['one-szkic-1-','o','k',rola]),kod:'ab'.repeat(16)}
  }
  api.kto=()=>kto
  await assert.rejects(dlaZawodnika(api,{aktualna:()=>true}),/Dostęp/)
  assert.equal(licznik,0)
  rola='zawodnik'
  await assert.rejects(dlaZawodnika(api,{aktualna:()=>true}),/Dostęp/)
})
