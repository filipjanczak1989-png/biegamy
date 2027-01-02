import {readFileSync} from 'node:fs'
const release=JSON.parse(readFileSync(new URL('./release.json',pathToFileURL(process.cwd()+"/oracle.mjs"))))
import http from 'node:http'
import {pathToFileURL} from 'node:url'
const {uruchom}=await import(pathToFileURL(process.cwd()+'/one/prywatne/start.mjs'))
const {ONE_HOST:host,ONE_USERS:users,ONE_DATA:data}=process.env
if(!/^[a-z0-9.-]+\.ts\.net$/.test(host)||!users||!data?.startsWith('/'))throw Error('Ustaw ONE_HOST, ONE_USERS, ONE_DATA')
const allow=users.split(',').map(x=>x.trim()).filter(Boolean)
if(!allow.length||allow.length>2)throw Error('Podaj jeden albo dwa loginy sieci prywatnej')
process.umask(0o077)
const app=await uruchom(data,{port:0,portLogowania:0,commit:release.sha,beta:'Prywatne BiegaMy'})
const monitor=readFileSync(new URL('./edycja.js',import.meta.url))
let ostatni=0, zapisy=0
const server=http.createServer((req,res)=>{
 const fail=code=>{if(res.headersSent)return res.destroy();res.writeHead(code,{'cache-control':'no-store'}).end()}
 const h=req.headers
 if(h.host!==host||!allow.includes(h['tailscale-user-login']))return fail(403)
 if((h.origin!==undefined||!['GET','HEAD'].includes(req.method))&&h.origin!=='https://'+host)return fail(403)
 if(h['sec-fetch-site']&& !['same-origin','none'].includes(h['sec-fetch-site'])&&req.method!=='GET')return fail(403)
 if(req.url==='/edycja-live'&&req.method==='POST'){
  ostatni=Date.now();res.writeHead(204,{'cache-control':'no-store'});return res.end()
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){
  zapisy++;ostatni=Date.now()
  res.once('close',()=>{zapisy--;ostatni=Date.now()})
 }
 if(req.url==='/wersja-live'&&req.method==='GET'){
  res.writeHead(200,{'x-one-busy':zapisy||Date.now()-ostatni<120000?'1':'0','content-type':'application/json','cache-control':'no-store'})
  return res.end(JSON.stringify(release))
 }
 if(release.wieslaw&&req.method==='GET'&&/^\/wiechu\/(?:wiechu\.css|(?:wiechu|okresy|jezyk|lokalne|tempo|rozpoznanie)\.mjs)$/.test(req.url)){
  const name=req.url.slice(8)
  try{
   const bytes=readFileSync(new URL((name.startsWith('wiechu.')?'./':'./one/czeslaw/')+name,pathToFileURL(process.cwd()+"/oracle.mjs")))
   res.writeHead(200,{'content-type':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'})
   return res.end(bytes)
  }catch{return fail(404)}
 }
 const auth=req.url.startsWith('/konto-one/')
 const path=auth?req.url.slice('/konto-one'.length):req.url
 if(!/^\/(?!\/)/.test(path)||(!auth&&req.method!=='GET'&&!(req.method==='POST'&&path==='/v1')))return fail(403)
 const headers={}
 for(const k of ['content-type','authorization','apikey','accept','content-length','if-none-match','range','sec-fetch-site','sec-fetch-mode','sec-fetch-dest'])if(h[k])headers[k]=h[k]
 if(h.origin)headers.origin=app.adres
 const q=http.request({hostname:'127.0.0.1',port:new URL(auth?app.adresLogowania:app.adres).port,path,method:req.method,headers},r=>{
 const out={...r.headers,'x-frame-options':'DENY','referrer-policy':'no-referrer'}
 delete out['access-control-allow-origin']
 out['cache-control']='no-store'
 if(r.statusCode===200&&path.split('?')[0].endsWith('/pierwsze.mjs')&&req.method==='GET'&&/javascript/.test(out['content-type'])&&!out['content-encoding']){
  delete out['content-length'];delete out.etag
  res.writeHead(200,out);res.write(monitor);return r.pipe(res)
 }
 res.writeHead(r.statusCode,out);r.pipe(res)
 })
 res.once('close',()=>{if(!res.writableFinished)q.destroy()})
 q.setTimeout(30000,()=>q.destroy());q.on('error',()=>fail(502));req.pipe(q)
})
const ready=await fetch(app.adres+'/',{signal:AbortSignal.timeout(8000)})
if(!ready.ok||!(await ready.text()).includes('<html'))throw Error('One nie otwiera strony')
const login=await fetch(app.adresLogowania+'/konta',{headers:{origin:app.adres,apikey:app.wydawca.kluczPubliczny},signal:AbortSignal.timeout(8000)})
if(!login.ok||!Array.isArray((await login.json()).konta)||!app.g.sprawdz().ok)throw Error('Kontrola danych lub logowania nie powiodła się')
if(process.env.ONE_PROBE==='1'){await app.stop();process.exit(0)}
server.listen(47313,'127.0.0.1',()=>console.log('One gotowe lokalnie'))
process.once('SIGTERM',()=>{
 server.close(async()=>{await app.stop();process.exit()})
 setTimeout(()=>server.closeAllConnections(),5000).unref()
})
