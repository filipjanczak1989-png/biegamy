import {createHash,randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,statSync,linkSync,unlinkSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createRequire} from 'node:module'

export const katalog={
  one:{nazwa:'One Demo',folder:'pwa-adf3915a',sha:'adf3915aa0036f853f01f49a1f7d789dcce39aab',
    id:'0fead5ff1896ef32',sw:'b84d2c6233df811d66249de4df0bf4becd98d63b3707cbc6ec716ff6c3fb208f',profil:'BiegaMy-One-Demo',test:'10/10'},
  live:{nazwa:'Czesław Live',folder:'live-712bc8cf',sha:'712bc8cf7535f47c1bc2e21755e8d118dfbab9b6',
    id:'5be276b7904361d4',sw:'57625e8444b9bf72a40fd0e544c617ab6672e0eca29b1b7b4d64c6762e74168a',profil:'BiegaMy-Czeslaw-Live',test:'40/40'}
}
// Tylko po przeglądzie wydania. Nigdy z formularza lub nazwy gałęzi.
export const hosting=null,prototyp=null
const model='1aaf31173bb17cc9f959ae86b73c4e3f9e397d6b33fa0847e5b9a8a588e048ce'
const hash=b=>createHash('sha256').update(b).digest('hex')
export function sprawdz(dir,r){
  const sw=readFileSync(join(dir,'sw.js'))
  if(hash(sw)!==r.sw)throw Error('Niezgodny skrót kontrolny sw.js')
  const [,id,zawartosc]=String(sw).match(/^const wersja="([a-f0-9]{16})",pliki=(\{.*\})$/m)
  const pliki=JSON.parse(zawartosc)
  if(id!==r.id||pliki['/lokalnie.mjs']!==model)throw Error('Niezgodna wersja dziennika')
  const mapa=new Map([['sw.js',sw]])
  for(const [url,suma] of Object.entries(pliki)){
    const f=url==='/'?'index.html':url.slice(1)
    const b=readFileSync(join(dir,f))
    if(hash(b)!==suma)throw Error('Niezgodny zasób '+f)
    mapa.set(f,b)
  }
  return mapa
}
// Po uzupełnieniu hostingu używamy wyłącznie dróg z zatwierdzonego manifestu.
// Każdy transfer ma znany rozmiar i skrót. Bez przekierowań i skryptów instalacyjnych.
export async function pobierzPlik(origin,plik,wzorzec,get=fetch){
  const u=new URL(origin)
  if(u.protocol!=='https:'||origin!==u.origin+'/')throw Error('Nieznany host')
  const r=await get(origin+plik,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000)})
  if(!r.ok||!r.body)throw Error('Brak pliku')
  const dane=Buffer.alloc(wzorzec.length)
  let od=0
  for await(const b of r.body){
    if(od+b.length>dane.length)throw Error('Nadmiar danych')
    dane.set(b,od)
    od+=b.length
  }
  if(od!==dane.length||hash(dane)!==hash(wzorzec))throw Error('Niezgodny plik '+plik)
  return dane
}
export function magazyn(zrodlo,dane){
  mkdirSync(dane,{recursive:true})
  const oryginal=k=>join(zrodlo,katalog[k].folder,'www')
  const kopia=join(dane,katalog.live.sha)
  const sciezka=k=>k==='kopia'?kopia:oryginal(k)
  const wersja=k=>katalog[k==='kopia'?'live':k]
  function kontrola(k){
    const dir=sciezka(k)
    const n=sprawdz(dir,wersja(k)).size
    return {n,data:statSync(join(dir,'sw.js')).mtime.toISOString()}
  }
  async function pobierz(host=hosting,get=fetch){
    if(existsSync(kopia))return kontrola('kopia')
    const pliki=sprawdz(oryginal('live'),katalog.live)
    const tmp=join(dane,'part-'+randomUUID())
    for(const [f,b] of pliki){
      const path=join(tmp,f)
      mkdirSync(dirname(path),{recursive:true})
      writeFileSync(path,host?await pobierzPlik(host,f,b,get):b,{flag:'wx'})
    }
    sprawdz(tmp,katalog.live)
    renameSync(tmp,kopia)
    return kontrola('kopia')
  }
  // Niezmienne wpisy. Utworzenie dowiązania nie może zastąpić decyzji innego okna.
  const decyzja=n=>join(dane,'wybor-'+n+'.json')
  function stan(){
    let rev=0
    while(existsSync(decyzja(rev+1)))rev++
    if(!rev)return {rev,aktywny:'one'}
    const x=JSON.parse(readFileSync(decyzja(rev)))
    if(x.rev!==rev||!['one','kopia'].includes(x.aktywny)||x.sha!==wersja(x.aktywny).sha)throw Error('Nieznana wersja wyboru')
    return x
  }
  function zmien(rev,cel){
    const s=stan()
    if(s.rev!==rev||cel===s.aktywny||!['one','kopia'].includes(cel))throw Error('Odśwież stan po zmianie w innym oknie.')
    kontrola(cel)
    const tmp=join(dane,randomUUID())
    writeFileSync(tmp,JSON.stringify({rev:rev+1,aktywny:cel,sha:wersja(cel).sha,data:new Date().toISOString()}),{flag:'wx',flush:true})
    try{linkSync(tmp,decyzja(rev+1))}finally{unlinkSync(tmp)}
  }
  return {stan,zmien,pobierz,sciezka,wersja,kontrola,gotowa:()=>existsSync(kopia)}
}

const refs=['one-pwa','czeslaw-live-pwa','biegamy-one-integration','biegamy-cloud-lab','biegamy-convergence-lab']
export async function odczyt(zdalnie){
  const nazwy=refs.map(x=>'refs/heads/codex/'+x)
  const args=zdalnie?['ls-remote','--heads','https://github.com/filipjanczak1989-png/biegamy.git',...nazwy]:
    ['for-each-ref','--format=%(objectname)%09%(refname)',...refs.map(x=>'refs/remotes/origin/codex/'+x)]
  const {stdout}=await promisify(execFile)('git',args,{windowsHide:true,timeout:14000,maxBuffer:16384,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}})
  const linie=stdout.trim().split(/\r?\n/).map(x=>x.split('\t'))
  return refs.map(n=>{
    const sha=linie.find(([s,r])=>/^[a-f0-9]{40}$/.test(s)&&r?.endsWith('/codex/'+n))?.[0]
    return {n,sha}
  })
}
export function qr(adres,para=false){
  const url=new URL(adres)
  if(url.protocol!=='https:'||(para?!/^https:\/\/biegamy\.home\.arpa:8443\/para#(filip|kasia)$/.test(adres):url.origin+'/'!==adres))throw Error('Wymagany osobny adres HTTPS')
  const require=createRequire(import.meta.url)
  const QR=require(join(dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'))
  const kod=new QR(-1,1)
  kod.addData(adres)
  kod.make()
  return kod.modules
}
