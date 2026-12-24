import {dzis,data,dodaj,poniedzialek} from './plan-zawodnika.mjs'

// Codzienna praca trenera z grupą: kto czeka na odpowiedź, komu kończy się plan, gdzie brakuje danych. Do tego grupy, notatki i bloki sezonu.
// Każda liczba pochodzi z tej samej strony dziennika, którą trener widzi przy zawodniku, w granicach jego zgód.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź dane zespołu.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/
const tekst=(t,max,wiersze=false)=>typeof t==='string'&&t.trim()===t&&t.length>0&&t.length<=max&&!(wiersze?/[\u0000-\u0009\u000b-\u001f\u007f]/:/[\u0000-\u001f\u007f]/).test(t)
export const RODZAJE_BLOKU=['Baza','Budowa','Szczyt','Zejście z obciążenia','Start','Regeneracja','Przejściowy']
export const NA_STRONIE=12,OKNO=14,CISZA=7

export function zespol(db,{terminy,plan,rozmowy,trener,kluczOsoby,sygnalyFormy}){
  db.exec(`CREATE TABLE IF NOT EXISTS grupy_trenera(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,grupa TEXT NOT NULL,PRIMARY KEY(org,trener,konto,grupa)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS notatki_trenera(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,tekst TEXT NOT NULL,dzien TEXT NOT NULL,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS bloki_planu(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,
    od TEXT NOT NULL,do TEXT NOT NULL,metry_tygodnia INTEGER,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,trener,id)
  ) STRICT`)
  const grupy=db.prepare('SELECT konto,grupa FROM grupy_trenera WHERE org=? AND trener=? ORDER BY grupa')
  const notatki=db.prepare('SELECT id,wersja,tekst,dzien,zapisano FROM notatki_trenera WHERE org=? AND konto=? AND trener=? ORDER BY dzien DESC,zapisano DESC,id')
  const bloki=db.prepare('SELECT id,wersja,nazwa,rodzaj,od,do,metry_tygodnia FROM bloki_planu WHERE org=? AND konto=? AND trener=? ORDER BY od')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){db.exec('ROLLBACK');throw e}
  }
  // Zapis i usunięcie jednego wiersza trenera o zawodniku. Ponowienie tej samej treści niczego nie zmienia.
  function wiersz(tabela,lista,klucz,q,tresc){
    return transakcja(()=>{
      const byl=lista.all(...klucz).find(w=>w.id===q.id)
      if(tresc===null){
        if(!byl)return {usunieto:false}
        wymagaj(byl.wersja===q.wersja,409)
        db.prepare(`DELETE FROM ${tabela} WHERE org=? AND konto=? AND trener=? AND id=?`).run(...klucz,q.id)
        return {usunieto:true}
      }
      const pola=Object.keys(tresc)
      if(byl&&byl.wersja===q.wersja+1&&pola.every(n=>byl[n]===tresc[n]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      db.prepare(`INSERT OR REPLACE INTO ${tabela}(org,konto,trener,id,wersja,zapisano,${pola.join()}) VALUES(${Array(6+pola.length).fill('?').join()})`)
        .run(...klucz,q.id,q.wersja+1,Date.now(),...pola.map(n=>tresc[n]))
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  const naglowek=q=>wymagaj(typeof q.id==='string'&&ID.test(q.id)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)

  function ustawGrupe(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','grupa','nalezy')&&tekst(q.grupa,40)&&typeof q.nalezy==='boolean')
    kluczOsoby(p,s,k,q.cel)
    if(q.nalezy){
      const moje=grupy.all(k.org,k.konto)
      wymagaj(moje.filter(g=>g.konto===q.cel).length<10&&(moje.some(g=>g.grupa===q.grupa)||new Set(moje.map(g=>g.grupa)).size<40),413)
      db.prepare('INSERT OR IGNORE INTO grupy_trenera VALUES(?,?,?,?)').run(k.org,q.cel,k.konto,q.grupa)
    }else db.prepare('DELETE FROM grupy_trenera WHERE org=? AND trener=? AND konto=? AND grupa=?').run(k.org,k.konto,q.cel,q.grupa)
    return {zapisano:true}
  }
  function notatkiTrenera(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel'))
    const klucz=kluczOsoby(p,s,k,q.cel),moje=grupy.all(k.org,k.konto)
    return {podopieczny:p.nazwaPodopiecznego(s,q.cel),notatki:notatki.all(...klucz),grupy:moje.filter(g=>g.konto===q.cel).map(g=>g.grupa),wszystkieGrupy:[...new Set(moje.map(g=>g.grupa))]}
  }
  function zapiszNotatke(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja','dzien','tekst')&&data(q.dzien)&&tekst(q.tekst,1500,true))
    naglowek(q)
    const klucz=kluczOsoby(p,s,k,q.cel)
    wymagaj(q.wersja>0||notatki.all(...klucz).length<500,413)
    return wiersz('notatki_trenera',notatki,klucz,q,{dzien:q.dzien,tekst:q.tekst})
  }
  function usunNotatke(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja'))
    naglowek(q)
    return wiersz('notatki_trenera',notatki,kluczOsoby(p,s,k,q.cel),q,null)
  }
  // Blok to nazwany okres z celem kilometrów na tydzień. Treningi nadal stoją w kalendarzu, a blok pokazuje, ile z nich jest i ile zrobiono.
  function blokiPlanu(p,s,q){
    const k=p.kontekst(s),t=k.rola==='trener'
    wymagaj(klucze(q,...(t?['cel']:[]))&&(t||k.rola==='zawodnik'),t||k.rola==='zawodnik'?400:403)
    let klucz
    if(t)klucz=kluczOsoby(p,s,trener(p,s),q.cel)
    else{
      const autor=p.rozmowa(s,k.konto)
      if(!autor)return {bloki:[],rodzaje:RODZAJE_BLOKU}
      klucz=[k.org,k.konto,autor]
    }
    const z=plan.strona(p,s,t?q.cel:undefined)
    return {...(t?{podopieczny:p.nazwaPodopiecznego(s,q.cel)}:{}),rodzaje:RODZAJE_BLOKU,bloki:bloki.all(...klucz).map(({metry_tygodnia,...b})=>{
      const dni=Math.round((Date.parse(b.do)-Date.parse(b.od))/86400000)+1
      const r=plan.zestaw(z.wpisy.filter(w=>w.dzien>=b.od&&w.dzien<=b.do),z.wynik.jednostki.filter(j=>j.data>=b.od&&j.data<=b.do))
      return {...b,metryTygodnia:metry_tygodnia,tygodni:Math.round(dni/7*10)/10,celMetry:metry_tygodnia===null?null:Math.round(metry_tygodnia*dni/7),grupy:r.grupy,plan:r.plan}
    })}
  }
  function zapiszBlok(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja','nazwa','rodzaj','od','do','metryTygodnia')&&tekst(q.nazwa,60)&&RODZAJE_BLOKU.includes(q.rodzaj)&&data(q.od)&&data(q.do)&&q.od<=q.do&&dodaj(q.od,370)>=q.do)
    wymagaj(q.metryTygodnia===null||Number.isSafeInteger(q.metryTygodnia)&&q.metryTygodnia>0&&q.metryTygodnia<=500000)
    naglowek(q)
    const klucz=kluczOsoby(p,s,k,q.cel),inne=bloki.all(...klucz).filter(b=>b.id!==q.id)
    wymagaj(inne.length<100,413)
    wymagaj(!inne.some(b=>b.od<=q.do&&b.do>=q.od),409)
    return wiersz('bloki_planu',bloki,klucz,q,{nazwa:q.nazwa,rodzaj:q.rodzaj,od:q.od,do:q.do,metry_tygodnia:q.metryTygodnia})
  }
  function usunBlok(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja'))
    naglowek(q)
    return wiersz('bloki_planu',bloki,kluczOsoby(p,s,k,q.cel),q,null)
  }

  // Jedna osoba na tablicy. Brak zgody jest osobnym stanem, nigdy zerem.
  function osoba(p,s,a,od){
    const z=p.zakresyRaportu(s,a.id),t=dzis(),w={id:a.id,nazwa:a.nazwa,zakresy:{plan:z.plan===true,treningi:z.treningi===true},sygnaly:[]}
    const sygnal=(rodzaj,waga,o={})=>w.sygnaly.push({rodzaj,waga,...o})
    if(!w.zakresy.plan||!w.zakresy.treningi){
      sygnal('brak zgody',1,{zakresy:Object.entries(w.zakresy).filter(([,v])=>!v).map(([n])=>n)})
      return w
    }
    const x=plan.strona(p,s,a.id),j=x.wynik.jednostki,ostatnie=j.filter(v=>v.data<t&&v.data>=dodaj(t,-OKNO)),dni=x.wpisy.map(v=>v.dzien).sort()
    const r=plan.zestaw(x.wpisy.filter(v=>v.dzien>=od&&v.dzien<=dodaj(od,6)),j.filter(v=>v.data>=od&&v.data<=dodaj(od,6)))
    w.tydzien={grupy:r.grupy,plan:r.plan}
    w.ostatni=dni.at(-1)??null
    w.planDo=j.filter(v=>!v.wlasny).map(v=>v.data).sort().at(-1)??null
    const czeka=rozmowy.czekaja(x),bez=ostatnie.filter(v=>v.stan==='brak danych'),nie=ostatnie.filter(v=>v.stan==='niewykonany')
    if(czeka.length)sygnal('czeka na odpowiedź',5,{ile:czeka.length,od:czeka.at(-1).dzien})
    if(!j.some(v=>!v.wlasny&&v.data>=t&&v.data<=dodaj(t,6)))sygnal('brak planu na 7 dni',4,{do:w.planDo})
    if(nie.length)sygnal('niewykonane treningi',3,{ile:nie.length,od:nie.map(v=>v.data).sort()[0]})
    if(bez.length)sygnal('brak danych o wykonaniu',2,{ile:bez.length,od:bez.map(v=>v.data).sort()[0]})
    if(!w.ostatni||w.ostatni<dodaj(t,-CISZA))sygnal('brak wpisów w dzienniku',2,{od:w.ostatni})
    for(const {rodzaj,...o} of sygnalyFormy(x))sygnal(rodzaj,3,o)
    const bezRodzaju=x.wpisy.filter(v=>v.grupa==='bieg'&&!v.rodzaj&&v.dzien>=dodaj(t,-OKNO)).length
    if(bezRodzaju)sygnal('biegi bez rodzaju',1,{ile:bezRodzaju})
    return w
  }
  function panelTrenera(p,s,q){
    const k=trener(p,s),{strona=0,grupa=null,od=dzis(),...reszta}=q??{}
    wymagaj(klucze(reszta)&&Number.isSafeInteger(strona)&&strona>=0&&(grupa===null||tekst(grupa,40))&&data(od))
    const moje=grupy.all(k.org,k.konto),pon=poniedzialek(od),osoby=p.wykonaj(s,'plan',{}).osoby,obecne=new Set(osoby.map(a=>a.id))
    const wybrane=osoby.filter(a=>grupa===null||moje.some(g=>g.konto===a.id&&g.grupa===grupa)).map(a=>({...osoba(p,s,a,pon),grupy:moje.filter(g=>g.konto===a.id).map(g=>g.grupa)}))
    const waga=a=>a.sygnaly.reduce((n,x)=>Math.max(n,x.waga),0)
    wybrane.sort((a,b)=>waga(b)-waga(a)||b.sygnaly.length-a.sygnaly.length||a.nazwa.localeCompare(b.nazwa,'pl'))
    const stron=Math.max(1,Math.ceil(wybrane.length/NA_STRONIE)),nr=Math.min(strona,stron-1),razem={}
    for(const x of wybrane.flatMap(a=>a.sygnaly))razem[x.rodzaj]=(razem[x.rodzaj]??0)+1
    return {od:pon,do:dodaj(pon,6),dzis:dzis(),liczba:wybrane.length,strona:nr,stron,razem,grupy:[...new Set(moje.filter(g=>obecne.has(g.konto)).map(g=>g.grupa))],osoby:wybrane.slice(nr*NA_STRONIE,(nr+1)*NA_STRONIE),
      // Do listy odbiorców planu wystarczą nazwa, grupa i zgoda na plan.
      wszyscy:osoby.filter(a=>p.zakresyRaportu(s,a.id).plan===true).map(a=>({id:a.id,nazwa:a.nazwa,grupy:moje.filter(g=>g.konto===a.id).map(g=>g.grupa)}))}
  }
  return {polecenia:{panelTrenera,ustawGrupe,notatkiTrenera,zapiszNotatke,usunNotatke,blokiPlanu,zapiszBlok,usunBlok}}
}
