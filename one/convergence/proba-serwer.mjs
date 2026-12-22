// Serwer do prób przeglądarkowych: katalog tymczasowy, dane syntetyczne, lokalny dostawca testowy.
// Druga linia wyjścia to dowody logowania dla kont próbnych i dwóch nowych osób. Każdy dowód działa raz.
// Z argumentem --konta działa logowanie kontem BiegaMy.run u próbnego wydawcy, w trybie docelowym, bez dostawcy testowego.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {zOne,wykonaj} from '../genesis/migracja.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'
import {pakietyOrganizacji} from './pakiety.mjs'
import {sesje,dostawcaTestowy} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,zrodloKluczy,pobieranieKluczy} from '../genesis/dostawca-biegamy.mjs'
import {wydawcaProbny,nowySekret} from './wydawca-probny.mjs'
import {daneOsobowe} from './dane-osobowe.mjs'

const konta=process.argv.includes('--konta')
const dir=mkdtempSync(join(tmpdir(),'centrum-'))
const g=genesis(join(dir,'genesis.sqlite'))
wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
// Dopuszczona jest tylko organizacja bm. Panel musi pokazać oba stany.
g.dopusc(SYSTEM,{org:'bm',bramka:'import-fit',tryb:'syntetyczny',powod:'próba panelu'})
const znane=['demo','b2','solo','f1']
const pliki=Object.fromEntries(['klub','heritage','proba','serie'].map(n=>[n,join(dir,n+'.sqlite')]))
let dostawca,opis,wydawca=null
if(konta){
  // Osoby, które mają już konto BiegaMy.run. Hasła i sekret drugiego składnika powstają tutaj i giną z procesem.
  const osoby=[['ania@example.test','Ania Zawodniczka','zawodnik'],['ela@example.test','Ela Zawodniczka','zawodnik'],['piotr@example.test','Piotr Trener','trener'],['wiola@example.test','Wiola Właścicielka','trener']]
    .map(([email,nazwa,rola])=>({email,nazwa,rola,haslo:'proba-'+randomBytes(9).toString('base64url'),...(rola==='trener'?{totp:nowySekret()}:{})}))
  wydawca=wydawcaProbny(osoby,{dozwolone:o=>o==='http://127.0.0.1:'+http?.address()?.port})
  const adres=await wydawca.start(),zrodlo=zrodloKluczy({pobierz:pobieranieKluczy(adres,{laboratorium:true})})
  await zrodlo.odswiez()
  dostawca=dostawcaBiegaMy({wydawca:adres,zrodlo,laboratorium:true,kluczPubliczny:wydawca.kluczPubliczny})
  opis={wydawca:adres,konta:osoby}
}else{
  dostawca=dostawcaTestowy()
  for(const konto of znane)g.powiazKonto(SYSTEM,{konto,dostawca:'test',podmiot:'sub-'+konto})
  opis=Object.fromEntries([...znane,'nowa','druga'].map(k=>[k,Array.from({length:6},()=>dostawca.wystaw('sub-'+k,{waznosc:3600000}))]))
}
const heritage=new DatabaseSync(pliki.heritage)
var http=serwer(archiwum(pliki.proba),seriaSQLite(pliki.serie),undefined,undefined,klub(pliki.klub),null,heritage,
  tozsamosc(g,dane,{demo:true,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),pakiety:pakietyOrganizacji(heritage,dane.katalog),osobowe:daneOsobowe(g,{pliki}),
    uwierzytelnienie:sesje(g,{dostawcy:[dostawca],laboratorium:!konta})}))
http.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port+'\n'+JSON.stringify(opis)))
process.stdin.once('end',()=>{http.closeAllConnections();http.close(async()=>{await wydawca?.zamknij();rmSync(dir,{recursive:true,force:true});process.exit(0)})})
process.stdin.resume()
