// One na telefonie: numer wydania, pracownik ze stroną zapasową, plan do czytania bez internetu i wyłącznik. Zasady: convergence/PWA.md.
// Pracownik działa tu na zastępczej sieci i pamięci przeglądarki. W prawdziwym Chromium przechodzi to hosting/proba-offline.py.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {aplikacja,ZAPOWIEDZ_PLANU} from './convergence/aplikacja.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {wlaczTelefon} from './widok-rozmow.mjs'

const BETA='Zamknięta Beta',ADRES='https://one.example.test',ZAPASOWE=['/bez-internetu','/zapas/strona.css','/zapas/strona.mjs','/zapas/plan.mjs','/zapas/ikona.png']
const gotowa=(opcje={},nazwa=BETA)=>{const a=aplikacja(nazwa,null,opcje);a.przygotuj(opcje);return a}

// Tyle przeglądarki, ile potrzebuje pracownik: zdarzenia, pamięć stron, sieć i zegar, którym steruje próba.
function przegladarka(kod,siec){
  const obsluga={},pamieci=new Map(),zegary=new Map(),slady=[]
  const caches={keys:async()=>[...pamieci.keys()],delete:async n=>pamieci.delete(n),open:async n=>{
    const m=pamieci.get(n)??pamieci.set(n,new Map()).get(n)
    return {put:async(a,r)=>void m.set(a,Buffer.from(await r.arrayBuffer())),match:async a=>m.has(a)?new Response(m.get(a)):undefined}
  }}
  let nr=0
  const self={location:{origin:ADRES},addEventListener:(n,f)=>obsluga[n]=f,skipWaiting:()=>void slady.push('skipWaiting'),clients:{claim:async()=>void slady.push('claim')},
    registration:{unregister:async()=>void slady.push('unregister'),showNotification(){}}}
  vm.runInNewContext(kod,{self,caches,URL,Response,crypto,fetch:async(z,o)=>siec(typeof z==='string'?z:new URL(z.url).pathname,o),
    setTimeout:(f,ms)=>{zegary.set(++nr,{f,ms});return nr},clearTimeout:n=>zegary.delete(n)})
  return {obsluga,pamieci,zegary,slady,
    async zdarzenie(nazwa){let praca;obsluga[nazwa]({waitUntil:p=>praca=p});return praca},
    // null oznacza, że pracownik nie dotknął zapytania i przeglądarka robi swoje.
    zapytaj(sciezka,{method='GET',mode='no-cors',destination='',baza=ADRES}={}){
      let odpowiedz=null
      obsluga.fetch({request:{url:baza+sciezka,method,mode,destination},respondWith:p=>odpowiedz=p})
      return odpowiedz
    },
    minelo(ms){for(const [n,z] of zegary)if(z.ms<=ms){zegary.delete(n);z.f()}}
  }
}
const otworz=(b,sciezka='/')=>b.zapytaj(sciezka,{mode:'navigate',destination:'document'})
const zSerwera=a=>async adres=>{const p=a.plik(adres);return p?new Response(p.tresc,{status:200}):new Response('ekran '+adres,{status:200})}
async function zainstalowany(a,siec=zSerwera(a)){
  const b=przegladarka(a.plik('/one-sw.js').tresc,siec)
  await b.zdarzenie('install')
  await b.zdarzenie('activate')
  return b
}

test('numer wydania zmienia się razem z ekranami i jest taki sam na każdym komputerze',async t=>{
  const numer=(tresci,opcje={},nazwa=BETA)=>aplikacja(nazwa,null,opcje).przygotuj({tresci:()=>tresci,...opcje})
  assert.match(numer(['a']),/^[0-9a-f]{16}$/)
  assert.equal(numer(['a']),numer(['a']))
  assert.equal(new Set([numer(['a']),numer(['b']),numer(['a','b']),numer(['a'],{offline:false}),numer(['a'],{powiadomienia:'x'}),numer(['a'],{},'Środowisko testowe')]).size,6)
  const s=srodowisko(t,{beta:BETA})
  await s.start()
  const strona=async a=>(await fetch(s.adres()+a)).text(),z=(h,n)=>new RegExp('<meta name="'+n+'" content="([^"]+)">').exec(h)?.[1],{wydanie}=await (await fetch(s.adres()+'/wydanie')).json()
  for(const a of ['/','/genesis','/zegarek']){
    const h=await strona(a)
    assert.deepEqual([z(h,'one-wydanie'),z(h,'one-pracownik'),h.split('/pwa.mjs').length-1],[wydanie,'tak',1],a)
  }
  assert.ok(!(await strona('/wydanie')).includes('commit'))
})

test('laboratorium nie jest aplikacją: nie ma numeru, pracownika ani strony zapasowej',async t=>{
  const s=srodowisko(t)
  await s.start()
  for(const a of ['/wydanie','/one-sw.js','/pwa.mjs','/bez-internetu','/bez-internetu.mjs','/aplikacja.webmanifest'])assert.notEqual((await fetch(s.adres()+a)).status,200,a)
  for(const a of ['/','/genesis'])assert.doesNotMatch(await (await fetch(s.adres()+a)).text(),/one-wydanie|pwa\.mjs/,a)
})

test('serwer podaje pracownika, który zna tylko pliki strony zapasowej, z ich prawdziwymi sumami',async t=>{
  const s=srodowisko(t,{beta:BETA})
  await s.start()
  const r=await fetch(s.adres()+'/one-sw.js'),kod=await r.text(),pliki=JSON.parse(/PLIKI=(\{[^}]+\})/.exec(kod)[1])
  assert.deepEqual([r.status,r.headers.get('content-type'),r.headers.get('cache-control')],[200,'text/javascript;charset=utf-8','no-store'])
  assert.deepEqual(Object.keys(pliki),ZAPASOWE)
  for(const [a,suma] of Object.entries(pliki)){
    const p=await fetch(s.adres()+a)
    assert.deepEqual([p.status,p.headers.get('cache-control'),createHash('sha256').update(Buffer.from(await p.arrayBuffer())).digest('hex')],[200,'no-store',suma],a)
  }
  // Strona zapasowa nie może potrzebować niczego spoza kompletu, bo bez sieci by tego nie dostała.
  const potrzebne=ZAPASOWE.filter(a=>!a.endsWith('.png')).flatMap(a=>[...gotowa().plik(a).tresc.toString().matchAll(/(?:src|href)="(\/[^"]+)"|^import .* from '([^']+)'/gm)].map(m=>m[1]??m[2]))
  assert.deepEqual([potrzebne.filter(a=>!ZAPASOWE.includes(a)),potrzebne.length],[[],4])
})

test('pracownik instaluje się tylko z kompletem plików z jednego wydania',async()=>{
  const a=gotowa(),kod=a.plik('/one-sw.js').tresc
  for(const [powod,zepsuj] of [['brak pliku',new Response('',{status:404})],['plik z innego wydania',new Response('inna treść')]]){
    const b=przegladarka(kod,async adres=>adres==='/zapas/strona.css'?zepsuj.clone():zSerwera(a)(adres))
    await assert.rejects(b.zdarzenie('install'),/zapas\/strona\.css/,powod)
    assert.equal(b.pamieci.size,0,powod+': nic nie zostaje w połowie')
  }
  const opcje=[],b=await zainstalowany(a,async(adres,o)=>{opcje.push(o);return zSerwera(a)(adres)})
  assert.deepEqual([...b.pamieci.values()].map(m=>[...m.keys()]),[ZAPASOWE])
  assert.ok(opcje.every(o=>o.cache==='no-store'&&o.credentials==='omit'),'pliki idą prosto z serwera i bez danych osoby')
  assert.deepEqual(b.slady,['skipWaiting','claim'])
  b.minelo(3000)
  assert.deepEqual(b.slady,['skipWaiting','claim','skipWaiting'],'druga prośba po chwili')
})

test('nowe wydanie strony zapasowej zastępuje poprzednie i nie dotyka cudzej pamięci',async()=>{
  const b=przegladarka(gotowa().plik('/one-sw.js').tresc,zSerwera(gotowa()))
  for(const n of ['one-bez-internetu-dawne','biegamy-radio-v1'])b.pamieci.set(n,new Map())
  await b.zdarzenie('install')
  await b.zdarzenie('activate')
  assert.deepEqual([...b.pamieci.keys()].filter(n=>!/^one-bez-internetu-[0-9a-f]{16}$/.test(n)),['biegamy-radio-v1'])
  assert.equal(b.pamieci.size,2)
})

test('bez sieci i w czasie przerwy serwera każda strona One otwiera stronę zapasową, a z siecią prawdziwą',async()=>{
  const a=gotowa(),zapas=a.plik('/bez-internetu').tresc
  let siec=zSerwera(a)
  const b=await zainstalowany(a,(...x)=>siec(...x)),tekst=async p=>(await p).text()
  for(const s of ['/','/genesis','/zegarek?code=x&state=y'])assert.equal(await tekst(otworz(b,s)),'ekran '+s.split('?')[0])
  siec=async()=>{throw new TypeError('Failed to fetch')}
  for(const s of ['/','/genesis','/zegarek?code=x&state=y'])assert.equal(await tekst(otworz(b,s)),zapas,s)
  for(const status of [502,503,504]){
    siec=async()=>new Response('przerwa',{status})
    assert.equal(await tekst(otworz(b)),zapas,status)
  }
  // Pliki strony zapasowej idą zawsze z tego samego kompletu. Inaczej w czasie przerwy dostałaby z serwera 502 zamiast stylów i planu.
  for(const s of [async()=>new Response('przerwa',{status:502}),async()=>new Response('inne wydanie'),()=>new Promise(()=>{}),async()=>{throw new TypeError('Failed to fetch')}]){
    siec=s
    for(const plik of ZAPASOWE.slice(1))assert.deepEqual(Buffer.from(await (await b.zapytaj(plik)).arrayBuffer()),Buffer.from(a.plik(plik).tresc),plik)
  }
  // Gdy przeglądarka sama opróżniła pamięć, osoba dostaje to, co odpowiedział serwer, a nie pustkę.
  const pusta=await zainstalowany(a,(...x)=>siec(...x)).catch(()=>null)
  assert.equal(pusta,null)
  for(const m of b.pamieci.values())m.clear()
  siec=async()=>new Response('przerwa',{status:502})
  assert.deepEqual([(await otworz(b)).status,(await b.zapytaj('/zapas/plan.mjs')).status],[502,502])
  siec=async()=>{throw new TypeError('Failed to fetch')}
  assert.equal((await otworz(b)).type,'error')
  // Odmowa albo brak strony to odpowiedź One, a nie przerwa. Osoba ma ją zobaczyć.
  for(const status of [403,404,500]){
    siec=async()=>new Response('odpowiedź One',{status})
    const r=await otworz(b)
    assert.deepEqual([r.status,await r.text()],[status,'odpowiedź One'])
  }
})

test('milcząca sieć ustępuje po ośmiu sekundach, a każda następna próba czeka dłużej',async()=>{
  const a=gotowa()
  let siec=zSerwera(a)
  const b=await zainstalowany(a,(...x)=>siec(...x)),czas=()=>[...b.zegary.values()].map(z=>z.ms).filter(ms=>ms!==3000)
  b.zegary.clear()
  siec=()=>new Promise(()=>{})
  for(const ms of [8000,16000,32000,60000,60000]){
    const p=otworz(b)
    assert.deepEqual(czas(),[ms])
    b.minelo(ms)
    assert.equal(await (await p).text(),a.plik('/bez-internetu').tresc)
  }
  siec=zSerwera(a)
  assert.equal(await (await otworz(b)).text(),'ekran /')
  assert.deepEqual(czas(),[],'po odpowiedzi nie zostaje żaden zegar')
  siec=()=>new Promise(()=>{})
  void otworz(b)
  assert.deepEqual(czas(),[8000],'po udanym otwarciu wraca krótkie czekanie')
})

test('pracownik nie przechwytuje i nie zapamiętuje niczego poza stroną zapasową',async()=>{
  const a=gotowa(),b=await zainstalowany(a),przed=JSON.stringify([...b.pamieci].map(([n,m])=>[n,[...m.keys()]]))
  for(const [sciezka,o] of [['/v1',{method:'POST'}],['/v1/foto',{method:'POST'}],['/',{method:'POST',mode:'navigate',destination:'document'}],['/panel.mjs'],['/styl.css'],['/katalog.js'],['/genesis.mjs'],['/wydanie'],['/ikona-512.png'],
    ['/bez-internetu.mjs'],['/bez-internetu'],['/zapas/inny.mjs'],['/__proto__'],['/constructor'],['/next.html',{mode:'navigate',destination:'iframe'}],['/zapas/strona.css',{baza:'https://obcy.example.test'}],['/',{mode:'navigate',destination:'document',baza:'https://obcy.example.test'}]])
    assert.equal(b.zapytaj(sciezka,o),null,JSON.stringify([sciezka,o]))
  for(const s of ['/','/genesis','/regulamin'])await otworz(b,s)
  assert.equal(JSON.stringify([...b.pamieci].map(([n,m])=>[n,[...m.keys()]])),przed,'odwiedzone ekrany nie trafiają do pamięci')
  for(const slowo of ['/v1','push','indexedDB'])assert.ok(!a.plik('/one-sw.js').tresc.includes(slowo),slowo)
})

test('wyłączona strona zapasowa sprząta po sobie, a włączone powiadomienia zostawia',async()=>{
  const b=async opcje=>{
    const b=przegladarka(gotowa({offline:false,...opcje}).plik('/one-sw.js').tresc,()=>assert.fail('nic nie pobiera'))
    for(const n of ['one-bez-internetu-dawne','biegamy-radio-v1'])b.pamieci.set(n,new Map())
    b.obsluga.install({waitUntil(){}})
    await b.zdarzenie('activate')
    return b
  }
  const zwykle=await b()
  assert.deepEqual([[...zwykle.pamieci.keys()],zwykle.slady,'fetch' in zwykle.obsluga],[['biegamy-radio-v1'],['skipWaiting','unregister'],false])
  // Zgoda na powiadomienia jest przywiązana do rejestracji pracownika. Wyrejestrowanie by ją skasowało.
  const powiadomienia=readFileSync(new URL('./powiadomienia-sw.js',import.meta.url),'utf8'),z=await b({powiadomienia})
  assert.deepEqual([[...z.pamieci.keys()],z.slady,Object.keys(z.obsluga).sort()],[['biegamy-radio-v1'],['skipWaiting'],['activate','install','notificationclick','push']])
  const razem=przegladarka(gotowa({powiadomienia}).plik('/one-sw.js').tresc,zSerwera(gotowa()))
  assert.deepEqual(Object.keys(razem.obsluga).sort(),['activate','fetch','install','notificationclick','push'],'obie role w jednym pliku')
  assert.deepEqual([{},{offline:false},{offline:false,powiadomienia}].map(o=>/one-pracownik" content="([^"]+)/.exec(gotowa(o).strona('<title>x</title>'))[1]),['tak','nie','na-zadanie'])
})

// Zastępcze obiekty przeglądarki. Po każdej próbie wracają te, które miał Node.
const NAZWY=['document','localStorage','sessionStorage','caches','fetch','addEventListener','dispatchEvent','matchMedia','setInterval','location','navigator'],DAWNE=NAZWY.map(n=>[n,Object.getOwnPropertyDescriptor(globalThis,n)])
const podstaw=(t,obiekty)=>{
  for(const [n,value] of Object.entries(obiekty))Object.defineProperty(globalThis,n,{configurable:true,writable:true,value})
  t.after(()=>{for(const [n,o] of DAWNE)if(o)Object.defineProperty(globalThis,n,o);else delete globalThis[n]})
}
// pwa.mjs w zastępczej przeglądarce: każdy import z innym numerem to osobne otwarcie strony.
let otwarcie=0
async function strona(t,znaczniki,{rejestracje=[],wydanie='bbbb'}={}){
  const slady=[],zdarzenia=new Map(),elementy=[],nasluch=(n,f)=>zdarzenia.set(n,f)
  const element=()=>({children:[],append(...d){this.children.push(...d)},setAttribute(){},remove(){elementy.splice(elementy.indexOf(this),1)}})
  const rejestracja=plik=>({active:{scriptURL:ADRES+plik},unregister:async()=>slady.push('wyrejestruj '+plik)})
  podstaw(t,{document:{hidden:false,querySelector:s=>{const n=/name="([^"]+)"/.exec(s)[1];return znaczniki[n]?{content:znaczniki[n]}:null},addEventListener:nasluch,createElement:element,getElementById:id=>elementy.find(e=>e.id===id)??null,body:{append:e=>elementy.push(e)}},
    localStorage:{getItem:()=>null,removeItem:k=>slady.push('usuń '+k)},caches:{keys:async()=>['one-bez-internetu-x','biegamy-radio-v1'],delete:async n=>slady.push('pamięć '+n)},fetch:async a=>{slady.push(a);return new Response(JSON.stringify({wydanie}))},
    addEventListener:nasluch,dispatchEvent(){},matchMedia:()=>({matches:false}),setInterval(){},location:{reload:()=>slady.push('przeładowanie')},
    navigator:{serviceWorker:{register:async p=>slady.push('zarejestruj '+p),getRegistration:async()=>rejestracje.map(rejestracja)[0],getRegistrations:async()=>rejestracje.map(rejestracja)}}})
  const m=await import('./convergence/pwa.mjs?otwarcie='+ ++otwarcie)
  await new Promise(r=>setImmediate(r))
  return {m,slady,elementy,zdarzenia}
}
test('strona rejestruje pracownika, ale nie zastępuje następcy dawnej aplikacji',async t=>{
  const tak={'one-wydanie':'aaaa','one-pracownik':'tak'}
  assert.deepEqual((await strona(t,tak)).slady,['zarejestruj /one-sw.js'])
  assert.deepEqual((await strona(t,tak,{rejestracje:['/one-sw.js']})).slady,['zarejestruj /one-sw.js'])
  assert.deepEqual((await strona(t,tak,{rejestracje:['/sw.js']})).slady,[],'zgoda na powiadomienia potrzebna po powrocie zostaje')
  assert.deepEqual((await strona(t,{...tak,'one-pracownik':'na-zadanie'},{rejestracje:['/one-sw.js']})).slady,[],'włącza go dopiero zgoda na powiadomienia')
  assert.deepEqual((await strona(t,{...tak,'one-pracownik':'nie'},{rejestracje:['/sw.js','/one-sw.js']})).slady,['wyrejestruj /one-sw.js','pamięć one-bez-internetu-x','usuń one-plan-bez-internetu'])
})
test('strona otwarta przed aktualizacją mówi o nowym wydaniu, ale sama się nie przeładowuje',async t=>{
  const znaczniki={'one-wydanie':'aaaa','one-pracownik':'na-zadanie'},{slady,elementy,zdarzenia,m}=await strona(t,znaczniki)
  const widoczna=async()=>{zdarzenia.get('visibilitychange')();await new Promise(r=>setTimeout(r,5))}
  await widoczna()
  assert.deepEqual([slady,elementy.map(e=>e.children[0].textContent)],[['/wydanie'],['Jest nowa wersja One. Dokończ to, co piszesz, i odśwież.']])
  await widoczna()
  assert.deepEqual([slady.length,elementy.length],[1,1],'nie pyta w kółko')
  elementy[0].children[1].onclick()
  assert.equal(slady.at(-1),'przeładowanie')
  elementy[0].children[2].onclick()
  assert.equal(elementy.length,0)
  assert.equal(await m.jestInne(),true)
  const to=await strona(t,znaczniki,{wydanie:'aaaa'})
  to.zdarzenia.get('visibilitychange')()
  await new Promise(r=>setTimeout(r,5))
  assert.deepEqual([to.slady,to.elementy],[['/wydanie'],[]])
  assert.equal(await to.m.jestInne(),false)
})

const pamiecStrony=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k),get length(){return m.size}}}
const KLUCZ='one-plan-bez-internetu'
test('plan bez internetu: tylko własny, tylko na życzenie i bez niczego poza opisem jednostek',async t=>{
  const plan=await import('./convergence/bez-internetu.mjs'),magazyn=pamiecStrony()
  podstaw(t,{localStorage:magazyn})
  const x=await swiat(t,{srodowisko:{beta:BETA}}),ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener'),teraz=Date.now(),pytania=[]
  const api=async(typ,q)=>{pytania.push(typ);return x.s.ok(typ,q,ania)},k=await x.s.ok('kontekst',{},ania),odcinki=()=>import('./odcinki.mjs'),odswiez=(o={},kto=k)=>plan.odswiezPlan(kto,api,{teraz,odcinki,...o})
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:5800,wersja:0,opis:'SLOWA-TRENERA uważaj na kolano',odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:200,tempo:270,strefa:4}]},piotr)
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2027-01-05',typ:'Rower',metry:null,minuty:45,wersja:1},piotr)
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2027-01-06',typ:'Spokojny bieg',metry:7000,wersja:2},piotr)
  assert.equal(await odswiez(),false)
  assert.deepEqual([magazyn.length,pytania],[0,[]],'bez włączenia nic się nie zapisuje i serwer nie dostaje pytań')
  assert.equal(plan.wlacz(k.konto),true)
  assert.equal(plan.czytajPlan(teraz),null)
  assert.equal(await odswiez(),true)
  assert.ok(pytania.every(p=>p==='tydzienPlanu'))
  const p=plan.czytajPlan(teraz),dni=Object.fromEntries(p.dni)
  assert.deepEqual([p.klub,p.zapisano,p.dni.length,p.dni[0][0],p.dni.at(-1)[0]],['Organizacja syntetyczna',teraz,14,'2026-12-23','2027-01-05'])
  assert.deepEqual(dni['2026-12-23'],[{co:'Interwały · 5,8 km',odcinki:'Interwał · 5 × 1000 m · 4:30 min/km · między nimi 200 m truchtu · strefa tętna 4',opis:true}])
  assert.deepEqual([dni['2027-01-05'],dni['2026-12-24']],[[{co:'Rower · 45 min'}],[]])
  const tresc=magazyn.getItem(KLUCZ)
  for(const s of ['SLOWA-TRENERA','kolano','piotr','Konto','wykonanie','ocena','notatka'])assert.ok(!tresc.includes(s),s)
  assert.deepEqual([...new Set(p.dni.flatMap(([,l])=>l.flatMap(Object.keys)))].sort(),['co','odcinki','opis'])
  // Świeży plan nie pyta serwera drugi raz. Inny klub, starszy zapis i zegar cofnięty w telefonie pytają.
  const ile=pytania.length
  assert.deepEqual([await odswiez({teraz:teraz+59000}),pytania.length],[false,ile])
  assert.equal(await odswiez({teraz:teraz+61000}),true)
  assert.equal(await odswiez({teraz}),true,'cofnięty zegar')
  assert.equal(await odswiez({},{...k,org:'inny'}),true)
  // Wykonany trening ma tylko znak, że jest zrobiony.
  await x.s.ok('zapiszAktywnosc',{id:'a'.repeat(32),wersja:0,rodzaj:'Rower',dzien:'2026-12-23',minuty:30,metry:null},ania)
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Rower',metry:null,minuty:30,wersja:3},piotr)
  await odswiez({teraz:teraz+120000})
  assert.deepEqual(plan.czytajPlan(teraz+120000).dni[0][1].filter(j=>j.co.startsWith('Rower')),[{co:'Rower · 30 min',zrobione:true}])
})

test('plan bez internetu znika na innym koncie, po wyłączeniu w trakcie pobierania i po dwóch tygodniach',async t=>{
  const plan=await import('./convergence/bez-internetu.mjs'),magazyn=pamiecStrony(),teraz=Date.parse('2026-12-23T17:00:00Z'),D=86400000
  podstaw(t,{localStorage:magazyn})
  const tydzien=async(_,q)=>({od:q.od??'2026-12-21',jednostki:[{data:'2026-12-23',typ:'Spokojny bieg',metry:5000}]}),odcinki=()=>import('./odcinki.mjs'),ala={konto:'ala',org:'k',nazwa:'Klub'}
  plan.wlacz('ala')
  await plan.odswiezPlan(ala,tydzien,{teraz,odcinki})
  assert.ok(plan.czytajPlan(teraz))
  plan.tylkoDla('ala')
  assert.ok(plan.wlaczony('ala'),'ta sama osoba niczego nie traci')
  assert.equal(await plan.odswiezPlan({...ala,konto:'ola'},()=>assert.fail('nie pyta'),{teraz,odcinki}),false)
  assert.equal(magazyn.length,0,'inna osoba na tym urządzeniu')
  plan.wlacz('ala')
  assert.equal(await plan.odswiezPlan(ala,async(...a)=>{plan.usunPlan();return tydzien(...a)},{teraz,odcinki}),false)
  assert.equal(magazyn.length,0,'wyłączony w trakcie nie wraca')
  plan.wlacz('ala')
  await plan.odswiezPlan(ala,tydzien,{teraz,odcinki})
  assert.deepEqual(plan.czytajPlan(teraz+13*D).dni.map(([d])=>d),['2027-01-05'],'minionych dni nie widać')
  assert.equal(plan.czytajPlan(teraz+14*D+1),null)
  assert.equal(magazyn.length,0,'przeterminowany plan jest kasowany')
  for(const zly of ['{','null','[]','{"w":2,"konto":"ala"}','{"w":1}']){
    magazyn.setItem(KLUCZ,zly)
    assert.deepEqual([plan.czytajPlan(teraz),plan.wlaczony('ala')],[null,false],zly)
  }
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('zablokowane')}})
  assert.deepEqual([plan.wlacz('ala'),plan.wlaczony('ala'),plan.czytajPlan(teraz)],[false,false,null],'przeglądarka bez pamięci stron')
})

test('wyjście z konta usuwa plan z urządzenia razem z zapamiętanym logowaniem',async t=>{
  const [karta,urzadzenie]=[pamiecStrony(),pamiecStrony()]
  podstaw(t,{sessionStorage:karta,localStorage:urzadzenie})
  const {pamiec}=await import('./convergence/logowanie.mjs')
  assert.equal(pamiec.naStale(),false)
  pamiec.zapisz('z',false)
  assert.deepEqual([pamiec.jest(),pamiec.naStale()],[true,false],'logowanie tylko w tej karcie')
  pamiec.zapisz('z',true)
  assert.equal(pamiec.naStale(),true)
  urzadzenie.setItem(KLUCZ,'{}')
  pamiec.usun()
  assert.deepEqual([urzadzenie.getItem(KLUCZ),pamiec.jest()],[null,false])
})

test('plan na urządzeniu otwiera dopiero polityka prywatności, która o nim mówi',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'polityka-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  cpSync(new URL('./dokumenty/',import.meta.url),dir,{recursive:true})
  const plik=join(dir,'POLITYKA-PRYWATNOSCI.md'),tresc=readFileSync(plik,'utf8')
  assert.ok(tresc.includes(ZAPOWIEDZ_PLANU),'polityka w wydaniu opisuje plan na urządzeniu')
  assert.equal(aplikacja(BETA,dokumenty(dir)).planBezInternetu,true)
  assert.equal(aplikacja(BETA,dokumenty(dir),{offline:false}).planBezInternetu,false)
  writeFileSync(plik,tresc.replaceAll(ZAPOWIEDZ_PLANU,'Inne zdanie'))
  assert.equal(aplikacja(BETA,dokumenty(dir)).planBezInternetu,false)
  const s=srodowisko(t,{beta:BETA})
  await s.start()
  assert.equal((await s.wejscie({typ:'dostawcy'})).j.planBezInternetu,true)
})

test('powiadomienia włącza ten pracownik, który już obsługuje stronę',async()=>{
  const proba=async o=>{
    const adresy=[],nawigator={serviceWorker:{register:async a=>{adresy.push(a);return {pushManager:{subscribe:async()=>({toJSON:()=>({endpoint:'https://x.example.test',keys:{p256dh:'p',auth:'a'}})})}}}}}
    await wlaczTelefon('AAAA',async()=>({}),{nawigator,powiadomienia:{requestPermission:async()=>'granted'},...o})
    return adresy
  }
  assert.deepEqual([await proba(),await proba({pracownik:'/one-sw.js'})],[['/powiadomienia-sw.js'],['/one-sw.js']])
  assert.match(readFileSync(new URL('./widok-rozmow.mjs',import.meta.url),'utf8'),/meta\[name="one-wydanie"\]'\)\?'\/one-sw\.js'/)
})
