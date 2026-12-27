// Port wyłącznie dla jawnie uruchomionego laboratorium wielu ulic.
import {identity} from './identity-db.mjs'
import {dusza} from './soul-db.mjs'
import {randomUUID} from 'node:crypto'
import {ulicaOne,TEKST_ZGODY} from '../heritage/ulica-one.mjs'
import {tabeleAkcji} from '../heritage/akcje.mjs'
import {historia} from '../heritage/historia.mjs'
import {definicje} from '../heritage/reguly.mjs'
import {rozlicz} from '../akcje.mjs'
const wymagaj=(v,kod=400)=>{if(!v)throw Object.assign(Error('Miasto Dobra'),{kod})}
const pola=(q,lista)=>wymagaj(q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length===lista.length&&lista.every(a=>Object.hasOwn(q,a)))
const data=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
const klucze=['nazwa','rodzaj','opis','organizator','celM','limitM','start','koniec','styl','miejsce','znak','prywatnosc','aktywnosc']
export function projekt(d){
 pola(d,klucze)
 for(const [k,max] of [['nazwa',60],['organizator',60],['opis',300]]){
  wymagaj(typeof d[k]==='string'&&d[k].trim()===d[k]&&d[k].length>=2&&d[k].length<=max&&!/[<>@\p{Cc}]/u.test(d[k]))
 }
 wymagaj(['Społeczna','Sportowa','Sąsiedzka'].includes(d.rodzaj)&&d.aktywnosc==='Biegi One')
 wymagaj(['Bursztyn','Laguna','Śliwka','Las'].includes(d.styl)&&['Serce','Liść','Flaga','Słońce'].includes(d.znak))
 wymagaj(d.prywatnosc==='Organizacja · od 3 osób')
 wymagaj(data(d.start)&&data(d.koniec)&&d.start<=d.koniec)
 wymagaj([d.celM,d.limitM].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=1e9))
 wymagaj(Number.isInteger(d.miejsce)&&d.miejsce>=0&&d.miejsce<500)
 return d
}
const okno=d=>({start:d.start,koniec:d.koniec,limitM:d.limitM,celM:d.celM,wystartowala:true,zamknieta:false})
const zmiany={zatwierdz:['szkic'],pauza:['otwarta'],zamknij:['otwarta','pauza'],wznow:['pauza','zamknięta'],archiwizuj:['zamknięta']}
const stany={zatwierdz:'otwarta',pauza:'pauza',zamknij:'zamknięta',wznow:'otwarta',archiwizuj:'archiwum'}
const zapisz=(db,fn)=>{
 db.exec('BEGIN IMMEDIATE')
 try{const r=fn();db.exec('COMMIT');return r}
 catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
}
export function dzielnice(db,{p,rodzaje,znak,opis}){
 tabeleAkcji(db)
 db.exec(`CREATE TABLE IF NOT EXISTS heritage_ulice(org TEXT,id TEXT,slot INTEGER,nazwa TEXT,stan TEXT,wersja INTEGER,dane TEXT,hist TEXT,PRIMARY KEY(org,id),UNIQUE(org,slot),UNIQUE(org,nazwa));
 CREATE TABLE IF NOT EXISTS heritage_etapy_ulicy(org TEXT,id TEXT,etap INTEGER,kiedy INTEGER,PRIMARY KEY(org,id,etap));
 CREATE TABLE IF NOT EXISTS heritage_gablota(org TEXT,konto TEXT,wersja INTEGER,ustawienia TEXT,PRIMARY KEY(org,konto))`)
 const wszystkie=k=>db.prepare(`SELECT u.*,coalesce(a.ile,0) ile,coalesce(a.moj,0) moj FROM heritage_ulice u LEFT JOIN
 (SELECT org,id,count(*) ile,max(konto=?) moj FROM heritage_akcja_udzialy WHERE org=? GROUP BY org,id) a USING(org,id)
 WHERE u.org=? ORDER BY slot`).all(k.konto,k.org,k.org)
 const czytaj=(org,id)=>db.prepare('SELECT * FROM heritage_ulice WHERE org=? AND id=?').get(org,id)
 const uczestnictwo=k=>db.prepare('SELECT u.* FROM heritage_ulice u JOIN heritage_akcja_udzialy a USING(org,id) WHERE a.konto=?').all(k)
 function dodaj(org,id,d,stan){
  projekt(d)
  const nazwa=d.nazwa.normalize('NFC').toLocaleLowerCase('pl')
  wymagaj(!db.prepare('SELECT 1 FROM heritage_ulice WHERE org=? AND (slot=? OR nazwa=?)').get(org,d.miejsce,nazwa),409)
  db.prepare('INSERT INTO heritage_ulice VALUES(?,?,?,?,?,1,?,?)').run(org,id,d.miejsce,nazwa,stan,JSON.stringify(d),JSON.stringify([{kiedy:Date.now(),stan,wersja:1,op:'utworzenie'}]))
  return {id,wersja:1}
 }
 zapisz(db,()=>{
  for(const {org,id,d} of opis.siec)if(!czytaj(org,id))dodaj(org,id,d,'otwarta')
 })
 const soul=opis.soul?dusza(db,{p,rodzaje,wymagaj,pola,czytaj,okno}):null
 const profil=soul&&opis.identity?identity(db,{wymagaj,p,rodzaje,demo:opis.archiwumDemo===true,organizacja:opis.org,obsada:opis.obsada,spotkanie:opis.spotkanie}):null
 const silnik=u=>ulicaOne(db,{p,rodzaje,znak,filtr:soul?.filtr,ulica:{org:u.org,id:u.id,nazwa:JSON.parse(u.dane).nazwa,okno:okno(JSON.parse(u.dane)),wersja:u.wersja}})
 const jawny=(u,k)=>{
  const w=silnik(u).akcje(k)
  if(w.udzial.osob<3||w.raport?.stan!=='otwarte'){
   return {org:k.org,konto:k.konto,udzial:w.udzial,wklad:w.wklad,bezUlicy:true}
  }
  return w
 }
 function szczegoly(u,k,terminy,teraz){
  const d=JSON.parse(u.dane)
  // Tylko status pustego okna, przez czas jednego żądania. Wkład jest zawsze liczony oddzielnie.
  const klucz=d.start+'/'+d.koniec
  if(!terminy.has(klucz))terminy.set(klucz,rozlicz(okno(d),[],teraz).stan)
  const stanCzasu=terminy.get(klucz)
  const stan=stanCzasu!=='otwarte'&&['pauza','otwarta'].includes(u.stan)?stanCzasu:u.stan
  const liczba=u.ile
  const w=stan==='otwarta'&&liczba?jawny(u,k):null
  const historia=JSON.parse(u.hist)
  // Opcjonalny zaufany odczyt wyłącznie dla zamkniętego, zweryfikowanego wyniku.
  // W laboratorium port pozostaje odłączony. Brak rekonstrukcji z dzienników.
  const cert=['zamknięta','archiwum'].includes(stan)&&liczba>=3?opis.zweryfikowane?.(k.org,u.id):null
  const potwierdzone=!!(cert&&cert.org===k.org&&cert.id===u.id&&cert.zatwierdzone===true&&
   Number.isSafeInteger(cert.osob)&&cert.osob>=3&&Number.isSafeInteger(cert.metry)&&cert.metry>=0)
  const wynik=potwierdzone?cert.metry:w?.raport?.metry??null
  const prywatny=k.rola==='zawodnik'
  const moj=prywatny&&!!u.moj
  // Moment pierwszej obserwacji bieżącego etapu, bez nazwisk, dat biegów i wartości indywidualnych.
  const etapy=[]
  if(wynik!==null){
   const n=Math.min(8,Math.floor(wynik*8/d.celM))
   db.prepare('DELETE FROM heritage_etapy_ulicy WHERE org=? AND id=? AND etap>?').run(k.org,u.id,n)
   for(let j=1;j<=n;j++)db.prepare('INSERT OR IGNORE INTO heritage_etapy_ulicy VALUES(?,?,?,?)').run(k.org,u.id,j,Date.now())
   etapy.push(...db.prepare('SELECT etap,kiedy FROM heritage_etapy_ulicy WHERE org=? AND id=? ORDER BY etap').all(k.org,u.id))
  }
  return {...(soul?{redakcja:soul.redakcja(k.org,u.id)}:{}),etapy,potwierdzone,id:u.id,d,stan,status:u.stan,wersja:u.wersja,metry:wynik,liczba:w?.udzial.osob??liczba,
   historia,moj,...(soul&&moj?{wpisy:w?.wklad?.pozycje??[]}:{}),wklad:moj?w?.wklad?.metry??null:null}
 }
 function gablota(k,q){
  wymagaj(k.rola==='zawodnik',403)
  const a=[k.org,k.konto]
  const st=db.prepare('SELECT * FROM heritage_gablota WHERE org=? AND konto=?').get(...a)
  const wersja=st?.wersja??0,d=st?JSON.parse(st.ustawienia):{profil:[],ulubione:[]}
  const moje=new Set(historia(db,k).odczyt().lista.filter(x=>x.stan==='ważna').map(x=>x.id))
  for(const pole of ['profil','ulubione'])d[pole]=d[pole].filter(id=>moje.has(id))
  if(q.op==='gablota'){pola(q,['op']);return {wersja,...d}}
  wymagaj(q.wersja===wersja,409)
  if(q.op==='wyczysc'){
   pola(q,['op','wersja'])
   d.profil=[];d.ulubione=[]
  }else{
   pola(q,['op','wersja','pole','id','tak'])
   wymagaj(['profil','ulubione'].includes(q.pole)&&typeof q.tak==='boolean'&&definicje.some(b=>b.id===q.id)&&moje.has(q.id))
   const lista=new Set(d[q.pole])
   if(q.tak)lista.add(q.id)
   else lista.delete(q.id)
   d[q.pole]=[...lista]
  }
  db.prepare('INSERT OR REPLACE INTO heritage_gablota VALUES(?,?,?,?)').run(...a,wersja+1,JSON.stringify(d))
  return {wersja:wersja+1,...d}
 }
 function wykonaj(s,q){
  const k=p.kontekst(s.id)
  wymagaj(k.rewizja===s.rewizja,409)
  const admin=k.rola==='wlasciciel'
  if(soul&&!k.zablokowane&&['moje','preferencje'].includes(q?.op)&&['zawodnik','wlasciciel','trener'].includes(k.rola))return soul.profil(k,q)
  wymagaj(!k.zablokowane&&(admin||k.rola==='zawodnik'),403)
  wymagaj(typeof q?.op==='string')
  if(profil&&q.op.startsWith('id-'))return profil(k,q)
  if(['gablota','wyczysc','wyroznij'].includes(q.op))return gablota(k,q)
  if(soul&&['domyslna','nastepna'].includes(q.op))return soul.wybor(s,k,q)
  if(q.op==='plan'){
   pola(q,['op'])
   const terminy=new Map(),teraz=Date.now()
   return {...(soul?{moje:soul.moje(k)}:{}),admin,tekst:TEKST_ZGODY,ulice:wszystkie(k).filter(u=>admin||u.stan!=='szkic').map(u=>szczegoly(u,k,terminy,teraz))}
  }
  if(q.op==='dodaj'){
   wymagaj(admin,403);pola(q,['op','d'])
   const d=projekt(q.d)
   wymagaj(!/fabianka/i.test(d.nazwa))
   return dodaj(k.org,randomUUID(),d,'szkic')
  }
  wymagaj(typeof q.id==='string')
  const u=czytaj(k.org,q.id)
  wymagaj(u&&(admin||u.stan!=='szkic'),404)
  const d=JSON.parse(u.dane)
  if(soul&&q.op==='redakcja')return soul.zapiszTresc(k,q)
  if(['dolacz','wyjdz','stan'].includes(q.op)){
   wymagaj(!admin,403)
   if(q.op==='dolacz'){
    pola(q,['op','id','zgoda','wersja'])
    wymagaj(u.stan==='otwarta'&&q.wersja===u.wersja,409)
    for(const a of uczestnictwo(k.konto)){
     if(a.org===k.org&&(soul||a.id===u.id))continue
     const z=JSON.parse(a.dane)
     wymagaj(z.koniec<d.start||z.start>d.koniec,409)
    }
    const r=silnik(u).udzial(s,{op:q.op,id:u.id,zgoda:q.zgoda})
    if(soul){soul.zmiana(k,u.id,true);soul.utrwal(s,k)}
    return r
   }
   pola(q,['op','id'])
   if(soul&&q.op==='wyjdz')soul.zmiana(k,u.id,false)
   if(q.op==='wyjdz')db.prepare('DELETE FROM heritage_etapy_ulicy WHERE org=? AND id=?').run(k.org,u.id)
   return silnik(u).udzial(s,q)
  }
  wymagaj(admin,403)
  wymagaj(u.wersja===q.wersja,409)
  const wersja=u.wersja+1
  let stan=u.stan,nowe=d
  if(q.op==='edytuj'){
   pola(q,['op','id','wersja','d'])
   wymagaj(!['zamknięta','archiwum'].includes(stan),409)
   nowe=projekt(q.d)
   wymagaj(u.id==='fabianka'||!/fabianka/i.test(nowe.nazwa))
   if(stan!=='szkic')wymagaj(klucze.every(f=>['styl','znak'].includes(f)||nowe[f]===d[f]),409)
   if(u.id==='fabianka')wymagaj(nowe.znak==='Serce'&&nowe.styl==='Bursztyn',409)
  }else{
   pola(q,['op','id','wersja'])
   wymagaj(Object.hasOwn(zmiany,q.op)&&zmiany[q.op].includes(stan),409)
   if(['zatwierdz','wznow'].includes(q.op))wymagaj(rozlicz(okno(d),[],Date.now()).stan!=='archiwum',409)
   stan=stany[q.op]
  }
  const nazwa=nowe.nazwa.normalize('NFC').toLocaleLowerCase('pl')
  wymagaj(!db.prepare('SELECT 1 FROM heritage_ulice WHERE org=? AND id<>? AND (slot=? OR nazwa=?)').get(k.org,u.id,nowe.miejsce,nazwa),409)
  const hist=JSON.parse(u.hist)
  hist.push({stan,wersja,kiedy:Date.now(),op:q.op,pola:klucze.filter(f=>d[f]!==nowe[f])})
  db.prepare('UPDATE heritage_ulice SET slot=?,nazwa=?,stan=?,wersja=?,dane=?,hist=? WHERE org=? AND id=?').run(nowe.miejsce,nazwa,stan,wersja,JSON.stringify(nowe),JSON.stringify(hist),k.org,q.id)
  return {id:q.id,wersja}
 }
 return {
  siec:true,identity:!!profil,soul:!!soul,
  udzial:(s,q)=>zapisz(db,()=>wykonaj(s,q)),
  akcje(k){
   const opcje=soul?.moje(k)
   const u=uczestnictwo(k.konto).filter(a=>!soul||a.id===(opcje.nastepna??opcje.domyslna)).find(a=>a.org===k.org&&a.stan==='otwarta'&&rozlicz(okno(JSON.parse(a.dane)),[],Date.now()).stan==='otwarte')
   return u?jawny(u,k):null
  },
  przedZamknieciem(konto){for(const a of uczestnictwo(konto))silnik(a).przedZamknieciem(konto)},
  przedUsunieciem(konto){for(const a of uczestnictwo(konto))silnik(a).przedUsunieciem(konto)}
 }
}
