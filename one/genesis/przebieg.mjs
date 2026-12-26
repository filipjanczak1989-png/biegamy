import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'

// Co mówi coś o kodzie, a co o komputerze (GC-03 z niezależnego odbioru). Dowodem jest nazwany test, który zawiódł na kodzie: porównanie
// albo wyjątek. Brak pliku, programu, portu albo miejsca na dysku to stan komputera. Plik, którego nie dało się uruchomić, niczego nie
// sprawdził, a plik bez ani jednego testu nie jest czysty. Sam limit czasu nie mówi nic.
const PADL=['testCodeFailure','uncaughtException','unhandledRejection','hookFailed'],PLIK=/\.[cm]?js$/
const KOMPUTER=/\b(?:ENOENT|EACCES|EPERM|ENOSPC|EMFILE|ENFILE|ENOMEM|EADDRINUSE|EADDRNOTAVAIL|ETXTBSY|EPIPE|ECONNREFUSED|ECONNRESET|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND)\b|\bfetch failed\b|\bsocket hang up\b/
function niepowodzenia(tap){
  const l=tap.split('\n'),wynik=[]
  for(const [i,w] of l.entries()){
    const m=/^( *)not ok \d+ - (.*)$/.exec(w)
    if(!m)continue
    const o={test:m[2],rodzaj:'',kod:'',blad:''},wciecie=m[1]+'  '
    for(let j=i+1;j<l.length&&l[j]!==wciecie+'...';j++){
      const p=new RegExp('^'+wciecie+'(failureType|code|error): (.*)$').exec(l[j])
      if(!p)continue
      const wartosc=/^\|-?$/.test(p[2])?l.slice(j+1).find(x=>x.trim())?.trim()??'':p[2].replace(/^(['"])(.*)\1$/,'$2')
      o[{failureType:'rodzaj',code:'kod',error:'blad'}[p[1]]]=wartosc
    }
    if(o.rodzaj!=='subtestsFailed')wynik.push(o)
  }
  return wynik
}
export function ocen(kod,tap){
  const nazwane=[...tap.matchAll(/^ *(?:not )?ok \d+ - (.*)$/gm)].some(m=>!PLIK.test(m[1])),l=niepowodzenia(tap)
  if(kod===0&&nazwane&&/^# pass [1-9]/m.test(tap))return {czysty:true,dowod:null,powod:null}
  const padly=l.filter(o=>PADL.includes(o.rodzaj)),oKodzie=padly.filter(o=>!PLIK.test(o.test)&&!KOMPUTER.test(o.kod+' '+o.blad))
  const p=oKodzie.find(o=>o.kod==='ERR_ASSERTION')??oKodzie[0]
  if(p)return {czysty:false,dowod:p.kod==='ERR_ASSERTION'?'porownanie':'wyjatek',powod:p}
  return {czysty:false,dowod:null,powod:padly[0]??(nazwane||l.length?null:{test:'plik bez testów',blad:'nic się nie uruchomiło'})}
}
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
        ok(ocen(kod,wynik))
      })
    })
  }finally{aktywny=false}
}
// Mutacja jest wykryta dopiero wtedy, gdy nazwany test zawiódł na kodzie. Porównanie wystarcza od razu. Wyjątek i awaria przygotowania
// wymagają kontroli: ten sam zestaw musi w tej chwili przejść na kodzie bez usterki i jeszcze raz zawieść z usterką. Bez tego wynik jest czerwony.
export const NIEROZSTRZYGNIETA='NIEROZSTRZYGNIĘTA (tylko limit czasu)'
const kto=(p,dopisek='')=>'wykryta '+(p?'przez „'+p.test.slice(0,70)+'”'+dopisek+' ':'')
export async function sprawdz(przebiegi,kontrola=null){
  let zawis=false,niepewna=null
  for(const uruchom of przebiegi){
    let w
    const raz=async fn=>{try{return await fn()}catch(e){if(!e.limit)throw e;zawis=true;return null}}
    if(!(w=await raz(uruchom)))continue
    if(w.dowod==='porownanie')return {wykryta:true,opis:kto(w.powod)}
    if(w.czysty)continue
    if(!w.powod){zawis=true;continue}
    if(kontrola){
      const bez=await raz(()=>kontrola(uruchom)),znowu=bez?.czysty?await raz(uruchom):null
      if(znowu&&!znowu.czysty&&znowu.powod?.test===w.powod.test)return {wykryta:true,opis:kto(w.powod,', bez usterki przechodzi')}
    }
    niepewna??=w.powod
  }
  return {wykryta:false,opis:niepewna?'NIEROZSTRZYGNIĘTA („'+niepewna.test.slice(0,70)+'”: '+niepewna.blad.slice(0,90)+')':zawis?NIEROZSTRZYGNIETA:'PRZEŻYŁA'}
}
// Jedna usterka: zapis pliku, próby, kontrola na kodzie bez usterki i zawsze powrót do oryginału.
export async function usterka(adres,oryginal,zmieniony,przebiegi){
  const zapisz=t=>writeFileSync(adres,t)
  zapisz(zmieniony)
  try{return await sprawdz(przebiegi,async uruchom=>{zapisz(oryginal);try{return await uruchom()}finally{zapisz(zmieniony)}})}
  finally{zapisz(oryginal)}
}
