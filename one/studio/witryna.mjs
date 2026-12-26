// Marka obiektu ponad kolor i logo: kontakt, zdjęcia, regulaminy z wersjami, wydarzenia i przygotowanie własnej domeny.
// Jedna aplikacja, jeden układ. Klub zmienia treść i barwę, a nie kod.
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,wPolsce,naMinuty} from './wspolne.mjs'
import {czystyPng} from './produkt.mjs'

const POLA={telefon:40,email:120,strona:200,opis:600,ekran:160,gosc:300}
export const DOKUMENTY=Object.freeze({regulamin:'Regulamin obiektu',umowa:'Warunki karnetu',prywatnosc:'Informacja o danych',bezpieczenstwo:'Zasady bezpieczeństwa'})
export function witrynaStudia(db,{zegar,dziennik,obiekt,karnety,produkt}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_witryna(org TEXT PRIMARY KEY,dane TEXT NOT NULL,domena TEXT,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_zdjecia(org TEXT NOT NULL,id TEXT NOT NULL,podpis TEXT NOT NULL,obraz BLOB NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_dokumenty(org TEXT NOT NULL,rodzaj TEXT NOT NULL,nr INTEGER NOT NULL,tresc TEXT NOT NULL,od TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,rodzaj,nr)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_akceptacje(org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,nr INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,rodzaj,nr)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_wydarzenia(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,opis TEXT NOT NULL,lokalizacja TEXT NOT NULL,dzien TEXT NOT NULL,godzina INTEGER NOT NULL,miejsc INTEGER,odwolane INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_wydarzenia_osoby(org TEXT NOT NULL,wydarzenie TEXT NOT NULL,konto TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,wydarzenie,konto)) STRICT`)
  const dzis=()=>wPolsce(zegar()).dzien,dane=org=>{const w=db.prepare('SELECT * FROM studio_witryna WHERE org=?').get(org);return {...Object.fromEntries(Object.keys(POLA).map(p=>[p,''])),...JSON.parse(w?.dane??'{}'),domena:w?.domena??null,wersja:w?.wersja??0}}
  const obowiazujace=org=>Object.keys(DOKUMENTY).map(r=>db.prepare('SELECT * FROM studio_dokumenty WHERE org=? AND rodzaj=? AND od<=? ORDER BY nr DESC LIMIT 1').get(org,r,dzis())).filter(Boolean)
  const zdjecia=org=>db.prepare('SELECT id,podpis,obraz FROM studio_zdjecia WHERE org=? ORDER BY czas').all(org).map(z=>({id:z.id,podpis:z.podpis,obraz:'data:image/png;base64,'+Buffer.from(z.obraz).toString('base64')}))
  const wydarzenia=k=>db.prepare('SELECT * FROM studio_wydarzenia WHERE org=? AND dzien>=? ORDER BY dzien,godzina').all(k.org,dzis()).map(w=>{const l=db.prepare('SELECT konto FROM studio_wydarzenia_osoby WHERE org=? AND wydarzenie=?').all(k.org,w.id);return {id:w.id,nazwa:w.nazwa,opis:w.opis,lokalizacja:w.lokalizacja,dzien:w.dzien,godzina:obiekt.naGodzine(w.godzina),miejsc:w.miejsc,zapisanych:l.length,odwolane:!!w.odwolane,...(k.kim==='Z'?{jestem:l.some(x=>x.konto===k.konto)}:{})}})
  const polecenia={
    witryna:['WMRATZKS',null,(k,q)=>{
      pola(q)
      const l=obiekt.lokalizacje(k.org).filter(x=>!x.zamknieta)
      return {...dane(k.org),marka:produkt.widokMarki(k),zdjecia:zdjecia(k.org),lokalizacje:l.map(x=>({nazwa:x.nazwa,adres:x.adres,otwarte:x.otwarte})),wydarzenia:wydarzenia(k),dokumenty:obowiazujace(k.org).map(d=>({rodzaj:d.rodzaj,nazwa:DOKUMENTY[d.rodzaj],nr:d.nr,od:d.od}))}
    }],
    zapiszWitryne:['WA','marka',(k,q)=>{
      pola(q,'wersja '+Object.keys(POLA).join(' '),'domena')
      const w=Object.fromEntries(Object.entries(POLA).map(([p,max])=>[p,tekst(q[p],max,0)]))
      wymagaj(!w.email||/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(w.email),400,'Sprawdź adres e-mail.')
      wymagaj(!w.telefon||/^[+0-9 ()-]{6,40}$/.test(w.telefon),400,'Sprawdź numer telefonu.')
      let u=null
      if(w.strona){try{u=new URL(w.strona)}catch{};wymagaj(u?.protocol==='https:',400,'Adres strony zaczyna się od https.')}
      // Domena jest tylko zamówieniem. Podłącza ją operator po sprawdzeniu, do kogo należy.
      wymagaj(q.domena===undefined||q.domena===null||typeof q.domena==='string'&&/^(?=.{4,100}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(q.domena),400,'Sprawdź nazwę domeny.')
      db.prepare('INSERT OR REPLACE INTO studio_witryna VALUES(?,?,?,?)').run(k.org,JSON.stringify(w),q.domena??null,obiekt.wersja(dane(k.org).wersja,q))
      dziennik(k,'witryna','')
      return true
    }],
    dodajZdjecie:['WA','marka',(k,q)=>{
      pola(q,'klucz png podpis')
      const id=kluczOk(q.klucz)
      wymagaj(typeof q.png==='string'&&q.png.length<=270000&&/^[A-Za-z0-9+/]+={0,2}$/.test(q.png),415)
      wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_zdjecia WHERE org=?').get(k.org).n<6,409,'Galeria mieści sześć zdjęć.')
      db.prepare('INSERT OR IGNORE INTO studio_zdjecia VALUES(?,?,?,?,?)').run(k.org,id,tekst(q.podpis,80,2),czystyPng(Buffer.from(q.png,'base64')),zegar())
      dziennik(k,'zdjecie','')
      return {id}
    }],
    usunZdjecie:['WA','marka',(k,q)=>{pola(q,'id');wymagaj(db.prepare('DELETE FROM studio_zdjecia WHERE org=? AND id=?').run(k.org,String(q.id)).changes,404);return true}],
    // Opublikowanej wersji nie da się zmienić. Nowa treść to nowy numer i nowa akceptacja.
    dokumentStudia:['WMRATZKS',null,(k,q)=>{pola(q,'rodzaj','nr');const d=q.nr===undefined?obowiazujace(k.org).find(x=>x.rodzaj===q.rodzaj):db.prepare('SELECT * FROM studio_dokumenty WHERE org=? AND rodzaj=? AND nr=?').get(k.org,String(q.rodzaj),liczba(q.nr,1,9999));wymagaj(d,404);return {rodzaj:d.rodzaj,nazwa:DOKUMENTY[d.rodzaj],nr:d.nr,od:d.od,tresc:d.tresc}}],
    opublikujDokument:['W',null,(k,q)=>{
      pola(q,'rodzaj tresc od nr')
      zListy(q.rodzaj,Object.keys(DOKUMENTY))
      const n=db.prepare('SELECT COALESCE(MAX(nr),0) AS n FROM studio_dokumenty WHERE org=? AND rodzaj=?').get(k.org,q.rodzaj).n
      wymagaj(q.nr===n,409,'Ktoś opublikował już nową wersję. Odśwież ekran.')
      wymagaj(dzienOk(q.od)>=dzis(),400,'Nowa wersja nie może obowiązywać wstecz.')
      db.prepare('INSERT INTO studio_dokumenty VALUES(?,?,?,?,?,?)').run(k.org,q.rodzaj,n+1,tekst(q.tresc,20000,20),q.od,zegar())
      dziennik(k,'dokument',q.rodzaj)
      return {nr:n+1}
    }],
    mojeDokumenty:['Z',null,(k,q)=>{pola(q);return obowiazujace(k.org).map(d=>({rodzaj:d.rodzaj,nazwa:DOKUMENTY[d.rodzaj],nr:d.nr,od:d.od,tresc:d.tresc,zaakceptowano:db.prepare('SELECT czas FROM studio_akceptacje WHERE org=? AND konto=? AND rodzaj=? AND nr=?').get(k.org,k.konto,d.rodzaj,d.nr)?.czas??null}))}],
    akceptujDokument:['Z',null,(k,q)=>{
      pola(q,'rodzaj nr')
      wymagaj(obowiazujace(k.org).some(d=>d.rodzaj===q.rodzaj&&d.nr===q.nr),409,'To nie jest obowiązująca wersja.')
      db.prepare('INSERT OR IGNORE INTO studio_akceptacje VALUES(?,?,?,?,?)').run(k.org,k.konto,q.rodzaj,q.nr,zegar())
      return true
    }],
    dokumentyKlienta:['WMR',null,(k,q)=>{pola(q,'konto');karnety.klientOk(k,q.konto);return obowiazujace(k.org).map(d=>({nazwa:DOKUMENTY[d.rodzaj],nr:d.nr,zaakceptowano:db.prepare('SELECT czas FROM studio_akceptacje WHERE org=? AND konto=? AND rodzaj=? AND nr=?').get(k.org,q.konto,d.rodzaj,d.nr)?.czas??null}))}],
    zapiszWydarzenie:['WM',null,(k,q)=>{
      pola(q,'klucz nazwa opis lokalizacja dzien godzina','miejsc odwolane')
      const id=kluczOk(q.klucz),l=obiekt.moja(k,q.lokalizacja)
      wymagaj(dzienOk(q.dzien)>=dzis()&&(q.odwolane===undefined||typeof q.odwolane==='boolean'))
      db.prepare('INSERT OR REPLACE INTO studio_wydarzenia VALUES(?,?,?,?,?,?,?,?,?)').run(k.org,id,tekst(q.nazwa,80,3),tekst(q.opis,600,0),l.id,q.dzien,naMinuty(q.godzina),q.miejsc===undefined||q.miejsc===null?null:liczba(q.miejsc,1,5000),Number(q.odwolane===true))
      dziennik(k,'wydarzenie','')
      return {id}
    }],
    udzialWWydarzeniu:['Z',null,(k,q)=>{
      pola(q,'id tak')
      wymagaj(typeof q.tak==='boolean')
      const w=db.prepare('SELECT * FROM studio_wydarzenia WHERE org=? AND id=? AND dzien>=?').get(k.org,String(q.id),dzis())
      wymagaj(w,404)
      if(!q.tak)db.prepare('DELETE FROM studio_wydarzenia_osoby WHERE org=? AND wydarzenie=? AND konto=?').run(k.org,w.id,k.konto)
      else{
        const n=db.prepare('SELECT COUNT(*) AS n FROM studio_wydarzenia_osoby WHERE org=? AND wydarzenie=? AND konto<>?').get(k.org,w.id,k.konto).n
        wymagaj(!w.odwolane&&(w.miejsc===null||n<w.miejsc),409,w.odwolane?'To wydarzenie jest odwołane.':'Nie ma już miejsc.')
        db.prepare('INSERT OR IGNORE INTO studio_wydarzenia_osoby VALUES(?,?,?,?)').run(k.org,w.id,k.konto,zegar())
      }
      return true
    }]
  }
  return {polecenia,dane,obowiazujace}
}
