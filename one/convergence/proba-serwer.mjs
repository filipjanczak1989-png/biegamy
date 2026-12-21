// Serwer do prób przeglądarkowych: katalog tymczasowy, dane syntetyczne, logowanie bez kodu.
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

const dir=mkdtempSync(join(tmpdir(),'centrum-'))
const g=genesis(join(dir,'genesis.sqlite'))
wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
const heritage=new DatabaseSync(join(dir,'heritage.sqlite'))
const http=serwer(archiwum(join(dir,'proba.sqlite')),seriaSQLite(join(dir,'serie.sqlite')),undefined,undefined,klub(join(dir,'klub.sqlite')),null,heritage,
  tozsamosc(g,dane,{demo:true,numer:przydzialProfili(heritage),wygaszanie:wygaszanie()}))
http.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port))
process.stdin.once('end',()=>{http.closeAllConnections();http.close(()=>{rmSync(dir,{recursive:true,force:true});process.exit(0)})})
process.stdin.resume()
