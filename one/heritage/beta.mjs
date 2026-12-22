// Uruchomić w lokalnym złożeniu z Convergence III. Kod 2 oznacza brak odbioru.
import {spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'heritage-beta-'))
console.log(dir)
const bramki=[]
function sprawdz(nazwa,program,args,warunek=()=>true){
  const r=spawnSync(program,args,{encoding:'utf8',timeout:240000,maxBuffer:16000000})
  const log=[r.stdout,r.stderr,r.error].join('\n')
  writeFileSync(join(dir,nazwa+'.log'),log)
  const ok=r.status===0&&warunek(log)
  bramki.push({nazwa,kod:r.status,ok})
  console.log(nazwa,ok?'OK':'NIEZALICZONY')
}
const node=(nazwa,args,warunek)=>sprawdz(nazwa,process.execPath,args,warunek)
node('archiwum',['--test','one/heritage-beta.test.mjs'])
if(existsSync('one/convergence-odbior.test.mjs')){
  node('ekosystem',['--test','--test-reporter=spec','one/convergence-odbior.test.mjs'],
    log=>!log.includes('NIEZALICZONY')&&log.includes('20. zaliczony'))
  node('zgody',['--test','one/heritage/odbior-convergence-iii.mjs'])
  for(const n of ['relacje','foto'])sprawdz(n,'python3',['-u','one/heritage/izolacja-beta.py','one/heritage/beta-'+n+'.py',join(dir,n)])
}else bramki.push({nazwa:'Convergence, zdjęcia, zgody i organizacje',ok:false,powod:'Brak złożenia'})
sprawdz('proba','python3',['-u','one/heritage/izolacja-beta.py','one/heritage/proba.py'],
  log=>log.includes('OK · profile')&&log.includes('Hosty'))
node('przeplyw',['one/heritage/odbior.mjs'])
node('FIT',['one/heritage/odbior.mjs','--wymagaj-zatwierdzenia'])
writeFileSync(join(dir,'wyniki.json'),JSON.stringify(bramki,null,2))
if(bramki.some(b=>!b.ok))process.exitCode=2
