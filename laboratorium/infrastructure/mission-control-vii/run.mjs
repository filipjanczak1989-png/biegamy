import './offline.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {tmpdir} from 'node:os'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {mkdtempSync,mkdirSync,cpSync,rmSync,renameSync,statSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {attempt,digest,sign,epoch} from './gate.mjs'
const home=process.argv[2],release='515c0c2f4291f4a95d9103363ea2800776ed4265'
const git=(...args)=>execFileSync('git',['-C',home,...args],{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),release)
assert.equal(git('status','--porcelain','--','one'),'')
const load=name=>import(pathToFileURL(home+'/one/'+name+'.mjs'))
const kop=await load('hosting/kopie'),{glowa}=await load('hosting/usuniecia')
const {swiat}=await load('convergence/swiat-fit'),{ZAKRESY}=await load('genesis/zdarzenia')
const now=Date.UTC(2026,11,23,17),day=86400000
function sql(p,f){
 const d=new DatabaseSync(p)
 try{return f(d)}finally{d.close()}
}
const key=()=>randomBytes(32).toString('hex')
const copy=(a,b)=>cpSync(a,b,{recursive:true})
const drop=p=>rmSync(p,{recursive:true,force:true})
const report=(days,id,result,detail)=>console.log(['CASE',days,id,result,detail].join(','))
async function view(t,dest,expected){
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta',katalogProby:dest}})
 const tr=await x.wejdz('piotr','trener')
 const code=(await x.s.post('treningi',{cel:'ania'},tr)).s
 const alarm=(await x.s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).wyjasnienie?.nr.split('-')[0]
 assert.equal(code,expected)
 assert.equal(alarm,'niepewny')
 await x.s.stop()
 t.mock.timers.reset()
}
for(const days of [30,365])test('blackout '+days,async t=>{
 const root=mkdtempSync(tmpdir()+'/mc7-')
 t.after(()=>drop(root))
 const src=root+'/host',local=src+'/backups',copyPath=root+'/remote/snap',replica=root+'/second',stale=root+'/stale'
 mkdirSync(src)
 const cut=now-days*day,secret=key(),keys=[key(),key()]
 const x=await swiat(t,{teraz:cut,zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:src}})
 const pliki=kop.plikiW(src)
 await x.s.ok('zapiszReczny',{utc:cut-3600000,metry:4257,czas:1299,wersja:0,potwierdzam:true},await x.wejdz('ania'))
 const record=(dir,at)=>kop.zapiszRejestr(dir,kop.usunieciaZBazy(pliki.genesis),{klucz:secret,zegar:()=>at})
 const old=record(local,cut)
 mkdirSync(stale)
 copy(local+'/usuniecia.json',stale+'/usuniecia.json')
 const each=fn=>Object.values(pliki).forEach(p=>sql(p,fn))
 each(d=>d.exec('CREATE TABLE mc7_barrier(seq INTEGER); INSERT INTO mc7_barrier VALUES(1)'))
 const opts={pliki,cel:local,commit:release,klucz:secret,zegar:()=>cut}
 const snap=kop.zrobKopie(opts).katalog
 copy(snap,copyPath)
 // A cross-database business write between the first and second VACUUM.
 const mixed=kop.zrobKopie({...opts,punkt:n=>{
   if(n===kop.BAZY[0])each(d=>d.exec('UPDATE mc7_barrier SET seq=2'))
 }}).katalog
 copy(mixed,root+'/mixed')
 assert.equal(kop.sprawdzKopie(mixed,{klucz:secret}).ok,true)
 assert.deepEqual(epoch(mixed,kop.BAZY),[1,2,2,2,2])
 report(days,'signed-split','NATIVE_ACCEPT','1-2-2-2-2')
 x.czas(now)
 x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:ZAKRESY})
 const head=record(local,now)
 assert.notDeepEqual(head,old)
 mkdirSync(replica)
 copy(local+'/usuniecia.json',replica+'/usuniecia.json')
 await x.s.stop()
 t.mock.timers.reset()
 const kill=mode=>{
   const p=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('./kill.mjs',import.meta.url)),home,src,mode],{encoding:'utf8',timeout:20000})
   assert.equal(p.stdout,mode,p.stderr)
   assert.equal(p.signal,'SIGKILL')
 }
 for(const n of kop.BAZY){
   kill(n)
   assert.deepEqual(kop.spisKopii(src+'/partial'),[])
   report(days,'host-loss-after-'+n,'NO_COMMIT','SIGKILL')
 }
 const a={site:'lab',release,rev:2,phase:'sealed',utc:now,head,epoch:1,cut,manifest:digest(copyPath+'/manifest.json')}
 const votes=(left=a,right=left)=>[left,right].map((state,i)=>nonce=>({state,mac:sign(keys[i],nonce,state)}))
 const base={floor:2,kop,glowa,release,site:'lab',keys,secret,wall:now,readers:votes(),copy:copyPath,replica,scratch:root}
 // Separate branch of the experiment: the alarm never completed.
 const pending={...a,phase:'pending',rev:3}
 kill('alarm')
 assert.equal(sql(pliki.klub,d=>d.prepare('SELECT count(*) n FROM czeslaw_alarmy').get().n),0)
 drop(src)
 assert.ok(!existsSync(src))
 function deny(id,patch,step,reason){
   const r=attempt({...base,...patch})
   assert.equal(r.status,'HOLD',id)
   assert.equal(r.step,step,id+': '+r.reason)
   if(reason)assert.equal(r.reason,reason,id)
   assert.equal(r.dest,undefined)
   report(days,id,'HOLD',step)
 }
 deny('alarm-crash',{readers:votes(pending)},'proof','pending')
 deny('total-loss',{readers:[],replica:root+'/gone',copy:root+'/gone'},'proof')
 deny('only-old-backup',{readers:[],replica:root+'/gone'},'proof')
 deny('no-replica',{replica:root+'/gone'},'restrictions')
 deny('no-remote-backup',{copy:root+'/gone'},'manifest')
 deny('services-offline',{readers:[]},'proof')
 deny('one-vote',{readers:votes().slice(1)},'proof')
 deny('conflict',{readers:votes(a,{...a,head:old})},'proof','conflict')
 deny('old-revision',{readers:votes(a,{...a,rev:1})},'proof','conflict')
 deny('expired-proof',{readers:[()=>votes()[0]('stale'),votes()[1]]},'proof','no-proof')
 deny('joint-rollback',{readers:votes({...a,rev:1,head:old}),replica:stale},'proof','rollback')
 deny('lost-floor',{floor:undefined},'proof','rollback')
 deny('stale-ledger',{replica:stale},'restrictions','ledger')
 deny('key-lost',{secret:key()},'manifest')
 deny('tenant',{site:'other'},'proof','origin')
 for(const delta of [-365*day,-61000,61000,365*day,NaN])deny('clock-'+delta,{wall:now+delta},'proof','clock')
 const change=votes()
 deny('concurrent-change',{readers:change,beforeFinal:()=>change.splice(0,2,...votes(pending))},'recheck')
 deny('signed-mixed',{copy:root+'/mixed',readers:votes({...a,manifest:digest(root+'/mixed/manifest.json')})},'epoch','mixed')
 for(const n of kop.BAZY){
   const p=copyPath+'/'+n+'.sqlite'
   renameSync(p,p+'.held')
   deny('missing-'+n,{},'manifest')
   {
     const f=root+'/mixed/'+n+'.sqlite'
     if(digest(f)!==digest(p+'.held')){
       copy(f,p)
       deny('substitute-'+n,{},'manifest')
     }
   }
   renameSync(p+'.held',p)
 }
 const path=replica+'/usuniecia.json',buf=readFileSync(path)
 writeFileSync(path,buf.subarray(0,buf.length>>1))
 deny('truncated',{},'restrictions')
 writeFileSync(path,buf)
 assert.ok(statSync('/dev/full').isCharacterDevice())
 deny('enospc',{beforeFinal:()=>writeFileSync('/dev/full','test')},'check','ENOSPC')
 let sqliteCode
 deny('sqlite-full',{beforeFinal:dest=>sql(kop.plikiW(dest).klub,d=>{
   d.exec('pragma max_page_count='+d.prepare('pragma page_count').get().page_count)
   try{d.exec('CREATE TABLE full_test(b BLOB); INSERT INTO full_test VALUES(zeroblob(2097152))')}catch(e){sqliteCode=e.errcode;throw e}
 })},'check','ERR_SQLITE_ERROR')
 assert.equal(sqliteCode,13)
 // Negative control with a once valid, internally consistent old witness and ledger.
 const dest=root+'/control'
 kop.odtworz({kopia:copyPath,cel:dest,rejestr:kop.czytajRejestr(stale,{klucz:secret}),dowod:old,klucz:secret,zegar:()=>now})
 await view(t,dest,200)
 report(days,'paired-rollback','NATIVE_200','stale-access')
 const times=[]
 for(let i=0;i<7;i++){
   const start=performance.now(),r=attempt(base)
   times.push(+(performance.now()-start).toFixed(2))
   assert.equal(r.status,'OFFLINE_ONLY',r.reason)
   if(i===0)await view(t,r.dest,403)
 }
 report(days,'independent-replica','OFFLINE_ONLY','403+niepewny')
 console.log('TIMES',days,kop.BAZY.reduce((s,n)=>s+statSync(copyPath+'/'+n+'.sqlite').size,0),JSON.stringify(times))
})
