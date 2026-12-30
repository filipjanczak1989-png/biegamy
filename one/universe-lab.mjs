import {randomBytes} from 'node:crypto'
// Jedna instancja One w pamięci, wyłącznie fikcyjne konta z dane.mjs.
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {genesis} from './genesis/genesis.mjs'
import {zOne,wykonaj} from './genesis/migracja.mjs'
import {tozsamosc} from './convergence/tozsamosc.mjs'
import {serwer} from './serwer.mjs'
import {dane} from './dane.mjs'
import {dziennikOne} from './heritage/one.mjs'
import {mostUlic,sumaPoUsunieciu} from './heritage/miasto-one.mjs'
import {rejestrUlic} from './heritage/organizator.mjs'
import {rozlicz} from './akcje.mjs'
import {wymagaj} from './heritage/reguly.mjs'

export function laboratoriumUniverse(ulice){
  const g=genesis()
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  const wspolna=tozsamosc(g,{...dane,nowaOsoba:{cel:30000,tempo:300}},{demo:true})
  const db=new DatabaseSync(':memory:')
  const aktywne=new Map()
  const klucz=(org,id,konto)=>JSON.stringify([org,id,konto])
  const akcje=ulice.map(e=>({...e,zatwierdzone:true}))
  const obecni=(org,id)=>[...aktywne.values()].filter(u=>u.org===org&&u.akcja===id)
  const sesja=id=>({...p.genesis.sprawdz(id),wygasa:p.kontekst(id).wygasa})
  const rejestr=rejestrUlic(db,{uczestnicy:obecni,odczyt:(u,z)=>odczyt(u,z)})
  for(const e of akcje)rejestr.zapisz(e)
  const organizator={...rejestr.publiczny,udzial(s,q){
    const k=sesja(s.id)
    wymagaj(k.rola==='zawodnik'&&p.kontekst(s.id).rewizja===s.rewizja)
    wymagaj(Object.keys(q).every(f=>['id','op','zgoda','druzyna','bieg','tablica'].includes(f)))
    const e=akcje.find(a=>a.org===k.org&&a.id===q.id)
    wymagaj(e)
    const key=klucz(k.org,e.id,k.konto)
    if(q.op==='wyjdz')return {cofnieto:aktywne.delete(key)}
    wymagaj(e.publiczna&&rozlicz(e.okno,[],Date.now()).stan==='otwarte')
    if(q.op==='stan')return {uczestnicze:aktywne.has(key),druzyny:e.druzyny.map(({id,nazwa})=>({id,nazwa}))}
    wymagaj(q.op==='dolacz'&&q.zgoda===true&&(!q.druzyna||e.druzyny.some(d=>d.id===q.druzyna)))
    const u={tablica:q.tablica===true,alias:'Tor '+randomBytes(3).toString('hex'),org:k.org,konto:k.konto,akcja:e.id,uchwyt:s.id,sesjaOne:s,publikacja:true,bieg:q.bieg===true,druzyna:q.druzyna||null}
    const stary=aktywne.get(key)
    aktywne.set(key,u)
    try{
      odczyt(u,'akcja').sprawdzAktualnosc()
      return {przyjeto:true}
    }catch(err){
      if(stary)aktywne.set(key,stary)
      else aktywne.delete(key)
      throw err
    }
  }}
  const http=serwer(null,null,dane,null,undefined,null,db,wspolna,organizator)
  const {p}=http.wnetrze
  const odczyt=mostUlic(g,{sesja,dziennik:dziennikOne(db,p),zgoda:(k,id)=>aktywne.has(klucz(k.org,id,k.konto))})
  const anonim=sumaPoUsunieciu(db)
  http.once('close',()=>{db.close();g.zamknij()})
  // Próba tylko na koncie z laboratorium. Brak wejścia HTTP do usuwania.
  function usunProbne(konto){
    const stan=new Map(aktywne)
    db.exec('BEGIN IMMEDIATE')
    try{
      for(const [key,u] of stan){
        if(u.konto!==konto)continue
        const e=akcje.find(a=>a.org===u.org&&a.id===u.akcja)
        anonim.odlacz(e,odczyt(u,'akcja'),()=>Number(aktywne.delete(key)),Date.now())
      }
      for(const tabela of ['u3_stan','u3_czas','u3_odcinki'])db.prepare('DELETE FROM '+tabela+' WHERE konto=?').run(konto)
      g.usunKonto(konto,{konto,powod:'decyzja-uzytkownika'},'lab-'+konto)
      db.exec('COMMIT')
    }catch(err){
      if(db.isTransaction)db.exec('ROLLBACK')
      for(const [key,u] of stan)aktywne.set(key,u)
      throw err
    }
  }
  return {http,usunProbne,suma:anonim.suma}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const akcje=process.argv.slice(2).map(f=>JSON.parse(readFileSync(f,'utf8')))
  const {http}=laboratoriumUniverse(akcje)
  http.listen(8191,'127.0.0.1',()=>console.log('Universe • dane testowe • http://127.0.0.1:8191'))
}
