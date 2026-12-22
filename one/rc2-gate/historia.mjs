import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {SYSTEM}=await modul('genesis/genesis')
const {okrazenia,plik,zlecenie,zatwierdzenie,DOPUSZCZENIE}=await modul('convergence/fit-probny')
const org='bm',cel='ania',start=Date.parse('2026-12-21T07:00:00Z')
async function scenariusz(t){
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T17:00:00Z')})
  const s=srodowisko(t)
  const g=await s.start(g=>{
    for(const id of ['op','ewa','piotr','tola',cel,'ela'])g.utworzKonto(SYSTEM,{id,nazwa:'QA '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    g.utworzOrganizacje('op',{id:org,nazwa:'Klub QA',wlasciciel:'ewa'})
    for(const konto of ['piotr','tola',cel,'ela'])g.nadajRole('ewa',{org,konto,rola:[cel,'ela'].includes(konto)?'zawodnik':'trener'})
    g.polaczZTrenerem('ewa',{org,zawodnik:cel,trener:'piotr'})
    g.udzielZgody(cel,{org,odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
    g.dopusc('op',{org,...DOPUSZCZENIE})
  })
  const login=(id=cel)=>s.zaloguj(id,org,[cel,'ela'].includes(id)?'zawodnik':'trener')
  const zmien=async()=>{
    g.zmienTrenera('ewa',{org,zawodnik:cel,z:'piotr',na:'tola'})
    await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi'],klucz:'nowa'},await login())
  }
  return {s,g,login,zmien}
}

for(const zmiana of [false,true])test('B7 • własny FIT po '+(zmiana?'zmianie trenera i zamknięciu bramki':'cofnięciu zgody'),async t=>{
  const {s,g,login,zmien}=await scenariusz(t)
  await s.ok('zlecBieg',zlecenie(cel,'2026-12-21'),await login('piotr'))
  const a=await login(),lapy=okrazenia(start)
  await s.ok('importFit',plik(lapy),a)
  const [w]=(await s.ok('rejestrFit',{},a)).wpisy
  const ref=zatwierdzenie(w,'fit')
  await s.her(a,ref)
  const wpisy=async id=>(await s.ok('porownaj',{},id)).wpisy
  assert.deepEqual((await wpisy(a)).map(b=>b.metry),[12000])
  const q=plik(lapy,{nr:13,id:w.id,wycofaj:true})
  const obca=await s.post('importFit',q,await login('ela'))
  assert.ok([403,404].includes(obca.s),'Odmowa dla obcej osoby '+obca.s)
  assert.equal((await wpisy(a)).length,1)
  await s.ok('zgoda',{tak:false},a)
  if(zmiana){
    await zmien()
    assert.deepEqual((await s.ok('raportBiegu',{cel},await login('tola'))).wpisy,[])
    g.cofnijDopuszczenie('op',{org,bramka:'import-fit',powod:'QA'})
  }
  const b=await login()
  if(zmiana)assert.equal((await s.post('heritage',ref,b)).s,403)
  await s.ok('importFit',q,b)
  await s.ok('importFit',q,b)
  await s.stop();await s.start()
  const po=await login()
  assert.deepEqual(await wpisy(po),[])
  const sport=await s.her(po,{typ:'sport'})
  assert.deepEqual(sport.biegi,[])
  assert.equal(sport.celImportu.suma,0)
  assert.equal((await s.post('raportBiegu',{cel},await login('piotr'))).s,403)
})

test('B15 • jednostka bez FIT po zmianie trenera i restarcie',async t=>{
  const {s,login,zmien}=await scenariusz(t)
  const dodaj=async(trener,data,metry)=>s.ok('zlecBieg',{cel,typ:'Rytmy',metry,data,id:null,wersja:0},await login(trener))
  const plan=async()=> (await s.ok('historiaSerii',{},await login())).biegi.plan
  await dodaj('piotr','2026-12-21',8123)
  assert.equal((await plan()).length,1)
  await zmien()
  await dodaj('tola','2026-12-22',6478)
  await s.stop();await s.start()
  assert.equal((await s.post('raportSerii',{cel},await login('piotr'))).s,403)
  const nowa=await s.ok('raportSerii',{cel},await login('tola'))
  assert.ok(!JSON.stringify(nowa).includes('8123'))
  assert.deepEqual((await plan()).map(w=>[w.data,w.metry]).sort(),[['2026-12-21',8123],['2026-12-22',6478]])
})
