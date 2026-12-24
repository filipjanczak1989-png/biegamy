import {spawn} from 'node:child_process'

// Jeden nadzorowany proces na sterownik. Błąd środowiska lub limit zatrzymuje
// całą serię, nigdy nie jest dowodem wykrycia mutacji.
let aktywny=false
export async function przebieg(pliki,{limit=180000,test=60000,wzor=null}={}){
  if(aktywny)throw Error('Poprzedni proces testowy nadal działa.')
  if(!Array.isArray(pliki)||!pliki.length||![limit,test].every(n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647))throw Error('Błędny zakres próby.')
  aktywny=true
  try{
    return await new Promise((ok,zle)=>{
      const windows=process.platform==='win32'
      const p=spawn(process.execPath,['--no-warnings','--test','--test-concurrency=1',
        ...(windows?['--test-isolation=none']:[]),'--test-timeout='+test,...(wzor?['--test-name-pattern='+wzor]:[]),...pliki],
        {stdio:'ignore',detached:!windows,windowsHide:true,env:{...process.env,TZ:'Europe/Warsaw'}})
      let limitCzasu=false,blad
      const zakoncz=()=>{
        if(!p.pid)return
        try{
          if(!windows)process.kill(-p.pid,'SIGKILL')
          else if(p.exitCode===null&&p.signalCode===null)p.kill()
        }catch(e){if(e.code!=='ESRCH')blad=e}
      }
      const zegar=setTimeout(()=>{limitCzasu=true;zakoncz()},limit)
      p.once('error',e=>{blad=e})
      p.once('close',(kod,sygnal)=>{
        clearTimeout(zegar)
        if(!windows)zakoncz()
        if(blad)return zle(blad)
        if(limitCzasu||sygnal||![0,1].includes(kod))return zle(Error('Przerwano proces testowy: '+(limitCzasu?'limit czasu':sygnal??kod)))
        ok({czysty:kod===0,poLimicie:false})
      })
    })
  }finally{aktywny=false}
}
