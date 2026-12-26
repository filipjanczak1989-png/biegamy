import test from 'node:test'
import assert from 'node:assert/strict'
import {srodowisko} from './convergence/srodowisko.mjs'
import {POTWIERDZENIE} from './convergence/tozsamosc.mjs'

const osoby={debiut:3000,polmaraton:11000,maraton:18000,powrot:2000,triathlon:7000,rower:0,sila:0}
const konto=n=>'k'+n.padEnd(12,'a')
const dzien=86400000,start=Date.parse('2026-12-14T09:00:00Z')
const data=t=>new Date(t).toISOString().slice(0,10)
test('Cztery tygodnie • siedem profili sportowych i pięć ról organizacyjnych, zmiana trenera i usunięcie',async t=>{
  t.mock.timers.enable({apis:['Date'],now:start})
  const s=srodowisko(t,{beta:'Zamknięta Beta'})
  await s.start()
  const z={},role={ewa:'wlasciciel',ola:'pracownik',adam:'administrator',jan:'trener',ewaklub:'trener'}
  for(const n of Object.keys(osoby))role[n]='zawodnik'
  for(const n of Object.keys(role))z[n]=await s.zarejestruj(konto(n),'Próba '+n)
  await s.toz(z.ewa,{typ:'zaloz',id:'las',nazwa:'Studio Las',rodzaj:'studio',klucz:'o'})
  const wejdz=async n=>(await s.toz(z[n],{typ:'wejdz',org:'las',rola:role[n]})).sesja
  const cmd=(n,q)=>s.cmd(z[n],'las',role[n],q)
  for(const n of Object.keys(role).slice(1)){
    await cmd('ewa',{typ:'zapros',konto:konto(n),rola:role[n],klucz:n})
    await s.toz(z[n],{typ:'odpowiedz',org:'las',rola:role[n],tak:true,klucz:'tak'})
  }
  const osobyLista=Object.keys(osoby)
  const zgoda=async(n,k)=>s.ok('genesis',{typ:'udziel',odbiorca:konto(k),zakresy:['plan','treningi'],klucz:'zgoda'+k},await wejdz(n))
  for(const n of osobyLista){
    const tr=n==='debiut'?'jan':'ewaklub'
    await cmd('adam',{typ:'polacz',zawodnik:konto(n),trener:konto(tr),klucz:n})
    await zgoda(n,tr)
    const a=await wejdz(n)
    for(const metry of [5000,10000]){
      const {wersjaCelu}=await s.ok('wlasne',{},a)
      assert.equal((await s.ok('celTygodnia',{metry,wersja:wersjaCelu},a)).metry,metry)
    }
  }
  for(let i=0;i<4;i++){
    const utc=start+i*7*dzien
    t.mock.timers.setTime(utc)
    for(const n of Object.keys(z))z[n]=await s.zetonDla('sub-'+konto(n))
    if(i===2){
      const stara=await wejdz('jan')
      await cmd('adam',{typ:'zmienTrenera',zawodnik:konto('debiut'),z:konto('jan'),na:konto('ewaklub'),klucz:'zmiana'})
      const cel={cel:konto('debiut')}
      assert.ok([401,403,409].includes((await s.post('historiaSerii',cel,stara)).s))
      for(const k of ['jan','ewaklub'])assert.equal((await s.post('historiaSerii',cel,await wejdz(k))).s,403)
      await zgoda('debiut','ewaklub')
    }
    for(const [n,metry] of Object.entries(osoby)){
      const cel=konto(n),tr=await wejdz(n==='debiut'&&i<2?'jan':'ewaklub')
      const typ=metry?'Spokojny bieg':n==='rower'?'Rower':'Trening siłowy'
      const tydzien=[typ,'Regeneracja',n==='triathlon'?'Rower':'Dzień wolny','Trening siłowy','Dzień wolny','Regeneracja','Dzień wolny'].map((rodzaj,j)=>({
        data:data(utc+j*dzien),typ:rodzaj,opis:'Tydzień '+(i+1),...(j===0&&metry?{metry}:{metry:null,minuty:rodzaj==='Dzień wolny'?null:30})}))
      const wersja=(await s.ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi.wersja
      const plan={tydzien,cel,wersja}
      assert.equal((await s.ok('zlecBieg',plan,tr)).ponowienie,false)
      assert.equal((await s.ok('zlecBieg',plan,tr)).ponowienie,true)
      const a=await wejdz(n)
      assert.match(JSON.stringify((await s.ok('mojKalendarz',{},a)).wpisy),new RegExp(data(utc)))
      if(metry){
        const wpis={utc:utc-9000000,metry,czas:metry*.4,wersja:(await s.ok("porownaj",{},a)).wersja,potwierdzam:true}
        const odp=await Promise.all([1,2].map(()=>s.post('zapiszReczny',wpis,a)))
        assert.deepEqual(odp.map(r=>r.s),[200,200])
        assert.deepEqual(odp.map(r=>r.j.powtorzenie).sort(),[false,true])
      }
      const wpisy=(await s.ok('porownaj',{},a)).wpisy
      assert.equal(wpisy.reduce((m,w)=>m+w.metry,0),metry*(i+1))
      console.log(i+1,n,typ,wpisy.length)
    }
    await s.stop();await s.start()
  }
  for(const n of Object.keys(z))z[n]=await s.zetonDla('sub-'+konto(n))
  const zajecia=await s.termin(await wejdz('ewa'),[konto('sila')])
  await s.ok('zapiszMnie',{zajecia,cykl:0},await wejdz('sila'))
  assert.deepEqual((await s.ok('studio',{},await wejdz('ola'))).zajecia.find(z=>z.id===zajecia).lista,[konto('sila')])
  for(const n of osobyLista){
    const prawa=()=>({zeton:z[n],konto:konto(n),dostawca:'test',dowod:s.dowod('sub-'+konto(n))})
    assert.equal((await s.wejscie({typ:'kopiaDanych',...prawa()})).s,200)
    const a=await wejdz(n)
    assert.equal((await s.wejscie({typ:'usunKonto',...prawa(),potwierdzenie:POTWIERDZENIE,klucz:'koniec'})).s,200)
    assert.equal((await s.post('kontekst',{},a)).s,401)
  }
})
