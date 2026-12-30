// RC XIX, XIX-01: przegląd zespołu po utracie kolejności. Scenariusze Wicedyrektora (RC19/lista.mjs, szukanie.mjs, sesje.mjs), z obsługą jawnego przerwania.
// Reguła: kto idzie „Kolejne osoby” do końca i zaczyna od nowa, gdy ekran o to prosi, zobaczy każdego. Zwłaszcza tego, kto właśnie zgłosił silny ból.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {zapamietajUklad} from './uklad.mjs'

const T='piotr',org='bm',zakresy=['plan','treningi','odczucia','bol'],START=Date.UTC(2026,9,5,18),NR='22b'.padStart(32,'0')
const ids=['ania','ela',...Array.from({length:48},(_,i)=>'zaw'+(i+2))]
async function zespol50(t){
  const x=await swiat(t,{teraz:START,zakresy,srodowisko:{beta:'Zamknięta Beta'}})
  for(const konto of ids.slice(2)){
    x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Zawodnik '+konto})
    x.g.nadajRole('ewa',{org,konto,rola:'zawodnik'})
    x.g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener:T})
    x.g.udzielZgody(konto,{org,odbiorca:T,zakresy,tekst:'proba-zgody'})
  }
  x.bol=async kto=>x.s.ok('zapiszBol',{id:NR,wersja:0,dzien:'2026-10-05',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(kto))
  return x
}
// Trener, który klika „Kolejne osoby”. Po jawnym przerwaniu liczy się to, co zobaczył od tej chwili.
async function dalej(strona,pierwsza){
  let p=pierwsza,widziane=p.osoby.map(o=>o.id),przerwane=0
  for(let n=0;p.strona+1<p.stron&&n<20;n++){
    p=await strona(p.strona+1,p.uklad)
    if(p.odNowa){przerwane++;assert.equal(p.strona,0,'po przerwaniu zawsze pierwsza strona');widziane=[]}
    widziane.push(...p.osoby.map(o=>o.id))
  }
  return {widziane,przerwane}
}
const komplet=(w,co)=>assert.deepEqual([...w].sort(),[...ids].sort(),co+': każdy dokładnie raz')

test('kwadrans nad jedną stroną nie przerywa przeglądu; po połowie doby i po restarcie przegląd zaczyna się od nowa i mówi o tym; nikt nie jest pominięty',async t=>{
  const x=await zespol50(t),wejdz=()=>x.wejdz(T,'trener')
  let c=await wejdz()
  const strona=(nr,uklad=null)=>x.s.ok('panelTrenera',{strona:nr,uklad},c)
  let teraz=START
  for(const [co,ms,ile] of [['899 s',899000,0],['900 s i nowe zgłoszenie',900000,0],['1200 s bez zmian na liście',1200000,0],['13 godzin i nowe zgłoszenie',46800000,1],['restart bez zmian na liście',1000,0],['restart i nowe zgłoszenie',1000,1]]){
    const pierwsza=await strona(0)
    x.czas(teraz+=ms)
    if(co.startsWith('restart')){
      await x.restart()
      // Próba stoi w jednym procesie, więc pamięć kolejności opróżniamy tak, jak opróżnia ją restart: wypierając jej zawartość.
      for(let i=0;i<8;i++)zapamietajUklad('zespol/'+org+'/'+T,['x'+i,'y'])
    }
    c=await wejdz()
    const chory={'900 s i nowe zgłoszenie':'zaw9','restart i nowe zgłoszenie':'zaw8','13 godzin i nowe zgłoszenie':'zaw7'}[co]
    if(chory)await x.bol(chory)
    const r=await dalej(strona,pierwsza)
    assert.equal(r.przerwane,ile,co)
    komplet(r.widziane,co)
    if(chory&&ile)assert.ok(r.widziane.indexOf(chory)<3,'silny ból jest na początku nowego przeglądu')
  }
})

test('wyszukiwania w drugiej sesji nie wypierają trwającego przeglądu, a wyparta kolejność nie udaje dalszego ciągu',async t=>{
  const x=await zespol50(t),c=await x.wejdz(T,'trener'),druga=await x.wejdz(T,'trener'),strona=(nr,uklad=null)=>x.s.ok('panelTrenera',{strona:nr,uklad},c)
  let pierwsza=await strona(0)
  for(let n=10;n<22;n++)await x.s.ok('panelTrenera',{szukaj:'Zawodnik zaw'+n},druga)
  await x.bol('zaw9')
  let r=await dalej(strona,pierwsza)
  assert.equal(r.przerwane,0)
  komplet(r.widziane,'dwanaście wyszukiwań')
  // Osiem różnych długich list naprawdę wypiera kolejność.
  pierwsza=await strona(0)
  await x.bol('zaw8')
  for(let i=0;i<8;i++)zapamietajUklad('zespol/'+org+'/'+T,['x'+i,'y'])
  r=await dalej(strona,pierwsza)
  assert.equal(r.przerwane,1)
  komplet(r.widziane,'po wyparciu')
})

test('kalendarz zespołu i pulpit: ta sama zasada, a wskazana osoba zostaje na ekranie',async t=>{
  const x=await zespol50(t)
  let c=await x.wejdz(T,'trener')
  const typy={kalendarzZespolu:(nr,uklad=null)=>x.s.ok('kalendarzZespolu',{od:'2026-10-05',dni:7,strona:nr,uklad},c),pulpit:(nr,uklad=null)=>x.s.ok('pulpit',{tekst:'',strona:nr,cel:null,uklad},c)}
  for(const [typ,strona] of Object.entries(typy)){
    const pierwsza=await strona(0),kto={kalendarzZespolu:'kalendarz/bm/piotr',pulpit:'pulpit/bm/piotr'}[typ]
    assert.equal(pierwsza.odNowa,undefined)
    assert.equal((await dalej(strona,pierwsza)).przerwane,0,typ)
    // Po nazwisku kolejność zwykle się nie zmienia. Zmienia ją ktoś, kto odchodzi z początku listy.
    for(let i=0;i<8;i++)zapamietajUklad(kto,['x'+i,'y'])
    assert.equal((await dalej(strona,pierwsza)).przerwane,0,typ+': ta sama kolejność')
    x.g.cofnijZgody('ania',{org,odbiorca:T,zakresy})
    c=await x.wejdz(T,'trener')
    for(let i=0;i<8;i++)zapamietajUklad(kto,['x'+i,'y'])
    const r=await dalej(strona,pierwsza)
    assert.equal(r.przerwane,1,typ)
    assert.deepEqual([...r.widziane].sort(),ids.filter(i=>i!=='ania').sort(),typ)
    x.g.udzielZgody('ania',{org,odbiorca:T,zakresy,tekst:'proba-zgody'})
    c=await x.wejdz(T,'trener')
  }
  const p=await typy.pulpit(0)
  x.g.cofnijZgody('ania',{org,odbiorca:T,zakresy})
  c=await x.wejdz(T,'trener')
  for(let i=0;i<8;i++)zapamietajUklad('pulpit/bm/piotr',['x'+i,'y'])
  const w=await x.s.ok('pulpit',{tekst:'',strona:3,cel:'zaw9',uklad:p.uklad},c)
  assert.deepEqual([w.profil.id,w.odNowa,w.osoby.some(o=>o.id==='zaw9')],['zaw9',true,true])
  // Osoba, która cofnęła zgodę, nie wraca z zapamiętanej ani z nowej kolejności.
  x.g.cofnijZgody('zaw20',{org,odbiorca:T,zakresy})
  const s=await x.wejdz(T,'trener'),q=(nr,uklad=null)=>x.s.ok('panelTrenera',{strona:nr,uklad},s),r=await dalej(q,await q(0))
  assert.equal(r.widziane.includes('zaw20'),false)
  assert.equal(r.widziane.length,48)
})
