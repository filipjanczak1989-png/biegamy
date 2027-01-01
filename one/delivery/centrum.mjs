import {przygotujNominacje,przygotowany} from './nominacja-pa3.mjs'
import {raport} from './dowody.mjs'
import {daneWydania,stanProsty} from './prosto.mjs'
import {stanowisko,pamiec} from './stanowisko.mjs'
import {info,repo,ref,stanKanalu} from './rejestr.mjs'
import {archiwum} from './rc2.mjs'
import {dom as stanDomu} from './dom.mjs'
import {kontrolaTelefonu} from './telefon-alpha.mjs'
import {kontrolaJanusza} from './panel-janusza.mjs'
import {katalogProduktu,personal,daneAlpha} from './rc2.mjs'
import {raportJanusza} from './janusz.mjs'
import {produktSha,shaII,folderII} from './rc2.mjs'
import {harmonogram} from './harmonogram.mjs'
import {rozmowa,wersjaM4} from './rozmowa.mjs'
import {pomiar} from './pomiar-okna.mjs'
import {operator} from './operator.mjs'
import {startCentrum,jedenStart} from './start-centrum.mjs'
import {gotowosc} from './gotowosc.mjs'
import {kandydatSha,historyczneSha,wydanieOne,wolny,poprzednieSha,laboratorium,sha,atletaSha,atleta2Sha,atleta3Sha,tydzienSha,rc3Sha,wyborSha,worldSha,wspolneSha} from './rc2.mjs'
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

// Osobny origin bez API Centrum. Serwuj wyłącznie bajty z przypiętego drzewa.
export async function podglad(){
  const cwd=fileURLToPath(new URL('../../',import.meta.url))
  const dir=resolve(cwd,'../podglad-7b94e8e6/one/astra')
  const typy={html:'text/html',js:'text/javascript',css:'text/css',ttf:'font/ttf',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',txt:'text/plain'}
  const {stdout}=await promisify(execFile)('git',['ls-tree','-r','7b94e8e612cbed76fda49bfe2fb70d96524d1536:one/astra'],{cwd,windowsHide:true,timeout:15000})
  const zasoby=new Map()
  for(const linia of stdout.split('\n')){
    const m=/^100644 blob ([a-f0-9]{40})\t([a-zA-Z0-9_./-]+)\.([a-z0-9]+)$/.exec(linia)
    if(m&&Object.hasOwn(typy,m[3]))zasoby.set('/'+m[2]+'.'+m[3],[m[1],typy[m[3]]])
  }
  function plik(p){
    if(!zasoby.has(p))throw Error('Brak pliku')
    const [sha,typ]=zasoby.get(p),b=readFileSync(join(dir,p))
    if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==sha)throw Error('Zmienione V2')
    return [b,typ]
  }
  plik('/v2/index.html')
  const serwer=createServer((req,res)=>{
    if(req.headers.host!=='127.0.0.1:'+serwer.address().port||req.method!=='GET')return res.writeHead(403).end()
    try{
      const sciezka=req.url.split('?')[0]
      const [b,typ]=plik(sciezka.endsWith('/')?sciezka+'index.html':sciezka)
      res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; worker-src 'none'")
      res.setHeader('Referrer-Policy','no-referrer')
      res.writeHead(200,{'Content-Type':typ,'X-Content-Type-Options':'nosniff'}).end(b)
    }catch{res.writeHead(404).end()}
  })
  await nasluch(serwer,0)
  return serwer
}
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
export async function centrum({root=fileURLToPath(new URL('../.odbior/',import.meta.url)),profil=process.env.LOCALAPPDATA,probaOkien=false,czat=rozmowa(profil),poprzednie=laboratorium(profil,false,"poprzednie"),flagship,komputer:badanie,start=otworz,refs=odczyt,lab=laboratorium(profil),atleta=laboratorium(profil,false,true),rc3=laboratorium(profil,false,'rc3'),wspolne,wybor=laboratorium(profil,false,'wybor'),tydzien=laboratorium(profil,false,'tydzien'),atleta3=laboratorium(profil,false,'atleta3'),atleta2=laboratorium(profil,false,'atleta2'),world2=laboratorium(profil,false,false,true)}={}){
  const op=operator(profil)
  const przywitaj=jedenStart(()=>czat.otworz())
  const duze=flagship??laboratorium(profil,false,'flagship')
  const klubGotowy=()=>!!flagship||['flagship','flagship-odbior'].some(k=>existsSync(join(wydanieOne('poprzednie').dir,'one/zywe-lokalne-'+k,'stan.json')))
  const rodzaj=()=>op.stan().sha===historyczneSha?'archiwum':op.stan().sha===poprzednieSha?'poprzednie':'wspolne'
  const nowe=()=>laboratorium(profil,false,rodzaj())
  let komputer
  const zbadaj=async()=>{
    komputer=await (badanie?badanie():gotowosc({kopia:wydanieOne(rodzaj()),poprzednia:wydanieOne('poprzednie'),portWolny:await wolny(),portNasz:wspolne.dziala()&&wspolne.zegarek()}).then(gotowosc=>({gotowosc}))).catch(()=>({gotowosc:null}))
  }
  const startPoprzedniego=jedenStart(()=>poprzednie.otworz())
  const startKlubu=jedenStart(()=>duze.otworz())
  wspolne??=nowe()
  const hpl=rozmowa(profil,probaOkien,'hpl')
  const mirror=rozmowa(profil,probaOkien,true)
  const diagnostyka=await stanowisko()
  let aktywny=produktSha
  let qa=kontrolaJanusza(katalogProduktu,aktywny)
  let produkt=laboratorium(profil,probaOkien,'produkt')
  let telefonTest=null,domInfo=null
  let glowa=null
  let wToku
  function sprawdzKanal(){
    wToku??=pobierzRejestr().finally(()=>{wToku=null})
    return wToku
  }
  async function pobierzRejestr(){
    await promisify(execFile)('git',['fetch','--no-tags','--no-write-fetch-head','https://github.com/filipjanczak1989-png/biegamy.git','refs/heads/codex/claudius-master-integration:'+ref],{cwd:repo,windowsHide:true,timeout:25000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
    try{return stanKanalu()}catch{return 'blokada'}
  }
  const zajete=()=>hpl.zajete()||mirror.zajete()||czat.zajete()||duze.zajete?.()||[gc,wspolne,world2,wybor,rc3,tydzien,atleta3,atleta2,atleta,lab,poprzednie].some(l=>l?.zajete?.()||l?.dziala?.())
  async function otworzProdukt(osoba){
    if(qa.aktywny()||zajete()||plan.stan().instalacja)throw Error('Zakończ poprzednią sesję')
    if(osoba&&produkt.dziala())throw Error('Aktywna sesja')
    if(!produkt.dziala()&&aktywny!==produktSha){
      if(produkt.zajete())throw Error('Zaczekaj na zamknięcie One')
      const nowy=laboratorium(profil,probaOkien,'produkt')
      await nowy.otworz(osoba)
      produkt=nowy
      aktywny=produktSha
      qa=kontrolaJanusza(katalogProduktu,aktywny)
      telefonTest=null
    }else await produkt.otworz(osoba)
  }
  const gc=laboratorium(profil,probaOkien,'kandydat')
  const plan=harmonogram(op,()=>blokada||produkt.zajete()||zajete(),wspolneSha)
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
  let wizja,metryka=""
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
  let otwartaRev=-1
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
    return {...komputer,prosto:prosto(),telefonTest,domInfo,produkt:{pakiet:!!info?.kandydat&&przygotowany(profil),doctor:raport(profil,aktywny),gotowosc:diagnostyka,ram:pamiec(),rejestr:info,sha:aktywny,alpha:personal&&aktywny===produktSha,druga:!!shaII&&aktywny===shaII,wybor:personal,glowa,panelQA:qa.aktywny(),qa:await qa.stan(),proba:await produkt.glos(),janusz:raportJanusza(profil,aktywny),live:produkt.dziala(),klient:await produkt.odczytaj()},hpl:{live:hpl.dziala(),sha:wersjaM4},mirror:mirror.dziala(),plan:plan.stan(),gc:{sha:kandydatSha,live:gc.dziala(),klient:gc.wersja()},czat:czat.dziala(),komputer:komputer?.gotowosc,klubGotowy:klubGotowy(),flagship:duze.dziala(),metryka,operator:op.stan(),wspolne:{klient:wspolne.wersja?.(),sha:op.stan().sha,dziala:wspolne.dziala(),zegarek:wspolne.zegarek()},rc3:{sha:rc3Sha,dziala:rc3.dziala()},wybor:{sha:wyborSha,dziala:wybor.dziala()},tydzien:{sha:tydzienSha,dziala:tydzien.dziala()},world2:{sha:worldSha,dziala:world2.dziala()},atleta3:{sha:atleta3Sha,dziala:atleta3.dziala()},atleta2:{sha:atleta2Sha,dziala:atleta2.dziala()},atleta:{sha:atletaSha,dziala:atleta.dziala(),zegarek:atleta.zegarek()},rc2:{sha,dziala:lab.dziala(),zegarek:lab.zegarek()},otwarta:otwartaRev===mag.stan().rev,wyniki,telefon,hosting,prototyp:!!prototyp,katalog,lista,sprawdzono:data,...mag.stan()}
  }
  const daneKandydata=()=>daneWydania(join(profil,'BiegaMy-Delivery',daneAlpha(true)))
  const prosto=()=>stanProsty({info,gotowy:!!info?.kandydat&&przygotowany(profil),dziala:produkt.dziala(),wersjaDziala:aktywny,dane:info?.kandydat?daneKandydata().stan():null})
  const wydania=new Map(Object.entries({gc,wspolne,world2,wybor,rc3,tydzien,atleta3,atleta2,atleta,rc2:lab})
    .map(([id,w])=>['/'+id,jedenStart(cel=>(id==='wspolne'?wspolne:w).otworz(cel))]))
  const studio=new Set(['/jezioro','/silownia','/rozmowa','/next','/lustro','/recepcja','/podcast','/stanowiska'])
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
    if(plan.stan().instalacja&&req.url!=='/stan')return res.writeHead(409).end()
    if(blokada)return res.writeHead(409).end()
    blokada=true
    res.setHeader('Content-Type','application/json')
    try{
      const s=mag.stan()
      if(req.url!=='/stan'&&req.headers['x-rev']!==String(s.rev))return res.writeHead(409).end()
      if(req.url!=='/stan'&&String(op.stan().rev)!==(req.headers['x-lab']??'0'))return res.writeHead(409).end()
      if(produkt.zajete()&&!['/stan','/diagnostyka','/produkt','/kanal','/dom-sprawdz','/biegamy','/biegamy-stop'].includes(req.url))return res.writeHead(409).end()
      if(hpl.zajete()&&!['/stan','/diagnostyka','/aktualizacje','/hpl','/stop-hpl'].includes(req.url))return res.writeHead(409).end()
      if(mirror.zajete()&&!['/stan','/diagnostyka','/aktualizacje','/mirror-m1','/stop-m1'].includes(req.url))return res.writeHead(409).end()
      if(['/gc','/mirror-m1','/hpl'].includes(req.url)&&(czat.zajete()||duze.zajete?.()||wspolne.zajete?.()||wspolne.dziala()))return res.writeHead(409).end()
      if(gc.zajete()&&!['/stan','/diagnostyka','/aktualizacje','/gc','/stop-gc'].includes(req.url))return res.writeHead(409).end()
      if(req.url==='/wieslaw'||req.url==='/nowa-rozmowa'||req.url==='/stop-rozmowa'){
        if(duze.zajete?.()||wspolne.zajete?.()||wspolne.dziala())return res.writeHead(409).end()
        if(req.url!=='/wieslaw'){
          if(!czat.dziala())return res.writeHead(409).end()
          await czat.zatrzymaj()
        }
        if(req.url!=='/stop-rozmowa')await przywitaj()
      }else if(czat.zajete()&&!['/diagnostyka','/stan','/aktualizacje'].includes(req.url))return res.writeHead(409).end()
      else if(req.url==='/flagship'){
        if(!klubGotowy()||wspolne.zajete?.()||wspolne.dziala()||!op.stan().gotowe.includes(wspolneSha))return res.writeHead(409).end()
        await startKlubu()
      }else if(req.url==='/stop-klub'){
        if(!duze.dziala())return res.writeHead(409).end()
        await duze.zatrzymaj()
      }else if(duze.zajete?.()&&!['/diagnostyka','/stan','/aktualizacje'].includes(req.url))return res.writeHead(409).end()
      else if(req.url==='/poprzednie'){
        if(wspolne.zajete?.()||wspolne.dziala())return res.writeHead(409).end()
        await startPoprzedniego()
        try{
          if(op.stan().sha!==poprzednieSha)await op.wybierz(poprzednieSha)
          wspolne=poprzednie
          komputer=undefined
          metryka=''
        }catch(e){await poprzednie.zatrzymaj();throw e}
      }
      else if(req.url==='/pomiar'){
        if(!wspolne.dziala())return res.writeHead(409).end()
        metryka=''
        try{metryka=op.stan().sha.slice(0,8)+' · '+new Date().toLocaleString('pl-PL')+' · '+await pomiar(await wspolne.otworz())}
        catch{return res.writeHead(422).end()}
      }else if(req.url==='/aktualizacje'){
        try{await op.sprawdz()}catch{return res.writeHead(503).end()}
       }else if(req.url==='/aktualizuj-start'){
        if(wspolne.zajete?.()||wspolne.dziala()||op.stan().sha===wspolneSha)return res.writeHead(409).end()
        if(!op.stan().gotowe.includes(wspolneSha))await op.pobierz(wspolneSha)
        const kandydat=laboratorium(profil,false,'wspolne')
        try{
          await kandydat.otworz()
          if(kandydat.wersja()?.sha!==wspolneSha)throw Error('Brak potwierdzenia Chrome')
          await op.wybierz(wspolneSha)
          wspolne=kandydat
          wydania.get('/wspolne').odblokuj()
          komputer=undefined;metryka=''
        }catch(e){await kandydat.zatrzymaj();throw e}
      }else if(['/wybierz','/powrot','/przygotuj'].includes(req.url)){
        if(wspolne.zajete?.()||wspolne.dziala())return res.writeHead(409).end()
        const sha=req.url==='/powrot'?op.stan().poprzedni:req.headers['x-wydanie']
        if(req.url==='/przygotuj')await op.pobierz(sha)
        else{
          await op.wybierz(sha)
          wspolne=nowe();komputer=undefined;metryka=''
          wydania.get('/wspolne').odblokuj()
        }
      }else if(req.url==='/stop'||req.url==='/restart'){
        if(!wspolne.dziala())return res.writeHead(409).end()
        await wspolne.zatrzymaj()
        if(req.url==='/restart')await wydania.get('/wspolne')()
      }else if(studio.has(req.url)){
        if(wspolne.dziala())return res.writeHead(409).end()
        await wydania.get('/wspolne')(req.url.slice(1))
      }
      else if(wydania.has(req.url))await wydania.get(req.url)()
      else switch(req.url){
        case '/dom-sprawdz':domInfo=await stanDomu(profil);break
        case '/para-filip':
        case '/para-kasia':
          if(!personal||!info||aktywny!==produktSha||produkt.zajete()||zajete()||qa.aktywny()||plan.stan().trwa)return res.writeHead(409).end()
          telefonTest=await kontrolaTelefonu(profil,aktywny,req.url.slice(6))
          break
        case '/kanal':
          try{glowa=await sprawdzKanal()}catch{glowa='offline'}
          break
        case '/pakiet-one':
          if(!personal||produkt.zajete()||zajete()||qa.aktywny()||plan.stan().trwa||glowa==='offline')return res.writeHead(409).end()
          glowa=await sprawdzKanal().catch(()=>'offline')
          if(glowa==='offline')return res.writeHead(503).end()
          if(glowa!==info?.sha)return res.writeHead(409).end()
          await przygotujNominacje(profil,req.headers['x-kandydat'])
          break
        // Jeden przycisk: przygotuj, jeśli trzeba, zrób kopię danych i otwórz nominowane wydanie.
        case '/biegamy':
        case '/biegamy-kasia':{
          if(produkt.dziala()){await produkt.otworz();break}
          if(!personal||!info||produkt.zajete()||zajete()||qa.aktywny()||plan.stan().trwa)return res.writeHead(409).end()
          if(!info.kandydat){await otworzProdukt(req.url==='/biegamy-kasia'?'kasia':undefined);break}
          if(!przygotowany(profil))await przygotujNominacje(profil,info.kandydat)
          daneKandydata().gdyTrzeba()
          const nowy=laboratorium(profil,probaOkien,'produkt',false,false,true)
          await nowy.otworz(req.url==='/biegamy-kasia'?'kasia':undefined)
          glowa=null;telefonTest=null;produkt=nowy;aktywny=shaII
          qa=kontrolaJanusza(folderII,aktywny)
          break
        }
        case '/biegamy-stop':
          if(!produkt.dziala())return res.writeHead(409).end()
          await produkt.zatrzymaj()
          break
        case '/biegamy-kopia':
        case '/biegamy-przywroc':
          if(!info?.kandydat||produkt.zajete()||produkt.dziala())return res.writeHead(409).end()
          daneKandydata()[req.url==='/biegamy-kopia'?'kopia':'przywroc']()
          break
        case '/alpha-ii-kasia':
        case '/alpha-ii':
        case '/alpha-ii-vosk':
        case '/alpha-ii-okno':
        case '/wersja-one':{
          if(!personal||produkt.zajete()||zajete()||qa.aktywny()||plan.stan().trwa)return res.writeHead(409).end()
          const wstecz=aktywny!==archiwum.dzien
          const druga=req.url!=='/wersja-one'
          if(druga&&!info?.kandydat)return res.writeHead(409).end()
          const nowy=laboratorium(profil,probaOkien,'produkt',false,!druga&&wstecz,druga,req.url==='/alpha-ii-okno',req.url==='/alpha-ii-vosk')
          try{await nowy.otworz(req.url==='/alpha-ii-kasia'?'kasia':undefined)}catch(e){
            if(e.message==='Za mało pamięci dla Vosk')return res.writeHead(507).end()
            throw e
          }
          glowa=null
          telefonTest=null;produkt=nowy
          aktywny=druga?shaII:wstecz?archiwum.dzien:produktSha
          qa=kontrolaJanusza(druga?folderII:wstecz?'pf-dzien':katalogProduktu,aktywny)
          break
        }
        case '/janusz-koniec':
          if(await qa.zajety())return res.writeHead(409).end()
          qa.koniec()
          break
        case '/janusz-express':
        case '/janusz-full':
          if(zajete()||produkt.zajete()||plan.stan().trwa)return res.writeHead(409).end()
          await qa.proba(req.url.slice(8),start)
          break
        case '/janusz':if(zajete())return res.writeHead(409).end();await qa.otworz(start);break
        case '/produkt':await otworzProdukt();break
        case '/produkt-kasia':await otworzProdukt('kasia');break
        case '/hpl':await hpl.otworz();break
        case '/stop-hpl':if(!hpl.dziala())return res.writeHead(409).end();await hpl.zatrzymaj();break
        case '/mirror-m1':await mirror.otworz();break
        case '/stop-m1':if(!mirror.dziala())return res.writeHead(409).end();await mirror.zatrzymaj();break
        case '/stop-gc':if(!gc.dziala())return res.writeHead(409).end();await gc.zatrzymaj();break
        case '/stan':if(!komputer)await zbadaj();break
        case '/diagnostyka':
          przywitaj.odblokuj()
          startKlubu.odblokuj()
          startPoprzedniego.odblokuj()
          await zbadaj()
          for(const start of wydania.values())start.odblokuj()
          break
        case '/one':await uruchom(s.aktywny,s.aktywny==='one'?'/':'/dzien.html');break
        case '/live':await uruchom('live','/');break
        case '/world':await uruchom('live','/world/index.html');break
        case '/przeglad':await uruchom('kopia','/dzien.html');otwartaRev=s.rev;break
        case '/wizja':
          if(!wizja){wizja=await podglad();serwisy.add(wizja)}
          await start(url(wizja.address().port)+'/v2/');break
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
      res.end(JSON.stringify(await diagnoza()))
    }catch(e){
      if(/Manifest Alpha|Niezgodny klient|Zasoby logowania|Błąd składnika|One nie odpowiada wybranemu/.test(e.message))return res.writeHead(412,{'Content-Type':'text/plain; charset=utf-8'}).end('Nie udało się potwierdzić zgodności wersji BiegaMy.')
      if(e.code==='RAM')return res.writeHead(507).end()
      if(e.code==='KOPIA')return res.writeHead(412,{'Content-Type':'text/plain; charset=utf-8'}).end(e.message)
      if(e.code==='REJESTR')return res.writeHead(412,{'Content-Type':'text/plain; charset=utf-8'}).end(e.message)
      res.writeHead(e.code==='NIEPELNE'?424:e.code==='WSTRZYMANO'?423:e.code==='EEXIST'?409:422).end()
    }finally{blokada=false}
  })
  const adres=url(await nasluch(http,0))
  if(profil===process.env.LOCALAPPDATA){
    const sprawdz=async()=>{
      if(personal&&!probaOkien&&!blokada&&!qa.aktywny()&&!produkt.zajete()&&!zajete()&&!plan.stan().trwa)
        glowa=await sprawdzKanal().catch(()=>'offline')
      return plan.sprawdz()
    }
    void sprawdz()
    const cykl=setInterval(sprawdz,60*60*1000)
    cykl.unref()
    http.once('close',()=>clearInterval(cykl))
  }
  const timer=setTimeout(()=>{if(blokada||qa.aktywny()||produkt.zajete()||hpl.zajete()||mirror.zajete()||plan.stan().trwa||gc.zajete()||czat.zajete()||duze.zajete?.()||wspolne.zajete?.())timer.refresh();else http.close()},600000)
  http.on('request',()=>timer.refresh())
  http.on('close',()=>{qa.koniec();clearTimeout(timer)})
  http.on('close',()=>{if(wizja?.listening)wizja.close()})
  return {adres,poZamknieciu:fn=>http.once('close',fn),zamknij(){for(const s of serwisy)s.close();http.close()}}
}
if(resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)){
  const profil=join(process.env.LOCALAPPDATA,'BiegaMy-Delivery','centrum-ii')
  process.exitCode=(await startCentrum({utworz:centrum,otworz,profil})).kod
}
