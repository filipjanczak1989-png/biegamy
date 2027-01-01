const raw='https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/'
const feed=raw+'refs/heads/wicedyrektor/board-of-directors/laboratorium/wicedyrektor/board-147/live.json'
const release=raw+'codex/claudius-master-integration/one/koordynacja/REJESTR-WYDAN.json'
const cacheKey='bm.board.'+d.one
const seed=structuredClone(d)
function validate(z){
 const ok=x=>{if(!x)throw Error('Nieprawidłowe dane panelu')}
 ok(z.one===seed.one&&z.native===seed.native&&z.apk===seed.apk&&z.rc===seed.rc&&/^[a-f0-9]{40}$/.test(z.registry))
 ok(Number.isSafeInteger(z.revision)&&z.revision>=d.revision&&/^\d{4}-\d\d-\d\d$/.test(z.date))
 ok(z.team.length===seed.team.length&&JSON.stringify(z.rounds)===JSON.stringify(seed.rounds))
 for(const [name,url] of Object.values(z.refs)){
  ok(typeof name==='string'&&/^https:\/\/github\.com\/filipjanczak1989-png\/biegamy\/blob\/[0-9a-f]{40}\/[a-zA-Z0-9_./-]+$/.test(url)&&!url.includes('..'))
 }
 for(const [rows,n] of [[z.team,5],[z.areas,6],[z.decisions,4]]){
  ok(Array.isArray(rows))
  for(const r of rows)ok(Array.isArray(r)&&r.length===n&&r.every(v=>typeof v==='string'&&!/^[=+@-]/.test(v))&&Object.hasOwn(z.refs,r[n-1]))
 }
 z.team.forEach((r,i)=>ok(r[0]===seed.team[i][0]&&['NOMINACJA','PASS','BLOCK','FAIL','INCOMPLETE','CZEKAMY','NOT TESTED'].includes(r[2])))
}
function apply(z){
 validate(z)
 if(z.revision===d.revision)return
 const q=el('q')?.value,f=el('filter')?.value
 d=z
 stats();render()
 if(q!==undefined&&el('q')){
  el('q').value=q
  if([...el('filter').options].some(o=>o.value===f))el('filter').value=f
  el('q').oninput()
 }
}
async function load(url){
 const a=await fetch(url+"?board="+Math.floor(Date.now()/60000),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
 if(!a.ok)throw Error('HTTP '+a.status)
 return a.json()
}
const now=()=>new Date().toLocaleString('pl-PL')
function footer(){
 el('foot').textContent='One 1.4.7 · Wersja panelu '+d.revision+' · Dane z '+d.date+' · Odczyt GitHuba co 5 minut przy otwartej karcie. Raporty sprawdzane osobno w tle co godzinę.'
}
let lastOK=''
async function refresh(){
 if(el('refresh').disabled)return
 el('refresh').disabled=true
 el('sync').textContent='Sprawdzam GitHub…'
 try{
  const [a,b]=await Promise.allSettled([load(feed),load(release)])
  const valid=b.status==='fulfilled'&&b.value?.kandydat===seed.one&&b.value.wydania?.some(x=>x.sha===seed.one&&x.sekwencja===24&&x.stan==='kandydat')
  if(!valid)throw Error(b.status==='fulfilled'?'Zmiana lub rozbieżność rejestru. Wstrzymano aktualizację 1.4.7':'Brak połączenia z rejestrem')
  if(a.status!=='fulfilled')throw Error('Brak dostępu do raportów')
  if(a.value?.one===d.one && Number.isSafeInteger(a.value.revision) && a.value.revision<d.revision)
   throw Error('GitHub zwrócił starszą kopię. Zachowano wersję '+d.revision)
  apply(a.value)
  lastOK=now()
  try{localStorage.setItem(cacheKey,JSON.stringify({d,lastOK}))}catch{}
  el('sync').textContent='GitHub • Pobrano panel i rejestr '+lastOK
 }catch(e){
  el('sync').textContent=e.message+' • Pokazuję zapis '+d.date+(lastOK?' • Ostatni odczyt '+lastOK:'')
 }finally{footer();el('refresh').disabled=false}
}
try{const saved=JSON.parse(localStorage.getItem(cacheKey));if(saved){apply(saved.d);lastOK=saved.lastOK}}catch{}
footer();refresh()
setInterval(()=>{if(!document.hidden)refresh()},300000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
window.addEventListener('online',refresh)
