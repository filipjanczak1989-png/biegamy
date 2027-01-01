// Pierwszy plik paczki. Sam robi jak najmniej: wybiera zainstalowane wydanie i oddaje mu pracę. Gdy czynne wydanie nie daje się wczytać, próbuje poprzedniego.
// W paczce leży obok folderu „wersje” jako uruchom.mjs i nie zmienia się przy aktualizacjach.
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const tu=dirname(fileURLToPath(import.meta.url)),rodzaj=(()=>{try{return JSON.parse(readFileSync(join(tu,'paczka.json'),'utf8')).rodzaj}catch{return 'prywatna'}})()
const baza=process.env.BIEGAMY_DANE??(process.platform==='win32'?join(process.env.LOCALAPPDATA??join(homedir(),'AppData','Local'),'BiegaMy Dom'):join(homedir(),'.biegamy-dom'))
const stan=(()=>{try{return JSON.parse(readFileSync(join(baza,'centrum.json'),'utf8'))}catch{return {}}})()
const numer=n=>/^\d+\.\d+\.\d+$/.test(n),wieksza=(a,b)=>{const [x,y]=[a,b].map(v=>v.split('.').map(Number));return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]}
const miejsca=[join(tu,'wersje'),join(baza,'wersje')],lista=new Map()
for(const m of miejsca)if(existsSync(m))for(const n of readdirSync(m))if(numer(n)&&existsSync(join(m,n,'one','prywatne','centrum.mjs')))lista.set(n,join(m,n))
const kolejno=[...new Set([stan.aktywna,stan.poprzednia,...[...lista.keys()].sort(wieksza)])].filter(n=>lista.has(n)),bledy=[]
let ok=false
for(const n of kolejno)try{
  const {centrum}=await import(pathToFileURL(join(lista.get(n),'one','prywatne','centrum.mjs')).href)
  await centrum({program:tu,baza,rodzaj});ok=true;break
}catch(e){bledy.push(n+': '+(e.stack??e))}
if(!ok){
  // Okna jeszcze nie ma, więc zostawiamy zdanie tam, gdzie pokaże je skrypt startowy.
  writeFileSync(join(tmpdir(),'biegamy-blad.txt'),'BiegaMy nie uruchomiło się. Rozpakuj paczkę jeszcze raz do nowego folderu. Twoje dane są bezpieczne.')
  console.error(bledy.join('\n')||'Brak plików programu.');process.exit(1)
}
