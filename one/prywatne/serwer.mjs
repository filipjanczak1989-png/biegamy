// Prywatne BiegaMy na własnym serwerze: to samo One co w domu, dla dwóch osób, pod jednym prywatnym adresem HTTPS.
// Na podstawie bramy Wicedyrektora (wicedyrektor/one-oracle 8b132d23, oracle.mjs i host/brama.mjs). Zasady: one/live/LIVE.md.
//
// Ten program słucha wyłącznie na 127.0.0.1 albo na gnieździe pliku. Przed nim stoi Tailscale Serve: daje certyfikat i mówi, kto przyszedł.
// One i logowanie dostają losowe porty na 127.0.0.1, a telefon widzi jeden adres: One pod „/”, logowanie pod „/konto-one/”.
import http from 'node:http'
import {createHash} from 'node:crypto'
import {chmodSync,existsSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {uruchom} from './start.mjs'
export const PORT_SERWERA=47313,SRODOWISKO='Prywatny serwer'
const EDYCJA=120000,NAZWA=/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net(:\d{2,5})?$/
const NAGLOWKI=['content-type','authorization','apikey','accept','content-length','range','sec-fetch-site','sec-fetch-mode','sec-fetch-dest','x-one-api']
const czytaj=(p,d=null)=>{try{return JSON.parse(readFileSync(p,'utf8'))}catch{return d}}
// Numer bierzemy z paczki, a opis zmian z wydania. Bez paczki (próba z repozytorium) SHA podaje ten, kto uruchamia.
export function opisWydania(sha=null){
  const w=czytaj(new URL('../alpha/mobile/wydanie.json',import.meta.url)),p=czytaj(new URL('../../wersja.json',import.meta.url))
  return {version:w.version,sequence:w.sequence,sha:sha??p?.sha??'0'.repeat(40),database:w.database,data:p?.data??null}
}
export const zmiany=()=>czytaj(new URL('./zmiany.json',import.meta.url),[])
// Kiedy ta wersja naprawdę zaczęła działać u Was, a nie kiedy powstała.
function zapiszHistorie(plik,w,zegar){
  const h=czytaj(plik,[])
  if(h.at(-1)?.sha!==w.sha){
    h.push({version:w.version,sha:w.sha,czas:zegar()})
    writeFileSync(plik+'.nowy',JSON.stringify(h.slice(-20)),{mode:0o600})
    renameSync(plik+'.nowy',plik)
  }
  return h.at(-1)
}
// Pliki programu są te same aż do następnej wersji. Telefon pyta o nie za każdym razem, ale pobiera tylko zmienione.
const STALE=/^(text\/(javascript|css)|image\/(png|webp|svg\+xml)|font\/|application\/(font|wasm))/
export async function serwerPrywatny(dom,{host,osoby,port=PORT_SERWERA,gniazdo=null,sha=null,kalendarz=null,zegar=Date.now,pisz=()=>{},...reszta}={}){
  if(!NAZWA.test(host??''))throw Error('ONE_HOST to prywatna nazwa kończąca się na .ts.net')
  const wolno=[...new Set((osoby??[]).map(x=>x.trim()).filter(Boolean))]
  if(!wolno.length||wolno.length>2)throw Error('ONE_USERS to jeden albo dwa loginy sieci prywatnej')
  const wydanie=opisWydania(sha),adres='https://'+host
  const app=await uruchom(dom,{port:0,portLogowania:0,commit:wydanie.sha,zegar,pisz,beta:SRODOWISKO,offline:true,publiczny:adres+'/konto-one/auth/v1',...reszta})
  let historia
  try{historia=zapiszHistorie(join(dom,'live.json'),wydanie,zegar)}catch(e){await app.stop();throw e}
  let edycja=0,trwa=0
  const stale=new Map(),zajete=()=>trwa>0||zegar()-edycja<EDYCJA
  const wersja=()=>({...wydanie,uruchomiona:historia?.czas??null,zmiany:zmiany().slice(0,8),zawody:waznosc()})
  function waznosc(){
    const k=kalendarz&&czytaj(kalendarz)
    return k?{wlaczony:k.enabled===true,do:Date.parse(k.valid_until)||null}:null
  }
  function oddajStaly(req,res,out,kod,bajty){
    let z=stale.get(req.url)
    if(!z){
      z={etag:'"'+createHash('sha256').update(bajty).digest('hex').slice(0,32)+'"',bajty,gzip:/^(text|image\/svg)/.test(out['content-type'])&&bajty.length>1024?gzipSync(bajty):null,out}
      if(stale.size<1500)stale.set(req.url,z)
    }
    const n={...z.out,'cache-control':'private, no-cache',etag:z.etag,vary:'accept-encoding'}
    delete n['content-length'];delete n['transfer-encoding']
    if(req.headers['if-none-match']===z.etag)return res.writeHead(304,n).end()
    const gz=z.gzip&&/\bgzip\b/.test(req.headers['accept-encoding']??'')
    res.writeHead(kod,{...n,...(gz?{'content-encoding':'gzip'}:{}),'content-length':(gz?z.gzip:z.bajty).length})
    res.end(req.method==='HEAD'?undefined:gz?z.gzip:z.bajty)
  }
  const serwer=http.createServer((req,res)=>{
    const h=req.headers,odmow=kod=>{if(res.headersSent)return res.destroy();req.resume();res.writeHead(kod,{'cache-control':'no-store'}).end()}
    const json=(t,n={})=>{res.writeHead(200,{'content-type':'application/json;charset=utf-8','cache-control':'no-store',...n});res.end(JSON.stringify(t))}
    // Kto przyszedł, mówi wyłącznie Tailscale Serve. Nazwa spoza listy i obca strona odpadają, zanim dotkną One.
    if(h.host!==host||!wolno.includes(h['tailscale-user-login'])){
      if(!/text\/html/.test(h.accept??''))return odmow(403)
      res.writeHead(403,{'content-type':'text/html;charset=utf-8','cache-control':'no-store'})
      return res.end('<!doctype html><html lang="pl"><meta name="viewport" content="width=device-width"><title>Prywatny adres</title><body style="font:18px/1.5 system-ui;margin:2rem;background:#07070a;color:#f4f4f6"><h1>To prywatny adres</h1><p>Konto sieci prywatnej na tym urządzeniu nie jest na liście osób. Poproś opiekuna serwera o dopisanie.</p>')
    }
    const odczyt=['GET','HEAD'].includes(req.method)
    // Aplikacja pomiaru na telefonie: bez przeglądarki, więc bez Origin. Ma własny klucz, a One przyjmuje tu wyłącznie podsumowanie biegu (bieg-z-telefonu.mjs).
    const telefon=req.method==='POST'&&req.url==='/v1/bieg-z-telefonu'&&h.origin===undefined&&h['sec-fetch-site']===undefined
    if(!telefon&&(h.origin!==undefined||!odczyt)&&h.origin!==adres)return odmow(403)
    if(!odczyt&&h['sec-fetch-site']&&!['same-origin','none'].includes(h['sec-fetch-site']))return odmow(403)
    if(req.url==='/wersja-live'&&req.method==='GET')return json(wersja(),{'x-one-busy':zajete()?'1':'0'})
    if(req.url==='/edycja-live'&&req.method==='POST'){edycja=zegar();req.resume();return res.writeHead(204,{'cache-control':'no-store'}).end()}
    const konto=req.url.startsWith('/konto-one/'),sciezka=konto?req.url.slice('/konto-one'.length):req.url
    if(!/^\/(?!\/)/.test(sciezka)||!konto&&!odczyt&&!telefon&&!(req.method==='POST'&&sciezka==='/v1'))return odmow(403)
    if(odczyt&&!konto&&stale.has(req.url))return oddajStaly(req,res,{},200)
    const naglowki=Object.fromEntries(NAGLOWKI.filter(k=>h[k]).map(k=>[k,h[k]])),cel=new URL(konto?app.adresLogowania:app.adres)
    if(h.origin)naglowki.origin=app.adres
    // Długie czekanie na zmianę dostępu ma każda otwarta karta. Nie jest pracą i nie wstrzymuje aktualizacji, inaczej nigdy by nie nadeszła.
    let praca=false
    const koniec=()=>{if(praca){praca=false;trwa--}}
    if(!odczyt)req.once('data',c=>{if(!/^\{"typ":"(obserwuj|kontekst)"/.test(c.toString('latin1',0,40))){praca=true;trwa++}})
    res.once('close',()=>{koniec();if(!res.writableFinished)q.destroy()})
    const q=http.request({hostname:'127.0.0.1',port:cel.port,path:sciezka,method:req.method,headers:naglowki},r=>{
      const out={...r.headers,'x-frame-options':'SAMEORIGIN','referrer-policy':'no-referrer','cache-control':'no-store'}
      for(const k of ['access-control-allow-origin','access-control-allow-headers','access-control-allow-methods','connection','keep-alive'])delete out[k]
      if(konto||r.statusCode!==200||req.method!=='GET'||sciezka.startsWith('/v1')||sciezka==='/one-sw.js'||!STALE.test(out['content-type']??'')){res.writeHead(r.statusCode,out);return r.pipe(res)}
      const czesci=[]
      r.on('data',c=>czesci.push(c)).on('error',()=>odmow(502)).on('end',()=>oddajStaly(req,res,out,200,Buffer.concat(czesci)))
    })
    q.setTimeout(35000,()=>q.destroy())
    q.on('error',()=>odmow(502))
    req.pipe(q)
  })
  async function stop(){
    await new Promise(ok=>{serwer.close(ok);serwer.closeIdleConnections();setTimeout(()=>serwer.closeAllConnections(),3000).unref()})
    await app.stop()
  }
  async function sprawdz(){
    const r=await fetch(app.adres+'/',{signal:AbortSignal.timeout(8000)})
    if(!r.ok||!(await r.text()).includes('<html'))throw Error('One nie otwiera strony')
    const l=await fetch(app.adresLogowania+'/konta',{headers:{origin:app.adres,apikey:app.wydawca.kluczPubliczny},signal:AbortSignal.timeout(8000)})
    if(!l.ok||!Array.isArray((await l.json()).konta)||!app.g.sprawdz().ok)throw Error('Kontrola danych albo logowania nie przeszła')
  }
  try{
    await sprawdz()
    if(port!==null){
      if(gniazdo&&existsSync(gniazdo))rmSync(gniazdo)
      await new Promise((ok,nie)=>{serwer.once('error',nie);gniazdo?serwer.listen(gniazdo,ok):serwer.listen(port,'127.0.0.1',ok)})
      if(gniazdo)chmodSync(gniazdo,0o660)
    }
  }catch(e){await app.stop();throw e}
  return {...app,serwer,adresPubliczny:adres,port:gniazdo||port===null?null:serwer.address().port,wersja,zajete,stop:port===null?app.stop:stop}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  process.umask(0o077)
  const {ONE_HOST,ONE_USERS,ONE_DATA,ONE_PORT,ONE_SOCKET,ONE_KALENDARZ,ONE_PROBE,ONE_SHA}=process.env
  try{
    if(!ONE_DATA?.startsWith('/'))throw Error('ONE_DATA to pełna ścieżka katalogu danych')
    // Próba na kopii danych: uruchamia wszystko poza wejściem z sieci i kończy.
    const s=await serwerPrywatny(ONE_DATA,{host:ONE_HOST,osoby:ONE_USERS?.split(','),port:ONE_PROBE==='1'?null:Number(ONE_PORT??PORT_SERWERA),gniazdo:ONE_SOCKET||null,sha:ONE_SHA||null,kalendarz:ONE_KALENDARZ||null,pisz:x=>{if(!['kopie-oczyszczone'].includes(x.co))console.log(JSON.stringify(x))}})
    if(ONE_PROBE==='1'){await s.stop();console.log('Próba na kopii przeszła');process.exit(0)}
    console.log('BiegaMy działa lokalnie, wersja '+s.wersja().version)
    for(const z of ['SIGTERM','SIGINT'])process.once(z,async()=>{await s.stop();process.exit(0)})
  }catch(e){console.error('BiegaMy nie ruszyło: '+e.message);process.exit(1)}
}
