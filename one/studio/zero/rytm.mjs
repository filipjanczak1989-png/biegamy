// Jedynie zegar symulatora. Brak wejścia z maszyn, kont, prędkości i sterowania.
import {okresy} from './potwierdzenie.mjs'
const otwarte=new Set()
export function rytm(req,res){
 const hz=Number(req.url.slice('/zero/rytm/'.length)),ms=1000/hz
 if(req.method!=='GET'||req.headers['sec-fetch-site']!=='same-origin'||req.headers.accept!=='text/event-stream'||!okresy.includes(ms)){
  res.writeHead(403).end();return
 }
 if(otwarte.size>=4){res.writeHead(429).end();return}
 otwarte.add(res)
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
 let timer,nr=0
 const poczatek=performance.now()
 function koniec(){clearTimeout(timer);otwarte.delete(res)}
 res.once('close',koniec)
 function takt(){
  if(res.destroyed){koniec();return}
  // Znacznik chwili wygenerowania. Bez nadganiania pominiętych taktów.
  const t=performance.now()
  nr=Math.max(nr+1,Math.floor((t-poczatek)/ms)+1)
  if(!res.write('data: '+JSON.stringify([nr,Math.floor(performance.timeOrigin+t)])+'\n\n')){
   koniec();res.end();return
  }
  timer=setTimeout(takt,Math.max(1,poczatek+nr*ms-performance.now()))
 }
 takt()
}
