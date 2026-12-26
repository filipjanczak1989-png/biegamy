import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {wspolneSha,sprawdz,laboratorium} from './rc2.mjs'

const repo=fileURLToPath(new URL('../../',import.meta.url))
const url='https://github.com/filipjanczak1989-png/biegamy.git'
const branch='codex/one-grand-convergence-ii'
// Dopisać dopiero po nominacji pełnego SHA. Lista nie pochodzi z sieci.
export const wydania=[{sha:wspolneSha,opis:'Grand Convergence · 10 tygodni historii, planowanie, Studio OS i Jezioro Świetlik.'}]
const katalog=sha=>join(repo,'..','wspolne-'+sha.slice(0,8))
async function wykonaj(cwd,exe,args,timeout=45000){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',TZ:'Europe/Warsaw'}
  delete env.BM_ZYWE
  return (await promisify(execFile)(exe,args,{env,cwd,timeout,windowsHide:true,maxBuffer:2097152})).stdout.trim()
}
export async function przygotuj(sha,profil){
  if(!wydania.some(x=>x.sha===sha)||sha===wspolneSha||!/^([a-f0-9]{40})$/.test(sha)||process.versions.node!=='24.12.0')throw Error('Brak nominacji lub Node')
  const dir=katalog(sha)
  if(existsSync(dir))throw Error('Kopia już istnieje')
  await wykonaj(repo,'git',['fetch','--no-write-fetch-head','--no-tags',url,sha],180000)
  if(await wykonaj(repo,'git',['rev-parse',sha+'^{commit}'])!==sha)throw Error('Inna wersja')
  await wykonaj(repo,'git',['worktree','add','--detach',dir,sha],180000)
  if(!existsSync(join(dir,'one/instaluj.mjs')))await wykonaj(dir,'git',['sparse-checkout','add','one'],120000)
  await sprawdz(dir,sha)
  await wykonaj(dir,process.execPath,['one/instaluj.mjs'],300000)
  await wykonaj(dir,process.execPath,['one/zywe/start.mjs','--przygotuj'],1200000)
  await sprawdz(dir,sha)
  const lab=laboratorium(profil,true,'wspolne',false,sha)
  try{
    const w=await lab.otworz()
    if(!await w.js("!!document.querySelector('.osoby article button')"))throw Error('Brak profili')
  }finally{await lab.zatrzymaj()}
  await sprawdz(dir,sha)
}
export function operator(profil,lista=wydania,kontrola=async sha=>sprawdz(katalog(sha),sha),test=przygotuj){
  const dir=join(profil,'BiegaMy-Delivery','centrum-ii')
  const path=join(dir,'laboratorium.json')
  let stan=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{sha:wspolneSha,poprzedni:null,gotowe:[wspolneSha],rev:0}
  const znany=sha=>lista.some(x=>x.sha===sha)
  if(!znany(stan.sha)||!stan.gotowe.includes(stan.sha))throw Error('Niezatwierdzony wybór')
  function zapisz(zmiana){
    const nowy={...stan,...zmiana,rev:stan.rev+1}
    mkdirSync(dir,{recursive:true})
    const tmp=path+'.'+process.pid+'.'+Date.now()
    writeFileSync(tmp,JSON.stringify(nowy),{flag:'wx',flush:true})
    renameSync(tmp,path)
    stan=nowy
  }
  let info='Sprawdź dostępność nowych wydań.'
  return {
    stan:()=>({...stan,info,lista}),
    async sprawdz(){
      const refs=await wykonaj(repo,'git',['ls-remote',url,'refs/heads/'+branch])
      const sha=refs.split(/\s/)[0]
      info=!sha?'Brak informacji od integratora.':znany(sha)?'Zatwierdzone wydanie '+sha.slice(0,8):'Prace integratora '+sha.slice(0,8)+' · oczekiwanie na zatwierdzony numer wydania.'
    },
    async pobierz(sha){
      if(!znany(sha)||stan.gotowe.includes(sha))throw Error('Odmowa')
      await test(sha,profil)
      zapisz({gotowe:[...stan.gotowe,sha]})
    },
    async wybierz(sha){
      if(!znany(sha)||!stan.gotowe.includes(sha)||sha===stan.sha)throw Error('Odmowa')
      await kontrola(sha)
      zapisz({sha,poprzedni:stan.sha})
    }
  }
}
