// XXIX-01 (Wicedyrektor) i propozycja Astry Cloud V: jeden raport grupy naraz na cały serwer, a zwykłe polecenia przed nim.
import test from 'node:test'
import assert from 'node:assert/strict'
import {CIEZKIE,kolejkaRaportow} from './kolejka-raportow.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
const obrot=()=>new Promise(ok=>setTimeout(ok,0))

test('raporty idą po jednym, w kolejności zgłoszeń. Rozłączony zwalnia miejsce, a powtórne zwolnienie nikogo nie wpuszcza',{timeout:20000},async()=>{
  const k=kolejkaRaportow(),slad=[],puste=new Set()
  const raport=async n=>{
    const pusc=await k.wejdz(()=>puste.has(n))
    if(!pusc)return slad.push(n+' odszedł')
    slad.push(n+' start');await obrot();await obrot();slad.push(n+' koniec');pusc();pusc()
  }
  const praca=[1,2,3,4].map(raport)
  puste.add(3)
  await Promise.all(praca)
  assert.deepEqual(slad.filter(s=>!s.includes('odszedł')),['1 start','1 koniec','2 start','2 koniec','4 start','4 koniec'])
  assert.deepEqual(k.stan(),{czekaja:0,zajete:false,zwykle:0})
})

test('zwykłe polecenie w toku ma pierwszeństwo, ale stały ruch nie zagłodzi raportu, a pełna kolejka odmawia od razu',{timeout:20000},async()=>{
  const k=kolejkaRaportow({ustepuje:60,miejsc:2}),koniec=k.zwykle()
  let wszedl=false
  const r=k.wejdz().then(f=>{wszedl=true;return f})
  // setImmediate, a nie zegar: pięć setTimeout(0) na Windows trwa dłużej niż 60 ms ustępowania.
  for(let i=0;i<5;i++)await new Promise(ok=>setImmediate(ok))
  assert.equal(wszedl,false,'raport ustępuje')
  koniec();koniec()
  ;(await r)()
  const stale=k.zwykle(),od=performance.now(),pusc=await Promise.race([k.wejdz(),new Promise(ok=>setTimeout(ok,3000,null))])
  if(!pusc){stale();assert.fail('stały ruch zagłodził raport')}
  assert.ok(performance.now()-od>=55,'czekał na zwykłe polecenie')
  const czeka=[k.wejdz(),k.wejdz()]
  assert.throws(()=>k.wejdz(),e=>e.kod===503)
  pusc();(await czeka[0])();(await czeka[1])();stale()
  assert.deepEqual(k.stan(),{czekaja:0,zajete:false,zwykle:0})
})

test('serwer: dziesięć raportów naraz, a zgłoszenie bólu i zdanie o 112 wracają przed ostatnim. Cofnięta zgoda działa także na raport, który czekał',{timeout:60000},async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','bol'],srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s
  const piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania'),q={od:'2026-12-21',do:'2026-12-27'}
  // Każde polecenie, także odrzucone, zwalnia swoje miejsce. Inaczej drugi raport nie wszedłby nigdy.
  const dwa=(async()=>{await post('zestawienieZespolu',{od:1},piotr);return (await post('zestawienieZespolu',q,piotr)).s})()
  assert.equal(await Promise.race([dwa,new Promise(ok=>setTimeout(ok,8000,'stoi'))]),200)
  const kolej=[],raporty=Array.from({length:10},(_,i)=>post('zestawienieZespolu',q,piotr).then(r=>{kolej.push('raport');return r.s}))
  const bol=ok('zapiszBol',{id:'b'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'prawa',nasilenie:'Silny',wplyw:'Nie trenuję',opis:'',stan:'trwa',koniec:null,dlaTrenera:true},ania).then(()=>kolej.push('ból'))
  const pomoc=ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},ania).then(w=>{assert.match(w.tresc,/112/);kolej.push('112')})
  assert.deepEqual(new Set(await Promise.all(raporty)),new Set([200]))
  await Promise.all([bol,pomoc])
  for(const co of ['ból','112'])assert.ok(kolej.indexOf(co)<kolej.lastIndexOf('raport'),co+' przed ostatnim raportem: '+kolej)
  const czekajace=Array.from({length:6},()=>post('zestawienieZespolu',q,piotr))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia','bol']})
  const s=(await Promise.all(czekajace)).map(r=>r.s)
  assert.ok(s.every(k=>[200,401,409].includes(k))&&s.at(-1)!==200,'ostatni raport nie korzysta z dawnych uprawnień: '+s)
  assert.equal((await post('zestawienieZespolu',q,'nieznana')).s,401)
  assert.ok(CIEZKIE.size>=1)
})
