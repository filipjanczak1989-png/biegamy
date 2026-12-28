import {freemem} from 'node:os'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,lstatSync,readdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const commit='bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c'
const baza=fileURLToPath(new URL('../../../',import.meta.url))
const qa=join(baza,'qa-bdb418b8')
const python=join(baza,'qa-python','Scripts','python.exe')
const wykonaj=promisify(execFile)
export function podsumowanie(d,sha,teraz=Date.now()/1000){
  if(d?.sha!==sha)return 'Niezgodny SHA panelu'
  const r=d.runs?.find(v=>v.sha===sha)
  if(!r)return 'Brak próby dla '+sha
  if(!Array.isArray(r.jobs)||!Array.isArray(r.planned)||!Number.isFinite(r.start))return 'Niepełny raport'
  const problemy=r.jobs.flatMap(x=>x.issues??[])
  const ile=k=>problemy.filter(x=>x[0]===k).length
  const brak=r.planned.filter(n=>!r.jobs.some(x=>x.job===n&&x.status==='DONE'))
  const stan=!Number.isFinite(r.pulse)||r.pulse>teraz+60||teraz-r.pulse>86400?'STALE':r.status==='RUNNING'&&teraz-r.pulse>15?'INCOMPLETE':r.status
  return new Date(r.start*1000).toLocaleString('pl-PL')+' · '+sha+' · '+stan+' · P0: '+ile('P0')+' · P1: '+ile('P1')+' · pominięte w próbie: '+(brak.join(', ')||'brak')+' · zakres i dowody w panelu'
}
// Lokalne metadane. Raport standardowy i próba dostawy nie kwalifikują wydania.
export function ostatnieProby(sha,root=join(qa,'janusz','runs')){
  const wyniki=new Map()
  try{
    const dirs=readdirSync(root,{withFileTypes:true}).filter(x=>x.isDirectory()&&/^\d{8}-\d{6}-[a-f0-9]{6}$/.test(x.name))
    for(const dir of dirs.sort((a,b)=>b.name.localeCompare(a.name)).slice(0,20)){
      try{
        const plik=join(root,dir.name,'run.json')
        const stat=lstatSync(plik)
        if(!stat.isFile()||stat.size>2000000)continue
        const r=JSON.parse(readFileSync(plik,'utf8'))
        if(r.sha!==sha||!['standard','delivery','release','express','full'].includes(r.mode)||wyniki.has(r.mode))continue
        if(!Array.isArray(r.planned)||!r.planned.every(x=>/^[a-zA-Z0-9_-]{1,32}$/.test(x))||
          !r.jobs?.every(j=>j.sha===sha&&Array.isArray(j.issues))||!['REVIEW','INCOMPLETE','RUNNING','PASS','BLOCK'].includes(r.status))continue
        const opis=podsumowanie({sha,runs:[r]},sha)
        const uwagi=r.jobs.flatMap(j=>j.issues).filter(x=>x[0]==='review').length
        wyniki.set(r.mode,r.mode+' · '+opis+' · do przeglądu: '+uwagi)
      }catch{}
    }
  }catch{}
  return [...wyniki.values()].join(' / ')
}
export function szkicOffline(r,sha){
  if(r?.sha!==sha||typeof r.after!=='string'||typeof r.before!=='string'||!Number.isInteger(r.saved))return ''
  const utrata=/Szkic został usunięty|Usunięto kopię/i.test(r.after)
  if(utrata&&r.saved===0)return 'P1 · po 310 s offline usunięto szkic bez zapisu. Nie zamykaj formularza, sprawdź dziennik po powrocie sieci.'
  return 'Szkic po 310 s · wymaga sprawdzenia odzyskania treści.'
}
function wynikSzkicu(sha){
  if(!/^[a-f0-9]{40}$/.test(sha))return ''
  try{
    const path=join(baza,'qa-python','proba-szkic-'+sha.slice(0,8),'draft.json')
    const stat=lstatSync(path)
    if(!stat.isFile()||stat.size>100000)return ''
    return szkicOffline(JSON.parse(readFileSync(path,'utf8')),sha)
  }catch{return ''}
}
export function kontrolaJanusza(folder,sha){
  let dziecko,url,timer,blad=''
  const koniec=()=>{
    clearTimeout(timer)
    const p=dziecko
    if(p?.pid&&p.exitCode===null&&!p.killed){
      if(process.platform==='win32')execFile('taskkill',['/PID',String(p.pid),'/T','/F'],{windowsHide:true},()=>{})
      else p.kill()
    }
    url=undefined
  }
  async function stan(){
    const pref='Janusz 0.4.1 · '
    const ostrzezenie=wynikSzkicu(sha)
    const opis=pref+(ostrzezenie?ostrzezenie+' · ':'')
    if(!url)return opis+(blad||(!existsSync(python)?'Brak Playwright w środowisku QA. Próby zablokowane.':ostatnieProby(sha)||'Panel wyłączony'))
    try{
      const r=await fetch(url+'/state',{redirect:'error',signal:AbortSignal.timeout(2000)})
      if(!r.ok)throw Error()
      return opis+podsumowanie(await r.json(),sha)
    }catch{return pref+'Brak potwierdzenia stanu'}
  }
  async function zajety(){
    if(!url)return !!dziecko
    try{
      const r=await fetch(url+'/state',{redirect:'error',signal:AbortSignal.timeout(2500)})
      const state=await r.json()
      return !r.ok||state.sha!==sha||state.busy!==false
    }catch{return true}
  }
  async function proba(mode,start){
    if(!['express','full'].includes(mode))throw Error('Nieznany zakres')
    if(freemem()<600000*1024)throw Error('Za mało wolnej pamięci na test przeglądarkowy')
    await otworz(async adres=>{
      if(await zajety())throw Error('Sprawdź stan Janusza przed próbą')
      const opcje=()=>({redirect:'error',signal:AbortSignal.timeout(5000)})
      const strona=await fetch(adres+'/',opcje())
      const nonce=(await strona.text()).match(/'X-Janusz':'([A-Za-z0-9_-]{32})'/)?.[1]
      if(!strona.ok||!nonce)throw Error('Niezgodny panel Janusza')
      const r=await fetch(adres+'/start/'+mode,{...opcje(),method:'POST',headers:{Origin:adres,'X-Janusz':nonce}})
      if(r.status!==202)throw Error('Brak potwierdzenia startu Janusza')
      await start(adres)
    })
  }
  async function otworz(start){
    if(url)return start(url)
    if(dziecko||!existsSync(python))throw Error('Sprawdź qa-python')
    try{
      for(const [cwd,id] of [[qa,commit],[join(baza,folder),sha]]){
        const git=async(...args)=>(await wykonaj('git',args,{cwd,windowsHide:true,timeout:15000})).stdout.trim()
        if(await git('rev-parse','HEAD')!==id||await git('status','--porcelain'))throw Error()
      }
      await wykonaj(python,['-I','-B','-c','import playwright.sync_api'],{windowsHide:true,timeout:10000})
      const env={...process.env,BM_CHROMIUM:join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'),PLAYWRIGHT_BROWSERS_PATH:join(baza,'qa-python','pw'),PYTHONUTF8:'1'}
      delete env.JANUSZ_SEED
      const p=spawn(python,['-E','-s','-B','janusz/centrum.py',join(baza,folder),sha],{cwd:qa,env,windowsHide:true,stdio:['ignore','pipe','ignore']})
      dziecko=p
      p.once('close',()=>{if(dziecko===p){dziecko=url=null;clearTimeout(timer)}})
      const linie=createInterface({input:p.stdout})
      const timeout=AbortSignal.timeout(15000)
      const [adres]=await Promise.race([once(linie,'line',{signal:timeout}),once(p,'close',{signal:timeout})])
      if(!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(adres))throw Error()
      const info=await fetch(adres+'/state',{redirect:'error',signal:timeout})
      if(!info.ok||(await info.json()).sha!==sha||dziecko!==p)throw Error()
      url=adres;timer=setTimeout(koniec,2*3600000);blad=''
    }catch{blad='Sprawdź SHA, czystość kopii i Playwright. Panel nie został uruchomiony.';koniec();throw Error(blad)}
    await start(url)
  }
  return {stan,otworz,proba,zajety,koniec,aktywny:()=>!!dziecko}
}
