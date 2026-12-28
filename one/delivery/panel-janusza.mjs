import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync} from 'node:fs'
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
    if(!url)return pref+(blad||(!existsSync(python)?'Brak Playwright w środowisku QA. Próby zablokowane.':'Panel wyłączony'))
    try{
      const r=await fetch(url+'/state',{redirect:'error',signal:AbortSignal.timeout(2000)})
      if(!r.ok)throw Error()
      return pref+podsumowanie(await r.json(),sha)
    }catch{return pref+'Brak potwierdzenia stanu'}
  }
  async function otworz(start){
    if(url)return start(url)
    if(dziecko||!existsSync(python))return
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
      await start(url)
    }catch{blad='Sprawdź SHA, czystość kopii i Playwright. Panel nie został uruchomiony.';koniec()}
  }
  return {stan,otworz,koniec,aktywny:()=>!!dziecko}
}
