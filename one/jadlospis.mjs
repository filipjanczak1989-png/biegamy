import {createHash} from 'node:crypto'
import {posilki,sprawdzPosilek,skladPorcji,celEnergii} from './posilki.mjs'
import {sprawdzMikro} from './mikro.mjs'
import {dzis,data,dodaj} from './plan-zawodnika.mjs'

// Jadłospis na kolejne dni i lista zakupów z niego. To zamiar, a nie dziennik: do kalorii dnia posiłek wchodzi dopiero wtedy, gdy zawodnik zapisze go
// zwykłym „wpisPosilku” pod tym samym kluczem. Dzięki temu „zjedzone” wynika z dziennika i nie ma drugiego stanu, który mógłby się rozjechać.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź jadłospis.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/,WSTECZ=7,NAPRZOD=60,POSILKOW=1000,WLASNYCH=100
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const nazwaOk=(t,max)=>typeof t==='string'&&t.trim()===t&&t.length>0&&t.length<=max&&!/[\u0000-\u001f\u007f]/.test(t)
const maly=t=>t.toLowerCase()

export function jadlospis(db){
  db.exec(`CREATE TABLE IF NOT EXISTS jadlospis(
    org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,dzien TEXT NOT NULL,pora INTEGER NOT NULL,nazwa TEXT NOT NULL,gramy INTEGER,
    etykieta TEXT CHECK(json_valid(etykieta)),skladniki TEXT NOT NULL CHECK(json_valid(skladniki)),kupione TEXT NOT NULL CHECK(json_valid(kupione)),zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS zakupy(
    org TEXT NOT NULL,konto TEXT NOT NULL,wersja INTEGER NOT NULL,dane TEXT NOT NULL CHECK(json_valid(dane)),zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto)
  ) STRICT`)
  const okres=db.prepare('SELECT * FROM jadlospis WHERE org=? AND konto=? AND dzien>=? AND dzien<=? ORDER BY dzien,pora,zapisano,id'),jeden=db.prepare('SELECT * FROM jadlospis WHERE org=? AND konto=? AND id=?')
  const ile=db.prepare('SELECT count(*) n FROM jadlospis WHERE org=? AND konto=?'),zapisz=db.prepare('INSERT OR REPLACE INTO jadlospis VALUES(?,?,?,?,?,?,?,?,?,?,?,?)'),usun=db.prepare('DELETE FROM jadlospis WHERE org=? AND konto=? AND id=?')
  const stareUsun=db.prepare('DELETE FROM jadlospis WHERE org=? AND konto=? AND dzien<?')
  const wDzienniku=db.prepare("SELECT 1 FROM zdarzenia WHERE org=? AND konto=? AND autor='zawodnik' AND klucz=? AND rodzaj IN ('posilek','porcja')")
  const kuchnia=db.prepare('SELECT dane FROM prywatna_kuchnia WHERE org=? AND konto=?')
  const stanZakupow=db.prepare('SELECT wersja,dane FROM zakupy WHERE org=? AND konto=?'),zapiszZ=db.prepare('INSERT OR REPLACE INTO zakupy VALUES(?,?,?,?,?)'),kupione=db.prepare('UPDATE jadlospis SET kupione=? WHERE org=? AND konto=? AND id=?')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const zawodnik=(p,s)=>{
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  const zjedzony=w=>!!wDzienniku.get(w.org,w.konto,w.id)
  const wZakresie=d=>data(d)&&d>=dodaj(dzis(),-WSTECZ)&&d<=dodaj(dzis(),NAPRZOD)
  const kcal=w=>w.etykieta?skladPorcji(w.gramy,w.etykieta.kcal,[]).energia:null
  const czytaj=w=>({...w,etykieta:JSON.parse(w.etykieta),skladniki:JSON.parse(w.skladniki),kupione:JSON.parse(w.kupione)})
  // Tydzień od wybranego dnia. Posiłek bez podanych wartości nie jest zerem, więc suma mówi, ile posiłków pomija.
  function planPosilkow(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'od')&&data(q.od)&&q.od>=dodaj(dzis(),-366)&&q.od<=dodaj(dzis(),NAPRZOD))
    const l=okres.all(k.org,k.konto,q.od,dodaj(q.od,6)).map(czytaj),w=kuchnia.get(k.org,k.konto),cele=w?JSON.parse(w.dane):{cele:[]}
    return {dzis:dzis(),od:q.od,posilki,dni:Array.from({length:7},(_,i)=>dodaj(q.od,i)).map(d=>{
      const x=l.filter(w=>w.dzien===d),znane=x.filter(w=>w.etykieta),makro=znane.map(w=>skladPorcji(w.gramy,w.etykieta.kcal,[w.etykieta.bialko,w.etykieta.tluszcz,w.etykieta.wegle]).dziesiate)
      return {dzien:d,cel:celEnergii(cele,d),kcal:znane.length?znane.reduce((n,w)=>n+kcal(w),0):null,makro:znane.length?[0,1,2].map(i=>makro.reduce((n,m)=>n+m[i],0)/10):null,bezWartosci:x.length-znane.length,
        lista:x.map(w=>({id:w.id,wersja:w.wersja,pora:w.pora,nazwa:w.nazwa,gramy:w.gramy,kcal:kcal(w),etykieta:w.etykieta,skladniki:w.skladniki,zjedzony:zjedzony(w)}))}
    })}
  }
  function zapiszWJadlospisie(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja','dzien','pora','nazwa','gramy','etykieta','skladniki')&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,0,1e9)&&wZakresie(q.dzien)&&liczba(q.pora,0,posilki.length-1)&&nazwaOk(q.nazwa,80))
    wymagaj(Array.isArray(q.skladniki)&&q.skladniki.length<=20&&q.skladniki.every(x=>klucze(x,'nazwa','gramy')&&nazwaOk(x.nazwa,80)&&liczba(x.gramy,1,5000)))
    let e=null
    if(q.etykieta===null)wymagaj(q.gramy===null)
    else{
      const {mikro=null,...makro}=q.etykieta??{}
      wymagaj(klucze(makro,'kcal','bialko','tluszcz','wegle'))
      sprawdzPosilek('porcja',{data:q.dzien,pora:q.pora,klucz:q.id,gramy:q.gramy,...makro},q.dzien)
      e={...makro,...(mikro===null?{}:{mikro:sprawdzMikro(mikro,makro)??undefined})}
    }
    const tresc=[q.dzien,q.pora,q.nazwa,q.gramy,JSON.stringify(e),JSON.stringify(q.skladniki.map(({nazwa,gramy})=>({nazwa,gramy})))]
    return transakcja(()=>{
      const byl=jeden.get(k.org,k.konto,q.id)
      if(byl&&byl.wersja===q.wersja+1&&JSON.stringify([byl.dzien,byl.pora,byl.nazwa,byl.gramy,byl.etykieta,byl.skladniki])===JSON.stringify(tresc))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja&&!(byl&&zjedzony(byl)),409)
      stareUsun.run(k.org,k.konto,dodaj(dzis(),-366))
      wymagaj(byl||ile.get(k.org,k.konto).n<POSILKOW,413)
      zapisz.run(k.org,k.konto,q.id,q.wersja+1,...tresc,'[]',Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  function usunZJadlospisu(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja')&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,1,1e9))
    return transakcja(()=>{
      const byl=jeden.get(k.org,k.konto,q.id)
      wymagaj(!byl||byl.wersja===q.wersja,409)
      return {usunieto:usun.run(k.org,k.konto,q.id).changes>0}
    })
  }
  // Kopia dnia albo tygodnia. Klucz kopii wynika z oryginału i dnia, więc powtórne kliknięcie niczego nie dubluje.
  function kopiujJadlospis(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'z','do','dni')&&data(q.z)&&[1,7].includes(q.dni)&&q.z!==q.do&&wZakresie(q.do)&&wZakresie(dodaj(q.do,q.dni-1)))
    return transakcja(()=>{
      const l=okres.all(k.org,k.konto,q.z,dodaj(q.z,q.dni-1)),przesun=Math.round((Date.parse(q.do)-Date.parse(q.z))/86400000)
      wymagaj(l.length,404)
      wymagaj(ile.get(k.org,k.konto).n+l.length<=POSILKOW,413)
      let n=0
      for(const w of l){
        const d=dodaj(w.dzien,przesun),id=createHash('sha256').update(w.id+d).digest('hex').slice(0,32)
        if(jeden.get(k.org,k.konto,id))continue
        zapisz.run(k.org,k.konto,id,1,d,w.pora,w.nazwa,w.gramy,w.etykieta,w.skladniki,'[]',Date.now())
        n++
      }
      return {skopiowano:n,byly:l.length-n}
    })
  }
  // Zakupy liczą się z jadłospisu za każdym razem. „Kupione” stoi przy składniku konkretnego posiłku, więc nie znika ze zmianą okresu,
  // a posiłek dodany później zostawia na liście tylko to, czego jeszcze brakuje.
  function listaZakupow(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'od','dni')&&data(q.od)&&liczba(q.dni,1,14))
    const l=okres.all(k.org,k.konto,q.od,dodaj(q.od,q.dni-1)).filter(w=>!zjedzony(w)).map(czytaj),razem=new Map()
    for(const w of l)for(const x of w.skladniki){
      const n=maly(x.nazwa),b=razem.get(n)??{nazwa:x.nazwa,gramy:0,mam:0,do:[],posilki:[]}
      b.gramy+=x.gramy
      if(w.kupione.includes(n))b.mam+=x.gramy
      if(!b.do.includes(w.nazwa))b.do.push(w.nazwa)
      if(!b.posilki.includes(w.id))b.posilki.push(w.id)
      razem.set(n,b)
    }
    const z=stanZakupow.get(k.org,k.konto)
    return {wersja:z?.wersja??0,od:q.od,do:dodaj(q.od,q.dni-1),posilkow:l.length,bezSkladnikow:[...new Set(l.filter(w=>!w.skladniki.length).map(w=>w.nazwa))],wlasne:z?JSON.parse(z.dane):[],
      pozycje:[...razem.values()].sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl'))}
  }
  // Osoba odhacza to, co widzi: składnik i posiłki, z których powstała pozycja. Posiłek dodany w międzyczasie zostaje do kupienia.
  function odhaczZakup(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'nazwa','posilki','kupione')&&nazwaOk(q.nazwa,80)&&typeof q.kupione==='boolean'&&Array.isArray(q.posilki)&&q.posilki.length>0&&q.posilki.length<=100&&q.posilki.every(x=>typeof x==='string'&&ID.test(x)))
    const n=maly(q.nazwa)
    return transakcja(()=>{
      for(const id of q.posilki){
        const w=jeden.get(k.org,k.konto,id),x=w&&czytaj(w)
        wymagaj(x?.skladniki.some(v=>maly(v.nazwa)===n),409)
        kupione.run(JSON.stringify([...x.kupione.filter(v=>v!==n),...(q.kupione?[n]:[])]),k.org,k.konto,id)
      }
      return {kupione:q.kupione}
    })
  }
  function zapiszZakupy(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'wersja','wlasne')&&liczba(q.wersja,0,1e9)&&Array.isArray(q.wlasne)&&q.wlasne.length<=WLASNYCH&&q.wlasne.every(x=>klucze(x,'nazwa','kupione')&&nazwaOk(x.nazwa,80)&&typeof x.kupione==='boolean'))
    const dane=JSON.stringify(q.wlasne.map(({nazwa,kupione})=>({nazwa,kupione})))
    return transakcja(()=>{
      const z=stanZakupow.get(k.org,k.konto)
      if(z&&z.wersja===q.wersja+1&&z.dane===dane)return {wersja:z.wersja,ponowienie:true}
      wymagaj((z?.wersja??0)===q.wersja,409)
      zapiszZ.run(k.org,k.konto,q.wersja+1,dane,Date.now())
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  return {polecenia:{planPosilkow,zapiszWJadlospisie,usunZJadlospisu,kopiujJadlospis,listaZakupow,odhaczZakup,zapiszZakupy}}
}
