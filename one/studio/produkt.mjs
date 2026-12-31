// Studio OS jako produkt: marka obiektu, funkcje w pakiecie, start krok po kroku i panel platformy.
// Niczego się tu nie sprzedaje i nie nalicza. Operator widzi liczby organizacji, nigdy osoby.
import {inflateSync} from 'node:zlib'
import {wymagaj,pola,tekst,zListy} from './wspolne.mjs'

export const FUNKCJE=Object.freeze({multi:'Wiele lokalizacji',raporty:'Centrum właściciela',urzadzenia:'Inteligentne studio',zywe:'Zajęcia na żywo',opieka:'Opieka i podpowiedzi',marka:'Własna marka i logo',kasa:'Oferta i rozrachunki',bramka:'Inteligentna recepcja',relacje:'Relacje z klientami',serwis:'Serwis sprzętu',srodowisko:'Czujniki obiektu',arena:'Studio Arena',sila:'Trening siłowy i Smart Mirror',wieslaw:'Wiesław w klubie'})
// Funkcje modułu studio-os-silownia (moduly.mjs). Gdy moduł jest zamknięty, nie widać ich w pakiecie.
export const NOWE=['kasa','bramka','relacje','serwis','srodowisko','arena','sila','wieslaw']
export const PAKIETY=Object.freeze([
  {id:'start',nazwa:'Studio OS Start',funkcje:['raporty']},
  {id:'pelny',nazwa:'Studio OS Pełny',funkcje:Object.keys(FUNKCJE)}
])
// Propozycja czterech wariantów do oceny Dyrektora. Bez cen i bez sprzedaży. Każdy następny zawiera poprzedni.
const W_START=['raporty','relacje','opieka'],W_PRO=[...W_START,'kasa','bramka','serwis','zywe','marka','sila','multi'],W_SMART=[...W_PRO,'urzadzenia','srodowisko','arena','wieslaw']
export const PAKIETY_CHMURY=Object.freeze([
  {id:'studio-start',nazwa:'Studio Start',funkcje:W_START},
  {id:'studio-pro',nazwa:'Studio Pro',funkcje:W_PRO},
  {id:'studio-smart',nazwa:'Studio Smart',funkcje:W_SMART},
  {id:'studio-enterprise',nazwa:'Studio Enterprise',funkcje:Object.keys(FUNKCJE)}
])
const DAWNE=['trainer','studio','gym','smart','arena','enterprise']
export const SZABLONY=Object.freeze({
  biegowe:{nazwa:'Studio biegowe',stanowiska:[['Bieżnia 1','bieznia'],['Bieżnia 2','bieznia'],['Rower 1','rower'],['Smart Mirror','lustro']],oferta:[['Karnet miesięczny','czasowy',30,null,'wszystko'],['Osiem wejść','wejsciowy',60,8,'grupowe'],['Trening z trenerem ×4','pakiet',60,4,'indywidualne']]},
  silownia:{nazwa:'Siłownia',stanowiska:[['Bieżnia 1','bieznia'],['Bieżnia 2','bieznia'],['Orbitrek 1','orbitrek'],['Rower 1','rower'],['Rower 2','rower'],['Brama z linkami','sila'],['Klatka do przysiadów','sila']],oferta:[['Open miesięczny','czasowy',30,null,'wszystko'],['Dziesięć wejść na salę','wejsciowy',90,10,'sala'],['Trening personalny ×8','pakiet',90,8,'indywidualne']]},
  kameralne:{nazwa:'Studio kameralne',stanowiska:[['Mata 1','mata'],['Mata 2','mata'],['Mata 3','mata'],['Mata 4','mata']],oferta:[['Karnet na zajęcia','czasowy',30,null,'grupowe'],['Cztery wejścia','wejsciowy',45,4,'grupowe']]}
})
const jasnosc=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
export const kontrast=(a,b)=>{const [x,y]=[jasnosc(a),jasnosc(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const CRC=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
const crc=b=>{let c=0xffffffff;for(const x of b)c=CRC[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
// Logo: tylko PNG do 512×512. Zostają same piksele. Opisy, daty, miejsce zdjęcia i wszystko po końcu pliku znika.
export function czystyPng(b){
  wymagaj(b.length<=200000&&b.length>60&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),415,'Logo musi być plikiem PNG do 200 kB.')
  const czesci=[b.subarray(0,8)],dane=[]
  let i=8,glowa=null,koniec=false
  while(i+12<=b.length&&!koniec){
    const n=b.readUInt32BE(i),typ=b.toString('latin1',i+4,i+8)
    wymagaj(i+12+n<=b.length&&crc(b.subarray(i+4,i+8+n))===b.readUInt32BE(i+8+n),415)
    const cialo=b.subarray(i+8,i+8+n)
    if(!glowa){
      wymagaj(typ==='IHDR'&&n===13,415)
      glowa={w:cialo.readUInt32BE(0),h:cialo.readUInt32BE(4),bity:cialo[8],barwy:cialo[9],przeplot:cialo[12]}
      wymagaj(glowa.w>=16&&glowa.h>=16&&glowa.w<=512&&glowa.h<=512&&glowa.bity===8&&[2,3,6,0,4].includes(glowa.barwy)&&glowa.przeplot===0,415,'Logo może mieć od 16 do 512 pikseli.')
    }
    if(['IHDR','PLTE','tRNS','IDAT','IEND'].includes(typ))czesci.push(b.subarray(i,i+12+n))
    if(typ==='IDAT')dane.push(cialo)
    koniec=typ==='IEND'
    i+=12+n
  }
  wymagaj(glowa&&koniec&&dane.length,415)
  const wiersz=1+glowa.w*{0:1,2:3,3:1,4:2,6:4}[glowa.barwy]
  let piksele
  try{piksele=inflateSync(Buffer.concat(dane),{maxOutputLength:wiersz*glowa.h})}catch{wymagaj(false,415)}
  wymagaj(piksele.length===wiersz*glowa.h,415)
  return Buffer.concat(czesci)
}
export function produktStudia(db,{zegar,obiekt,karnety,dziennik}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_marka(org TEXT PRIMARY KEY,kolor TEXT NOT NULL,powitanie TEXT NOT NULL,haslo TEXT NOT NULL,logo BLOB,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_pakiety(id TEXT PRIMARY KEY,nazwa TEXT NOT NULL,funkcje TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_organizacje(org TEXT PRIMARY KEY,pakiet TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT`)
  for(const p of PAKIETY)db.prepare('INSERT OR IGNORE INTO studio_pakiety VALUES(?,?,?,1)').run(p.id,p.nazwa,JSON.stringify(p.funkcje))
  // Pełny pakiet, którego operator nie zmieniał, dostaje też funkcje dodane w nowszym wydaniu.
  db.prepare("UPDATE studio_pakiety SET funkcje=? WHERE id='pelny' AND wersja=1").run(JSON.stringify(Object.keys(FUNKCJE)))
  const straz={otwarte:false,pomocnik:true},widoczne=()=>Object.fromEntries(Object.entries(FUNKCJE).filter(([f])=>(straz.otwarte||!NOWE.includes(f))&&(straz.pomocnik||f!=='wieslaw')))
  const marka=db.prepare('SELECT * FROM studio_marka WHERE org=?'),pakiet=db.prepare('SELECT * FROM studio_pakiety WHERE id=?'),org=db.prepare('SELECT * FROM studio_organizacje WHERE org=?')
  // Nowa organizacja próbuje wszystkiego. Operator może ją przenieść do węższego pakietu.
  const pakietOrg=id=>pakiet.get(org.get(id)?.pakiet??'pelny')??pakiet.get('pelny')
  const funkcje=id=>JSON.parse(pakietOrg(id).funkcje).filter(f=>f in widoczne())
  const markaOne=id=>{const m=marka.get(id);return m?{kolor:m.kolor,powitanie:m.powitanie}:{}}
  const widokMarki=k=>{const m=marka.get(k.org);return {nazwa:k.nazwa,kolor:m?.kolor??k.port.marka.kolor,powitanie:m?.powitanie??k.port.marka.powitanie,haslo:m?.haslo??'',logo:m?.logo?'data:image/png;base64,'+Buffer.from(m.logo).toString('base64'):null,wersja:m?.wersja??0}}
  function zapisz(k,z){
    const m=marka.get(k.org),w={kolor:k.port.marka.kolor,powitanie:k.port.marka.powitanie,haslo:'',logo:null,...m,...z}
    db.prepare('INSERT OR REPLACE INTO studio_marka VALUES(?,?,?,?,?,?)').run(k.org,w.kolor,w.powitanie,w.haslo,w.logo,(m?.wersja??0)+1)
    dziennik(k,'marka','')
    k.zmiana()
  }
  function kroki(k){
    const m=marka.get(k.org),o=karnety.produkty(k.org).filter(x=>x.aktywny),konta=k.port.konta()
    return [
      ...(k.port.moduly.includes('marka')&&k.ma('marka')?[['marka','Kolor i powitanie',!!m,'Marka']]:[]),
      ['lokalizacja','Adres i godziny otwarcia',obiekt.lokalizacje(k.org).some(l=>l.adres),'Obiekt'],
      ['stanowiska','Stanowiska w sali',obiekt.stanowiska(k.org).some(s=>!s.wycofane),'Obiekt'],
      ['oferta','Pierwszy karnet w ofercie',!!o.length,'Karnety'],
      ['zajecia','Pierwsze zajęcia w kalendarzu',k.port.zajecia().some(z=>z.data),'Kalendarz'],
      ['zespol','Ktoś jeszcze w zespole',konta.some(x=>x.konto!==k.konto&&x.role.some(r=>['pracownik','trener','administrator'].includes(r))),'Zespół'],
      ['klienci','Pierwszy klient',!!k.port.klienci().length,'Klienci']
    ].map(([id,nazwa,gotowe,ekran])=>({id,nazwa,gotowe,ekran}))
  }
  const operator=k=>k.port.organizacje()
  const polecenia={
    marka:['WMRATZ',null,(k,q)=>{pola(q);return widokMarki(k)}],
    zapiszMarke:['WA','marka',(k,q)=>{
      pola(q,'kolor powitanie haslo wersja')
      wymagaj(k.port.moduly.includes('marka'),403,'Własną markę obejmuje pakiet Studio Premium.')
      wymagaj(q.wersja===(marka.get(k.org)?.wersja??0),409)
      wymagaj(typeof q.kolor==='string'&&/^#[a-f0-9]{6}$/i.test(q.kolor))
      wymagaj(kontrast(q.kolor.toLowerCase(),'#07070a')>=3,400,'Ten kolor ginie na ciemnym tle. Wybierz jaśniejszy.')
      wymagaj(typeof q.powitanie==='string'&&/^[\p{L}0-9 .,!?]{1,60}$/u.test(q.powitanie))
      zapisz(k,{kolor:q.kolor.toLowerCase(),powitanie:q.powitanie,haslo:tekst(q.haslo,80,0)})
      return widokMarki(k)
    }],
    logo:['WA','marka',(k,q)=>{
      pola(q,'png')
      wymagaj(k.port.moduly.includes('marka'),403,'Własną markę obejmuje pakiet Studio Premium.')
      wymagaj(q.png===null||typeof q.png==='string'&&q.png.length<=270000&&/^[A-Za-z0-9+/]+={0,2}$/.test(q.png),415)
      zapisz(k,{logo:q.png===null?null:czystyPng(Buffer.from(q.png,'base64'))})
      return widokMarki(k)
    }],
    start:['W',null,(k,q)=>{pola(q);return {kroki:kroki(k),szablony:Object.entries(SZABLONY).map(([id,s])=>({id,nazwa:s.nazwa,stanowiska:s.stanowiska.map(x=>x[0]),oferta:s.oferta.map(x=>x[0])}))}}],
    // Szablon tylko dokłada to, czego jeszcze nie ma. Niczego nie zmienia i nie usuwa.
    szablon:['W',null,(k,q)=>{
      pola(q,'id lokalizacja')
      const s=SZABLONY[zListy(q.id,Object.keys(SZABLONY))],l=obiekt.moja(k,q.lokalizacja),sala=obiekt.sale(k.org).find(x=>x.lokalizacja===l.id&&!x.zamknieta)
      wymagaj(sala&&!l.zamknieta,409,'Najpierw dodaj salę.')
      let dodano=0
      for(const [nazwa,rodzaj] of s.stanowiska)if(!obiekt.stanowiska(k.org).some(x=>x.nazwa===nazwa&&x.lokalizacja===l.id&&!x.wycofane)){obiekt.polecenia.stanowisko[2](k,{sala:sala.id,nazwa,rodzaj});dodano++}
      for(const [nazwa,typ,dni,wejscia,obejmuje] of s.oferta)if(!karnety.produkty(k.org).some(x=>x.nazwa===nazwa&&x.aktywny)){karnety.polecenia.produkt[2](k,{nazwa,rodzaj:typ,dni,...(wejscia===null?{}:{wejscia}),obejmuje});dodano++}
      return {dodano}
    }],
    funkcje:['WMRATZ',null,(k,q)=>{pola(q);const p=pakietOrg(k.org),f=JSON.parse(p.funkcje);return {pakiet:p.nazwa,funkcje:Object.entries(widoczne()).map(([id,nazwa])=>({id,nazwa,wlaczona:f.includes(id)&&(id!=='marka'||k.port.moduly.includes('marka'))}))}}],
    platforma:['O',null,(k,q)=>{
      pola(q)
      return {funkcje:widoczne(),pakiety:db.prepare('SELECT * FROM studio_pakiety ORDER BY rowid').all().map(p=>({...p,funkcje:JSON.parse(p.funkcje).filter(f=>f in widoczne())})),
        organizacje:operator(k).map(o=>({id:o.id,nazwa:o.nazwa,pakietOne:o.pakiet,modulStudio:o.moduly.includes('studio'),pakiet:pakietOrg(o.id).id,wersja:org.get(o.id)?.wersja??0,uzywa:obiekt.lokalizacje(o.id).length>0,zuzycie:o.zuzycie,limity:o.limity}))}
    }],
    pakietFunkcji:['O',null,(k,q)=>{
      pola(q,'nazwa funkcje','id wersja')
      wymagaj(Array.isArray(q.funkcje)&&new Set(q.funkcje).size===q.funkcje.length&&q.funkcje.every(f=>Object.hasOwn(widoczne(),f)))
      const l=db.prepare('SELECT * FROM studio_pakiety').all(),nazwa=tekst(q.nazwa,40,3),stary=q.id===undefined?null:obiekt.znajdz(l,q.id)
      wymagaj(!l.some(x=>x.nazwa===nazwa&&x.id!==q.id)&&(stary||l.length<30),409)
      const id=stary?.id??obiekt.nowyId(l,nazwa)
      db.prepare('INSERT OR REPLACE INTO studio_pakiety VALUES(?,?,?,?)').run(id,nazwa,JSON.stringify(q.funkcje),stary?obiekt.wersja(stary.wersja,q):1)
      dziennik(k,'pakiet.zmieniony',id)
      return {id}
    }],
    przydzielPakiet:['O',null,(k,q)=>{
      pola(q,'org pakiet wersja')
      wymagaj(operator(k).some(o=>o.id===q.org)&&pakiet.get(String(q.pakiet)),404)
      const w=obiekt.wersja(org.get(q.org)?.wersja??0,q)
      db.prepare('INSERT OR REPLACE INTO studio_organizacje VALUES(?,?,?)').run(q.org,q.pakiet,w)
      dziennik(k,'pakiet.przydzielony',q.org)
      return true
    }]
  }
  return {polecenia,funkcje,markaOne,widokMarki,zegar,pakietOrg,
    // Opcjonalny Wiesław: bez niego nie ma też funkcji „Wiesław” w pakietach, niezależnie od ustawień operatora.
    pomocnik(tak){straz.pomocnik=tak},
    maPomocnika:()=>straz.pomocnik,
    otworz(tak){
      straz.otwarte=tak
      if(!tak)return
      // Poprzednia propozycja znika tylko tam, gdzie nikt jej nie zmienił i nikt z niej nie korzysta.
      for(const id of DAWNE)db.prepare('DELETE FROM studio_pakiety WHERE id=? AND wersja=1 AND NOT EXISTS(SELECT 1 FROM studio_organizacje WHERE pakiet=studio_pakiety.id)').run(id)
      for(const p of PAKIETY_CHMURY)db.prepare('INSERT OR IGNORE INTO studio_pakiety VALUES(?,?,?,1)').run(p.id,p.nazwa,JSON.stringify(p.funkcje))
    }}
}
