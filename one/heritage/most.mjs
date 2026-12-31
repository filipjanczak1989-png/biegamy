import {WSTRZYMANE} from './fakty-odznak.mjs'
import {sezon} from './sezony.mjs'
import {wybor} from './ciaglosc.mjs'
import {publikacje} from './publikacje.mjs'
import {mojWklad,tabeleAkcji} from './akcje.mjs'
import {portOne} from '../port-heritage.mjs'
import {kluczDaty} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {polityka} from './polityka.mjs'
import {skrot,klasyfikacja} from './strony.mjs'
import {centrum} from './starty.mjs'
import {zatwierdzImport} from './przekazanie.mjs'
import {paraWynikow} from './pojedynek.mjs'
import {createHash} from 'node:crypto'
import {dziennikOne} from './one.mjs'
import {historia,utworzTabeleOdznak} from './historia.mjs'
import {aktywnosci,definicje,wymagaj} from './reguly.mjs'
import {spolecznosc,bezpieczna} from './spolecznosc.mjs'
import {polecenie} from './polecenia.mjs'
import {okresy,postep} from './postep.mjs'
import {celTygodnia,celW,poniedzialek} from '../cele.mjs'
import {dziedzictwo,ulica} from './wydarzenia.mjs'

// Projekcja do istniejącej skrzynki. Przechowujemy wyłącznie potwierdzenia odczytu.
export function zdarzenia(org,stan,medale,cele,wyzwania){
  const {kto}=stan,lista=[]
  const dodaj=(typ,id,wpis)=>{
    const nr=createHash('sha256').update(JSON.stringify([org,kto,typ,id])).digest('hex')
    lista.push(wpis?{nr,typ,wpis}:{nr,typ})
  }
  const widac=id=>stan.osoby.some(o=>o.id===id)
  for(const r of stan.relacje){
    const id=r.stara||!r.id?[r.od,r.do,r.kiedy]:r.id
    if(r.do===kto&&widac(r.od)&&r.typ==='zapros')dodaj('Zaproszenie do znajomych',id)
    if(r.do===kto&&widac(r.od)&&r.typ==='obserwuj')dodaj('Nowy obserwujący',id)
    if(r.od===kto&&widac(r.do)&&r.typ==='znajomi')dodaj('Przyjęte zaproszenie',id)
  }
  for(const p of stan.wpisy)if(p.autor===kto&&!p.ukryty&&p.widok!=='prywatny'){
    for(const k of p.komentarze)if(k.autor!==kto&&
      (p.widok==='publiczny'||stan.osoby.some(o=>o.id===k.autor&&o.znajomy)))dodaj('Komentarz',k.id,p.id)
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
// Pierwsze przeliczenie z całej historii nie zasypuje skrzynki: odzyskane odznaki są ciche, a zamiast nich stoi jedno podsumowanie z listą.
export function zPodsumowaniem(org,kto,sport,medale,odzyskane){
  const wazne=new Map(medale.filter(b=>b.stan==='ważna').map(b=>[b.id,b])),l=odzyskane.filter(o=>wazne.has(o.id))
  if(!l.length)return sport
  const pusty={kto,osoby:[],relacje:[],wpisy:[],pojedynki:[]},ciche=new Set(zdarzenia(org,pusty,l.map(o=>wazne.get(o.id)),[],[]).map(z=>z.nr))
  return [...sport.map(z=>ciche.has(z.nr)?{...z,cicha:true}:z),...Object.entries(Object.groupBy(l,o=>o.nr)).map(([partia,lista])=>({
    nr:createHash('sha256').update(JSON.stringify([org,kto,'Odzyskane osiągnięcia',+partia])).digest('hex'),typ:'Odzyskane osiągnięcia',
    odznaki:lista.map(o=>({id:o.id,nazwa:definicje.find(d=>d.id===o.id)?.name??o.id,dzien:kluczDaty(new Date(o.czas))}))}))]
}
// Nigdy nie mieszaj decyzji dotyczącej importu z medalem za mobilność.
// Zdobyta odznaka zostaje w gablocie także po korekcie treningu (Dyrektor, 31.12.2026). Ocena z dziennika jest obok, w polu one, a odebrać odznakę
// może tylko osobne rozstrzygnięcie organizatora (heritage_decyzje).
export function uzgodnij(lista,zmiany){
  const ostatnie=new Map(zmiany.filter(z=>z.zrodlo==='import').map(z=>[z.id,z]))
  return lista.map(b=>{
    const z=ostatnie.get(b.id)
    if(!z||b.decyzje.length)return b
    return {...b,one:z}
  })
}
// Próba kontraktu w Convergence, do przyjęcia przez właściciela Heritage.
// Cel One jest tygodniowy, a bramka FIT dopuszcza importy z wielu tygodni. Liczymy jeden tydzień,
// ten z ostatnią aktywnością, od poniedziałku według Europe/Warsaw.
export function tydzienImportu(biegi){
  const poniedzialek=utc=>{
    const d=new Date(kluczDaty(new Date(utc))+'T12:00Z')
    d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
    return d.toISOString().slice(0,10)
  }
  const od=biegi.length?poniedzialek(biegi.at(-1).utc):null
  return biegi.filter(b=>poniedzialek(b.utc)===od)
}
export function most(db,p,zegar=Date.now,oceny=async()=>[],porty={}){
  utworzTabeleOdznak(db)
  tabeleAkcji(db)
  const one=dziennikOne(db,p,zegar,porty.rodzaje)
  const grupa=spolecznosc(db,{zegar,polityka:porty.limity,porownanie:(podmiot,d,t)=>
    paraWynikow(porty.pojedynek,podmiot.sesja,podmiot,d,t),logi:(org,kto,zakres,podmiot)=>{
    const m=podmiot.migawka
    wymagaj(m.org===org&&m.konto===kto&&zakres==='pisanie')
    return m.zmiany
  }})
  const foto=publikacje(db,p,one,grupa)
  const wlasciciel=porty.one??portOne(db)
  // Ostatnie potwierdzone zdarzenia sportowe. Bez pomiarów, treści i stanu odczytu.
  db.exec('CREATE TABLE IF NOT EXISTS heritage_sygnaly(org TEXT,konto TEXT,lista TEXT,PRIMARY KEY(org,konto))')
  // Tylko osoby z bieżącej strony po ACL. Żadnych dat, decyzji ani pomiarów.
  const sygnaly=db.prepare('SELECT lista FROM heritage_sygnaly WHERE org=? AND konto=?')
  function wybrane(org,konto){
    const komunikaty=sygnaly.get(org,konto)
    if(!komunikaty)return []
    const zapisane=new Set(JSON.parse(komunikaty.lista).filter(x=>x.typ==='Zdobyta odznaka').map(x=>x.nr))
    const lista=historia(db,{org,konto}).odczyt().lista.filter(b=>b.stan==='ważna')
    const widoczne=zdarzenia(org,{kto:konto,osoby:[],relacje:[],wpisy:[],pojedynki:[]},lista,[],[])
    // Odznaki z samopoczucia i komentarzy widzi tylko osoba, także gdy udostępnia kolekcję.
    return lista.filter((b,i)=>zapisane.has(widoczne[i].nr)&&!WSTRZYMANE.includes(b.id)&&definicje.some(o=>o.id===b.id&&!o.hidden))
      .reverse().slice(0,3).map(b=>b.id)
  }
  async function wykonaj(s,q){
    if(foto.dostepne.has(q.typ))return foto.wykonaj(s,q)
    const k=one.dostep(s)
    const prawo=['stan','strona','sport','skrzynka','akcje','starty'].includes(q.typ)?'wlasne.czytaj':'wlasne.pisz'
    if(p.zgoda)p.kontekst(s.id,prawo)
    const sprawdz=()=>wymagaj(JSON.stringify(k)===JSON.stringify(one.dostep(s)))
    if(q.typ==='strona'&&q.lista==='treningi'){
      polecenie(q)
      wymagaj(!Object.hasOwn(q,'id')&&!Object.hasOwn(q,'szukaj'))
      const m=one.odczyt(s)
      const strona=wybor(aktywnosci(m.zmiany,zegar()),m.wersja,q.po)
      m.sprawdzAktualnosc()
      return strona
    }
    if(q.typ==='zatwierdzImport'){
      const {typ,...ref}=polecenie(q)
      return zatwierdzImport(porty.import,s,ref)
    }
    if(['akcje','starty'].includes(q.typ)){
      polecenie(q)
      const dane=await porty[q.typ]?.(Object.freeze({...k}))
      sprawdz()
      if(q.typ==='starty')return centrum(k,dane)
      const wynik={...dziedzictwo(),...ulica(k,dane?.bezUlicy?null:dane)}
      if(porty.organizator){
        wynik.ulice=porty.organizator.lista(k.org)
        wynik.udzialUlica=!!porty.organizator.udzial
      }
      if(dane?.historiaAkcji){
        wymagaj(k.org===dane.org&&k.konto===dane.konto)
        wynik.historiaAkcji=dane.historiaAkcji
      }
      if(dane?.moje&&wynik.ulica?.stan==='otwarte')wynik.wklad=mojWklad(dane.moje,dane.okno,zegar(),k)
      // Ulica liczona z dzienników (ulica-one.mjs): zapis udziału i własny wkład policzone przy tym samym odczycie.
      if(dane?.udzial){
        wymagaj(k.org===dane.org&&k.konto===dane.konto)
        wynik.udzial=dane.udzial
        if(dane.wklad)wynik.wklad=dane.wklad
      }
      sprawdz()
      return wynik
    }
    // Tylko sport i zapisy wymagające dowodu aktywności zależą od dziennika.
    const wymagane=['sport','post','edytuj','reakcja','komentarz','udostepnij','poprawWynik','zostawWynik','zglos','przelicz'].includes(q.typ)
    let m
    if(wymagane)m=one.odczyt(s)
    else if(['stan','strona'].includes(q.typ)){
      try{m=one.odczyt(s)}catch{sprawdz()} // bez dowodu nie pokazuj edytora
    }
    m??={...k,zmiany:[],sprawdzAktualnosc:sprawdz}
    const t=zegar()
    const podmiot={sesja:s,org:m.org,kto:m.konto,migawka:m,sprawdz:m.sprawdzAktualnosc}
    if(!['sport','skrzynka','przeczytano'].includes(q.typ)){
      polecenie(q)
      if(['wejdz','wyjdz','logo'].includes(q.typ))throw Object.assign(Error(),{kod:403})
      if(q.typ==='cele'){
        wymagaj(!Object.hasOwn(q,'metry'))
        return {cele:wlasciciel.zapisz(k,q,sprawdz)}
      }
      const stan=['stan','strona'].includes(q.typ)?grupa.czytaj(podmiot,q.typ==='strona'?q:null):grupa.zmien(podmiot,q)
      if(q.typ==='strona'&&q.lista==='pojedynki'&&!q.po)
        stan.ranking=klasyfikacja(grupa.czytaj(podmiot,'sport'))
      stan.cele=wlasciciel.cele(k)
      sprawdz()
      if(q.typ==='strona'&&q.lista==='osoby'){
        for(const osoba of stan.osoby)if(osoba.kolekcja&&osoba.widok==='publiczny')
          osoba.odznaki=wybrane(k.org,osoba.id)
      }
      const widok=foto.oznacz(k,q.typ==='strona'?stan:skrot(stan))
      // Podpowiedź dla nowego profilu: nazwa z konta. Profilu, który już jest, nie zmienia.
      return q.typ==='stan'&&p.mojaNazwa?{...widok,nazwaKonta:p.mojaNazwa(s.id)}:widok
    }
    if(q.typ==='sport'){
      const h=historia(db,m),decyzje=await oceny(s.id)
      m.sprawdzAktualnosc()
      const stan=grupa.czytaj(podmiot,'sport')
      stan.cele={...wlasciciel.cele(k),metry:m.cel}
      const cele=okresy(m.zmiany,t,{tydzien:stan.cele})
      const post=postep(m.zmiany,t,stan.cele)
      polecenie(q)
      const wynik=await h.ocenMigawke(m,t,{
        wyslane:stan.pojedynki.filter(d=>d.od===m.konto).length,
        wygrane:stan.pojedynki.filter(d=>d.stan==='koniec'&&d.wygrana===(m.konto===d.od?'autor':'adresat')).length,
        znajomi:stan.osoby.filter(o=>o.znajomy).length,
        obserwowani:stan.osoby.filter(o=>o.obserwuje).length,
        zaakceptowane:stan.relacje.filter(r=>r.typ==='znajomi'&&r.do===m.konto).length,
        dawne:stan.relacje.filter(r=>r.typ==='znajomi'&&r.kiedy<t-365*86400000).length,
        ...porty.fakty?.(s.id)},porty.rowery?.(s.id))
      m.sprawdzAktualnosc()
      const biegi=aktywnosci(m.zmiany,t)
      // Próba kontraktu w Convergence, do przyjęcia przez właściciela Heritage. Cel zmieniony później nie ocenia dawnego tygodnia.
      const celDawny=biegi.length&&p.celeTygodni?celW(p.celeTygodni(s.id),poniedzialek(kluczDaty(new Date(biegi.at(-1).utc)))):m.cel
      const medale=uzgodnij(wynik.lista,decyzje)
      const wyzwania=cele.slice(0,2).flatMap(({okres,start})=>post[okres].map(w=>({...w,okres,start})))
      const odzyskane=h.odzyskane()
      const sport=zPodsumowaniem(m.org,stan.kto,zdarzenia(m.org,{kto:stan.kto,cele:stan.cele,osoby:[],relacje:[],wpisy:[],pojedynki:[]},medale,cele,wyzwania),medale,odzyskane)
      db.prepare('INSERT OR REPLACE INTO heritage_sygnaly VALUES(?,?,?)').run(m.org,m.konto,JSON.stringify(sport))
      return {sezon:sezon(biegi,t,cele[0].start),celOne:m.cel,maksimum:biegi.reduce((m,z)=>Math.max(m,z.metry),0),celImportu:celTygodnia({cel:celDawny,metry:tydzienImportu(biegi).map(b=>b.metry)}),
        historia:medale.map(b=>({...b,ocena:polityka(b,{
          spelniona:wynik.spelnione.includes(b.id),
          zamkniete:post.archiwum.some(w=>w.id===b.id&&w.koniec<kluczDaty(new Date(t)))})})),spelnione:wynik.spelnione,wersja:m.wersja,
        katalog:definicje.filter(b=>!b.hidden&&!b.bez_reguly||wynik.lista.some(x=>x.id===b.id)),
        cele,post,biegi:biegi.map(({id,metry,sekundy,zrodlo,utc})=>({id,metry,sekundy,zrodlo,utc}))}
    }
    wymagaj(Object.keys(q).length===(q.typ==='skrzynka'?1:2))
    const args=[m.org,m.konto]
    const sport=db.prepare('SELECT lista FROM heritage_sygnaly WHERE org=? AND konto=?').get(...args)
    const lista=zdarzenia(m.org,grupa.czytaj(podmiot,'skrzynka'),[],[],[]).concat(JSON.parse(sport?.lista??'[]').filter(z=>!z.cicha))
    m.sprawdzAktualnosc()
    if(q.typ==='przeczytano')wymagaj(typeof q.nr==='string'&&lista.some(w=>w.nr===q.nr))
    return wlasciciel.skrzynka(k,lista,q.nr,sprawdz)
  }
  // Zmiana nazwy konta w Genesis. Zwraca pseudonim, pod którym osoba nadal występuje w społeczności, gdy sama wybrała inny.
  wykonaj.nazwaKonta=(konto,stara,nowa)=>{
    // Nazwa, której społeczność by nie przyjęła, zostaje tam po staremu. Znak złożony i rozłożony (ą) to ta sama nazwa.
    const tam=bezpieczna(nowa)
    if(tam===nowa.normalize('NFC'))db.prepare("UPDATE hv_osoby SET dane=json_set(dane,'$.nazwa',?) WHERE id=? AND json_extract(dane,'$.nazwa')=?").run(tam,konto,bezpieczna(stara))
    return db.prepare("SELECT json_extract(dane,'$.nazwa') AS nazwa FROM hv_osoby WHERE id=? AND json_extract(dane,'$.nazwa')<>?").get(konto,tam)?.nazwa??null
  }
  wykonaj.uniewaznij=({org,konto})=>db.prepare('DELETE FROM heritage_sygnaly WHERE org=? AND konto=?').run(org,konto)
  return wykonaj
}
