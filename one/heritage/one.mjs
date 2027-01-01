import {start} from '../ten-sam-bieg.mjs'
import {typBiegu} from './typ.mjs'
import {createHash} from 'node:crypto'
import {aktywnosci,wymagaj} from './reguly.mjs'

// Dawny kontrakt odczytu prezentował domyślną nazwę. Nie jest to dowód typu
// dla reguł odznak. Odróżniamy brak informacji od świadomie wybranego biegu.
// Etykieta to rodzaj z dziennika One: słowo zawodnika albo jednostka planu. Gdy One ją podaje, jej brak też jest odpowiedzią.
function rodzaj(z,dostawca,etykiety,para){
  const e=etykiety?.get(para)
  if(e)return {typ:typBiegu({dostawca,typTreningu:e})}
  if((dostawca==='fit'||etykiety)&&z.typTreningu===undefined)return {typ:'Spokojny',bezTypuFIT:true}
  return {typ:typBiegu({...z,dostawca})}
}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const klucz=w=>JSON.stringify([w.dostawca,w.id])
// APP-003. One od 27025352 dołącza czas, ruch i nazwę do każdej rewizji.
// Odtworzenie starej postaci jest dopuszczalne tylko dla prefiksu bez korekty opisu.
const dawne=lista=>lista.map(({czas,ruch,nazwa,...z})=>z)
function zgodnaMigawka(m,h){
  if(!m.historia.some(a=>a.wersje.some(z=>Object.hasOwn(z,'czas'))))return false
  if(m.historia.some(a=>a.wersje.some(z=>z.typ==='opis')))return false
  return hash([m.wpisy,m.historia.map(a=>({...a,wersje:dawne(a.wersje)}))])===h
}
// Próba kontraktu w Convergence, do przyjęcia przez właściciela Heritage. Przypisanie do planu nie jest pomiarem: społeczność go nie dostaje,
// a jego zmiana (zgoda na plan, nowy trener) nie zmienia podpisu dziennika. Wcześniejsze wydanie podpisywało wpisy razem z nim, więc przyjmujemy też tamten podpis.
const bezPlanu=({przypisanie,...w})=>w
const pomiary=m=>Array.isArray(m?.wpisy)&&Array.isArray(m.historia)?{...m,wpisy:m.wpisy.map(bezPlanu),historia:m.historia.map(a=>({...a,wersje:a.wersje.map(bezPlanu)}))}:m
function podpisZPlanem(m,h){
  const ostatnie=new Map(m.historia.map(a=>[klucz(a),a.wersje.at(-1)]))
  const wpisy=m.wpisy.map(w=>Object.hasOwn(w,'przypisanie')?{...w,przypisanie:ostatnie.get(klucz(w)).przypisanie}:w)
  return wpisy.some(w=>Object.hasOwn(w,'przypisanie'))&&[m.wpisy,wpisy].some(l=>hash([l,m.historia])===h)
}
// Wpisy z bramki One niosą start, strefę i dzień w każdej rewizji. Nowy pomiar tej samej aktywności
// wnosi wyłącznie decyzja One "korekta FIT". Każda inna zmiana startu, dnia lub czasu to podmiana.
const START=['utc','strefa','dzien']
const wlasnyStart=v=>v.some(z=>Object.hasOwn(z,'utc'))
function czasy(v,w,dostawca){
  if(!v.some(z=>Object.hasOwn(z,'czas')||z.typ==='opis')){wymagaj(!wlasnyStart(v));return}
  const wlasny=wlasnyStart(v)
  for(const [i,z] of v.entries()){
    wymagaj(Number.isSafeInteger(z.czas)&&z.czas>0&&
      (z.ruch===null||Number.isSafeInteger(z.ruch)&&z.ruch>=0&&z.ruch<=z.czas)&&typeof z.nazwa==='string')
    if(wlasny)wymagaj(Number.isSafeInteger(z.utc)&&typeof z.strefa==='string'&&z.strefa&&/^\d{4}-\d\d-\d\d$/.test(z.dzien))
    if(!i){wymagaj(z.typ==='import'&&z.nazwa===''&&z.aktywny);continue}
    const a=v[i-1]
    const zmiana=z.czas!==a.czas||z.ruch!==a.ruch||z.nazwa!==a.nazwa
    const przesuniety=wlasny&&START.some(k=>z[k]!==a[k])
    if(z.typ==='korekta FIT')wymagaj(dostawca==='fit'&&wlasny&&z.aktywny&&z.ruch===a.ruch&&z.nazwa===a.nazwa)
    else if(z.typ==='opis')wymagaj(zmiana&&!przesuniety&&z.aktywny&&a.aktywny&&z.metry===a.metry)
    else wymagaj(!zmiana&&!przesuniety)
  }
  const z=v.at(-1)
  if(w)wymagaj(w.czas===z.czas&&w.ruch===z.ruch&&(w.nazwa??'')===z.nazwa&&(!wlasny||START.every(k=>w[k]===z[k])))
}
// One może wycofać całe źródło przy ponownej decyzji o duplikacie.
// Sprawdzamy prefiksy osobno dla każdego importu, nie kolejność między nimi.
export function dziennikOne(db,p,zegar=Date.now,rodzaje=null){
  db.exec(`CREATE TABLE IF NOT EXISTS heritage_import(
    nr INTEGER PRIMARY KEY, org TEXT,konto TEXT,para TEXT,n INTEGER,podpis TEXT,pomiar TEXT,
    UNIQUE(org,konto,para));
    CREATE TABLE IF NOT EXISTS heritage_stan(org TEXT,konto TEXT,v INTEGER,h TEXT,PRIMARY KEY(org,konto))`)
  const stan=db.prepare('SELECT v,h FROM heritage_stan WHERE org=? AND konto=?')
  const wpis=db.prepare('SELECT * FROM heritage_import WHERE org=? AND konto=? AND para=?')
  const zapisz=db.prepare(`INSERT INTO heritage_import(org,konto,para,n,podpis,pomiar) VALUES(?,?,?,?,?,?)
    ON CONFLICT(org,konto,para) DO UPDATE SET n=excluded.n,podpis=excluded.podpis,pomiar=excluded.pomiar RETURNING nr`)
  function dostep(s){
    const k=p.kontekst(s.id)
    if(k.rola!=='zawodnik'||k.rewizja!==s.rewizja||!(k.wygasa>zegar())||k.zablokowane)
      throw Object.assign(Error('Sesja niedostępna'),{kod:403})
    return {org:k.org,konto:k.konto,rewizja:k.rewizja}
  }
  function odczyt(s){
    const k=dostep(s)
    function pobierz(){
      wymagaj(hash(dostep(s))===hash(k))
      const m=p.wykonaj(s.id,'porownaj',{})
      wymagaj(hash(dostep(s))===hash(k))
      if(m.para)throw Object.assign(Error('Najpierw rozstrzygnij import'),{kod:409})
      wymagaj(Number.isSafeInteger(m.wersja)&&m.wersja>=0)
      return m
    }
    return przyjmij(k,pobierz,rodzaje?.(s.id))
  }
  // Port wewnętrzny serwera. Dostawca obu stron weryfikuje zakres pojedynku.
  function przyjmij(k,odbierz,etykiety){
    const pobierz=()=>pomiary(odbierz()),calosc=odbierz()
    const args=[k.org,k.konto],m=pomiary(calosc),h=hash([m.wpisy,m.historia]),wersja=m.wersja,cel=m.cel
    function sprawdzAktualnosc(){
      const teraz=pobierz(),v=stan.get(...args)
      wymagaj(teraz.cel===cel&&v?.v===wersja&&v.h===h&&teraz.wersja===wersja&&hash([teraz.wpisy,teraz.historia])===h)
    }
    wymagaj(!m.para&&Number.isSafeInteger(wersja)&&wersja>=0)
    const zmiany=[]
    const zewnatrz=!db.isTransaction
    db.exec('SAVEPOINT import_one')
    try{
      const prev=stan.get(...args)
      wymagaj(!prev||wersja>prev.v||wersja===prev.v&&(h===prev.h||zgodnaMigawka(m,prev.h)||podpisZPlanem(calosc,prev.h)))
      const mapa=new Map(m.wpisy.map(w=>[klucz(w),w])),znane=new Set()
      wymagaj(mapa.size===m.wpisy.length)
      for(const [i,a] of m.historia.entries()){
        const para=klucz(a),w=mapa.get(para),v=a.wersje
        wymagaj(!znane.has(para)&&[a.id,a.dostawca].every(x=>typeof x==='string'&&x.length)&&
          ['gps','sprzet','recznie'].includes(a.zrodlo)&&v.length>0&&
          v.every((z,i)=>z.wersja===i+1&&typeof z.aktywny==='boolean'&&Number.isSafeInteger(z.metry)&&z.metry>=0))
        znane.add(para)
        wymagaj(v.at(-1).aktywny===!!w)
        const stary=wpis.get(...args,para)
        // Dzień pierwszej rewizji jest niezmienny. Bieżący dzień może przesunąć korekta FIT,
        // a jego zmianę obejmuje podpis samej rewizji.
        const podpis=lista=>hash([a.zrodlo,v[0].dzien??a.dzien,lista])
        czasy(v,w,a.dostawca)
        if(w)wymagaj(w.typTreningu===v.at(-1).typTreningu)
        for(const z of v)if(z.typTreningu!==undefined)wymagaj(a.dostawca==='fit'&&typeof z.typTreningu==='string')
        if(stary){
          const prefiks=v.slice(0,stary.n)
          wymagaj(v.length>=stary.n&&(podpis(prefiks)===stary.podpis||podpis(calosc.historia[i].wersje.slice(0,stary.n))===stary.podpis||
            prefiks.every(z=>Object.hasOwn(z,'czas')&&z.typ!=='opis')&&podpis(dawne(prefiks))===stary.podpis))
        }
        // Kotwicą jest pierwszy pomiar. Zgodność bieżącego z ostatnią rewizją sprawdza czasy().
        const pomiar=w?hash([v[0].utc??w.utc,v[0].czas??w.czas,v[0].strefa??w.strefa]):stary?.pomiar??null
        wymagaj(!stary?.pomiar||pomiar===stary.pomiar)
        const nr=zapisz.get(...args,para,v.length,podpis(v),pomiar).nr
        if(!w)continue
        wymagaj(w.zrodlo===a.zrodlo&&w.metry===v.at(-1).metry&&w.dzien===a.dzien&&
          Number.isSafeInteger(w.czas)&&w.czas>0)
        mapa.delete(para)
        for(const z of v)zmiany.push(Object.freeze({id:'o'+nr,wersja:z.wersja,aktywna:z.aktywny,
          metry:z.metry,sekundy:z.czas??w.czas,...rodzaj(z,a.dostawca,etykiety,para),utc:z.utc??w.utc,zrodlo:w.zrodlo,...(start(w)==='dzien'?{bezGodziny:true}:{}),...(z.doWyjasnienia&&p.zasady?.niepewnyPomiar==='czeka'?{doWyjasnienia:true}:{})}))
      }
      // Brak pozycji nie jest decyzją o wycofaniu. Kontrola w tym samym SAVEPOINT.
      const poprzednie=db.prepare('SELECT para FROM heritage_import WHERE org=? AND konto=?').all(...args)
      wymagaj(!mapa.size&&poprzednie.every(w=>znane.has(w.para)))
      aktywnosci(zmiany,zegar())
      // Bez zmian nie ma zapisu. Ten odczyt idzie przy każdym otwarciu ekranu, więc nie może czekać na dysk.
      if(prev?.v!==wersja||prev.h!==h)db.prepare('INSERT OR REPLACE INTO heritage_stan VALUES(?,?,?,?)').run(...args,wersja,h)
      sprawdzAktualnosc()
      db.exec('RELEASE import_one')
    }catch(e){db.exec(zewnatrz?'ROLLBACK':'ROLLBACK TO import_one; RELEASE import_one');throw e}
    return Object.freeze({...k,zakres:'sport',cel,wersja,zmiany:Object.freeze(zmiany),sprawdzAktualnosc})
  }
  function sprawdzWynik(org,konto,m){
    przyjmij({org,konto},()=>m)
  }
  // Odczyt przy usuwaniu danych, bez sesji. Te same reguły i podpisy co zwykły odczyt. Nierozstrzygnięta para nie zatrzymuje usunięcia: liczy się to,
  // co osoba zdążyła przyjąć do dziennika.
  function odchodzacy(org,konto){
    return przyjmij({org,konto},()=>({...p.dziennikOdchodzacego(org,konto),para:undefined}),rodzaje?new Map():undefined)
  }
  return {odczyt,dostep,sprawdzWynik,odchodzacy}
}
