import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {milimetry,setne,zegarCs,dowod,pakietSportowy,sygnalyOcr,zOcr,zPodgladu,doSilnika} from './sport.mjs'
import {podglad,zZegarka} from './kontrakt.mjs'
import {dystans,zestaw} from '../rekordy.mjs'
const dane=JSON.parse(readFileSync(new URL('./referencja.json',import.meta.url)))
const partia=nr=>dane.find(w=>w.nr===nr).wejscie
const kontekst=(nr,wybor)=>({zakres:'lab/osoba-A',idSesji:nr,wybor,zweryfikuj:x=>x.potwierdzono===true})
for(const {nr,opis,wejscie,wybor,oczekiwane:o} of dane)test(nr+' · '+opis,()=>{
  const send=()=>doSilnika(wejscie,kontekst(nr,wybor))
  if(o==='odmowa')return assert.throws(send,RangeError)
  if(o==='wstrzymaj'||o==='konflikt'){
    assert.equal(pakietSportowy(wejscie).konflikty.length>0,o==='konflikt')
    return assert.throws(send,RangeError)
  }
  const r=send()
  for(const [k,v] of Object.entries(o))assert.deepEqual(r.fakty[k],v)
  assert.equal(r.oficjalnyOdOrganizatora,nr==='T3')
  assert.deepEqual(r.dowody,wejscie)
  assert.deepEqual(r.fakty,pakietSportowy([...wejscie].reverse(),wybor).fakty)
  assert.deepEqual(r,doSilnika([...wejscie,...wejscie],kontekst(nr,wybor)))
})

test('rozdzielczość i przeniesienie ułamków bez błędów binarnych',()=>{
  assert.equal(milimetry('21,0975','km'),21097500)
  assert.equal(milimetry('21097.5'),21097500)
  assert.equal(milimetry('1609.344'),1609344)
  assert.equal(setne('1:34:38,91'),567891)
  assert.equal(setne('00:59.99'),5999)
  assert.equal(zegarCs(5999+1),'01:00,00')
  for(const t of ['0:60','1:5','1:23.456','-2:03','9:00/km'])assert.throws(()=>setne(t))
  for(const m of ['21097.5001','21,09.75',-1,null])assert.throws(()=>milimetry(m))
})

test('źródła nie rozstrzygają same o zawodach. Nie przyjmuj korekty ani cudzej decyzji jako ponowienia',()=>{
  const a=partia('Z1')
  const p=doSilnika(a,kontekst('Z1'))
  assert.deepEqual(p.pochodzenie.zmierzoneMm,['zegarek:2','fit:3'])
  assert.deepEqual(p.pochodzenie.oficjalneCs,['ocr:1'])
  assert.equal(p.oficjalnyOdOrganizatora,false)
  for(const ctx of [{idSesji:'inna'},{zakres:'inne'},{zweryfikuj:()=>false},{zweryfikuj:async()=>true}])
    assert.throws(()=>doSilnika(a,{...kontekst('Z1'),...ctx}))
  assert.throws(()=>pakietSportowy([...a,{...a[1],zmierzoneMm:21121000}]))
  assert.throws(()=>pakietSportowy([...a,{...a[1],idSesji:'obca'}]))
  assert.throws(()=>dowod({...a[1],zrodlo:'world'}))
  assert.throws(()=>dowod({...a[1],rekord:true}))
})

test('OCR rozdziela trzy czasy, nie udaje organizatora i pomija etykiety okrążeń',()=>{
  const t='Zawody\nBieg uliczny\nUkończony\nDystans nominalny 21,0975 km\nDystans 21122 m\nCzas całkowity 1:35:00\nCzas ruchu 1:33:20\nCzas oficjalny 1:34:38,91\nOkrążenia\nDystans 1 km'
  const w=zOcr([t],{id:'a',idSesji:'Z1',zakres:'lab/osoba-A',dzien:'2026-03-15'})
  assert.equal(w.nominalneMm,21097500)
  assert.equal(w.precyzja.nominalneMm,100)
  assert.equal(w.zmierzoneMm,21122000)
  assert.equal(w.oficjalneCs,567891)
  assert.equal(w.ruchCs,560000)
  assert.equal(w.calkowiteCs,570000)
  assert.equal(w.potwierdzono,false)
  assert.throws(()=>zOcr([t,'Distance 21123 m'],w))
  assert.deepEqual(sygnalyOcr(['Start treningowy\nBieżnia mechaniczna\nDNF']).fakty,{charakter:'start-treningowy',miejsce:'bieznia-mechaniczna',status:'DNF'})
  assert.equal(sygnalyOcr(['Biegamy World']).fakty.miejsce,'world')
  assert.equal(sygnalyOcr(['Bieg na stadionie']).fakty.miejsce,'stadion')
  assert.equal(sygnalyOcr(['Bieżnia']).fakty.miejsce,undefined)
})

test('przejście od pomiaru zegarka i ręcznego formularza do pakietu ze znaną rozdzielczością',()=>{
  const opis={id:'a',idSesji:'s',zakres:'lab/a',potwierdzono:true,charakter:'trening',miejsce:'stadion',status:'ukończony'}
  const dane={metry:7315,czas:2410,dzien:'2026-12-01'}
  const p=zPodgladu(zZegarka({...dane,id:'i13',nazwa:'Bieg',rodzaj:'bieg'}),opis)
  const r=zPodgladu(podglad('reczny',{...dane,sport:'Bieg',odcinkiReczne:[{rodzajOdcinka:'przerwa',ile:1,metry:0,czas:30}]}),opis)
  assert.deepEqual(p.precyzja,{zmierzoneMm:1000,calkowiteCs:100})
  assert.equal(pakietSportowy([p,r]).fakty.odcinki[0].czasCs,3000)
})

test('odczyt zachowania istniejącego silnika bez zmiany reguł. Oddzielne grupy i data wykonania',()=>{
  assert.deepEqual([21096,21097,21097.5,21098].map(m=>dystans(m)?.[0]??null),[null,21097.5,21097.5,21097.5])
  const we=['T2','T3','D1','D2'].map((nr,i)=>{
    const f=pakietSportowy(partia(nr)).fakty
    return {metry:(f.nominalneMm??f.zmierzoneMm)/1000,setne:f.oficjalneCs??f.calkowiteCs,dzien:f.dzien,zrodlo:['bieżnia','zawody','trening','trening'][i]}
  })
  const dzis='2026-04-04'
  const a=zestaw(we,dzis)
  assert.deepEqual(a,zestaw([...we].reverse(),dzis))
  assert.deepEqual(Object.keys(a[0].klasy).sort(),['bieżnia','trening','zawody'])
})

import {zDziennikaOne} from './sport.mjs'
test('źródło z dziennika, a nie z edytowalnej nazwy. Teren i rodzaj to osobne decyzje',()=>{
  const w={id:'a',dzien:'2026-03-15',grupa:'bieg',metry:7315,czas:2500,nazwa:'World / zawody'}
  const opis={zakres:'lab/a',idSesji:'s',potwierdzono:true,status:'ukończony',charakter:'trening'}
  for(const [dostawca,tag,wynik] of [['reczny',undefined,'reczny'],['reczny','ocr','ocr'],['gpx','tcx','tcx'],['gpx',undefined,'gpx'],['fit',undefined,'fit'],['intervals',undefined,'zegarek']]){
    const p=zDziennikaOne({...w,dostawca,zrodloImportu:tag},opis,{nawierzchnia:'Taśma'})
    assert.equal(p.zrodlo,wynik)
    assert.equal(p.miejsce,'bieznia-mechaniczna')
    assert.equal(p.zmierzoneMm,7315000)
  }
  assert.throws(()=>zDziennikaOne({...w,dostawca:'reczny',zrodloImportu:'organizator'},opis))
  assert.throws(()=>zDziennikaOne({...w,dostawca:'reczny'},{...opis,miejsce:'stadion'},{nawierzchnia:'Taśma'}))
})

test('osobne aktywności, pomiar z fragmentu i pomiar całości nie łączą się przez podobieństwo',()=>{
  const [a]=partia('O1')
  const b={...a,id:'b',fragment:'odcinek'}
  const c={...a,fragment:'calosc'}
  assert.deepEqual(pakietSportowy([b,c]).konflikty,['fragment'])
  assert.throws(()=>pakietSportowy([c,{...b,zrodlo:'world',miejsce:'world'}]))
  assert.throws(()=>dowod({...c,precyzja:{calkowiteCs:100}}))
})
