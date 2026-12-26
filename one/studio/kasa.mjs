// Oferta, sprzedaż i rozrachunki. WSZYSTKO TU JEST SYMULACJĄ: nikt nie płaci, nikt nie dostaje faktury, żaden terminal nie pracuje.
// Księga jest tylko dopisywana. Błąd naprawia korekta albo zwrot, nigdy zmiana wpisu.
//   saldo osoby = należności + korekty − wpłaty + zwroty. Dodatnie znaczy „do zapłaty”, ujemne „nadpłata”.
import {createHash,randomBytes} from 'node:crypto'
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,dodajDni,naMinuty,naGodzine,wPolsce,roznicaDni,numer,zJson,dzienTygodnia,miesiacOk} from './wspolne.mjs'

export const KATEGORIE=Object.freeze({miesieczny:'Miesięczny',roczny:'Roczny',open:'OPEN',godzinowy:'W wybranych godzinach',poranny:'Poranny',weekendowy:'Weekendowy',wejscia:'Pakiet wejść',jednorazowe:'Jednorazowe wejście',trening:'Trening personalny',pakiet:'Pakiet treningów',grupowe:'Zajęcia grupowe',rodzinny:'Rodzinny',firmowy:'Firmowy',sieciowy:'Wiele lokalizacji',probne:'Wejście próbne',wynajem:'Wynajem stanowiska lub sali'})
export const METODY=Object.freeze({gotowka:'Gotówka (próba)',karta:'Karta (próba)',przelew:'Przelew (próba)',online:'Online (próba)'})
export const VAT=['23','8','5','0','zw']
export const RODZAJE_KSIEGI=['naleznosc','korekta','wplata','zwrot']
const skrot=z=>createHash('sha256').update(z).digest('hex')
export const netto=(brutto,vat)=>vat==='zw'?brutto:Math.round(brutto*100/(100+Number(vat)))
// Numer NIP z cyfrą kontrolną. Literówka nie przejdzie do dokumentu.
export const nipOk=n=>typeof n==='string'&&/^\d{10}$/.test(n)&&[6,5,7,2,3,4,5,6,7].reduce((s,w,i)=>s+w*Number(n[i]),0)%11===Number(n[9])
const DOMYSLNE={kategoria:'miesieczny',od:null,do:null,dni:null,odnawialny:false,wypowiedzenie:0,osob:1,vat:'23',przedluza:true}

export function kasaStudia(db,{zegar,dziennik,obiekt,karnety,komunikat}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_oferta(org TEXT NOT NULL,produkt TEXT NOT NULL,dane TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,produkt)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_kody(org TEXT NOT NULL,kod TEXT NOT NULL,nazwa TEXT NOT NULL,procent INTEGER,kwota INTEGER,od TEXT NOT NULL,do TEXT NOT NULL,limit_uzyc INTEGER,aktywny INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,kod)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_firmy(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,nip TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_ksiega(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,klucz TEXT NOT NULL,konto TEXT,firma TEXT,rodzaj TEXT NOT NULL,kwota INTEGER NOT NULL,vat TEXT NOT NULL,opis TEXT NOT NULL,dotyczy INTEGER,karnet TEXT,produkt TEXT,kod TEXT,metoda TEXT,lokalizacja TEXT,kto TEXT,dzien TEXT NOT NULL,czas INTEGER NOT NULL,UNIQUE(org,klucz)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_ksiega_osoby ON studio_ksiega(org,konto,nr);
  CREATE INDEX IF NOT EXISTS studio_ksiega_dnia ON studio_ksiega(org,dzien);
  CREATE TABLE IF NOT EXISTS studio_umowy(org TEXT NOT NULL,id TEXT NOT NULL,konto TEXT NOT NULL,karnet TEXT NOT NULL,produkt TEXT NOT NULL,cena INTEGER NOT NULL,vat TEXT NOT NULL,wypowiedzenie INTEGER NOT NULL,stan TEXT NOT NULL,od TEXT NOT NULL,koniec TEXT,powod TEXT,czas INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_bony(org TEXT NOT NULL,id TEXT NOT NULL,skrot TEXT NOT NULL,koncowka TEXT NOT NULL,produkt TEXT NOT NULL,kupil TEXT,wydal TEXT,do TEXT NOT NULL,uzyl TEXT,uzyto INTEGER,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE UNIQUE INDEX IF NOT EXISTS studio_bony_skrot ON studio_bony(org,skrot)`)
  const dzis=()=>wPolsce(zegar()).dzien
  const p={
    oferta:db.prepare('SELECT * FROM studio_oferta WHERE org=? AND produkt=?'),oferty:db.prepare('SELECT * FROM studio_oferta WHERE org=?'),
    kod:db.prepare('SELECT * FROM studio_kody WHERE org=? AND kod=?'),wpis:db.prepare('SELECT * FROM studio_ksiega WHERE org=? AND nr=?'),
    klucz:db.prepare('SELECT * FROM studio_ksiega WHERE org=? AND klucz=?'),osoby:db.prepare('SELECT * FROM studio_ksiega WHERE org=? AND konto=? ORDER BY nr DESC'),
    okres:db.prepare('SELECT * FROM studio_ksiega WHERE org=? AND dzien BETWEEN ? AND ? ORDER BY nr'),
    dotyczy:db.prepare('SELECT rodzaj,SUM(kwota) AS suma FROM studio_ksiega WHERE org=? AND dotyczy=? GROUP BY rodzaj'),
    umowa:db.prepare('SELECT * FROM studio_umowy WHERE org=? AND id=?'),umowy:db.prepare('SELECT * FROM studio_umowy WHERE org=? ORDER BY czas DESC,id'),
    umowyOsoby:db.prepare('SELECT * FROM studio_umowy WHERE org=? AND konto=? ORDER BY czas DESC,id'),karnet:db.prepare('SELECT * FROM studio_karnety WHERE org=? AND id=?')
  }
  const dodatki=(org,produkt)=>({...DOMYSLNE,...zJson(p.oferta.get(org,produkt)?.dane,{}),wersja:p.oferta.get(org,produkt)?.wersja??0})
  // Godziny i dni karnetu. Dziennik One pyta o to przy każdej rezerwacji i obecności, tak samo jak o ważność.
  function ograniczenie(org,w,{dzien,minuta}){
    const o=zJson(p.oferta.get(org,w.produkt)?.dane)
    if(!o)return null
    if(o.dni&&!o.dni.includes(dzienTygodnia(dzien)))return 'Ten karnet działa w inne dni tygodnia.'
    if(o.od!==null&&o.od!==undefined&&minuta!==undefined&&(minuta<o.od||minuta>=o.do))return 'Ten karnet działa od '+naGodzine(o.od)+' do '+naGodzine(o.do)+'.'
    return null
  }
  const suma=(org,nr)=>Object.fromEntries(p.dotyczy.all(org,nr).map(x=>[x.rodzaj,x.suma]))
  const saldo=l=>l.reduce((s,x)=>s+(x.rodzaj==='wplata'?-x.kwota:x.kwota),0)
  function dopisz(k,x){
    const juz=p.klucz.get(k.org,x.klucz)
    if(juz){wymagaj(juz.rodzaj===x.rodzaj&&juz.kwota===x.kwota&&juz.konto===(x.konto??null)&&juz.dotyczy===(x.dotyczy??null),409,'Ten klucz ma już inną operację.');return juz.nr}
    return Number(db.prepare('INSERT INTO studio_ksiega(org,klucz,konto,firma,rodzaj,kwota,vat,opis,dotyczy,karnet,produkt,kod,metoda,lokalizacja,kto,dzien,czas) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(k.org,x.klucz,x.konto??null,x.firma??null,x.rodzaj,x.kwota,x.vat,x.opis,x.dotyczy??null,x.karnet??null,x.produkt??null,x.kod??null,x.metoda??null,x.lokalizacja??null,k.konto,dzis(),zegar()).lastInsertRowid)
  }
  const pochodny=(klucz,co)=>skrot(klucz+'/'+co).slice(0,32)
  function rabat(k,kod,cena){
    const t=typeof kod==='string'?kod.trim().toUpperCase():'',x=p.kod.get(k.org,t),d=dzis()
    wymagaj(x&&x.aktywny&&x.od<=d&&d<=x.do,409,'Ten kod nie działa.')
    const uzyto=db.prepare("SELECT COUNT(*) AS n FROM studio_ksiega WHERE org=? AND kod=? AND rodzaj='naleznosc'").get(k.org,t).n
    wymagaj(x.limit_uzyc===null||uzyto<x.limit_uzyc,409,'Kod został już wykorzystany.')
    return {kod:t,cena:Math.max(0,x.procent===null?cena-x.kwota:Math.round(cena*(100-x.procent)/100))}
  }
  const opisWpisu=x=>({nr:x.nr,rodzaj:x.rodzaj,kwota:x.kwota,netto:netto(x.kwota,x.vat),vat:x.vat,opis:x.opis,dotyczy:x.dotyczy,metoda:x.metoda?METODY[x.metoda]:null,dzien:x.dzien,czas:x.czas})
  function rozrachunkiOsoby(k,konto){
    const l=p.osoby.all(k.org,konto)
    return {symulacja:true,saldo:saldo(l),wpisy:l.slice(0,100).map(x=>({...opisWpisu(x),...(x.rodzaj==='naleznosc'?{doZaplaty:doZaplaty(k.org,x)}:{})})),umowy:p.umowyOsoby.all(k.org,konto).map(opisUmowy)}
  }
  const doZaplaty=(org,x)=>{const s=suma(org,x.nr);return x.kwota+(s.korekta??0)-(s.wplata??0)+(s.zwrot??0)}
  const opisUmowy=u=>({id:u.id,karnet:u.karnet,produkt:u.produkt,cena:u.cena,stan:u.stan,od:u.od,koniec:u.koniec,wypowiedzenie:u.wypowiedzenie,wersja:u.wersja})
  // Ile z karnetu zostało: dni albo wejścia, zależnie od tego, co się zużywa. Kwota jest propozycją, a decyzję podejmuje człowiek.
  function pozostalo(k,karnet){
    const w=p.karnet.get(k.org,String(karnet))
    wymagaj(w,404)
    const o=karnety.opisKarnetu(k,w),n=db.prepare("SELECT * FROM studio_ksiega WHERE org=? AND karnet=? AND rodzaj='naleznosc' ORDER BY nr DESC").get(k.org,w.id),d=dzis()
    const wszystko=roznicaDni(w.od,o.do)+1,zostalo=Math.max(0,Math.min(wszystko,roznicaDni(d,o.do)))
    const czesc=o.wejscia===null?zostalo/wszystko:Math.min(zostalo?1:0,o.zostalo/o.wejscia)
    const s=n?suma(k.org,n.nr):{},wartosc=n?n.kwota+(s.korekta??0):0
    return {w,o,n,czesc,podstawa:o.wejscia===null?zostalo+' z '+wszystko+' dni':o.zostalo+' z '+o.wejscia+' wejść',kwota:Math.floor(wartosc*czesc)}
  }
  function sprzedaj(k,q){
    const id=kluczOk(q.klucz),x=obiekt.znajdz(karnety.produkty(k.org),q.produkt),o=dodatki(k.org,x.id),osoby=q.osoby??[q.konto]
    wymagaj(Array.isArray(osoby)&&osoby.length&&osoby.length<=o.osob&&new Set(osoby).size===osoby.length&&osoby.includes(q.konto),400,'Ten karnet obejmuje najwyżej '+o.osob+' os.')
    for(const konto of osoby)karnety.klientOk(k,konto)
    const juz=p.klucz.get(k.org,pochodny(id,'n'))
    if(juz){wymagaj(juz.konto===(q.firma?null:q.konto)&&juz.produkt===x.id,409);return {id:pochodny(id,'k0'),naleznosc:juz.nr,doZaplaty:doZaplaty(k.org,juz)}}
    wymagaj(o.kategoria!=='probne'||!karnety.karnety(k.org,q.konto).length,409,'Wejście próbne jest dla osób, które nie miały jeszcze karnetu.')
    const metoda=q.metoda===undefined||q.metoda===null?null:zListy(q.metoda,Object.keys(METODY))
    let cena=x.cena??0,kod=null,bon=null
    if(q.bon!==undefined){
      wymagaj(q.kod===undefined&&metoda===null)
      bon=db.prepare('SELECT * FROM studio_bony WHERE org=? AND skrot=?').get(k.org,skrot(String(q.bon).trim().toUpperCase()))
      wymagaj(bon&&!bon.uzyto&&bon.do>=dzis()&&bon.produkt===x.id,409,'Ten bon nie działa dla tej pozycji oferty.')
      cena=0
    }else if(q.kod!==undefined)({kod,cena}=rabat(k,q.kod,cena))
    if(q.firma!==undefined)obiekt.znajdz(db.prepare('SELECT * FROM studio_firmy WHERE org=?').all(k.org),q.firma)
    if(q.odnawialna!==undefined)wymagaj(typeof q.odnawialna==='boolean')
    wymagaj(!q.odnawialna||o.odnawialny&&osoby.length===1&&!bon&&!q.firma,409,'Ta pozycja nie odnawia się sama.')
    return obiekt.transakcja(()=>{
      const w=osoby.map((konto,i)=>karnety.polecenia.wydajKarnet[2](k,{klucz:pochodny(id,'k'+i),konto,produkt:x.id,...(q.od===undefined?{}:{od:q.od})}))
      const wspolne={konto:q.firma?null:q.konto,firma:q.firma??null,vat:o.vat,karnet:w[0].id,produkt:x.id,kod,lokalizacja:k.miejsca[0]??null}
      const nr=dopisz(k,{...wspolne,klucz:pochodny(id,'n'),rodzaj:'naleznosc',kwota:cena,opis:x.nazwa+(osoby.length>1?' · osób '+osoby.length:'')+(bon?' · bon':'')})
      if(metoda&&cena)dopisz(k,{...wspolne,klucz:pochodny(id,'w'),rodzaj:'wplata',kwota:cena,opis:'Wpłata: '+x.nazwa,dotyczy:nr,metoda})
      if(bon)wymagaj(db.prepare('UPDATE studio_bony SET uzyl=?,uzyto=? WHERE org=? AND id=? AND uzyto IS NULL').run(q.konto,zegar(),k.org,bon.id).changes===1,409)
      if(q.odnawialna)db.prepare("INSERT INTO studio_umowy VALUES(?,?,?,?,?,?,?,?,'czynna',?,NULL,NULL,?,1)").run(k.org,pochodny(id,'u'),q.konto,w[0].id,x.id,cena,o.vat,o.wypowiedzenie,w[0].od,zegar())
      dziennik(k,'sprzedaz',q.konto)
      return {id:w[0].id,naleznosc:nr,doZaplaty:metoda?0:cena}
    })
  }
  const naKoniec=(u,o)=>u.wypowiedzenie?dodajDni(dzis(),u.wypowiedzenie):o.do
  const polecenia={
    cennik:['WMRKZ','kasa',(k,q)=>{
      pola(q)
      return karnety.produkty(k.org).filter(x=>x.aktywny||'WM'.includes(k.kim)).map(x=>{const o=dodatki(k.org,x.id);return {id:x.id,nazwa:x.nazwa,typ:x.typ,dni:x.dni,wejscia:x.wejscia,obejmuje:x.obejmuje,cena:x.cena,opis:x.opis,aktywny:!!x.aktywny,...o,netto:x.cena===null?null:netto(x.cena,o.vat)}})
    }],
    zapiszCennik:['WM','kasa',(k,q)=>{
      pola(q,'produkt kategoria vat wersja','od do dni odnawialny wypowiedzenie osob')
      const x=obiekt.znajdz(karnety.produkty(k.org),q.produkt),godziny=q.od!==undefined&&q.od!==null
      zListy(q.kategoria,Object.keys(KATEGORIE));zListy(q.vat,VAT)
      const od=godziny?naMinuty(q.od):null,koniec=godziny?(q.do==='24:00'?1440:naMinuty(q.do)):null
      if(godziny)wymagaj(od<koniec)
      const dni=q.dni??null
      if(dni!==null)wymagaj(Array.isArray(dni)&&dni.length&&dni.length<7&&new Set(dni).size===dni.length&&dni.every(d=>Number.isInteger(d)&&d>=0&&d<=6))
      wymagaj(q.odnawialny===undefined||typeof q.odnawialny==='boolean')
      wymagaj(!q.odnawialny||x.typ==='czasowy',400,'Odnawia się tylko karnet na czas.')
      const w=obiekt.wersja(p.oferta.get(k.org,x.id)?.wersja??0,q)
      db.prepare('INSERT OR REPLACE INTO studio_oferta VALUES(?,?,?,?)').run(k.org,x.id,JSON.stringify({kategoria:q.kategoria,od,do:koniec,dni,odnawialny:q.odnawialny===true,wypowiedzenie:liczba(q.wypowiedzenie??0,0,90),osob:liczba(q.osob??1,1,50),vat:q.vat}),w)
      dziennik(k,'cennik',x.id)
      return true
    }],
    sprzedaz:['WMR','kasa',(k,q)=>{pola(q,'klucz konto produkt','od metoda kod bon firma osoby odnawialna');return sprzedaj(k,q)}],
    wplata:['WMR','kasa',(k,q)=>{
      pola(q,'klucz dotyczy kwota metoda')
      const n=p.wpis.get(k.org,liczba(q.dotyczy,1,Number.MAX_SAFE_INTEGER))
      wymagaj(n?.rodzaj==='naleznosc',404)
      if(!p.klucz.get(k.org,kluczOk(q.klucz)))wymagaj(liczba(q.kwota,1,1e9)<=doZaplaty(k.org,n),409,'Wpłata jest większa niż kwota do zapłaty.')
      const nr=dopisz(k,{...n,klucz:q.klucz,rodzaj:'wplata',kwota:q.kwota,opis:'Wpłata: '+n.opis,dotyczy:n.nr,metoda:zListy(q.metoda,Object.keys(METODY)),kod:null})
      dziennik(k,'wplata',n.konto)
      return {nr,doZaplaty:doZaplaty(k.org,n)}
    }],
    // Zwrot oddaje tylko to, co wpłynęło na tę należność.
    zwrot:['WM','kasa',(k,q)=>{
      pola(q,'klucz dotyczy kwota powod')
      const n=p.wpis.get(k.org,liczba(q.dotyczy,1,Number.MAX_SAFE_INTEGER))
      wymagaj(n?.rodzaj==='naleznosc',404)
      const s=suma(k.org,n.nr)
      if(!p.klucz.get(k.org,kluczOk(q.klucz)))wymagaj(liczba(q.kwota,1,1e9)<=(s.wplata??0)-(s.zwrot??0),409,'Zwrot nie może być większy niż wpłaty.')
      const nr=dopisz(k,{...n,klucz:q.klucz,rodzaj:'zwrot',kwota:q.kwota,opis:'Zwrot: '+tekst(q.powod,120,3),dotyczy:n.nr,kod:null})
      dziennik(k,'zwrot',n.konto)
      return {nr}
    }],
    korekta:['WM','kasa',(k,q)=>{
      pola(q,'klucz dotyczy kwota powod')
      const n=p.wpis.get(k.org,liczba(q.dotyczy,1,Number.MAX_SAFE_INTEGER))
      wymagaj(n?.rodzaj==='naleznosc',404)
      liczba(q.kwota,-1e9,1e9)
      if(!p.klucz.get(k.org,kluczOk(q.klucz)))wymagaj(q.kwota!==0&&n.kwota+(suma(k.org,n.nr).korekta??0)+q.kwota>=0,409,'Korekta nie może zejść poniżej zera.')
      const nr=dopisz(k,{...n,klucz:q.klucz,rodzaj:'korekta',kwota:q.kwota,opis:'Korekta: '+tekst(q.powod,120,3),dotyczy:n.nr,kod:null})
      dziennik(k,'korekta',n.konto)
      return {nr,doZaplaty:doZaplaty(k.org,n)}
    }],
    rozrachunki:['WMRK','kasa',(k,q)=>{
      pola(q,'','konto')
      if(q.konto!==undefined){const o=karnety.klientOk(k,q.konto);return {nazwa:o.nazwa,...rozrachunkiOsoby(k,q.konto)}}
      const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),firmy=new Map(db.prepare('SELECT id,nazwa FROM studio_firmy WHERE org=?').all(k.org).map(x=>[x.id,x.nazwa])),s=new Map()
      for(const x of db.prepare('SELECT * FROM studio_ksiega WHERE org=?').all(k.org)){const id=x.firma?'f:'+x.firma:'k:'+x.konto,w=s.get(id)??{konto:x.firma?null:x.konto,nazwa:x.firma?firmy.get(x.firma):nazwy.get(x.konto)??'Dawny klient',saldo:0,ostatni:x.dzien};w.saldo+=x.rodzaj==='wplata'?-x.kwota:x.kwota;w.ostatni=x.dzien;s.set(id,w)}
      return {symulacja:true,zalegle:[...s.values()].filter(x=>x.saldo>0).sort((a,b)=>b.saldo-a.saldo),nadplaty:[...s.values()].filter(x=>x.saldo<0)}
    }],
    mojeRozrachunki:['Z','kasa',(k,q)=>{pola(q);karnety.klientOk(k,k.konto);return rozrachunkiOsoby(k,k.konto)}],
    kasa:['WMRK','kasa',(k,q)=>{
      pola(q,'dzien')
      const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),l=p.okres.all(k.org,dzienOk(q.dzien),q.dzien),s=r=>l.filter(x=>x.rodzaj===r).reduce((n,x)=>n+x.kwota,0)
      return {symulacja:true,dzien:q.dzien,wplaty:s('wplata'),zwroty:s('zwrot'),naleznosci:s('naleznosc')+s('korekta'),metody:Object.entries(METODY).map(([id,nazwa])=>({nazwa,kwota:l.filter(x=>x.metoda===id&&x.rodzaj==='wplata').reduce((n,x)=>n+x.kwota,0)})),
        wpisy:l.toReversed().slice(0,200).map(x=>({...opisWpisu(x),kto:x.konto?nazwy.get(x.konto)??'Dawny klient':'Firma'}))}
    }],
    kody:['WM','kasa',(k,q)=>{pola(q);return db.prepare("SELECT k.*,(SELECT COUNT(*) FROM studio_ksiega x WHERE x.org=k.org AND x.kod=k.kod AND x.rodzaj='naleznosc') AS uzyto FROM studio_kody k WHERE org=? ORDER BY aktywny DESC,do DESC").all(k.org).map(({org,...x})=>({...x,aktywny:!!x.aktywny}))}],
    zapiszKod:['WM','kasa',(k,q)=>{
      pola(q,'kod nazwa od do aktywny wersja','procent kwota limit')
      const kod=tekst(q.kod,20,3).toUpperCase()
      wymagaj(/^[A-Z0-9-]{3,20}$/.test(kod),400,'Kod składa się z liter bez ogonków, cyfr i kreski.')
      wymagaj((q.procent===undefined)!==(q.kwota===undefined)&&typeof q.aktywny==='boolean'&&dzienOk(q.do)>=dzienOk(q.od))
      const w=obiekt.wersja(p.kod.get(k.org,kod)?.wersja??0,q)
      db.prepare('INSERT OR REPLACE INTO studio_kody VALUES(?,?,?,?,?,?,?,?,?,?)').run(k.org,kod,tekst(q.nazwa,60),q.procent===undefined?null:liczba(q.procent,1,100),q.kwota===undefined?null:liczba(q.kwota,1,1e7),q.od,q.do,q.limit===undefined?null:liczba(q.limit,1,100000),Number(q.aktywny),w)
      dziennik(k,'kod',kod.toLowerCase())
      return {kod}
    }],
    bony:['WM','kasa',(k,q)=>{pola(q);return db.prepare('SELECT id,koncowka,produkt,do,uzyto,czas FROM studio_bony WHERE org=? ORDER BY czas DESC LIMIT 200').all(k.org).map(b=>({...b,produkt:karnety.produkty(k.org).find(x=>x.id===b.produkt)?.nazwa}))}],
    // Kod bonu widać raz, przy wydaniu. W bazie zostaje skrót.
    wydajBon:['WMR','kasa',(k,q)=>{
      pola(q,'klucz produkt','konto metoda')
      const x=obiekt.znajdz(karnety.produkty(k.org),q.produkt),id=kluczOk(q.klucz),konto=q.konto??null
      wymagaj(x.aktywny&&!db.prepare('SELECT 1 FROM studio_bony WHERE org=? AND id=?').get(k.org,id),409,'Ten bon jest już wydany. Kod widać tylko raz.')
      if(konto!==null)karnety.klientOk(k,konto)
      const surowy=randomBytes(8).toString('hex').toUpperCase(),kod='BON-'+surowy.match(/.{4}/g).join('-'),o=dodatki(k.org,x.id)
      return obiekt.transakcja(()=>{
        db.prepare('INSERT INTO studio_bony VALUES(?,?,?,?,?,?,?,?,NULL,NULL,?)').run(k.org,id,skrot(kod),kod.slice(-4),x.id,konto,k.konto,dodajDni(dzis(),365),zegar())
        const w={konto,vat:o.vat,produkt:x.id},nr=dopisz(k,{...w,klucz:pochodny(id,'n'),rodzaj:'naleznosc',kwota:x.cena??0,opis:'Bon: '+x.nazwa})
        if(q.metoda!==undefined&&x.cena)dopisz(k,{...w,klucz:pochodny(id,'w'),rodzaj:'wplata',kwota:x.cena,opis:'Wpłata: bon '+x.nazwa,dotyczy:nr,metoda:zListy(q.metoda,Object.keys(METODY))})
        dziennik(k,'bon.wydany',x.id)
        return {kod,do:dodajDni(dzis(),365)}
      })
    }],
    firmy:['WMK','kasa',(k,q)=>{pola(q);return db.prepare('SELECT id,nazwa,nip,wersja FROM studio_firmy WHERE org=? ORDER BY nazwa').all(k.org)}],
    zapiszFirme:['WM','kasa',(k,q)=>{
      pola(q,'nazwa nip','id wersja')
      wymagaj(nipOk(q.nip),400,'Sprawdź numer NIP.')
      const l=db.prepare('SELECT * FROM studio_firmy WHERE org=?').all(k.org),stara=q.id===undefined?null:obiekt.znajdz(l,q.id),nazwa=tekst(q.nazwa,120,2)
      wymagaj(!l.some(x=>x.nip===q.nip&&x.id!==q.id),409,'Ta firma już jest na liście.')
      const id=stara?.id??'f-'+numer().slice(0,12)
      db.prepare('INSERT OR REPLACE INTO studio_firmy VALUES(?,?,?,?,?)').run(k.org,id,nazwa,q.nip,stara?obiekt.wersja(stara.wersja,q):1)
      return {id}
    }],
    odwiesKarnet:['WMR','kasa',(k,q)=>{
      pola(q,'id wersja')
      const w=p.karnet.get(k.org,String(q.id)),d=dzis()
      wymagaj(w,404)
      wymagaj(w.pauza_od&&w.pauza_do>=d&&!w.anulowany,409,'Ten karnet nie jest zawieszony.')
      // Pauza, która się nie zaczęła, znika. Rozpoczęta kończy się dzisiaj, a dzień dzisiejszy jest już treningowy.
      if(w.pauza_od>=d)db.prepare('UPDATE studio_karnety SET pauza_od=NULL,pauza_do=NULL,wersja=? WHERE org=? AND id=?').run(obiekt.wersja(w.wersja,q),k.org,w.id)
      else db.prepare('UPDATE studio_karnety SET pauza_do=?,wersja=? WHERE org=? AND id=?').run(dodajDni(d,-1),obiekt.wersja(w.wersja,q),k.org,w.id)
      dziennik(k,'karnet.odwieszony',w.konto)
      return karnety.opisKarnetu(k,p.karnet.get(k.org,w.id))
    }],
    przedluzKarnet:['WM','kasa',(k,q)=>{
      pola(q,'id wersja dni powod')
      const w=p.karnet.get(k.org,String(q.id)),powod=tekst(q.powod,120,3)
      wymagaj(w,404)
      wymagaj(!w.anulowany&&karnety.koniec(w)>=dodajDni(dzis(),-30),409,'Tego karnetu nie da się już przedłużyć.')
      db.prepare('UPDATE studio_karnety SET do=?,wersja=? WHERE org=? AND id=?').run(dodajDni(w.do,liczba(q.dni,1,366)),obiekt.wersja(w.wersja,q),k.org,w.id)
      dziennik(k,'karnet.przedluzony',w.konto)
      komunikat(k.org,w.konto,'karnet','Karnet '+w.nazwa+' jest dłuższy o '+q.dni+' dni. '+powod)
      return karnety.opisKarnetu(k,p.karnet.get(k.org,w.id))
    }],
    rozliczKarnet:['WMR','kasa',(k,q)=>{pola(q,'karnet');const r=pozostalo(k,q.karnet);return {symulacja:true,karnet:r.w.id,nazwa:r.w.nazwa,podstawa:r.podstawa,procent:Math.round(100*r.czesc),propozycja:r.kwota,jestNaleznosc:!!r.n,uwaga:'To jest propozycja z proporcji. O zwrocie decyduje umowa i człowiek.'}}],
    // Zmiana pakietu: stary karnet kończy się dziś, jego niewykorzystana część pomniejsza cenę nowego.
    zmienKarnet:['WM','kasa',(k,q)=>{
      pola(q,'klucz karnet produkt')
      const id=kluczOk(q.klucz),juz=p.klucz.get(k.org,pochodny(id,'n'))
      if(juz)return {id:pochodny(id,'k0'),naleznosc:juz.nr,doZaplaty:doZaplaty(k.org,juz)}
      const r=pozostalo(k,q.karnet)
      wymagaj(!r.w.anulowany&&karnety.koniec(r.w)>=dzis()&&r.w.produkt!==q.produkt,409,'Wybierz inny pakiet dla czynnego karnetu.')
      return obiekt.transakcja(()=>{
      karnety.polecenia.anulujKarnet[2](k,{id:r.w.id,wersja:r.w.wersja})
      const s=sprzedaj(k,{klucz:id,konto:r.w.konto,produkt:q.produkt}),n=p.wpis.get(k.org,s.naleznosc),odlicz=Math.min(r.kwota,n.kwota)
      if(odlicz)dopisz(k,{...n,klucz:pochodny(id,'z'),rodzaj:'korekta',kwota:-odlicz,opis:'Zaliczono poprzedni karnet: '+r.podstawa,dotyczy:n.nr,kod:null})
      db.prepare("UPDATE studio_umowy SET stan='zakonczona',koniec=?,powod='zmiana pakietu',wersja=wersja+1 WHERE org=? AND karnet=? AND stan<>'zakonczona'").run(dzis(),k.org,r.w.id)
      dziennik(k,'karnet.zmieniony',r.w.konto)
      return {...s,zaliczono:odlicz,doZaplaty:doZaplaty(k.org,n)}
      })
    }],
    umowy:['WMRK','kasa',(k,q)=>{pola(q);const nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),pr=new Map(karnety.produkty(k.org).map(x=>[x.id,x.nazwa]));return p.umowy.all(k.org).slice(0,500).map(u=>({...opisUmowy(u),konto:u.konto,nazwa:nazwy.get(u.konto)??'Dawny klient',co:pr.get(u.produkt)}))}],
    // Rezygnację składa klient na swoim telefonie albo recepcja w jego imieniu. Karnet działa do końca okresu wypowiedzenia.
    rezygnacja:['WMRZ','kasa',(k,q)=>{
      pola(q,'umowa wersja','powod')
      const u=p.umowa.get(k.org,String(q.umowa))
      wymagaj(u&&(k.kim!=='Z'||u.konto===k.konto),404)
      wymagaj(u.stan==='czynna',409,'Ta umowa jest już wypowiedziana.')
      const w=karnety.opisKarnetu(k,p.karnet.get(k.org,u.karnet)),koniec=naKoniec(u,w)
      db.prepare("UPDATE studio_umowy SET stan='wypowiedziana',koniec=?,powod=?,wersja=? WHERE org=? AND id=?").run(koniec,q.powod===undefined?null:tekst(q.powod,120,2),obiekt.wersja(u.wersja,q),k.org,u.id)
      dziennik(k,'umowa.wypowiedziana',u.konto)
      return {koniec}
    }],
    cofnijRezygnacje:['WMRZ','kasa',(k,q)=>{
      pola(q,'umowa wersja')
      const u=p.umowa.get(k.org,String(q.umowa))
      wymagaj(u&&(k.kim!=='Z'||u.konto===k.konto),404)
      wymagaj(u.stan==='wypowiedziana'&&u.koniec>=dzis(),409)
      db.prepare("UPDATE studio_umowy SET stan='czynna',koniec=NULL,powod=NULL,wersja=? WHERE org=? AND id=?").run(obiekt.wersja(u.wersja,q),k.org,u.id)
      return true
    }],
    // Odnowienia nalicza człowiek jednym przyciskiem. Drugie kliknięcie niczego nie powtarza, bo klucz pochodzi z umowy i dnia.
    naliczOdnowienia:['WM','kasa',(k,q)=>{
      pola(q)
      const d=dzis(),wynik=[]
      for(const u of p.umowy.all(k.org).filter(u=>u.stan!=='zakonczona')){
        let w=p.karnet.get(k.org,u.karnet)
        if(!w||w.anulowany||!k.port.klienci().some(x=>x.id===u.konto)){db.prepare("UPDATE studio_umowy SET stan='zakonczona',koniec=coalesce(koniec,?),wersja=wersja+1 WHERE org=? AND id=?").run(d,k.org,u.id);continue}
        for(let i=0;i<24&&roznicaDni(d,karnety.koniec(w))<=1;i++){
          const od=dodajDni(karnety.koniec(w),1)
          if(u.stan==='wypowiedziana'&&od>u.koniec){if(karnety.koniec(w)<d)db.prepare("UPDATE studio_umowy SET stan='zakonczona',wersja=wersja+1 WHERE org=? AND id=?").run(k.org,u.id);break}
          const klucz=skrot(u.id+od).slice(0,32),x=obiekt.znajdz(karnety.produkty(k.org),u.produkt)
          if(roznicaDni(d,od)<-366)break
          if(!x.aktywny)break
          const n=karnety.polecenia.wydajKarnet[2](k,{klucz,konto:u.konto,produkt:u.produkt,od})
          dopisz(k,{klucz:pochodny(klucz,'n'),konto:u.konto,rodzaj:'naleznosc',kwota:u.cena,vat:u.vat,opis:x.nazwa+' · odnowienie',karnet:n.id,produkt:x.id})
          db.prepare('UPDATE studio_umowy SET karnet=?,wersja=wersja+1 WHERE org=? AND id=?').run(n.id,k.org,u.id)
          w=p.karnet.get(k.org,n.id);wynik.push(u.id)
        }
      }
      dziennik(k,'odnowienia','')
      return {odnowiono:wynik.length}
    }],
    // Dane, z których kiedyś powstanie faktura. Nic nie jest wystawiane ani wysyłane.
    projektDokumentu:['WMK','kasa',(k,q)=>{
      pola(q,'nr')
      const n=p.wpis.get(k.org,liczba(q.nr,1,Number.MAX_SAFE_INTEGER))
      wymagaj(n?.rodzaj==='naleznosc',404)
      const f=n.firma?db.prepare('SELECT nazwa,nip FROM studio_firmy WHERE org=? AND id=?').get(k.org,n.firma):null,brutto=n.kwota+(suma(k.org,n.nr).korekta??0)
      return {symulacja:true,status:'Projekt danych. To nie jest faktura ani paragon.',sprzedawca:k.nazwa,nabywca:f?f:{nazwa:'Konsument',nip:null},pozycja:n.opis,brutto,netto:netto(brutto,n.vat),vat:n.vat,podatek:brutto-netto(brutto,n.vat),dzien:n.dzien,
        kanal:f?'KSeF, struktura FA(3)':'Paragon albo faktura konsumencka; KSeF dobrowolny',sprawdzic:['stawkę VAT dla tej usługi','obowiązek kasy rejestrującej','numerację i datę sprzedaży']}
    }]
  }
  return {polecenia,ograniczenie,dodatki,ksiega:(org,od,koniec)=>p.okres.all(org,od,koniec),calaKsiega:org=>db.prepare('SELECT * FROM studio_ksiega WHERE org=? ORDER BY nr').all(org),umowy:org=>p.umowy.all(org),saldoOsoby:(org,konto)=>saldo(p.osoby.all(org,konto)),netto,miesiacOk}
}
