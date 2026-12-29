// Niezależny wzorzec. Wyłącznie znormalizowane próbki, bez importowania kodu One.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const day=d=>{
 assert.match(d,/^[1-9]\d{3}-\d\d-\d\d$/)
 assert.equal(new Date(d).toISOString().slice(0,10),d)
 return d
}
const shift=(d,n)=>new Date(Date.parse(day(d))+n*86400000).toISOString().slice(0,10)
const instant=s=>{
 assert.match(s,/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/)
 day(s.slice(0,10))
 assert.ok(Number.isFinite(Date.parse(s)))
 return Date.parse(s)
}
const id=s=>assert.ok(typeof s==='string'&&s.trim().length>0)
const meters=[100,200,400,800,1000,1500,1609.344,3000,5000,10000,15000,20000,21097.5,30000,42195,50000,80467.2,100000,160934.4]
const groups=new Map(Object.entries({run:'training',split:'training',race:'race',personal:'race',treadmill:'treadmill',world:'world',bike:null,walk:null}))
export function reference({asOf,zone,person,entries,ranges=[],months=[],years=[]}){
 id(person);id(zone)
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
 const at=instant(asOf),today=day(fmt.format(at)),mon=shift(today,-((new Date(today).getUTCDay()+6)%7))
 const latest=new Map(),ignored=[]
 for(const e of entries){
  id(e.person)
  if(e.person!==person)continue
  id(e.id);id(e.source)
  assert.ok(Number.isSafeInteger(e.version)&&e.version>0)
  const key=JSON.stringify([e.source,e.id])
  if(!latest.has(key))latest.set(key,new Map())
  const versions=latest.get(key)
  if(versions.has(e.version))assert.deepEqual(versions.get(e.version),e,'Sprzeczna wersja')
  versions.set(e.version,e)
 }
 const rows=[],unique=new Set()
 for(const versions of latest.values()){
  const e=versions.get(Math.max(...versions.keys()))
  const ref={id:e.id,source:e.source,version:e.version}
  if(e.state!=='confirmed'){
   assert.ok(['pending','duplicate','withdrawn','deleted','DNF','DNS','planned'].includes(e.state))
   ignored.push({...ref,reason:e.state});continue
  }
  assert.ok(groups.has(e.kind));id(e.effort)
  const d=e.utc===undefined?day(e.day):day(fmt.format(instant(e.utc)))
  if(e.day!==undefined)assert.equal(d,e.day,'Niespójna data i czas')
  if(d>today||e.utc!==undefined&&instant(e.utc)>at){ignored.push({...ref,reason:'future'});continue}
  const key=JSON.stringify([e.kind,e.effort])
  assert.ok(!unique.has(key),'Dwa potwierdzenia tego samego wysiłku. Wymagana decyzja')
  unique.add(key)
  assert.ok(Number.isSafeInteger(e.m)&&e.m>0)
  assert.ok(e.cs===null||Number.isSafeInteger(e.cs)&&e.cs>0)
  rows.push({...ref,day:d,kind:e.kind,m:e.m,cs:e.cs})
 }
 rows.sort((a,b)=>a.day.localeCompare(b.day)||a.source.localeCompare(b.source)||a.id.localeCompare(b.id))
 const result=Object.create(null)
 function report(name,from,to){
  id(name);assert.ok(!Object.hasOwn(result,name)&&day(from)<=day(to))
  const subset=rows.filter(e=>from<=e.day&&e.day<=to),runs=subset.filter(e=>e.kind==='run')
  const m=runs.reduce((n,r)=>n+r.m,0),cs=runs.some(r=>r.cs===null)?null:runs.reduce((n,r)=>n+r.cs,0)
  assert.ok(Number.isSafeInteger(m)&&(cs===null||Number.isSafeInteger(cs)))
  const records=Object.create(null)
  for(const r of subset){
   const group=groups.get(r.kind)
   if(!group||r.cs===null)continue
   const speed=r.m*100/r.cs
   if(speed<0.4||speed>(r.m<=200?12.5:r.m<1000?9.8:7.8))continue
   const dist=meters.find(x=>r.m>=Math.floor(x)&&r.m*100<=x*102)
   if(!dist)continue
   const key=group+'/'+dist
   if(!records[key]||r.cs<records[key].cs)records[key]={...r,seconds:Math.ceil(r.cs/100)}
  }
  result[name]={from,to,count:runs.length,m,cs,secondsPerKm:m&&cs!==null?Math.round(cs*10/m):null,runs,records}
 }
 report('today',today,today)
 report('yesterday',shift(today,-1),shift(today,-1))
 report('thisWeek',mon,shift(mon,6))
 report('previousWeek',shift(mon,-7),shift(mon,-1))
 for(const n of [7,14,30,90])report('last'+n,shift(today,1-n),today)
 for(const month of new Set([today.slice(0,7),shift(today.slice(0,7)+'-01',-1).slice(0,7),...months])){
  const start=day(month+'-01')
  report(month,start,shift(shift(start,32).slice(0,7)+'-01',-1))
 }
 for(const year of new Set([today.slice(0,4),String(Number(today.slice(0,4))-1),...years.map(String)]))report(year,year+'-01-01',year+'-12-31')
 for(const r of ranges)report(r.name,r.from,r.to)
 report('history',rows[0]?.day??today,today)
 return {asOf,zone,person,ignored,periods:result}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const data=JSON.parse(readFileSync(process.argv[2],'utf8'))
 console.log(JSON.stringify(reference(data),null,2))
}
