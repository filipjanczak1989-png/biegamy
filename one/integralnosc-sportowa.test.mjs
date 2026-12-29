import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {podziel} from './rozszerzony-trening.mjs'
import {opisJednostki} from './widok-kalendarza-zespolu.mjs'
import {szczegoly} from './widok-kalendarza.mjs'
import {tempoBiegu} from './rodzaje.mjs'
import {wierszeTreningow} from './eksport.mjs'

// Reality Check II Wicedyrektora: jedno źródło wyników dla zawodnika, trenera, Wiesława i ekranów. Każdy test był czerwony na fdf36cc1. Dane zmyślone.
const ID=n=>String(n).padStart(32,'0'),BETA={srodowisko:{beta:'Zamknięta Beta'}}
async function zaplecze(t){
  const x=await swiat(t,BETA),{ok}=x.s
  x.ania=await x.wejdz('ania');x.piotr=await x.wejdz('piotr','trener')
  let wersja=0
  x.plan=async(data,typ,metry,o={})=>ok('zlecBieg',{cel:'ania',id:null,data,typ,metry,wersja:wersja++,...o},x.piotr)
  x.bieg=async(dzien,metry,czas)=>ok('zapiszReczny',{utc:Date.parse(dzien+'T09:00:00Z'),metry,czas,wersja:(await ok('porownaj',{},x.ania)).wersja,potwierdzam:true},x.ania)
  x.obie=async()=>[await ok('analiza',{},x.ania),await ok('analiza',{cel:'ania'},x.piotr)]
  x.dystans=(a,n)=>a.rekordy.find(r=>r.dystans===n)
  return x
}

test('RC2-01: przy zrobionym treningu kalendarz zespołu zna wykonanie, a plan zostaje planem',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-22','Spokojny bieg',8000)
  await x.bieg('2026-12-22',5000,1800)
  const k=await ok('kalendarzZespolu',{od:'2026-12-21',dni:7},x.piotr),[j]=k.osoby.find(o=>o.id==='ania').dni['2026-12-22']
  assert.deepEqual([j.stan,j.metry,j.wykonano],['wykonany',8000,{metry:5000,sekundy:1800}])
  assert.deepEqual(opisJednostki(j),['Plan · 8 km','Wykonano częściowo · 5 km · 30:00','Dystans −3 km'])
  assert.deepEqual(opisJednostki({typ:'Spokojny bieg',stan:'zaplanowany',metry:8000}),['Plan · 8 km'],'przed treningiem nikt nie widzi wykonania')
})

test('RC2-02: dawny lepszy wynik nie zabiera prognozy z wczoraj',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.bieg('2026-12-22',10000,2700)
  const [przed]=await x.obie(),z=a=>a.prognozy.map(p=>[p.dystans,p.od,p.zrodlo?.czas])
  assert.equal(przed.prognozy.find(p=>p.dystans==='półmaraton').zrodlo.czas,2700)
  await x.bieg('2026-05-01',10000,2660)
  for(const po of await x.obie()){
    assert.deepEqual(z(po),z(przed))
    assert.deepEqual(po.wskazniki,(await x.obie())[po.podopieczny?1:0].wskazniki)
  }
  const [po]=await x.obie()
  assert.deepEqual(po.wskazniki.progowe??null,przed.wskazniki.progowe??null,'tempo progowe też liczy się ze świeżych wyników')
  assert.deepEqual(x.dystans(po,'10 km').wyniki[0].czas,2660,'rekordem życiowym jest dawny, szybszy wynik')
})

test('RC2-03: wynik z zawodów z Rekordów jest także w podsumowaniu zawodnika i trenera',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await ok('zapiszTeczke',{rodzaj:'wynik',id:ID(1),wersja:0,dane:{metry:10000,setne:255012,dzien:'2026-12-10',zrodlo:'zawody',nazwa:'Bieg Majowy'}},x.ania)
  assert.equal((await ok('rekordyOsoby',{},x.ania)).dystanse[0].klasy.zawody.zyciowy.setne,255012)
  for(const a of await x.obie()){
    assert.deepEqual(x.dystans(a,'10 km').wyniki,[{skad:'zawody',czas:2550.12,dzien:'2026-12-10',metry:10000,nazwa:'Bieg Majowy'}])
    assert.equal(a.prognozy.find(p=>p.dystans==='półmaraton').zrodlo.czas,2550.12)
  }
})

test('RC2-04: bieżnia stoi osobno i nie zasila rekordu ani prognozy',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.bieg('2026-12-20',10000,2900)
  const {id}=await x.bieg('2026-12-22',10000,2500)
  await ok('zapiszTeczke',{rodzaj:'szczegoly',id:'reczny/'+id,wersja:0,dane:{teren:'Bieżnia mechaniczna'}},x.ania)
  for(const a of await x.obie()){
    const r=x.dystans(a,'10 km')
    assert.deepEqual([r.wyniki.map(w=>w.czas),r.bieznia],[[2900],{czas:2500,dzien:'2026-12-22',metry:10000}])
    assert.equal(a.prognozy.find(p=>p.dystans==='półmaraton').zrodlo.czas,2900)
  }
})

test('RC2-05: półmaraton to od 21 097 m w każdym miejscu',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.bieg('2026-12-20',21097,6000)
  const [a]=await x.obie(),pelne=(await ok('rekordyOsoby',{},x.ania)).dystanse.map(d=>d.nazwa)
  assert.deepEqual([x.dystans(a,'półmaraton').wyniki.map(w=>w.czas),pelne],[[6000],['półmaraton']])
  await x.bieg('2026-12-21',21096,5000)
  const [b]=await x.obie()
  assert.deepEqual(x.dystans(b,'półmaraton').wyniki.map(w=>w.czas),[6000],'metr mniej to już nie półmaraton')
})

test('RC2-06: wieczorne 5 km dołącza do porannego, a to samo jeszcze raz jest odmową',async t=>{
  const x=await zaplecze(t),{ok}=x.s,CZW='2026-12-24'
  const wdroz=async(id,pora)=>{
    const s=await ok('nowySzkic',{id,nazwa:pora},x.piotr),w=await ok('jednostkaSzkicu',{id,wersja:s.wersja,nr:null,jednostka:{dzien:0,typ:'Spokojny bieg',metry:5000,pora}},x.piotr)
    const p=await ok('podgladWdrozenia',{id,od:CZW,osoby:['ania'],kolizje:'dodaj'},x.piotr)
    return {twarde:p.osoby[0].twarde.length,zapisz:()=>x.st('wdrozPlan',{klucz:id,id,wersja:w.wersja,od:CZW,osoby:[{cel:'ania',wersja:p.osoby[0].wersja}],kolizje:'dodaj'},x.piotr)}
  }
  const rano=await wdroz(ID(1),'rano')
  assert.deepEqual([rano.twarde,await rano.zapisz()],[0,200])
  const wieczor=await wdroz(ID(2),'wieczorem')
  assert.deepEqual([wieczor.twarde,await wieczor.zapisz()],[0,200])
  const plan=(await ok('tydzienPlanu',{},x.ania)).jednostki.filter(j=>j.data===CZW)
  assert.deepEqual(plan.map(j=>j.pora).sort(),['rano','wieczorem'])
  const znowu=await wdroz(ID(3),'wieczorem')
  assert.deepEqual([znowu.twarde,await znowu.zapisz()],[1,409])
})

test('Kontrakt rozszerzonego treningu: odcinki, start treningowy i link mają jedno miejsce, a zdrowie nie ginie po cichu',async t=>{
  const x=await zaplecze(t),{ok}=x.s,wejscie={utc:Date.parse('2026-12-22T09:00:00Z'),metry:5000,czas:1500,rodzaj:'Start',wznios:42,casual_effort:true,link:'https://www.strava.com/activities/1',hr:151,kcal:400,zalacznikId:'x',odcinkiReczne:[{rodzajOdcinka:'miedzyczas',ile:1,metry:1000,czas:290}]}
  const p=podziel(wejscie)
  assert.deepEqual([p.szczegoly,p.link,p.niezapisane.map(n=>n.pole)],[{wGore:42,luzno:true},{adres:wejscie.link},['tetno','kalorie','zalacznik']])
  assert.ok(p.niezapisane.every(n=>n.powod.length>10),'ekran ma powiedzieć, czego i dlaczego One nie zapisze')
  const {id}=await ok('zapiszReczny',{...p.wpis,wersja:(await ok('porownaj',{},x.ania)).wersja,potwierdzam:true},x.ania),klucz='reczny/'+id
  await ok('zapiszTeczke',{rodzaj:'szczegoly',id:klucz,wersja:0,dane:p.szczegoly},x.ania)
  await ok('zapiszTeczke',{rodzaj:'link',id:klucz,wersja:0,dane:p.link},x.ania)
  // Trener ze zgodą na treningi widzi odcinki i znacznik, a odnośnika nigdy.
  for(const [q,kto] of [[{},x.ania],[{cel:'ania'},x.piotr]]){
    assert.deepEqual((await ok('treningi',q,kto)).wpisy[0].odcinkiReczne,wejscie.odcinkiReczne)
    assert.equal((await ok('teczka',{...q,rodzaj:'szczegoly'},kto)).wpisy[0].luzno,true)
  }
  assert.equal(await x.st('teczka',{cel:'ania',rodzaj:'link'},x.piotr),403)
  for(const adres of ['http://example.com/a','https://example.com/a?token=1','https://a:b@example.com/','javascript:alert(1)','https://localhost/x'])assert.equal(await x.st('zapiszTeczke',{rodzaj:'link',id:klucz,wersja:1,dane:{adres}},x.ania),400,adres)
  // Start treningowy jest wynikiem na 5 km, ale nie mówi, na co osobę stać.
  const [a]=await x.obie()
  assert.deepEqual([x.dystans(a,'5 km').wyniki[0].czas,a.prognozy.every(z=>z.od===null)],[1500,true])
})

test('RCII-03 i 04: jeden bieg ma jedno tempo w dzienniku, u Wiesława i w arkuszu, a czas w arkuszu nie gubi sekund',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  const {id}=await x.bieg('2026-12-22',5000,1670)
  const {wersja}=await ok('porownaj',{},x.ania)
  await ok('koryguj',{id,dostawca:'reczny',wersja:1,operacja:'opis',opis:{nazwa:'Z postojami',czas:1670,ruch:1500}},x.ania)
  const [w]=(await ok('treningi',{},x.ania)).wpisy
  assert.deepEqual([w.czas,w.ruch],[1670,1500])
  assert.equal(tempoBiegu(w),300)
  assert.equal(tempoBiegu({...w,ruch:null}),334,'bez pomiaru ruchu zostaje cały czas')
  assert.equal(tempoBiegu({...w,ruch:0}),334,'zero to brak pomiaru, a nie nieskończone tempo')
  for(const pytanie of ['Jaki był mój ostatni trening?','A jakie było tempo?'])assert.match((await ok('czeslaw',{tekst:pytanie,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},x.ania)).tresc,/5:00\/km/,pytanie)
  assert.deepEqual(wierszeTreningow([w])[0].slice(3,7),[5,27.83,25,'5:00'])
  assert.deepEqual([7199,7200].map(czas=>wierszeTreningow([{...w,czas,ruch:null}])[0][4]),[119.98,120])
  // Rekord zostaje przy całym czasie: na zawodach postój też się liczy.
  assert.equal(x.dystans((await x.obie())[0],'5 km').wyniki[0].czas,1670)
})

test('RCII-06: kalendarz zawodnika pokazuje wykonanie przy planie i bieg spoza planu, tak jak kalendarz trenera',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await x.plan('2026-12-22','Spokojny bieg',8000)
  await x.bieg('2026-12-22',8130,2301)
  await x.bieg('2026-12-21',21097,7199)
  const k=await ok('mojKalendarz',{od:'2026-12-21'},x.ania),wpis=co=>k.wpisy.filter(w=>w.co===co)
  assert.deepEqual(wpis('trening').map(w=>[w.dzien,w.metry,w.stan,w.zrobione]),[['2026-12-22',8000,'wykonany',{metry:8130,sekundy:2301}]])
  assert.deepEqual(wpis('aktywnosc').map(w=>[w.dzien,w.stan,w.zrobione]),[['2026-12-21','wykonany',{metry:21097,sekundy:7199}]])
  assert.equal(szczegoly(wpis('trening')[0]),'plan 8 km · 8,13 km · 38:21 · zrobiony')
  assert.equal(szczegoly(wpis('aktywnosc')[0]),'21,1 km · 1:59:59')
  const u=(await ok('kalendarzZespolu',{od:'2026-12-21',dni:7},x.piotr)).osoby.find(o=>o.id==='ania').dni
  assert.equal(u['2026-12-21'][0].metry,21097,'trener i zawodnik widzą ten sam bieg')
  assert.deepEqual(k.kolizje,[],'zrobiony bieg nie jest zobowiązaniem')
})
