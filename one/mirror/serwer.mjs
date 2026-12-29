import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {join,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {nowa,krok,czas,licz,widok} from '../studio/lustro.mjs'
import {RUCH} from '../studio/ruch.mjs'
import {przySesji,DOMYSLNE} from '../studio/wieslaw.mjs'
import {sprawdzZdarzenie,WERSJA} from '../studio/kontrakt.mjs'
import {biblioteka} from './lab.mjs'

const adres=process.argv[2],demo=!adres||process.argv[3]==='--syntetyczne'
if(adres&&!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(adres))throw Error('Tylko lokalne laboratorium One')
const katalog={...Object.fromEntries(biblioteka.map(({n,opis,limit})=>[n,{opis,uwaga:limit,wzorzec:'laboratorium'}])),...RUCH}
const klucz=randomUUID(),model=process.env.BM_MODEL||fileURLToPath(new URL('../../model/',import.meta.url))
let stan=nowa(Date.now()),serie=[],zeton,nr=0,origin,zajete=false
async function one(q){
 const r=await fetch(adres+'/v1',{method:'POST',redirect:'error',headers:{Origin:adres,'Content-Type':'application/json'},
 body:JSON.stringify({typ:'urzadzenie',q:{wersja:WERSJA,...q}}),signal:AbortSignal.timeout(3500)})
 if(!r.ok){if(r.status===401)zeton=null;throw Error()}
 return r.json()
}
async function odpowiedz(q){
 const t=Date.now(),{co}=q
 if(adres&&!zeton){
  if(co==='paruj'&&typeof q.kod==='string'&&/^\d{10}$/.test(q.kod)){const d=await one({paruj:q.kod});if(d.rola!=='lustro')throw Error();zeton=d.zeton}
  if(!zeton){if(co==='paruj')throw Error();return {s:{etap:'parowanie'}}}
 }
 let typ='sesja',dane={co}
 if(co==='stan'||co==='paruj'){typ='obecnosc';dane={stan:'gotowe',program:demo?'symulator':'Mirror Next'}}
 else if(co==='licz'){typ='cwiczenie';dane={powtorzen:q.ile,pewnosc:q.pew}}
 else if(co==='zapisz')dane=q.sekundy!==undefined?{co,sekundy:q.sekundy}:{co,powt:q.powt,...(typeof q.kg==='number'?{kg:q.kg,rir:typeof q.rir==='number'?q.rir:null}:{})}
 else if(co==='wybierz'&&stan.etap==='wybor'&&!adres&&Number.isInteger(q.i)&&q.i>=0&&q.i<=biblioteka.length+1){
  const test=q.i===biblioteka.length+1
  const lista=test?[0,1,3,3,4,9,0,0,0,0,0]:q.i===biblioteka.length?[37,0,6,9]:[q.i]
  serie=lista.map((i,blok)=>{
   const {n,sekundy}=biblioteka[i]
   return {nazwa:n,runda:1,rund:1,uklad:'serie',powt:sekundy?null:test?[20,10,10,10,20,0,20,1,1,1,1][blok]:5,
    sekundy:test&&sekundy?60:sekundy,kg:null,rir:null,przerwa:15,blok}
  })
  dane.plan='demo'
 }else if(!['gotowe','stoj','koniecSerii','pauza','wznow','dalej','dluzej','zakoncz','potwierdz','pomin'].includes(co))throw Error()
 sprawdzZdarzenie('lustro',typ,dane)
 if(adres){
  if(typ!=='obecnosc'&&!/^[a-f0-9]{64}$/.test(q.etap))throw Error()
  const o=await one({odcinek:typ==='obecnosc'?'stan':q.etap,zeton,nr:nr=Math.max(nr+1,t),zdarzenie:typ,dane})
  if(o.polecenia.some(p=>p.typ==='stop')){zeton=null;throw Error()}
  if(o.stan.sila&&!o.odcinek)return {s:{etap:'wolne'}}
  return {s:o.stan.sila??{etap:'wolne'},w:o.stan.wieslaw,znak:o.odcinek}
 }
 stan=typ==='obecnosc'?czas(stan,serie,t):typ==='cwiczenie'?licz(stan,serie,dane,t):krok(stan,serie,dane,t)
 if(stan.etap==='koniec'){stan=nowa(t);serie=[]}
 const s=widok(stan,serie,t,{katalog})
 if(serie.length===11&&s.cwiczenie){
  s.proba=['20 przysiadów','10 pompek','10 wykroków · lewa noga','10 wykroków · prawa noga','20 wspięć','60 sekund','19 pełnych i jeden niepełny','Próba zerowa · popraw ubranie','Próba zerowa · zawiąż but','Próba zerowa · wyjdź z kadru','Próba zerowa · druga osoba tylko za zgodą'][s.seria-1]
  s.zerowa=s.seria>=8
 }
 return {s,w:przySesji(s,{...DOMYSLNE,zart:'bez'})}
}
const pliki={'/diagnostyka.mjs':'diagnostyka.mjs','/lab.mjs':'lab.mjs','/':'index.html','/styl.css':'styl.css','/app.mjs':'app.mjs','/ruch.mjs':'ruch.mjs','/obraz.mjs':'obraz.mjs','/wymowa.mjs':'../wymowa.mjs','/glos.mjs':'../glos.mjs','/w.webp':'../media/czeslaw.webp'}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.webp':'image/webp'}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Permissions-Policy','camera=(self), microphone=(), geolocation=()')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; script-src 'self' 'wasm-unsafe-eval'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
 res.setHeader('Referrer-Policy','no-referrer')
 if('http://'+req.headers.host!==origin)return res.writeHead(403).end()
 const u=req.url
 try{
  if(req.method==='GET'){
   const f=Object.hasOwn(pliki,u)?new URL(pliki[u],import.meta.url):/^\/model\/(pose\.task|vision_bundle\.mjs|wasm\/vision_wasm_(nosimd_)?internal\.(js|wasm))$/.test(u)?join(model,u.slice(7)):null
   if(!f)return res.writeHead(404).end()
   const b=await readFile(f)
   return res.writeHead(200,{'Content-Type':mime[extname(String(f))]||'application/octet-stream'}).end(b)
  }
  if(req.method!=='POST'||u!=='/stan'||req.headers.origin!==origin||req.headers['x-key']!==klucz||req.headers['content-type']!=='application/json'||zajete)return res.writeHead(403).end()
  let b=''
  for await(const part of req){b+=part;if(b.length>512)throw Error()}
  if(zajete)throw Error()
  zajete=true
  try{const wynik=await odpowiedz(JSON.parse(b));res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({studio:!!adres,demo,...wynik}))}
  finally{zajete=false}
 }catch{res.writeHead(400).end()}
})
server.listen(0,'127.0.0.1',()=>{origin='http://127.0.0.1:'+server.address().port;console.log(origin+'/#'+klucz)})
