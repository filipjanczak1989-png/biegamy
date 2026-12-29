export const hex=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)
export const same=(a,b)=>hex(a?.sha)&&a.sha===b?.sha&&a.version===b.version&&a.sequence===b.sequence
export function grade(job,proof,expected){
  if(!job)return 'NOT TESTED'
  if(job.conclusion==='cancelled')return 'CANCELLED'
  if(job.conclusion==='skipped')return 'SKIPPED'
  if(job.conclusion==='timed_out'||job.status!=='completed')return 'INCOMPLETE'
  if(!proof||proof.expired||!hex(expected.sha)||['sha','attempt','id','run','tool','os','version','sequence'].some(k=>!expected[k]||expected[k]!==proof[k]))return 'INCOMPLETE'
  const step=n=>job.steps?.find(s=>s.name===n)?.conclusion
  if(step('Wykonanie')!=='success')return 'INCOMPLETE'
  if(proof.infrastructure)return 'INFRA ERROR'
  if(proof.interrupted)return 'INCOMPLETE'
  if(step('Wynik')==='failure'&&job.conclusion==='failure'&&/^[1-9]\d*$/.test(proof.code))return 'FAIL'
  return job.conclusion==='success'&&step('Wynik')==='success'&&proof.code==='0'?'PASS':'INCOMPLETE'
}
export function suite(log,status,minimum=1){
  if(/ERR_MODULE_NOT_FOUND|Cannot find module|No module named|ENOSPC|EADDRINUSE/.test(log))return 'INFRA ERROR'
  const n=k=>Number(log.match(new RegExp('^ℹ '+k+' (\\d+)\\r?$','m'))?.[1])
  if(status==null||status>=124||!/^ℹ duration_ms /m.test(log)||n('cancelled')!==0||!(n('tests')>=minimum)||
    n('pass')+n('fail')+n('todo')+n('skipped')!==n('tests'))return 'INCOMPLETE'
  if(status!==0||n('fail'))return 'FAIL'
  if(n('todo')||n('skipped'))return 'SKIPPED'
  return 'PASS'
}
export function matrix(names,rows){
  if(!names.length||new Set(names).size!==names.length||rows.some(r=>!names.includes(r.name)))return 'INCOMPLETE'
  const results=names.map(name=>{
    const a=rows.filter(x=>x.name===name)
    if(!a.length)return 'NOT TESTED'
    if(a.some((x,i)=>x.attempt!==i+1))return 'INCOMPLETE'
    const states=a.map(x=>x.status)
    if(states.includes('FAIL')&&states.includes('PASS'))return 'FLAKY'
    return states.find(x=>x!=='PASS')??'PASS'
  })
  return results.find(s=>s!=='PASS')||'PASS'
}
export function independent(x,p,role,now=Date.now()){
  if(!x)return 'NOT TESTED'
  if(!same(x,p)||x.role!==role)return 'INCOMPLETE'
  if(x.verdict==='BLOCK')return 'BLOCK'
  if(!hex(x.evidenceSha)||!/^https:\/\/github\.com\/filipjanczak1989-png\/biegamy\//.test(x.url)||
    !(Date.parse(x.at)<=now&&now<Date.parse(x.expires)))return 'INCOMPLETE'
  return x.verdict==='PASS'?'PASS':'INCOMPLETE'
}
export function release(p,reg,evidence={},issues=[]){
  const entry=reg.wydania.find(w=>w.sha===p.sha)
  return {
    nomination:reg.kandydat===p.sha&&entry?.stan==='kandydat'&&entry.wersja===p.version&&entry.sekwencja===p.sequence?'PASS':'BLOCK',
    Janusz:independent(evidence.Janusz,p,'Janusz'),
    Windows:independent(evidence.Windows,p,'Windows fizyczny'),
    Android:independent(evidence.Android,p,'Android fizyczny'),
    iOS:independent(evidence.iOS,p,'iOS fizyczny'),
    Centrum:!evidence.Centrum?'NOT TESTED':same(evidence.Centrum,p)?'PASS':'BLOCK',
    registry:entry?.odbior?.wynik==='BLOCK'?'BLOCK':entry?'PASS':'NOT TESTED',
    issues:issues.length||entry?.blokady?.length?'BLOCK':'NOT TESTED'
  }
}
export function panelOK(r,expected){
 if(!r||!same(r.product,expected)||!hex(expected.tool)||['mode','run','tool','sha','regSha'].some(k=>!expected[k]||r[k]!==expected[k]))return false
 const names=['Zależności','Rejestr','Kontrakty','Start, HTTP, klient i serwer']
 if(r.mode!=='QUICK')names.push('Dzień i trener','Konta, zgody i PWA','Migracja','Symulacja UTC','Symulacja Europe/Warsaw','Chromium','RC2-12')
 if(['FULL','NIGHT','RELEASE'].includes(r.mode))names.push('Moduły zagnieżdżone')
 if(['FULL','NIGHT','RELEASE'].includes(r.mode)&&r.coverage?.missing?.length)names.push('Poza podziałem integratora')
 if(['NIGHT','RELEASE'].includes(r.mode))for(const n of ['--pokaz','historia','konta','trasa-tydzien'])names.push(n+' · 1',n+' · 2')
 return Array.isArray(r.rows)&&r.rows.length===names.length&&r.rows.every((x,i)=>x.name===names[i]&&x.code===0&&x.status==='PASS'&&/^[a-f0-9]{64}$/.test(x.hash))&&
 Object.keys(release(expected,{wydania:[]})).every(k=>typeof r.checks?.[k]==='string')&&
 (['QUICK','DAILY'].includes(r.mode)?r.result==='PASS':['INCOMPLETE','BLOCK'].includes(r.result))
}

// Tylko opublikowana decyzja. Nie korzystamy z korpusu egzaminu.
export function januszIII(decision,product,source){
 if(!hex(product)||!hex(source)||!hex(decision?.product)||!hex(decision.janusz)||
    !Array.isArray(decision.scope)||!decision.scope.length||!['PASS','BLOCK'].includes(decision.verdict))
   return {state:'INCOMPLETE'}
 const current=decision.product===product
 const contradiction=decision.verdict==='PASS'&&decision.scope.some(row=>!Array.isArray(row)||row[1]!=='PASS')
 return {source,product:decision.product,examiner:decision.janusz,verdict:decision.verdict,
   history:!current,state:!current?'NOT TESTED':contradiction?'INCOMPLETE':decision.verdict,
   url:'https://github.com/filipjanczak1989-png/biegamy/blob/'+source+'/janusz/pa3/wynik/decyzja.json'}
}

// Brak obu dowodów nie pozwala uznać samego kodu wyjścia za sukces.
export function stateCheck(log,code){
 const rows=log.match(/^RC2-12 .*$/gm)??[]
 const end=log.match(/^SIEC wynik polecenia .*$/gm)??[]
 if(rows.length!==1||end.length!==1||end[0].includes('przerwane'))return 'INCOMPLETE'
 if(/^RC2-12 normal (RELOAD|STATE_LOSS|CLOSED)$/.test(rows[0]))return 'FAIL'
 if(rows[0]!=='RC2-12 normal STABLE')return 'INCOMPLETE'
 return code===0&&end[0]==='SIEC wynik polecenia 0 · nieoczekiwane hosty 0'?'PASS':'FAIL'
}
