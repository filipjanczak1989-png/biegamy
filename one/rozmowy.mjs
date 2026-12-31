import {createHash,randomUUID} from 'node:crypto'
import {dekoduj} from './heritage/media.mjs'

const wymagaj=(ok,kod=400)=>{if(!ok)throw Object.assign(Error('Rozmowa niedostępna'),{kod})}
const KLUCZ=/^[a-f0-9]{32}$/,ID=/^[a-z0-9_-]{1,48}$/,DOBA=86400000
export const LIMITY={wiadomosci:100,zdjecia:20,naraz:4}
export const POWODY=['spam','obraza','nieodpowiednie','prywatnosc','inne']
export const tekstOk=t=>typeof t==='string'&&t.length<=1000&&t.trim()!==''&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(t)

// Rozmowy zawodników i zdjęcia w rozmowach. Rozmowa trener–zawodnik zostaje w skrzynce klubu, tu dochodzą do niej tylko zdjęcia.
//   Rozmowę zawodników otwiera znajomość w Heritage (port `znajomi`). Wiadomości należą do tej jednej znajomości: po jej zerwaniu albo
//   blokadzie nikt ich nie przeczyta, a nowa znajomość zaczyna od pustej rozmowy, tak jak nowa zgoda dla trenera.
//   Każdy odczyt i zapis sprawdza prawo od nowa. Numer zdjęcia nie daje dostępu.
export function rozmowy(db,{skrzynka,wyslij,poWiadomosci=()=>{},wyciszona=()=>false,dekoder=dekoduj,zegar=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS wiadomosci_zawodnikow(
      nr INTEGER PRIMARY KEY,org TEXT NOT NULL,autor TEXT NOT NULL,adresat TEXT NOT NULL,relacja TEXT NOT NULL,klucz TEXT NOT NULL,
      tekst TEXT NOT NULL,czas INTEGER NOT NULL,odczyt INTEGER NOT NULL DEFAULT 0,
      stan TEXT NOT NULL DEFAULT 'jest' CHECK(stan IN ('jest','wycofana','ukryta')),UNIQUE(org,autor,klucz)) STRICT;
    CREATE INDEX IF NOT EXISTS wiadomosci_relacji ON wiadomosci_zawodnikow(org,relacja,nr);
    CREATE TABLE IF NOT EXISTS zdjecia_rozmow(
      org TEXT NOT NULL,id TEXT NOT NULL,autor TEXT NOT NULL,adresat TEXT NOT NULL,rodzaj TEXT NOT NULL CHECK(rodzaj IN ('zawodnik','trener')),
      watek TEXT NOT NULL,klucz TEXT NOT NULL,skrot TEXT NOT NULL,czas INTEGER NOT NULL,szerokosc INTEGER NOT NULL,wysokosc INTEGER NOT NULL,
      obraz BLOB,mini BLOB,PRIMARY KEY(org,id),UNIQUE(org,autor,klucz)) STRICT;
    CREATE TABLE IF NOT EXISTS zgloszenia_wiadomosci(
      nr INTEGER PRIMARY KEY,org TEXT NOT NULL,wiadomosc INTEGER NOT NULL,kto TEXT NOT NULL,powod TEXT NOT NULL,czas INTEGER NOT NULL,
      decyzja TEXT CHECK(decyzja IN ('ukryta','zostaje')),uzasadnienie TEXT,moderator TEXT,UNIQUE(org,wiadomosc)) STRICT`)
  const strona=db.prepare('SELECT * FROM wiadomosci_zawodnikow WHERE org=? AND relacja=? AND nr<? ORDER BY nr DESC LIMIT 31')
  const jedna=db.prepare('SELECT * FROM wiadomosci_zawodnikow WHERE org=? AND nr=?')
  const poKluczu=db.prepare('SELECT * FROM wiadomosci_zawodnikow WHERE org=? AND autor=? AND klucz=?')
  const dodaj=db.prepare('INSERT INTO wiadomosci_zawodnikow(org,autor,adresat,relacja,klucz,tekst,czas) VALUES(?,?,?,?,?,?,?)')
  const ostatnia=db.prepare('SELECT * FROM wiadomosci_zawodnikow WHERE org=? AND relacja=? ORDER BY nr DESC LIMIT 1')
  const ileNowych=db.prepare("SELECT count(*) AS n FROM wiadomosci_zawodnikow WHERE org=? AND relacja=? AND adresat=? AND odczyt=0 AND stan='jest'")
  const przeczytaj=db.prepare('UPDATE wiadomosci_zawodnikow SET odczyt=1 WHERE org=? AND relacja=? AND adresat=? AND nr<=?')
  const ileDzis=db.prepare('SELECT count(*) AS n FROM wiadomosci_zawodnikow WHERE org=? AND autor=? AND czas>?')
  const zmienStan=db.prepare('UPDATE wiadomosci_zawodnikow SET stan=?,tekst=? WHERE org=? AND nr=?')
  const zdjecieWiadomosci=db.prepare('SELECT id,szerokosc,wysokosc,obraz IS NOT NULL AS jest FROM zdjecia_rozmow WHERE org=? AND autor=? AND klucz=?')
  const zdjecie=db.prepare('SELECT * FROM zdjecia_rozmow WHERE org=? AND id=?')
  const zdjecieKlucza=db.prepare('SELECT * FROM zdjecia_rozmow WHERE org=? AND autor=? AND klucz=?')
  const dodajZdjecie=db.prepare('INSERT INTO zdjecia_rozmow VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
  const ileZdjec=db.prepare('SELECT count(*) AS n FROM zdjecia_rozmow WHERE org=? AND autor=? AND czas>?')
  const skasujObraz=db.prepare('UPDATE zdjecia_rozmow SET obraz=NULL,mini=NULL WHERE org=? AND autor=? AND klucz=?')
  const zgloszenie=db.prepare('SELECT * FROM zgloszenia_wiadomosci WHERE org=? AND wiadomosc=?')
  let znajomiOsoby=()=>[],czynny=()=>true,naraz=0

  const pola=(q,...nazwy)=>wymagaj(Object.keys(q).sort().join()===nazwy.sort().join())
  function zawodnik(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  const lista=(p,k)=>znajomiOsoby(k.org,k.konto).filter(o=>p.jestZawodnikiem?.(o.id,k.org)??czynny(o.id))
  function rozmowca(p,k,id){
    wymagaj(typeof id==='string'&&ID.test(id))
    const o=lista(p,k).find(o=>o.id===id)
    wymagaj(o,403)
    return o
  }
  // Kto z kim i w której znajomości albo okresie zgody. Ten sam wynik przed wysyłką zdjęcia i po jego przetworzeniu.
  function strony(p,s,q){
    const k=p.kontekst(s)
    if(k.rola==='zawodnik'&&q.do!==undefined){
      const o=rozmowca(p,zawodnik(p,s),q.do)
      return {org:k.org,ja:k.konto,drugi:o.id,rodzaj:'zawodnik',watek:o.relacja,konto:null}
    }
    wymagaj(['zawodnik','trener'].includes(k.rola)&&!k.zablokowane,403)
    const konto=k.rola==='trener'?q.cel:k.konto
    wymagaj(typeof konto==='string')
    const trener=p.rozmowa(s,konto),watek=trener&&p.odbiorcaOceny(s,konto)
    wymagaj(trener&&typeof watek==='string'&&(k.rola==='zawodnik'||trener===k.konto),403)
    return {org:k.org,ja:k.konto,drugi:k.rola==='trener'?konto:trener,rodzaj:'trener',watek,konto}
  }
  const zdjecieDla=(org,autor,klucz)=>{
    const z=zdjecieWiadomosci.get(org,autor,klucz)
    return z?{zdjecie:z.jest?{id:z.id,szerokosc:z.szerokosc,wysokosc:z.wysokosc}:{usuniete:true}}:{}
  }
  const opis=(k,w)=>({nr:w.nr,czas:w.czas,wlasna:w.autor===k.konto,przeczytana:!!w.odczyt,nowa:w.adresat===k.konto&&!w.odczyt&&w.stan==='jest',stan:w.stan,
    tekst:w.stan==='jest'?w.tekst:'',...(w.stan==='jest'?zdjecieDla(k.org,w.autor,w.klucz):{}),
    ...(w.autor===k.konto?{}:{zgloszona:!!zgloszenie.get(k.org,w.nr)})})
  function wpisz(st,klucz,tekst){
    const byla=poKluczu.get(st.org,st.ja,klucz)
    if(byla){
      wymagaj(byla.relacja===st.watek&&byla.tekst===tekst,409)
      return {zapisano:true,powtorzenie:true}
    }
    wymagaj(ileDzis.get(st.org,st.ja,zegar()-DOBA).n<LIMITY.wiadomosci,429)
    dodaj.run(st.org,st.ja,st.drugi,st.watek,klucz,tekst,zegar())
    return {zapisano:true,powtorzenie:false}
  }
  function wTransakcji(f){
    db.exec('BEGIN IMMEDIATE')
    try{const w=f();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function moderator(p,s){
    const u=p.moderator?.(s)
    wymagaj(u&&!u.tylkoFoto,403)
    return u
  }
  const nowaOd=(k,o)=>ileNowych.get(k.org,o.relacja,k.konto).n
  const polecenia={
    rozmowy(p,s,q){
      pola(q)
      const k=p.kontekst(s)
      wymagaj(['zawodnik','trener'].includes(k.rola),403)
      if(k.rola==='trener'){
        const podopieczni=p.podopieczni(s).osoby.flatMap(a=>{
        const z=p.zakresyRaportu(s,a.id)
        if(z.plan!==true||z.treningi!==true||p.rozmowa(s,a.id)!==k.konto)return []
        return [{id:a.id,nazwa:a.nazwa,...skrzynka(p,s,a.id)}]
      }).sort((a,b)=>b.nowe-a.nowe||(b.ostatnia?.nr??0)-(a.ostatnia?.nr??0))
        return {podopieczni,nowe:wyciszona(k.org,k.konto,'trener')?0:podopieczni.reduce((n,o)=>n+o.nowe,0)}
      }
      zawodnik(p,s)
      const prowadzi=p.rozmowa(s,k.konto)
      return {trener:prowadzi?skrzynka(p,s,k.konto):null,...(prowadzi===k.konto?{samTrener:true}:{}),zawodnicy:lista(p,k).map(o=>{
        const w=ostatnia.get(k.org,o.relacja)
        return {id:o.id,nazwa:o.nazwa,nowe:nowaOd(k,o),ostatnia:w?{nr:w.nr,czas:w.czas,wlasna:w.autor===k.konto,tekst:w.stan==='jest'?w.tekst.slice(0,80):''}:null}
      }).sort((a,b)=>(b.ostatnia?.nr??0)-(a.ostatnia?.nr??0))}
    },
    rozmowa(p,s,q){
      pola(q,'z',...(Object.hasOwn(q,'przed')?['przed']:[]))
      wymagaj(q.przed===undefined||Number.isSafeInteger(q.przed)&&q.przed>0)
      const k=zawodnik(p,s),o=rozmowca(p,k,q.z),l=strona.all(k.org,o.relacja,q.przed??Number.MAX_SAFE_INTEGER)
      return {id:o.id,nazwa:o.nazwa,wiadomosci:l.slice(0,30).map(w=>opis(k,w)),...(l.length>30?{przed:l[29].nr}:{})}
    },
    napisz(p,s,q){
      pola(q,'do','klucz','tekst')
      wymagaj(typeof q.klucz==='string'&&KLUCZ.test(q.klucz)&&tekstOk(q.tekst))
      zawodnik(p,s)
      const st=strony(p,s,q),w=wTransakcji(()=>wpisz(st,q.klucz,q.tekst.trim()))
      if(!w.powtorzenie)poWiadomosci(st.org,st.drugi,'znajomi')
      return w
    },
    odczytRozmowy(p,s,q){
      pola(q,'z','nr')
      wymagaj(Number.isSafeInteger(q.nr)&&q.nr>0)
      const k=zawodnik(p,s),o=rozmowca(p,k,q.z)
      return {przeczytano:przeczytaj.run(k.org,o.relacja,k.konto,q.nr).changes}
    },
    // Po wycofaniu treść znika u obu stron. Zostaje ślad, że wiadomość była, żeby odpowiedzi nie wisiały w powietrzu.
    wycofajWiadomosc(p,s,q){
      pola(q,'z','nr')
      wymagaj(Number.isSafeInteger(q.nr))
      const k=zawodnik(p,s),o=rozmowca(p,k,q.z)
      return wTransakcji(()=>{
        const w=jedna.get(k.org,q.nr)
        wymagaj(w&&w.relacja===o.relacja&&w.autor===k.konto,404)
        if(w.stan==='wycofana')return {wycofano:true,ponowienie:true}
        const z=zgloszenie.get(k.org,w.nr)
        wymagaj(w.stan==='jest',409)
        // Zgłoszoną wiadomość najpierw ocenia moderator. Autor nie usunie dowodu.
        wymagaj(!z||z.decyzja,423)
        zmienStan.run('wycofana','',k.org,w.nr)
        skasujObraz.run(k.org,w.autor,w.klucz)
        return {wycofano:true,ponowienie:false}
      })
    },
    zglosWiadomosc(p,s,q){
      pola(q,'z','nr','powod')
      wymagaj(POWODY.includes(q.powod)&&Number.isSafeInteger(q.nr))
      const k=zawodnik(p,s),o=rozmowca(p,k,q.z),w=jedna.get(k.org,q.nr)
      wymagaj(w&&w.relacja===o.relacja&&w.adresat===k.konto&&w.stan==='jest',404)
      const {changes}=db.prepare('INSERT INTO zgloszenia_wiadomosci(org,wiadomosc,kto,powod,czas) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING').run(k.org,w.nr,k.konto,q.powod,zegar())
      return {zgloszono:true,ponowienie:!changes}
    },
    // Moderator widzi wyłącznie zgłoszoną wiadomość, bez rozmowy i bez nazw. Swojej sprawy nie rozstrzyga.
    zgloszoneWiadomosci(p,s,q){
      pola(q)
      const u=moderator(p,s)
      return {lista:db.prepare(`SELECT z.nr,z.powod,z.czas,w.tekst,w.autor,w.klucz,:k IN (w.autor,w.adresat) AS wlasna FROM zgloszenia_wiadomosci z
        JOIN wiadomosci_zawodnikow w ON w.org=z.org AND w.nr=z.wiadomosc WHERE z.org=:org AND z.decyzja IS NULL ORDER BY z.nr LIMIT 50`).all({k:u.konto,org:u.org})
        .map(({autor,klucz,wlasna,...z})=>wlasna?{nr:z.nr,wylaczony:true}:{...z,zdjecie:!!zdjecieKlucza.get(u.org,autor,klucz)?.obraz})}
    },
    zdjecieZgloszone(p,s,q){
      pola(q,'nr')
      const {w,u}=sprawa(moderator(p,s),q.nr),z=zdjecieKlucza.get(u.org,w.autor,w.klucz)
      wymagaj(z?.obraz,404)
      return {jpeg:Buffer.from(z.obraz).toString('base64')}
    },
    rozstrzygnijZgloszenie(p,s,q){
      pola(q,'nr','ukryj','powod')
      wymagaj(typeof q.ukryj==='boolean'&&tekstOk(q.powod)&&q.powod.trim().length<=280)
      return wTransakcji(()=>{
        const {w,u}=sprawa(moderator(p,s),q.nr)
        db.prepare('UPDATE zgloszenia_wiadomosci SET decyzja=?,uzasadnienie=?,moderator=? WHERE org=? AND nr=?').run(q.ukryj?'ukryta':'zostaje',q.powod.trim(),u.konto,u.org,q.nr)
        if(q.ukryj){
          zmienStan.run('ukryta','',u.org,w.nr)
          skasujObraz.run(u.org,w.autor,w.klucz)
        }
        return {rozstrzygnieto:true}
      })
    },
    // Zdjęcie idzie osobną drogą (/v1/foto), bo zwykłe polecenie ma 4096 znaków. Dekoder zapisuje je od nowa, więc znikają metadane z miejscem.
    async wyslijZdjecie(p,s,q){
      const adres=['do','cel'].filter(n=>Object.hasOwn(q,n))
      wymagaj(adres.length<=1)
      pola(q,'klucz','tekst','jpeg',...adres)
      wymagaj(typeof q.klucz==='string'&&KLUCZ.test(q.klucz)&&typeof q.jpeg==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(q.jpeg)&&(q.tekst===''||tekstOk(q.tekst)))
      const {rewizja}=p.kontekst(s),st=strony(p,s,q),bajty=Buffer.from(q.jpeg,'base64'),skrot=createHash('sha256').update(bajty).digest('hex'),tekst=q.tekst.trim()||'Zdjęcie'
      const byle=()=>{
        const b=zdjecieKlucza.get(st.org,st.ja,q.klucz)
        if(b)wymagaj(b.skrot===skrot&&b.watek===st.watek,409)
        return b&&{zapisano:true,powtorzenie:true}
      }
      const juz=byle()
      if(juz)return juz
      const limit=()=>wymagaj(ileZdjec.get(st.org,st.ja,zegar()-DOBA).n<LIMITY.zdjecia,429)
      limit()
      wymagaj(naraz<LIMITY.naraz,503)
      naraz++
      let m
      try{m=await dekoder(bajty)}finally{naraz--}
      // W tym czasie druga strona mogła cofnąć zgodę, zerwać znajomość albo zablokować.
      wymagaj(p.kontekst(s).rewizja===rewizja&&JSON.stringify(strony(p,s,q))===JSON.stringify(st),409)
      const w=wTransakcji(()=>{
        const teraz=byle()
        if(teraz)return teraz
        limit()
        dodajZdjecie.run(st.org,randomUUID(),st.ja,st.drugi,st.rodzaj,st.watek,q.klucz,skrot,zegar(),m.width,m.height,Buffer.from(m.data,'base64'),Buffer.from(m.thumb,'base64'))
        return st.rodzaj==='zawodnik'?wpisz(st,q.klucz,tekst):wyslij(p,s,{klucz:q.klucz,tekst,...(q.cel?{cel:q.cel}:{})})
      })
      if(!w.powtorzenie&&st.rodzaj==='zawodnik')poWiadomosci(st.org,st.drugi,'znajomi')
      return w
    },
    zdjecieRozmowy(p,s,q){
      pola(q,'id','mini',...(Object.hasOwn(q,'cel')?['cel']:[]))
      const {z}=mojeZdjecie(p,s,q),b=q.mini===true?z.mini:z.obraz
      wymagaj(b,404)
      return {jpeg:Buffer.from(b).toString('base64')}
    },
    usunZdjecieRozmowy(p,s,q){
      pola(q,'id',...(Object.hasOwn(q,'cel')?['cel']:[]))
      return wTransakcji(()=>{
        const {z,k}=mojeZdjecie(p,s,q)
        wymagaj(z.autor===k.konto,403)
        const w=z.rodzaj==='zawodnik'&&poKluczu.get(k.org,z.autor,z.klucz),zg=w&&zgloszenie.get(k.org,w.nr)
        wymagaj(!zg||zg.decyzja,423)
        skasujObraz.run(k.org,z.autor,z.klucz)
        return {usunieto:true}
      })
    }
  }
  function sprawa(u,nr){
    wymagaj(Number.isSafeInteger(nr))
    const z=db.prepare('SELECT * FROM zgloszenia_wiadomosci WHERE org=? AND nr=?').get(u.org,nr)
    wymagaj(z,404)
    const w=jedna.get(u.org,z.wiadomosc)
    wymagaj(w,404)
    wymagaj(![w.autor,w.adresat].includes(u.konto),403)
    wymagaj(!z.decyzja,409)
    return {z,w,u}
  }
  function mojeZdjecie(p,s,q){
    wymagaj(typeof q.id==='string')
    const k=p.kontekst(s),z=zdjecie.get(k.org,q.id)
    wymagaj(z&&[z.autor,z.adresat].includes(k.konto),404)
    const st=strony(p,s,z.rodzaj==='zawodnik'?{do:z.autor===k.konto?z.adresat:z.autor}:{cel:q.cel})
    wymagaj(st.watek===z.watek&&[st.ja,st.drugi].sort().join()===[z.autor,z.adresat].sort().join(),404)
    if(z.rodzaj==='zawodnik')wymagaj(poKluczu.get(k.org,z.autor,z.klucz)?.stan==='jest',404)
    return {k,z}
  }
  return {polecenia,zdjecieDla,znajomi:lista,polacz(port){znajomiOsoby=port},
    noweOdZnajomych(p,s){
      const k=zawodnik(p,s)
      return lista(p,k).reduce((n,o)=>n+nowaOd(k,o),0)
    }}
}
