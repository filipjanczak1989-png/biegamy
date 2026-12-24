import {registerHooks,createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {pathToFileURL} from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const src=p=>read(p,'utf8'), require=createRequire(process.cwd()+'/tests/audit.cjs')
assert.match(process.env.PGHOST||'',/^\/tmp\/tmp\.[a-zA-Z0-9]+$/)
const sql=s=>execFileSync('psql',['-XAtq','-v','ON_ERROR_STOP=1'],{input:s,encoding:'utf8'}).trim()
const mig=p=>src('supabase/migrations/'+p+'.sql')
function fn(p,n){
 const s=mig(p),a=s.search(new RegExp('^create (or replace )?function public\\.'+n+'\\(','im'))
 assert(a>=0,n)
 const t=s.slice(a),d=t.match(/\$\w*\$/)[0],i=t.indexOf(d,t.indexOf(d)+d.length)
 return t.slice(0,t.indexOf(';',i)+1)
}
const id='00000000-0000-4000-8000-000000000001',ac='20261102_akcje',fo='20261258_forma_statystyki',ty='20261102_akcja_typy'
const cnt=fn('20261106_partnerzy','akcja_licznik')
const table=mig(ac).match(/create table public.akcje \([\s\S]*?\n\);/)[0]
const extra=[...new Set([...cnt.matchAll(/\ba\.(\w+)/g)].map(m=>m[1]))].filter(k=>!new RegExp('\\b'+k+'\\b').test(table))
sql(`create table journal (seq bigserial, body jsonb);
create unique index training_logs_external_uniq on journal ((body->>'athlete_id'),(body->>'external_source'),(body->>'external_id')) where body->>'external_source' is not null and body->>'external_id' is not null;
create schema auth;
create function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$;
create function auth_my_athlete_id() returns uuid language sql as $$select auth.uid()$$;
create function akcja_ulica_publiczna(text) returns jsonb language sql as $$select '[]'::jsonb$$;
create table athletes(id uuid,user_id uuid,coach_id uuid,is_public bool,created_at timestamptz);
insert into athletes values(auth.uid(),auth.uid(),null,false,now());
create table training_logs(id uuid default gen_random_uuid(),athlete_id uuid default auth.uid(),logged_at timestamptz,distance_km numeric,training_type text,duration text,heart_rate int,elevation_gain numeric,external_type text);
create table akcja_sponsorzy(akcja_id uuid,athlete_id uuid,stawka_gr int);
${table}
${extra.map(k=>'alter table akcje add column '+k+' '+({proba_sym_km:'numeric',data_zapowiedzi:'date',zapowiedz_zmiana_at:'timestamptz',data_zapowiedzi_po:'date'}[k]||'text')+';').join('\n')}
insert into akcje(slug,start,cel_km,stawka_gr_filip,wystartowala_at,testowa,konta_testowe) values('dla-fabianka',current_date-15,1000,0,now()-interval '15 days',true,array[auth.uid()]);
${fn('20261007_is_run_type_jedna_lista_w_bazie','is_run_type')}
${fn(fo,'forma_czas_s')}
${fn(fo,'forma_statystyki')}
${fn(ty,'akcja_typ_liczy')}
${fn(ty,'akcja_km_okna')}
${cnt}
${fn(ac,'akcja_moj_wklad')}`)
function stats(logs){
 return JSON.parse(sql(`truncate training_logs;
 insert into training_logs(logged_at,distance_km,training_type,duration,heart_rate,elevation_gain,external_type)
 select logged_at,distance_km,training_type,duration,heart_rate,elevation_gain,external_type from jsonb_populate_recordset(null::training_logs,$$${JSON.stringify(logs.map(({id,...rest})=>rest))}$$::jsonb);
 select jsonb_build_array(forma_statystyki(auth.uid())->'calosc',forma_statystyki(auth.uid())->'tydzien',akcja_licznik('dla-fabianka')->'suma_km',akcja_moj_wklad('dla-fabianka')->'km');`))
}
console.log('#',process.version,sql('select version()'),execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim())
function getRows(){return JSON.parse(sql("select coalesce(json_agg(body order by seq),'[]') from journal"))}
function save(rows,update=false){
 const r=sql(`do $op$ begin
 for entry in select * from jsonb_array_elements($data$${JSON.stringify(rows)}$data$::jsonb) loop
 if ${update} then update journal set body=body||entry where body->>'id'=entry->>'id'; else insert into journal(body) values(entry); end if;
 end loop; exception when unique_violation then insert into conflicts values('23505'); end $op$;
 select code from conflicts;`.replace('do $op$ begin','create temp table conflicts(code text); do $op$ declare entry jsonb; begin'))
 return r!=='23505'
}
const ctx=require('./_srodowisko.js').zaladujStrone('zawodnik.html')
async function badges(logs){
 ctx.sample=logs
 ctx.sb={from:()=>({select(){return this},eq(){return {count:0,data:[]}}})}
 return vm.runInContext(`(async()=>{window._earnedBadges=new Set();_athleteId='A';_badgeKolejka=new Set();await _checkBadgeRules(sample,{follows:null,signups:null});return [..._badgeKolejka]})()`,ctx)
}
let db,serve,acts
globalThis.Deno={env:{get:k=>k==='INTERVALS_WEBHOOK_SECRET'?'fixture':undefined},serve:f=>serve=f}
globalThis.fetch=async url=>{assert.match(String(url),/\/activities\?/);return Response.json(acts)}
registerHooks({resolve(s,c,next){
 if(s.startsWith('https://esm.sh/@supabase/supabase-js'))return {url:'data:text/javascript,export const createClient=()=>globalThis.localClient',shortCircuit:true}
 assert(!/^https?:/.test(s));return next(s,c)
}})
globalThis.localClient={auth:{getUser:async()=>({data:{user:{id}}})},from(name){
 const rows=db[name];assert(rows,name)
 let where=[],one=false,set,insert,cols,max=Infinity
 const q={select(s){cols=s.split(',').map(k=>k.trim());return q},limit(n){max=n;return q},
 single(){one=true;return q},maybeSingle(){one=true;return q},
 update(v){set=v;return q},insert(v){insert=[].concat(v);return q},
 then(resolve,reject){
 try{
 let r=rows.filter(v=>where.every(f=>f(v))).slice(0,max)
 const dup=()=>resolve({data:null,error:{code:'23505',message:'duplicate in fixture'}})
 if(insert){
 r=insert.map((v,i)=>({...v,id:'L'+(rows.length+i)}))
 assert.equal(name,'training_logs')
 if(!save(r))return dup()
 }
 if(set){
 if(name==='training_logs'){if(!save(r.map(v=>({...v,...set})),true))return dup()}
 else for(const v of r)Object.assign(v,set)
 }
 if(cols)r=r.map(v=>Object.fromEntries(cols.map(k=>[k,v[k]])))
 resolve({data:one?(r.length===1?r[0]:null):r,error:null})
 }catch(e){reject(e)}
 }}
 for(const [op,f] of Object.entries({eq:(x,y)=>x===y,neq:(x,y)=>x!==y,in:(x,y)=>y.includes(x),gte:(x,y)=>x>=y,lte:(x,y)=>x<=y,not:x=>x!=null}))
 q[op]=(k,v)=>{where.push(r=>k==='logged_at'?f(Date.parse(r[k]),Date.parse(v)):f(r[k],v));return q}
 return q
}}
const api={}
for(const path of ['webhook','sync']){
 await import(pathToFileURL(process.cwd()+'/supabase/functions/intervals-'+path+'/index.ts'))
 api[path]=serve
}
const date=n=>new Date(Date.now()-864e5*n).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const back=[2,4,3,2,2,2,2][new Date().getDay()],d=date(back),next=date(back-1)
const iso=(h,day=d)=>new Date(day+'T'+h+':00').toISOString()
const man=(h,day=d,props={})=>({athlete_id:id,distance_km:5,source:'manual',external_source:'app',logged_at:iso('12:00',day),created_at:h?iso(h,day):null,training_type:'Spokojny',duration:'30:00',heart_rate:111,...props})
const watch=(h,p={})=>({id:'W1',type:'Run',distance:5000,moving_time:1800,elapsed_time:1800,average_heartrate:155,start_date:iso(h),start_date_local:d+'T'+h+':00',...p})
async function run(path){
 const body=path==='sync'?{athlete_id:id}:{secret:'fixture',events:acts.map(activity=>({type:'ACTIVITY_UPLOADED',athlete_id:'i123',activity}))}
 const res=await api[path](new Request('http://localhost/',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify(body)}))
 const v=await res.json();assert(v.ok,JSON.stringify(v));return v
}
const early=man('07:31'),late=man('19:31'),am=watch('07:00'),pm=watch('19:00'),night=watch('23:50')
const cases=[
 ['K2',[early],[pm],10],['K2-OCR',[{...early,source:'ocr'}],[pm],10],
 ['ten-sam',[early],[am],5],['ten-sam-pozny-zapis',[late],[am],5],
 ['dwa-zegarek',[],[am,{...pm,id:'W2'}],10],
 ['L1-przed',[man('18:55')],[pm],5],['L2-opozniony',[late],[am],10],
 ['L3-bez-zapisu',[man(null)],[pm],10],['L4-dwa-reczne',[early,late],[pm],10],
 ['noc-start',[man('00:21',d,{created_at:iso('00:21',next)})],[night],5],
 ['noc-meta',[man('00:21',next)],[night],5],
 ['noc-osobne',[early],[night],10],
 ['dystans-5040',[late],[watch('19:00',{distance:5040})],5],
 ['dystans-5050',[late],[watch('19:00',{distance:5050})],5],
 ['dystans-5600',[late],[watch('19:00',{distance:5600})],5],
 ['czas-27',[late],[watch('19:00',{moving_time:1620})],5],
 ['czas-26-59',[late],[watch('19:00',{moving_time:1619})],5],
 ['bufor-120',[man('19:28')],[pm],5],['bufor-121',[{...late,created_at:new Date(Date.parse(iso('19:28'))-1000).toISOString()}],[pm],5],
 ['bez-czasu',[{...early,duration:null}],[am],5],
 ['powtorka-w-paczce',[early],[am,am],5],
 ['PM-potem-obydwa',[early],[{...pm,id:'W2'},am],10],
 ['bez-strefy-lokalny',[early],[{...pm,start_date:undefined}],10],
 ['L3-null-zapisu-ten-sam',[man(null)],[am],5],
 ['osobno-PM-AM',[early],[{...pm,id:'W2'},am],10],
 ['osobno-AM-PM',[early],[am,{...pm,id:'W2'}],10],
 ['zegar-przed-wpisem',[],[am],5],
 ['ponowienie-historyczne',[{...early,external_id:'W1',external_source:'intervals',heart_rate:155}],[pm],10],
 ['K2-dwa-importy',[early],[am,{...pm,id:'W2'}],10],
 ['K2-odwrotnie',[early],[{...pm,id:'W2'},am],10]
]
let bad=0
const only=process.env.CASE
if(only)assert(cases.some(x=>x[0]===only))
for(const [name,manual,items,want] of cases)for(const path of ['sync','webhook']){
 if(only&&name!==only)continue
 acts=items
 db={athletes:[{id,user_id:id,intervals_athlete_id:'i123'}],intervals_credentials:[{athlete_id:id,access_token:'fixture'}],training_logs:manual.map((v,i)=>({...v,id:'M'+i,external_id:v.external_id??('app'+i)})),trainings:[0,1].map(i=>({id:'P'+i,athlete_id:id,date:d,type:'Spokojny',distance_km:5,status:i<manual.length?'done':'planned'}))}
 sql('truncate journal');assert(save(db.training_logs));Object.defineProperty(db,'training_logs',{get:getRows})
 const resp=[]
 if(name==='PM-potem-obydwa'){acts=[items[0]];resp.push(await run(path));acts=items;resp.push(await run(path))}else if(name.startsWith('osobno-')){
 for(const a of items){acts=[a];resp.push(await run(path))}acts=items
 }else resp.push(await run(path))
 if(name==='zegar-przed-wpisem')assert(save([{...early,id:'M0',external_id:'app0'}]))
 const first=db.training_logs
 for(const x of [path,path,path==='sync'?'webhook':'sync'])resp.push(await run(x))
 const logs=db.training_logs,[all,week,c,w]=stats(logs),earned=await badges(logs)
 const stable=JSON.stringify(first)===JSON.stringify(logs)
 const badge=earned.includes('pierwsze_10km'),km=logs.reduce((s,v)=>s+v.distance_km,0)
 const ok=km===want&&logs.length===want/5&&stable&&all.km===km&&all.liczba===logs.length&&c===km&&w===km&&badge===(want>=10)&&(!['K2','K2-OCR'].includes(name)||(logs[0].heart_rate===111&&logs[1].heart_rate===155&&all.czas_s===3600&&db.trainings.every(t=>t.status==='done')))
 if(!ok)bad++
 console.log(JSON.stringify({name,path,want,km,all,week,c,w,badge,stable,ok,earned,manual,items,first,logs,resp,plans:db.trainings}))
}
console.log('odchylenia od zadeklarowanej liczby faktycznych km lub niespójności:',bad,'/',only?2:cases.length*2)
process.exitCode=Number(bad>0)
