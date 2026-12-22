import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {monitorEventLoopDelay} from 'node:perf_hooks'
const moduł=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await moduł('convergence/srodowisko')
const {SYSTEM}=await moduł('genesis/genesis')
const N=Number(process.argv[2])
if(![20,50,100].includes(N))throw Error('20/50/100')
const zamknij=[],s=srodowisko({after:f=>zamknij.push(f)},{docelowy:true})
const konta=Array.from({length:N},(_,i)=>'osoba'+i)
const pomiary={},petla=monitorEventLoopDelay({resolution:10})
let peak=0,busy=0
const pamiec=()=>peak=Math.max(peak,process.memoryUsage().rss)
async function krok(n,fn){
  const t=performance.now()
  let r
  try{r=await fn()}catch(e){r={s:e.code??'wyjatek',j:String(e)}}
  const x=pomiary[n]??={kody:{},ms:[]}
  x.ms.push(performance.now()-t)
  x.kody[r.s]=(x.kody[r.s]??0)+1
  if(/SQLITE_BUSY|SQLITE_LOCKED|database is locked/.test(JSON.stringify(r.j)))busy++
  pamiec()
  return r
}
try{
  await s.start(g=>{
    g.utworzKonto(SYSTEM,{id:'szef',nazwa:'QA Studio'})
    g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Klub QA',wlasciciel:'szef'})
    for(const id of konta){
      g.zarejestruj(SYSTEM,{id,nazwa:'QA '+id,dostawca:'test',podmiot:id})
      g.nadajRole('szef',{org:'las',konto:id,rola:'zawodnik'})
    }
  })
  petla.enable()
  const t=performance.now()
  const otwarte=await Promise.all(konta.map(async id=>{
    const r=await krok('login',()=>s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod(id)}))
    if(r.s!==200)return
    const w=await krok('wejdz',()=>s.wejscie({typ:'wejdz',zeton:r.j.zeton,org:'las',rola:'zawodnik'}))
    if(w.s===200)return [id,w.j.sesja]
  }))
  const bledy=[]
  const fazy=[['kontekst',{}],['skrzynka',{}],['importuj',{}],['rozstrzygnij',{wersja:1,decyzja:'duplikat'}],['heritage',{typ:'sport'}],['powiadomienia',{}],['heritage',{typ:'stan'}]]
  await Promise.all(otwarte.filter(Boolean).map(async([id,k])=>{
    for(const [typ,q] of fazy){
      const r=await krok(q.typ??typ,()=>s.surowe(typ,q,k,0))
      if(typ==='kontekst'&&r.s===200&&r.j.konto!==id)throw Error('konto')
      if(typ==='importuj'&&r.s!==200){bledy.push(id);break}
    }
  }))
  petla.disable()
  const wyniki={N,sesje:otwarte.filter(Boolean).length,czasMs:Math.round(performance.now()-t),rssMiB:Math.round(peak/1048576),maxRSSKiB:process.resourceUsage().maxRSS,petlaMaxMs:Math.round(petla.max/1e6),jawneBlokady:busy}
  for(const [n,{ms,kody}] of Object.entries(pomiary)){
    ms.sort((a,b)=>a-b)
    const p=q=>Math.round(ms[Math.ceil(ms.length*q)-1])
    wyniki[n]={kody,p50:p(.5),p95:p(.95),max:p(1)}
  }
  if(N===100){
    const db=new DatabaseSync(s.pliki.heritage,{readOnly:true})
    try{
      wyniki.numeryOdmow=bledy.map(id=>db.prepare("SELECT nr FROM one_profile WHERE org='las' AND konto=?").get(id)?.nr)
    }finally{db.close()}
    const login=await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod(konta[0])})
    wyniki.dodatkoweLogowanie=login.s
    if(login.s===200)wyniki.dodatkowaSesja=(await s.wejscie({typ:'wejdz',zeton:login.j.zeton,org:'las',rola:'zawodnik'})).s
  }
  console.log(JSON.stringify(wyniki,null,2))
}finally{for(const fn of zamknij.reverse())await fn()}
