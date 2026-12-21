// Uruchomić wyłącznie w kopii Convergence z Heritage VI. Nowe bazy w pamięci.
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {dane} from '../dane.mjs'
import {genesis} from '../genesis/genesis.mjs'
import {zOne,wykonaj} from '../genesis/migracja.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {nadzor} from './publikacje.mjs'
const g=genesis(':memory:')
wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
const db=new DatabaseSync(':memory:')
const wspolna=tozsamosc(g,dane,{demo:true,numer:przydzialProfili(db),wygaszanie:wygaszanie()})
const test=nadzor(g,wspolna,u=>u.org==='bm'&&u.konto==='demo'&&u.rola==='wlasciciel')
const http=serwer(undefined,undefined,undefined,undefined,klub(),null,db,test)
http.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port))
process.stdin.once('end',()=>{http.closeAllConnections();http.close(()=>{db.close();g.zamknij()})})
process.stdin.resume()
