import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {poprzednieSha,wspolneSha,sprawdz,laboratorium} from './rc2.mjs'

const repo=fileURLToPath(new URL('../../',import.meta.url))
const url='https://github.com/filipjanczak1989-png/biegamy.git'
const branch='codex/one-grand-convergence-ii'
// Dopisać dopiero po nominacji pełnego SHA. Lista nie pochodzi z sieci.
export const wydania=[{sha:wspolneSha,opis:'Grand Convergence II · Wiesław, Signature, zawodnik i trener, Living World, Flagship Studio.'},{sha:poprzednieSha,opis:'Grand Convergence · 10 tygodni historii, planowanie, Studio OS i Jezioro Świetlik.'}]
const katalog=sha=>join(repo,'..','wspolne-'+sha.slice(0,8))
async function wykonaj(cwd,exe,args,timeout=45000){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',TZ:'Europe/Warsaw'}
  delete env.BM_ZYWE
  return (await promisify(execFile)(exe,args,{env,cwd,timeout,windowsHide:true,maxBuffer:2097152})).stdout.trim()
}
export async function przygotuj(sha,profil){
  if(sha!==wspolneSha||process.versions.node!=='24.12.0')throw Error('Brak nominacji lub Node')
  const dir=katalog(sha)
  await wykonaj(repo,process.execPath,['one/delivery/aktualizuj.mjs','--flagship'],3000000)
  await sprawdz(dir,sha)
  const lab=laboratorium(profil,true,'wspolne')
  try{
    const w=await lab.otworz()
    if(!await w.js("!!document.querySelector('.osoby article button')"))throw Error('Brak profili')
  }finally{await lab.zatrzymaj()}
  await sprawdz(dir,sha)
}
export function operator(profil,lista=wydania,kontrola=async sha=>sprawdz(katalog(sha),sha),test=przygotuj){
  const dir=join(profil,'BiegaMy-Delivery','centrum-ii')
  const path=join(dir,'laboratorium.json')
  const gotowy=sha=>existsSync(join(katalog(sha),'one/zywe-lokalne/stan.json'))
  const start=lista===wydania&&!gotowy(wspolneSha)?poprzednieSha:wspolneSha
  const oba=lista===wydania&&gotowy(poprzednieSha)&&gotowy(wspolneSha)
  let stan=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{
    sha:start,poprzedni:oba?poprzednieSha:null,gotowe:oba?[wspolneSha,poprzednieSha]:[start],rev:0
  }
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
      info=sha===wspolneSha?'Masz aktualną nominację '+sha.slice(0,8)+'.':!sha?'Brak informacji od integratora.':znany(sha)?'Zatwierdzone wydanie '+sha.slice(0,8):'Prace integratora '+sha.slice(0,8)+' · oczekiwanie na zatwierdzony numer wydania.'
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
