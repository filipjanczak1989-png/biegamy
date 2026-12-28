// Port wyłącznie wariantu A w laboratorium. Dziennik nadaje niezmienne id także po korekcie.
import {dziennikOne} from '../heritage/one.mjs'
import {rozlicz} from '../akcje.mjs'
export function dusza(db,{p,rodzaje,wymagaj,pola,czytaj,okno}){
 db.exec(`CREATE TABLE IF NOT EXISTS heritage_soul(org TEXT,konto TEXT,wersja INTEGER,ustawienia TEXT,domyslna TEXT,nastepna TEXT,PRIMARY KEY(org,konto));
 CREATE TABLE IF NOT EXISTS heritage_przydzial(org TEXT,konto TEXT,bieg TEXT,ulica TEXT,PRIMARY KEY(org,konto,bieg));
 CREATE TABLE IF NOT EXISTS heritage_redakcja(org TEXT,id TEXT,wersja INTEGER,tresc TEXT,PRIMARY KEY(org,id))`)
 const dz=dziennikOne(db,p,Date.now,rodzaje)
 function stan(org,konto){
  return db.prepare('SELECT * FROM heritage_soul WHERE org=? AND konto=?').get(org,konto)??{wersja:0,ustawienia:'{}',domyslna:null,nastepna:null}
 }
 function zapisz(org,konto,a){
  db.prepare('INSERT OR REPLACE INTO heritage_soul VALUES(?,?,?,?,?,?)').run(org,konto,a.wersja+1,a.ustawienia,a.domyslna,a.nastepna)
 }
 function moje(k){
  const {wersja,domyslna,nastepna,ustawienia}=stan(k.org,k.konto)
  return {wersja,domyslna,nastepna,...JSON.parse(ustawienia)}
 }
 const zgoda=db.prepare('SELECT 1 FROM heritage_akcja_udzialy WHERE org=? AND konto=? AND id=?')
 function aktywna(org,konto,id){
  const u=id&&czytaj(org,id)
  return u?.stan==='otwarta'&&zgoda.get(org,konto,id)&&rozlicz(okno(JSON.parse(u.dane)),[],Date.now()).stan==='otwarte'
 }
 function przypisz(org,konto,zmiany){
  const a=stan(org,konto)
  const przydzial=new Map(db.prepare('SELECT bieg,ulica FROM heritage_przydzial WHERE org=? AND konto=?').all(org,konto).map(w=>[w.bieg,w.ulica]))
  const dodaj=db.prepare('INSERT INTO heritage_przydzial VALUES(?,?,?,?)')
  const ostatnie=new Map(zmiany.map(w=>[w.id,w]))
  let zuzyta=false
  for(const w of ostatnie.values()){
   if(przydzial.has(w.id))continue
   const id=a.nastepna??a.domyslna
   const cel=w.aktywna&&aktywna(org,konto,id)?id:null
   dodaj.run(org,konto,w.id,cel)
   przydzial.set(w.id,cel)
   if(cel&&a.nastepna){a.nastepna=null;zuzyta=true}
  }
  if(zuzyta)zapisz(org,konto,a)
  return przydzial
 }
 function utrwal(s,k){
  const m=dz.odczyt(s)
  przypisz(k.org,k.konto,m.zmiany)
 }
 function wybor(s,k,q){
  wymagaj(k.rola==='zawodnik',403)
  pola(q,['op','id','wersja'])
  wymagaj(q.id===null||typeof q.id==='string'&&aktywna(k.org,k.konto,q.id),409)
  utrwal(s,k)
  const a=stan(k.org,k.konto)
  wymagaj(q.wersja===a.wersja,409)
  a[q.op]=q.id
  zapisz(k.org,k.konto,a)
  return moje(k)
 }
 function zmiana(k,id,tak){
  const a=stan(k.org,k.konto)
  if(tak&&a.wersja===0||tak&&!a.domyslna&&!db.prepare('SELECT 1 FROM heritage_akcja_udzialy WHERE org=? AND konto=? AND id<>?').get(k.org,k.konto,id))a.domyslna=id
  if(!tak)for(const pole of ['domyslna','nastepna'])if(a[pole]===id)a[pole]=null
  zapisz(k.org,k.konto,a)
 }
 function profil(k,q){
  if(q.op==='moje'){pola(q,['op']);return moje(k)}
  pola(q,['op','wersja','d'])
  const a=stan(k.org,k.konto),d=q.d
  wymagaj(a.wersja===q.wersja,409)
  pola(d,['poziom','sport','cel','jasny','cisza','lekki','ukryte'])
  wymagaj([d.poziom,d.cel].every(n=>Number.isInteger(n)&&n>=0&&n<=3))
  wymagaj([d.jasny,d.cisza,d.lekki].every(x=>typeof x==='boolean'))
  wymagaj(Array.isArray(d.sport)&&d.sport.length<=4&&d.sport.every(x=>[0,1,2,3].includes(x)))
  wymagaj(Array.isArray(d.ukryte)&&d.ukryte.length<=600&&d.ukryte.every(x=>typeof x==='string'&&/^(pierwszy|piatka|polowa|najdluzszy|powrot|regularny|ulica|wspolny|20\d\d(-\d\d)?)$/.test(x)))
  a.ustawienia=JSON.stringify(d);zapisz(k.org,k.konto,a)
  return moje(k)
 }
 function redakcja(org,id){
  const w=db.prepare('SELECT wersja,tresc FROM heritage_redakcja WHERE org=? AND id=?').get(org,id)
  return w?{wersja:w.wersja,d:JSON.parse(w.tresc)}:{wersja:0,d:{}}
 }
 function zapiszTresc(k,q){
  wymagaj(k.rola==='wlasciciel'&&czytaj(k.org,q.id)?.stan!=='archiwum',403)
  pola(q,['op','id','wersja','d'])
  const w=redakcja(k.org,q.id)
  wymagaj(q.wersja===w.wersja,409)
  const tekst=['historia','dedykacja','cel','beneficjent','etapy','aktualnosci','podziekowanie']
  pola(q.d,[...tekst,'ilustracja','otwarcie'])
  for(const key of tekst)wymagaj(typeof q.d[key]==='string'&&q.d[key].length<=420&&!/[<>@]|https?:/i.test(q.d[key]))
  wymagaj(['','park','szkola','domek-urodzinowy','ulica-zbudowana'].includes(q.d.ilustracja))
  const data=q.d.otwarcie
  wymagaj(data===''||typeof data==='string'&&/^20\d\d-\d\d-\d\d$/.test(data)&&Number.isFinite(Date.parse(data))&&new Date(data).toISOString().slice(0,10)===data&&Date.parse(data)<=Date.now())
  db.prepare('INSERT OR REPLACE INTO heritage_redakcja VALUES(?,?,?,?)').run(k.org,q.id,w.wersja+1,JSON.stringify(q.d))
  return {id:q.id}
 }
 return {moje,wybor,profil,redakcja,zapiszTresc,zmiana,utrwal,
  filtr(org,id,konto,zmiany){
   const mapa=przypisz(org,konto,zmiany)
   return zmiany.filter(z=>mapa.get(z.id)===id)
  }}
}
