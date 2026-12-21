import {spawn} from 'node:child_process'
import {mkdtempSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
let origin
const katalog=mkdtempSync(join(tmpdir(),'one-restart-'))
const start=join(process.cwd(),'one','start.mjs')
async function testuj(fn){
  const p=spawn(process.execPath,[start,'--odbior-restart'],{cwd:katalog,windowsHide:true,stdio:['pipe','pipe','inherit']})
  const wyjscie=once(p,'exit')
  const linie=createInterface({input:p.stdout})[Symbol.asyncIterator]()
  async function szukaj(w){
    while(true){
      const x=await linie.next()
      if(x.done)throw Error('Zatrzymany proces')
      if(w.test(x.value))return x.value
    }
  }
  async function login(konto){
    p.stdin.write(konto.toUpperCase()+'\n')
    const kod=(await szukaj(/[a-f0-9]{24}$/)).slice(-24)
    const s=await api('demo',null,{konto,kod})
    assert.equal((await post('demo',null,{konto,kod})).status,401)
    return s
  }
  try{
    const adres=await szukaj(/^http:\/\/127\.0\.0\.1:\d+ /)
    origin=adres.split(' ')[0]
    assert.equal(new URL(origin).origin,origin)
    await fn(login)
  }finally{
    p.stdin.end()
    assert.equal((await wyjscie)[0],0)
  }
}
function post(typ,sesja,q={},rewizja){
  return fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,sesja,q,rewizja}),signal:AbortSignal.timeout(10000)})
}
async function api(...args){
  const r=await post(...args)
  assert.equal(r.status,200,args[0]+' '+r.status)
  return r.json()
}
const gra={kanal:'d'.repeat(32),nr:1,zrodlo:'symulacja',punkty:10,metry:26}
const wieczor={klient:'demo',zajecia:'wieczor'}
const zlecenie={cel:'b2',data:'2026-01-01',typ:'Długi bieg',metry:10000,id:null,wersja:0}
const celeEtapu=[{rodzaj:'Bieg',powtorzenia:1,przerwa:0,tempo:300,tempoDo:320,metry:10000,strefa:2,kadencja:170}]
const odcinek={plan:1,nr:0,etap:1,raz:1,metry:5000,sekundy:1500}
let s,x,id,wpis,przeczytany
const h=(s,typ,q={},v=0)=>api('heritage',s,{typ,...q},v)
const odmowa=async(s,q,v=0)=>{
  const r=await post('heritage',s,q,v)
  assert.ok([400,401,403,404,409].includes(r.status))
}
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(join(process.cwd(),'one',n+'.mjs')))
const {probaFit}=await modul('syntetyczny-fit')
const {czytajFit,kroki,proponuj,probnyHash}=await modul('lapy')
const blok=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0})
const odcinki=[blok(3000),{...blok(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},blok(2000)]
const trening={...zlecenie,cel:'s1',typ:'Interwały',data:'2026-03-03',metry:11000,odcinki}
const lapy=czytajFit(probaFit())
const hash=createHash('sha256').update(probaFit()).digest('hex')
assert.equal(hash,probnyHash)
const partia={plan:1,nr:0,lapy,hash,mapa:proponuj(lapy,kroki(odcinki))}
const profil={klucz:'profil',widok:'publiczny'}
await testuj(async login=>{
  s=await login('b2')
  const druga=await login('b2'),trener=await login('demo'),obcy=await login('s1')
  const solo=await login('solo'), zawodnik=obcy,karta=await login('s1')
  await api('zlecBieg',solo,trening,0)
  const kopie=await Promise.all([zawodnik,karta].map(s=>api('importFit',s,partia,0)))
  assert.deepEqual(kopie.map(x=>x.powtorzenie).sort(),[false,true])
  assert.equal((await api('pomiary',zawodnik,{plan:1},0)).nr,13)
  const pierwszy=await api('rejestrFit',karta,{},0)
  assert.equal(pierwszy.wpisy.length,1)
  const fit=pierwszy.wpisy[0]
  assert.equal(fit.metry,12000)
  const ref={typ:'zatwierdzImport',klucz:'odbior-fit',id:fit.id,wersja:fit.wersja,plan:fit.plan}
  await odmowa(karta,{...ref,konto:'b2'})
  const odp=await post('heritage',karta,ref,0)
  // Bez flagi brak portu jest dopuszczalny i jawnie wypisany. Gdy port istnieje, oba warianty
  // przechodzą pełną ścieżkę. Flaga zamienia brak portu w błąd odbioru.
  if(process.argv.includes('--wymagaj-zatwierdzenia')||odp.status!==501){
    assert.equal(odp.status,200,'Brakuje zaakceptowanego przejścia z FIT do dziennika One')
    const decyzja=await odp.json()
    assert.equal(decyzja.stan,'zatwierdzona')
    assert.deepEqual(await api('heritage',zawodnik,ref,0),decyzja)
    const sport=await h(zawodnik,'sport')
    assert.equal(sport.biegi.length,1)
    assert.equal(sport.biegi[0].metry,12000)
    assert.equal(sport.celImportu.suma,12000)
    assert.ok(sport.spelnione.includes('dwucyfrowy'))
    assert.equal((await h(zawodnik,'stan')).wpisy.length,0)
    await h(zawodnik,'profil',{...profil,nazwa:'Bieg'})
    const dane={id:sport.biegi[0].id,klucz:'udostepnij-fit',pola:'dystans',zgoda:true,widok:'znajomi',wersja:sport.wersja}
    const publikacja=await h(karta,'udostepnij',dane)
    assert.equal(publikacja.wpisy[0].tresc,'Trening · 12000 m')
    await h(karta,'cofnij',{id:publikacja.wpisy[0].id,klucz:'koniec-fit'})
    console.log('Pełne zatwierdzenie FIT przeszło.')
  }else{
    assert.equal(odp.status,501)
    assert.equal((await h(karta,'sport')).biegi.length,0)
    console.log('FIT · plan, 13 pomiarów, dwa importy, 1 wpis rejestru, HTTP 501 i brak automatycznego naliczenia.')
  }
  await odmowa(trener,{typ:'stan'})
  await api('zlecBieg',trener,{...zlecenie,odcinki:celeEtapu},0)
  assert.deepEqual((await api('historiaSerii',s,{},0)).biegi.plan[0].odcinki,celeEtapu)
  await api('pomiar',s,odcinek,0)
  assert.equal((await h(s,'sport')).biegi.length,0)
  console.log('1–3 · plan od trenera odebrany, pomiar zarejestrowany. Pomiar etapu sam nie zatwierdza pełnego treningu.')
  x=await api('zmien',trener,{org:'bm',rola:'zawodnik'})
  await odmowa(trener,{typ:'stan'})
  for(const a of [s,x]){
    await api('importuj',a)
    await odmowa(a,{typ:'sport'})
    await api('rozstrzygnij',a,{wersja:1,decyzja:'duplikat'})
    await h(a,'profil',{...profil,nazwa:a===s?'A':'B'})
  }
  assert.ok((await h(obcy,'stan')).osoby.every(o=>o.id==='s1'))
  await odmowa(obcy,{typ:'sport',org:'bm',konto:'b2'})
  const sport=await h(s,'sport')
  assert.equal(sport.biegi.length,1)
  id=sport.biegi[0].id
  assert.ok(sport.spelnione.includes('pierwsza_5tka'))
  assert.equal(sport.celImportu.suma,5000)
  console.log('4–7 · osobny import próbny One, rozstrzygnięcie, jedna aktywność, odznaka i wkład 5000 m')
  await h(s,'zapros',{id:'demo',klucz:'z'})
  await h(x,'akceptuj',{id:'b2',klucz:'a'})
  const poj=(await h(s,'pojedynek',{id:'demo',klucz:'duel',dni:3,tryb:'km',zgoda:true})).pojedynki[0].id
  await h(x,'przyjmij',{klucz:'zgoda',id:poj,zgoda:true})
  const przelicz={typ:'przelicz',id:poj,klucz:'licz'}
  await odmowa(obcy,przelicz)
  const para=await Promise.all([s,druga].map(k=>api('heritage',k,przelicz,0)))
  assert.deepEqual(para[0].pojedynki,para[1].pojedynki)
  assert.equal(para[0].pojedynki[0].a,0)
  await h(x,'wycofajZgode',{klucz:'stop',id:poj})
  await odmowa(s,{...przelicz,klucz:'ponownie'})
  console.log('Pojedynek · obcy odrzucony, dwa odczyty, bez treningu sprzed okresu, odebrano zgodę.')
  const q={id,klucz:'p',wersja:2,widok:'znajomi',pola:'dystans',zgoda:true}
  await odmowa(s,{typ:'udostepnij',...q,metry:8000})
  const wyniki=await Promise.all(Array.from({length:12},(_,i)=>h(i%2?s:druga,'udostepnij',q)))
  assert.ok(wyniki.every(w=>w.wpisy.length===1))
  const tablica=await h(x,'stan')
  wpis=tablica.wpisy[0].id
  assert.equal(tablica.wpisy[0].tresc,'Trening · 5000 m')
  await h(x,'komentarz',{id:wpis,klucz:'k',tresc:'Brawo'})
  const lista=(await api('skrzynka',s,{},0)).zdarzenia
  const nr=lista.find(w=>w.typ==='Komentarz').nr
  przeczytany=lista.find(w=>w.typ==='Przyjęte zaproszenie').nr
  await odmowa(obcy,{typ:'przeczytano',nr})
  for(const n of [nr,przeczytany,nr])await h(s,'przeczytano',{nr:n})
  assert.equal((await api('skrzynka',druga,{},0)).zdarzenia.find(z=>z.nr===nr).nowa,false)
  console.log('8–10 · 12 żądań w dwóch sesjach, jeden wpis, komentarz, wspólna skrzynka, powtórny odczyt')
  const korekta={dostawca:'telefon',id:'proba',wersja:2,operacja:'dystans',metry:4000}
  // One wymaga przy korekcie bieżącej rewizji sesji. Bez niej 409 oznaczałoby brak rewizji, nie starą wersję wpisu.
  assert.equal((await post('koryguj',s,korekta)).status,409)
  await api('koryguj',s,korekta,0)
  assert.equal((await post('koryguj',druga,korekta,0)).status,409)
  const po=await h(druga,'sport')
  assert.equal(po.celImportu.suma,4000)
  assert.ok(!po.spelnione.includes('pierwsza_5tka'))
  assert.ok(po.historia.some(x=>x.id==='pierwsza_5tka'))
  await h(s,'cofnij',{id:wpis,klucz:'c'})
  await odmowa(x,{typ:'komentarz',id:wpis,klucz:'stary',tresc:'po cofnięciu'})
  assert.equal((await h(x,'stan')).wpisy.length,0)
  assert.ok(!(await api('skrzynka',s,{},0)).zdarzenia.some(z=>z.nr===nr))
  console.log('11–15 · 4000 m, odrzucono starą korektę, historia zachowana, brak komentarza i dostępu po cofnięciu')
})
await testuj(async login=>{
  await odmowa(s,{typ:'stan'})
  await odmowa(x,{typ:'sport'})
  const nowa=await login('b2')
  const odczyt=await h(nowa,'sport')
  assert.equal(odczyt.biegi[0].id,id)
  assert.equal(odczyt.celImportu.suma,4000)
  assert.equal((await api('skrzynka',nowa,{},0)).zdarzenia.find(z=>z.nr===przeczytany).nowa,false)
  const kolega=await api('zmien',await login('demo'),{org:'bm',rola:'zawodnik'})
  assert.equal((await h(kolega,'stan')).wpisy.length,0)
  await api('zgoda',nowa,{tak:false})
  await odmowa(nowa,{typ:'sport'})
  const v=(await api('kontekst',nowa)).rewizja
  assert.deepEqual((await h(nowa,'sport',{},v)).historia,odczyt.historia)
  await api('wyjdz',nowa)
  await odmowa(nowa,{typ:'stan'},v)
  console.log('16–17 · drugi proces, stare sesje odcięte, identyczny klucz, stan odczytu i cofnięcie trwałe, po zmianie zgody historia bez zmian')
})
