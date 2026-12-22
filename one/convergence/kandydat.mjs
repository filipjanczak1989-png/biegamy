// Kandydat do zamkniętej Bety: komplet prób laboratoryjnych na jednym, czystym commicie.
//   node one/convergence/kandydat.mjs [--mutacje] [--zapisz] [--logi <katalog poza repozytorium>]
// Przerwany przebieg wznawia ta sama komenda z tym samym katalogiem logów, także w świeżej kopii tego samego commita.
// Zielony wynik znaczy wyłącznie „można przekazać do odbioru”. Ten program nigdy nie ogłasza wydania.
// Bramka przechodzi dopiero z dowodem w wyjściu. Kod 0 bez dowodu, przerwanie i brak narzędzia to niezaliczenie.
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

// Dokładne wersje złożone w tym checkpoincie. `obcy` nie może znaleźć się w historii: to pierwszy własny
// commit gałęzi Cloud Lab, więc kontrola obejmuje każdy jej późniejszy stan.
export const ZRODLA=[
  {nazwa:'One',galaz:'codex/biegamy-one-integration',sha:'8e84fd28e119d6c8f9566411a6a4a5f3f33dbaa5'},
  {nazwa:'Heritage RC2 (Preview)',galaz:'codex/heritage-integration-preview',sha:'1434f10ef315bc7549126d2591c6e0ac0338337a'},
  {nazwa:'Genesis',galaz:'codex/biegamy-genesis-foundation',sha:'67c159acb65672be0cecb2bf6923610f675b8130'},
  {nazwa:'kandydat RC1',galaz:'codex/biegamy-convergence-lab',sha:'5a5bc2ea0de7ed5e38bf42a8dbe8fa1bb364a4f9'},
  {nazwa:'Heritage Cloud Lab',galaz:'codex/biegamy-cloud-lab',sha:'67dc08d47f9e9cc82e27887a980fef994ebcbff2',obcy:true}
]

// Otwarte blokady zamkniętej Bety. Żadna próba laboratoryjna ich nie zamyka. Opis i warunek zamknięcia: KANDYDAT-BETA.md.
export const BLOKADY=[
  {id:'B1',opis:'niezależny audyt Genesis, Convergence i hostingu',kto:'audytor inny niż autor kodu'},
  {id:'B2',opis:'zestaw odbiorowy RC2 Astry Cloud: zostaje FIT w nowej organizacji',kto:'Astra Cloud i lokalna Astra'},
  {id:'B3',opis:'adapter logowania sprawdzony tylko u próbnego wydawcy',kto:'Filip (klucze Supabase, projekt próbny), potem Genesis'},
  {id:'B4',opis:'hosting istnieje jako projekt i narzędzia, nie jako serwer',kto:'Filip (serwer, subdomena, druga lokalizacja)'},
  {id:'B5',opis:'próby kontraktu One nieprzyjęte na jego gałęzi',kto:'lokalna Astra'},
  {id:'B6',opis:'bramka FIT zamknięta dla nowych organizacji',kto:'lokalna Astra, zasada zatwierdzona przez Filipa'},
  {id:'B7',opis:'zawodnik nie wycofa zatwierdzonego biegu bez zgody trenera',kto:'lokalna Astra'},
  {id:'B8',opis:'typ treningu zapisuje tylko ta gałąź',kto:'lokalna Astra'},
  {id:'B9',opis:'zasady moderacji i procedura odwołania',kto:'Filip, ekran lokalna Astra'},
  {id:'B10',opis:'okres przechowywania i polityka prywatności One',kto:'Filip z prawnikiem'},
  {id:'B11',opis:'odbiór na prawdziwym sprzęcie',kto:'Filip z lokalną Astrą'},
  {id:'B12',opis:'publikacja main wystawiłaby katalog one',kto:'Filip (PR #10 odebrany, czeka na zgodę)'},
  {id:'B13',opis:'pojemność One: 99 profili i 100 sesji',kto:'lokalna Astra'},
  {id:'B14',opis:'One nie ma poleceń celu tygodnia, zajęć i wejść',kto:'lokalna Astra'},
  {id:'B15',opis:'po zmianie trenera zawodnik traci z widoku otrzymane plany',kto:'lokalna Astra'}
]

const liczba=(log,nazwa)=>Number(log.match(new RegExp('^ℹ '+nazwa+' (\\d+)$','m'))?.[1]??NaN)
export function testy(log,najmniej){
  const w=Object.fromEntries(['tests','pass','fail','cancelled','skipped','todo'].map(n=>[n,liczba(log,n)]))
  const ok=w.tests>=najmniej&&w.fail===0&&w.cancelled===0&&w.todo===0&&w.pass+w.skipped===w.tests
  return {ok,wynik:w.pass+'/'+w.tests+(w.skipped?', pominięte '+w.skipped:''),pominiete:[...log.matchAll(/^\s*﹣ (.+?)(?: \([\d.]+ms\))?(?: # .*)?$/gm)].map(x=>x[1])}
}
const zawiera=(wzor,wynik)=>log=>({ok:wzor.test(log),wynik:wynik??(log.match(wzor)?.[0]??'brak dowodu').trim().slice(0,160)})
const kroki=(log,ile)=>{
  const oceny=[...log.matchAll(/^\s*(\d+)\. (zaliczony|częściowy|niezaliczony|NIEZALICZONY)\s/gm)]
  const n=o=>oceny.filter(x=>x[2].toLowerCase()===o).length
  return {ile:oceny.length===ile,zaliczone:n('zaliczony'),czesciowe:n('częściowy'),niezaliczone:n('niezaliczony')}
}
const node=(...args)=>[process.execPath,'--no-warnings',...args]
export const BRAMKI=[
  {nazwa:'pełna regresja',polecenie:node('--test','--test-concurrency=2','--test-timeout=180000','tests/*.test.js','one/*.test.mjs','one/world/test.mjs','one/next/test.mjs'),dowod:log=>testy(log,5300)},
  {nazwa:'20 kroków, organizacja syntetyczna',polecenie:node('--test','--test-reporter=spec','one/convergence-odbior.test.mjs'),
    // Krok 11 (cel) jest częściowy, dopóki One nie ma polecenia celu tygodnia. Każda inna ocena zatrzymuje kandydata.
    dowod:log=>{const k=kroki(log,20);return {ok:k.ile&&k.zaliczone===19&&/^\s*11\. częściowy\s/m.test(log),wynik:k.zaliczone+' zaliczonych, '+k.czesciowe+' częściowy'}}},
  {nazwa:'15 kroków, dowolna nowa organizacja',polecenie:node('--test','--test-reporter=spec','one/convergence-final.test.mjs'),
    dowod:log=>{const k=kroki(log,15);return {ok:k.ile&&testy(log,1).ok,wynik:k.zaliczone+' zaliczonych, '+k.czesciowe+' częściowe, '+k.niezaliczone+' niezaliczony'}}},
  {nazwa:'C1 i C2',polecenie:node('--test','--test-reporter=spec','one/heritage/odbior-convergence-iii.mjs'),dowod:log=>testy(log,3)},
  {nazwa:'Heritage z wymaganym zatwierdzeniem FIT',polecenie:node('one/heritage/odbior.mjs','--wymagaj-zatwierdzenia'),dowod:zawiera(/^16–17 · .+$/m)},
  {nazwa:'bramka Beta Astry Cloud',polecenie:node('one/convergence/siec.mjs','--',...node('one/heritage/beta.mjs')),
    dowod:log=>{const ok=(log.match(/^\S+ OK$/gm)??[]).length;return {ok:ok===8&&/^proba OK$/m.test(log)&&/nieoczekiwane hosty 0/.test(log),wynik:ok+'/8'}}},
  {nazwa:'restart trzech procesów',polecenie:node('one/odbior-restart.mjs'),dowod:zawiera(/^OK: trzy procesy.+$/m)},
  {nazwa:'aktualizacja z Convergence III i RC1, powrót',polecenie:node('one/convergence/proba-aktualizacji.mjs'),
    dowod:log=>{const ok=(log.match(/^OK · bazy z .+$/gm)??[]).length;return {ok:ok===2,wynik:ok+'/2'}}},
  {nazwa:'docelowy kontrakt FIT w kopii',polecenie:node('one/convergence/proba-kontraktu-fit.mjs'),dowod:zawiera(/^OK · docelowy kontrakt[\s\S]+^OK · testy bramki One z łatą.+$/m)},
  {nazwa:'hosting: HTTPS, kopie, lustro, nadzór',polecenie:['unshare','-rn','python3','one/hosting/bez-sieci.py',...node('one/hosting/proba.mjs')],
    dowod:log=>({ok:/^Hosting: 11 z 11 kroków/m.test(log)&&/^Sieć zewnętrzna: niedostępna$/m.test(log),wynik:log.match(/^Hosting: \d+ z \d+/m)?.[0]??'brak dowodu'})},
  {nazwa:'Chromium pod izolacją',polecenie:node('one/convergence/proby.mjs'),dowod:zawiera(/^Wszystkie próby czyste: 14$/m)}
]
const wszystkie=zawiera(/^Wykryto wszystkie \d+/m)
// Zestaw Heritage nie wypisuje podsumowania, więc liczymy jego wiersze.
const heritage=log=>{const n=(log.match(/^wykryta /gm)??[]).length;return {ok:n>=25&&!/^sprawdź /m.test(log),wynik:'wykryte '+n}}
// Najdłuższy zestaw idzie w dwóch częściach, żeby przerwanie nie kasowało całej pracy. Dowód sprawdza, że części pokrywają całość.
const PODZIAL=90
const czesc=druga=>log=>{
  const m=log.match(/^Wykryto wszystkie (\d+) z wybranych \(całość: (\d+)\)$/m),n=Number(m?.[1]),calosc=Number(m?.[2])
  return {ok:calosc>PODZIAL&&n===(druga?calosc-PODZIAL:PODZIAL),wynik:m?m[0]:'brak dowodu'}
}
export const MUTACJE=[
  ['mutacje Genesis','one/genesis/mutacje.mjs'],
  ['mutacje Convergence, część 1','one/convergence/mutacje.mjs',czesc(false),'1-'+PODZIAL],['mutacje Convergence, część 2','one/convergence/mutacje.mjs',czesc(true),(PODZIAL+1)+'-9999'],
  ['mutacje Heritage','one/heritage/mutacje.mjs',heritage],
  ['mutacje One','one/mutacje.mjs'],['mutacje akcji One','one/mutacje-akcji.mjs'],['mutacje IX One','one/mutacje-ix.mjs']
].map(([nazwa,plik,dowod=wszystkie,...args])=>({nazwa,polecenie:node(plik,...args),dowod}))

// Wynik `git merge-base --is-ancestor`: 0 jest w historii, 1 nie ma, 128 nieznany commit. W płytkiej kopii
// nieznany commit niczego nie dowodzi, bo historia jest ucięta.
export const wSkladzie=(z,status,plytkie)=>z.obcy?status===1||status===128&&!plytkie:status===0

export function ocen(b,r){
  const log=[r.stdout,r.stderr].join('\n'),d=b.dowod(log)
  const powod=r.error?.message??(r.signal?'przerwano: '+r.signal:r.status!==0?'kod '+r.status:d.ok?null:'brak dowodu')
  return {nazwa:b.nazwa,ok:powod===null,wynik:d.wynik,...(powod?{powod}:{}),...(d.pominiete?.length?{pominiete:d.pominiete}:{})}
}
// Wznowienie nie ufa zapisanej ocenie. Liczy się wynik tego samego commita i Node, którego log nadal zawiera dowód.
export function doWznowienia(stan,{commit,node},lista,log){
  if(!commit||stan?.commit!==commit||stan.node!==node)return []
  return lista.flatMap(b=>{
    const w=stan.bramki?.find(x=>x.nazwa===b.nazwa&&x.ok===true)
    const r=w&&ocen(b,{status:0,stdout:log(b.nazwa)??'',stderr:''})
    return r?.ok?[{...w,...r}]:[]
  })
}
export function werdykt({czyste,zrodla,bramki},wymagane=BRAMKI){
  const brak=[]
  if(czyste!==true)brak.push('drzewo robocze z niezatwierdzonymi zmianami')
  for(const z of ZRODLA)if(zrodla?.find(x=>x.sha===z.sha)?.ok!==true)brak.push('źródło '+z.nazwa)
  for(const b of wymagane)if(bramki?.find(x=>x.nazwa===b.nazwa)?.ok!==true)brak.push(b.nazwa)
  return {kandydat:brak.length===0,wydanie:false,brak,blokady:BLOKADY.map(b=>b.id)}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const glowny=fileURLToPath(new URL('../../',import.meta.url))
  const git=(...a)=>spawnSync('git',a,{cwd:glowny,encoding:'utf8',maxBuffer:1e8})
  const wymagane=process.argv.includes('--mutacje')?[...BRAMKI,...MUTACJE]:BRAMKI
  const wersja=readFileSync(new URL('../.node-version',import.meta.url),'utf8').trim()
  if(process.version.replace('v','')!==wersja)throw Error('Odbiór wymaga Node '+wersja+', uruchomiono '+process.version)
  const plytkie=git('rev-parse','--is-shallow-repository').stdout.trim()!=='false'
  const raport={commit:git('rev-parse','HEAD').stdout.trim(),node:wersja,
    czyste:git('status','--porcelain').stdout==='',
    zrodla:ZRODLA.map(z=>{
      const {status}=git('merge-base','--is-ancestor',z.sha,'HEAD')
      return {nazwa:z.nazwa,sha:z.sha,ok:wSkladzie(z,status,plytkie),...(z.obcy?{uwaga:'celowo niewłączony'}:{})}
    }),bramki:[]}
  if(!raport.commit)throw Error('Odbiór wymaga repozytorium git')
  if(!raport.czyste)throw Error('Odbiór wymaga czystego drzewa. Przerwany przebieg mutacji mógł zostawić zmieniony plik: użyj świeżej kopii tego commita')
  const nrLogi=process.argv.indexOf('--logi')
  if(nrLogi>0&&(!process.argv[nrLogi+1]||(resolve(process.argv[nrLogi+1])+sep).startsWith(glowny)))throw Error('Katalog logów musi leżeć poza repozytorium')
  const logi=nrLogi>0?resolve(process.argv[nrLogi+1]):mkdtempSync(join(tmpdir(),'kandydat-'))
  mkdirSync(logi,{recursive:true})
  const plikLogu=nazwa=>join(logi,nazwa.replace(/[^\p{L}\d]+/gu,'-')+'.log'),plikStanu=join(logi,'stan.json')
  const czytaj=p=>existsSync(p)?readFileSync(p,'utf8'):null
  const poprzednie=doWznowienia(JSON.parse(czytaj(plikStanu)??'null'),raport,wymagane,nazwa=>czytaj(plikLogu(nazwa)))
  console.log('Commit '+raport.commit+' · logi '+logi)
  for(const b of wymagane){
    const wczesniej=poprzednie.find(x=>x.nazwa===b.nazwa)
    if(wczesniej){
      raport.bramki.push(wczesniej)
      console.log('wcześniej    '+wczesniej.nazwa+' · '+wczesniej.wynik+' · '+wczesniej.sekundy+' s · '+wczesniej.zakonczono)
      continue
    }
    const start=Date.now()
    const r=spawnSync(b.polecenie[0],b.polecenie.slice(1),{cwd:glowny,encoding:'utf8',maxBuffer:1e9,timeout:3e6,env:{...process.env,TZ:'Europe/Warsaw'}})
    writeFileSync(plikLogu(b.nazwa),[r.stdout,r.stderr,r.error].join('\n'))
    const w={...ocen(b,r),sekundy:Math.round((Date.now()-start)/1000),zakonczono:new Date().toISOString()}
    raport.bramki.push(w)
    writeFileSync(plikStanu,JSON.stringify({commit:raport.commit,node:wersja,bramki:[...raport.bramki]},null,1)+'\n')
    console.log((w.ok?'zaliczona    ':'NIEZALICZONA ')+w.nazwa+' · '+w.wynik+(w.powod?' · '+w.powod:'')+' · '+w.sekundy+' s')
  }
  // Próby nie mogą zostawiać śladów w drzewie, na którym wydają wynik.
  raport.czyste=raport.czyste&&git('status','--porcelain').stdout===''
  raport.werdykt=werdykt(raport,wymagane)
  const {kandydat,brak}=raport.werdykt
  console.log(kandydat?'KANDYDAT: komplet prób laboratoryjnych przeszedł. Można przekazać do odbioru.':'TO NIE JEST KANDYDAT. Brakuje: '+brak.join(', '))
  console.log('WYDANIE: nie. Otwarte blokady: '+BLOKADY.length+' (KANDYDAT-BETA.md)')
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./KANDYDAT.json',import.meta.url),JSON.stringify(raport,null,1)+'\n')
  process.exitCode=kandydat?0:1
}
