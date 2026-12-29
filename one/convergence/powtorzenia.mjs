import {createHash} from 'node:crypto'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {wyrazne} from '../ten-sam-bieg.mjs'

// Czy te zapisy to jeden trening. Pytanie układa narzędzie przejścia, odpowiada wyłącznie zawodnik, a korzystają z odpowiedzi dziennik,
// licznik akcji i powrót. Do odpowiedzi nic nie ginie i nic nie liczy się dwa razy: biegi ze starej aplikacji są w dzienniku tak, jak tam były,
// a ten, który może powtarzać bieg z One, czeka obok. Odpowiedź można zmienić, bo każdy czasem zaznaczy nie to pole.
//   zapis   {klucze, dzien, godzina, metry, czas, skad, stoi, dawny}. Klucz: stary/<numer>, bieg/<dostawca>/<numer> albo inna/<numer z zegarka>
//           godzina: null, gdy zapis zna tylko dzień. stoi: bieg z planu, o którym decyduje jego przypisanie. dawny: czym był w historii ten zapis,
//           zanim ktokolwiek odpowiedział, żeby dało się do tego wrócić
//   licza   odpowiedź: klucze zapisów, które są osobnymi treningami. Pozostałe to ich powtórzenia
export function tabelaPytan(db){
  db.exec(`CREATE TABLE IF NOT EXISTS dawne_pytania(
    nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,dzien TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN ('czeka','gotowe')),
    zapisy TEXT NOT NULL CHECK(json_valid(zapisy)),podpowiedz TEXT CHECK(podpowiedz IS NULL OR json_valid(podpowiedz)),
    licza TEXT CHECK(licza IS NULL OR json_valid(licza)),czas INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS dawne_pytania_osoby ON dawne_pytania(org,konto,stan,dzien)`)
}
const glowny=z=>z.klucze[0],wpisowy=z=>z.klucze.find(k=>k.startsWith('bieg/'))
// Ten sam skrót, jaki nadaje wpisom historii narzędzie przejścia (migracja/przeklad.mjs).
const odcisk=(dzien,dane)=>createHash('sha256').update(JSON.stringify([dzien,null,dane])).digest('hex')
export const ODPOWIEDZI="SELECT konto,nr,zapisy,licza FROM dawne_pytania WHERE org=? AND stan='gotowe' ORDER BY nr"

// Odpowiedzi jednej organizacji w postaci do szybkiego sprawdzania. wiersze: konto, nr, zapisy, licza.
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
    // Czy osoba odpowiedziała już na pytanie, w którym były oba zapisy. O to samo nikt nie pyta drugi raz.
    pytano(konto,a,b){const x=czyje(konto,a);return [...czyje(konto,b).keys()].some(nr=>x.has(nr))},
    // Czy odpowiadała w ogóle, a gdy podano klucze: czy na pytanie, w którym był ten zapis.
    pytanoO:(konto,klucze=null)=>klucze?czyje(konto,klucze).size>0:osoby.has(konto),
    // Czy uznała ten zapis za powtórzenie.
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
    const tresc=JSON.stringify(g.map(({klucze,dzien,utc,metry,czas,skad,stoi,start,dawny})=>({klucze,dzien,godzina:start==='dzien'?null:utc,metry,czas,skad,...(stoi?{stoi}:{}),...(dawny?{dawny}:{})})))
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
  const kopia=x=>Math.abs(x.metry-z.metry)<=10&&x.czas>0&&Math.abs(x.czas-z.czas)<=2
  return z&&(g.length===2||g.every(x=>x===z||kopia(x)))&&!z.ukryty&&!inne.length&&g.every(x=>x===z||x.start==='dzien'&&wyrazne(x,z))?[glowny(z)]:null
}

// Wpis historii w tej samej postaci i kolejności pól, jaką nada mu następne wczytanie, więc drugi raz nic się nie zmieni.
function przepisz({powod:_,bieg:__,duplikat,brawa,reakcje,...dane},{powod,bieg}){
  return JSON.parse(JSON.stringify({...dane,powod,duplikat,brawa,reakcje,bieg}))
}

export const pytania=({db,importy,p,doDziennika,poZapisie,zegar})=>{
  tabelaPytan(db)
  const sql={
    czekaja:db.prepare("SELECT nr,dzien,zapisy,podpowiedz FROM dawne_pytania WHERE org=? AND konto=? AND stan='czeka' ORDER BY dzien DESC,nr LIMIT 50"),
    gotowe:db.prepare("SELECT nr,dzien,zapisy,licza FROM dawne_pytania WHERE org=? AND konto=? AND stan='gotowe' ORDER BY czas DESC,nr DESC LIMIT 50"),
    jedno:db.prepare('SELECT zapisy FROM dawne_pytania WHERE org=? AND konto=? AND nr=?'),
    ile:db.prepare('SELECT count(*) n FROM dawne_pytania WHERE org=? AND konto=? AND stan=?'),
    odpowiedz:db.prepare("UPDATE dawne_pytania SET stan='gotowe',licza=?,czas=? WHERE nr=?"),
    stary:db.prepare("SELECT stan,dzien,dane FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND id=?"),
    zmien:db.prepare("UPDATE dawne SET stan=?,dane=?,odcisk=? WHERE org=? AND konto=? AND rodzaj='trening' AND id=?")
  }
  const ile=(k,stan='czeka')=>sql.ile.get(k.org,k.konto,stan).n
  // Czy zapis jest dziś w dzienniku: true, false, gdy osoba go schowała, albo undefined, gdy tam nie wszedł.
  function dziennik(sesja){
    const m=p.wykonaj(sesja,'porownaj',{}),stan=new Map(m.historia.map(h=>['bieg/'+h.dostawca+'/'+h.id,h.wersje.at(-1).aktywny]))
    return {wersja:m.wersja,jest:z=>stan.get(wpisowy(z))}
  }
  function lista(sesja,k){
    const {wersja,jest}=dziennik(sesja)
    const pokaz=licza=>z=>{
      const {klucze,dawny,...reszta}=z,teraz=jest(z)
      return {klucz:klucze[0],...reszta,...(teraz===false?{ukryty:true}:{}),...(licza?{liczy:teraz??licza.includes(klucze[0])}:{})}
    }
    return {razem:ile(k),wersja,lista:sql.czekaja.all(k.org,k.konto).map(w=>({nr:w.nr,dzien:w.dzien,podpowiedz:w.podpowiedz&&JSON.parse(w.podpowiedz),zapisy:JSON.parse(w.zapisy).map(pokaz())})),
      odpowiedzi:sql.gotowe.all(k.org,k.konto).map(w=>({nr:w.nr,dzien:w.dzien,zapisy:JSON.parse(w.zapisy).map(pokaz(JSON.parse(w.licza)))}))}
  }
  async function odpowiedz(sesja,k,q){
    wymagaj(Array.isArray(q.odpowiedzi)&&q.odpowiedzi.length>0&&q.odpowiedzi.length<=200&&Number.isSafeInteger(q.wersja),400)
    const {jest}=dziennik(sesja),wycofaj=[],przywroc=[],zmiany=[],byly=new Set()
    for(const o of q.odpowiedzi){
      wymagaj(o&&Object.keys(o).sort().join()==='licza,nr'&&Number.isSafeInteger(o.nr)&&Array.isArray(o.licza),400)
      const w=!byly.has(o.nr)&&sql.jedno.get(k.org,k.konto,o.nr),licza=new Set(o.licza)
      wymagaj(w,409,'To pytanie jest już nieaktualne.')
      byly.add(o.nr)
      const zapisy=JSON.parse(w.zapisy)
      // Pusta odpowiedź ma sens tylko wtedy, gdy osoba już wcześniej schowała jeden z zapisów: pozostałe to powtórzenia biegu, którego nie chce.
      wymagaj(licza.size===o.licza.length&&o.licza.every(x=>zapisy.some(z=>glowny(z)===x))&&(licza.size||zapisy.some(z=>jest(z)===false)),400)
      wymagaj(zapisy.every(z=>!z.stoi||licza.has(glowny(z))===(jest(z)===true)),409,'O biegu połączonym z planem decyduje jego przypisanie do planu.')
      for(const z of zapisy){
        const liczy=licza.has(glowny(z)),[co,id]=glowny(z).split('/')
        if(jest(z)!==undefined){
          const [,dostawca,...nr]=wpisowy(z).split('/')
          if(!z.stoi)(liczy?przywroc:wycofaj).push({dostawca,id:nr.join('/')})
          continue
        }
        if(co!=='stary')continue
        const s=sql.stary.get(k.org,k.konto,id)
        wymagaj(s,409)
        const dane=JSON.parse(s.dane),nowe=przepisz(dane,liczy?z.dawny??{}:{powod:'juz-w-one'}),stan=nowe.bieg?'czeka':'historia'
        if(stan!==s.stan||nowe.powod!==dane.powod)zmiany.push([stan,JSON.stringify(nowe),odcisk(s.dzien,nowe),id])
      }
    }
    importy.powtorzenia(p,sesja,{wersja:q.wersja,wycofaj,przywroc},()=>{
      for(const [stan,dane,skrot,id] of zmiany)sql.zmien.run(stan,dane,skrot,k.org,k.konto,id)
      for(const o of q.odpowiedzi)sql.odpowiedz.run(JSON.stringify(o.licza),zegar(),o.nr)
    })
    await doDziennika(k)
    poZapisie(p.kontekst(sesja))
    return {zostalo:ile(k)}
  }
  return {ile,lista,odpowiedz}
}
