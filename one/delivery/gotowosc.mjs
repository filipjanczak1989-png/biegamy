// Czy ten komputer uruchomi BiegaMy One. Każdy wiersz mówi po ludzku, co jest, a gdy czegoś brakuje, co zrobić.
// Tylko odczyt: niczego nie instaluje, nie zmienia i nie wysyła. Wynik nie zawiera nazw osób ani ścieżek.
import {execFile} from 'node:child_process'
import {existsSync,readFileSync,readdirSync,statfsSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {promisify} from 'node:util'

export const NODE='v24.12.0'
const uruchom=(program,arg,opcje={})=>promisify(execFile)(program,arg,{windowsHide:true,timeout:20000,encoding:'utf8',maxBuffer:4_000_000,...opcje}).then(r=>r.stdout.trim())
export const chromeProgram=(env=process.env)=>join(env.ProgramFiles??'','Google/Chrome/Application/chrome.exe')
// Chrome na Windows nie wypisuje swojej wersji. Ma za to obok siebie folder o jej nazwie.
function wersjaChrome(program){
  if(!existsSync(program))return null
  const wersje=readdirSync(dirname(program)).filter(n=>/^\d+(\.\d+){3}$/.test(n)).sort((a,b)=>a.localeCompare(b,'pl',{numeric:true}))
  return wersje.at(-1)??'zainstalowany'
}
const dzien=t=>new Date(t).toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'Europe/Warsaw'})
const wiersz=(nazwa,ok,opis,{konieczne=true,rada=null}={})=>({nazwa,ok,opis,konieczne,...(ok||!rada?{}:{rada})})

// kopia: {dir,sha,sprawdz} wydania. sprawdz() to ta sama kontrola numeru i czystości, którą przechodzi start. poprzednia: czy jest dokąd wrócić.
export async function gotowosc({kopia,poprzednia=null,portWolny,portNasz=false,node=process.version,chrome=chromeProgram(),wykonaj=uruchom,miejsce=statfsSync}){
  const w=[],jest=existsSync(join(kopia.dir,'one/zywe/start.mjs'))
  w.push(wiersz('Node.js',node===NODE,node,{rada:'Potrzebna jest wersja '+NODE+'. Inna zmienia działanie bazy danych.'}))
  const wersja=wersjaChrome(chrome)
  w.push(wiersz('Google Chrome',!!wersja,wersja??'nie znaleziono',{rada:'Zainstaluj Chrome w zwykłym miejscu, w Program Files.'}))
  const git=await wykonaj('git',['--version']).catch(()=>null)
  w.push(wiersz('Git',!!git,git?.replace('git version ','')??'nie znaleziono',{rada:'Bez Gita nie da się potwierdzić, że wydanie jest nietknięte.'}))
  if(!jest)w.push(wiersz('Pliki wydania',false,'nie ma folderu '+kopia.folder,{rada:'Uruchom raz: node one/delivery/aktualizuj.mjs'}))
  else{
    const stan=await kopia.sprawdz().then(()=>null,()=>'inny numer albo zmienione pliki')
    w.push(wiersz('Pliki wydania',!stan,stan??'komplet, numer '+kopia.sha.slice(0,8),{rada:'Nie poprawiaj ich ręcznie. Postaw świeżą kopię obok: node one/delivery/aktualizuj.mjs'}))
    const skladniki=['one/next-lokalny/czeslaw-next.html','one/world/node_modules/three/package.json'].every(p=>existsSync(join(kopia.dir,p)))
    w.push(wiersz('Składniki',skladniki,skladniki?'zainstalowane':'niezainstalowane',{rada:'W folderze wydania uruchom: node one/instaluj.mjs'}))
    let historia=null
    try{historia=JSON.parse(readFileSync(join(kopia.dir,'one/zywe-lokalne/stan.json'),'utf8')).do}catch{}
    w.push(wiersz('Historia studia',true,historia?'gotowa do dnia '+dzien(historia)+', resztę dogoni start':'powstanie przy pierwszym uruchomieniu, to kilka minut',{konieczne:false}))
  }
  w.push(wiersz('Próbny zegarek',portNasz||portWolny,portNasz?'działa w otwartym wydaniu':portWolny?'port 8191 wolny':'port 8191 zajęty',{konieczne:false,rada:'One otworzy się bez próbnego zegarka. Zamknij drugie wydanie, jeśli chcesz go użyć.'}))
  try{
    const m=miejsce(jest?kopia.dir:dirname(kopia.dir.replace(/[\\/]+$/,''))),gb=Number(m.bavail)*Number(m.bsize)/1e9
    w.push(wiersz('Miejsce na dysku',gb>=2,gb.toLocaleString('pl-PL',{maximumFractionDigits:gb<10?1:0})+' GB wolne',{rada:'Zwolnij co najmniej 2 GB.'}))
  }catch{}
  const pillow=await wykonaj(process.platform==='win32'?'python.exe':'python3',['-I','-c','import PIL;print(PIL.__version__)']).catch(()=>null)
  w.push(wiersz('Zdjęcia (Pillow)',!!pillow,pillow?'wersja '+pillow:'brak',{konieczne:false,rada:'Bez tego dodatku One nie przyjmie zdjęcia. Reszta działa.'}))
  if(poprzednia)w.push(wiersz('Powrót',existsSync(join(poprzednia.dir,'one/zywe/start.mjs')),existsSync(join(poprzednia.dir,'one/zywe/start.mjs'))?'poprzednie wydanie '+poprzednia.sha.slice(0,8)+' jest na miejscu':'nie ma folderu poprzedniego wydania',{konieczne:false,rada:'Nie usuwaj folderów wydań. Tu powrót nie jest możliwy.'}))
  return {gotowe:w.every(x=>x.ok||!x.konieczne),wiersze:w}
}

// Manifest czyta samo wydanie, własnym programem. Starsze wydania go nie mają i to nie jest błąd.
export async function manifest(dir,wykonaj=uruchom){
  if(!existsSync(join(dir,'one/convergence/manifest.mjs')))return null
  try{return JSON.parse(await wykonaj(process.execPath,['--no-warnings','one/convergence/manifest.mjs','--json'],{cwd:dir}))}catch{return null}
}
