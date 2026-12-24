import {spawn} from 'node:child_process'

// Rodzaje niepowodzeń, które coś mówią o kodzie: asercja, wyjątek, odrzucona obietnica, padnięty przygotowawczy krok. Sam limit czasu nie mówi nic.
const DOWOD=/failureType: '(?:testCodeFailure|uncaughtException|unhandledRejection|hookFailed)'/
// Jeden przebieg testów w osobnej grupie procesów. Po zakończeniu albo po limicie znika cała grupa,
// razem z serwerami i pisarzami, których popsuty kod nie zdążył zamknąć.
// --test-force-exit: zostawiony serwer nie trzyma procesu po ostatnim teście, więc powód niepowodzenia zawsze trafia do wyniku.
export function przebieg(pliki,{limit=180000,test=60000,wzor=null}={}){
  return new Promise((ok,zle)=>{
    const p=spawn(process.execPath,['--no-warnings','--test','--test-force-exit','--test-reporter=tap','--test-timeout='+test,...(wzor?['--test-name-pattern='+wzor]:[]),...pliki],
      {stdio:['ignore','pipe','ignore'],detached:true,env:{...process.env,TZ:'Europe/Warsaw',NODE_TEST_CONTEXT:undefined}})   // uruchomiony z testu nie może udawać jego części: wtedy nie rusza żaden test
    const zakoncz=()=>{try{process.kill(-p.pid,'SIGKILL')}catch{}}
    let poLimicie=false,wynik=''
    p.stdout.setEncoding('utf8').on('data',c=>{wynik+=c})
    const zegar=setTimeout(()=>{poLimicie=true;zakoncz()},limit)
    p.once('error',zle)
    p.once('close',kod=>{clearTimeout(zegar);zakoncz();const czysty=kod===0&&!poLimicie&&/^# pass [1-9]/m.test(wynik);ok({czysty,poLimicie,dowod:kod!==0&&DOWOD.test(wynik)})})
  })
}
// Mutacja jest wykryta dopiero wtedy, gdy któryś test zawiódł na kodzie. Zestaw, który tylko się zawiesił, niczego nie dowodzi: szukamy dalej.
export const NIEROZSTRZYGNIETA='NIEROZSTRZYGNIĘTA (tylko limit czasu)'
export async function sprawdz(przebiegi){
  let zawis=false
  for(const uruchom of przebiegi){
    const w=await uruchom()
    if(w.dowod)return {wykryta:true,opis:'wykryta '}
    if(!w.czysty)zawis=true
  }
  return {wykryta:false,opis:zawis?NIEROZSTRZYGNIETA:'PRZEŻYŁA'}
}
