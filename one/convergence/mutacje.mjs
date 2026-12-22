import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

// Mutacje spoiwa Convergence i prób kontraktu w plikach Astr. Testy muszą wykryć każdą.
// Czwarty element wskazuje plik testów uruchamiany najpierw. Mutacja przeżywa dopiero po wszystkich.
const F='convergence-fit.test.mjs',K='convergence-fit-kontrakt.test.mjs',L='convergence-live.test.mjs',R='convergence-router.test.mjs',B='convergence-kandydat.test.mjs',S='convergence-siec.test.mjs',O='convergence-okres.test.mjs'
const lista=[
  // Bramka FIT i jej drugi zamek.
  ['../serwer.mjs',"{...(portFit?{import:portFit}:{}),pojedynek:","{pojedynek:",F],
  ['../serwer.mjs',"uslugi.wyniki,uslugi.importy?.odczyt)","uslugi.wyniki)",F],
  ['../serwer.mjs',"        portFit.prawo?.(sesja)\n","",F],
  ['../serwer.mjs',"'koryguj','rozstrzygnijFit','importFit'].includes(typ)||typ==='heritage'","'koryguj'].includes(typ)||typ==='heritage'",F],
  ['tozsamosc.mjs',"const importFit=(p,port)=>portImportu(g,{sesja:id=>p.genesis.sprawdz(id),port})","const importFit=(p,port)=>port",F],
  ['tozsamosc.mjs',"    wymagaj(!zastrzezone.has(q.id),409,'Identyfikator zastrzeżony')\n","",F],
  ['../bramka-fit.mjs',"      wymagaj(['bm','klub','fit'].includes(k.org),403)\n","",F],
  ['../platforma.mjs',"wersje:lista.map(z=>({...z,nazwa:z.nazwa??''}))","wersje:lista",F],
  ['../platforma.mjs',"aktywny,typ:rewizja,...reszta}=lista.at(-1)","aktywny,...reszta}=lista.at(-1)",F],
  // Okres zgody per zakres i szkice.
  ['../platforma.mjs',"              nowyOkres(a)\n","",O],
  ['../platforma.mjs',"    if(zewnetrzna&&!tenSamOkres(w.okresTreningow,a,'treningi'))nowyOkres(a)\n","",O],
  ['../platforma.mjs',"      if(!w&&!tenSamOkres(undefined,a,'treningi'))nowyOkres(a)\n","",O],
  ['../platforma.mjs',"  if(okresyDoZapisu)utrwal(new Map())\n","",O],
  ['../platforma.mjs',"zapisany===undefined?(a.okresy?.[z]??0)<=1:","zapisany===undefined?true:",O],
  ['../platforma.mjs',"zapisany===undefined?(a.okresy?.[z]??0)<=1:","zapisany===undefined?false:",O],
  ['../platforma.mjs',"      a.okresy=na.okresy\n      zgody(","      zgody(",O],
  ['../platforma.mjs',"zrodlo.a.trener!==a.szkic.autor||","",O],
  ['../platforma.mjs',"||!tenSamOkres(w.okresPlanu,zrodlo.a,'plan')","",O],
  ['../platforma.mjs',"if(trener!==a.trener||okresy?.plan","if(okresy?.plan",O],
  ['../platforma.mjs',"          if(trener!==a.trener||okresy?.plan!==na.okresy?.plan)planowe.push([o,a])\n","",L],
  ['../platforma.mjs',"b.szkic&&(b===a||b.szkic.z===a.id)","b.szkic&&b===a",L],
  ['../platforma.mjs',"(!zewnetrzna||tenSamOkres(w.okresPlanu,a,'plan'))","true",L],
  // Listy trenera według odbioru C1 i C2.
  ['tozsamosc.mjs',"if(q?.cel!=null)wymagaj(typeof q.cel==='string'&&ZAKRESY_TRENERSKIE.some(z=>ma(u,q.cel,z)),403,'brak zgody')","",L],
  ['tozsamosc.mjs',"      const {okresy,...reszta}=a\n","      const reszta=a\n",L],
  ['tozsamosc.mjs',"      if(!w.zakresy.tetno)w.tetno=null\n","",R],
  // Próba kontraktu w adapterze Heritage: korekta czasu i daty.
  ['../heritage/one.mjs',"wymagaj(dostawca==='fit'&&wlasny&&","wymagaj(wlasny&&",K],
  ['../heritage/one.mjs',"wlasny&&z.aktywny&&z.ruch===a.ruch&&z.nazwa===a.nazwa)","wlasny&&z.ruch===a.ruch&&z.nazwa===a.nazwa)",K],
  ['../heritage/one.mjs',"z.ruch===a.ruch&&z.nazwa===a.nazwa)","z.ruch===a.ruch)",K],
  ['../heritage/one.mjs',"wymagaj(zmiana&&!przesuniety&&","wymagaj(zmiana&&",K],
  ['../heritage/one.mjs',"else wymagaj(!zmiana&&!przesuniety)","else wymagaj(!zmiana)",K],
  ['../heritage/one.mjs',"else wymagaj(!zmiana&&!przesuniety)","else wymagaj(!przesuniety)",K],
  ['../heritage/one.mjs',"&&(!wlasny||START.every(k=>w[k]===z[k]))","",K],
  ['../heritage/one.mjs',"v[0].dzien??a.dzien","a.dzien",K],
  ['../heritage/one.mjs',"v[0].utc??w.utc","w.utc",K],
  ['../heritage/one.mjs',"utc:z.utc??w.utc","utc:w.utc",K],
  ['../heritage/most.mjs',"metry:tydzienImportu(biegi).map","metry:biegi.map",F],
  ['../heritage/most.mjs',"d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)","d.setUTCDate(d.getUTCDate()-d.getUTCDay())",F],
  // Program kandydata: zielony wynik wymaga dowodu, a wydania nie ogłasza.
  ['kandydat.mjs',":d.ok?null:'brak dowodu'",":null",B],
  ['kandydat.mjs',"r.signal?'przerwano: '+r.signal:","",B],
  ['kandydat.mjs',"&&w.pass+w.skipped===w.tests","",B],
  ['kandydat.mjs',"k.ile&&k.zaliczone===20","k.zaliczone>=19",B],
  ['kandydat.mjs',"  if(czyste!==true)brak.push('drzewo robocze z niezatwierdzonymi zmianami')\n","",B],
  ['kandydat.mjs',"status===128&&!plytkie","status===128",B],
  ['kandydat.mjs',"wydanie:false,brak","wydanie:brak.length===0,brak",B],
  // Limit czasu próby obejmuje całą grupę procesów.
  ['siec.mjs',"process.kill(-proces.pid,'SIGKILL')","process.kill(proces.pid,'SIGKILL')",S],
  ['siec.mjs',"    if(proces?.pid)zabij()\n","",S],
  // Spoiwo z poprzednich checkpointów.
  ['siec.mjs',"BM_CHROMIUM:opakowanie,PATH:dir+':'+process.env.PATH}","BM_CHROMIUM:opakowanie}"],
  ['tozsamosc.mjs',"    surowa.przyjmij(dane())\n",""],
  ['tozsamosc.mjs',"    function sprawdz(id){\n      odswiez()\n","    function sprawdz(id){\n"],
  ['tozsamosc.mjs',"      if(u.rola==='trener'&&LISTY.has(typ))return lista(id,u,typ,q)\n",""],
  ['tozsamosc.mjs',"      if(typ==='plan')w.osoby=w.osoby.filter(a=>ma(u,a.id,'plan')).map(a=>przytnij(u,a))","      if(typ==='plan')w.osoby=w.osoby.map(a=>przytnij(u,a))"],
  ['tozsamosc.mjs',"        if(!ma(u,w.profil.id,'treningi'))w.raport=null\n",""],
  ['tozsamosc.mjs',"      if(!w.zakresy.plan)Object.assign(w,{plan:null,szkic:null,historia:[],zlecenia:null,cel:null})\n",""],
  ['tozsamosc.mjs',"      if(!w.zakresy.treningi)Object.assign(w,{tempo:null,metry:null})\n",""],
  ['tozsamosc.mjs',"wymagaj(typeof q.z==='string'&&ma(u,q.z,'plan'),403,'brak zgody źródła planu')","wymagaj(typeof q.z==='string',403)"],
  ['tozsamosc.mjs',"wymagaj(czlonek(q.konto),409,'Nowa osoba dołącza przez zaproszenie');",""],
  ['tozsamosc.mjs',"&&g.kontekst(konto).role.some(r=>r.org===q.org&&r.rola===q.rola),403,'Rola niedostępna w Genesis')",",403,'Rola niedostępna w Genesis')"],
  ['tozsamosc.mjs',"    const s=a.sprawdz(q.zeton),konto=s.konto","    const s=a.sprawdz(q.zeton),konto=q.q?.konto??s.konto"],
  ['tozsamosc.mjs',"  Object.keys(q).every(k=>k==='typ'||wzor[q.typ].split(' ').includes(k))","  true"],
  ['tozsamosc.mjs',"      if(nowa&&!g.spis(SYSTEM).organizacje.includes(q.id))pakiety.usun(q.id)\n",""],
  ['tozsamosc.mjs',"trener:RODZAJE[q.rodzaj].trener}","trener:true}"],
  ['../serwer.mjs',"      else if(typ==='demo'&&tozsamosc&&!tozsamosc.laboratorium)return res.writeHead(403).end('{}')\n",""],
  ['../platforma.mjs',"            odtworzProfil(a,w)\n            uspione.delete(zakres)","            uspione.delete(zakres)"],
  ['../platforma.mjs',"        if(zakres)uspione.set(zakres,zapisProfilu(zakres,{...a,zgoda:false,szkic:null}))\n",""],
  ['../platforma.mjs',"zapisProfilu(zakres,{...a,...zmiany.get(a)})).concat([...uspione.values()])})","zapisProfilu(zakres,{...a,...zmiany.get(a)}))})"],
  ['../platforma.mjs',"      if(jest)jest.role=k.role\n","      if(jest)jest.role=jest.role\n"],
  ['../platforma.mjs',"            a.trener=na.trener\n","            \n"],
  ['../platforma.mjs',"if(a.zgoda!==na.zgoda)flagi.push([o,a,na])","if(false)flagi.push([o,a,na])"],
  ['../platforma.mjs',"      o.nazwa=no.nazwa\n      o.pakiet=no.pakiet","      o.pakiet=no.pakiet"],
  ['wejscie.mjs',"return konto&&bilety.sprawdz(konto,dowod.slice(i+1))?","return konto?"],
  ['tozsamosc.mjs',"if(!rola(u.konto,u.org,u.rola)||g.kontekst(u.konto).rewizja!==u.rewizja){","if(!rola(u.konto,u.org,u.rola)){"],
  ['tozsamosc.mjs',"        const d=decyzjaTrenera(g,u,typ,q?.cel)\n        wymagaj(d.ok,403,d.powod)\n      }\n      const wynik=p.wykonaj(id,typ,q)","      }\n      const wynik=p.wykonaj(id,typ,q)"],
  ['tozsamosc.mjs',"    const d=decyzjaTrenera(g,u,typ,q?.cel)\n    wymagaj(d.ok,403,d.powod)\n  }\n  // Port importu FIT","  }\n  // Port importu FIT"],
  ['tozsamosc.mjs',"      wymagaj(typ!=='przywrocDemo',403,'Role przywraca wyłącznie Genesis')\n",""],
  ['tozsamosc.mjs',"if(dane.length)g.cofnijZgody(u.konto","if(false)g.cofnijZgody(u.konto"],
  ['tozsamosc.mjs',"if(brak.length)g.udzielZgody(u.konto","if(false)g.udzielZgody(u.konto"],
  ['tozsamosc.mjs',"        g.odbierzRole(u.konto,{org:u.org,konto:q.konto,rola:r.rola,powod:'odwołanie dostępu w One'})\n",""],
  ['tozsamosc.mjs',"    wymagaj(u.rola==='zawodnik',403)\n    if(q.typ==='zgody'){","    if(q.typ==='zgody'){"],
  ['tozsamosc.mjs',"      case 'nadaj':wymagaj(zarzadca,403);wymagaj(czlonek","      case 'nadaj':wymagaj(czlonek"],
  ['tozsamosc.mjs',"      case 'czlonkowie':{\n        wymagaj(zarzadca,403)","      case 'czlonkowie':{"],
  ['tozsamosc.mjs',"wymagaj(zarzadca||u.rola==='zawodnik'&&q.zawodnik===konto||u.rola==='trener'&&q.trener===konto,403)","wymagaj(zarzadca||u.rola==='zawodnik'||u.rola==='trener',403)"],
  ['tozsamosc.mjs',"        wymagaj(u.rola==='trener',403)\n        const lista=new Set","        const lista=new Set"],
  ['../serwer.mjs',"const p=tozsamosc?tozsamosc.oslona(surowa):surowa","const p=surowa"],
  ['../serwer.mjs',"platforma(tozsamosc?tozsamosc.dane():dane,","platforma(dane,"],
  ['../serwer.mjs',"      tozsamosc?.brama(p,sesja,typ,q)\n",""],
  ['../serwer.mjs',"      tozsamosc?.wygaszanie?.bramka(typ)\n",""],
  ['../serwer.mjs',"    lista=lista.concat(tozsamosc.powiadomienia(k.konto,k.org))\n",""],
  ['../serwer.mjs',"if(!(portSkrzynki&&typ==='skrzynka'&&e.kod===403&&p.kontekst(sesja).rola==='zawodnik'&&!Object.keys(q).length))throw e","if(!(portSkrzynki&&typ==='skrzynka'&&e.kod===403&&p.kontekst(sesja).rola==='zawodnik'))throw e"],
  ['../serwer.mjs',"    return {zdarzenia:portSkrzynki.skrzynka({org:k.org,konto:k.konto},lista,nr,aktualna),wstrzymane}","    return {zdarzenia:portSkrzynki.skrzynka({org:k.org,konto:'wspolne'},lista,nr,aktualna),wstrzymane}"],
  ['../platforma.mjs',"    wymagaj(!mapa.has(klucz)&&!zajete.has(nr),503)\n",""],
  ['../platforma.mjs',"a.zgoda=zewnetrzna?zgodaZewnetrzna:w.zgoda","a.zgoda=w.zgoda"],
  ['../platforma.mjs',"for(const {org,konto} of zewnetrzna?[]:migawka.odmowy){","for(const {org,konto} of migawka.odmowy){"],
  ['profile.mjs',"    if(jest)return jest.nr\n",""],
  ['profile.mjs',"const nr=Math.max(STALE,db.prepare('SELECT coalesce(max(nr),0) n FROM one_profile').get().n)+1","const nr=STALE+1"],
  ['wygaszanie.mjs',"      if(m.zapis?.includes(typ))odmowa(nazwa,m)\n",""],
  ['wygaszanie.mjs',"if(etap==='wygaszony'&&(m.odczyt?.includes(typ)||m.ochronne?.includes(typ)))odmowa(nazwa,m)","if(m.odczyt?.includes(typ)||m.ochronne?.includes(typ))odmowa(nazwa,m)"],
  ['wygaszanie.mjs',"if(!m||m.etap||!ETAPY.includes(etap))throw Error('Nieznany mechanizm lub etap: '+nazwa)","if(!m)throw Error('Nieznany mechanizm lub etap: '+nazwa)"],
  ['../oryginal.mjs',".replace(/<link\\b[^>]*\\brel=[\"'](?:preconnect|dns-prefetch|preload|prefetch)[\"'][^>]*>/gi,'')",""],
  ['../genesis/most-heritage.mjs',"if(k.stan!=='aktywne'||k.rewizja!==s.rewizja)return null","if(k.stan!=='aktywne')return null"],
  ['../genesis/most-heritage.mjs',"if(!s||!(s.wygasa>zegar()))return null","if(!s)return null"]
]
// Poza listą, bo usunięcie nie zmienia wyniku:
// - kontrola roli w otworz i przelacz oraz usunięcie starego uchwytu (powielają odmowę platformy One),
// - kontrola zarządcy przy zapros, zaproszenia i nazwaOrganizacji (powielają odmowę Genesis),
// - podwójna ochrona pakietu: przydział tylko dla nowej organizacji oraz ON CONFLICT DO NOTHING,
// - zamykanie sesji odchodzącego zawodnika w przyjmij (sesję zamyka wcześniej kontrola rewizji),
// - czyszczenie ról konta, którego nie ma w Genesis (Genesis nie usuwa kont),
// - kontrola kształtu pól utc, strefa i dzien w adapterze Heritage (zły kształt odrzuca też porównanie rewizji).
const testy=[R,F,K,L,B,O,'convergence-odbior.test.mjs','convergence-final.test.mjs','convergence-wejscie.test.mjs','convergence-migracja.test.mjs',S]
let przezyly=0
for(const [plik,z,na,najpierw=R] of lista){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,50))
  writeFileSync(adres,oryginal.replace(z,na))
  let wykryta=false
  try{
    for(const n of [najpierw,...testy.filter(x=>x!==najpierw)]){
      const wynik=spawnSync(process.execPath,['--no-warnings','--test','--test-timeout=60000',fileURLToPath(new URL('../'+n,import.meta.url))],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})
      if(wynik.status!==0){wykryta=true;break}
    }
  }finally{writeFileSync(adres,oryginal)}
  if(!wykryta)przezyly++
  console.log(wykryta?'wykryta ':'PRZEŻYŁA',plik,z.slice(0,70).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+lista.length)
process.exitCode=przezyly?1:0
