// Zastępcze wejście do prób: robi to, co na serwerze robi Tailscale Serve. Certyfikat HTTPS i podpisana tożsamość osoby. Tylko do laboratorium.
// Użycie: node proba-wejscie.mjs <port> <katalog z k.pem i c.pem> <nazwa hosta>. Kto wchodzi, mówi plik `kto` w tym katalogu (domyślnie filip@test).
import https from 'node:https'
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const [port,kat,host,cel='47313']=process.argv.slice(2)
https.createServer({key:readFileSync(join(kat,'k.pem')),cert:readFileSync(join(kat,'c.pem'))},(req,res)=>{
  let kto='filip@test'
  try{kto=readFileSync(join(kat,'kto'),'utf8').trim()}catch{}
  // Nagłówka z zewnątrz Serve nie przepuszcza: zawsze wpisuje własny.
  const q=http.request({hostname:'127.0.0.1',port:cel,path:req.url,method:req.method,headers:{...req.headers,host,'tailscale-user-login':kto}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)})
  q.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
  res.on('close',()=>{if(!res.writableFinished)q.destroy()})
  req.pipe(q)
}).listen(Number(port),'127.0.0.1',()=>console.log('wejście gotowe'))
