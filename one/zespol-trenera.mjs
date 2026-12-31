import {dzis,data,dodaj,poniedzialek} from './plan-zawodnika.mjs'
import {randomBytes} from 'node:crypto'
import {pamiecOsob} from './pamiec-osob.mjs'
import {obciazenie} from './forma.mjs'
import {planPunkty} from './nauka-okresow.mjs'
import {CZESC,czesciowo,grupaPlanu} from './rodzaje.mjs'
import {dzienW} from './dzien-polski.mjs'
import {dobryUklad,stronaPrzegladu} from './uklad.mjs'

// Codzienna praca trenera z grupą: kto czeka na odpowiedź, komu kończy się plan, gdzie brakuje danych. Do tego grupy, notatki i bloki sezonu.
// Każda liczba pochodzi z tej samej strony dziennika, którą trener widzi przy zawodniku, w granicach jego zgód.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź dane zespołu.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const ID=/^[a-f0-9]{32}$/
const tekst=(t,max,wiersze=false)=>typeof t==='string'&&t.trim()===t&&t.length>0&&t.length<=max&&!(wiersze?/[\u0000-\u0009\u000b-\u001f\u007f]/:/[\u0000-\u001f\u007f]/).test(t)
export const RODZAJE_BLOKU=['Baza','Budowa','Szczyt','Zejście z obciążenia','Start','Regeneracja','Przejściowy']
export const NA_KALENDARZU=25,NA_STRONIE=12,OKNO=14,CISZA=7,STARTY_DNI=14,PLAN_KONCZY=4,INNA=[CZESC,130]
// Najdłuższe zatrzymanie serwera przy liczeniu dużej grupy, w milisekundach.
const KAWALEK=25
// Sygnały z danych o zdrowiu nie wchodzą do porannego przeglądu, nawet gdy trener ma na nie zgodę.
export const ZDROWOTNE=['kilka ciężkich treningów','zgłoszony ból']
const PROG_BRIEFU=3
export const ULUBIENI='Ulubieni'
// Porządki listy. Kto nie ma danej liczby, stoi na końcu, a nie na zerze.
const brakNaKoncu=(f,znak=1)=>(a,b)=>{const x=f(a),y=f(b);return x==null&&y==null?0:x==null?1:y==null?-1:x<y?-znak:x>y?znak:0}
export const PORZADKI={uwaga:null,nazwa:()=>0,start:brakNaKoncu(a=>a.start?.dzien),kontakt:brakNaKoncu(a=>a.kontakt),realizacja:brakNaKoncu(a=>a.realizacja),trening:brakNaKoncu(a=>a.ostatni)}
export const FILTRY=['ulubieni','uwaga','bez planu','bez planu 7 dni','bez odpowiedzi','start','nie trenuje','brak zgody','dziś trenuje','plan się kończy','inne wykonanie','wczoraj bez wykonania']
const bezOgonkow=t=>t.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'')

const procentPlanu=v=>v.wykonanie?.procent?.metry??v.wykonanie?.procent?.sekundy??100
const innaDlugosc=v=>v.stan==='wykonany'&&(procentPlanu(v)<=INNA[0]||procentPlanu(v)>=INNA[1])

export function zespol(db,{terminy,plan,rozmowy,trener,kluczOsoby,sygnalyFormy,starty,bol,przerwy=()=>[],pisal=()=>null,pamiec=pamiecOsob(db)}){
  db.exec(`CREATE TABLE IF NOT EXISTS grupy_trenera(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,grupa TEXT NOT NULL,PRIMARY KEY(org,trener,konto,grupa)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS notatki_trenera(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,tekst TEXT NOT NULL,dzien TEXT NOT NULL,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS bloki_planu(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,
    od TEXT NOT NULL,do TEXT NOT NULL,metry_tygodnia INTEGER,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto,trener,id)
  ) STRICT`)
  const grupy=db.prepare('SELECT konto,grupa FROM grupy_trenera WHERE org=? AND trener=? ORDER BY grupa')
  const notatki=db.prepare('SELECT id,wersja,tekst,dzien,zapisano FROM notatki_trenera WHERE org=? AND konto=? AND trener=? ORDER BY dzien DESC,zapisano DESC,id')
  if(!db.prepare("SELECT 1 FROM pragma_table_info('bloki_planu') WHERE name='cele_tygodni'").get())db.exec('ALTER TABLE bloki_planu ADD COLUMN cele_tygodni TEXT')
  const bloki=db.prepare('SELECT id,wersja,nazwa,rodzaj,od,do,metry_tygodnia,cele_tygodni FROM bloki_planu WHERE org=? AND konto=? AND trener=? ORDER BY od')
  const transakcja=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  // Zapis i usunięcie jednego wiersza trenera o zawodniku. Ponowienie tej samej treści niczego nie zmienia.
  function wiersz(tabela,lista,klucz,q,nowa){
    return transakcja(()=>{
      const byl=lista.all(...klucz).find(w=>w.id===q.id),tresc=typeof nowa==='function'?nowa(byl):nowa
      if(tresc===null){
        if(!byl)return {usunieto:false}
        wymagaj(byl.wersja===q.wersja,409)
        db.prepare(`DELETE FROM ${tabela} WHERE org=? AND konto=? AND trener=? AND id=?`).run(...klucz,q.id)
        return {usunieto:true}
      }
      const pola=Object.keys(tresc)
      if(byl&&byl.wersja===q.wersja+1&&pola.every(n=>byl[n]===tresc[n]))return {wersja:byl.wersja,ponowienie:true}
      wymagaj((byl?.wersja??0)===q.wersja,409)
      db.prepare(`INSERT OR REPLACE INTO ${tabela}(org,konto,trener,id,wersja,zapisano,${pola.join()}) VALUES(${Array(6+pola.length).fill('?').join()})`)
        .run(...klucz,q.id,q.wersja+1,Date.now(),...pola.map(n=>tresc[n]))
      return {wersja:q.wersja+1,ponowienie:false}
    })
  }
  const naglowek=q=>wymagaj(typeof q.id==='string'&&ID.test(q.id)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)

  function ustawGrupe(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','grupa','nalezy')&&tekst(q.grupa,40)&&typeof q.nalezy==='boolean')
    kluczOsoby(p,s,k,q.cel)
    if(q.nalezy){
      const moje=grupy.all(k.org,k.konto)
      wymagaj(moje.filter(g=>g.konto===q.cel).length<10&&(moje.some(g=>g.grupa===q.grupa)||new Set(moje.map(g=>g.grupa)).size<40),413)
      db.prepare('INSERT OR IGNORE INTO grupy_trenera VALUES(?,?,?,?)').run(k.org,q.cel,k.konto,q.grupa)
    }else db.prepare('DELETE FROM grupy_trenera WHERE org=? AND trener=? AND konto=? AND grupa=?').run(k.org,k.konto,q.cel,q.grupa)
    return {zapisano:true}
  }
  function notatkiTrenera(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel'))
    const klucz=kluczOsoby(p,s,k,q.cel),moje=grupy.all(k.org,k.konto)
    return {podopieczny:p.nazwaPodopiecznego(s,q.cel),notatki:notatki.all(...klucz),grupy:moje.filter(g=>g.konto===q.cel).map(g=>g.grupa),wszystkieGrupy:[...new Set(moje.map(g=>g.grupa))]}
  }
  function zapiszNotatke(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja','dzien','tekst')&&data(q.dzien)&&tekst(q.tekst,1500,true))
    naglowek(q)
    const klucz=kluczOsoby(p,s,k,q.cel)
    wymagaj(q.wersja>0||notatki.all(...klucz).length<500,413)
    return wiersz('notatki_trenera',notatki,klucz,q,{dzien:q.dzien,tekst:q.tekst})
  }
  function usunNotatke(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja'))
    naglowek(q)
    return wiersz('notatki_trenera',notatki,kluczOsoby(p,s,k,q.cel),q,null)
  }
  // Blok to nazwany okres z celem kilometrów na tydzień. Treningi nadal stoją w kalendarzu, a blok pokazuje, ile z nich jest i ile zrobiono.
  function blokiPlanu(p,s,q){
    const k=p.kontekst(s),t=k.rola==='trener'
    wymagaj(klucze(q,...(t?['cel']:[]))&&(t||k.rola==='zawodnik'),t||k.rola==='zawodnik'?400:403)
    let klucz
    if(t)klucz=kluczOsoby(p,s,trener(p,s),q.cel)
    else{
      const autor=p.rozmowa(s,k.konto)
      if(!autor)return {bloki:[],rodzaje:RODZAJE_BLOKU}
      klucz=[k.org,k.konto,autor]
    }
    const z=plan.strona(p,s,t?q.cel:undefined)
    return {...(t?{podopieczny:p.nazwaPodopiecznego(s,q.cel)}:{}),rodzaje:RODZAJE_BLOKU,bloki:bloki.all(...klucz).map(({metry_tygodnia,cele_tygodni,...b})=>{
      const dni=Math.round((Date.parse(b.do)-Date.parse(b.od))/86400000)+1
      const r=plan.zestaw(z.wpisy.filter(w=>w.dzien>=b.od&&w.dzien<=b.do),z.wynik.jednostki.filter(j=>j.data>=b.od&&j.data<=b.do))
      return {...b,...(cele_tygodni?{celeTygodni:JSON.parse(cele_tygodni)}:{}),metryTygodnia:metry_tygodnia,tygodni:Math.round(dni/7*10)/10,celMetry:metry_tygodnia===null?null:Math.round(metry_tygodnia*dni/7),grupy:r.grupy,plan:r.plan}
    })}
  }
  function zapiszBlok(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja','nazwa','rodzaj','od','do','metryTygodnia')&&tekst(q.nazwa,60)&&RODZAJE_BLOKU.includes(q.rodzaj)&&data(q.od)&&data(q.do)&&q.od<=q.do&&dodaj(q.od,370)>=q.do)
    wymagaj(q.metryTygodnia===null||Number.isSafeInteger(q.metryTygodnia)&&q.metryTygodnia>0&&q.metryTygodnia<=500000)
    naglowek(q)
    const klucz=kluczOsoby(p,s,k,q.cel),inne=bloki.all(...klucz).filter(b=>b.id!==q.id)
    wymagaj(inne.length<100,413)
    wymagaj(!inne.some(b=>b.od<=q.do&&b.do>=q.od),409)
    // Cele tygodni z sezonu należą do bloku, a nie do jego nazwy. Zastępuje je dopiero inna liczba kilometrów albo inna długość bloku.
    const dlugosc=b=>Date.parse(b.do)-Date.parse(b.od)
    return wiersz('bloki_planu',bloki,klucz,q,byl=>({nazwa:q.nazwa,rodzaj:q.rodzaj,od:q.od,do:q.do,metry_tygodnia:q.metryTygodnia,
      cele_tygodni:byl&&byl.metry_tygodnia===q.metryTygodnia&&dlugosc(byl)===dlugosc(q)?byl.cele_tygodni:null}))
  }
  // Cały sezon jednym zapisem: albo wszystkie bloki, albo żaden. „zastap” wymienia dokładnie te bloki, na które nowe nachodzą.
  function zapiszSezon(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','bloki','zastap')&&Array.isArray(q.bloki)&&q.bloki.length&&q.bloki.length<=30&&Array.isArray(q.zastap)&&q.zastap.length<=100)
    for(const [i,b] of q.bloki.entries())wymagaj(klucze(b,'nazwa','rodzaj','od','do','cele')&&tekst(b.nazwa,60)&&RODZAJE_BLOKU.includes(b.rodzaj)&&data(b.od)&&data(b.do)&&(!i||b.od>q.bloki[i-1].do)
      &&Array.isArray(b.cele)&&b.cele.length&&b.cele.length<=53&&dodaj(b.od,7*b.cele.length-1)===b.do&&b.cele.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=500000))
    wymagaj(q.zastap.every(z=>klucze(z,'id','wersja')))
    const klucz=kluczOsoby(p,s,k,q.cel)
    return transakcja(()=>{
      const byly=bloki.all(...klucz),kolizje=byly.filter(b=>q.bloki.some(n=>b.od<=n.do&&b.do>=n.od))
      wymagaj(kolizje.length===q.zastap.length&&kolizje.every(b=>q.zastap.some(z=>z.id===b.id&&z.wersja===b.wersja)),409)
      wymagaj(byly.length-kolizje.length+q.bloki.length<=100,413)
      for(const b of kolizje)db.prepare('DELETE FROM bloki_planu WHERE org=? AND konto=? AND trener=? AND id=?').run(...klucz,b.id)
      for(const b of q.bloki)db.prepare('INSERT INTO bloki_planu(org,konto,trener,id,wersja,zapisano,nazwa,rodzaj,od,do,metry_tygodnia,cele_tygodni) VALUES(?,?,?,?,1,?,?,?,?,?,?,?)')
        .run(...klucz,randomBytes(16).toString('hex'),Date.now(),b.nazwa,b.rodzaj,b.od,b.do,Math.round(b.cele.reduce((n,x)=>n+x,0)/b.cele.length)||null,JSON.stringify(b.cele))
      return {zapisano:q.bloki.length,zastapiono:kolizje.length}
    })
  }
  function usunBlok(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q,'cel','id','wersja'))
    naglowek(q)
    return wiersz('bloki_planu',bloki,kluczOsoby(p,s,k,q.cel),q,null)
  }

  // Jedna osoba na tablicy. Brak zgody jest osobnym stanem, nigdy zerem.
  // Uprawnienia czytamy przy każdym pytaniu. Z pamięci pochodzą tylko liczby policzone dla dokładnie tych zakresów, tego okresu zgody i tego dnia.
  function dostep(p,s,k,a){
    const z=p.zakresyRaportu(s,a.id),t=dzis(),zakresy={plan:z.plan===true,treningi:z.treningi===true}
    return {t,zakresy,znacznik:zakresy.treningi?JSON.stringify([t,zakresy.plan,z.odczucia===true,z.bol===true,p.poczatekZakresu?.(s,a.id,'odczucia')??0,p.poczatekZakresu?.(s,a.id,'bol')??0,p.odbiorcaOceny(s,a.id),zakresy.plan?p.okresPlanu(s,a.id):null,p.sladDziennika(s,a.id)]):null}
  }
  const tydzien=(x,od)=>{
    const koniec=dodaj(od,6),r=plan.zestaw(x.wpisy.filter(v=>v.dzien>=od&&v.dzien<=koniec),x.wynik.jednostki.filter(v=>v.data>=od&&v.data<=koniec))
    // Udział planu tygodnia, który został zrobiony. Trening zrobiony częściowo liczy się tyle, ile z niego przebiegnięto (RC15-02): 5 z 8 km to 62,5%, a nie 100%.
    const udzial=x.wynik.jednostki.filter(v=>v.data>=od&&v.data<=koniec&&v.stan==='wykonany').reduce((n,v)=>n+(czesciowo(v)?procentPlanu(v)/100:1),0)
    return {grupy:r.grupy,plan:r.plan,udzial,planTrenera:x.wynik.jednostki.some(v=>!v.wlasny&&v.data>=od&&v.data<=koniec)}
  }
  const zPamieci=(k,a,nazwa,znacznik,policz)=>pamiec.trzymaj(k.org,a.id,k.konto+'/'+nazwa,znacznik,policz)
  function tydzienOsoby(p,s,k,a,od,d=dostep(p,s,k,a)){
    return zPamieci(k,a,'tydzien',d.znacznik+od,()=>tydzien(plan.strona(p,s,a.id),od))
  }
  function osoba(p,s,k,a,d=dostep(p,s,k,a)){
    const {t,zakresy}=d,w={id:a.id,nazwa:a.nazwa,zakresy,sygnaly:[]}
    const brak=Object.entries(zakresy).filter(([,v])=>!v).map(([n])=>n)
    if(zakresy.treningi)Object.assign(w,zPamieci(k,a,'stan',d.znacznik,()=>{
      const x=plan.strona(p,s,a.id),od=poniedzialek(t)
      if(zakresy.plan)zPamieci(k,a,'tydzien',d.znacznik+od,()=>tydzien(x,od))
      return policz(p,s,x,t,zakresy.plan)
    }))
    else pamiec.zapomnij(k.org,a.id)
    if(brak.length)w.sygnaly=[...w.sygnaly,{rodzaj:'brak zgody',waga:1,zakresy:brak}]
    return w
  }
  // Bez zgody na plan zostaje sam dziennik: rozmowa pod treningami i cisza. O planie, formie i startach nie mówimy wtedy nic.
  function policz(p,s,x,t,zPlanem){
    const sygnaly=[],sygnal=(rodzaj,waga,o={})=>sygnaly.push({rodzaj,waga,...o}),granica=dodaj(t,-OKNO),wczoraj=dodaj(t,-1)
    const j=x.wynik.jednostki,dni=x.wpisy.map(v=>v.dzien).sort(),ostatni=dni.at(-1)??null,planDo=j.filter(v=>!v.wlasny).map(v=>v.data).sort().at(-1)??null
    // Sam fakt i dzień. Miejsce i opis trener czyta na ekranie osoby. Bez zakresu „bol” nie ma tu nic, nawet informacji, że czegoś nie widać.
    const b=bol(p,s,x.k.org,x.konto)
    if(b.nowe||b.trwa)sygnal('zgłoszony ból',6,{nowe:b.nowe,trwa:b.trwa,od:b.od})
    const czeka=rozmowy.czekaja(x)
    if(czeka.length)sygnal('czeka na odpowiedź',5,{ile:czeka.length,od:czeka.at(-1).dzien})
    if(zPlanem){
      const tydz=dodaj(t,6),ostatnie=j.filter(v=>v.data<t&&v.data>=granica),bez=ostatnie.filter(v=>v.stan==='brak danych'),nie=ostatnie.filter(v=>v.stan==='niewykonany')
      if(!j.some(v=>!v.wlasny&&v.data>=t&&v.data<=tydz))sygnal('brak planu na 7 dni',4,{do:planDo})
      const inne=j.filter(v=>v.data===wczoraj&&innaDlugosc(v))
      // Ten sam trening wpisany dwa dni później omijał filtr „wczoraj” (RC15-03). Teraz stoi osobno, z dniem treningu i dniem zapisu, przez tydzień od zapisu.
      const zapis=new Map(x.wpisy.filter(w=>w.zapisano).map(w=>[w.dostawca+'/'+w.id,dzienW(w.zapisano)]))
      const pozne=j.filter(v=>v.data<wczoraj&&v.data>=granica&&innaDlugosc(v)).map(v=>({v,zapisany:zapis.get(v.wykonanie.dostawca+'/'+v.wykonanie.id)??v.data})).filter(({v,zapisany})=>zapisany>dodaj(v.data,1)&&zapisany>dodaj(t,-CISZA)).sort((a,b)=>a.zapisany<b.zapisany?1:-1)
      if(pozne.length){const [{v,zapisany}]=pozne;sygnal('późny zapis inny niż plan',2,{ile:pozne.length,procent:Math.round(procentPlanu(v)),typ:v.typ,od:v.data,zapisany})}
      if(inne.length)sygnal('wykonanie inne niż plan',2,{ile:inne.length,procent:Math.round(inne[0].wykonanie.procent.metry??inne[0].wykonanie.procent.sekundy),typ:inne[0].typ,od:wczoraj})
      if(nie.length)sygnal('niewykonane treningi',3,{ile:nie.length,od:nie.map(v=>v.data).sort()[0]})
      if(bez.length)sygnal('brak danych o wykonaniu',2,{ile:bez.length,od:bez.map(v=>v.data).sort()[0]})
    }
    if(!ostatni||ostatni<dodaj(t,-CISZA))sygnal('brak wpisów w dzienniku',2,{od:ostatni})
    if(zPlanem)for(const {rodzaj,...o} of sygnalyFormy(x))sygnal(rodzaj,3,o)
    const bezRodzaju=x.wpisy.filter(v=>v.grupa==='bieg'&&!v.rodzaj&&v.dzien>=granica).length
    if(bezRodzaju)sygnal('biegi bez rodzaju',1,{ile:bezRodzaju})
    // Ostatni raz, kiedy trener odezwał się do tej osoby: pod treningiem albo w wiadomości.
    const napisane=[...[...x.odpowiedzi.values()].flat().filter(o=>o.trener===x.k.konto).map(o=>dzienW(o.czas)),pisal(p,s,x.konto)].filter(Boolean).sort(),kontakt=napisane.at(-1)??null
    if(!zPlanem)return {sygnaly,ostatni,kontakt}
    const blisko=starty(p,s,x).filter(w=>['plan','zapisany'].includes(w.stan)&&w.dzien>=t).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    const dnia=d=>j.filter(v=>v.data===d&&v.stan!=='odpoczynek').map(v=>[v,v.wykonanie]).map(([v,r])=>({typ:v.typ,cel:v.cel,stan:v.stan,...(czesciowo(v)?{czesciowo:true}:{}),...(v.wlasny?{wlasny:true}:{}),...(r?.dostawca?{wykonano:{metry:r.metry,sekundy:r.sekundy}}:{})}))
    const koniec=dodaj(t,STARTY_DNI)
    return {sygnaly,ostatni,kontakt,start:blisko?{nazwa:blisko.nazwa,dzien:blisko.dzien,metry:blisko.metry}:null,planDo,brief:{dzis:dnia(t),wczoraj:dnia(wczoraj),pozaPlanem:x.wynik.pozaPlanem.filter(w=>w.dzien===wczoraj).length,
      starty:starty(p,s,x).filter(w=>['plan','zapisany'].includes(w.stan)&&w.dzien>=t&&w.dzien<=koniec).map(({nazwa:start,dzien,metry})=>({start,dzien,metry}))}}
  }
  // Pierwszy odczyt dużej grupy liczy się po kawałku, żeby serwer w tym czasie odpowiadał innym. Odpowiedź składamy potem jednym ciągiem
  // i z uprawnieniami z tej chwili: kto w międzyczasie cofnął zgodę, wypada z wyniku.
  async function przygotuj(p,s,k,osoby,nazwa='stan',poczatek=null,policz=a=>osoba(p,s,k,a)){
    let od=performance.now()
    const dzien=(poczatek??'')+JSON.stringify([dzis()]).slice(0,-1)
    for(const a of osoby){
      if(pamiec.jest(k.org,a.id,k.konto+'/'+nazwa,dzien))continue
      policz(a)
      if(performance.now()-od<KAWALEK)continue
      await new Promise(r=>setImmediate(r))
      wymagaj(p.kontekst(s).rewizja===k.rewizja,409)
      od=performance.now()
    }
  }
  // Kalendarz wielu osób i zestawienie okresu. Te same dane i zgody co na ekranie jednej osoby. Bez obu zgód osoba jest wymieniona, ale bez liczb.
  const zPlanemIDziennikiem=d=>d.zakresy.plan&&d.zakresy.treningi
  function dniOsoby(p,s,k,a,od,koniec,d=dostep(p,s,k,a)){
    return zPamieci(k,a,'dni',od+koniec+d.znacznik,()=>{
      const x=plan.strona(p,s,a.id),w=v=>v>=od&&v<=koniec,dni={},dzien=v=>dni[v]??=[]
      for(const j of x.wynik.jednostki)if(w(j.data))dzien(j.data).push({typ:j.typ,stan:j.stan,metry:j.cel?.metry??null,sekundy:j.cel?.sekundy??null,...(j.stan==='wykonany'&&j.wykonanie?.dostawca?{wykonano:{metry:j.wykonanie.metry??null,sekundy:j.wykonanie.sekundy??null}}:{}),...(j.wlasny?{wlasny:true}:{}),...(j.pora?{pora:j.pora}:{})})
      for(const v of x.wynik.pozaPlanem)if(w(v.dzien))dzien(v.dzien).push({typ:v.rodzaj??'Bieg',stan:'poza planem',metry:v.metry??null,sekundy:v.czas})
      return {dni,starty:starty(p,s,x).filter(v=>v.stan!=='odwołany'&&w(v.dzien)).map(({nazwa,dzien:dz,metry})=>({nazwa,dzien:dz,metry}))}
    })
  }
  function okresOsoby(p,s,k,a,od,koniec,d=dostep(p,s,k,a)){
    return zPamieci(k,a,'okres',od+koniec+d.znacznik,()=>{
      const x=plan.strona(p,s,a.id),ile=Math.round((Date.parse(koniec)-Date.parse(od))/86400000)+1
      const czesc=(od,koniec)=>{
        const wpisy=x.wpisy.filter(v=>v.dzien>=od&&v.dzien<=koniec),j=x.wynik.jednostki.filter(v=>v.data>=od&&v.data<=koniec&&v.stan!=='odpoczynek'),b=wpisy.filter(v=>v.grupa==='bieg'),n=stan=>j.filter(v=>v.stan===stan).length
        return {plan:{jednostek:j.length,wykonane:n('wykonany'),czesciowe:j.filter(czesciowo).length,niewykonane:n('niewykonany'),brakDanych:n('brak danych'),przedNami:n('zaplanowany'),metry:j.filter(v=>grupaPlanu(v.typ)==='bieg').reduce((m,v)=>m+(v.cel?.metry??0),0),obciazenie:planPunkty(j)},
          bieg:{ile:b.length,metry:b.reduce((m,v)=>m+(v.metry??0),0)},treningi:wpisy.length,obciazenie:obciazenie(wpisy,od,koniec),dni:new Set(wpisy.map(v=>v.dzien)).size}
      }
      return {...czesc(od,koniec),poprzedni:czesc(dodaj(od,-ile),dodaj(od,-1)),planDo:x.wynik.jednostki.filter(v=>!v.wlasny).map(v=>v.data).sort().at(-1)??null,
        starty:starty(p,s,x).filter(v=>['plan','zapisany'].includes(v.stan)&&v.dzien>=od&&v.dzien<=koniec).map(({nazwa,dzien,metry})=>({nazwa,dzien,metry}))}
    })
  }
  // Niedostępność, wyjazd albo obóz, które zawodnik pokazał trenerowi. Grupa widzi sam okres, bez nazwy i powodu. Czytamy zawsze świeżo, poza pamięcią liczb.
  const okresyPrzerw=(p,s,a,od,koniec)=>przerwy(p,s,'przerwa',a.id).filter(x=>x.od<=koniec&&x.do>=od).map(x=>({od:x.od,do:x.do,rodzaj:x.rodzaj}))
  const wybraneOsoby=(p,s,k,grupa)=>{
    const moje=grupy.all(k.org,k.konto).filter(g=>g.grupa===grupa).map(g=>g.konto)
    return p.podopieczni(s).osoby.filter(a=>grupa===null||moje.includes(a.id)).sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl'))
  }
  async function kalendarzZespolu(p,s,q){
    const k=trener(p,s),{od,dni,grupa=null,strona=0,uklad=null,...reszta}=q??{}
    wymagaj(klucze(reszta)&&dobryUklad(uklad)&&data(od)&&[7,14,28].includes(dni)&&(grupa===null||tekst(grupa,40))&&Number.isSafeInteger(strona)&&strona>=0)
    const koniec=dodaj(od,dni-1),kto='kalendarz/'+k.org+'/'+k.konto,wytnij=l=>stronaPrzegladu(kto,l,uklad,strona,NA_KALENDARZU,p.podopieczni(s).osoby)
    await przygotuj(p,s,k,wytnij(wybraneOsoby(p,s,k,grupa)).osoby.filter(a=>zPlanemIDziennikiem(dostep(p,s,k,a))),'dni',od+koniec,a=>dniOsoby(p,s,k,a,od,koniec))
    // Nazwa grupy, w której została tylko osoba po rozstaniu, nie wraca na ekran. Tak samo robi panel trenera.
    const osoby=wybraneOsoby(p,s,k,grupa),{stron,strona:nr,osoby:l,uklad:dalej,odNowa}=wytnij(osoby),moi=p.podopieczni(s),obecne=new Set(moi.osoby.map(a=>a.id))
    return {od,do:koniec,dzis:dzis(),liczba:osoby.length,bezZgody:moi.bezZgody,strona:nr,stron,uklad:dalej,...(odNowa?{odNowa}:{}),grupy:[...new Set(grupy.all(k.org,k.konto).filter(g=>obecne.has(g.konto)).map(g=>g.grupa))],
      osoby:l.map(a=>{const d=dostep(p,s,k,a);return {id:a.id,nazwa:a.nazwa,...(zPlanemIDziennikiem(d)?{...dniOsoby(p,s,k,a,od,koniec,d),przerwy:okresyPrzerw(p,s,a,od,koniec)}:{brakZgody:Object.entries(d.zakresy).filter(([,v])=>!v).map(([n])=>n)})}})}
  }
  async function zestawienieZespolu(p,s,q){
    const k=trener(p,s),{od,do:koniec,grupa=null,...reszta}=q??{}
    wymagaj(klucze(reszta)&&data(od)&&data(koniec)&&od<=koniec&&dodaj(od,92)>=koniec&&(grupa===null||tekst(grupa,40)))
    await przygotuj(p,s,k,wybraneOsoby(p,s,k,grupa).filter(a=>zPlanemIDziennikiem(dostep(p,s,k,a))),'okres',od+koniec,a=>okresOsoby(p,s,k,a,od,koniec))
    const osoby=wybraneOsoby(p,s,k,grupa).map(a=>{const d=dostep(p,s,k,a);return {id:a.id,nazwa:a.nazwa,...(zPlanemIDziennikiem(d)?okresOsoby(p,s,k,a,od,koniec,d):{brakZgody:Object.entries(d.zakresy).filter(([,v])=>!v).map(([n])=>n)})}})
    const l=osoby.filter(a=>a.plan),razem=f=>l.reduce((n,a)=>n+f(a),0)
    return {od,do:koniec,dzis:dzis(),liczba:osoby.length,bezZgody:p.podopieczni(s).bezZgody,osoby,razem:{osob:l.length,trenowalo:l.filter(a=>a.treningi).length,treningi:razem(a=>a.treningi),metry:razem(a=>a.bieg.metry),jednostek:razem(a=>a.plan.jednostek),wykonane:razem(a=>a.plan.wykonane),przedNami:razem(a=>a.plan.przedNami),
      poprzednio:{treningi:razem(a=>a.poprzedni.treningi),metry:razem(a=>a.poprzedni.bieg.metry)}}}
  }
  const bezBriefu=({brief,bezPlanuTygodnia,...a})=>a
  async function panelTrenera(p,s,q){
    const k=trener(p,s),{strona=0,grupa=null,od=dzis(),lista=false,szukaj='',sortuj='uwaga',filtr=[],uklad=null,...reszta}=q??{}
    wymagaj(klucze(reszta)&&dobryUklad(uklad)&&Number.isSafeInteger(strona)&&strona>=0&&(grupa===null||tekst(grupa,40))&&data(od)&&typeof lista==='boolean')
    wymagaj(typeof szukaj==='string'&&szukaj.length<=60&&typeof sortuj==='string'&&Object.hasOwn(PORZADKI,sortuj)&&Array.isArray(filtr)&&filtr.length<=FILTRY.length&&filtr.every(n=>FILTRY.includes(n)))
    const slowa=bezOgonkow(szukaj).split(/\s+/).filter(Boolean)
    // Indeks tylko na czas odczytu. Kolejność jak w SQL, bez ponownego
    // przeglądania wszystkich przypisań dla każdej osoby przy każdym filtrze.
    const moje=grupy.all(k.org,k.konto),przypisania=new Map()
    for(const {konto,grupa} of moje){
      if(!przypisania.has(konto))przypisania.set(konto,[])
      przypisania.get(konto).push(grupa)
    }
    const grupyOsoby=id=>przypisania.get(id)??[]
    const wGrupie=(a,n)=>grupyOsoby(a.id).includes(n)
    const nalezy=a=>(grupa===null||wGrupie(a,grupa))&&(!filtr.includes('ulubieni')||wGrupie(a,ULUBIENI))&&slowa.every(w=>bezOgonkow(a.nazwa+' '+grupyOsoby(a.id).join(' ')).includes(w))
    // Do listy odbiorców planu wystarczą nazwa, grupa i zgoda na plan.
    const wykaz=(osoby,maPlan)=>{
      const obecne=new Set(osoby.map(a=>a.id))
      return {grupy:[...new Set(moje.filter(g=>obecne.has(g.konto)).map(g=>g.grupa))],wszyscy:osoby.filter(maPlan).map(a=>({id:a.id,nazwa:a.nazwa,grupy:grupyOsoby(a.id)}))}
    }
    if(lista)return wykaz(p.podopieczni(s).osoby,a=>p.zakresyRaportu(s,a.id).plan===true)
    await przygotuj(p,s,k,p.podopieczni(s).osoby.filter(nalezy))
    const pon=poniedzialek(od),{osoby,bezZgody}=p.podopieczni(s)
    const dostepy=new Map(osoby.map(a=>[a.id,dostep(p,s,k,a)]))
    // Realizacja to wykonane wśród tych jednostek tygodnia, które powinny być już za nami. Bez takich jednostek nie ma procentu.
    const realizacja=(a,w)=>{
      if(!w.zakresy.plan||!w.zakresy.treningi)return null
      const {plan:x,udzial}=tydzienOsoby(p,s,k,a,pon,dostepy.get(a.id)),mialo=x.jednostek-x.przedNami
      return mialo?Math.round(100*udzial/mialo):null
    }
    const wybrane=osoby.filter(nalezy).map(a=>{const w=osoba(p,s,k,a,dostepy.get(a.id));return {...w,grupy:grupyOsoby(a.id),ulubiony:wGrupie(a,ULUBIENI),realizacja:realizacja(a,w),bezPlanuTygodnia:zPlanemIDziennikiem(w)&&!tydzienOsoby(p,s,k,a,pon,dostepy.get(a.id)).planTrenera}}).filter(a=>filtr.every(n=>PASUJE[n]?.(a)??true))
    wybrane.sort(kolejnosc)
    if(PORZADKI[sortuj])wybrane.sort((a,b)=>PORZADKI[sortuj](a,b)||a.nazwa.localeCompare(b.nazwa,'pl'))
    const {stron,strona:nr,osoby:naStronie,uklad:dalej,odNowa}=stronaPrzegladu('zespol/'+k.org+'/'+k.konto,wybrane,uklad,strona,NA_STRONIE,osoby),razem={}
    for(const x of wybrane.flatMap(a=>a.sygnaly))razem[x.rodzaj]=(razem[x.rodzaj]??0)+1
    // Kogo planu nie widać, ten nie jest „bez planu”. Mówimy, ilu osób filtr nie sprawdził.
    const nieSprawdzono=filtr.some(n=>n.startsWith('bez planu'))?osoby.filter(a=>nalezy(a)&&!zPlanemIDziennikiem(dostepy.get(a.id))).length:0
    return {od:pon,do:dodaj(pon,6),dzis:dzis(),liczba:wybrane.length,bezZgody,...(nieSprawdzono?{nieSprawdzono}:{}),strona:nr,stron,uklad:dalej,...(odNowa?{odNowa}:{}),razem,...wykaz(osoby,a=>dostepy.get(a.id).zakresy.plan),
      osoby:naStronie.map(a=>({...bezBriefu(a),...(a.zakresy.plan&&a.zakresy.treningi?{tydzien:tydzienOsoby(p,s,k,a,pon,dostepy.get(a.id))}:{})}))}
  }
  const ma=(a,...n)=>a.sygnaly.some(x=>n.includes(x.rodzaj))
  const PASUJE={'dziś trenuje':a=>!!a.brief?.dzis.length,'plan się kończy':a=>!!a.planDo&&a.planDo>=dzis()&&a.planDo<=dodaj(dzis(),PLAN_KONCZY),'inne wykonanie':a=>ma(a,'wykonanie inne niż plan','późny zapis inny niż plan'),'wczoraj bez wykonania':a=>!!a.brief?.wczoraj.some(v=>v.stan==='niewykonany'||v.stan==='brak danych'),uwaga:a=>waga(a)>=PROG_BRIEFU,'bez planu':a=>a.bezPlanuTygodnia,'bez planu 7 dni':a=>ma(a,'brak planu na 7 dni'),'bez odpowiedzi':a=>ma(a,'czeka na odpowiedź'),start:a=>!!a.start&&a.start.dzien<=dodaj(dzis(),28),'nie trenuje':a=>ma(a,'brak wpisów w dzienniku'),'brak zgody':a=>ma(a,'brak zgody')}
  const waga=a=>a.sygnaly.reduce((n,x)=>Math.max(n,x.waga),0)
  const kolejnosc=(a,b)=>waga(b)-waga(a)||b.sygnaly.length-a.sygnaly.length||a.nazwa.localeCompare(b.nazwa,'pl')
  // Poranny przegląd z planu i dziennika. Bez danych o zdrowiu: sygnał z odczuć zostaje w Zespole. Niczego nie wysyła i nie pyta żadnego modelu.
  async function porannyBrief(p,s,q){
    const k=trener(p,s)
    wymagaj(klucze(q))
    await przygotuj(p,s,k,p.podopieczni(s).osoby)
    const t=dzis(),{osoby,bezZgody}=p.podopieczni(s),l=osoby.map(a=>osoba(p,s,k,a)).sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl')),zBriefem=l.filter(a=>a.brief)
    const kto=(a,o)=>({id:a.id,nazwa:a.nazwa,...o}),wiersze=pole=>zBriefem.flatMap(a=>a.brief[pole].map(w=>kto(a,w)))
    const uwaga=l.map(a=>({...a,sygnaly:a.sygnaly.filter(x=>!ZDROWOTNE.includes(x.rodzaj)&&x.rodzaj!=='brak zgody')})).filter(a=>waga(a)>=PROG_BRIEFU).sort(kolejnosc)
    return {dzis:t,wczoraj:dodaj(t,-1),osob:l.length,pelnyWglad:zBriefem.length,bezZgody,bezPlanu:l.filter(a=>!a.zakresy.plan).map(a=>kto(a)),bezTreningow:l.filter(a=>!a.zakresy.treningi).map(a=>kto(a)),
      planDzis:zBriefem.flatMap(a=>{const x=a.zakresy.plan&&okresyPrzerw(p,s,a,t,t).length>0;return a.brief.dzis.map(w=>kto(a,x?{...w,przerwa:true}:w))}),planWczoraj:wiersze('wczoraj'),pozaPlanem:zBriefem.filter(a=>a.brief.pozaPlanem).map(a=>kto(a,{ile:a.brief.pozaPlanem})),
      starty:wiersze('starty').sort((a,b)=>a.dzien<b.dzien?-1:Number(a.dzien>b.dzien)),uwaga:uwaga.map(a=>kto(a,{plan:a.zakresy.plan&&a.zakresy.treningi,sygnaly:a.sygnaly.filter(x=>x.waga>=PROG_BRIEFU)}))}
  }
  return {polecenia:{panelTrenera,porannyBrief,kalendarzZespolu,zestawienieZespolu,ustawGrupe,notatkiTrenera,zapiszNotatke,usunNotatke,blokiPlanu,zapiszBlok,zapiszSezon,usunBlok},zamknij:pamiec.zamknij}
}
