import {createHash} from 'node:crypto'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {wyrazne} from '../ten-sam-bieg.mjs'

// Czy te zapisy to jeden trening. Pytanie układa narzędzie przejścia, odpowiada wyłącznie zawodnik, a korzystają z odpowiedzi dziennik,
// licznik akcji i powrót. Do odpowiedzi nic nie ginie i nic nie liczy się dwa razy: biegi ze starej aplikacji są w dzienniku tak, jak tam były,
// a ten, który może powtarzać bieg z One, czeka obok.
//   zapis   {klucze, dzien, godzina, metry, czas, skad, stoi}. Klucz: stary/<numer>, bieg/<dostawca>/<numer> albo inna/<numer z zegarka>
//           godzina: null, gdy zapis zna tylko dzień. stoi: bieg z planu, którego nie da się tu wycofać. ukryty: osoba schowała go w dzienniku
//   licza   odpowiedź: klucze zapisów, które są osobnymi treningami. Pozostałe to ich powtórzenia
export function tabelaPytan(db){
  db.exec(`CREATE TABLE IF NOT EXISTS dawne_pytania(
    nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,dzien TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN ('czeka','gotowe')),
    zapisy TEXT NOT NULL CHECK(json_valid(zapisy)),podpowiedz TEXT CHECK(podpowiedz IS NULL OR json_valid(podpowiedz)),
    licza TEXT CHECK(licza IS NULL OR json_valid(licza)),czas INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS dawne_pytania_osoby ON dawne_pytania(org,konto,stan,dzien)`)
}
const glowny=z=>z.klucze[0]
// Ten sam skrót, jaki nadaje wpisom historii narzędzie przejścia (migracja/przeklad.mjs).
const odcisk=(dzien,dane)=>createHash('sha256').update(JSON.stringify([dzien,null,dane])).digest('hex')
export const ODPOWIEDZI="SELECT konto,nr,zapisy,licza FROM dawne_pytania WHERE org=? AND stan='gotowe' ORDER BY nr"

// Odpowiedzi jednej organizacji w postaci do szybkiego sprawdzania pary. wiersze: konto, nr, zapisy, licza.
export function odpowiedzi(wiersze){
  const osoby=new Map()
  for(const w of wiersze){
    if(!osoby.has(w.konto))osoby.set(w.konto,new Map())
    const licza=new Set(JSON.parse(w.licza)),mapa=osoby.get(w.konto)
    for(const z of JSON.parse(w.zapisy))for(const k of z.klucze){
      if(!mapa.has(k))mapa.set(k,new Map())
      mapa.get(k).set(w.nr,z.klucze.some(x=>licza.has(x)))
    }
  }
  const czyje=(konto,klucze)=>new Map(klucze.flatMap(k=>[...osoby.get(konto)?.get(k)??[]]))
  return {
    // osobne: osoba uznała oba za prawdziwe treningi. ten sam: choć jeden z nich to powtórzenie. null: nikt o tę parę nie pytał.
    para(konto,a,b){
      const x=czyje(konto,a)
      let wynik=null
      for(const [nr,liczy] of czyje(konto,b))if(x.has(nr))wynik=liczy&&x.get(nr)?'osobne':'ten sam'
      return wynik
    },
    odpada:(konto,klucze)=>[...czyje(konto,klucze).values()].some(liczy=>!liczy)
  }
}

// Zapisy połączone wątpliwościami tworzą jedno pytanie: dwa równe biegi dnia i jeden wpis ręczny to nie dwa pytania, tylko jedno.
export function ulozPytania(db,{org,konto,pary,teraz}){
  const rodzic=new Map(),zapisy=new Map(),korzen=k=>{while(rodzic.get(k)!==k)k=rodzic.get(k);return k}
  for(const p of pary){
    for(const z of p)if(!rodzic.has(glowny(z))){rodzic.set(glowny(z),glowny(z));zapisy.set(glowny(z),z)}
    rodzic.set(korzen(glowny(p[0])),korzen(glowny(p[1])))
  }
  const grupy=new Map()
  for(const [k,z] of zapisy)grupy.set(korzen(k),[...(grupy.get(korzen(k))??[]),z])
  const nowe=[...grupy.values()].map(g=>g.sort((a,b)=>a.utc-b.utc||(glowny(a)<glowny(b)?-1:1)))
  const stare=new Map(db.prepare("SELECT nr,zapisy FROM dawne_pytania WHERE org=? AND konto=? AND stan='czeka'").all(org,konto).map(w=>[w.zapisy,w.nr]))
  const wstaw=db.prepare("INSERT INTO dawne_pytania(org,konto,dzien,stan,zapisy,podpowiedz,czas) VALUES(?,?,?,'czeka',?,?,?)")
  for(const g of nowe){
    const tresc=JSON.stringify(g.map(({klucze,dzien,utc,metry,czas,skad,stoi,ukryty,start})=>({klucze,dzien,godzina:start==='dzien'?null:utc,metry,czas,skad,...(ukryty?{ukryty}:stoi?{stoi}:{})})))
    if(stare.delete(tresc))continue
    const p=podpowiedz(g)
    wstaw.run(org,konto,g[0].dzien,tresc,p&&JSON.stringify(p),teraz)
  }
  // Pytanie, którego powód zniknął albo skład się zmienił, nie czeka dalej.
  for(const nr of stare.values())db.prepare('DELETE FROM dawne_pytania WHERE nr=?').run(nr)
  return nowe.length
}
// Zapis z zegarka i jego niemal dokładna kopia z ręki. Wszystko inne osoba ocenia bez naszej podpowiedzi.
function podpowiedz(g){
  const [z,...inne]=g.filter(x=>x.start==='urzadzenie')
  return g.length===2&&z&&!z.ukryty&&!inne.length&&g.every(x=>x===z||x.start==='dzien'&&wyrazne(x,z))?[glowny(z)]:null
}

export const pytania=({db,importy,p,doDziennika,poZapisie,zegar})=>{
  tabelaPytan(db)
  const sql={
    czekaja:db.prepare("SELECT nr,dzien,zapisy,podpowiedz FROM dawne_pytania WHERE org=? AND konto=? AND stan='czeka' ORDER BY dzien DESC,nr LIMIT ?"),
    ile:db.prepare("SELECT count(*) n FROM dawne_pytania WHERE org=? AND konto=? AND stan='czeka'"),
    odpowiedz:db.prepare("UPDATE dawne_pytania SET stan='gotowe',licza=?,czas=? WHERE nr=?"),
    stary:db.prepare("SELECT stan,dzien,dane FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND id=?"),
    zmien:db.prepare("UPDATE dawne SET stan=?,dane=?,odcisk=? WHERE org=? AND konto=? AND rodzaj='trening' AND id=?")
  }
  const ile=k=>sql.ile.get(k.org,k.konto).n
  function lista(sesja,k){
    return {razem:ile(k),wersja:p.wykonaj(sesja,'porownaj',{}).wersja,lista:sql.czekaja.all(k.org,k.konto,50).map(w=>({nr:w.nr,dzien:w.dzien,podpowiedz:w.podpowiedz&&JSON.parse(w.podpowiedz),
      zapisy:JSON.parse(w.zapisy).map(({klucze,...z})=>({klucz:klucze[0],...z}))}))}
  }
  async function odpowiedz(sesja,k,q){
    wymagaj(Array.isArray(q.odpowiedzi)&&q.odpowiedzi.length>0&&q.odpowiedzi.length<=200&&Number.isSafeInteger(q.wersja),400)
    const czeka=new Map(sql.czekaja.all(k.org,k.konto,-1).map(w=>[w.nr,JSON.parse(w.zapisy)])),wycofaj=[],zmiany=[]
    for(const o of q.odpowiedzi){
      wymagaj(o&&Object.keys(o).sort().join()==='licza,nr'&&Array.isArray(o.licza),400)
      const zapisy=czeka.get(o.nr),licza=new Set(o.licza)
      wymagaj(zapisy,409,'To pytanie jest już nieaktualne.')
      // Schowany bieg nie wraca tą drogą. Pusta odpowiedź ma sens tylko przy nim: ten zapis to też powtórzenie biegu, którego osoba nie chce.
      wymagaj(licza.size===o.licza.length&&o.licza.every(x=>zapisy.some(z=>glowny(z)===x&&!z.ukryty))&&(licza.size||zapisy.some(z=>z.ukryty)),400)
      wymagaj(zapisy.every(z=>!z.stoi||licza.has(glowny(z))),409,'Bieg z planu wycofasz w jego przypisaniu do planu.')
      czeka.delete(o.nr)
      for(const z of zapisy){
        const liczy=licza.has(glowny(z)),[co,...reszta]=glowny(z).split('/')
        if(co==='bieg'&&!liczy)wycofaj.push({dostawca:reszta[0],id:reszta.slice(1).join('/')})
        if(co!=='stary')continue
        const w=sql.stary.get(k.org,k.konto,reszta[0]),dane=w&&JSON.parse(w.dane)
        wymagaj(w,409)
        if(w.stan==='dziennik'){if(!liczy)wycofaj.push({dostawca:dane.bieg.dostawca,id:dane.bieg.id});continue}
        // Ta sama postać, jaką nada wpisowi następne wczytanie, więc drugi raz nic się nie zmieni.
        if(liczy&&w.stan!=='pytanie')continue
        const nowe=Object.fromEntries(Object.entries(dane).filter(([x])=>liczy?x!=='powod':x!=='bieg').map(([x,v])=>[x,x==='powod'?'juz-w-one':v]))
        zmiany.push([liczy?'czeka':'historia',JSON.stringify(nowe),odcisk(w.dzien,nowe),reszta[0]])
      }
    }
    importy.powtorzenia(p,sesja,{wersja:q.wersja,wycofaj},()=>{
      for(const [stan,dane,skrot,id] of zmiany)sql.zmien.run(stan,dane,skrot,k.org,k.konto,id)
      for(const o of q.odpowiedzi)sql.odpowiedz.run(JSON.stringify(o.licza),zegar(),o.nr)
    })
    const wynik=await doDziennika(k)
    poZapisie(p.kontekst(sesja))
    return {ukryte:wycofaj.length,dodane:wynik.zapisane,zostalo:ile(k)}
  }
  return {ile,lista,odpowiedz}
}
