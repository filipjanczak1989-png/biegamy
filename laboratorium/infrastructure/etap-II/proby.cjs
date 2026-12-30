const {test}=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {stripTypeScriptTypes}=require('node:module')
const read=p=>fs.readFileSync(p,'utf8')
for(const page of ['profil.html','zawodnik.html']){
  const src=read(page)
  const fn=src.slice(src.indexOf('function bmOdczytWidoczny'),src.indexOf('// Koniec LAB II'))
  test(page+' – zmiana karty, pojedynczy powrót, wolna sieć, błąd i zamknięcie',async()=>{
    let next=0, count=0, finish
    const watchers=new Set(),timers=new Map()
    const document={hidden:false,addEventListener:(k,f)=>watchers.add(f),removeEventListener:(k,f)=>watchers.delete(f)}
    const visible=v=>{document.hidden=!v;for(const f of watchers)f()}
    const run=vm.runInNewContext(fn+'\nbmOdczytWidoczny',{document,setInterval:(f,ms)=>{assert.equal(ms,4000);timers.set(++next,f);return next},clearInterval:n=>timers.delete(n),console:{warn(){}}})
    const stop=run(4000,async()=>{if(++count===1)await new Promise(r=>finish=r);else if(count===2)throw Error('offline')})
    const tick=()=>Array.from(timers.values())[0]()
    const first=tick();await tick();assert.equal(count,1)
    visible(false);assert.equal(timers.size,0)
    visible(true);assert.equal(count,1);finish();await first;await new Promise(r=>setImmediate(r))
    assert.equal(count,2);await tick();assert.equal(count,3)
    visible(false);visible(true);assert.equal(count,4)
    stop();visible(false);visible(true)
    assert.equal(timers.size,0);assert.equal(watchers.size,0)
  })
}
const original=read('before.ts'),changed=read('supabase/functions/morning-brief-cron/index.ts')
async function day(src,begin){
  let now,handler,reads=0,bytes=0
  class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
  const athletes=Array.from({length:10},(_,i)=>({id:i+1,morning_push_hour:i<4?null:i<8?7:2}))
  const sent=[],result=[]
  function from(table){
    let ids,after
    const query={
      select(){return query},order(){return query},eq(k,v){if(k==='athlete_id')ids=[v];return query},
      or(){return query},in(k,v){if(k==='athlete_id')ids=v;return query},
      gte(k,v){if(k==='created_at')after=v;return query},lte(){return query},not(){return query},limit(){return query},
      insert(o){sent.push(o);return Promise.resolve({error:null})},
      then(done){
        const byId=(i)=>({athlete_id:i})
        const data=table==='athletes'?athletes:table==='training_logs'?ids.flatMap(i=>Array.from({length:60},(_,j)=>({...byId(i),logged_at:new Date(now-(j+1)*86400000).toISOString(),duration:'00:25:00',training_type:'spokojny',feel:'good'}))):
        table==='wellness'?ids.flatMap(i=>[0,1,2].map(j=>({...byId(i),resting_hr:i===1&&!j?70:55,hrv:42}))):
        table==='trainings'?ids.map(byId):table==='notifications'?sent.filter(o=>ids.includes(o.athlete_id)&&o.created_at>=after).map(()=>({id:1})):
        table==='races'?[{id:1}]:table==='race_signups'?ids.filter(i=>i===2).map(byId):null
        assert.ok(data);reads++;bytes+=Buffer.byteLength(JSON.stringify(data));done({data})
      }
    }
    return query
  }
  // Żaden import Deno ani nasłuch nie są wykonywane. Przechwytujemy funkcję obsługi.
  vm.runInNewContext(stripTypeScriptTypes(src.replace(/^import .*$/gm,'')),{Date:Clock,serve:f=>handler=f,createClient:()=>({from}),Deno:{env:{get:()=> 'synthetic'}},Response})
  assert.equal((await handler({headers:{get:()=>''}})).status,401)
  for(let h=0;h<24;h++){
    now=Date.parse(begin)+h*3600000
    const r=await handler({headers:{get:()=> 'synthetic'}})
    assert.equal(r.status,200);result.push(await r.json())
  }
  return {reads,bytes,output:JSON.stringify({result,sent}),sent:sent.length}
}
for(const date of ['2026-02-01','2026-03-29','2026-10-25']){
  test('Poranek – 24 uruchomienia UTC '+date,async()=>{
    const a=await day(original,date),b=await day(changed,date)
    assert.equal(a.output,b.output);assert.ok(b.reads<a.reads&&b.bytes<a.bytes)
    assert.equal(b.sent,date==='2026-03-29'?8:10)
    console.log(date,'odczyty',a.reads,b.reads,'bajty',a.bytes,b.bytes,'wpisy',a.sent)
  })
}
test('Pogoda – brak zmian poza logowaniem informacyjnym',()=>{
 const s=read('supabase/functions/get-weather/index.ts')
 assert.doesNotMatch(s,/console\.log\(.*(?:cityRaw|foundCity|country_code)/)
 assert.match(s,/console\.error/)
 stripTypeScriptTypes(s)
})
test('Minimalizacja – zmiany wyłącznie w logach, parsowanie TypeScript',()=>{
 const patch=fs.readFileSync(__dirname+'/minimalizacja.patch','utf8')
 for(const [,file] of patch.matchAll(/^\+\+\+ b\/(.*)$/gm)) stripTypeScriptTypes(read(file))
 for(const s of patch.split('\n').filter(l=>/^[-+](?![-+])/.test(l)))assert.match(s,/^[-+]\s*console\.(error|warn|log)\(/)
 assert.doesNotMatch(patch.split('\n').filter(l=>/^\+ /.test(l)).join('\n'),/\.slice|substring|endpoint|athlete_id|\.join\(/)
})
