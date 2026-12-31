// RC XIX, XIX-01: przegląd zespołu po utracie kolejności. Scenariusze Wicedyrektora (RC19/lista.mjs, szukanie.mjs, sesje.mjs), z obsługą jawnego przerwania.
// Reguła: kto idzie „Kolejne osoby” do końca i zaczyna od nowa, gdy ekran o to prosi, zobaczy każdego. Zwłaszcza tego, kto właśnie zgłosił silny ból.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {dobryUklad,odtworzUklad,stronaPrzegladu,zapamietajUklad,zapiszWidziane} from './uklad.mjs'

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

test('kwadrans, pół doby, restart i nowe zgłoszenie bólu w trakcie: przegląd idzie dalej i nikt nie jest pominięty',async t=>{
  const x=await zespol50(t),wejdz=()=>x.wejdz(T,'trener')
  let c=await wejdz()
  const strona=(nr,uklad=null)=>x.s.ok('panelTrenera',{strona:nr,uklad},c)
  let teraz=START
  for(const [co,ms,ile] of [['899 s',899000,0],['900 s i nowe zgłoszenie',900000,0],['1200 s bez zmian na liście',1200000,0],['13 godzin i nowe zgłoszenie',46800000,0],['restart bez zmian na liście',1000,0],['restart i nowe zgłoszenie',1000,0]]){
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
  // Osiem różnych długich list naprawdę wypiera kolejność. Dopisek w numerze wystarcza, żeby iść dalej.
  pierwsza=await strona(0)
  await x.bol('zaw8')
  for(let i=0;i<8;i++)zapamietajUklad('zespol/'+org+'/'+T,['x'+i,'y'])
  r=await dalej(strona,pierwsza)
  assert.equal(r.przerwane,0)
  komplet(r.widziane,'po wyparciu')
  // Numer ze starszego wydania nie ma dopisku. Gdy kolejność zginęła i lista jest inna, przegląd zaczyna się od początku i mówi o tym.
  pierwsza=await strona(0)
  await x.bol('zaw7')
  for(let i=0;i<8;i++)zapamietajUklad('zespol/'+org+'/'+T,['x'+i,'y'])
  r=await dalej(strona,{...pierwsza,uklad:pierwsza.uklad.slice(0,16)})
  assert.equal(r.przerwane,1)
  komplet(r.widziane,'numer bez dopisku')
  assert.ok(r.widziane.indexOf('zaw7')<3)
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

test('1, 50, 100, 500 i 1000 osób: kolejność zmienia się co stronę i co stronę ginie pamięć, a każda osoba jest pokazana dokładnie raz',()=>{
  for(const n of [1,12,13,50,100,500,1000]){
    const wszyscy=Array.from({length:n},(_,i)=>({id:'zawodnik-'+i})),kto='proba/'+n,widziane=[]
    let ziarno=n,znak=null,najdluzszy=0
    const los=()=>(ziarno=ziarno*48271%2147483647)/2147483647,potasuj=()=>wszyscy.map(a=>[los(),a]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])
    for(let nr=0,stron=1;nr<stron;nr++){
      assert.ok(nr<=n/12+1,'stron nie przybywa: '+n)
      const w=stronaPrzegladu(kto,potasuj(),znak,nr,12,wszyscy)
      assert.equal(w.odNowa,undefined,n+' osób, strona '+nr)
      assert.equal(w.strona,nr)
      stron=w.stron
      znak=w.uklad
      assert.ok(dobryUklad(znak))
      najdluzszy=Math.max(najdluzszy,znak.length)
      widziane.push(...w.osoby.map(o=>o.id))
      for(let i=0;i<8;i++)zapamietajUklad(kto,['x'+i,'y'])
    }
    assert.deepEqual([widziane.length,new Set(widziane).size],[n,n],n+' osób')
    assert.ok(najdluzszy<=192,'numer mieści się w żądaniu: '+najdluzszy)
  }
})

test('dopisek: kto w tym czasie wypadł z filtra, zostawia puste miejsce; inny skład zespołu i zepsuty dopisek niczego nie udają',()=>{
  const wszyscy=Array.from({length:30},(_,i)=>({id:'o'+i})),uklad=wszyscy.map(a=>a.id),d=zapiszWidziane(uklad,0,12,wszyscy)
  const bez=wszyscy.filter(a=>!['o2','o5','o20'].includes(a.id)),w=odtworzUklad(d,bez,12,wszyscy)
  assert.deepEqual(w.slice(12),bez.slice(10).map(a=>a.id),'druga strona zaczyna się od pierwszej niewidzianej osoby')
  assert.equal(odtworzUklad(d,wszyscy,12,wszyscy.slice(1)),null)
  assert.equal(odtworzUklad(d,wszyscy,12,[...wszyscy.slice(1),{id:'nowa'}]),null)
  for(const zly of ['AAAAAAAA','AAAAAAAAAAAAAA',d.slice(0,-4),d+'AAAA'])assert.equal(odtworzUklad(zly,wszyscy,12,wszyscy),null,zly)
  assert.deepEqual([dobryUklad('AAAAbbbbCCCC1234.'+d),dobryUklad('AAAAbbbbCCCC1234.<b>'),dobryUklad('AAAAbbbbCCCC1234.'+'A'.repeat(2001))],[true,false,false])
})

test('w trakcie przeglądu ktoś odchodzi z zespołu: po kwadransie i po dwunastu wyszukiwaniach w drugiej sesji przegląd idzie dalej bez przerwy',async t=>{
  // Skład się zmienił, więc sam dopisek w numerze nie wystarczy. Przegląd prowadzi kolejność z pamięci serwera.
  const x=await zespol50(t)
  let teraz=START
  for(const [co,kto,w_trakcie] of [['kwadrans','zaw30',async()=>x.czas(teraz+=1200000)],['wyszukiwania','zaw31',async c=>{for(let n=10;n<22;n++)await x.s.ok('panelTrenera',{szukaj:'Zawodnik zaw'+n},c)}]]){
    const stara=await x.wejdz(T,'trener'),pierwsza=await x.s.ok('panelTrenera',{strona:0},stara),obecni=new Set((await dalej((nr,uklad)=>x.s.ok('panelTrenera',{strona:nr,uklad},stara),pierwsza)).widziane)
    x.g.cofnijZgody(kto,{org,odbiorca:T,zakresy})
    const c=await x.wejdz(T,'trener')
    await w_trakcie(c)
    const nowa=await x.wejdz(T,'trener'),r=await dalej((nr,uklad)=>x.s.ok('panelTrenera',{strona:nr,uklad},nowa),pierwsza)
    obecni.delete(kto)
    assert.equal(r.przerwane,0,co)
    assert.deepEqual([...r.widziane].filter(i=>i!==kto).sort(),[...obecni].sort(),co)
  }
})
