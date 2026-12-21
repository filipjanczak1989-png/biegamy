import {createHash} from 'node:crypto'
import {dziennikOne} from './one.mjs'
import {historia} from './historia.mjs'
import {aktywnosci,definicje,wymagaj} from './reguly.mjs'
import {spolecznosc} from './spolecznosc.mjs'
import {polecenie} from './polecenia.mjs'
import {okresy,postep} from './postep.mjs'
import {celTygodnia} from '../cele.mjs'
import {dziedzictwo} from './wydarzenia.mjs'

// Projekcja do istniejącej skrzynki. Przechowujemy wyłącznie potwierdzenia odczytu.
export function zdarzenia(org,stan,medale,cele,wyzwania){
  const {kto}=stan,lista=[]
  const dodaj=(typ,id)=>{
    const nr=createHash('sha256').update(JSON.stringify([org,kto,typ,id])).digest('hex')
    lista.push({nr,typ})
  }
  const widac=id=>stan.osoby.some(o=>o.id===id)
  for(const r of stan.relacje){
    const id=r.id??[r.od,r.do,r.kiedy]
    if(r.do===kto&&widac(r.od)&&r.typ==='zapros')dodaj('Zaproszenie do znajomych',id)
    if(r.do===kto&&widac(r.od)&&r.typ==='obserwuj')dodaj('Nowy obserwujący',id)
    if(r.od===kto&&widac(r.do)&&r.typ==='znajomi')dodaj('Przyjęte zaproszenie',id)
  }
  for(const p of stan.wpisy)if(p.autor===kto&&!p.ukryty&&p.widok!=='prywatny'){
    for(const k of p.komentarze)if(k.autor!==kto&&
      (p.widok==='publiczny'||stan.osoby.some(o=>o.id===k.autor&&o.znajomy)))dodaj('Komentarz',k.id)
  }
  for(const d of stan.pojedynki){
    if(!widac(d.od)||!widac(d.do))continue
    if(d.do===kto&&d.stan==='oczekuje')dodaj('Zaproszenie do pojedynku',d.id)
    if(d.stan==='koniec')dodaj('Rozstrzygnięcie pojedynku',d.id)
  }
  for(const b of medale)if(b.stan==='ważna')dodaj('Zdobyta odznaka',b.id)
  for(const o of cele)for(const k of o.osiagniete)dodaj('Osiągnięty cel',[o.okres,o.start,k,stan.cele?.[k]])
  for(const w of wyzwania)if(w.procent>=100)dodaj('Ukończone wyzwanie',[w.okres,w.id,w.start])
  return lista
}
// Nigdy nie mieszaj decyzji dotyczącej importu z medalem za mobilność.
export function uzgodnij(lista,zmiany){
  const ostatnie=new Map(zmiany.filter(z=>z.zrodlo==='import').map(z=>[z.id,z]))
  return lista.map(b=>{
    const z=ostatnie.get(b.id)
    if(!z||b.decyzje.length)return b
    return {...b,stan:z.status==='unieważniona'?z.status:b.stan,one:z}
  })
}
export function most(db,p,zegar=Date.now,oceny=async()=>[]){
  const one=dziennikOne(db,p,zegar)
  const grupa=spolecznosc(db,{zegar,logi:(org,kto,zakres,podmiot)=>{
    const m=podmiot.migawka
    wymagaj(m.org===org&&m.konto===kto&&zakres==='pisanie')
    return m.zmiany
  }})
  db.exec('CREATE TABLE IF NOT EXISTS heritage_odczyt(org TEXT,konto TEXT,nr TEXT,PRIMARY KEY(org,konto,nr))')
  async function wykonaj(s,q){
    const m=one.odczyt(s),t=zegar(),h=historia(db,m)
    const podmiot={org:m.org,kto:m.konto,migawka:m,sprawdz:m.sprawdzAktualnosc}
    if(q.typ==='akcje'){polecenie(q);return dziedzictwo()}
    if(!['sport','skrzynka','przeczytano'].includes(q.typ)){
      polecenie(q)
      if(['wejdz','wyjdz','logo','przelicz'].includes(q.typ))throw Object.assign(Error(),{kod:403})
      return q.typ==='stan'?grupa.czytaj(podmiot):grupa.zmien(podmiot,q)
    }
    const decyzje=await oceny(s.id)
    m.sprawdzAktualnosc()
    const stan=grupa.czytaj(podmiot)
    const cele=okresy(m.zmiany,t,{tydzien:stan.cele})
    const post=postep(m.zmiany,t,stan.cele)
    if(q.typ==='sport'){
      polecenie(q)
      const wynik=await h.ocenMigawke(m,t,{znajomi:stan.osoby.filter(o=>o.znajomy).length,
        obserwowani:stan.osoby.filter(o=>o.obserwuje).length})
      m.sprawdzAktualnosc()
      const biegi=aktywnosci(m.zmiany,t)
      return {maksimum:biegi.reduce((m,z)=>Math.max(m,z.metry),0),celImportu:celTygodnia({cel:m.cel,metry:biegi.map(b=>b.metry)}),
        historia:uzgodnij(wynik.lista,decyzje),spelnione:wynik.spelnione,wersja:m.wersja,
        katalog:definicje.filter(b=>!b.bez_reguly&&(!b.hidden||wynik.lista.some(x=>x.id===b.id))),
        cele,post,biegi:biegi.map(({id,metry,sekundy,zrodlo,utc})=>({id,metry,sekundy,zrodlo,utc}))}
    }
    wymagaj(Object.keys(q).length===(q.typ==='skrzynka'?1:2))
    const wyzwania=cele.slice(0,2).flatMap(({okres,start})=>post[okres].map(w=>({...w,okres,start})))
    const lista=zdarzenia(m.org,stan,uzgodnij(h.odczyt().lista,decyzje),cele,wyzwania)
    const args=[m.org,m.konto]
    m.sprawdzAktualnosc()
    if(q.typ==='przeczytano'){
      wymagaj(lista.some(w=>w.nr===q.nr))
      db.prepare('INSERT OR IGNORE INTO heritage_odczyt VALUES(?,?,?)').run(...args,q.nr)
    }
    const znane=new Set(db.prepare('SELECT nr FROM heritage_odczyt WHERE org=? AND konto=?').all(...args).map(x=>x.nr))
    return lista.map(w=>({...w,nowa:!znane.has(w.nr)}))
  }
  return wykonaj
}
