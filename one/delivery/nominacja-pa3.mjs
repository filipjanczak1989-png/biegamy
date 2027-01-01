// Tylko nominacja z przypiętego rejestru. Bez promocji, migracji i użycia baz bieżącego wydania.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,readFileSync,mkdirSync,statfsSync,writeFileSync,lstatSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {freemem} from 'node:os'
import {info,repo,sprawdzBiezace} from './rejestr.mjs'
import {folderII,katalogProduktu,daneAlpha,sprawdz,zgodnyPF} from './rc2.mjs'
import {kopiujZaleznosci} from '../kopiuj-zaleznosci.mjs'

const wymagaj=ok=>{if(!ok)throw Object.assign(Error('Sprawdź pakiet i katalog nominacji.'),{code:'NIEPELNE'})}
export function zgodnyPakiet(m,sha){
 return !!m&&/^[a-f0-9]{40}$/.test(sha)&&m.sha===sha&&m.schema===1&&m.channel==='personal-alpha'&&
 m.approved===true&&m.api===1&&Number.isInteger(m.sequence)&&m.sequence>0&&
 m.minClient===1&&m.maxClient===1&&m.database?.migration==='none'&&
 m.database.read==='director-iii'&&m.database.write===m.database.read
}
const dom=profil=>join(profil,'BiegaMy-Delivery',daneAlpha(true))
export function przygotowany(profil){
 try{
  const m=JSON.parse(readFileSync(join(dom(profil),'rejestr.json')))
  return zgodnyPakiet(m,info.kandydat)&&m.version===info.lista.find(w=>w.sha===m.sha)?.wersja&&existsSync(join(dom(profil),'studio','stan.json'))&&existsSync(resolve(repo,'..',folderII,'.git'))
 }catch{return false}
}
export async function przygotujNominacje(profil,oczekiwany){
 const sha=info?.kandydat
 wymagaj(sha&&sha===oczekiwany&&sha!==info.sha&&info.lista.some(w=>w.sha===sha&&w.stan==='kandydat'))
 const dir=resolve(repo,'..',folderII), baza=dom(profil), studio=join(baza,'studio'), plik=join(baza,'rejestr.json')
 const cmd=async(cwd,file,args,timeout=60000)=>(await promisify(execFile)(file,args,{cwd,timeout,windowsHide:true,maxBuffer:4000000,
  env:{...process.env,BM_DIRECTOR_OPEN:'0',BM_ONE_LAN:'',BM_POSTAC:'',BM_ZYWE:'',BM_ONE_ALPHA:'',BM_ALPHA_PAKIETY:'',NODE_OPTIONS:'',NODE_PATH:'',GIT_TERMINAL_PROMPT:'0'}})).stdout.trim()
 const git=(...args)=>cmd(repo,'git',args)
 const m=JSON.parse(await git('show',sha+':one/alpha/mobile/wydanie.json'))
 wymagaj(!m.sha||m.sha===sha)
 m.sha=sha
 wymagaj(zgodnyPakiet(m,sha)&&sprawdzBiezace(m,true))
 await git('merge-base','--is-ancestor',sha,info.rev)
 for(const path of [dir,baza,studio,plik])if(existsSync(path))wymagaj(!lstatSync(path).isSymbolicLink())
 if(existsSync(plik)){
  wymagaj(przygotowany(profil)&&sprawdzBiezace(JSON.parse(readFileSync(plik)),true))
  await sprawdz(dir,sha)
  return
 }
 // Przygotowanie przerwane w połowie (zanik prądu, zamknięty komputer) zostawia dane bez rejestru. Odkładamy je obok i zaczynamy od nowa, zamiast odmawiać przy każdej kolejnej próbie.
 if(existsSync(studio))renameSync(studio,join(baza,'niedokonczone-'+Date.now()))
 for(const path of [repo,profil]){
  const d=statfsSync(path)
  wymagaj(d.bsize*d.bavail>2*1024**3)
 }
 if(freemem()<450*1024**2)throw Object.assign(Error('Za mało pamięci na przygotowanie.'),{code:'RAM'})
 if(!existsSync(dir)){
  await git('worktree','add','--detach',dir,sha)
  if((await cmd(dir,'git',['config','--get','core.sparseCheckout']).catch(()=>''))==='true')
    await cmd(dir,'git',['sparse-checkout','add','one','assets/fonty','assets/miasto','assets/ulica'])
 }
 await sprawdz(dir,sha)
 kopiujZaleznosci(resolve(repo,'..',katalogProduktu),dir)
 await sprawdz(dir,sha)
 wymagaj(zgodnyPF(JSON.parse(await cmd(dir,process.execPath,['one/convergence/manifest.mjs','--json'])),sha))
 mkdirSync(baza,{recursive:true})
 mkdirSync(studio)
 await cmd(dir,process.execPath,['--no-warnings','--import=./one/product-first/para.mjs','one/zywe/zbuduj.mjs',studio,'--director'],600000)
 const stan=JSON.parse(readFileSync(join(studio,'stan.json')))
 wymagaj(stan.ulica?.identity===true&&stan.ulica.soul===true&&stan.ulica.siec?.some(x=>x.id==='fabianka'))
 await sprawdz(dir,sha)
 sprawdzBiezace(m,true)
 writeFileSync(plik,JSON.stringify(m),{flag:'wx'})
}
