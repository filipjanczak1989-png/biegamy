import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './srodowisko.mjs'
import {SYSTEM} from '../genesis/genesis.mjs'

// Pomiar panelu trenera na danych syntetycznych: node convergence/pomiar-panelu.mjs [ile osób…]. Prawdziwy serwer, pliki SQLite w katalogu tymczasowym.
// Każda osoba ma 300 biegów z półtora roku, plan na 8 tygodni wstecz i 2 naprzód. Wynik to czas odpowiedzi HTTP (ms) i najdłuższe zatrzymanie serwera (postoj).
const BIEGOW=300,DOBA=86400000,PLAN=['Spokojny bieg','Interwały','Spokojny bieg','Długi bieg']
export const osoby=n=>Array.from({length:n},(_,i)=>'z'+String(i+1).padStart(3,'0'))
const dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
export function zasiew(plik,lista,teraz=Date.now()){
  const db=new DatabaseSync(plik,{timeout:5000})
  const bieg=db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,1,?)'),plan=db.prepare("INSERT INTO plan_biegow VALUES('bm',?,'piotr',?,?,?,?,?,?,'zapis')")
  db.exec('BEGIN')
  for(const [i,konto] of lista.entries()){
    for(let n=BIEGOW;n>0;n--){
      const utc=teraz-Math.round(n*1.8*DOBA)-i*60000,metry=6000+(n*37+i*113)%9000,czas=Math.round(metry*(.3+(n%7)/100))
      const w={id:'b'+n,utc,strefa:'Europe/Warsaw',dzien:dzien(utc),metry,czas,ruch:czas,zrodlo:'recznie',dostawca:'reczny',nazwa:'',odbiorca:JSON.stringify(['piotr',0]),wersja:1,typ:'import',aktywny:true}
      bieg.run('bm',konto,'reczny',w.id,JSON.stringify(w))
    }
    let nr=0
    for(let d=-56;d<14;d+=2)if(i%5||d<0)plan.run(konto,++nr,nr,dzien(teraz+d*DOBA),PLAN[nr%4],8000,teraz)
  }
  db.exec('COMMIT')
  db.close()
}
export async function pomiar(n){
  const sprzatanie=[],lista=osoby(n),s=srodowisko({after:f=>sprzatanie.push(f)},{beta:'Zamknięta Beta'})
  await s.start(g=>{
    for(const id of ['op','ewa','piotr',...lista])g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    g.utworzOrganizacje('op',{id:'bm',nazwa:'Organizacja syntetyczna',wlasciciel:'ewa'})
    g.nadajRole('ewa',{org:'bm',konto:'piotr',rola:'trener'})
    for(const zawodnik of lista){
      g.nadajRole('ewa',{org:'bm',konto:zawodnik,rola:'zawodnik'})
      g.polaczZTrenerem('ewa',{org:'bm',zawodnik,trener:'piotr'})
      g.udzielZgody(zawodnik,{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
    }
  })
  try{
    const probny=await s.zaloguj(lista[0],'bm','zawodnik')
    await s.ok('zapiszReczny',{wersja:0,utc:Date.now()-900*DOBA,metry:5000,czas:1500,potwierdzam:true},probny)
    // Znacznik okresu zgody bierzemy z prawdziwego zapisu, żeby biegi należały do dzisiejszego trenera.
    const db=new DatabaseSync(s.pliki.klub,{readOnly:true}),wzor=JSON.parse(db.prepare('SELECT zapis FROM przyjete_importy').get().zapis).odbiorca
    db.close()
    zasiew(s.pliki.klub,lista)
    const popraw=new DatabaseSync(s.pliki.klub)
    popraw.prepare("UPDATE przyjete_importy SET zapis=json_set(zapis,'$.odbiorca',?)").run(wzor)
    popraw.close()
    // Zasiew zatrzymał ten proces na dłużej, niż żyje bezczynne połączenie. Serwer i klient mają chwilę, żeby je domknąć, zanim padnie pierwsze
    // pytanie. Bez tego przy 500 osobach pomiar kończył się zerwanym połączeniem, które nie miało nic wspólnego z panelem.
    await new Promise(r=>setTimeout(r,200))
    const piotr=await s.zaloguj('piotr','bm','trener'),czasy=[]
    const raz=async (q={},typ='panelTrenera')=>{
      let przerwa=0,ostatnio=performance.now()
      const zegar=setInterval(()=>{const x=performance.now();przerwa=Math.max(przerwa,x-ostatnio);ostatnio=x},2)
      const t=performance.now(),w=(await s.post(typ,q,piotr)).j,ms=performance.now()-t
      await new Promise(r=>setTimeout(r,20))
      clearInterval(zegar)
      czasy.push([Math.round(ms),Math.round(przerwa)])
      return w
    }
    const w=await raz()
    await raz();await raz({strona:1})
    await s.ok('zapiszReczny',{wersja:301,utc:Date.now()-3600000,metry:5000,czas:1500,potwierdzam:true},probny)
    await raz()
    for(const typ of ['porannyBrief','pulpit','rozmowy','warsztat'])await raz({},typ)
    await raz({},'noweBole');await raz({osoby:osoby(6)},'porownajOsoby')
    const nazwy=['pierwszy','drugi','strona2','poZapisie','brief','pulpit','rozmowy','warsztat','bol','porownanie']
    return {osob:n,liczba:w.liczba,ostatni:w.osoby[0]?.ostatni,razem:w.razem,ms:Object.fromEntries(nazwy.map((x,i)=>[x,czasy[i][0]])),postoj:Object.fromEntries(nazwy.map((x,i)=>[x,czasy[i][1]])),bajty:JSON.stringify(w).length}
  }finally{for(const f of sprzatanie)await f()}
}
if(process.argv[1]===new URL(import.meta.url).pathname)for(const n of process.argv.slice(2).map(Number).filter(Boolean).concat(process.argv[2]?[]:[22,50,100,200]))console.log(JSON.stringify(await pomiar(n)))
