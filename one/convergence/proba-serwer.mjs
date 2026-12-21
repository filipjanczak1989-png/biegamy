// Serwer do prób przeglądarkowych: katalog tymczasowy, dane syntetyczne, lokalny dostawca testowy.
// Druga linia wyjścia to dowody logowania dla kont próbnych i dwóch nowych osób.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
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

const dir=mkdtempSync(join(tmpdir(),'centrum-'))
const g=genesis(join(dir,'genesis.sqlite'))
wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
// Dopuszczona jest tylko organizacja bm. Panel musi pokazać oba stany.
g.dopusc(SYSTEM,{org:'bm',bramka:'import-fit',tryb:'syntetyczny',powod:'próba panelu'})
const testowy=dostawcaTestowy()
const znane=['demo','b2','solo','f1']
for(const konto of znane)g.powiazKonto(SYSTEM,{konto,dostawca:'test',podmiot:'sub-'+konto})
const dowody=Object.fromEntries([...znane,'nowa','druga'].map(k=>[k,testowy.wystaw('sub-'+k,{waznosc:3600000})]))
const heritage=new DatabaseSync(join(dir,'heritage.sqlite'))
const http=serwer(archiwum(join(dir,'proba.sqlite')),seriaSQLite(join(dir,'serie.sqlite')),undefined,undefined,klub(join(dir,'klub.sqlite')),null,heritage,
  tozsamosc(g,dane,{demo:true,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),pakiety:pakietyOrganizacji(heritage,dane.katalog),
    uwierzytelnienie:sesje(g,{dostawcy:[testowy],laboratorium:true})}))
http.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port+'\n'+JSON.stringify(dowody)))
process.stdin.once('end',()=>{http.closeAllConnections();http.close(()=>{rmSync(dir,{recursive:true,force:true});process.exit(0)})})
process.stdin.resume()
