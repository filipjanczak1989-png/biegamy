// Mutacje wyboru biegu i próbnej poprawki. Każda musi dać asercję w testach, sam limit czasu się nie liczy.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
//   node mutacje-wybor-biegu.mjs <czyste drzewo codex/biegamy-rc3-zlozenie> [od] [do]
const D=resolve(process.argv[2])+'/one/',T=['wybor-biegu.test.mjs','wybor-biegu-polaczenie.test.mjs'].map(f=>D+f)
const L=[
 ['dziennik.mjs',"z.typ!=='przypisanie'&&",""],
 ['dziennik.mjs',"&&z.poprawkaZrodla!==z.wersja",""],
 ['bramka-fit.mjs',"if(poprawiony(wersje))return wynik('poprawka człowieka')",""],
 ['bramka-fit.mjs',"if(nowy.przypisanie&&m.wpisy.some(","if(false&&m.wpisy.some("],
 ['bramka-fit.mjs',"JSON.stringify(x.przypisanie)===JSON.stringify(nowy.przypisanie)","true"],
 ['migracja/biegi.mjs',"!poprawiony(wersje)||","wersje.length<2||"],
 ['heritage/one.mjs',"const bezPlanu=({przypisanie,...w})=>w","const bezPlanu=w=>w"],
 ['heritage/one.mjs',"||podpisZPlanem(calosc,prev.h)",""],
 ['heritage/one.mjs',"podpis(calosc.historia[i].wersje.slice(0,stary.n))===stary.podpis||",""],
 ['heritage/one.mjs',"przypisanie:ostatnie.get(klucz(w)).przypisanie","przypisanie:null"],
 ['heritage/one.mjs',"wpisy:m.wpisy.map(bezPlanu)","wpisy:m.wpisy"],
 ['plan-importu.mjs',"      p.wersja===w.przypisanie.wersja&&p.status==='planned')\n    if(!plan||zajete.has(plan.id))continue","      p.status==='planned')\n    if(!plan||zajete.has(plan.id))continue"],
 ['plan-importu.mjs',"    if(!w.przypisanie||w.dostawca==='fit')continue","    if(!w.przypisanie)continue"],
 ['plan-importu.mjs',"&&!wybierzPlanDoDomkniecia(tegoDnia,w.training_type)",""],
 ['platforma.mjs',"zapis.przypisanie.okres!==(a.okresy?.plan??0)","false"],
 ['platforma.mjs',"if(reszta.przypisanie&&reszta.przypisanie.okres!==(a.okresy?.plan??0))reszta.przypisanie=null",""],
 ['bramka-fit.mjs',"w.odbiorca===odbiorca?w:{...w,bieg:null,przypisanie:null}","w"],
 ['bramka-fit.mjs',"if(w.odbiorca!==odbiorca||","if("],
 ['bramka-fit.mjs',"wymagaj(opcja&&opcja.stan===q.stan&&","wymagaj(opcja&&"],
 ['bramka-fit.mjs',"(q.plan===null||opcja.plany.includes(q.plan)),409)","true,409)"],
 ['bramka-fit.mjs',"if(tegoDnia.length<2&&!Object.hasOwn(w,'przypisanie'))return",""],
]
const od=+(process.argv[3]??1),do_=+(process.argv[4]??L.length);let zle=0
for(let i=od;i<=do_;i++){
  const [f,a,b]=L[i-1],p=D+f,o=readFileSync(p,'utf8')
  if(o.split(a).length!==2){console.log(i,'WZÓR',o.split(a).length-1,f,a.slice(0,80));zle++;continue}
  try{
    writeFileSync(p,o.replace(a,()=>b))
    const r=spawnSync(process.execPath,['--no-warnings','--test','--test-force-exit','--test-reporter=tap','--test-timeout=60000',...T],{encoding:'utf8',timeout:150000,env:{...process.env,NODE_TEST_CONTEXT:undefined}})
    const d=/failureType: '(testCodeFailure|uncaughtException|unhandledRejection|hookFailed)'/.test(r.stdout),c=r.status===0
    const gdzie=[...r.stdout.matchAll(/^not ok \d+ - (.*)$/gm)].map(m=>m[1].slice(0,60)).join(' | ')
    if(!d)zle++
    console.log(i,d?'wykryta':c?'PRZEŻYŁA':'NIEROZSTRZYGNIĘTA',f,JSON.stringify(a.slice(0,70)),d?'<- '+gdzie:'')
  }finally{writeFileSync(p,o)}
}
console.log(zle?'NIEWYKRYTE: '+zle:'Wykryto wszystkie '+(do_-od+1))
