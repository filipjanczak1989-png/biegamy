// Dowód wykonalności docelowego kontraktu autoryzacji FIT (one/genesis/GENESIS.md, „Droga do dowolnych nowych organizacji”).
//   node one/convergence/proba-kontraktu-fit.mjs [--zestaw <katalog qa-rc2>]
// Z zestawem uruchamia w tej samej kopii testy odbiorowe innego autora, które wymagają FIT w nowej organizacji.
// Łata istnieje wyłącznie w kopii w katalogu tymczasowym. Na tej gałęzi bramka One pozostaje zamknięta dla nowych organizacji.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

// Propozycja dla One: dwa pliki, cztery miejsca. Domyślna lista zostaje, więc bez gospodarza nic się nie zmienia.
export const LATA_ONE=[
  ['one/bramka-fit.mjs',"export function bramka(db,terminy){","export function bramka(db,terminy,{dopuszczona=k=>['bm','klub','fit'].includes(k.org)}={}){"],
  ['one/bramka-fit.mjs',"wymagaj(['bm','klub','fit'].includes(k.org),403)","wymagaj(dopuszczona(k)===true,403)"],
  ['one/klub.mjs',"export function klub(plik=':memory:'){","export function klub(plik=':memory:',{dopuszczona}={}){"],
  ['one/klub.mjs',"const importy=bramka(db,kalendarz)","const importy=bramka(db,kalendarz,{dopuszczona})"]
]
// Gospodarz: jedno miejsce. Podmiana globalna służy wyłącznie sprawdzeniu złych odpowiedzi.
const LATA_GOSPODARZA=[
  ['one/convergence/srodowisko.mjs',"import {klub} from '../klub.mjs'\n","import {klub} from '../klub.mjs'\nimport {decyzjaImportu} from '../genesis/most-fit.mjs'\n"],
  ['one/convergence/srodowisko.mjs',"klub(join(dir,'klub.sqlite'))","klub(join(dir,'klub.sqlite'),{dopuszczona:k=>(globalThis.podmiana??decyzjaImportu)(g,k).ok})"]
]
const TESTY_ONE=['bramka-fit','plan-importu','korekta-importu','korekty','terminy'].map(n=>'one/'+n+'.test.mjs')

if(process.argv[2]==='przeplyw')await przeplyw(process.argv[3])
else{
  const dir=mkdtempSync(join(tmpdir(),'kontrakt-fit-'))
  try{
    cpSync(fileURLToPath(new URL('../../',import.meta.url)),dir,{recursive:true,filter:p=>basename(p)!=='.git'&&!/\.sqlite(-wal|-shm)?$/.test(p)})
    for(const [plik,z,na] of [...LATA_ONE,...LATA_GOSPODARZA]){
      const adres=join(dir,plik),kod=readFileSync(adres,'utf8')
      assert.equal(kod.split(z).length,2,'miejsce łaty: '+plik+' '+z)
      writeFileSync(adres,kod.replace(z,()=>na))
    }
    const uruchom=(...args)=>{
      const r=spawnSync(process.execPath,['--no-warnings',...args],{cwd:dir,encoding:'utf8',timeout:180000,env:{...process.env,TZ:'Europe/Warsaw'}})
      if(r.status!==0)throw Error((r.stderr+r.stdout).slice(0,2000))
      return r.stdout
    }
    const testy=uruchom('--test',...TESTY_ONE)
    const ile=Number(testy.match(/ℹ pass (\d+)/)?.[1])
    assert.ok(ile>=45,'testy bramki One w kopii z łatą: '+ile)
    process.stdout.write(uruchom(join(dir,'one/convergence/proba-kontraktu-fit.mjs'),'przeplyw',dir))
    console.log('OK · testy bramki One z łatą '+ile+'/'+ile+', lista domyślna bez zmian')
    if(process.argv[2]==='--zestaw'){
      const wynik=uruchom('--test',join(resolve(process.argv[3]),'kontrakty.mjs')),pass=Number(wynik.match(/ℹ pass (\d+)/)?.[1])
      assert.ok(pass>=7&&/ℹ fail 0/.test(wynik),'zestaw odbiorowy w kopii z łatą')
      console.log('OK · zestaw odbiorowy w kopii z łatą '+pass+'/'+pass)
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
}

async function przeplyw(korzen){
  const m=p=>import(pathToFileURL(join(korzen,'one',p)).href)
  const {srodowisko}=await m('convergence/srodowisko.mjs'),{SYSTEM}=await m('genesis/genesis.mjs')
  const {okrazenia,zlecenie,plik,zatwierdzenie,dluzej,DOPUSZCZENIE}=await m('convergence/fit-probny.mjs')
  const sprzatanie=[]
  try{
    const s=srodowisko({after:f=>sprzatanie.push(f)}),g=await s.start()
    for(const id of ['op','marta','iga','tomasz','ania'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    const osoby={}
    // Dowolna nowa organizacja oraz organizacja z dawnej stałej listy.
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
      globalThis.podmiana=()=>({ok})
      assert.equal(await nowy.zatwierdz(),403,'odpowiedź inna niż true')
    }
    globalThis.podmiana=()=>{throw Error('awaria')}
    assert.notEqual(await nowy.zatwierdz(),200,'awaria decyzji nie przepuszcza')
    delete globalThis.podmiana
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
    console.log('OK · docelowy kontrakt w kopii: dowolna nowa organizacja przechodzi wyłącznie po decyzji operatora, dawna lista nie wystarcza, błąd zamyka, cofnięcie zostawia historię')
  }finally{for(const f of sprzatanie.reverse())await f()}
}
