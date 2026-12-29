// Jedynie laboratorium Director. Statyczna lista GET. Nie istnieje endpoint odbierający obraz.
import {readFileSync} from 'node:fs'
const pliki=new Map(['panel.mjs','kontrakt.mjs','sport.mjs','odczyt.mjs','silnik.mjs','panel.css'].map(n=>[n,n]))
for(const [n,p] of Object.entries({
 'ocr.js':'tesseract.js/dist/tesseract.esm.min.js',
 'worker.js':'tesseract.js/dist/worker.min.js',
 'core.js':'tesseract.js-core/tesseract-core-lstm.wasm.js',
 'eng.traineddata.gz':'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
 'pol.traineddata.gz':'@tesseract.js-data/pol/4.0.0_best_int/pol.traineddata.gz'
}))pliki.set(n,'node_modules/'+p)
export function zasob(req,res){
 const nazwa=req.url.slice('/ocr-lab/'.length)
 if(req.method!=='GET'||!pliki.has(nazwa))return res.writeHead(404).end()
 try{
  const dane=readFileSync(new URL(pliki.get(nazwa),import.meta.url))
  if(nazwa==='worker.js')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'")
  res.writeHead(200,{'Cross-Origin-Resource-Policy':'same-origin','Content-Type':nazwa.endsWith('.gz')?'application/octet-stream':nazwa.endsWith('.css')?'text/css':'text/javascript;charset=utf-8'}).end(dane)
 }catch{res.writeHead(503).end()}
}
export const znacznik=html=>html.replace('<title>','<meta name="one-ocr-lab" content="/ocr-lab/panel.mjs"><link rel="stylesheet" href="/ocr-lab/panel.css"><title>')
