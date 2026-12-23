import {spawn} from 'node:child_process'

// Jeden przebieg testów w osobnej grupie procesów. Po zakończeniu albo po limicie znika cała grupa,
// razem z serwerami i pisarzami, których popsuty kod nie zdążył zamknąć.
export function przebieg(pliki,{limit=180000,test=60000,wzor=null}={}){
  return new Promise((ok,zle)=>{
    const p=spawn(process.execPath,['--no-warnings','--test','--test-timeout='+test,...(wzor?['--test-name-pattern='+wzor]:[]),...pliki],{stdio:'ignore',detached:true,env:{...process.env,TZ:'Europe/Warsaw'}})
    const zakoncz=()=>{try{process.kill(-p.pid,'SIGKILL')}catch{}}
    let poLimicie=false
    const zegar=setTimeout(()=>{poLimicie=true;zakoncz()},limit)
    p.once('error',zle)
    p.once('exit',kod=>{clearTimeout(zegar);zakoncz();ok({czysty:kod===0&&!poLimicie,poLimicie})})
  })
}
