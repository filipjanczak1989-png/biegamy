// Skaner w aplikacji Alfa. Statyczna lista GET. Nie istnieje endpoint odbierający obraz: odczyt odbywa się w przeglądarce osoby.
// Silnik (Tesseract, licencja Apache 2.0) instaluje node one/instaluj.mjs z przypiętych paczek. Zanim wyjdzie do przeglądarki, skrót każdego
// pliku musi zgadzać się z listą niżej. Bez silnika skanera nie ma na ekranie, a import plików GPX i TCX działa dalej.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const pliki=new Map(['panel.mjs','kontrakt.mjs','sport.mjs','odczyt.mjs','silnik.mjs','panel.css'].map(n=>[n,n]))
for(const [n,p] of Object.entries({
 'ocr.js':'tesseract.js/dist/tesseract.esm.min.js',
 'worker.js':'tesseract.js/dist/worker.min.js',
 'core.js':'tesseract.js-core/tesseract-core-lstm.wasm.js',
 'eng.traineddata.gz':'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
 'pol.traineddata.gz':'@tesseract.js-data/pol/4.0.0_best_int/pol.traineddata.gz'
}))pliki.set(n,'node_modules/'+p)
const SKROTY=Object.freeze({
 'ocr.js':'64871d76c75609fd5413b88a8171e2ef40deedd77d5875ba23df104b2d05eb29',
 'worker.js':'576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d',
 'core.js':'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680',
 'eng.traineddata.gz':'45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91',
 'pol.traineddata.gz':'a20fdec4ff99d8f8e84c708da3e42a4e935c26863055a0ed88aef5c66a59b91b'
})
export const zgodny=(nazwa,dane)=>createHash('sha256').update(dane).digest('hex')===SKROTY[nazwa]
// Gotowe pliki silnika zostają w pamięci: to, co przeszło kontrolę, jest dokładnie tym, co wychodzi do przeglądarki.
let silnik
export function gotowy(czytaj=n=>readFileSync(new URL(pliki.get(n),import.meta.url))){
 if(silnik===undefined)try{
  const l=new Map(Object.keys(SKROTY).map(n=>[n,czytaj(n)]))
  silnik=[...l].every(([n,d])=>zgodny(n,d))?l:null
 }catch{silnik=null}
 return silnik!==null
}
// Własne pliki skanera wchodzą do numeru wydania, tak jak reszta aplikacji.
export const tresci=()=>[String(gotowy()),...[...pliki].filter(([n])=>!Object.hasOwn(SKROTY,n)).map(([,p])=>readFileSync(new URL(p,import.meta.url)))]
export function zasob(req,res){
 const nazwa=req.url.slice('/ocr-lab/'.length)
 if(req.method!=='GET'||!pliki.has(nazwa))return res.writeHead(404).end()
 try{
  if(!gotowy())return res.writeHead(503).end()
  const dane=silnik.get(nazwa)??readFileSync(new URL(pliki.get(nazwa),import.meta.url))
  if(nazwa==='worker.js')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'")
  res.writeHead(200,{'Cross-Origin-Resource-Policy':'same-origin','Content-Type':nazwa.endsWith('.gz')?'application/octet-stream':nazwa.endsWith('.css')?'text/css':'text/javascript;charset=utf-8'}).end(dane)
 }catch{res.writeHead(503).end()}
}
export const znacznik=html=>html.replace('<title>','<meta name="one-ocr-lab" content="'+(gotowy()?'/ocr-lab/panel.mjs"><link rel="stylesheet" href="/ocr-lab/panel.css':'')+'"><title>')
