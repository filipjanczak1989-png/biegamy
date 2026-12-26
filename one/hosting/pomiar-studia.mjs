// Ile klubów i klientów niesie Studio OS na jednym serwerze. Liczy się praca klubu, a nie liczba wierszy w bazie: wejścia i rezerwacje naraz,
// maszyny nadające pomiary, raporty, zerwanie procesu i obca organizacja. Wszyscy zmyśleni, sieć wyłącznie 127.0.0.1.
//   node one/hosting/pomiar-studia.mjs 1x100 1x2000 5x1000 20x1000 [--zapisz]
// Historia każdego klienta: karnet, 40 wejść i 8 zajęć w ostatnich 90 dniach, należność i wpłata. Trafia do bazy z zewnątrz, bo mierzymy skutek jej rozmiaru.
// Wszystko, co jest mierzone, idzie zwykłymi poleceniami przez HTTP.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {Session} from 'node:inspector/promises'
import {createHash} from 'node:crypto'
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {bazy,otworz} from '../zywe/serwer.mjs'
import {ruchy} from '../zywe/ruch.mjs'

const tu=fileURLToPath(import.meta.url),DOBA=86400000,format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}),dzien=t=>format.format(t),sk=(...x)=>createHash('sha256').update(x.join('|')).digest('hex').slice(0,32)
const org=i=>'klub-'+i,ob=[['szef','wlasciciel'],['rec','pracownik'],['tren','trener']],MASZYN=60
if(process.send)await serwer()
else await pomiar()

async function serwer(){
  // Tylko zakładanie zmyślonych ludzi omija zapis na dysk. Mierzony serwer pisze tak jak zawsze.
  if(process.argv.includes('--budowa')){
    const wykonaj=DatabaseSync.prototype.exec,znane=new WeakSet()
    DatabaseSync.prototype.exec=function(sql){if(!znane.has(this)){znane.add(this);wykonaj.call(this,'PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY')}return wykonaj.call(this,sql.replaceAll('synchronous=FULL','synchronous=OFF'))}
  }
  const {SYSTEM}=await import('../genesis/genesis.mjs')
  let L,profil
  process.on('message',async ([co,q])=>{
    try{
      const start=performance.now()
      if(co==='start'){L=await otworz(q.katalog,[],{ruch:true});return process.send({adres:L.adres,ms:performance.now()-start,rss:process.memoryUsage().rss})}
      if(co==='dowody')return process.send(q.map(p=>L.testowy.wystaw(p,{waznosc:3600000})))
      if(co==='ludzie')for(let i=q.od;i<q.do;i++){
        const konto=(id,nazwa)=>{L.g.utworzKonto(SYSTEM,{id,nazwa});L.g.powiazKonto(SYSTEM,{konto:id,dostawca:'test',podmiot:'sub-'+id})},o=org(i)
        for(const [r] of ob)konto(r+i,r+' '+i)
        L.g.utworzOrganizacje(SYSTEM,{id:o,nazwa:'Klub '+i,wlasciciel:'szef'+i,rodzaj:'studio'})
        for(const [r,rola] of ob.slice(1))L.g.nadajRole(SYSTEM,{org:o,konto:r+i,rola})
        for(let n=0;n<q.klientow;n++){const id='k'+i+'-'+n;L.g.utworzKonto(SYSTEM,{id,nazwa:'Klient '+i+' '+n});L.g.nadajRole(SYSTEM,{org:o,konto:id,rola:'zawodnik'});if(n<(i?12:60)&&i<5)L.g.powiazKonto(SYSTEM,{konto:id,dostawca:'test',podmiot:'sub-'+id})}
      }
      if(co==='operator'){L.g.utworzKonto(SYSTEM,{id:'nadzor',nazwa:'Nadzór'});L.g.powiazKonto(SYSTEM,{konto:'nadzor',dostawca:'test',podmiot:'sub-nadzor'});L.g.nadajRole(SYSTEM,{org:'platforma',konto:'nadzor',rola:'operator'})}
      // Zmiana roli w Genesis: ile czeka następne żądanie kogokolwiek.
      if(co==='rola'){L.g.nadajRole(SYSTEM,{org:q.org,konto:'nadzor',rola:'klub'});L.g.odbierzRole(SYSTEM,{org:q.org,konto:'nadzor',rola:'klub',powod:'Koniec próby'})}
      if(co==='profil'){profil=new Session();profil.connect();await profil.post('Profiler.enable');await profil.post('Profiler.start')}
      if(co==='profil-koniec'){
        const {profile}=await profil.post('Profiler.stop'),ile=new Map(),krok=1/profile.samples.length,w=new Map(profile.nodes.map(x=>[x.id,x])),rodzic=new Map(profile.nodes.flatMap(x=>(x.children??[]).map(d=>[d,x.id])))
        const nazwa=x=>x.callFrame.functionName+' '+x.callFrame.url.split('/one/').at(-1)+':'+(x.callFrame.lineNumber+1),razem=new Map()
        for(const s of profile.samples){const n=nazwa(w.get(s));ile.set(n,(ile.get(n)??0)+krok);const byly=new Set();for(let x=s;x;x=rodzic.get(x)){const n=nazwa(w.get(x));if(!byly.has(n)){byly.add(n);razem.set(n,(razem.get(n)??0)+krok)}}}
        const naj=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,16).map(([n,x])=>Math.round(x*100)+'% '+n)
        profil.disconnect();return process.send({wlasny:naj(ile),razem:naj(razem)})
      }
      if(co==='koniec'){await L.zamknij();process.exit(0)}
      process.send({ms:performance.now()-start,rss:process.memoryUsage().rss,cpu:process.cpuUsage()})
    }catch(e){console.error(co,e);process.exit(1)}
  })
}

// Dziennik wizyt One w jego własnej postaci. Serwer sprawdza każdy wpis przy starcie, więc zły wpis zatrzymałby pomiar.
function dziennikWizyt(n,m,teraz){
  const w=[],TYG=8,start=teraz-TYG*7*DOBA
  for(let i=0;i<n;i++)for(let g=0;g*150<m;g++){
    const o=org(i),z={id:'z'+sk(o,g).slice(0,8),nazwa:'Zajęcia '+g,godzina:String(8+g%12).padStart(2,'0')+(g%24<12?':00':':30'),miejsce:'a',limit:150},osoby=Array.from({length:Math.min(150,m-g*150)},(_,x)=>'k'+i+'-'+(g*150+x))
    w.push({org:o,typ:'noweZajecia',zajecia:z,czas:start},...osoby.map(k=>({org:o,typ:'wejscia',klient:k,ile:20,czas:start})),{org:o,typ:'cyklGrafiku',wzor:z,q:{wzor:z.id,od:dzien(start),tygodnie:TYG,wyjatki:[]},czas:start})
    for(let t=0;t<TYG;t++)for(const typ of ['rezerwuj','obecnosc'])for(const k of osoby)w.push({org:o,klient:k,zajecia:z.id+'-'+dzien(start+t*7*DOBA),typ,czas:start+t*7*DOBA})
  }
  return w
}
function historia(pliki,n,m,teraz,produkt){
  const s=new DatabaseSync(pliki.serie),{dane}=s.prepare('SELECT dane FROM migawka').get(),wizyty=dziennikWizyt(n,m,teraz)
  s.prepare('UPDATE migawka SET dane=?').run(JSON.stringify({...JSON.parse(dane),wizyty}));s.close()
  const d=new DatabaseSync(pliki.klub);d.exec('PRAGMA synchronous=OFF; BEGIN')
  const k=d.prepare('INSERT INTO studio_karnety VALUES(?,?,?,?,?,?,?,NULL,?,?,NULL,NULL,NULL,0,NULL,?,1)'),w=d.prepare("INSERT INTO studio_wejscia(org,konto,lokalizacja,czas,dzien,rodzaj,karnet,sposob,cofniete) VALUES(?,?,'a',?,?,'wolne',?,'recepcja',0)"),
    ks=d.prepare("INSERT INTO studio_ksiega(org,klucz,konto,rodzaj,kwota,vat,opis,dotyczy,karnet,produkt,metoda,lokalizacja,dzien,czas) VALUES(?,?,?,?,17900,'8','Open',?,?,?,?,'a',?,?)")
  for(let i=0;i<n;i++)for(let x=0;x<m;x++){
    const o=org(i),konto='k'+i+'-'+x,id=sk('k',konto),od=teraz-90*DOBA+(x%60)*DOBA
    k.run(o,id,konto,produkt,'Open','czasowy','wszystko',dzien(od),dzien(teraz+(5+x%60)*DOBA),od)
    for(let e=0;e<40;e++){const t=teraz-DOBA-((e*2.2+x%7/3)*DOBA)-(x%12)*3600000;w.run(o,konto,Math.round(t),dzien(t),id)}
    const a=ks.run(o,sk('n',konto),konto,'naleznosc',null,id,produkt,null,dzien(od),od).lastInsertRowid
    if(x%20)ks.run(o,sk('w',konto),konto,'wplata',a,id,produkt,'karta',dzien(od),od)
  }
  d.exec('COMMIT');d.close()
  return wizyty.length
}

async function jeden(n,m){
  const katalog=mkdtempSync(join(tmpdir(),'studio-skala-')),pliki=bazy(katalog),teraz=Date.now(),budowa=performance.now()
  let p,R
  const uruchom=(...flagi)=>{p=fork(tu,flagi,{execArgv:['--no-warnings','--max-old-space-size=6144'],env:{...process.env,TZ:'Europe/Warsaw'},stdio:['ignore','ignore','inherit','ipc']});p.setMaxListeners(0)}
  const pytaj=async(co,q)=>{const w=once(p,'message');p.send([co,q]);return (await w)[0]}
  const rozklad=t=>{const s=t.toSorted((a,b)=>a-b);return {p50:Math.round(s[s.length>>1]),p95:Math.round(s[Math.floor(s.length*.95)]),p99:Math.round(s[Math.floor(s.length*.99)]),max:Math.round(s.at(-1))}},mierz=async f=>{const a=performance.now();await f();return performance.now()-a}
  const osoby=[...ob.flatMap(([r,rola])=>[0,1].filter(i=>i<n).map(i=>({id:r+i,role:[rola],org:org(i)}))),...Array.from({length:Math.min(60,m)},(_,x)=>({id:'k0-'+x,role:['zawodnik'],org:org(0)})),...Array.from({length:Math.min(5,n)},(_,i)=>i).slice(1).flatMap(i=>[...(i>1?[{id:'szef'+i,role:['wlasciciel'],org:org(i)}]:[]),...Array.from({length:12},(_,x)=>({id:'k'+i+'-'+x,role:['zawodnik'],org:org(i)}))])]
  let dowody
  const polacz=async()=>{const s=await pytaj('start',{katalog});const l=await pytaj('dowody',Array.from({length:8},()=>osoby.map(o=>'sub-'+o.id)).flat());dowody=new Map(osoby.map((o,i)=>[o.id,l.filter((_,x)=>x%osoby.length===i)]));const f=o=>ruchy({adres:s.adres,wystaw:id=>dowody.get(id).pop(),org:o,osoby});R=f(org(0));R.obcy=f(org(1));R.kluby=[R,...Array.from({length:Math.min(5,n)-1},(_,i)=>i?f(org(i+1)):R.obcy)];R.adres=s.adres;return s}
  try{
    uruchom('--budowa');await polacz()
    await pytaj('ludzie',{od:0,do:1,klientow:m})
    await pytaj('operator')
    // Klub pomiarowy: 60 stanowisk z maszynami, jeden produkt i zajęcia na jutro. Pakiet największy, bo mniejszy nie mieści tylu urządzeń.
    const [dowod]=await pytaj('dowody',['sub-nadzor']),wy=async(typ,q,s,r)=>{const o=await R.wyslij(typ,q,s,r);if(o.s!==200)throw Error(typ+' → '+o.s);return o.j},{zeton}=await wy('wejscie',{typ:'zaloguj',dostawca:'test',dowod}),{sesja}=await wy('wejscie',{typ:'wejdz',zeton,org:'platforma',rola:'operator'}),{rewizja}=await wy('kontekst',{},sesja)
    await wy('pakiet',{org:org(0),pakiet:'max',wersja:(await wy('platforma',{},sesja,rewizja)).organizacje.find(o=>o.id===org(0)).wersja},sesja,rewizja)
    R.odNowa()
    const W=(t,q)=>R.os('szef0',t,q),o=await W('obiekt');await W('lokalizacja',{id:'a',nazwa:o.lokalizacje[0].nazwa,adres:'',wersja:o.lokalizacje[0].wersja,otwarte:Array(7).fill([0,1440])})
    const {id:produkt}=await W('produkt',{nazwa:'Open',rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:17900}),maszyny=[]
    for(let i=0;i<MASZYN;i++){const {id:st}=await W('stanowisko',{sala:o.sale[0].id,nazwa:'Bieżnia '+i,rodzaj:'bieznia'}),{id}=await W('dodajUrzadzenie',{rola:'cardio',nazwa:'Bieżnia '+i,lokalizacja:'a',stanowisko:st}),{kod}=await W('parujUrzadzenie',{id});maszyny.push({id,nazwa:'Bieżnia '+i,zeton:(await R.urz({paruj:kod})).j.zeton})}
    // Pozostałe kluby dochodzą po ułożeniu sali, żeby układanie sali nie czekało na ich ludzi. Koszt przy pełnym serwerze mierzy zmianaStanowiska.
    for(let i=1;i<n;i++)await pytaj('ludzie',{od:i,do:i+1,klientow:m})
    if(n>1)await R.obcy.os('szef1','obiekt')
    const k=once(p,'exit');p.send(['koniec']);await k
    const wizyt=historia(pliki,n,m,teraz,produkt)
    uruchom()
    const start=await polacz(),wynik={organizacji:n,klientow:n*m,wizyt,wejsc:n*m*40,budowaS:Math.round((performance.now()-budowa)/1000),startMs:Math.round(start.ms)}
    // Logowania poza pomiarem.
    await Promise.all(osoby.filter(o=>o.org===org(0)).map(o=>R.os(o.id,'obiekt')))
    const seria=async(nazwa,ile,f)=>{const t=[];for(let i=0;i<ile;i++)t.push(await mierz(()=>f(i)));wynik[nazwa]=rozklad(t)}
    await seria('zmianaStanowiska',3,i=>R.os('szef0','stanowisko',{sala:o.sale[0].id,nazwa:'Mata '+i,rodzaj:'mata'}))
    if(n>1)await seria('zmianaRoli',3,async()=>{await pytaj('rola',{org:org(1)});await R.os('szef0','obecniTeraz',{miejsce:'a'})})
    await seria('lista_klientow',4,()=>R.os('rec0','klienci'))
    await seria('kartoteka',10,i=>R.os('rec0','kartoteka',{konto:'k0-'+(i*7%m)}))
    const wejscie=async x=>{const q=await R.os('rec0','odprawa',{miejsce:'a',konto:'k0-'+x});return q?.wolne?R.os('rec0','wpusc',{odprawa:q.odprawa}):null}
    await seria('wejscie',20,i=>wejscie(60+i%Math.max(1,m-60)))
    // Szczyt: 40 osób staje w wejściu w tej samej chwili.
    {const t=[],a=performance.now();const w=await Promise.all(Array.from({length:Math.min(40,m-80)},(_,i)=>{const s=performance.now();return wejscie(80+i).finally(()=>t.push(performance.now()-s))}));wynik.wejscia_naraz={osob:w.length,wpuszczono:w.filter(Boolean).length,razemMs:Math.round(performance.now()-a),...rozklad(t)}}
    // 60 osób klika te same 20 miejsc, trzy razy z rzędu. Zapisanych ma być za każdym razem dokładnie 20, reszta dostaje odmowę.
    // Obok drugi klub cały czas otwiera kartotekę: widać, czy szczyt u sąsiada go spowalnia.
    const jutro=dzien(teraz+DOBA),zajecia=async(W,nazwa,godzina,limit)=>(await W('zaplanuj',{nazwa,godzina,miejsce:'a',limit,rodzaj:'grupowe',minuty:55,od:jutro,tygodnie:1})).wzor+'-'+jutro
    const szczyty=[],t=[],cichy=[],obok=[];let zaj,razem=0,trwa=true
    for(let x=0;x<3;x++)szczyty.push(await zajecia(W,'Szczyt '+x,(16+x)+':00',20))
    zaj=szczyty[0]
    if(n>1)for(let i=0;i<20;i++)cichy.push(await mierz(()=>R.obcy.os('szef1','kartoteka',{konto:'k1-'+i})))
    if(process.argv.includes('--profil'))await pytaj('profil')
    const c0=(await pytaj('stan')).cpu,sasiad=n>1?(async()=>{for(let i=0;trwa;i++){obok.push(await mierz(()=>R.obcy.os('szef1','kartoteka',{konto:'k1-'+i%m})));await new Promise(ok=>setTimeout(ok,20))}})():null
    for(const z of szczyty){const a=performance.now();await Promise.all(Array.from({length:60},(_,i)=>{const s=performance.now();return R.proba('k0-'+i,'zapiszMnie',{zajecia:z,cykl:0}).finally(()=>t.push(performance.now()-s))}));razem+=performance.now()-a}
    trwa=false;await sasiad
    {const c=(await pytaj('stan')).cpu;if(process.argv.includes('--profil'))wynik.profil=await pytaj('profil-koniec')
      const po=(await R.os('szef0','kalendarz',{od:jutro,do:jutro})).filter(x=>szczyty.includes(x.id)).map(x=>x.zapisani)
      wynik.zapisy_naraz={osob:60,miejsc:20,powtorzen:3,zapisanych:po[0],zawszeDokladnie:po.every(x=>x===20),odmowBezMiejsca:R.odmowy.get('zapiszMnie → 409')?.length??0,razemMs:Math.round(razem/3),naSekunde:Math.round(180/razem*1000),procesorMsNaZapis:Math.round((c.user+c.system-c0.user-c0.system)/180)/1000,...rozklad(t)}
      if(n>1)wynik.sasiad_w_szczycie={cicho:rozklad(cichy),wSzczycie:rozklad(obok)}}
    // Wieczór we wszystkich klubach: po dwanaście osób z pięciu klubów naraz, każda na swoje zajęcia.
    if(n>1){
      const cele=[];for(const [i,k] of R.kluby.entries())cele.push(await zajecia((typ,q)=>k.os('szef'+i,typ,q),'Wieczór','19:00',12))
      for(const [i,k] of R.kluby.entries())await Promise.all(Array.from({length:12},(_,x)=>k.os('k'+i+'-'+x,'mojeStudio')))
      const t=[],a=performance.now();const w=await Promise.all(R.kluby.flatMap((k,i)=>Array.from({length:12},(_,x)=>{const s=performance.now();return k.proba('k'+i+'-'+x,'zapiszMnie',{zajecia:cele[i],cykl:0}).finally(()=>t.push(performance.now()-s))})))
      wynik.wieczor_w_klubach={klubow:R.kluby.length,osob:w.length,zapisanych:w.filter(Boolean).length,razemMs:Math.round(performance.now()-a),...rozklad(t)}
    }
    const okres={od:dzien(teraz-29*DOBA),do:dzien(teraz)}
    if(process.argv.includes('--profil'))await pytaj('profil')
    for(const [nazwa,t,q] of [['pulpit','pulpit',{}],['raport','raport',{miesiac:dzien(teraz).slice(0,7)}],['finanse','analizaFinansow',okres],['klienci_analiza','analizaKlientow',okres],['obiekt_analiza','analizaObiektu',okres],['podpowiedzi','podpowiedziKontaktu',{}]])await seria(nazwa,3,()=>R.os('szef0',t,q))
    if(process.argv.includes('--profil'))wynik.profilPaneli=await pytaj('profil-koniec')
    // Sześćdziesiąt maszyn, każda dziesięć pomiarów, i obok zwykła praca recepcji.
    for(const u of maszyny)await R.zdarzenie(u,'raport',{adapter:'symulator bieznia 1.0',zdolnosci:['predkosc','dystans'],sygnal:90})
    {const t=[],a=performance.now(),c0=(await pytaj('stan')).cpu;let recepcja
      await Promise.all([...maszyny.map(async (u,i)=>{for(let x=0;x<10;x++){t.push(await mierz(()=>R.zdarzenie(u,'pomiar',{wartosci:{predkosc:10,dystans:x*3}})));await new Promise(ok=>setTimeout(ok,200))}}),(async()=>{const r=[];for(let i=0;i<5;i++)r.push(await mierz(()=>R.os('rec0','odprawa',{miejsce:'a',konto:'k0-'+(i+3)})));recepcja=rozklad(r)})()])
      const s=(performance.now()-a)/1000,c=(await pytaj('stan')).cpu;wynik.maszyny={urzadzen:MASZYN,pomiarowNaSekunde:Math.round(t.length/s),procesorMsNaPomiar:Math.round((c.user+c.system-c0.user-c0.system)/t.length)/1000,...rozklad(t),recepcjaObok:recepcja}}
    // Obcy klub: ta sama komenda z numerem klienta z pierwszego. Każda odpowiedź inna niż odmowa to błąd izolacji.
    if(n>1){let przeciek=0;for(const [t,q] of [['kartoteka',{konto:'k0-1'}],['odprawa',{miejsce:'a',konto:'k0-1'}],['rozrachunki',{konto:'k0-1'}],['odpowiedz',{}]]){if(await R.obcy.os('szef1',t,q))przeciek++}if(JSON.stringify(await R.obcy.os('szef1','klienci')).includes('k0-'))przeciek++;wynik.izolacja={prob:5,przeciekow:przeciek}}
    const przed=(await R.os('szef0','obecniTeraz',{miejsce:'a'})),s=await pytaj('stan');wynik.pamiecMB=Math.round(s.rss/1048576);wynik.bazyMB=Math.round(Object.values(pliki).filter(f=>existsSync(f)).reduce((a,f)=>a+statSync(f).size+(existsSync(f+'-wal')?statSync(f+'-wal').size:0),0)/1048576)
    // Zerwanie procesu bez pożegnania, jak przy braku prądu.
    const odmowy=[...R.odmowy];p.kill('SIGKILL');await once(p,'exit');uruchom();const po=await polacz(),teraz2=await R.os('szef0','obecniTeraz',{miejsce:'a'}),ob2=x=>JSON.stringify(x)
    wynik.poZerwaniu={startMs:Math.round(po.ms),wejsciaTeSame:ob2(przed)===ob2(teraz2),zapisyTeSame:(await R.os('szef0','kalendarz',{od:jutro,do:jutro})).find(x=>x.id===zaj).zapisani===wynik.zapisy_naraz.zapisanych}
    wynik.bledowSerwera=odmowy.filter(([k])=>/→ 5|→ 0/.test(k)).reduce((a,[,l])=>a+l.length,0)
    wynik.odmowy=Object.fromEntries(odmowy.map(([k,l])=>[k,l.length]))
    return wynik
  }finally{p?.kill('SIGKILL');rmSync(katalog,{recursive:true,force:true})}
}
async function pomiar(){
  const plik=new URL('./POMIAR-STUDIA.json',import.meta.url),wyniki=[]
  for(const a of process.argv.slice(2).filter(a=>/^\d+x\d+$/.test(a))){const [n,m]=a.split('x').map(Number),w=await jeden(n,m);wyniki.push(w);console.log(JSON.stringify(w))}
  if(process.argv.includes('--zapisz')){const stare=existsSync(plik)?JSON.parse(readFileSync(plik,'utf8')).wyniki:[],klucz=w=>w.organizacji+'x'+w.klientow;writeFileSync(plik,JSON.stringify({maszyna:{procesor:cpus()[0].model,rdzeni:cpus().length},node:process.version,wyniki:[...stare.filter(s=>!wyniki.some(w=>klucz(w)===klucz(s))),...wyniki].sort((a,b)=>a.klientow-b.klientow)},null,1)+'\n')}
}
