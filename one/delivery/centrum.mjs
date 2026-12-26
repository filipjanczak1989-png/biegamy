import {startCentrum,jedenStart} from './start-centrum.mjs'
import {laboratorium,sha,atletaSha,atleta2Sha,atleta3Sha,tydzienSha,rc3Sha,wyborSha,worldSha,wspolneSha,poprzednieSha,wydanieOne,wolny} from './rc2.mjs'
import {gotowosc,manifest} from './gotowosc.mjs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {serwer,nasluch} from '../pwa/serwer.mjs'
import {magazyn,katalog,hosting,prototyp,qr,odczyt,pobierzPlik} from './wydania.mjs'

const plik=f=>readFileSync(new URL(f,import.meta.url))
const url=p=>'http://127.0.0.1:'+p
async function otworz(adres){
  const program=['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe']
    .flatMap(f=>['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].filter(k=>process.env[k]).map(k=>join(process.env[k],f))).find(p=>existsSync(p))
  if(!program)throw Error('Brak przeglądarki')
  const okno=spawn(program,['--app='+adres],{detached:true,stdio:'ignore'})
  await once(okno,'spawn')
  okno.unref()
}
// Stan komputera i skład wydania. Kontrola numeru i czystości trwa chwilę, więc idzie przy otwarciu panelu i na żądanie, a nie co minutę.
async function stanKomputera({portNasz=false}={}){
  const kopia=wydanieOne(),portWolny=await wolny()
  return {gotowosc:await gotowosc({kopia,poprzednia:wydanieOne('poprzednie'),portWolny,portNasz}),sklad:await manifest(kopia.dir)}
}
export async function centrum({root=fileURLToPath(new URL('../.odbior/',import.meta.url)),profil=process.env.LOCALAPPDATA,start=otworz,refs=odczyt,lab=laboratorium(profil),atleta=laboratorium(profil,false,true),rc3=laboratorium(profil,false,'rc3'),wspolne=laboratorium(profil,false,'wspolne'),poprzednie=laboratorium(profil,false,'poprzednie'),flagship=laboratorium(profil,false,'flagship'),komputer=stanKomputera,wybor=laboratorium(profil,false,'wybor'),tydzien=laboratorium(profil,false,'tydzien'),atleta3=laboratorium(profil,false,'atleta3'),atleta2=laboratorium(profil,false,'atleta2'),world2=laboratorium(profil,false,false,true)}={}){
  const mag=magazyn(root,join(profil,'BiegaMy-Delivery','wydania'))
  const token=randomBytes(32).toString('hex')
  const portPlik=k=>join(profil,mag.wersja(k).profil,'port.txt')
  const port=k=>{
    if(!existsSync(portPlik(k)))return 0
    const n=Number(readFileSync(portPlik(k),'utf8'))
    if(!Number.isInteger(n)||n<1024||n>65535)throw Error('Niepoprawny port')
    return n
  }
  async function stanPortu(k){
    const p=port(k)
    if(!p)return 'Uśpiony'
    try{
      const r=await fetch(url(p)+'/sw.js',{redirect:'error',signal:AbortSignal.timeout(1300)})
      return r.ok&&r.headers.get('x-one-demo')===mag.wersja(k).id&&
        await r.text()===readFileSync(join(mag.sciezka(k),'sw.js'),'utf8')?'Działa':'Konflikt'
    }catch(e){return e.cause?.code==='ECONNREFUSED'?'Uśpiony':'Brak odpowiedzi'}
  }
  const serwisy=new Set()
  async function uruchom(k,path){
    mag.kontrola(k)
    const s=serwer(mag.sciezka(k))
    let p=port(k)
    try{
      const nowy=await nasluch(s,p)
      serwisy.add(s)
      s.once('close',()=>serwisy.delete(s))
      s.once('error',()=>s.close())
      if(!p){
        mkdirSync(join(profil,mag.wersja(k).profil),{recursive:true})
        writeFileSync(portPlik(k),String(nowy),{flag:'wx'})
      }
      p=nowy
      const timer=setTimeout(()=>s.close(),180000)
      s.on('request',()=>timer.refresh())
      s.once('close',()=>clearTimeout(timer))
    }catch(e){
      if(s.listening)s.close()
      if(!p||e.code!=='EADDRINUSE'||await stanPortu(k)!=='Działa')throw Error('Adres jest zajęty lub niedostępny. Spróbuj za 3 minuty.')
    }
    await start(url(p)+path)
  }
  let otwartaRev=-1,stanK=null
  const zbadaj=async()=>{stanK=await komputer({portNasz:wspolne.zegarek()&&wspolne.dziala()}).catch(()=>({gotowosc:null,sklad:null}))}
  let lista=await refs(false).catch(()=>[]),data=null,telefon=null,blokada=false
  async function diagnoza(){
    const wyniki={}
    for(const k of ['one','live','kopia']){
      if(k==='kopia'&&!mag.gotowa())continue
      try{wyniki[k]={...mag.kontrola(k),port:await stanPortu(k)}}
      catch{wyniki[k]={blad:'Nie udało się potwierdzić kompletności i sum plików.'}}
    }
    if(hosting){
      telefon=null
      try{
        const pola=qr(hosting)
        for(const f of ['sw.js','index.html','one.webmanifest'])await pobierzPlik(hosting,f,readFileSync(join(mag.sciezka('live'),f)))
        if(!wyniki.live.blad)telefon={adres:hosting,pola}
      }catch{}
    }
    return {...stanK,flagship:{dziala:flagship.dziala()},wspolne:{sha:wspolneSha,dziala:wspolne.dziala(),zegarek:wspolne.zegarek()},poprzednie:{sha:poprzednieSha,dziala:poprzednie.dziala(),zegarek:poprzednie.zegarek()},rc3:{sha:rc3Sha,dziala:rc3.dziala()},wybor:{sha:wyborSha,dziala:wybor.dziala()},tydzien:{sha:tydzienSha,dziala:tydzien.dziala()},world2:{sha:worldSha,dziala:world2.dziala()},atleta3:{sha:atleta3Sha,dziala:atleta3.dziala()},atleta2:{sha:atleta2Sha,dziala:atleta2.dziala()},atleta:{sha:atletaSha,dziala:atleta.dziala(),zegarek:atleta.zegarek()},rc2:{sha,dziala:lab.dziala(),zegarek:lab.zegarek()},otwarta:otwartaRev===mag.stan().rev,wyniki,telefon,hosting,prototyp:!!prototyp,katalog,lista,sprawdzono:data,...mag.stan()}
  }
  const wydania=new Map(Object.entries({wspolne,poprzednie,flagship,world2,wybor,rc3,tydzien,atleta3,atleta2,atleta,rc2:lab})
    .map(([id,w])=>['/'+id,jedenStart(cel=>w.otworz(cel))]))
  const studio=new Set(['/next','/lustro','/recepcja','/podcast','/stanowiska'])
  const statyczne=new Map([
    ['/sygnal.mjs',['text/javascript',plik('sygnal.mjs')]],
    ['/',['text/html',plik('index.html').toString().replace('TOKEN',token)]],
    ['/app.js',['text/javascript',plik('app.js')]],['/styl.css',['text/css',plik('styl.css')]],
    ['/trasa.png',['image/png',plik('../pwa/odbior/live-trasa.png')]],
    ['/logo.png',['image/png',plik('../../icon-192.png')]]
  ])
  const http=createServer(async(req,res)=>{
    const origin=url(http.address().port)
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; worker-src 'none'")
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    if('http://'+req.headers.host!==origin)return res.writeHead(403).end()
    if(req.method==='GET'&&statyczne.has(req.url)){
      const [typ,b]=statyczne.get(req.url)
      return res.writeHead(200,{'Content-Type':typ+'; charset=utf-8'}).end(b)
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-centrum']!==token)return res.writeHead(403).end()
    if(blokada)return res.writeHead(409).end()
    blokada=true
    res.setHeader('Content-Type','application/json')
    let paczka
    try{
      const s=mag.stan()
      if(req.url!=='/stan'&&req.headers['x-rev']!==String(s.rev))return res.writeHead(409).end()
      if(studio.has(req.url)){
        if(wspolne.dziala())return res.writeHead(409).end()
        await wydania.get('/wspolne')(req.url.slice(1))
      }
      else if(wydania.has(req.url))await wydania.get(req.url)()
      else switch(req.url){
        case '/stan':if(!stanK)await zbadaj();break
        case '/paczka':paczka=await wspolne.paczka();break
        case '/diagnostyka':
          for(const start of wydania.values())start.odblokuj()
          await zbadaj()
          break
        case '/one':await uruchom(s.aktywny,s.aktywny==='one'?'/':'/dzien.html');break
        case '/live':await uruchom('live','/');break
        case '/world':await uruchom('live','/world/index.html');break
        case '/przeglad':await uruchom('kopia','/dzien.html');otwartaRev=s.rev;break
        case '/prototyp':
          if(!prototyp||new URL(prototyp).protocol!=='https:')return res.writeHead(404).end()
          await start(prototyp);break
        case '/sprawdz':
          try{lista=await refs(true);data=new Date().toISOString()}
          catch{return res.writeHead(503).end()}
          break
        case '/pobierz':await mag.pobierz();break
        case '/zatwierdz':
          if(otwartaRev!==s.rev)return res.writeHead(409).end()
          mag.zmien(s.rev,'kopia');break
        case '/przywroc':mag.zmien(s.rev,'one');break
        default:return res.writeHead(404).end()
      }
      res.end(JSON.stringify({...await diagnoza(),...(paczka?{paczka}:{})}))
    }catch(e){
      res.writeHead(e.code==='NIEPELNE'?424:e.code==='WSTRZYMANO'?423:e.code==='EEXIST'?409:422).end()
    }finally{blokada=false}
  })
  const adres=url(await nasluch(http,0))
  const timer=setTimeout(()=>http.close(),600000)
  http.on('request',()=>timer.refresh())
  http.on('close',()=>clearTimeout(timer))
  return {adres,poZamknieciu:fn=>http.once('close',fn),zamknij(){for(const s of serwisy)s.close();http.close()}}
}
if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)){
  const profil=join(process.env.LOCALAPPDATA,'BiegaMy-Delivery','centrum-ii')
  process.exitCode=(await startCentrum({utworz:centrum,otworz,profil})).kod
}
