// Utrzymanie ruchu: karta maszyny, przebieg, koszty, przydział technika i dopuszczenie po naprawie.
// Dane producenta wpisuje człowiek. Prognoza mówi zawsze, z czego wynika, i nigdy nie zastępuje instrukcji producenta.
import {wymagaj,pola,tekst,liczba,dzienOk,dodajDni,wPolsce,roznicaDni} from './wspolne.mjs'

export function utrzymanieStudia(db,{zegar,dziennik,obiekt,urzadzenia}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_karty_sprzetu(org TEXT NOT NULL,sprzet TEXT NOT NULL,producent TEXT NOT NULL,model TEXT NOT NULL,zakup TEXT,cena INTEGER,gwarancja TEXT,dostawca TEXT NOT NULL,serwisant TEXT NOT NULL,dokumenty TEXT NOT NULL,metry_start INTEGER NOT NULL,godziny_start INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,sprzet)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_koszty(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,sprzet TEXT NOT NULL,zgloszenie TEXT,kwota INTEGER NOT NULL,opis TEXT NOT NULL,dzien TEXT NOT NULL,kto TEXT,czas INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS studio_koszty_sprzetu ON studio_koszty(org,sprzet);
  CREATE TABLE IF NOT EXISTS studio_naprawy(org TEXT NOT NULL,zgloszenie TEXT NOT NULL,stanowisko TEXT,technik TEXT,termin TEXT,przydzielil TEXT,dopuscil TEXT,dopuszczono INTEGER,uwaga TEXT,czas INTEGER NOT NULL,PRIMARY KEY(org,zgloszenie)) STRICT`)
  const dzis=()=>wPolsce(zegar()).dzien
  const sprzet=(k,id)=>{const s=obiekt.znajdz(obiekt.sprzet(k.org),id);wymagaj(obiekt.wZasiegu(k,s),403);return s}
  const kartaZ=(org,id)=>db.prepare('SELECT * FROM studio_karty_sprzetu WHERE org=? AND sprzet=?').get(org,id)
  const naprawa=(org,id)=>db.prepare('SELECT * FROM studio_naprawy WHERE org=? AND zgloszenie=?').get(org,String(id))
  function przebieg(k,s){
    const c=kartaZ(k.org,s.id),m=s.stanowisko?db.prepare("SELECT COALESCE(SUM(metry),0) AS metry,COUNT(*) AS sesji FROM studio_przydzialy WHERE org=? AND stanowisko=? AND stan='zakonczony'").get(k.org,s.stanowisko):{metry:0,sesji:0}
    const h=s.stanowisko?urzadzenia.godziny(k,s.stanowisko,'2000-01-01'):0,h28=s.stanowisko?urzadzenia.godziny(k,s.stanowisko,dodajDni(dzis(),-27)):0
    return {metry:m.metry+(c?.metry_start??0),godziny:Math.round(10*(h+(c?.godziny_start??0)))/10,sesji:m.sesji,godzinTygodniowo:Math.round(10*h28/4)/10}
  }
  // Najbliższy termin z dwóch zegarów producenta: dni w kalendarzu i godziny pracy przy tempie z ostatnich 28 dni.
  function prognoza(k,s,p=przebieg(k,s)){
    const d=dzis(),zDni=s.przeglad_dni===null?null:dodajDni(s.ostatni,s.przeglad_dni),od=s.stanowisko?urzadzenia.godziny(k,s.stanowisko,s.ostatni):0
    const zGodzin=s.przeglad_godzin===null||p.godzinTygodniowo<=0?null:dodajDni(d,Math.max(0,Math.floor((s.przeglad_godzin-od)/(p.godzinTygodniowo/7))))
    const dzien=[zDni,zGodzin].filter(Boolean).sort()[0]??null
    return {dzien,za:dzien?roznicaDni(d,dzien):null,podstawa:!dzien?null:dzien===zGodzin&&dzien!==zDni?'godziny pracy: '+od+' z '+s.przeglad_godzin+' h, średnio '+p.godzinTygodniowo+' h na tydzień':'co '+s.przeglad_dni+' dni od '+s.ostatni.split('-').reverse().join('.')}
  }
  const koszty=(org,id)=>db.prepare('SELECT nr,kwota,opis,dzien,zgloszenie FROM studio_koszty WHERE org=? AND sprzet=? ORDER BY nr DESC').all(org,id)
  // Naprawa z przydzielonym technikiem trzyma maszynę zamkniętą aż do dopuszczenia, nawet gdy zgłoszenie jest już zamknięte.
  const czekaNaDopuszczenie=org=>db.prepare("SELECT n.stanowisko FROM studio_naprawy n JOIN studio_zgloszenia z ON z.org=n.org AND z.id=n.zgloszenie WHERE n.org=? AND n.dopuszczono IS NULL AND n.stanowisko IS NOT NULL").all(org).map(x=>x.stanowisko)
  const polecenia={
    kartaSprzetu:['WMAS','serwis',(k,q)=>{
      pola(q,'id')
      const s=sprzet(k,q.id),c=kartaZ(k.org,s.id),p=przebieg(k,s),l=koszty(k.org,s.id),zg=obiekt.zgloszenia(k.org).filter(z=>z.sprzet===s.id),wyl=zg.filter(z=>z.zamknieto&&z.rodzaj==='awaria')
      return {id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,numer:s.numer,stan:s.stan,stanowisko:s.stanowisko,lokalizacja:s.lokalizacja,producent:c?.producent??'',model:c?.model??'',zakup:c?.zakup??null,cena:c?.cena??null,gwarancja:c?.gwarancja??null,naGwarancji:!!c?.gwarancja&&c.gwarancja>=dzis(),dostawca:c?.dostawca??'',serwisant:c?.serwisant??'',dokumenty:JSON.parse(c?.dokumenty??'[]'),metryStart:c?.metry_start??0,godzinyStart:c?.godziny_start??0,wersja:c?.wersja??0,
        przebieg:p,przeglad:{...prognoza(k,s,p),dni:s.przeglad_dni,godzin:s.przeglad_godzin,ostatni:s.ostatni},koszty:l,kosztRazem:l.reduce((n,x)=>n+x.kwota,0),kosztNaGodzine:p.godziny>=1?Math.round(l.reduce((n,x)=>n+x.kwota,0)/p.godziny):null,
        historia:zg.slice(0,60).map(z=>({id:z.id,rodzaj:z.rodzaj,opis:z.opis,stan:z.stan,czas:z.czas,zamknieto:z.zamknieto,wynik:z.wynik})),sredniaNaprawa:wyl.length?Math.round(wyl.reduce((n,z)=>n+(z.zamknieto-z.czas)/3600000,0)/wyl.length):null}
    }],
    zapiszKarteSprzetu:['WMA','serwis',(k,q)=>{
      pola(q,'id wersja producent model','zakup cena gwarancja dostawca serwisant dokumenty metryStart godzinyStart')
      const s=sprzet(k,q.id),d=q.dokumenty??[],data=x=>x===undefined||x===null?null:dzienOk(x)
      wymagaj(Array.isArray(d)&&d.length<=10)
      // Dokument to odnośnik do instrukcji. Pliku producenta nie kopiujemy.
      for(const x of d){pola(x,'nazwa adres');tekst(x.nazwa,60);let u;try{u=new URL(x.adres)}catch{};wymagaj(u?.protocol==='https:'&&x.adres.length<=300,400,'Dokument to adres zaczynający się od https.')}
      const zakup=data(q.zakup),gw=data(q.gwarancja)
      wymagaj(!zakup||!gw||gw>=zakup)
      db.prepare('INSERT OR REPLACE INTO studio_karty_sprzetu VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(k.org,s.id,tekst(q.producent,60,0),tekst(q.model,60,0),zakup,q.cena===undefined||q.cena===null?null:liczba(q.cena,0,1e9),gw,tekst(q.dostawca??'',80,0),tekst(q.serwisant??'',80,0),JSON.stringify(d),liczba(q.metryStart??0,0,1e9),liczba(q.godzinyStart??0,0,200000),obiekt.wersja(kartaZ(k.org,s.id)?.wersja??0,q))
      dziennik(k,'karta.sprzetu',s.id)
      return true
    }],
    kosztSprzetu:['WMAS','serwis',(k,q)=>{
      pola(q,'id kwota opis','dzien zgloszenie')
      const s=sprzet(k,q.id)
      if(q.zgloszenie!==undefined)wymagaj(obiekt.zgloszenia(k.org).some(z=>z.id===q.zgloszenie&&z.sprzet===s.id),404)
      db.prepare('INSERT INTO studio_koszty(org,sprzet,zgloszenie,kwota,opis,dzien,kto,czas) VALUES(?,?,?,?,?,?,?,?)').run(k.org,s.id,q.zgloszenie??null,liczba(q.kwota,1,1e9),tekst(q.opis,160,2),dzienOk(q.dzien??dzis()),k.konto,zegar())
      dziennik(k,'koszt.sprzetu',s.id)
      return true
    }],
    kalendarzSerwisu:['WMAS','serwis',(k,q)=>{
      pola(q)
      const l=obiekt.sprzet(k.org).filter(s=>s.stan!=='wycofany'&&k.miejsca.includes(s.lokalizacja))
      return l.map(s=>{const c=kartaZ(k.org,s.id);return {id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,...prognoza(k,s),gwarancja:c?.gwarancja??null,zlecony:obiekt.zgloszenia(k.org).some(z=>z.sprzet===s.id&&z.rodzaj==='przeglad'&&z.stan!=='zamkniete')}}).filter(x=>x.dzien).sort((a,b)=>a.dzien.localeCompare(b.dzien)).slice(0,200)
    }],
    naprawy:['WMAS','serwis',(k,q)=>{
      pola(q)
      return obiekt.zgloszenia(k.org).filter(z=>k.miejsca.includes(z.lokalizacja)).map(z=>({z,n:naprawa(k.org,z.id)})).filter(({z,n})=>z.stan!=='zamkniete'||n&&!n.dopuszczono).slice(0,200).map(({z,n})=>({id:z.id,opis:z.opis,rodzaj:z.rodzaj,pilnosc:z.pilnosc,stan:z.stan,wersja:z.wersja,czas:z.czas,sprzet:z.sprzet,stanowisko:z.stanowisko,technik:n?.technik?k.port.nazwaKonta(n.technik):null,moja:n?.technik===k.konto,termin:n?.termin??null,czekaNaDopuszczenie:!!n&&z.stan==='zamkniete'&&!n.dopuszczono,wynik:z.wynik}))
    }],
    przydzielNaprawe:['WMA','serwis',(k,q)=>{
      pola(q,'zgloszenie technik','termin')
      const z=obiekt.znajdz(obiekt.zgloszenia(k.org),q.zgloszenie)
      wymagaj(obiekt.wZasiegu(k,z),403)
      wymagaj(z.stan!=='zamkniete',409)
      wymagaj(k.port.konta().some(o=>o.konto===q.technik&&o.role.some(r=>['pracownik','wlasciciel','administrator'].includes(r))),404)
      db.prepare('INSERT INTO studio_naprawy VALUES(?,?,?,?,?,?,NULL,NULL,NULL,?) ON CONFLICT(org,zgloszenie) DO UPDATE SET technik=excluded.technik,termin=excluded.termin,przydzielil=excluded.przydzielil').run(k.org,z.id,z.stanowisko,q.technik,q.termin===undefined||q.termin===null?null:dzienOk(q.termin),k.konto,zegar())
      dziennik(k,'naprawa.przydzielona',q.technik)
      return true
    }],
    // Dopuszcza osoba uprawniona, inna niż ta, która naprawiała, chyba że właściciel pracuje sam.
    dopuscSprzet:['WM','serwis',(k,q)=>{
      pola(q,'zgloszenie uwaga')
      const z=obiekt.znajdz(obiekt.zgloszenia(k.org),q.zgloszenie),n=naprawa(k.org,z.id)
      wymagaj(obiekt.wZasiegu(k,z),403)
      wymagaj(n&&!n.dopuszczono&&z.stan==='zamkniete',409,'Najpierw technik zamyka naprawę.')
      wymagaj(n.technik!==k.konto||k.kim==='W',403,'Dopuszcza inna osoba niż ta, która naprawiała.')
      db.prepare('UPDATE studio_naprawy SET dopuscil=?,dopuszczono=?,uwaga=? WHERE org=? AND zgloszenie=?').run(k.konto,zegar(),tekst(q.uwaga,200,3),k.org,z.id)
      dziennik(k,'sprzet.dopuszczony',z.stanowisko??z.sprzet)
      return true
    }]
  }
  return {polecenia,przebieg,prognoza,czekaNaDopuszczenie,koszty:org=>db.prepare('SELECT * FROM studio_koszty WHERE org=?').all(org)}
}
