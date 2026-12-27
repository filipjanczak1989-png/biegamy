import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {historyczneSha,poprzednieSha,wspolneSha,sprawdz,laboratorium} from './rc2.mjs'

const repo=fileURLToPath(new URL('../../',import.meta.url))
const url='https://github.com/filipjanczak1989-png/biegamy.git'
const branch='codex/one-grand-convergence-ii'
// Dopisać dopiero po nominacji pełnego SHA. Lista nie pochodzi z sieci.
export const manifest=JSON.parse(readFileSync(new URL('./nominacja.json',import.meta.url)))
export function nominacja(m){
  if(m.sha!==wspolneSha||m.status!=='laboratorium'||m.node!=='24.12.0'||!['one-izolacja','testy','bramki'].every(k=>Number.isSafeInteger(m.kontrole?.[k])&&m.kontrole[k]>0))throw Error('Niezgodna nominacja')
  return m.sha
}
nominacja(manifest)
export const wydania=[{sha:wspolneSha,opis:'Grand Convergence II · Wiesław, Signature, zawodnik i trener, Living World, Flagship Studio.'},{sha:poprzednieSha,opis:'Grand Convergence II · poprzednia wersja lokalna.'},{sha:historyczneSha,opis:'Grand Convergence · 10 tygodni historii, planowanie, Studio OS i Jezioro Świetlik.'}]
const katalog=sha=>join(repo,'..','wspolne-'+sha.slice(0,8))
async function wykonaj(cwd,exe,args,timeout=45000){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',TZ:'Europe/Warsaw'}
  delete env.BM_ZYWE
  return (await promisify(execFile)(exe,args,{env,cwd,timeout,windowsHide:true,maxBuffer:2097152})).stdout.trim()
}
export async function bramki(m,pobierz=fetch){
  nominacja(m)
  const repo='filipjanczak1989-png/biegamy'
  for(const [name,id] of Object.entries(m.kontrole)){
    const r=await pobierz('https://api.github.com/repos/'+repo+'/actions/runs/'+id,{redirect:'error',signal:AbortSignal.timeout(10000)})
    if(!r.ok)throw Error('Nie można potwierdzić GitHub Actions')
    const w=await r.json()
    if(w.id!==id||w.name!==name||w.repository?.full_name!==repo||w.head_sha!==m.sha||w.head_branch!==branch||w.status!=='completed'||w.event!=='push'||w.conclusion!=='success')throw Error('Odmowa kwalifikacji')
  }
}
export async function przygotuj(sha,profil){
  if(sha!==wspolneSha||process.versions.node!=='24.12.0')throw Error('Brak nominacji lub Node')
  await bramki(manifest)
  const dir=katalog(sha)
  await wykonaj(repo,process.execPath,['one/delivery/aktualizuj.mjs'],3000000)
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
  const start=lista===wydania?(lista.find(w=>gotowy(w.sha))?.sha??poprzednieSha):wspolneSha
  const oba=lista===wydania&&gotowy(poprzednieSha)&&gotowy(wspolneSha)
  let stan=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{
    sha:start,poprzedni:oba?poprzednieSha:null,gotowe:oba?[wspolneSha,poprzednieSha]:[start],rev:0
  }
  if(lista===wydania)for(const {sha} of lista)if(gotowy(sha)&&!stan.gotowe.includes(sha))stan.gotowe.push(sha)
  const znany=sha=>lista.some(x=>x.sha===sha)
  if(!znany(stan.sha)||!stan.gotowe.includes(stan.sha))throw Error('Niezatwierdzony wybór')
  function zapisz(zmiana){
    const nowy={...stan,...zmiana,rev:stan.rev+1}
    mkdirSync(dir,{recursive:true})
    const tmp=path+'.'+process.pid+'.'+Date.now()
    writeFileSync(tmp,JSON.stringify(nowy),{flag:'wx',flush:true})
    if(existsSync(path))writeFileSync(path+'.'+stan.rev+'.'+Date.now()+'.bak',readFileSync(path),{flag:'wx',flush:true})
    renameSync(tmp,path)
    stan=nowy
  }
  let siec=null,wToku=false
  let info='Sprawdź dostępność nowych wydań.'
  return {
    stan:()=>({...stan,info,lista,siec,manifest}),
    async sprawdz(){
      if(wToku)return
      wToku=true
      try{
        const linia='codex/astra-grand-convergence-'
        const refs=await wykonaj(repo,'git',['ls-remote',url,'refs/heads/'+branch,'refs/heads/'+linia+'*','refs/heads/codex/astra-director-iii'],18000)
        const glowy=new Map(refs.split('\n').map(l=>l.trim().split(/\s+/).reverse()))
        const droga=['x','ix','viii','vii','vi','v','iv','iii'].map(n=>linia+n).find(b=>glowy.has('refs/heads/'+b))??branch
        const sha=glowy.get('refs/heads/'+droga)
        if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Brak gałęzi')
        const director=glowy.get('refs/heads/codex/astra-director-iii')
        siec={sha,droga,czas:Date.now(),od:stan.sha,...(/^[a-f0-9]{40}$/.test(director)?{director}:{})}
        try{
          const zakres=stan.sha+'..'+sha
          try{await wykonaj(repo,'git',['cat-file','-e',sha+'^{commit}'])}
          catch{await wykonaj(repo,'git',['fetch','--no-tags','--no-recurse-submodules','--no-write-fetch-head',url,sha])}
          await wykonaj(repo,'git',['merge-base','--is-ancestor',stan.sha,sha])
          siec.roznica=Number(await wykonaj(repo,'git',['rev-list','--count',zakres]))
          siec.zmiany=await wykonaj(repo,'git',['log','-8','--format=%h %s',zakres])
        }catch{/* Brak wiarygodnego porównania. Nigdy nie przełączaj na HEAD gałęzi. */}
        info=sha===wspolneSha?'GitHub zgodny z nominacją.':'🔵 Wersja rozwojowa '+sha.slice(0,8)+' czeka na nominację.'
      }catch{info='⚪ Brak połączenia z GitHubem. Zachowano wybór lokalny.';siec=null;throw Error('GitHub')}
      finally{wToku=false}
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
      siec=null;info='Zmieniono wybór. Sprawdź dostępne aktualizacje.'
    }
  }
}
