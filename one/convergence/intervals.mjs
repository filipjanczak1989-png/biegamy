import {createCipheriv,createDecipheriv,createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {dziennik,dataLokalna} from '../dziennik.mjs'
import {zapytajIntervals} from '../../supabase/functions/_shared/intervals-zapytanie.mjs'
import {chwilaStartu,STREFA_DOMYSLNA} from '../../supabase/functions/_shared/chwila-startu.mjs'
import {RUN_ACT,ACT_MAP,rawActivityType,strumienieAktywnosci,trenazerAktywnosci} from '../../supabase/functions/_shared/typ-aktywnosci.mjs'
import {czyWydmuszka,wydmuszkaGarmina,zeStravy} from '../../supabase/functions/_shared/wydmuszka.mjs'
import {DNI_OKNA,DNI_PELNY} from '../../supabase/functions/_shared/okno-syncu.mjs'
import '../../js/zrodlo-zegarka.mjs'
import {AKTYWNOSCI,zZegarka} from '../rodzaje.mjs'
import {UJAWNIENIE_PLANU,ZAKRES_PLANU,przedNami,tabelePlanu,usunIPotwierdz,wstrzymanie,wysylkaPlanu} from './plan-zegarka.mjs'

// Zegarek przez intervals.icu we wspólnym dzienniku One. Próba w Convergence, właścicielem importów jest One.
//   dane     wchodzą wyłącznie z API intervals.icu, tokenem tej osoby. Webhook tylko mówi "zajrzyj", niczego nie wpisuje;
//   zapis    prowadzi bramka importów One w sesji technicznej zawodnika, więc działają te same role i zgody co zawsze;
//   odsiew   (Strava, zaślepki Garmina, ogryzki, chwila startu, rodzaj) pochodzi z modułów produkcyjnych, bez kopii;
//   token    leży w bazie zaszyfrowany kluczem spoza bazy. Znika przy rozłączeniu, a u źródła odwołujemy go do skutku.
// Osobna rejestracja aplikacji w intervals.icu jest konieczna: przy wspólnej rozłączenie w One odcięłoby BiegaMy.run.
const ZEGAREK=globalThis.BM_ZEGAREK
export const ADRESY=Object.freeze({zgoda:'https://intervals.icu/oauth/authorize',zeton:'https://intervals.icu/api/oauth/token',api:'https://intervals.icu/api/v1'})
export const ZAKRES='ACTIVITY:READ'
const MIN=60000,H=60*MIN,DOBA=24*H
// Limit intervals.icu jest wspólny dla całej aplikacji: 100 zapytań na osobę i dobę, co najmniej 5000, w kwadrans 1/8.
// Bierzemy mniej, żeby jedna osoba ani pętla błędu nie zabrały dnia innym.
export const LIMITY=Object.freeze({osoba:60,doba:4000,kwadrans:2000,zapas:100})
const CO_ILE=6*H,PO_BLEDZIE=15*MIN,PO_WEBHOOKU=MIN,ODWOLANIE_DNI=30,LIMIT_TRESCI=32*1024*1024,PARTIA=200
export const UJAWNIENIE=Object.freeze({wersja:'intervals-1',punkty:Object.freeze([
  'BiegaMy One pobierze z intervals.icu Twoje aktywności: datę i godzinę, rodzaj, dystans, czas, nazwę źródła i urządzenia.',
  'Służą do Twojego dziennika, porównania z planem i odznak. Trener zobaczy je tylko w zakresie zgód, których mu udzielisz.',
  'Nie zapisujemy tętna, snu, tras ani notatek. Nie wysyłamy tych danych dalej i nie przekazujemy ich modelom AI.',
  'Dane zostają do czasu, aż usuniesz konto. Rozłączyć zegarek możesz w każdej chwili, tutaj albo w intervals.icu. Połączenie jest bezpłatne.'])})

const skrot=x=>createHash('sha256').update(x).digest('hex')
const rowne=(a,b)=>{const x=createHash('sha256').update(String(a)).digest(),y=createHash('sha256').update(String(b)).digest();return timingSafeEqual(x,y)}
const numerAtlety=x=>{const n=String(x??'').replace(/^i/,'');return /^\d{1,20}$/.test(n)?n:null}
const dzien=(ms,strefa=STREFA_DOMYSLNA)=>dataLokalna(ms,strefa)
const calkowita=x=>{const n=Math.round(Number(x));return Number.isSafeInteger(n)&&n>0?n:0}

// Aktywność z intervals.icu w języku dziennika One albo null, gdy nic z niej nie wynika. teraz odrzuca start z przyszłości:
// zegarek ze złą datą zatrzymałby reguły Heritage, które nie znają jutra.
export function opisAktywnosci(a,teraz=Date.now()){
  const id=a&&a.id!=null?String(a.id):''
  if(!/^[a-z0-9_-]{1,48}$/.test(id)||zeStravy(a))return null
  const start=chwilaStartu(a),utc=start?Date.parse(start):NaN
  if(!Number.isSafeInteger(utc)||utc>teraz)return null
  let strefa=STREFA_DOMYSLNA
  let data
  const podana=typeof a.timezone==='string'&&a.timezone.trim()
  if(podana){
    try{data=dzien(utc,podana);strefa=podana}
    catch(e){if(!(e instanceof RangeError))throw e}
  }
  const typ=rawActivityType(a),zrodlo=ZEGAREK.zrodlo(a),opis={id,utc,strefa,dzien:data??dzien(utc,strefa),zrodlo,urzadzenie:ZEGAREK.urzadzenie(a)}
  if(czyWydmuszka(a))return wydmuszkaGarmina(a)?{...opis,rodzaj:'bez szczegółów',nazwa:RUN_ACT.has(typ)?'Bieg':ACT_MAP[typ]??'Trening'}:null
  const metry=calkowita(a.distance),ruch=calkowita(a.moving_time)||null,czas=Math.max(calkowita(a.elapsed_time),ruch??0)
  // Ten sam próg co w produkcji: ogryzek po przypadkowym starcie zegarka.
  if((ruch??czas)<60&&metry<300)return null
  const wspolne={...opis,metry,czas,ruch}
  if(!RUN_ACT.has(typ))return {...wspolne,rodzaj:'inna',nazwa:ACT_MAP[typ]??'Zastępczy'}
  // Dziennik One nie przyjmie biegu bez czasu. Zostaje na liście, zamiast zniknąć po cichu.
  if(!czas)return {...wspolne,rodzaj:'inna',nazwa:'Bieg bez czasu'}
  const strumienie=strumienieAktywnosci(a)
  const w={...wspolne,rodzaj:'bieg',nazwa:'Bieg',reczny:zrodlo==='MANUAL',gps:strumienie?strumienie.includes('latlng'):null,bieznia:trenazerAktywnosci(a)}
  try{dziennik().otworz('proba','proba').port(w.reczny?'recznie':'sprzet','intervals')(pomiar(w))}catch{return null}
  return w
}
const pomiar=w=>({id:w.id,utc:w.utc,strefa:w.strefa,metry:w.metry,czas:w.czas,ruch:w.ruch})
export const podpisUrzadzenia=w=>ZEGAREK.podpis(w.zrodlo,w.urzadzenie)||w.urzadzenie||''

function sejf(klucz){
  wymagaj(Buffer.isBuffer(klucz)&&klucz.length===32,503,'Klucz tokenów musi mieć 32 bajty')
  const znak=skrot(klucz).slice(0,8)
  return {
    zamknij(jawny,czyj){
      const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',klucz,iv).setAAD(Buffer.from(czyj))
      const tresc=Buffer.concat([c.update(jawny,'utf8'),c.final()])
      return ['v1',znak,iv.toString('base64url'),c.getAuthTag().toString('base64url'),tresc.toString('base64url')].join('.')
    },
    // null: inny klucz albo naruszony zapis. Osoba łączy zegarek od nowa, serwer działa dalej.
    otworz(zapis,czyj){
      const [v,z,iv,znacznik,tresc]=String(zapis).split('.')
      if(v!=='v1'||z!==znak)return null
      try{
        const d=createDecipheriv('aes-256-gcm',klucz,Buffer.from(iv,'base64url')).setAAD(Buffer.from(czyj)).setAuthTag(Buffer.from(znacznik,'base64url'))
        return Buffer.concat([d.update(Buffer.from(tresc,'base64url')),d.final()]).toString('utf8')
      }catch{return null}
    }
  }
}
async function zJson(odpowiedz){
  let ile=0
  const czesci=[]
  for await(const c of odpowiedz.body??[]){
    ile+=c.length
    wymagaj(ile<=LIMIT_TRESCI,502,'Za duża odpowiedź intervals.icu')
    czesci.push(c)
  }
  return JSON.parse(Buffer.concat(czesci).toString('utf8'))
}

// Token opuszcza konto, zanim znikną dane osoby. Zostaje sam, bez wskazania czyj był, aż intervals.icu potwierdzi odwołanie.
function doOdwolania(db,kasa,konto,teraz){
  const pol=db.prepare('SELECT zeton FROM intervals_polaczenia WHERE konto=?').get(konto),zeton=pol?.zeton?kasa.otworz(pol.zeton,konto):null
  if(!zeton)return null
  // Wysłane treningi, które dopiero będą, znikają z kalendarza osoby razem z dostępem. To same numery, bez treści i bez wskazania osoby.
  tabelePlanu(db)
  const plan=przedNami(db,konto,dzien(teraz))
  db.prepare('UPDATE intervals_polaczenia SET zeton=NULL WHERE konto=?').run(konto)
  return db.prepare('INSERT INTO intervals_odwolania(zeton,od,nastepna,plan) VALUES(?,?,?,?)').run(kasa.zamknij(zeton,'odwolanie'),teraz,teraz,plan.length?JSON.stringify(plan):null).lastInsertRowid
}
// Dla usuwania kont: działa na pliku, więc także przy starcie serwera, zanim powstanie adapter.
export function odlozOdwolanie(plik,klucz,konto,teraz=Date.now()){
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA busy_timeout=5000')
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='intervals_polaczenia'").get())return
    db.exec('BEGIN IMMEDIATE')
    try{doOdwolania(db,sejf(klucz),konto,teraz);db.exec('COMMIT')}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }finally{db.close()}
}

// ustawienia: {klient, sekret, sekretWebhooka, powrot, klucz(32 bajty), adresy?}. Inne adresy niż intervals.icu tylko w laboratorium.
export function sprawdzUstawienia(u,{laboratorium=false}={}){
  wymagaj(u&&/^[\w-]{1,64}$/.test(u.klient??'')&&typeof u.sekret==='string'&&u.sekret.length>=8,503,'Brak danych aplikacji intervals.icu')
  // klientDawny: numer aplikacji, którą używało BiegaMy.run. Bez niego dawne treningi zostają w kalendarzu, a osoba dostaje prośbę o sprawdzenie.
  wymagaj(u.klientDawny===undefined||/^[\w-]{1,64}$/.test(u.klientDawny),503,'Zły numer dawnej aplikacji intervals.icu')
  wymagaj(u.sekretWebhooka===undefined||typeof u.sekretWebhooka==='string'&&u.sekretWebhooka.length>0,503,'Pusty sekret powiadomień')
  const adresy={...ADRESY,...u.adresy},powrot=new URL(u.powrot)
  const lokalny=x=>/^http:\/\/127\.0\.0\.1:\d+(\/|$)/.test(x)
  wymagaj(powrot.pathname==='/zegarek'&&!powrot.search&&(powrot.protocol==='https:'||laboratorium&&lokalny(u.powrot)),503,'Adres powrotu musi być stroną /zegarek przez HTTPS')
  wymagaj(Object.keys(ADRESY).every(k=>adresy[k]===ADRESY[k]||laboratorium&&lokalny(adresy[k])),503,'Obcy adres intervals.icu')
  return {...u,adresy}
}

export const zegarekIntervals=(ustawienia,{laboratorium=false,zegar=Date.now,pobierz=fetch,zglos=()=>{}}={})=>{
  const u=sprawdzUstawienia(ustawienia,{laboratorium}),kasa=sejf(u.klucz)
  return ({db,importy,aktywnosci,terminy,p,poZapisie=()=>{},wstrzymany=()=>false,naBlokade=()=>{}})=>{
    db.exec(`CREATE TABLE IF NOT EXISTS intervals_polaczenia(
      konto TEXT PRIMARY KEY,org TEXT NOT NULL,atleta TEXT NOT NULL UNIQUE,zeton TEXT,stan TEXT NOT NULL CHECK(stan IN ('czynne','wygaslo')),
      ujawnienie TEXT NOT NULL,od INTEGER NOT NULL,ostatnio INTEGER,nastepna INTEGER NOT NULL,historia TEXT,odmowa INTEGER,blad TEXT) STRICT;
      CREATE TABLE IF NOT EXISTS intervals_aktywnosci(
      org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,stan TEXT NOT NULL,podpis TEXT NOT NULL,dzien TEXT NOT NULL,dane TEXT NOT NULL,
      kolizje TEXT,brak INTEGER,PRIMARY KEY(org,konto,id)) STRICT;
      CREATE TABLE IF NOT EXISTS intervals_zgody(
      stan TEXT PRIMARY KEY,konto TEXT NOT NULL,org TEXT NOT NULL,ujawnienie TEXT NOT NULL,wygasa INTEGER NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS intervals_odwolania(
      nr INTEGER PRIMARY KEY,zeton TEXT NOT NULL,od INTEGER NOT NULL,nastepna INTEGER NOT NULL) STRICT`)
    tabelePlanu(db)
    const sql={
      polaczenie:db.prepare('SELECT * FROM intervals_polaczenia WHERE konto=?'),
      poAtlecie:db.prepare('SELECT konto FROM intervals_polaczenia WHERE atleta=?'),
      znane:db.prepare('SELECT * FROM intervals_aktywnosci WHERE org=? AND konto=?'),
      zapisz:db.prepare(`INSERT INTO intervals_aktywnosci(org,konto,id,stan,podpis,dzien,dane,kolizje,brak) VALUES(?,?,?,?,?,?,?,?,NULL)
        ON CONFLICT(org,konto,id) DO UPDATE SET stan=excluded.stan,podpis=excluded.podpis,dzien=excluded.dzien,dane=excluded.dane,kolizje=excluded.kolizje,brak=NULL`),
      brak:db.prepare('UPDATE intervals_aktywnosci SET brak=? WHERE org=? AND konto=? AND id=?')
    }
    const transakcja=fn=>{
      db.exec('BEGIN IMMEDIATE')
      try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    }
    const koniec=new AbortController()
    let przerwaDo=0,oszczednieDo=0
    const uzycie=[]
    // Licznik w pamięci. Po restarcie zaczyna od zera, a ostateczną granicę i tak stawia odpowiedź 429.
    function wolno(konto){
      const teraz=zegar()
      while(uzycie.length&&uzycie[0].czas<=teraz-DOBA)uzycie.shift()
      return teraz>=przerwaDo&&uzycie.length<LIMITY.doba&&uzycie.filter(x=>x.czas>teraz-15*MIN).length<LIMITY.kwadrans&&
        (konto===null||uzycie.filter(x=>x.konto===konto).length<LIMITY.osoba)
    }
    async function zapytaj(konto,adres,opcje={}){
      if(!wolno(konto))return {status:429,ok:false}
      uzycie.push({czas:zegar(),konto})
      const r=await zapytajIntervals(adres,{...opcje,limitMs:30000,
        fetchFn:(a,o)=>pobierz(a,{...o,redirect:'error',signal:AbortSignal.any([o.signal,koniec.signal])})})
      // Limit jest wspólny dla aplikacji, więc przerwa dotyczy wszystkich, a nie tylko tej osoby.
      if(r.status===429)przerwaDo=Math.max(przerwaDo,zegar()+r.czekajS*1000)
      const zostalo=String(r.odpowiedz?.headers.get('x-ratelimit-remaining')??'').split(',').filter(x=>/^\s*\d+\s*$/.test(x)).map(Number)
      if(zostalo.length&&Math.min(...zostalo)<LIMITY.zapas)oszczednieDo=zegar()+15*MIN
      return r
    }

    // Jedna partia. Wszystko, co wiemy o tych aktywnościach, zapisuje się razem z wpisami dziennika.
    function zapiszPartie(pol,rekordy,znane){
      const doDziennika=[],pozostale=[]
      for(const r of rekordy){
        const bylo=znane.get(r.id)
        // Garmin może odciąć dane, które już mamy. Zaślepka niczego nie kasuje ani nie zeruje.
        if(r.rodzaj==='bez szczegółów'&&bylo&&bylo.stan!=='bez szczegółów')continue
        if(r.rodzaj==='bieg'&&bylo?.stan!=='duplikat')doDziennika.push(r)
        else pozostale.push([r,r.rodzaj==='bieg'?'duplikat':['zapisana','poprawka człowieka','inny start','ukryta','inny rodzaj'].includes(bylo?.stan)?'inny rodzaj':r.rodzaj])
      }
      const wedlugId=new Map(rekordy.map(r=>[r.id,r]))
      const zanotuj=wyniki=>{
        const pol2=sql.polaczenie.get(pol.konto)
        wymagaj(pol2?.stan==='czynne'&&pol2.od===pol.od&&pol2.org===pol.org,409,'Połączenie zmieniło się w trakcie')
        const zapisz=(r,stan,kolizje=null)=>sql.zapisz.run(pol.org,pol.konto,r.id,stan,podpis(r),r.dzien,JSON.stringify(r),kolizje&&JSON.stringify(kolizje))
        for(const [r,stan] of pozostale)zapisz(r,stan)
        for(const w of wyniki)zapisz(wedlugId.get(w.id),['bez zmian','poprawiona'].includes(w.stan)?w.start==='inny'?'inny start':'zapisana':w.stan,w.kolizje)
      }
      if(doDziennika.length)p.wTle(pol.konto,pol.org,s=>{
        importy.zrodlo(p,s,'intervals',doDziennika.map(doBramki),zanotuj)
        poZapisie(p.kontekst(s))
      })
      else if(pozostale.length)transakcja(()=>zanotuj([]))
    }
    const podpis=r=>skrot(JSON.stringify(r))
    const doBramki=r=>({...pomiar(r),zrodlo:r.reczny?'recznie':'sprzet',urzadzenie:podpisUrzadzenia(r)||null})
    async function przyjmijOkno(pol,lista,od,doDnia){
      const teraz=zegar(),znane=new Map(sql.znane.all(pol.org,pol.konto).map(w=>[w.id,w]))
      const rekordy=[...new Map(lista.map(a=>opisAktywnosci(a,teraz)).filter(Boolean).map(r=>[r.id,r])).values()]
      // Od najstarszej. Bez zmian u źródła nie otwieramy sesji ani transakcji.
      const nowe=rekordy.filter(r=>{const b=znane.get(r.id);return !b||b.podpis!==podpis(r)||b.stan==='kolizja'||b.brak!==null}).sort((a,b)=>a.utc-b.utc)
      for(let i=0;i<nowe.length;i+=PARTIA){
        zapiszPartie(pol,nowe.slice(i,i+PARTIA),znane)
        await new Promise(setImmediate)
        wymagaj(!koniec.signal.aborted,503)
      }
      // Zniknięcie u źródła tylko zaznaczamy. O tym, czy ukryć wpis w dzienniku, decyduje zawodnik.
      const sa=new Set(lista.map(a=>String(a?.id)))
      const zniknely=[...znane.values()].filter(w=>w.brak===null&&w.dzien>od&&w.dzien<doDnia&&!sa.has(w.id))
      if(zniknely.length)transakcja(()=>{for(const w of zniknely)sql.brak.run(teraz,pol.org,pol.konto,w.id)})
    }
    const zmien=(konto,od,pola)=>{
      const k=Object.keys(pola)
      return db.prepare(`UPDATE intervals_polaczenia SET ${k.map(x=>x+'=?').join()} WHERE konto=? AND od=?`).run(...Object.values(pola),konto,od).changes
    }
    async function pobierzOkno(pol,zeton,od,doDnia){
      const r=await zapytaj(pol.konto,`${u.adresy.api}/athlete/0/activities?oldest=${od}&newest=${doDnia}`,{auth:'Bearer '+zeton})
      if(!r.ok)return r
      try{
        const lista=await zJson(r.odpowiedz)
        wymagaj(Array.isArray(lista),502)
        await przyjmijOkno(pol,lista,od,doDnia)
        return r
      }catch(e){
        // Odmowa bramki One to nasz stan, a odpowiedź bez sensu to kłopot źródła.
        return {ok:false,status:0,nasz:{401:'rola',403:'rola',409:'proba',429:'zajety'}[e.kod]}
      }
    }
    const POWODY={rola:'Nie masz już roli zawodnika w tej organizacji.',proba:'Najpierw rozstrzygnij wpis próbny w One.',zajety:null,
      401:'intervals.icu odrzucił połączenie. Sprawdzimy jeszcze raz za godzinę.',403:'intervals.icu odmówił odczytu aktywności. Rozłącz zegarek i połącz go ponownie.',429:null}
    async function pracuj(konto){
      const pol=sql.polaczenie.get(konto),teraz=zegar()
      if(pol?.stan!=='czynne')return 'brak połączenia'
      if(!p.jestZawodnikiem(konto,pol.org)){
        zmien(konto,pol.od,{blad:POWODY.rola,nastepna:teraz+DOBA})
        return 'brak roli'
      }
      const zeton=kasa.otworz(pol.zeton,konto)
      // intervals.icu nie ma odświeżania tokenów, więc martwego nie trzymamy. Jedno 401 to jeszcze nie wyrok: awaria źródła
      // rozłączyłaby wszystkich naraz. Połączenie wygasa po drugiej odmowie, co najmniej godzinę po pierwszej.
      const wygas=()=>{zmien(konto,pol.od,{stan:'wygaslo',zeton:null,blad:'Połączenie wygasło. Połącz zegarek ponownie.'});return 'wygasło'}
      if(!zeton)return wygas()
      function przerwij(r){
        const powod=r.nasz??r.status
        if(powod===401&&pol.odmowa!==null&&teraz-pol.odmowa>=H)return wygas()
        zmien(konto,pol.od,{blad:Object.hasOwn(POWODY,powod)?POWODY[powod]:'intervals.icu chwilowo nie odpowiada. Spróbujemy ponownie.',
          nastepna:powod===429?Math.max(przerwaDo,teraz+15*MIN):teraz+({401:H,403:DOBA,rola:DOBA,proba:H}[powod]??PO_BLEDZIE),
          ...(powod===401?{odmowa:pol.odmowa??teraz}:{})})
        return powod===429?'przerwa':'błąd'
      }
      const jutro=dzien(teraz+DOBA),okno=dzien(teraz-DNI_OKNA*DOBA)
      let r=await pobierzOkno(pol,zeton,okno,jutro)
      if(!r.ok)return przerwij(r)
      // Historia sprzed okna: rok po roku, wstecz. Przerwana wraca od miejsca, do którego doszła.
      const granica=dzien(teraz-DNI_PELNY*DOBA)
      let od=pol.historia??okno
      while(od>granica){
        const starsze=dzien(Math.max(Date.parse(od+'T12:00Z')-365*DOBA,Date.parse(granica+'T12:00Z')))
        r=await pobierzOkno(pol,zeton,starsze,od)
        if(!r.ok)return przerwij(r)
        od=starsze
        if(!zmien(konto,pol.od,{historia:od}))return 'brak połączenia'
      }
      zmien(konto,pol.od,{ostatnio:teraz,nastepna:teraz+CO_ILE,odmowa:null,blad:null})
      return 'gotowe'
    }
    const naZegarek=wysylkaPlanu({klient:u.klient,klientDawny:u.klientDawny??null,db,terminy,p,zegar,dzien,zapytaj,zJson,api:u.adresy.api,polaczenie:konto=>sql.polaczenie.get(konto),zmien,transakcja,zeton:pol=>kasa.otworz(pol.zeton,pol.konto),przerwaDo:()=>przerwaDo,wstrzymany})
    naBlokade(naZegarek.wstrzymaj)
    // Jedna synchronizacja naraz. Druga prośba o tę samą osobę dołącza do trwającej. Plan ma własną pozycję w tej samej kolejce.
    const praca=new Map()
    let kolej=Promise.resolve()
    const wKolejce=(klucz,konto,robota,termin)=>{
      if(praca.has(klucz))return praca.get(klucz)
      const w=kolej.then(()=>koniec.signal.aborted?'zamykanie':robota(konto)).catch(e=>{
        if(!koniec.signal.aborted){
          zglos('intervals: '+(e.message||'błąd'))
          db.prepare('UPDATE intervals_polaczenia SET '+termin+'=? WHERE konto=?').run(zegar()+H,konto)
        }
        return 'błąd'
      }).finally(()=>praca.delete(klucz))
      kolej=w
      praca.set(klucz,w)
      return w
    }
    const synchronizuj=konto=>wKolejce(konto,konto,pracuj,'nastepna'),wyslijPlan=konto=>wKolejce('plan/'+konto,konto,naZegarek.wyslij,'plan_nastepna')
    async function odwolaj(){
      const teraz=zegar()
      for(const o of db.prepare('SELECT * FROM intervals_odwolania WHERE nastepna<=? ORDER BY nr').all(teraz)){
        const zeton=kasa.otworz(o.zeton,'odwolanie')
        if(zeton&&o.plan){
          const r=await usunIPotwierdz({zapytaj,zJson,api:u.adresy.api,konto:null,zeton,klient:u.klient,wpisy:JSON.parse(o.plan),od:dzien(teraz)})
          if(koniec.signal.aborted)return
          if(r.czysto||[401,403].includes(r.status)||o.od<=teraz-ODWOLANIE_DNI*DOBA)db.prepare('UPDATE intervals_odwolania SET plan=NULL WHERE nr=?').run(o.nr)
          else{
            db.prepare('UPDATE intervals_odwolania SET nastepna=? WHERE nr=?').run(r.status===429?Math.max(przerwaDo,teraz+15*MIN):teraz+H,o.nr)
            continue
          }
        }
        const r=zeton?await zapytaj(null,u.adresy.api+'/disconnect-app',{method:'DELETE',auth:'Bearer '+zeton}):{status:401}
        if(koniec.signal.aborted)return
        const stary=o.od<=teraz-ODWOLANIE_DNI*DOBA
        if(stary&&!r.ok&&r.status!==401)zglos('intervals: nie udało się odwołać dostępu przez '+ODWOLANIE_DNI+' dni')
        if(r.ok||r.status===401||stary)db.prepare('DELETE FROM intervals_odwolania WHERE nr=?').run(o.nr)
        else db.prepare('UPDATE intervals_odwolania SET nastepna=? WHERE nr=?').run(r.status===429?Math.max(przerwaDo,teraz+15*MIN):teraz+H,o.nr)
      }
    }
    function porzuc(konto){
      return transakcja(()=>{
        const bylo=!!sql.polaczenie.get(konto),nr=doOdwolania(db,kasa,konto,zegar())
        for(const t of ['intervals_polaczenia','intervals_aktywnosci','intervals_zgody','intervals_plan'])db.prepare(`DELETE FROM ${t} WHERE konto=?`).run(konto)
        return {bylo,nr}
      })
    }

    function osoba(sesja,rewizja){
      const k=p.kontekst(sesja)
      wymagaj(k.rola==='zawodnik',403)
      wymagaj(k.rewizja===rewizja,409)
      return k
    }
    // Różnice między dziennikiem a źródłem, o których decyduje osoba (Dyrektor, 31.12.2026). Usunięcie i przesunięcie u dostawcy niczego w One nie zmienia,
    // dopóki osoba nie wybierze. „Zostaw” pamiętamy przy tej zmianie, a następna zmiana u źródła jest nowym pytaniem.
    function roznice(k,m,wiersze){
      const biegi=importy.wpisyZrodla(m,'intervals'),wpisy=new Map(m.wpisy.filter(w=>w.dostawca==='intervals').map(w=>[w.id,w])),inne=aktywnosci.zeZrodla(k.org,k.konto),l=[]
      for(const w of wiersze){
        const zostawione=w.stan==='kolizja'?[]:w.kolizje?.zostaw??[],bieg=biegi.get(w.id),b=bieg?.aktywny&&wpisy.get(bieg.id),a=inne.get(w.id)
        const dodaj=(uwaga,rodzaj,jest,zrodlo,ruch)=>zostawione.includes(uwaga)||l.push({w,uwaga,jest,zrodlo,ruch,
          znak:skrot(JSON.stringify([w.podpis,w.brak,w.stan,uwaga,jest])).slice(0,24)})
        const d=w.dane,zrodlo=w.brak!==null?null:{dzien:w.dzien,utc:d.utc,strefa:d.strefa,rodzaj:d.nazwa,metry:d.metry??null,czas:d.czas??null,ruch:d.ruch??null}
        if(b){
          const jest={dzien:b.dzien,utc:b.utc,strefa:b.strefa,rodzaj:'Bieg',metry:b.metry,czas:b.czas,ruch:b.ruch}
          if(w.brak!==null)dodaj('zniknęła u źródła','bieg',jest,null,'usun')
          else if(w.stan==='inny rodzaj')dodaj(w.stan,'bieg',jest,zrodlo,'usun')
          else if(w.stan==='inny start')dodaj(w.stan,'bieg',jest,zrodlo,'start')
          else if(w.stan==='poprawka człowieka')dodaj(w.stan,'bieg',jest,zrodlo,'pomiar')
        }
        if(a){
          const jest={dzien:a.dzien,rodzaj:a.rodzaj,metry:a.metry,czas:a.czas,wersja:a.wersja},rodzaj=zZegarka(d.nazwa)
          if(w.brak!==null)dodaj(b?'aktywność zniknęła':'zniknęła u źródła','inna',jest,null,'usunAktywnosc')
          else if(d.rodzaj==='bieg'){if(w.stan!=='kolizja')dodaj('teraz bieg','inna',jest,zrodlo,'usunAktywnosc')}
          else if(d.rodzaj==='inna'&&d.czas>0){
            const nowa={rodzaj:rodzaj??a.rodzaj,dzien:w.dzien,czas:d.czas}
            nowa.metry=AKTYWNOSCI[nowa.rodzaj].metry?d.metry||null:null
            if(!a.znane.has(aktywnosci.odcisk(nowa)))dodaj('inne dane','inna',jest,{...zrodlo,...nowa},'aktywnosc')
          }
        }
      }
      return l
    }
    function stan(sesja,k){
      const pol=sql.polaczenie.get(k.konto),tu=pol?.org===k.org
      const wiersze=tu?sql.znane.all(k.org,k.konto).map(w=>({...w,dane:JSON.parse(w.dane),kolizje:w.kolizje&&JSON.parse(w.kolizje)})):[]
      const dziennik=tu?p.wykonaj(sesja,'porownaj',{}):null
      const ile=s=>wiersze.filter(w=>s.includes(w.stan)).length
      const pokaz=w=>({id:w.id,dzien:w.dzien,rodzaj:w.dane.nazwa,metry:w.dane.metry??null,czas:w.dane.czas??null,ruch:w.dane.ruch??null,urzadzenie:podpisUrzadzenia(w.dane)})
      const nowsze=l=>l.sort((a,b)=>b.dzien.localeCompare(a.dzien)).slice(0,20)
      return {wlaczone:true,ujawnienie:UJAWNIENIE,trwa:praca.has(k.konto),
        polaczenie:pol?{stan:pol.stan,tu,od:pol.od,ostatnio:pol.ostatnio,blad:pol.blad,przerwaDo:przerwaDo>zegar()?przerwaDo:null,
          historia:pol.historia!==null&&pol.historia<=dzien(zegar()-(DNI_PELNY-2)*DOBA)}:null,
        plan:naZegarek.stan(pol?.stan==='czynne'?pol:null),
        dziennik:dziennik?.wersja??null,
        liczby:{wDzienniku:ile(['zapisana','poprawka człowieka','inny start']),inne:ile(['inna']),bezSzczegolow:ile(['bez szczegółów'])},
        czekaja:nowsze(wiersze.filter(w=>w.stan==='kolizja')).map(w=>({...pokaz(w),...(w.brak!==null?{znikla:true}:{}),kolizje:w.kolizje,podpowiedz:importy.podpowiedz(p,sesja,{...doBramki(w.dane),dostawca:'intervals'},w.kolizje)})),
        uwagi:dziennik?roznice(k,dziennik,wiersze).sort((a,b)=>b.jest.dzien.localeCompare(a.jest.dzien)).slice(0,20).map(({w,uwaga,jest:{wersja,...jest},zrodlo,znak})=>({...pokaz(w),uwaga,jest,zrodlo,znak})):[],
        ostatnie:nowsze(wiersze.filter(w=>['zapisana','inna','bez szczegółów'].includes(w.stan))).map(w=>({...pokaz(w),stan:w.stan}))}
    }
    function polacz(k,q,zakres=ZAKRES,info=UJAWNIENIE){
      wymagaj(q.ujawnienie===info.wersja,409,'Informacja o danych zmieniła się. Przeczytaj ją ponownie.')
      if(info===UJAWNIENIE)wymagaj(sql.polaczenie.get(k.konto)?.stan!=='czynne',409,'Zegarek jest już połączony')
      const znak=randomBytes(32).toString('base64url'),teraz=zegar()
      transakcja(()=>{
        db.prepare('DELETE FROM intervals_zgody WHERE konto=? OR wygasa<=?').run(k.konto,teraz)
        db.prepare('INSERT INTO intervals_zgody VALUES(?,?,?,?,?)').run(skrot(znak),k.konto,k.org,q.ujawnienie,teraz+10*MIN)
      })
      const a=new URL(u.adresy.zgoda)
      a.search=new URLSearchParams({client_id:u.klient,redirect_uri:u.powrot,scope:zakres,state:znak})
      return {adres:a.href}
    }
    async function powrot(k,q,nadal){
      wymagaj([q.kod,q.stan].every(x=>typeof x==='string'&&x.length>0&&x.length<=512),400)
      // Znak jest jednorazowy: znika, zanim sprawdzimy resztę. Kod przyniesiony do cudzej sesji nie zadziała.
      const z=db.prepare('DELETE FROM intervals_zgody WHERE stan=? RETURNING konto,org,ujawnienie,wygasa').get(skrot(q.stan))
      wymagaj(z&&z.wygasa>zegar()&&z.konto===k.konto&&z.org===k.org,409,'Łączenie wygasło. Zacznij od nowa.')
      const r=await zapytaj(k.konto,u.adresy.zeton,{method:'POST',naglowki:{'content-type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({client_id:u.klient,client_secret:u.sekret,code:q.kod}).toString()})
      wymagaj(r.ok,r.status===429?429:502,'intervals.icu nie potwierdził połączenia')
      const o=await zJson(r.odpowiedz),atleta=numerAtlety(o?.athlete?.id)
      wymagaj(typeof o?.access_token==='string'&&o.access_token.length>0&&atleta,502,'intervals.icu nie potwierdził połączenia')
      // Brak pola scope traktujemy jak w produkcji: ufamy żądaniu. Pierwsze pobranie i tak pokaże prawdę.
      const zakresy=String(o.scope??ZAKRES).toUpperCase()
      nadal()
      // Przed zapisem: tego samego konta intervals.icu nie można podpiąć do dwóch osób. Nowego tokenu wtedy nie odwołujemy,
      // bo odwołanie dotyczy całej aplikacji i odcięłoby osobę, która połączyła się pierwsza.
      const inny=sql.poAtlecie.get(atleta)
      wymagaj(!inny||inny.konto===k.konto,409,'To konto intervals.icu jest już połączone z inną osobą')
      const teraz=zegar()
      // Zgoda na plan dokłada się do czynnego połączenia tego samego konta. Bez zaznaczonego kalendarza wszystko zostaje po staremu.
      if(z.ujawnienie===UJAWNIENIE_PLANU.wersja){
        const pol=sql.polaczenie.get(k.konto)
        wymagaj(pol?.stan==='czynne'&&pol.org===k.org,409,'Najpierw połącz zegarek')
        wymagaj(pol.atleta===atleta,409,'To inne konto intervals.icu niż połączony zegarek')
        wymagaj(zakresy.includes(ZAKRES_PLANU)&&/ACTIVITY:(READ|WRITE)/.test(zakresy),403,'Zaznacz w intervals.icu zgodę na kalendarz i aktywności')
        zmien(k.konto,pol.od,{zeton:kasa.zamknij(o.access_token,k.konto),zakres:zakresy,odmowa:null})
        return wlaczPlan(sql.polaczenie.get(k.konto))
      }
      transakcja(()=>{
        if(!/ACTIVITY:(READ|WRITE)/.test(zakresy))db.prepare('INSERT INTO intervals_odwolania(zeton,od,nastepna) VALUES(?,?,?)').run(kasa.zamknij(o.access_token,'odwolanie'),teraz,teraz)
        else db.prepare(`INSERT INTO intervals_polaczenia(konto,org,atleta,zeton,stan,ujawnienie,od,nastepna,zakres) VALUES(?,?,?,?,'czynne',?,?,?,?)
          ON CONFLICT(konto) DO UPDATE SET org=excluded.org,atleta=excluded.atleta,zeton=excluded.zeton,stan='czynne',ujawnienie=excluded.ujawnienie,
          od=excluded.od,nastepna=excluded.nastepna,zakres=excluded.zakres,ostatnio=NULL,historia=NULL,odmowa=NULL,blad=NULL,plan=NULL,plan_blad=NULL,plan_odcisk=NULL`)
          .run(k.konto,k.org,atleta,kasa.zamknij(o.access_token,k.konto),z.ujawnienie,teraz,teraz,zakresy)
        db.prepare('DELETE FROM intervals_aktywnosci WHERE konto=? AND org<>?').run(k.konto,k.org)
      })
      wymagaj(/ACTIVITY:(READ|WRITE)/.test(zakresy),403,'Zaznacz w intervals.icu zgodę na odczyt aktywności')
      void synchronizuj(k.konto)
      return {polaczone:true}
    }
    function wlaczPlan(pol){
      zmien(pol.konto,pol.od,{plan:UJAWNIENIE_PLANU.wersja,plan_od:zegar(),plan_blad:null,plan_odcisk:null,plan_przejecie:null})
      void wyslijPlan(pol.konto)
      return {planWlaczony:true}
    }
    async function polecenie(sesja,rewizja,q){
      const k=osoba(sesja,rewizja),pola={stan:'',polacz:'ujawnienie',powrot:'kod stan',synchronizuj:'',historia:'',przelacz:'',odlacz:'',rozstrzygnij:'id wybor dziennik',zmiana:'id uwaga wybor znak dziennik',planWlacz:'ujawnienie',planPonow:'',planZdejmij:'',planWznow:'odcisk',planWylacz:''}
      wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&Object.hasOwn(pola,q.typ)&&
        Object.keys(q).filter(x=>x!=='typ').sort().join(' ')===pola[q.typ].split(' ').filter(Boolean).sort().join(' '))
      const pol=sql.polaczenie.get(k.konto)
      switch(q.typ){
        case 'stan':return stan(sesja,k)
        case 'polacz':return polacz(k,q)
        case 'powrot':return powrot(k,q,()=>osoba(sesja,rewizja))
        case 'synchronizuj':
          wymagaj(pol?.stan==='czynne'&&pol.org===k.org,409,'Zegarek nie jest połączony')
          wymagaj(wolno(k.konto),429)
          void synchronizuj(k.konto)
          return {trwa:true}
        // Stare treningi dodane do intervals.icu później nie mieszczą się w oknie 90 dni. Tu osoba prosi o całość jeszcze raz.
        case 'historia':
          wymagaj(pol?.stan==='czynne'&&pol.org===k.org,409,'Zegarek nie jest połączony')
          wymagaj(wolno(k.konto),429)
          await praca.get(k.konto)
          osoba(sesja,rewizja)
          zmien(k.konto,pol.od,{historia:null})
          void synchronizuj(k.konto)
          return {trwa:true}
        // Zegarek zasila dziennik jednej organizacji. Zmiana pobiera historię od nowa, wpisy w poprzedniej zostają.
        case 'przelacz':
          wymagaj(pol?.stan==='czynne'&&pol.org!==k.org,409)
          await praca.get(k.konto)
          osoba(sesja,rewizja)
          wymagaj(db.prepare('UPDATE intervals_polaczenia SET org=?,od=?,historia=NULL,ostatnio=NULL,nastepna=?,odmowa=NULL,blad=NULL WHERE konto=? AND od=?')
            .run(k.org,Math.max(zegar(),pol.od+1),zegar(),k.konto,pol.od).changes===1,409)
          db.prepare('DELETE FROM intervals_aktywnosci WHERE konto=? AND org<>?').run(k.konto,k.org)
          void synchronizuj(k.konto)
          return {trwa:true}
        // Prawo do kalendarza osoba daje w intervals.icu raz. Kto je już dał, włącza wysyłanie od ręki.
        case 'planWlacz':
          wymagaj(pol?.stan==='czynne'&&pol.org===k.org,409,'Najpierw połącz zegarek')
          wymagaj(!pol.plan,409,'Plan już trafia na zegarek')
          if(!(pol.zakres??'').includes(ZAKRES_PLANU))return polacz(k,q,ZAKRES+','+ZAKRES_PLANU,UJAWNIENIE_PLANU)
          wymagaj(q.ujawnienie===UJAWNIENIE_PLANU.wersja,409,'Informacja o danych zmieniła się. Przeczytaj ją ponownie.')
          return wlaczPlan(pol)
        // Trening, który wymaga sprawdzenia, wysyła jeszcze raz tylko osoba. Zastępuje to, co stoi w kalendarzu pod naszym numerem.
        case 'planPonow':{
          wymagaj(pol?.stan==='czynne'&&pol.plan&&pol.org===k.org,409,'Plan nie trafia na zegarek')
          await praca.get('plan/'+k.konto)
          osoba(sesja,rewizja)
          wymagaj(!wstrzymanie(sql.polaczenie.get(k.konto)),409,'Wysyłka planu jest wstrzymana')
          wymagaj(naZegarek.ponow(k.konto),409,'Nie ma treningów do ponownego wysłania')
          zmien(k.konto,pol.od,{plan_blad:null,plan_odcisk:null})
          await wyslijPlan(k.konto)
          return {ponowiono:true}
        }
        // Wysyłka stoi po alarmie. Osoba może zdjąć z kalendarza to, co wyszło wcześniej, a po wyjaśnieniu sprawy wznowić wysyłkę planu, który przed chwilą przejrzała.
        case 'planZdejmij':{
          wymagaj(pol?.stan==='czynne'&&pol.plan&&wstrzymanie(pol)&&pol.org===k.org,409,'Wysyłka planu nie jest wstrzymana')
          await praca.get('plan/'+k.konto)
          osoba(sesja,rewizja)
          naZegarek.wstrzymaj(k.konto,'zdejmij')
          zmien(k.konto,pol.od,{plan_blad:null})
          await wyslijPlan(k.konto)
          const uwaga=sql.polaczenie.get(k.konto)?.plan_blad
          return {zdjete:!uwaga,...(uwaga?{uwaga}:{})}
        }
        case 'planWznow':{
          wymagaj(pol?.stan==='czynne'&&pol.plan&&wstrzymanie(pol)&&pol.org===k.org,409,'Wysyłka planu nie jest wstrzymana')
          await praca.get('plan/'+k.konto)
          osoba(sesja,rewizja)
          const odmowa=naZegarek.wznow(k.konto,q.odcisk)
          wymagaj(odmowa!=='blokada',409,'Najpierw wyjaśnij sprawę w „Pomoc i bezpieczeństwo”.')
          wymagaj(!odmowa,409,'Plan zmienił się w międzyczasie. Przejrzyj go jeszcze raz.')
          await wyslijPlan(k.konto)
          return {wznowiono:true}
        }
        case 'planWylacz':{
          wymagaj(pol?.stan==='czynne'&&pol.plan,409,'Plan nie trafia na zegarek')
          await praca.get('plan/'+k.konto)
          osoba(sesja,rewizja)
          zmien(k.konto,pol.od,{plan:null,plan_blad:null,plan_odcisk:null})
          await wyslijPlan(k.konto)
          const uwaga=sql.polaczenie.get(k.konto)?.plan_blad
          return {planWlaczony:false,usuniete:!uwaga,...(uwaga?{uwaga}:{})}
        }
        case 'odlacz':{
          const {bylo,nr}=porzuc(k.konto)
          wymagaj(bylo,409,'Zegarek nie jest połączony')
          // Trening, który jest właśnie w drodze, musi dojść, zanim posprzątamy kalendarz.
          await praca.get('plan/'+k.konto)
          await odwolaj()
          return {odlaczone:true,odwolane:nr===null||!db.prepare('SELECT 1 FROM intervals_odwolania WHERE nr=?').get(nr)}
        }
        case 'rozstrzygnij':{
          const w=db.prepare("SELECT dane FROM intervals_aktywnosci WHERE org=? AND konto=? AND id=? AND stan='kolizja'").get(k.org,k.konto,String(q.id))
          wymagaj(w&&['osobny','duplikat','nowy'].includes(q.wybor)&&Number.isSafeInteger(q.dziennik),409)
          const r=JSON.parse(w.dane)
          const [wynik]=importy.zrodlo(p,sesja,'intervals',[{...doBramki(r),decyzja:{wybor:q.wybor,dziennik:q.dziennik}}],([x])=>
            sql.zapisz.run(k.org,k.konto,r.id,x.stan,podpis(r),r.dzien,JSON.stringify(r),x.kolizje?JSON.stringify(x.kolizje):null))
          poZapisie(p.kontekst(sesja))
          return {stan:wynik.stan}
        }
        // Osoba zobaczyła różnicę i wybrała: „zrodlo” przyjmuje zmianę, „zostaw” zostawia dziennik bez zmian. znak mówi, którą różnicę widziała.
        case 'zmiana':{
          wymagaj(['zrodlo','zostaw'].includes(q.wybor)&&[q.id,q.uwaga,q.znak].every(x=>typeof x==='string')&&Number.isSafeInteger(q.dziennik))
          await praca.get(k.konto)
          osoba(sesja,rewizja)
          const wiersz=sql.znane.all(k.org,k.konto).find(w=>w.id===q.id),m=p.wykonaj(sesja,'porownaj',{})
          const w=wiersz&&{...wiersz,dane:JSON.parse(wiersz.dane),kolizje:wiersz.kolizje&&JSON.parse(wiersz.kolizje)}
          const r=w&&roznice(k,m,[w]).find(x=>x.uwaga===q.uwaga)
          wymagaj(r&&r.znak===q.znak&&m.wersja===q.dziennik,409,'Dziennik albo dane z zegarka zmieniły się w międzyczasie. Sprawdź jeszcze raz.')
          const zapamietaj=(stan,...uwagi)=>{
            const {changes}=db.prepare('UPDATE intervals_aktywnosci SET stan=?,kolizje=? WHERE org=? AND konto=? AND id=? AND podpis=? AND brak IS ?')
              .run(stan,uwagi.length?JSON.stringify({zostaw:uwagi}):null,k.org,k.konto,w.id,w.podpis,w.brak)
            wymagaj(changes===1,409)
          }
          const dotad=w.stan==='kolizja'?[]:w.kolizje?.zostaw??[]
          if(q.wybor==='zostaw'){
            wymagaj(w.stan!=='kolizja',409)
            transakcja(()=>zapamietaj(w.stan,...dotad,q.uwaga))
            return {wybor:q.wybor}
          }
          if(r.ruch==='usunAktywnosc'||r.ruch==='aktywnosc')
            aktywnosci.zmianaZrodla(p,sesja,{zegarek:w.id,wersja:r.jest.wersja,w:r.ruch==='aktywnosc'?r.zrodlo:null})
          else{
            // Trening, który u źródła przestał być biegiem, wraca jako propozycja w innych aktywnościach. Usunięty i przyjęty nie mają już o co pytać.
            importy.zmianaZrodla(p,sesja,'intervals',{id:w.id,co:r.ruch,dziennik:q.dziennik,pomiar:r.ruch==='usun'?null:doBramki(w.dane)},({reczne})=>
              zapamietaj(r.ruch==='usun'?q.uwaga==='inny rodzaj'?'inna':'ukryta':reczne?'poprawka człowieka':'zapisana',...(reczne?['poprawka człowieka']:[])))
          }
          poZapisie(p.kontekst(sesja))
          return {wybor:q.wybor}
        }
      }
    }
    // Treść powiadomienia nie jest źródłem danych. Wyciek sekretu nie pozwala wpisać komuś treningu, a powtórka nic nie zmienia.
    function powiadomienie(tresc){
      wymagaj(u.sekretWebhooka&&typeof tresc?.secret==='string'&&rowne(tresc.secret,u.sekretWebhooka),401)
      const teraz=zegar(),konta=new Set()
      for(const z of (Array.isArray(tresc.events)?tresc.events:[]).slice(0,100)){
        const atleta=numerAtlety(z?.athlete_id)
        const konto=atleta&&String(z.type).startsWith('ACTIVITY_')?sql.poAtlecie.get(atleta)?.konto:null
        if(konto)konta.add(konto)
      }
      // Seria powiadomień to jedno pobranie za chwilę, a następne najwcześniej po dziesięciu minutach. Inaczej zjadłaby limit osoby.
      for(const konto of konta)db.prepare("UPDATE intervals_polaczenia SET nastepna=MIN(nastepna,MAX(?,COALESCE(ostatnio,0)+?)) WHERE konto=? AND stan='czynne'").run(teraz+PO_WEBHOOKU,10*MIN,konto)
      return {przyjete:konta.size}
    }
    // Wywołuje gospodarz co minutę. Najpierw odwołania, potem osoby, którym minął czas.
    async function tura(){
      if(koniec.signal.aborted)return 0
      db.prepare('DELETE FROM intervals_zgody WHERE wygasa<=?').run(zegar())
      for(const [klucz,w] of [...praca])if(klucz.startsWith('plan/'))await w
      await odwolaj()
      if(zegar()<Math.max(przerwaDo,oszczednieDo))return 0
      const lista=db.prepare("SELECT konto FROM intervals_polaczenia WHERE stan='czynne' AND nastepna<=? ORDER BY nastepna").all(zegar())
      for(const {konto} of lista)await synchronizuj(konto)
      for(const konto of naZegarek.czekaja()){
        if(zegar()<Math.max(przerwaDo,oszczednieDo))break
        await wyslijPlan(konto)
      }
      return lista.length
    }
    // Ile różnic i pytań czeka na osobę. Własna poprawka, która różni się od zegarka, jest tylko informacją.
    function czeka(sesja){
      const k=p.kontekst(sesja),pol=k.rola==='zawodnik'?sql.polaczenie.get(k.konto):null
      if(pol?.org!==k.org)return 0
      const wiersze=sql.znane.all(k.org,k.konto).filter(w=>w.stan!=='zapisana'||w.brak!==null).map(w=>({...w,dane:JSON.parse(w.dane),kolizje:w.kolizje&&JSON.parse(w.kolizje)}))
      return wiersze.length?wiersze.filter(w=>w.stan==='kolizja').length+roznice(k,p.wykonaj(sesja,'porownaj',{}),wiersze).filter(r=>r.uwaga!=='poprawka człowieka').length:0
    }
    return {polecenie,powiadomienie,czeka,tura,synchronizuj,wyslijPlan,
      zaleglosci:()=>({odwolania:db.prepare('SELECT COUNT(*) AS n FROM intervals_odwolania').get().n,wygasle:db.prepare("SELECT COUNT(*) AS n FROM intervals_polaczenia WHERE stan='wygaslo'").get().n}),
      gotowe:async()=>{while(praca.size)await Promise.all(praca.values())},
      async zatrzymaj(){koniec.abort();await kolej}}
  }
}
