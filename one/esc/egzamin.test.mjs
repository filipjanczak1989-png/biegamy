// Every Second Counts: egzamin jako test. Każda warstwa musi być w całości zgodna z niezależnym kalkulatorem.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {obliczenia,ZLE} from './egzamin.mjs'
import * as R from '../rodzaje.mjs'
import {profil} from '../forma.mjs'
import {okresy} from '../nauka-okresow.mjs'
import {wykonanie} from '../wykonanie.mjs'
const w=obliczenia(),niezgodne=f=>w.filter(x=>f(x)&&!x.zgodne).map(x=>x.nr+' '+x.nazwa+' | '+x.miara+' | oczekiwane '+x.oczekiwane.slice(0,200)+' | wynik '+x.wynik.slice(0,200))
const GOTOWE=x=>x.warstwa==='U-03 walidacja'
test('U-03: jeden zepsuty rekord nie psuje miesiąca, a odrzucone pole jest nazwane',()=>{
  assert.equal(Object.keys(ZLE).length,40)
  assert.deepEqual(niezgodne(GOTOWE),[])
})
test('U-03: sekundy zapisane jako tekst nie sklejają się z sumą',()=>{
  const b=(czas,ruch)=>({grupa:'bieg',metry:10000,czas,ruch})
  assert.deepEqual(R.tempoOkresu([b(3300,3000),b('3300','3000')]),{biegow:1,metry:10000,czas:3300,wRuchu:{biegow:1,metry:10000,czas:3300,sekundy:3000}})
  assert.deepEqual(R.wadyPomiaru(b('3300','3000')),['czas','ruch'])
  assert.equal(R.sekundyTreningu(b('3300','3000')),null)
})
test('U-03: brak pomiaru to nie wada, a wada to nie pomiar',()=>{
  for(const ruch of [0,null,undefined])assert.deepEqual([R.wadyPomiaru({metry:1000,czas:300,ruch}),R.sekundyTreningu({metry:1000,czas:300,ruch})],[[],300])
  for(const ruch of [-1,NaN,Infinity,'280',301,true,{}])assert.deepEqual([R.wadyPomiaru({metry:1000,czas:300,ruch}),R.sekundyTreningu({metry:1000,czas:300,ruch})],[['ruch'],300])
  assert.deepEqual(R.wadyPomiaru({metry:0,czas:0,ruch:0}),[])
  assert.deepEqual(R.wadyPomiaru({metry:R.GRANICE_POMIARU.metry+1,czas:R.GRANICE_POMIARU.sekundy+1}),['dystans','czas'])
})
const b=(dzien,czas,ruch,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dostawca:'reczny',id:dzien,dzien,metry:10000,czas,ruch,...x})
const ABC=[b('2026-12-07',3300,3000),b('2026-12-09',3300,3000),b('2026-12-11',3300,null)]
test('U-02: trzy biegi po 10 km dają trzy osobne tempa i kompletność pomiaru',()=>{
  assert.deepEqual(R.pomiarTempa(ABC),{biegow:3,
    calkowite:{biegow:3,metry:30000,sekundy:9900,tempo:330},
    wRuchu:{biegow:2,metry:20000,sekundy:6000,sekundyCalkowite:6600,zPostojem:2,tempo:300},
    postoje:{stan:'częściowy pomiar',biegow:2,sekundy:600,wRuchu:6000,razem:6600,zPomiarem:2,bezPomiaru:1},
    zastepcze:{biegow:3,metry:30000,sekundy:9300,tempo:310,podstawa:'mieszana'},
    bezPomiaruRuchu:{biegow:1,metry:10000},
    kompletnosc:{biegowZPomiarem:2,biegow:3,metryZPomiarem:20000,metry:30000,pelna:false},
    pominiete:{bezDystansu:0,bezCzasu:0},
    odrzucone:{ile:0,pola:{dystans:0,czas:0,ruch:0}}})
})
test('U-02: tempo spokojne nie miesza podstaw, a kontrakt stoi obok',()=>{
  const p=profil(ABC,'2026-12-23'),o=okresy({wpisy:ABC,jednostki:[],dzis:'2026-12-23',skala:'miesiac',ile:1})[0]
  assert.deepEqual(p.tempoSpokojne,{biegow:3,tempo:330,podstawa:'calosc'})
  assert.deepEqual(o.tempoSpokojne,{biegow:3,tempo:330,podstawa:'calosc'})
  for(const x of [p,o]){
    assert.deepEqual(x.pomiarSpokojnych,R.pomiarTempa(ABC))
    assert.deepEqual([x.pomiarSpokojnych.calkowite.tempo,x.pomiarSpokojnych.calkowite.biegow],[x.tempoSpokojne.tempo,x.tempoSpokojne.biegow])
  }
  assert.deepEqual(profil([...ABC,b('2026-12-13',3300,3000)],'2026-12-23').tempoSpokojne,{biegow:3,tempo:300,podstawa:'ruch'},'trzy zmierzone biegi: ruch tylko z nich')
  const pelny=ABC.map(x=>({...x,ruch:3000})),zaden=ABC.map(x=>({...x,ruch:0}))
  assert.deepEqual([R.pomiarTempa(pelny).zastepcze.podstawa,R.pomiarTempa(zaden).zastepcze.podstawa,R.pomiarTempa([]).zastepcze.podstawa],['ruch','calosc',null])
  assert.equal(R.pomiarTempa(zaden).wRuchu.tempo,null)
})
test('U-02 i precyzja: egzamin zgodny z kalkulatorem w każdej warstwie',()=>{
  assert.deepEqual(niezgodne(()=>true),[])
  assert.ok(w.length>=880)
})
test('trening złożony z części: czas ruchu jest sumą części albo go nie ma',()=>{
  const plan=[{id:1,wersja:1,data:'2026-12-07',typ:'Spokojny',metry:10000}],cz=(id,ruch)=>({grupa:'bieg',rodzaj:'Spokojny',dostawca:'reczny',id,dzien:'2026-12-07',metry:5000,czas:1500,ruch})
  const licz=wpisy=>wykonanie({plan,wpisy,czesci:[{id:'reczny/b',do:'reczny/a'}],dzis:'2026-12-23'}).jednostki[0].wykonanie
  assert.deepEqual((x=>[x.metry,x.sekundy,x.ruch,x.zlozony])(licz([cz('a',1450),cz('b',1450)])),[10000,3000,2900,2])
  for(const ruch of [null,0,undefined,1501])assert.deepEqual((x=>[x.metry,x.sekundy,x.ruch])(licz([cz('a',1450),cz('b',ruch)])),[10000,3000,undefined])
})
test('precyzja: przypadki obowiązkowe wprost',async()=>{
  const {oblicz}=await import('../wartosci-treningu.mjs'),{naDystansie}=await import('../rekordy.mjs'),{wierszeTreningow}=await import('../eksport.mjs')
  assert.equal(oblicz({metry:400,tempo:300}).czas,120)
  assert.equal(oblicz({metry:7500,tempo:330}).czas,2475)
  const t=(metry,czas,ruch=null)=>R.pomiarTempa([{grupa:'bieg',metry,czas,ruch}])
  assert.deepEqual([t(7315,2400,2250).calkowite.tempo,t(7315,2400,2250).wRuchu.tempo],[328,308])
  assert.equal(t(21097.5,6300).calkowite.tempo,299)
  assert.equal(t(42195,12600).calkowite.tempo,299)
  assert.equal(t(5000,1185).calkowite.tempo,237)
  assert.equal(t(10000,2550.12).calkowite.sekundy,2550.12)
  assert.equal(t(200,45).calkowite.tempo,225)
  assert.deepEqual([t(30000,11560,10965).calkowite.tempo,t(30000,11560,10965).wRuchu.tempo,t(30000,11560,10965).postoje.sekundy],[385,366,595])
  assert.deepEqual([naDystansie(21097,21097.5),naDystansie(21096,21097.5),naDystansie(42195,42195)],[true,false,true])
  assert.equal(wierszeTreningow([{grupa:'bieg',metry:10000,czas:2996,dzien:'2026-12-07'}])[0][6],'5:00')
  // Setne sumują się bez błędu zmiennoprzecinkowego: 0,1 + 0,2 daje 0,3.
  assert.equal(R.pomiarTempa([{grupa:'bieg',metry:100,czas:.1},{grupa:'bieg',metry:100,czas:.2}]).calkowite.sekundy,.3)
  assert.equal(R.tempoZPomiaru({metry:null,czas:1800}),null)
})
