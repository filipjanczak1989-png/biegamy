import {spawn} from 'node:child_process'

// Rodzaje niepowodzeń, które coś mówią o kodzie: asercja, wyjątek, odrzucona obietnica, padnięty krok przygotowania. Sam limit czasu nie mówi nic.
const DOWOD=/failureType: '(?:testCodeFailure|uncaughtException|unhandledRejection|hookFailed)'/
// Jeden nadzorowany proces na sterownik. Błąd środowiska lub limit nigdy nie jest dowodem wykrycia mutacji.
// --test-force-exit: zostawiony serwer nie trzyma procesu po ostatnim teście, więc powód niepowodzenia zawsze trafia do wyniku.
let aktywny=false
export async function przebieg(pliki,{limit=180000,test=60000,wzor=null}={}){
  if(aktywny)throw Error('Poprzedni proces testowy nadal działa.')
  if(!Array.isArray(pliki)||!pliki.length||![limit,test].every(n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647))throw Error('Błędny zakres próby.')
  aktywny=true
  try{
    return await new Promise((ok,zle)=>{
      const windows=process.platform==='win32'
      const p=spawn(process.execPath,['--no-warnings','--test','--test-concurrency=1','--test-force-exit','--test-reporter=tap',
        ...(windows?['--test-isolation=none']:[]),'--test-timeout='+test,...(wzor?['--test-name-pattern='+wzor]:[]),...pliki],
        // NODE_TEST_CONTEXT: przebieg uruchomiony z testu nie może udawać jego części, bo wtedy nie rusza żaden test.
        {stdio:['ignore','pipe','ignore'],detached:!windows,windowsHide:true,env:{...process.env,TZ:'Europe/Warsaw',NODE_TEST_CONTEXT:undefined}})
      let limitCzasu=false,blad,wynik=''
      p.stdout.setEncoding('utf8').on('data',c=>{wynik+=c})
      const zakoncz=()=>{
        if(!p.pid)return
        try{
          if(!windows)process.kill(-p.pid,'SIGKILL')
          else if(p.exitCode===null&&p.signalCode===null)p.kill()
        }catch(e){if(e.code!=='ESRCH')blad=e}
      }
      const zegar=setTimeout(()=>{limitCzasu=true;zakoncz()},limit)
      p.once('error',e=>{blad=e})
      // Wyjście głównego procesu kończy próbę także wtedy, gdy zostawiony potomek trzyma otwarte wyjście.
      p.once('exit',()=>{if(!windows)zakoncz()})
      p.once('close',(kod,sygnal)=>{
        clearTimeout(zegar)
        if(!windows)zakoncz()
        if(blad)return zle(blad)
        if(limitCzasu)return zle(Object.assign(Error('Przerwano proces testowy: limit czasu'),{limit:true}))
        if(sygnal||![0,1].includes(kod))return zle(Error('Przerwano proces testowy: '+(sygnal??kod)))
        const czysty=kod===0&&/^# pass [1-9]/m.test(wynik)
        ok({czysty,dowod:!czysty&&DOWOD.test(wynik)})
      })
    })
  }finally{aktywny=false}
}
// Mutacja jest wykryta dopiero wtedy, gdy któryś test zawiódł na kodzie. Zestaw, który tylko się zawiesił, niczego nie dowodzi: szukamy dalej,
// a bez dowodu wynik jest czerwony. Błąd środowiska przerywa całą serię.
export const NIEROZSTRZYGNIETA='NIEROZSTRZYGNIĘTA (tylko limit czasu)'
export async function sprawdz(przebiegi){
  let zawis=false
  for(const uruchom of przebiegi){
    let w
    try{w=await uruchom()}catch(e){if(!e.limit)throw e;zawis=true;continue}
    if(w.dowod)return {wykryta:true,opis:'wykryta '}
    if(!w.czysty)zawis=true
  }
  return {wykryta:false,opis:zawis?NIEROZSTRZYGNIETA:'PRZEŻYŁA'}
}
