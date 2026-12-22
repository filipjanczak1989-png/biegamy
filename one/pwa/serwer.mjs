import http from 'node:http'
import {readFileSync} from 'node:fs'
import {join,extname} from 'node:path'

const mime={'.txt':'text/plain','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}
export function serwer(dir){
  // Lista jest generowana razem z wydaniem. Żądanie nigdy nie wyznacza ścieżki na dysku.
  const worker=readFileSync(join(dir,'sw.js'),'utf8')
  const [,wersja,json]=worker.match(/^const wersja="([a-f0-9]{16})",pliki=(\{.*\})$/m)
  const pliki=new Map()
  for(const url of [...Object.keys(JSON.parse(json)),'/sw.js']){
    const f=url==='/'?'index.html':url.slice(1)
    if(!/^([a-z0-9_-]+\/)*[a-z0-9_.-]+\.[a-z]+$/.test(f)||!Object.hasOwn(mime,extname(f)))throw Error('Nieznany plik')
    pliki.set(url,[mime[extname(f)],readFileSync(join(dir,f))])
  }
  const s=http.createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'")
    res.setHeader('X-Content-Type-Options','nosniff')
    if(req.url.startsWith('/world/'))res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), bluetooth=()')
    res.setHeader('Referrer-Policy','no-referrer')
    if(req.headers.host!=='127.0.0.1:'+req.socket.localPort)return res.writeHead(403).end()
    if(req.method!=='GET')return res.writeHead(405).end()
    const wpis=pliki.get(req.url)
    if(!wpis)return res.writeHead(404).end()
    res.setHeader('X-One-Demo',wersja)
    res.writeHead(200,{'Content-Type':wpis[0]}).end(wpis[1])
  })
  return s
}

export function nasluch(s,port){
  return new Promise((ok,blad)=>{
    s.once('error',blad)
    s.listen(port,'127.0.0.1',()=>{s.off('error',blad);ok(s.address().port)})
  })
}
