import {existsSync} from 'node:fs'
import {zDawnego} from '../rodzaje.mjs'
import {zDawnegoTreningu} from '../rozszerzony-trening.mjs'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {pytania,tabelaPytan} from './powtorzenia.mjs'

// Historia z BiegaMy.run w One. Zapisuje ją wyłącznie narzędzie przejścia, a osoba ją czyta. Trener nie ma tu dostępu.
//   dawne             rekordy osoby w dawnym kształcie, tylko do odczytu. inny: druga osoba rekordu, żeby zniknął razem z jej kontem
//   dawne_osoby       skąd przyszła osoba i czy jej biegi czekają na decyzję o trenerze
//   dawne_rekordy     księga: każdy stary rekord raz, z losem i skrótem treści. Dzięki niej powtórne wczytanie niczego nie dubluje
//   dawne_wydarzenia  zawody i akcje charytatywne, bez danych osób
export const RODZAJE_DAWNYCH=Object.freeze({trening:'Treningi',plan:'Plany',wynik:'Wyniki',start:'Biegi akcji',zapis:'Zapisy na zawody',cel:'Cele startowe',rekord:'Rekordy życiowe',akcja:'Akcje charytatywne',
  odznaka:'Dawne odznaki',brawa:'Brawa',wiadomosc:'Rozmowa z trenerem',rozmowa:'Wiadomości',komentarz:'Komentarze pod treningami',pojedynek:'Pojedynki',cykl:'Plany z generatora',szablon:'Szablony trenera',zegarek:'Zegarek'})
const STRONA=30,PARTIA=250,ZAWODOW=100
// Strona akcji należy do starej aplikacji i zostaje pod biegamy.run także po przejściu. Tylko tam licznik jest żywy.
const stronaAkcji=skrot=>/^[a-z0-9-]{2,40}$/.test(skrot??'')&&existsSync(new URL('../../'+skrot+'.html',import.meta.url))?'https://biegamy.run/'+skrot:null
export function tabeleDawne(db){
  db.exec(`CREATE TABLE IF NOT EXISTS dawne(
    org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,id TEXT NOT NULL,dzien TEXT NOT NULL,inny TEXT,stan TEXT NOT NULL,odcisk TEXT NOT NULL,
    dane TEXT NOT NULL CHECK(json_valid(dane)),PRIMARY KEY(org,konto,rodzaj,id)) STRICT;
    CREATE INDEX IF NOT EXISTS dawne_dni ON dawne(org,konto,rodzaj,dzien);
    CREATE TABLE IF NOT EXISTS dawne_osoby(
    org TEXT NOT NULL,konto TEXT NOT NULL,zrodlo TEXT NOT NULL,trener TEXT,stan TEXT NOT NULL CHECK(stan IN ('czeka','gotowe')),czas INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT;
    CREATE TABLE IF NOT EXISTS dawne_rekordy(
    org TEXT NOT NULL,tabela TEXT NOT NULL,klucz TEXT NOT NULL,konto TEXT,los TEXT NOT NULL,odcisk TEXT NOT NULL,PRIMARY KEY(org,tabela,klucz)) STRICT;
    CREATE TABLE IF NOT EXISTS dawne_wydarzenia(
    org TEXT NOT NULL,rodzaj TEXT NOT NULL,id TEXT NOT NULL,dzien TEXT NOT NULL,dane TEXT NOT NULL CHECK(json_valid(dane)),PRIMARY KEY(org,rodzaj,id)) STRICT`)
  tabelaPytan(db)
}
// Dawne zdarzenia nie są nowością. Zostają nieprzeczytane tylko te, na które osoba ma jeszcze odpowiedzieć.
export async function wyciszSkrzynke(heritage,uchwyt,{zostaw=['Zaproszenie do znajomych'],tylko=null}={}){
  await heritage(uchwyt,{typ:'sport'})
  for(const z of await heritage(uchwyt,{typ:'skrzynka'}))if(z.nowa&&!zostaw.includes(z.typ)&&(!tylko||tylko.includes(z.typ)))await heritage(uchwyt,{typ:'przeczytano',nr:z.nr})
}
// Przyszłe zawody, którym stara aplikacja nie podała dystansu. Uzupełnia je osoba na ekranie Starty.
export const celeBezDystansu=db=>(org,konto,dzis)=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne'").get()?
  [...new Map(db.prepare("SELECT json_extract(dane,'$.start') s FROM dawne WHERE org=? AND konto=? AND rodzaj IN ('zapis','cel') AND stan='historia' AND dzien>=? AND json_extract(dane,'$.start') IS NOT NULL AND json_extract(dane,'$.start.metry') IS NULL ORDER BY dzien,rodzaj,id")
    .all(org,konto,dzis).map(w=>JSON.parse(w.s)).map(s=>[s.id,s])).values()]:[]
export const SPORTOWE=Object.freeze(['Zdobyta odznaka','Osiągnięty cel','Ukończone wyzwanie'])

export const dawne=({db,importy,aktywnosci,terminy,starty:lista,p,poZapisie=()=>{},poImporcie=async()=>{},zegar=Date.now})=>{
  tabeleDawne(db)
  const sql={
    osoba:db.prepare('SELECT stan,czas FROM dawne_osoby WHERE org=? AND konto=?'),
    gotowe:db.prepare("UPDATE dawne_osoby SET stan='gotowe',czas=? WHERE org=? AND konto=?"),
    liczby:db.prepare('SELECT rodzaj,count(*) n FROM dawne WHERE org=? AND konto=? GROUP BY rodzaj'),
    czekaja:db.prepare("SELECT id,json_extract(dane,'$.bieg') bieg FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND stan='czeka' ORDER BY json_extract(dane,'$.bieg.dostawca') DESC,json_extract(dane,'$.bieg.utc'),id LIMIT ?"),
    wDzienniku:db.prepare("UPDATE dawne SET stan='dziennik' WHERE org=? AND konto=? AND rodzaj='trening' AND id=?"),
    // Teczkę zakłada jej właściciel (teczka.mjs). Podbiegi, start treningowy i odnośnik idą obok biegu, a to, co osoba wpisała w One, zostaje.
    teczka:()=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='teczka_osoby'").get()&&db.prepare('INSERT OR IGNORE INTO teczka_osoby(org,konto,rodzaj,id,wersja,dane,odbiorca,zapisano) VALUES(?,?,?,?,1,?,?,?)'),
    pelny:db.prepare("SELECT dane FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND id=?"),
    // Rodzaj z dawnej aplikacji ma wersję 0: osoba jeszcze go w One nie zmieniała. Podany w One ma pierwszeństwo.
    rodzaj:db.prepare('INSERT OR IGNORE INTO rodzaje_biegow(org,konto,dostawca,wpis,wersja,rodzaj,zapisano) VALUES(?,?,?,?,0,?,?)'),
    inne:db.prepare("SELECT id,json_extract(dane,'$.aktywnosc') a FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND stan='aktywnosc-czeka' ORDER BY dzien,id LIMIT ?"),
    inna:db.prepare("UPDATE dawne SET stan=?,dane=json_remove(dane,'$.aktywnosc.dawna') WHERE org=? AND konto=? AND rodzaj='trening' AND id=?"),
    plany:db.prepare("SELECT id,json_extract(dane,'$.kalendarz') k FROM dawne WHERE org=? AND konto=? AND rodzaj='plan' AND stan='plan-czeka' ORDER BY dzien,id"),
    plan:db.prepare("UPDATE dawne SET stan=?,dane=json_remove(dane,'$.kalendarz.id','$.kalendarz.dawna') WHERE org=? AND konto=? AND rodzaj='plan' AND id=?"),
    planZostaje:db.prepare("UPDATE dawne SET stan=?,dane=json_set(dane,'$.kalendarz',json(?),'$.powod',?) WHERE org=? AND konto=? AND rodzaj='plan' AND id=?"),
    strona:db.prepare(`SELECT id,dzien,stan,dane FROM dawne WHERE org=? AND konto=? AND rodzaj=?
      ORDER BY dzien DESC,coalesce(json_extract(dane,'$.kiedy'),json_extract(dane,'$.utc'),0) DESC,id LIMIT ? OFFSET ?`),
    starty:db.prepare("SELECT rodzaj,id,stan,json_extract(dane,'$.start') s FROM dawne WHERE org=? AND konto=? AND rodzaj IN ('zapis','cel') AND stan IN ('start','start-czeka') ORDER BY rodzaj DESC,id"),
    start:db.prepare('UPDATE dawne SET stan=? WHERE org=? AND konto=? AND rodzaj=? AND id=?'),
    moje:db.prepare("SELECT id,dzien,dane FROM dawne WHERE org=? AND konto=? AND rodzaj=? AND stan<>'skasowany' ORDER BY dzien,id"),
    wydarzenie:db.prepare('SELECT id,dzien,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj=? AND id=?'),
    nadchodzace:db.prepare('SELECT id,dzien,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj=? AND dzien>=? ORDER BY dzien,id LIMIT ?'),
    wydarzenia:db.prepare('SELECT id,dzien,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj=? ORDER BY dzien DESC,id')
  }
  const czytaj=w=>({...w,dane:JSON.parse(w.dane)})
  // Własny plan ze starej aplikacji wchodzi do własnego planu w One. Trener widzi go na tej samej zgodzie, co każdą inną własną jednostkę.
  function doPlanu({org,konto}){
    const lista=sql.plany.all(org,konto).map(w=>({trening:w.id,...JSON.parse(w.k)}))
    if(lista.length)p.wTle(konto,org,s=>{
      db.exec('BEGIN IMMEDIATE')
      try{
        const wynik=terminy.zDawnych.wpisz([org,konto,konto],lista.map(({trening,id,dawna,czas,...jednostka})=>({id,dawna,czas,jednostka})),{odbiorca:terminy.odbiorcaPlanu(p,s,konto)})
        wynik.forEach(({id,powod},i)=>{
          const {trening,dawna}=lista[i],stan=id===null?'historia':'wlasny/'+id
          if(!powod||powod==='bez-zmian')sql.plan.run(stan,org,konto,trening)
          else sql.planZostaje.run(stan,JSON.stringify(dawna??null),powod,org,konto,trening)
        })
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    })
  }
  // Zapis i cel na przyszłe zawody wchodzą do listy startów One. Trener widzi je na tej samej zgodzie, co każdy inny start. Zapis dodany po celu
  // zmienia nietknięty jeszcze start, a kto zapisał się w One sam, temu drugiego nie dokładamy.
  function doStartow({org,konto}){
    const wszystkie=sql.starty.all(org,konto).map(w=>({rodzaj:w.rodzaj,rekord:w.id,jest:w.stan==='start',...JSON.parse(w.s)})),nasze=new Set(wszystkie.filter(w=>w.jest).map(w=>w.id))
    if(wszystkie.some(w=>!w.jest))p.wTle(konto,org,s=>lista.transakcja(()=>{
      const odbiorca=terminy.odbiorcaPlanu(p,s,konto)
      for(const {rodzaj,rekord,jest,id,zawody,nazwa,dzien,metry,stan} of wszystkie)if(!jest){
        const moje=lista.wiersze(org,konto),byl=moje.find(w=>w.id===id||w.zawody===zawody)
        if(!byl&&moje.length>=lista.LIMIT)continue
        if(!byl){
          lista.zapisz({org,konto,id,wersja:1,zawody,nazwa,dzien,metry,cel:null,stan,wynik:null,odbiorca})
          nasze.add(id)
        }else if(nasze.has(byl.id)&&byl.wersja===1&&byl.stan==='plan'&&stan==='zapisany')lista.zapisz({...byl,stan})
        sql.start.run(nasze.has(id)?'start':'historia',org,konto,rodzaj,rekord)
      }
    }))
  }
  // Biegi wchodzą do dziennika przez tę samą bramkę co zegarek, partiami, żeby nie zatrzymać innych osób. Zapis w dzienniku i zmiana stanu
  // w historii to jedna transakcja, więc przerwane wczytywanie dokończy następna próba. Podobnych nie łączymy: każdy wchodzi osobno, tak jak
  // był w starej aplikacji, a o powtórzenia pytamy osobę. kto: czyja to decyzja, narzędzia przejścia czy zawodnika.
  async function doDziennika({org,konto},kto='przejscie'){
    const wynik={zapisane:0,osobne:0,byly:0,aktywnosci:0,podobneAktywnosci:0}
    doPlanu({org,konto})
    doStartow({org,konto})
    // Rower, siła i reszta. Nie liczą się do kilometrów biegowych, odznak ani akcji, więc wchodzą obok bramki biegów.
    for(let l;(l=sql.inne.all(org,konto,PARTIA)).length;await new Promise(setImmediate))p.wTle(konto,org,s=>{
      const r=aktywnosci.zDawnych(p,s,l.map(w=>({trening:w.id,...JSON.parse(w.a)})),(id,stan)=>sql.inna.run(stan,org,konto,id))
      wynik.aktywnosci+=r.zapisane+r.poprawione
      wynik.podobneAktywnosci+=r.podobne
    })
    for(;;){
      const wiersze=sql.czekaja.all(org,konto,PARTIA).map(w=>({trening:w.id,...JSON.parse(w.bieg)}))
      if(!wiersze.length)return wynik
      const {dostawca}=wiersze[0],partia=wiersze.filter(w=>w.dostawca===dostawca)
      p.wTle(konto,org,s=>{
        const doBramki=({zrodlo,urzadzenie=null,id,utc,metry,czas,start=null,prywatny=false},decyzja=null)=>({prywatny,id,utc,strefa:'Europe/Warsaw',metry,czas,ruch:null,zrodlo,urzadzenie,start,decyzja})
        const poId=new Map(partia.map(w=>[w.id,w.trening])),stare=new Set(p.wykonaj(s,'porownaj',{}).historia.filter(x=>x.dostawca===dostawca).map(x=>x.id))
        const teczka=sql.teczka(),odbiorca=p.zakresyRaportu(s,konto).treningi===true?p.odbiorcaOceny(s,konto)??null:null
        const zanotuj=lista=>{for(const w of lista)if(w.stan!=='kolizja'){
          sql.wDzienniku.run(org,konto,poId.get(w.id))
          const dane=JSON.parse(sql.pelny.get(org,konto,poId.get(w.id))?.dane??'{}'),rodzaj=zDawnego(dane.typ)
          if(rodzaj)sql.rodzaj.run(org,konto,dostawca,w.id,rodzaj,zegar())
          for(const x of zDawnegoTreningu(dane))teczka?.run(org,konto,x.rodzaj,dostawca+'/'+w.id,JSON.stringify(x.dane),x.rodzaj==='link'||dane.bieg?.prywatny?null:odbiorca,zegar())
          wynik[stare.has(w.id)?'byly':'zapisane']++
        }}
        const kolizje=new Set(importy.zrodlo(p,s,dostawca,partia.map(w=>doBramki(w)),zanotuj).filter(w=>w.stan==='kolizja').map(w=>w.id))
        if(kolizje.size){
          const wersja=p.wykonaj(s,'porownaj',{}).wersja,osobno=partia.filter(w=>kolizje.has(w.id)).map(w=>doBramki(w,{wybor:'osobny',dziennik:wersja,kto}))
          importy.zrodlo(p,s,dostawca,osobno,zanotuj)
          wynik.osobne+=osobno.length
        }
        poZapisie(p.kontekst(s))
      })
      await new Promise(setImmediate)
    }
  }
  const powtorzenia=pytania({db,importy,p,doDziennika:k=>doDziennika(k,'zawodnik'),poZapisie,zegar})
  function osoba(sesja,rewizja){
    const k=p.kontekst(sesja)
    wymagaj(k.rola==='zawodnik',403)
    wymagaj(k.rewizja===rewizja,409)
    return k
  }
  function stan(k){
    const o=sql.osoba.get(k.org,k.konto)
    if(!o)return {jest:false}
    const liczby=Object.fromEntries(sql.liczby.all(k.org,k.konto).map(w=>[w.rodzaj,w.n]))
    return {jest:true,czeka:o.stan==='czeka',...(o.stan==='czeka'?{pytan:0,odpowiedzi:0}:{pytan:powtorzenia.ile(k),odpowiedzi:powtorzenia.ile(k,'gotowe')}),przeniesiono:o.czas,liczby,rodzaje:Object.entries(RODZAJE_DAWNYCH).filter(([r])=>liczby[r]&&!['zegarek','brawa'].includes(r)).map(([id,nazwa])=>({id,nazwa,ile:liczby[id]})),
      zegarek:!!liczby.zegarek,rekordy:sql.moje.all(k.org,k.konto,'rekord').map(w=>czytaj(w).dane),akcje:sql.wydarzenia.all(k.org,'akcja').map(w=>czytaj(w).dane)}
  }
  async function polecenie(sesja,rewizja,q){
    const pola={stan:'',lista:'rodzaj od',decyzja:'trener',pytania:'',powtorzenia:'odpowiedzi wersja'}
    wymagaj(q&&Object.hasOwn(pola,q.typ)&&Object.keys(q).every(x=>x==='typ'||pola[q.typ].split(' ').includes(x)),400)
    const k=osoba(sesja,rewizja)
    if(q.typ==='stan')return stan(k)
    wymagaj(sql.osoba.get(k.org,k.konto),404)
    if(q.typ==='lista'){
      const od=q.od??0
      wymagaj(Object.hasOwn(RODZAJE_DAWNYCH,q.rodzaj)&&Number.isSafeInteger(od)&&od>=0&&od<=1000000,400)
      const lista=sql.strona.all(k.org,k.konto,q.rodzaj,STRONA+1,od).map(czytaj)
      return {lista:lista.slice(0,STRONA).map(({id,dzien,stan,dane:{bieg,aktywnosc,kalendarz,start,...dane}})=>({id,dzien,wDzienniku:['dziennik','aktywnosc'].includes(stan),...dane})),dalej:lista.length>STRONA?od+STRONA:null}
    }
    if(['pytania','powtorzenia'].includes(q.typ)){
      // Najpierw decyzja o trenerze, bo z nią biegi wchodzą do dziennika.
      wymagaj(sql.osoba.get(k.org,k.konto).stan==='gotowe',409,'Najpierw zdecyduj, czy trener ma widzieć Twoje treningi.')
      return q.typ==='pytania'?powtorzenia.lista(sesja,k):powtorzenia.odpowiedz(sesja,k,q)
    }
    // Jedna decyzja osoby: czy jej trener ma widzieć plan i treningi, także te sprzed przejścia. Potem biegi wchodzą do dziennika.
    wymagaj(typeof q.trener==='boolean',400)
    wymagaj(sql.osoba.get(k.org,k.konto).stan==='czeka',409)
    if(q.trener)p.wykonaj(sesja,'zgoda',{tak:true})
    const wynik=await doDziennika(k)
    sql.gotowe.run(zegar(),k.org,k.konto)
    await poImporcie(k)
    return wynik
  }
  // Porty Heritage: ekrany Starty i Miasto Dobra. Wynik oficjalny to wyłącznie czas potwierdzony przez organizatora w starej bazie.
  function starty({org,konto}){
    const dzis=new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
    const moje=r=>sql.moje.all(org,konto,r).map(czytaj),[cele,zapisy,wyniki]=['cel','zapis','wynik'].map(moje)
    const zawody=new Map(sql.nadchodzace.all(org,'zawody',dzis,ZAWODOW).map(w=>[w.id,czytaj(w)]))
    for(const w of [...cele,...zapisy,...wyniki]){
      const id=w.dane.zawody,z=id&&!zawody.has(id)&&sql.wydarzenie.get(org,'zawody',id)
      if(z)zawody.set(id,czytaj(z))
    }
    if(!zawody.size&&!cele.length)return null
    const potwierdzone=new Map(wyniki.filter(w=>w.dane.oficjalny>0&&zawody.has(w.dane.zawody)).map(w=>[w.dane.zawody,w]))
    return {org,konto,kompletna:true,wersja:0,races:[...zawody.values()].map(z=>({id:z.id,name:z.dane.nazwa,date:z.dzien,status:'approved'})),
      race_goals:cele.filter(c=>c.dane.data).map(c=>({name:c.dane.nazwa,date:c.dane.data,...(zawody.has(c.dane.zawody)?{race_id:c.dane.zawody}:{})})),
      race_signups:zapisy.filter(z=>zawody.has(z.dane.zawody)).map(z=>({race_id:z.dane.zawody,org,konto})),
      wyniki:[...potwierdzone].map(([race_id,w])=>({race_id,org,konto,zatwierdzony:true,zrodlo:'organizator',stan:'ukończenie',wynikMs:w.dane.oficjalny*1000}))}
  }
  // Licznik trwającej akcji prowadzi dalej strona akcji. Tu jest migawka z dnia wczytania i mówi tylko tyle: jaka była suma tego dnia.
  // Stara baza nie zapisuje, czy organizator zatwierdził wynik, więc nie podajemy go jako zestawienia organizatora, także po końcu akcji.
  function akcje({org,konto}){
    const wydarzenia=sql.wydarzenia.all(org,'akcja').map(czytaj)
    if(!wydarzenia.length)return null
    const moje=new Map(sql.moje.all(org,konto,'akcja').map(czytaj).map(w=>[w.id,w.dane]))
    const dzis=new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
    const historiaAkcji=wydarzenia.map(({id,dane})=>{
      const u=moje.get(id),naZywo=dane.od<=dzis&&(!dane.do||dane.do>=dzis)?stronaAkcji(dane.skrot):null
      return {...dane,...(naZywo?{naZywo}:{}),...(dane.do<dzis&&dane.naDzien<=dane.do?{poKoncu:true}:{}),...(u?{udzial:{metry:u.metry??null,stawka:u.stawka??null}}:{})}
    })
    return {org,konto,historiaAkcji,bezUlicy:true}
  }
  return {polecenie,doDziennika,starty,akcje,stan}
}
