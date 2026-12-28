// Izolacja sieciowa prób przeglądarkowych. Uruchamia polecenie z Chrome skierowanym do
// lokalnego pośrednika, który niczego nie przepuszcza i zapisuje każdy żądany adres.
// Ruch do 127.0.0.1 omija pośrednika. Użycie:
//   node one/convergence/siec.mjs -- node one/proba.mjs --biegi
// Kod wyjścia 3 oznacza żądanie do hosta spoza listy dozwolonych (domyślnie pustej).
// Polecenie ma limit czasu. Po jego przekroczeniu kończy się cała grupa procesów, a wynik to błąd.
import http from 'node:http'
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,chmodSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'

// Hosty, z którymi łączy się sama przeglądarka. Też są blokowane, ale nie obciążają próby.
const PRZEGLADARKA=/(^|\.)(google\.com|googleapis\.com|gstatic\.com|gvt1\.com|googleusercontent\.com|chromium\.org)$/
// Wirtualny host zasobów WebView. Próba obsługuje go lokalnie, do sieci nie powinien trafiać.
const WIRTUALNE=new Set(['appassets.androidplatform.net'])
export function klasyfikuj(host,dozwolone=[]){
  if(dozwolone.includes(host))return 'dozwolony'
  if(PRZEGLADARKA.test(host))return 'przegladarka'
  if(WIRTUALNE.has(host))return 'wirtualny'
  return 'nieoczekiwany'
}
export async function posrednik(){
  const zadania=[]
  const zapisz=(metoda,cel)=>{
    const host=cel.replace(/^https?:\/\//,'').split('/')[0].split(':')[0]
    zadania.push({metoda,host})
  }
  const serwer=http.createServer((req,res)=>{
    zapisz(req.method,req.url)
    res.writeHead(403,{'Content-Type':'text/plain'}).end('Izolacja sieciowa próby')
  })
  serwer.on('connect',(req,gniazdo)=>{
    zapisz('CONNECT',req.url)
    // Przeglądarka zrywa własne połączenia, kiedy chce. Nieobsłużony błąd gniazda kończył cały zestaw prób.
    gniazdo.on('error',()=>{})
    gniazdo.end('HTTP/1.1 403 Forbidden\r\n\r\n')
  })
  serwer.listen(0,'127.0.0.1')
  await once(serwer,'listening')
  return {port:serwer.address().port,zadania,zamknij:()=>new Promise(r=>{serwer.closeAllConnections();serwer.close(r)})}
}
export async function izolowane(polecenie,{chrome=process.env.BM_CHROMIUM,dozwolone=[],env={},limit=900000}={}){
  if(process.platform!=='linux')throw Error('Izolacja sieci wymaga Linux, powłoki sh i obsługi grup procesów.')
  if(!chrome)throw Error('Ustaw BM_CHROMIUM')
  const p=await posrednik()
  const dir=mkdtempSync(join(tmpdir(),'siec-'))
  const opakowanie=join(dir,'chrome-izolowany.sh')
  // Chrome uruchomiony przez root wymaga --no-sandbox, a odbiór chodzi jako root. Bez tego próby, które same otwierają przeglądarkę, czekały na nią do końca limitu.
  const root=process.getuid()===0?' --no-sandbox':''
  // Playwright uruchamia Chromium w oddzielnej grupie (codex/astra-product-first). Po próbie kończymy tylko procesy z własnego opakowania
  // i z bieżącym znacznikiem próby.
  const pidy=join(dir,'pidy'),znacznik='--one-proba='+dir.split('/').at(-1)
  const zamknijChrome=()=>{
    let lista
    try{lista=readFileSync(pidy,'utf8').trim().split('\n')}catch{return}
    for(const nr of lista){
      if(!/^[1-9]\d+$/.test(nr))continue
      try{
        const args=readFileSync('/proc/'+nr+'/cmdline','utf8').split('\0')
        if(args.includes(znacznik)&&args.includes('--proxy-server=http://127.0.0.1:'+p.port))
          process.kill(Number(nr),'SIGTERM')
      }catch{/* proces już zamknięty lub nie można potwierdzić właściciela */}
    }
  }
  writeFileSync(opakowanie,`#!/bin/sh\necho "$$" >> "${pidy}"\nexec "${chrome}"${root} ${znacznik} --proxy-server=http://127.0.0.1:${p.port} --disable-background-networking --disable-component-update --disable-domain-reliability --no-default-browser-check "$@"\n`)
  chmodSync(opakowanie,0o755)
  // Próby w Pythonie szukają przeglądarki po nazwie "chromium" w PATH. Dostają to samo opakowanie.
  const skrot=join(dir,'chromium')
  writeFileSync(skrot,`#!/bin/sh\nexec "${opakowanie}" "$@"\n`)
  chmodSync(skrot,0o755)
  let proces,zegar,przerwana=false
  // Własna grupa procesów: próba zostawia po sobie serwer i przeglądarkę, gdy sama się zawiesi.
  const zabij=()=>{try{process.kill(-proces.pid,'SIGKILL')}catch{}}
  const koniec=()=>process.exit(1)
  try{
    // Skrypt, który wczytuje sąsiedni, zostawiał w kopii __pycache__. Dawny test o końcach linii ogląda każdy plik na dysku i zatrzymywał przez to następny odbiór.
    proces=spawn(polecenie[0],polecenie.slice(1),{stdio:'inherit',detached:true,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1',...env,BM_CHROMIUM:opakowanie,PATH:dir+':'+process.env.PATH}})
    process.on('exit',zabij)
    for(const s of ['SIGINT','SIGTERM'])process.on(s,koniec)
    zegar=setTimeout(()=>{przerwana=true;zabij()},limit)
    const [kod]=await once(proces,'exit')
    const hosty=new Map()
    for(const z of p.zadania)hosty.set(z.host,(hosty.get(z.host)??0)+1)
    const lista=[...hosty].map(([host,ile])=>({host,ile,rodzaj:klasyfikuj(host,dozwolone)})).sort((a,b)=>a.host.localeCompare(b.host))
    return {kod,przerwana,lista,nieoczekiwane:lista.filter(x=>x.rodzaj==='nieoczekiwany')}
  }finally{
    clearTimeout(zegar)
    if(proces?.pid)zabij()
    process.off('exit',zabij)
    for(const s of ['SIGINT','SIGTERM'])process.off(s,koniec)
    zamknijChrome()
    await p.zamknij()
    rmSync(dir,{recursive:true,force:true})
  }
}
if(import.meta.url===new URL(process.argv[1],'file:').href){
  const i=process.argv.indexOf('--')
  if(i<0||!process.argv[i+1]){
    console.error('Użycie: node one/convergence/siec.mjs -- polecenie [argumenty]')
    process.exit(2)
  }
  const w=await izolowane(process.argv.slice(i+1))
  for(const x of w.lista)console.log('SIEC',x.rodzaj.padEnd(13),String(x.ile).padStart(3),x.host)
  console.log('SIEC wynik polecenia',w.przerwana?'przerwane, limit czasu':w.kod,'· nieoczekiwane hosty',w.nieoczekiwane.length)
  process.exit(w.nieoczekiwane.length?3:w.kod??1)
}
