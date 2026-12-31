// Zgłoszenia bólu i dyskomfortu. Zawodnik opisuje, co i gdzie czuje, i sam decyduje, czy pokazać to trenerowi. One niczego nie rozpoznaje, nie ocenia
// i nie doradza: zapisuje słowa zawodnika i dzień. Zgodę na zapis sprawdza convergence/zdrowie.mjs, a wgląd trenera zakres „bol” w Genesis.
export const MIEJSCA=['Stopa','Palce stopy','Pięta','Ścięgno Achillesa','Staw skokowy','Łydka','Piszczel','Kolano','Udo · przód','Udo · tył','Pachwina','Biodro','Pośladek','Dolne plecy','Górne plecy i kark','Bark i ręka','Brzuch','Klatka piersiowa','Głowa','Całe ciało','Inne miejsce']
export const STRONY=['lewa','prawa','obie','nie dotyczy']
export const NASILENIA=['Lekki','Umiarkowany','Silny']
export const WPLYW=['Trenuję normalnie','Trenuję mniej','Nie trenuję']
export const STANY=['trwa','ustąpił']
export const LIMIT_ZGLOSZEN=500
const WSTECZ=90,ID=/^[a-f0-9]{32}$/,POLA=['dzien','miejsce','strona','nasilenie','wplyw','opis','stan','koniec']
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź zgłoszenie.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const liczba=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const data=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&new Date(d+'T00:00:00Z').toJSON()?.slice(0,10)===d
const dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)

// zmieniono(konto): świadek poza bazą zapamiętuje samą godzinę ostatniej zmiany.
export function dziennikBolu(db,{zmieniono=()=>{}}={}){
  // Każda zmiana to nowa wersja. „dla” wskazuje trenera i okres zgody, więc pokazanie wygasa razem z nią. „odczyt” zapisuje trener, który przeczytał tę wersję.
  db.exec(`CREATE TABLE IF NOT EXISTS zgloszenia_bolu(
    org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,dzien TEXT NOT NULL,miejsce TEXT NOT NULL,strona TEXT NOT NULL,
    nasilenie TEXT NOT NULL,wplyw TEXT NOT NULL,opis TEXT NOT NULL,stan TEXT NOT NULL,koniec TEXT,dla TEXT,odczyt INTEGER,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,id,wersja)
  ) STRICT`)
  const wszystkie=db.prepare('SELECT id,wersja,dzien,miejsce,strona,nasilenie,wplyw,opis,stan,koniec,dla,odczyt,zapisano FROM zgloszenia_bolu WHERE org=? AND konto=? ORDER BY dzien DESC,id,wersja DESC')
  const dopisz=db.prepare('INSERT INTO zgloszenia_bolu VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?)')
  const usun=db.prepare('DELETE FROM zgloszenia_bolu WHERE org=? AND konto=? AND id=?')
  const przeczytaj=db.prepare('UPDATE zgloszenia_bolu SET odczyt=? WHERE org=? AND konto=? AND id=? AND wersja<=? AND dla=? AND odczyt IS NULL')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  const zawodnik=(p,s)=>{
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  // Trener musi mieć dziś zakres „bol”, a samo zgłoszenie musi być mu pokazane w bieżącym okresie zgody na treningi. Jedno bez drugiego nie wystarcza.
  const odbiorca=(p,s,konto)=>{
    const z=p.zakresyRaportu(s,konto)
    return z.bol===true&&z.treningi===true?p.odbiorcaOceny(s,konto):null
  }
  const poId=l=>{
    const m=new Map()
    for(const w of l)m.has(w.id)?m.get(w.id).push(w):m.set(w.id,[w])
    return [...m.values()]
  }
  const tresc=w=>Object.fromEntries(POLA.map(n=>[n,w[n]]))
  // Zgłoszenie znika trenerowi w całości, gdy zawodnik przestaje je pokazywać. Wcześniejszych wersji, których mu nie pokazał, też nie zobaczy.
  // Po ponownym nadaniu zakresu „bol” trener nie odzyskuje zgłoszeń sprzed cofnięcia: liczą się wersje zapisane w bieżącym okresie zakresu.
  const od=(p,s,konto)=>p.poczatekZakresu?.(s,konto,'bol')??0
  const dlaTrenera=(org,konto,dla,od)=>dla===null?[]:poId(wszystkie.all(org,konto)).filter(([w])=>w.dla===dla&&w.zapisano>od).map(([w,...h])=>({id:w.id,wersja:w.wersja,...tresc(w),zapisano:w.zapisano,nowe:w.odczyt===null,
    historia:h.filter(v=>v.dla===dla&&v.zapisano>od).map(v=>({...tresc(v),zapisano:v.zapisano}))}))
  function bol(p,s,q){
    const k=p.kontekst(s),{cel,...reszta}=q??{}
    wymagaj(klucze(reszta))
    const slownik={miejsca:MIEJSCA,strony:STRONY,nasilenia:NASILENIA,wplyw:WPLYW,dzis:dzis(),odDnia:dodaj(dzis(),-WSTECZ)}
    if(k.rola==='trener'){
      wymagaj(typeof cel==='string')
      const dla=odbiorca(p,s,cel)
      wymagaj(dla!==null,403)
      return {dzis:slownik.dzis,podopieczny:p.nazwaPodopiecznego(s,cel),zgloszenia:dlaTrenera(k.org,cel,dla,od(p,s,cel))}
    }
    wymagaj(k.rola==='zawodnik'&&cel===undefined,403)
    const dla=odbiorca(p,s,k.konto),pokazane=w=>dla!==null&&w.dla===dla&&w.zapisano>od(p,s,k.konto)
    return {...slownik,trener:dla!==null,zgloszenia:poId(wszystkie.all(k.org,k.konto)).map(([w,...h])=>({id:w.id,wersja:w.wersja,...tresc(w),zapisano:w.zapisano,
      dlaTrenera:pokazane(w),odczyt:pokazane(w)?w.odczyt:null,historia:h.map(v=>({...tresc(v),zapisano:v.zapisano}))}))}
  }
  function zapiszBol(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja','dlaTrenera',...POLA)&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,0,1e6)&&typeof q.dlaTrenera==='boolean')
    wymagaj(MIEJSCA.includes(q.miejsce)&&STRONY.includes(q.strona)&&NASILENIA.includes(q.nasilenie)&&WPLYW.includes(q.wplyw)&&STANY.includes(q.stan))
    wymagaj(data(q.dzien)&&q.dzien<=dzis()&&(q.stan==='trwa'?q.koniec===null:data(q.koniec)&&q.koniec>=q.dzien&&q.koniec<=dzis()))
    wymagaj(typeof q.opis==='string'&&q.opis.length<=500&&q.opis.trim()===q.opis&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(q.opis))
    const dla=q.dlaTrenera?odbiorca(p,s,k.konto):null
    wymagaj(!q.dlaTrenera||dla!==null,409)
    const w=transakcja(()=>{
      const l=wszystkie.all(k.org,k.konto),byl=l.find(v=>v.id===q.id)
      if(byl&&byl.wersja===q.wersja+1&&byl.dla===dla&&POLA.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      wymagaj(byl||q.dzien>=dodaj(dzis(),-WSTECZ))
      wymagaj(l.length<LIMIT_ZGLOSZEN,413)
      dopisz.run(k.org,k.konto,q.id,q.wersja+1,q.dzien,q.miejsce,q.strona,q.nasilenie,q.wplyw,q.opis,q.stan,q.koniec,dla,Date.now())
      return {wersja:q.wersja+1,ponowienie:false,odebrano:byl?.dla!=null&&dla===null}
    })
    zmieniono(k.konto)
    // Zawodnik przestał pokazywać zgłoszenie. Otwarty ekran trenera odświeża się od razu.
    if(w.odebrano)p.zmienionoOcene(s)
    return {wersja:w.wersja,ponowienie:w.ponowienie}
  }
  function usunBol(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja')&&typeof q.id==='string'&&ID.test(q.id)&&liczba(q.wersja,1,1e6))
    const w=transakcja(()=>{
      const byl=wszystkie.all(k.org,k.konto).find(v=>v.id===q.id)
      wymagaj(!byl||byl.wersja===q.wersja,409)
      return {usunieto:usun.run(k.org,k.konto,q.id).changes>0,pokazane:byl?.dla!=null}
    })
    zmieniono(k.konto)
    if(w.pokazane)p.zmienionoOcene(s)
    return {usunieto:w.usunieto}
  }
  function odczytBolu(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='trener'&&!k.zablokowane,403)
    wymagaj(klucze(q,'cel','id','wersja')&&[q.cel,q.id].every(x=>typeof x==='string')&&liczba(q.wersja,1,1e6))
    const dla=odbiorca(p,s,q.cel)
    wymagaj(dla!==null,403)
    const w=dlaTrenera(k.org,q.cel,dla,od(p,s,q.cel)).find(x=>x.id===q.id)
    wymagaj(w,404)
    wymagaj(w.wersja===q.wersja,409)
    przeczytaj.run(Date.now(),k.org,q.cel,q.id,q.wersja,dla)
    return {przeczytano:true}
  }
  // Powiadomienie wewnątrz One: kto z podopiecznych zgłosił coś nowego. Bez miejsca, nasilenia i opisu, te są dopiero na ekranie osoby.
  function noweBole(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='trener'&&!k.zablokowane,403)
    wymagaj(klucze(q))
    const osoby=p.podopieczni(s).osoby.map(a=>({...a,...stanOsoby(p,s,k.org,a.id)})).filter(a=>a.ile)
    return {osoby:osoby.sort((a,b)=>b.nowe-a.nowe||a.nazwa.localeCompare(b.nazwa,'pl')),nowe:osoby.reduce((n,a)=>n+a.nowe,0)}
  }
  function stanOsoby(p,s,org,konto){
    const l=dlaTrenera(org,konto,odbiorca(p,s,konto),od(p,s,konto)),trwa=l.filter(w=>w.stan==='trwa')
    return {ile:l.length,nowe:l.filter(w=>w.nowe).length,trwa:trwa.length,od:trwa.map(w=>w.dzien).sort()[0]??null}
  }
  // Zgłoszenia, które trwają, przy planie. Właściciel widzi swoje, trener tylko ich liczbę i tylko te, które mu pokazano.
  function trwajace(p,s,konto){
    const k=p.kontekst(s)
    if(k.rola==='trener')return stanOsoby(p,s,k.org,konto).trwa
    return poId(wszystkie.all(k.org,konto)).map(([w])=>w).filter(w=>w.stan==='trwa').map(({dzien,miejsce,strona,nasilenie})=>({dzien,miejsce,strona,nasilenie}))
  }
  return {stanOsoby,trwajace,polecenia:{bol,zapiszBol,usunBol,odczytBolu,noweBole}}
}
