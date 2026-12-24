// Mutacje Convergence na dokładnym SHA. Każdy log niesie SHA, dokładną zmianę, polecenie i pełny zapis testów.
//   node rc3-mutacje.mjs <czyste drzewo One z zależnościami> <katalog logów poza repo> [numery, domyślnie 180,184,252,254,277]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const [D,LOGI,...co]=[resolve(process.argv[2]),resolve(process.argv[3]),...process.argv.slice(4)],git=(...a)=>execFileSync('git',['-C',D,...a],{encoding:'utf8'})
const lista=await (async()=>{ // te same mutacje i numery, które liczy one/convergence/mutacje.mjs w tym drzewie
  const s=readFileSync(D+'/one/convergence/mutacje.mjs','utf8'),i=s.indexOf('const W='),j=s.indexOf('const testy=')
  return (await import('data:text/javascript,'+encodeURIComponent(s.slice(i,j)+'\nexport {lista}'))).lista
})()
mkdirSync(LOGI,{recursive:true})
if(git('status','--porcelain').trim())throw Error('drzewo nie jest czyste')
const SHA=git('rev-parse','HEAD').trim(),POLECENIE=['--no-warnings','--test','--test-timeout=60000','--test-force-exit','--test-reporter=tap']
const bieg=plik=>new Promise(ok=>{
  const p=spawn(process.execPath,[...POLECENIE,plik],{cwd:D+'/one',detached:true,env:{...process.env,TZ:'Europe/Warsaw'}})
  let o='',limit=false;const t0=Date.now(),z=setTimeout(()=>{limit=true;try{process.kill(-p.pid,'SIGKILL')}catch{}},420000)
  p.stdout.on('data',c=>{o+=c});p.stderr.on('data',c=>{o+=c})
  p.on('exit',kod=>{clearTimeout(z);try{process.kill(-p.pid,'SIGKILL')}catch{};ok({kod,limit,s:((Date.now()-t0)/1000).toFixed(1),o})})
})
const liczby=o=>['tests','pass','fail','cancelled','skipped'].map(k=>k+' '+(o.match(new RegExp('^# '+k+' (\\d+)','m'))?.[1]??'?')).join(', ')
const rodzaje=o=>{const m={};for(const [,k] of o.matchAll(/failureType: '(\w+)'/g))m[k]=(m[k]??0)+1;return Object.entries(m).map(([k,v])=>k+' '+v).join(', ')||'brak'}
const numery=(co[0]??'180,184,252,254,277').split(',').map(Number),kontrola=new Map(),wiersze=[]
for(const nr of numery){
  const [plik,a,b,test]=lista[nr-1],adres=new URL(plik,'file://'+D+'/one/convergence/'),oryg=readFileSync(adres,'utf8')
  if(!kontrola.has(test)){const w=await bieg(test);kontrola.set(test,'kod '+w.kod+', '+liczby(w.o)+', '+w.s+' s');console.log('kontrola',test,kontrola.get(test))}
  if(oryg.split(a).length!==2)throw Error('wzorzec '+nr)
  writeFileSync(adres,oryg.replace(a,()=>b))
  try{
    const zmiana=git('diff','--no-color','-U1'),w=await bieg(test),dowod=/failureType: '(testCodeFailure|uncaughtException|unhandledRejection|hookFailed)'/.test(w.o)
    const osad=dowod?'WYKRYTA asercją albo wyjątkiem':w.kod===0?'PRZEŻYŁA':'NIEROZSTRZYGNIĘTA: sam limit czasu'
    const naglowek=['Mutacja Convergence nr '+nr,'SHA '+SHA,'Środowisko: Linux, node '+process.version,'Polecenie (katalog one): node '+POLECENIE.join(' ')+' '+test,'Ten sam plik testów bez mutacji: '+kontrola.get(test),
      'Wynik: '+osad,'Kod '+w.kod+', '+liczby(w.o)+', '+w.s+' s, limit całego biegu '+(w.limit?'TAK':'nie'),'Rodzaje porażek: '+rodzaje(w.o),'','Zmiana:',zmiana,'Pełny zapis testów:','']
    writeFileSync(LOGI+'/mutacja-'+nr+'.log',naglowek.join('\n')+w.o)
    wiersze.push([nr,osad,rodzaje(w.o),w.s+' s'].join(' | '));console.log(wiersze.at(-1))
  }finally{writeFileSync(adres,oryg)}
}
if(git('status','--porcelain').trim())throw Error('drzewo po biegu nie jest czyste')
writeFileSync(LOGI+'/podsumowanie.txt','SHA '+SHA+'\n'+[...kontrola].map(([t,w])=>'bez mutacji '+t+': '+w).join('\n')+'\n'+wiersze.join('\n')+'\n')
