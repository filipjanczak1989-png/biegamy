// Ukończone serie wyłącznie z planu. Data zapisu pochodzi z zegara usługi.
import {zmiana} from './odczucia.mjs'
import {dzienTreningu} from './postep.mjs'
const wymagaj=(ok,kod=409)=>{
  if(!ok)throw Object.assign(Error('Sprawdź wersję serii.'),{kod})
}
const uwagi=['Seria ukończona. Jak oceniasz jej trudność?','Dziękuję za zapis. Omówmy zakres ruchu.','Zanotuj proszę odczucia po tej serii.']
export function historiaSerii(db,wpis,medal){
  db.exec(`CREATE TABLE IF NOT EXISTS oceny_serii(
    org TEXT NOT NULL,konto TEXT NOT NULL,seria INTEGER NOT NULL,wersja INTEGER NOT NULL,
    feel TEXT NOT NULL,comment TEXT NOT NULL,dla TEXT,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,seria,wersja)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS historia_osoby ON zdarzenia(org,konto,nr DESC)`)
  const odczyt=db.prepare('SELECT wersja,feel,comment,dla,czas FROM oceny_serii WHERE org=? AND konto=? AND seria=? ORDER BY wersja DESC LIMIT 1')
  const zapisz=db.prepare('INSERT INTO oceny_serii VALUES(?,?,?,?,?,?,?,?)')
  const lista=db.prepare("SELECT nr,data,klucz,wartosc,rodzaj FROM zdarzenia WHERE org=? AND konto=? AND rodzaj LIKE 'trening/%' ORDER BY nr DESC")
  const strona=db.prepare("SELECT nr,data,klucz,rodzaj FROM zdarzenia WHERE org=? AND konto=? AND rodzaj LIKE 'trening/%' AND nr<? ORDER BY nr DESC LIMIT 31")
  const poNumerze=db.prepare("SELECT nr,klucz,rodzaj FROM zdarzenia WHERE org=? AND konto=? AND rodzaj LIKE 'trening/%' AND nr=?")
  const poKluczu=db.prepare("SELECT nr,data,klucz,rodzaj FROM zdarzenia WHERE org=? AND konto=? AND autor='zawodnik' AND klucz=? AND rodzaj LIKE 'trening/%'")
  const komentarz=db.prepare("SELECT wartosc FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND klucz=? AND rodzaj='uwaga'")
  return async function sesje(p,s,typ,q,teraz=Date.now()){
    const k=p.kontekst(s)
    const trener=k.rola==='trener'
    wymagaj(trener||k.rola==='zawodnik',403)
    const konto=trener?q.cel:k.konto
    const zakres=[k.org,konto]
    const stan=()=>trener?p.wykonaj(s,'raportSerii',{cel:konto}):p.wykonaj(s,'seria')
    const plan=stan()
    const relacja=p.rozmowa(s,konto)
    const autor='opiekun:'+relacja
    const pola=(...nazwy)=>{
      if(trener)nazwy.push('cel')
      wymagaj(JSON.stringify(Object.keys(q).sort())===JSON.stringify(nazwy.sort()),400)
    }
    const klucz=i=>'plan/'+plan.tydzien+'/'+i+'/'+plan.zlecenia[i]
    const aktywne=w=>plan.serie.some((n,i)=>n===16&&klucz(i)===w.klucz)
    const historia=()=>lista.all(...zakres).filter(w=>!trener||w.rodzaj==='trening/'+k.konto)
    if(typ==='sezon'){
      wymagaj(trener&&relacja===k.konto,403)
      pola('rok')
      const wybrany=p.wykonaj(s,'decyzjePlanu',{cel:konto})
      const rok=q.rok??Number(plan.data.slice(0,4))
      wymagaj(Number.isInteger(rok)&&rok>=2000&&rok<=2100&&(q.rok===null||q.rok===rok),400)
      const miesiace=new Map()
      const lata=new Set([Number(plan.data.slice(0,4))])
      const okres=data=>{
        const y=Number(data.slice(0,4))
        lata.add(y)
        if(y!==rok)return
        const m=data.slice(0,7)
        if(!miesiace.has(m))miesiace.set(m,{miesiac:m,zapisy:0,uwagi:0,decyzje:[]})
        return miesiace.get(m)
      }
      for(const w of historia()){
        const m=okres(w.data)
        if(!m)continue
        m.zapisy++
        if(komentarz.get(...zakres,autor,'uwaga/'+w.nr))m.uwagi++
      }
      for(const h of wybrany.decyzje){
        const dzien=dzienTreningu(h.kiedy).data
        okres(dzien)?.decyzje.unshift({...h,dzien})
      }
      wymagaj(lata.has(rok),400)
      const {decyzje,...profil}=wybrany
      return {...profil,rok,lata:[...lata].sort((a,b)=>b-a),miesiace:[...miesiace.values()]
        .sort((a,b)=>b.miesiac.localeCompare(a.miesiac)),
        tydzien:plan.tydzien,serie:plan.serie}
    }
    const mozna=w=>Boolean(relacja&&w.rodzaj==='trening/'+relacja&&aktywne(w))
    const odbiorca=p.odbiorcaOceny(s,konto),ukryte=trener&&p.zakresyRaportu?.(s,konto).odczucia===false,odOdczuc=p.poczatekZakresu?.(s,konto,'odczucia')??0
    const ocenaWpisu=w=>{
      const r=odczyt.get(...zakres,w.nr)
      if(!r||(trener&&(ukryte||!mozna(w)||r.dla!==odbiorca||!(r.czas>odOdczuc))))return null
      return {wersja:r.wersja,feel:r.feel,comment:r.comment,dlaTrenera:mozna(w)&&r.dla===odbiorca&&r.czas>odOdczuc}
    }
    if(typ==='ocenaSerii'){
      wymagaj(!trener,403)
      pola('nr','wersja','feel','comment','dlaTrenera')
      wymagaj(Number.isSafeInteger(q.nr)&&q.nr>0,400)
      const w=poNumerze.get(...zakres,q.nr)
      wymagaj(w,403)
      let nowy,poprzedni
      db.exec('BEGIN IMMEDIATE')
      try{
        poprzedni=ocenaWpisu(w)
        nowy=zmiana(poprzedni,q,mozna(w))
        if(nowy)zapisz.run(...zakres,q.nr,nowy.wersja,nowy.feel,nowy.comment,nowy.dlaTrenera?odbiorca:null,teraz)
        db.exec('COMMIT')
      }catch(e){
        if(db.isTransaction)db.exec('ROLLBACK')
        throw e
      }
      if(nowy&&poprzedni?.dlaTrenera)p.zmienionoOcene(s)
      return {nowy:!!nowy}
    }
    if(typ==='historiaSerii'){
      const starsze=Object.hasOwn(q,'przed')
      if(starsze){
        wymagaj(!trener,403)
        pola('przed')
        wymagaj(Number.isSafeInteger(q.przed)&&q.przed>0,400)
        wymagaj(poNumerze.get(...zakres,q.przed),403)
      }else pola()
      // Bieżące zlecenia sprawdzamy niezależnie od strony archiwum.
      const biezace=new Map()
      for(const [i,n] of plan.serie.entries()){
        if(n!==16)continue
        const w=poKluczu.get(...zakres,klucz(i))
        if(w&&(!trener||w.rodzaj==='trening/'+k.konto))biezace.set(i,w)
      }
      const wpisy=trener?[...biezace.values()].sort((a,b)=>b.nr-a.nr):strona.all(...zakres,q.przed??Number.MAX_SAFE_INTEGER)
      const wyniki=wpisy.slice(0,30).map(w=>{
        const uwaga=relacja?komentarz.get(...zakres,autor,'uwaga/'+w.nr):null
        return {nr:w.nr,data:w.data,ocena:ocenaWpisu(w),mozna:mozna(w),dzien:Number(w.klucz.split('/')[2]),aktualna:aktywne(w),
          komentarz:uwaga?uwagi[uwaga.wartosc]:null}
      })
      // Ten sam tydzień, zlecenie i stan wykonania dla obu ról.
      const jednostki=trener?p.wykonaj(s,'decyzjePlanu',{cel:konto}).plan:p.wykonaj(s,'wlasne').plan
      const wykonanie=[]
      for(const [dzien,typ] of jednostki.entries()){
        if(typ!=='Mobilność')continue
        const kroki=plan.serie[dzien]
        const zapis=biezace.has(dzien)
        wykonanie.push({dzien,kroki,zapis})
      }
      const nastepna=wpisy.length>30?wyniki.at(-1).nr:null
      return {wyniki,nastepna,uwagi:trener?uwagi:[],tydzien:plan.tydzien,wersja:plan.wersja,wykonanie,
        cel:wykonanie.filter(w=>w.kroki===16).length,
        zaplanowane:wykonanie.length}
    }
    const data=dzienTreningu(teraz).data
    if(typ==='komentuj'){
      wymagaj(trener&&relacja===k.konto,403)
      pola('nr','wybor')
      wymagaj(Number.isInteger(q.wybor)&&uwagi[q.wybor],400)
      wymagaj(Number.isSafeInteger(q.nr)&&q.nr>0,400)
      const seria=poNumerze.get(...zakres,q.nr)
      wymagaj(seria&&mozna(seria))
      const id='uwaga/'+q.nr
      const r=wpis.run(...zakres,'uwaga',data,autor,id,q.wybor)
      wymagaj(r.changes||komentarz.get(...zakres,autor,id)?.wartosc===q.wybor)
      return true
    }
    wymagaj(!trener,403)
    wymagaj(plan.wersja===q.wersja&&plan.tydzien===q.tydzien)
    if(typ==='zapisSerii'){
      pola('dzien','tydzien','wersja')
      wymagaj(Number.isInteger(q.dzien)&&plan.serie[q.dzien]===16)
      const r=wpis.run(...zakres,'trening/'+(relacja??''),data,k.rola,klucz(q.dzien),teraz)
      return {nowy:!!r.changes}
    }
    wymagaj(typ==='ocenSerie',400)
    pola('tydzien','wersja')
    const logi=historia().map(w=>({id:w.klucz,typ:'Mobilność',utc:w.wartosc,metry:0,zrodlo:'recznie'}))
    wymagaj(logi.length)
    const {ocena}=await import('./odznaki.mjs')
    const odznaki=await ocena(logi,teraz)
    const po=stan()
    wymagaj(po.wersja===plan.wersja&&po.tydzien===plan.tydzien&&logi.length===historia().length)
    const wersjaWynikow=historia()[0].nr
    return {nowe:medal.zapisz(zakres,'mobilność',wersjaWynikow,data,odznaki)}
  }
}
