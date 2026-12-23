import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {jestPostgres} from './supabase-test/postgres.mjs'

// Dzień po zgodzie dyrektora: jedyną zmianą w kodzie ma być zamek w one/migracja/decyzje.mjs. Sprawdzamy, że to naprawdę jedyny zamek
// i że bez niego baza, która nie ma znacznika „syntetyczna”, nie wypuści ani nie przyjmie niczego. Dane są nadal wymyślone.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',u=p=>JSON.stringify(pathToFileURL(join(import.meta.dirname,p)).href)
const uruchom=otwarty=>spawnSync(process.execPath,['--no-warnings','--input-type=module','-e',`
  import {registerHooks} from 'node:module'
  import {mkdtempSync,rmSync} from 'node:fs'
  import {tmpdir} from 'node:os'
  import {join} from 'node:path'
  if(${otwarty})registerHooks({load:(url,k,dalej)=>url.endsWith('/one/migracja/decyzje.mjs')?{format:'module',source:'export const MIGRACJA_DOZWOLONA=true',shortCircuit:true}:dalej(url,k)})
  const {staraBaza,OSOBY,uid}=await import(${u('migracja/stara-probna.mjs')}),{eksport,czytajPaczke}=await import(${u('migracja/paczka.mjs')})
  const {wczytaj}=await import(${u('migracja/wczytaj.mjs')}),{rozlicz}=await import(${u('migracja/rozliczenie.mjs')})
  const teraz=Date.now()-86400000,pg=staraBaza({teraz,zwyklych:0}),dir=mkdtempSync(join(tmpdir(),'zamek-')),wynik={}
  try{
    pg.zapytaj('drop schema one_proba cascade')
    const katalog=join(dir,'paczka'),bazy=join(dir,'one')
    try{wynik.syntetyczna=eksport({polaczenie:pg.polaczenie,katalog,zegar:()=>teraz}).syntetyczna}catch(e){wynik.eksport=e.kod}
    if(wynik.syntetyczna!==undefined){
      const paczka=czytajPaczke(katalog)
      try{wynik.osoby=(await wczytaj({paczka,katalog:bazy,wlasciciel:uid(OSOBY.trener),zegar:()=>teraz+60000})).osoby.nowe}catch(e){wynik.wczytaj=e.kod+' '+e.message}
      wynik.zgodne=rozlicz({paczka,katalog:bazy}).ok
    }
  }finally{pg.zamknij();rmSync(dir,{recursive:true,force:true})}
  console.log(JSON.stringify(wynik))`],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})

test('zamek przejścia: zamknięty nie wypuszcza prawdziwej bazy, a po zgodzie dyrektora nic innego nie zatrzymuje',{skip:pomin},()=>{
  const [zamkniety,otwarty]=[false,true].map(uruchom)
  assert.deepEqual(JSON.parse(zamkniety.stdout||'null'),{eksport:403},zamkniety.stderr)
  assert.deepEqual(JSON.parse(otwarty.stdout||'null'),{syntetyczna:false,osoby:7,zgodne:true},otwarty.stderr)
})
