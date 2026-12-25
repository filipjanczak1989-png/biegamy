// Kontrakt autoryzacji FIT (one/genesis/GENESIS.md, „Dowolne nowe organizacje”) na rzeczywistym kodzie One.
//   node one/convergence/proba-kontraktu-fit.mjs [--zestaw <katalog qa-rc2>]
// Z zestawem uruchamia też testy odbiorowe innego autora, które wymagają FIT w nowej organizacji.
// One przyjął kontrakt w 171eee06 i nie ma już żadnej listy: bez gospodarza bramka odmawia każdemu.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {SYSTEM} from '../genesis/genesis.mjs'
import {decyzjaImportu} from '../genesis/most-fit.mjs'
import {srodowisko} from './srodowisko.mjs'
import {okrazenia,zlecenie,plik,zatwierdzenie,dluzej,DOPUSZCZENIE} from './fit-probny.mjs'

const TESTY_ONE=['bramka-fit','plan-importu','korekta-importu','korekty','terminy'].map(n=>'one/'+n+'.test.mjs')
function testy(...args){
  const r=spawnSync(process.execPath,['--no-warnings','--test','--test-concurrency=1',
    ...(process.platform==='win32'?['--test-isolation=none']:[]),...args],
    {windowsHide:true,cwd:fileURLToPath(new URL('../../',import.meta.url)),encoding:'utf8',timeout:180000,env:{...process.env,TZ:'Europe/Warsaw'}})
  if(r.error)throw r.error
  if(r.status!==0||!/ℹ fail 0/.test(r.stdout))throw Error((r.stderr+r.stdout).slice(0,2000))
  return Number(r.stdout.match(/ℹ pass (\d+)/)?.[1])
}
const dodatkowe=process.argv[2]==='--zestaw'
if(dodatkowe&&!process.argv[3]?.trim())throw Error('Podaj katalog po --zestaw.')
const zestaw=dodatkowe?join(resolve(process.argv[3]),'kontrakty.mjs'):null
for(const plik of [...TESTY_ONE,...(zestaw?[zestaw]:[])]){
  const sciezka=resolve(fileURLToPath(new URL('../../',import.meta.url)),plik)
  if(!statSync(sciezka,{throwIfNoEntry:false})?.isFile())throw Error('Brak pliku próby FIT: '+plik)
}
const ile=testy(...TESTY_ONE)
assert.ok(ile>=45,'testy bramki One: '+ile)
await przeplyw()
console.log('OK · testy bramki One '+ile+'/'+ile+', bez gospodarza odmowa dla każdego')
if(zestaw){
  const pass=testy(zestaw)
  assert.ok(pass>=7,'zestaw odbiorowy')
  console.log('OK · zestaw odbiorowy '+pass+'/'+pass)
}

async function przeplyw(){
  const sprzatanie=[]
  let podmiana=null
  try{
    const s=srodowisko({after:f=>sprzatanie.push(f)},{decyzjaFit:(g,k)=>podmiana?podmiana():decyzjaImportu(g,k)}),g=await s.start()
    for(const id of ['op','marta','iga','tomasz','ania'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    const osoby={}
    // Dowolna nowa organizacja oraz organizacja o nazwie z dawnej stałej listy.
    for(const [org,trener,zawodnik] of [['nowy-klub','marta','iga'],['bm','tomasz','ania']]){
      g.utworzOrganizacje('op',{id:org,nazwa:'Organizacja '+org,wlasciciel:trener})
      g.nadajRole(trener,{org,konto:trener,rola:'trener'})
      g.nadajRole(trener,{org,konto:zawodnik,rola:'zawodnik'})
      g.polaczZTrenerem(trener,{org,zawodnik,trener})
      const wejdz=()=>s.zaloguj(zawodnik,org,'zawodnik')
      await s.ok('genesis',{typ:'udziel',odbiorca:trener,zakresy:['plan','treningi'],klucz:'z'},await wejdz())
      await s.ok('zlecBieg',zlecenie(zawodnik,'2026-03-03'),await s.zaloguj(trener,org,'trener'))
      const sesja=await wejdz()
      await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T17:00:00Z'))),sesja)
      const fit=(await s.ok('rejestrFit',{},sesja)).wpisy[0]
      osoby[org]={wejdz,fit,zatwierdz:async(klucz='f1',zmiany={})=>(await s.post('heritage',zatwierdzenie(fit,klucz,zmiany),await wejdz())).s,
        dziennik:async()=>(await s.ok('porownaj',{},await wejdz())).wpisy.map(w=>w.metry)}
    }
    const {'nowy-klub':nowy,bm}=osoby
    // Bez decyzji operatora nikt nie przechodzi, także organizacja z dawnej listy.
    assert.deepEqual([await nowy.zatwierdz(),await bm.zatwierdz()],[403,403])
    assert.throws(()=>g.dopusc('marta',{org:'nowy-klub',...DOPUSZCZENIE}),e=>e.kod===403,'właściciel sam się nie dopuści')
    g.dopusc('op',{org:'nowy-klub',...DOPUSZCZENIE})
    // Zła odpowiedź gospodarza zamyka bramkę, choć drugi zamek Genesis jest otwarty.
    for(const ok of [1,'true',null,Promise.resolve(true)]){
      podmiana=()=>({ok})
      assert.equal(await nowy.zatwierdz(),403,'odpowiedź inna niż true')
    }
    podmiana=()=>{throw Error('awaria')}
    assert.notEqual(await nowy.zatwierdz(),200,'awaria decyzji nie przepuszcza')
    podmiana=null
    assert.deepEqual(await nowy.dziennik(),[])
    // Po decyzji pełna droga działa tylko tam, gdzie ją wydano.
    assert.deepEqual([await nowy.zatwierdz(),await nowy.dziennik(),await bm.zatwierdz(),await bm.dziennik()],[200,[12000],403,[]])
    const sport=await s.her(await nowy.wejdz(),{typ:'sport'})
    assert.deepEqual([sport.biegi.map(b=>b.metry),sport.celImportu.suma],[[12000],12000])
    assert.ok(sport.spelnione.includes('pierwsze_10km'))
    // Cofnięcie zamyka nowe decyzje i nie kasuje historii.
    g.cofnijDopuszczenie('op',{org:'nowy-klub',bramka:'import-fit',powod:'koniec próby'})
    await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T17:00:00Z'),dluzej(500)),{nr:13,id:nowy.fit.id}),await nowy.wejdz())
    assert.deepEqual([await nowy.zatwierdz('f2',{wersja:2}),await nowy.dziennik()],[403,[12000]])
    console.log('OK · docelowy kontrakt: dowolna nowa organizacja przechodzi wyłącznie po decyzji operatora, dawna lista nie wystarcza, błąd zamyka, cofnięcie zostawia historię')
  }finally{for(const f of sprzatanie.reverse())await f()}
}
