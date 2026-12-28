import {createServer,request} from 'node:https'
import {request as http} from 'node:http'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'
import {parowanie} from './parowanie.mjs'
import {kontaOsob,otworz,przygotujUlice} from './serwer.mjs'
import {OSOBY,ORG} from './obsada.mjs'
const html='<!doctype html><html lang="pl"><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"><title>BiegaMy Mobile Alpha</title><body style="font:20px system-ui;background:#101014;color:white;padding:8%"><h1>BiegaMy One</h1><p id="opis">Laboratorium domowe</p><button style="font:inherit;background:#ff803c;padding:18px;border-radius:20px">Połącz telefon</button><script src="/para.js"></script>'
const js=`const id=location.hash.slice(1);history.replaceState(null,'','/para')
const opis=document.querySelector('p'),b=document.querySelector('button')
if(!['filip','kasia'].includes(id)){opis.textContent='Zeskanuj aktualny kod z BiegaMy Centrum.';b.hidden=true}
else opis.textContent='Połącz jako '+(id==='filip'?'Filip':'Kasia')+' · dane syntetyczne · sesja 60 minut'
b.onclick=async()=>{const kod=prompt('Kod jednorazowy z Centrum');if(!kod)return;b.disabled=true;try{const r=await fetch('/para',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,kod})});if(!r.ok)throw Error();location.replace('/')}catch{opis.textContent='Brak połączenia lub kod wygasł. Poproś o nowy kod.'}}`
async function body(req,max){
 const parts=[];let n=0
 for await(const b of req){n+=b.length;if(n>max)throw Error();parts.push(b)}
 return Buffer.concat(parts)
}
// Odbiór tylko przez loopback. Adres certyfikatu nie jest adresem nasłuchu.
export async function brama({dom,dir,tlsDir}){
 if(!process.argv.includes('--director')||!process.env.BM_ONE_ALPHA||!dir||!tlsDir||!dom)throw Error('Brak konfiguracji odbioru')
 const ip='127.0.0.1',tls=n=>readFileSync(join(tlsDir,n))
 const p=parowanie(),konta=kontaOsob(dir,OSOBY)
 const trasa=ks=>p.osoby(ks).map(({konto:id,email,haslo,kod})=>{
   const o=OSOBY.find(o=>o.id===id)
   return {nazwa:o.nazwa,opis:'Konto laboratoryjne',email,haslo,kod,wejscia:o.role.map(rola=>({org:ORG,rola,nazwa:rola==='wlasciciel'?'właściciel':rola}))}
 })
 const {ulica}=JSON.parse(readFileSync(join(dir,'stan.json')))
 przygotujUlice(ulica,ORG,OSOBY)
 const ssl={key:tls('serwer.key'),cert:tls('serwer.pem'),minVersion:'TLSv1.2',requestTimeout:15000,headersTimeout:10000}
 const lab=await otworz(dir,konta,{trasa,ulica,director:true,paraOne:adres=>{
   if(adres!==lab.adres)throw Error('Obcy adres One')
   return p.doOne()
 }})
 const [handler]=lab.http.listeners('request')
 lab.http.off('request',handler)
 lab.http.on('request',(req,res)=>{
   try{p.wniosek(req.headers['x-pair'],()=>handler(req,res))}catch{res.writeHead(403).end()}
 })
 let origin
 const server=createServer(ssl,(q,r)=>void serve(q,r).catch(()=>{if(!r.headersSent)r.writeHead(403);r.end()}))
 server.maxConnections=36
 async function serve(q,r){
  const u=q.url,m=q.method,h=q.headers,addr=q.socket.remoteAddress
  const deny=()=>r.writeHead(403).end()
  r.setHeader('Cache-Control','no-store, private')
  r.setHeader('Referrer-Policy','no-referrer')
  r.setHeader('X-Content-Type-Options','nosniff')
  r.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), bluetooth=()')
  r.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; worker-src 'self'")
  if(addr!=='127.0.0.1'||'https://'+h.host!==origin||!['GET','POST'].includes(m)||!/^\/[a-zA-Z0-9_./?=&%-]*$/.test(u)||u.includes('..')||u.startsWith('//')||(h['service-worker']!==undefined&&(m!=='GET'||u!=='/one-sw.js'||h['service-worker']!=='script')))return deny()
  if(m==='POST'&&(h.origin!==origin||h['content-type']!=='application/json'))return deny()
  if(m==='GET'&&(u==='/para'||u==='/para.js'))return r.writeHead(200,{'Content-Type':u==='/para'?'text/html; charset=utf-8':'text/javascript; charset=utf-8'}).end(u==='/para'?html:js)
  if(m==='POST'&&u==='/para'){
    const {id,kod}=JSON.parse(await body(q,256))
    const token=p.potwierdz(kod,id)
    return r.writeHead(204,{'Set-Cookie':'__Host-OneLab='+token+'; Max-Age=3600; Secure; HttpOnly; SameSite=Strict; Path=/'}).end()
  }
  const token=h.cookie?.match(/(?:^|; )__Host-OneLab=([\w-]{43})(?:;|$)/)?.[1]
  const osoba=p.wniosek(token,()=>p.osoby(konta)[0])
  if(!osoba)return deny()
  const auth=u.startsWith('/auth/v1/')
  if(auth&&!((m==='POST'&&/^\/auth\/v1\/(token\?grant_type=(password|refresh_token)|logout\?scope=local|factors\/[\w-]+\/(challenge|verify))$/.test(u))||(m==='GET'&&u==='/auth/v1/user')))return deny()
  if(!auth&&m==='POST'&&!['/v1','/v1/foto'].includes(u))return deny()
  const data=m==='POST'?await body(q,u==='/v1/foto'?1400000:4096):null
  if(auth&&u.endsWith('=password')&&JSON.parse(data).email!==osoba.email)return deny()
  const headers={'content-type':'application/json',origin:lab.adres}
  if(!auth&&h['x-one-api']!==undefined){
    if(!/^[1-9][0-9]{0,8}$/.test(h['x-one-api']))return deny()
    headers['x-one-api']=h['x-one-api']
  }
  if(auth){for(const k of ['apikey','authorization'])if(h[k])headers[k]=h[k]}
  else headers['x-pair']=token
  if(data)headers['content-length']=data.length
  p.wniosek(token,()=>{})
  const upstream=http(new URL(auth?lab.adresWydawcy:lab.adres).origin,{path:u,method:m,headers,timeout:25000},resp=>{
    try{p.wniosek(token,()=>{})}catch{resp.resume();return deny()}
    for(const k of ['content-type'])if(resp.headers[k]&&(!auth||k==='content-type'))r.setHeader(k,resp.headers[k])
    r.writeHead(resp.statusCode)
    resp.on('error',()=>r.destroy()).pipe(r)
  })
  upstream.on('timeout',()=>upstream.destroy()).on('error',()=>{if(!r.headersSent)r.writeHead(502);r.end()})
  r.once('close',()=>upstream.destroy())
  upstream.end(data)
 }
 async function zamknij(){if(server.listening){server.closeAllConnections();server.close();await once(server,'close')}await lab.zamknij()}
 try{
  server.listen(0,ip)
  await once(server,'listening')
  origin='https://'+dom+':'+server.address().port
  const opcje={host:ip,port:server.address().port,headers:{host:new URL(origin).host},ca:tls('dom.pem'),servername:'',checkServerIdentity:undefined}
  const {checkServerIdentity}=await import('node:tls')
  opcje.checkServerIdentity=(_,cert)=>checkServerIdentity(dom,cert)
  await new Promise((ok,fail)=>{const a=request({...opcje,path:'/para',timeout:5000},r=>{r.resume();r.statusCode===200?ok():fail(Error('HTTPS'))});a.on('error',fail).on('timeout',()=>a.destroy()).end()})
  return {origin,opcje,zamknij,zapros:p.zapros,wyloguj:p.wyloguj,aktywne:p.lista}
 }catch(e){await zamknij();throw e}
}