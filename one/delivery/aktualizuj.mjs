// Stawia nowe wydanie BiegaMy One obok poprzednich. Jedna komenda, w folderze Centrum II:
//   node one/delivery/aktualizuj.mjs              stawia wydanie i buduje studio
//   node one/delivery/aktualizuj.mjs --flagship   to samo i jeszcze duże studio (około dwóch minut dłużej)
//   node one/delivery/aktualizuj.mjs --sprawdz    tylko mówi, co jest i czego brakuje. Niczego nie zmienia
// Zasada: nic nie znika i nic nie jest nadpisywane. Nowe wydanie ma własny folder, własne bazy i własny profil Chrome.
// Poprzednie zostaje tam, gdzie było, a przycisk „Otwórz poprzednie wydanie” otwiera je dalej. Po błędzie program staje i mówi, na czym.
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,statSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {poprzednieSha,poprzednieFolder,wspolneSha,wspolneFolder} from './rc2.mjs'
import {NODE} from './gotowosc.mjs'

export const GALAZ='codex/one-grand-convergence-ii',REPO='https://github.com/filipjanczak1989-png/biegamy.git'
const stop=t=>Object.assign(Error(t),{stop:true})
// Rozmiar i czas baz poprzedniego wydania przed i po. Aktualizacja nie ma prawa ich ruszyć.
const BAZY=['klub.sqlite','heritage.sqlite','genesis.sqlite','stan.json']
const odcisk=dir=>BAZY.map(n=>{try{const s=statSync(join(dir,'one/zywe-lokalne',n));return n+':'+s.size+':'+Math.round(s.mtimeMs)}catch{return n+':-'}}).join('|')

export function aktualizuj({centrum=fileURLToPath(new URL('../../',import.meta.url)),sha=wspolneSha,folder=wspolneFolder,dawneSha=poprzednieSha,dawnyFolder=poprzednieFolder,zrodlo=REPO,galaz=GALAZ,sprawdz=false,flagship=false,node=process.version,pisz=console.log,teraz=Date.now}={}){
  const cel=resolve(centrum,'..',folder),dawne=resolve(centrum,'..',dawnyFolder),kroki=[]
  const git=(dir,...a)=>execFileSync('git',a,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsHide:true,maxBuffer:16_000_000}).trim()
  const zna=dir=>{try{git(dir,'cat-file','-e',sha+'^{commit}');return true}catch{return false}}
  const krok=(nazwa,fn)=>{const t=teraz(),w=fn();kroki.push({nazwa,sekundy:Math.round((teraz()-t)/1000)});pisz('✓ '+nazwa+(typeof w==='string'?' · '+w:''));return w}
  const program=(...a)=>{
    const r=spawnSync(process.execPath,['--no-warnings',...a],{cwd:cel,stdio:['ignore','inherit','inherit'],windowsHide:true,timeout:1_200_000,env:{...process.env,TZ:'Europe/Warsaw',NODE_OPTIONS:'',NODE_PATH:''}})
    if(r.status!==0)throw stop('Nie powiodło się: node '+a.join(' ')+'. Folder '+folder+' zostaje do obejrzenia. Poprzednie wydanie działa dalej.')
  }
  const nietkniete=()=>{
    if(git(cel,'rev-parse','HEAD')!==sha)throw stop('Folder '+folder+' ma inny numer wydania. Nie ruszam go: przenieś go pod inną nazwę i uruchom mnie jeszcze raz.')
    if(git(cel,'status','--porcelain','--untracked-files=all'))throw stop('W folderze '+folder+' są zmienione pliki. Nie nadpisuję ich: porównaj je najpierw, a folder przenieś pod inną nazwę.')
  }
  if(!/^[0-9a-f]{40}$/.test(sha)||/^0+$/.test(sha))throw stop('To Centrum nie ma jeszcze wpisanego numeru nowego wydania.')
  if(node!==NODE)throw stop('Potrzebny jest Node '+NODE+', a tu jest '+node+'.')
  const przed=odcisk(dawne),jest=existsSync(cel)
  pisz('Nowe wydanie: '+sha+'\nFolder: '+folder+(jest?' (już jest)':'')+'\nPoprzednie: '+dawneSha.slice(0,8)+(existsSync(dawne)?' jest na miejscu':' · nie ma folderu '+dawnyFolder))
  if(sprawdz){
    if(jest)nietkniete()
    return {cel,jest,kroki,gotowe:jest&&existsSync(join(cel,'one/zywe-lokalne/stan.json')),powrot:existsSync(dawne)}
  }
  if(jest)krok('folder wydania jest i zgadza się z numerem',nietkniete)
  else{
    if(!zna(centrum))krok('pobranie wydania z GitHuba',()=>{git(centrum,'fetch','--no-tags',zrodlo,galaz);if(!zna(centrum))throw stop('GitHub nie oddał wydania '+sha.slice(0,8)+' z gałęzi '+galaz+'.')})
    krok('nowy folder obok poprzednich',()=>{
      git(centrum,'worktree','add','--detach',cel,sha)
      nietkniete()
    })
  }
  // Czyste drzewo w trybie sparse nie gwarantuje obecności grafik.
  if(git(cel,'ls-tree','-d','HEAD','assets')){
    let rzadki=''
    try{rzadki=git(cel,'config','--get','core.sparseCheckout')}catch{}
    if(rzadki==='true')git(cel,'sparse-checkout','add','one','assets')
    if(git(cel,'ls-files','-t','--','assets','one').split('\n').some(x=>x.startsWith('S ')))throw stop('Niepełne zasoby One')
    nietkniete()
  }else if(!existsSync(join(cel,'one/instaluj.mjs')))git(cel,'sparse-checkout','add','one')
  krok('składniki',()=>program('one/instaluj.mjs'))
  krok('żywe studio i jego historia',()=>program('one/zywe/start.mjs','--przygotuj'))
  if(flagship)krok('duże studio, 500 klientów',()=>program('one/zywe/start.mjs','--flagship','--przygotuj'))
  krok('pliki wydania nietknięte',nietkniete)
  krok('bazy poprzedniego wydania nietknięte',()=>{if(odcisk(dawne)!==przed)throw stop('Bazy poprzedniego wydania zmieniły się w trakcie. Czy jego okno było otwarte? Zamknij je i sprawdź jeszcze raz.')})
  return {cel,jest,kroki,gotowe:true,powrot:existsSync(dawne)}
}
if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)){
  const ma=n=>process.argv.includes(n)
  try{
    const w=aktualizuj({sprawdz:ma('--sprawdz'),flagship:ma('--flagship')})
    console.log(w.gotowe?'\nGotowe. Otwórz BiegaMy Centrum i kliknij „BiegaMy One — URUCHOM”.'+(w.powrot?' Powrót: „Otwórz poprzednie wydanie”.':''):'\nWydania jeszcze nie ma. Uruchom tę samą komendę bez --sprawdz.')
    if(w.kroki.length)console.log('Czas: '+w.kroki.map(k=>k.nazwa+' '+k.sekundy+' s').join(', '))
  }catch(e){
    console.error('\nSTOP. '+(e.stop?e.message:'Nieoczekiwany błąd: '+String(e.stderr||e.message).trim().split('\n').at(-1)))
    process.exitCode=1
  }
}
