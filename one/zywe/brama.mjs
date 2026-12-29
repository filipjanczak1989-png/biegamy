import {createServer,request} from 'node:https'
import {request as http} from 'node:http'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'
import {parowanie} from './parowanie.mjs'
import {kontaOsob,otworz,przygotujUlice} from './serwer.mjs'
import {OSOBY,ORG} from './obsada.mjs'

// Brama telefonów: HTTPS przed One z żywego laboratorium. Telefon wchodzi tylko po jednorazowym zaproszeniu i widzi tylko konto swojej osoby.
// Domyślnie słucha na 127.0.0.1. Domowe Wi-Fi wymaga jawnego adresu w wywołaniu i tego samego adresu w BM_ONE_LAN. Zapory, routera ani
// certyfikatów nikt stąd nie zmienia. Zasady i pola: one/zywe/TELEFONY.md.
const czytaj=n=>readFileSync(new URL(n,import.meta.url)),STRONA=czytaj('para.html'),SKRYPT=czytaj('para.js')
const BEZ_PAROWANIA=new Set(['/aplikacja.webmanifest','/ikona-192.png','/ikona-512.png','/ikona-maska-192.png','/ikona-maska-512.png','/ikona-ios.png'])
const DOMOWY=/^(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/
const NAZWY_ROL={zawodnik:'zawodnik',trener:'trener',wlasciciel:'właściciel'}
export function adresNasluchu(nasluch,zgoda){
  const {adres='127.0.0.1',port=0}=nasluch??{}
  if(adres!=='127.0.0.1'&&(!DOMOWY.test(adres)||zgoda!==adres))throw Error('Adres poza tym komputerem wymaga jawnej zgody (BM_ONE_LAN)')
  if(!Number.isInteger(port)||port&&(port<1024||port>65535))throw Error('Niepoprawny port')
  return {adres,port}
}
const nazwaTelefonu=(ua='')=>/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Komputer z Windows':'Urządzenie'
async function tresc(q,limit){
  const czesci=[]
  let n=0
  for await(const c of q){n+=c.length;if(n>limit)throw Error('Za dużo danych');czesci.push(c)}
  return Buffer.concat(czesci)
}
export async function brama({dom,dir,tlsDir,nasluch}){
  if(!process.argv.includes('--director')||!process.env.BM_ONE_ALPHA||!dir||!tlsDir||!dom)throw Error('Brak konfiguracji odbioru')
  const gdzie=adresNasluchu(nasluch,process.env.BM_ONE_LAN),tls=n=>readFileSync(join(tlsDir,n))
  const p=parowanie({plik:join(dir,'telefony.json')}),konta=kontaOsob(dir,OSOBY)
  const {ulica}=JSON.parse(readFileSync(join(dir,'stan.json')))
  przygotujUlice(ulica,ORG,OSOBY)
  const lab=await otworz(dir,konta,{ulica,director:true,telefon:p.dostawca,paraOne:adres=>{
    if(adres!==lab.adres)throw Error('Obcy adres One')
    return p.doOne()
  }})
  // Sam One za bramą też nie rozmawia z nikim bez znaku połączonego urządzenia.
  const [obsluga]=lab.http.listeners('request')
  lab.http.off('request',obsluga)
  lab.http.on('request',(req,res)=>{
    if(req.method==='GET'&&BEZ_PAROWANIA.has(req.url))return obsluga(req,res)
    try{p.wniosek(req.headers['x-pair'],()=>obsluga(req,res))}catch{res.writeHead(403).end()}
  })
  const profil=id=>{
    const o=OSOBY.find(o=>o.id===id)
    return {nazwa:o.nazwa,wejscia:Object.keys(NAZWY_ROL).filter(r=>o.role.includes(r)).map(rola=>({org:ORG,rola,nazwa:NAZWY_ROL[rola]}))}
  }
  let origin
  const serwer=createServer({key:tls('serwer.key'),cert:tls('serwer.pem'),minVersion:'TLSv1.2',requestTimeout:15000,headersTimeout:10000},
    (q,r)=>void obsluz(q,r).catch(()=>{if(!r.headersSent)r.writeHead(403);r.end()}))
  serwer.maxConnections=36
  async function obsluz(q,r){
    const u=q.url,m=q.method,h=q.headers,skad=q.socket.remoteAddress?.replace('::ffff:','')
    const odmow=()=>r.writeHead(403).end()
    r.setHeader('Cache-Control','no-store, private')
    r.setHeader('Referrer-Policy','no-referrer')
    r.setHeader('X-Content-Type-Options','nosniff')
    r.setHeader('Permissions-Policy','camera=(), microphone=(self), geolocation=(), bluetooth=()')
    r.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; worker-src 'self'")
    const swoj=skad==='127.0.0.1'||gdzie.adres!=='127.0.0.1'&&DOMOWY.test(skad??'')
    if(!swoj||'https://'+h.host!==origin||!['GET','POST'].includes(m)||!/^\/[a-zA-Z0-9_./?=&%-]*$/.test(u)||u.includes('..')||u.startsWith('//')||
      h['service-worker']!==undefined&&(m!=='GET'||u!=='/one-sw.js'||h['service-worker']!=='script'))return odmow()
    if(m==='POST'&&(h.origin!==origin||h['content-type']!=='application/json'))return odmow()
    if(m==='GET'&&u==='/para')return r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(STRONA)
    if(m==='GET'&&u==='/para.js')return r.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(SKRYPT)
    const ciasteczko=(znak,s)=>'__Host-OneLab='+znak+'; Max-Age='+s+'; Secure; HttpOnly; SameSite=Strict; Path=/'
    if(m==='POST'&&u==='/para'){
      const dane=JSON.parse(await tresc(q,256)),znak=p.potwierdz(dane.kod,dane.id,{nazwa:nazwaTelefonu(h['user-agent'])})
      const id=p.wniosek(znak,()=>p.osoby(konta)[0].konto)
      return r.writeHead(200,{'Set-Cookie':ciasteczko(znak,30*86400),'Content-Type':'application/json'}).end(JSON.stringify(profil(id)))
    }
    const znak=h.cookie?.match(/(?:^|; )__Host-OneLab=([\w-]{43})(?:;|$)/)?.[1]
    let polaczony=true
    try{p.wniosek(znak,()=>{})}catch{polaczony=false}
    if(m==='POST'&&u==='/para/odlacz'){
      await tresc(q,16)
      p.rozlacz(znak)
      return r.writeHead(204,{'Set-Cookie':ciasteczko('',0)}).end()
    }
    // Przeglądarka pobiera opis aplikacji i ikony bez ciasteczka. Nie ma w nich niczego o osobie.
    if(!polaczony&&!(m==='GET'&&BEZ_PAROWANIA.has(u))){
      if(m==='GET'&&h['sec-fetch-mode']==='navigate')return r.writeHead(303,{Location:'/para'}).end()
      // Ta jedna odmowa mówi stronie, dlaczego. Czym innym jest brak uprawnień, a czym innym odłączony telefon.
      return r.writeHead(403,{'Content-Type':'application/json'}).end('{"odlaczony":true}')
    }
    // Jednorazowy dowód wejścia dla osoby, do której należy ten telefon. Dalej idzie zwykłą drogą: wejscie {typ:'zaloguj'}.
    if(m==='POST'&&u==='/para/dowod'){
      await tresc(q,16)
      const dowod=p.wniosek(znak,p.dowod)
      return r.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({dowod}))
    }
    // Logowanie hasłem i drugim składnikiem nie przechodzi przez bramę w ogóle.
    if(m==='POST'&&!['/v1','/v1/foto'].includes(u))return odmow()
    const dane=m==='POST'?await tresc(q,u==='/v1/foto'?1400000:64000):null
    const naglowki={'content-type':'application/json',origin:lab.adres}
    if(h['x-one-api']!==undefined){
      if(!/^[1-9][0-9]{0,8}$/.test(h['x-one-api']))return odmow()
      naglowki['x-one-api']=h['x-one-api']
    }
    if(dane)naglowki['content-length']=dane.length
    const cel=polaczony?znak:null
    if(cel)naglowki['x-pair']=cel
    // Sprawdzamy jeszcze raz po odebraniu treści i przed oddaniem odpowiedzi: telefon mógł zostać w tym czasie odłączony.
    const nadal=()=>{if(cel)p.wniosek(cel,()=>{})}
    nadal()
    const dalej=http(lab.adres,{path:u,method:m,headers:naglowki,timeout:25000},w=>{
      try{nadal()}catch{w.resume();return r.writeHead(403,{'Content-Type':'application/json'}).end('{"odlaczony":true}')}
      if(w.headers['content-type'])r.setHeader('content-type',w.headers['content-type'])
      // Pliki wydania mają numer w adresie i nie zawierają danych osoby. Bez pamięci telefon pobierałby półtorej setki plików przy każdym starcie.
      if(u.startsWith('/alpha/v/')&&w.statusCode===200&&w.headers['cache-control'])r.setHeader('Cache-Control',w.headers['cache-control'])
      // Strona dla sparowanego telefonu niesie dokładny adres, pod którym ta brama ją wydała. Tylko pod nim wolno włączyć dyktowanie na urządzeniu
      // (glos-telefon.mjs, zatwierdzonyTelefon). Samo HTTPS ani adres podany w pasku niczego nie włącza.
      if(cel&&u==='/'&&w.statusCode===200&&/^text\/html/.test(w.headers['content-type']??'')){
        const czesci=[]
        return void w.on('data',c=>czesci.push(c)).on('error',()=>r.destroy()).on('end',()=>r.writeHead(200).end(Buffer.concat(czesci).toString('utf8').replace('<html lang="pl"','<html lang="pl" data-glos-origin="'+origin+'"')))
      }
      r.writeHead(w.statusCode)
      w.on('error',()=>r.destroy()).pipe(r)
    })
    dalej.on('timeout',()=>dalej.destroy()).on('error',()=>{if(!r.headersSent)r.writeHead(502);r.end()})
    r.once('close',()=>dalej.destroy())
    dalej.end(dane)
  }
  async function zamknij(){
    if(serwer.listening){serwer.closeAllConnections();serwer.close();await once(serwer,'close')}
    await lab.zamknij()
  }
  try{
    serwer.listen(gdzie.port,gdzie.adres)
    await once(serwer,'listening')
    origin='https://'+dom+':'+serwer.address().port
    const {checkServerIdentity}=await import('node:tls')
    const opcje={host:gdzie.adres,port:serwer.address().port,headers:{host:new URL(origin).host},ca:tls('dom.pem'),servername:'',checkServerIdentity:(_,cert)=>checkServerIdentity(dom,cert)}
    await new Promise((ok,zle)=>{const a=request({...opcje,path:'/para',timeout:5000},w=>{w.resume();w.statusCode===200?ok():zle(Error('HTTPS'))});a.on('error',zle).on('timeout',()=>a.destroy()).end()})
    return {origin,opcje,zamknij,zapros:p.zapros,wyloguj:p.wyloguj,odwolaj:p.odwolaj,telefony:p.lista,aktywne:()=>[...new Set(p.lista().map(u=>u.id))]}
  }catch(e){await zamknij();throw e}
}
