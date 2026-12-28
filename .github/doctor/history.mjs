import {executions} from './unique.mjs'
// Tylko metadane. Nie pobiera logów aplikacji ani danych finansowych.
import {execFileSync} from 'node:child_process'
const api=path=>JSON.parse(execFileSync('gh',['api','repos/filipjanczak1989-png/biegamy/actions/'+path],{maxBuffer:20e6}))
const page=path=>{const pages=[];for(let i=1;;i++){const p=api(path+'&page='+i);pages.push(p);if((p.jobs||p.artifacts).length<100)return pages}}
const ids=process.argv.slice(2)
if(!ids.length||ids.some(id=>!/^\d+$/.test(id)))throw Error('Podaj numery przebiegów GitHub')
for(const id of new Set(ids)){
 const root='runs/'+id,run=api(root)
 const all=page(root+'/jobs?per_page=100&filter=all').flatMap(p=>p.jobs)
 // GitHub może przepisać stare zadania do nowej próby pod nowymi identyfikatorami.
 const jobs=executions(all)
 const artifacts=page(root+'/artifacts?per_page=100').flatMap(p=>p.artifacts)
 const events=[],minutes={},queue=[],rows=[]
 for(const j of jobs){
  const start=Date.parse(j.started_at),finish=Date.parse(j.completed_at)
  const os=j.labels.find(l=>/^(windows|ubuntu)/i.test(l))||'inne'
  const measured=finish>start&&j.steps?.some(x=>x.started_at)
  const seconds=measured?(finish-start)/1000:0
  if(measured){
   minutes[os]=(minutes[os]||0)+seconds/60
   events.push([start,1],[finish,-1])
   if(j.created_at)queue.push((start-Date.parse(j.created_at))/1000)
  }
  rows.push({name:j.name,attempt:j.run_attempt,status:j.conclusion,seconds:measured?seconds:null,url:j.html_url,failed:j.steps?.filter(s=>s.conclusion==='failure').map(s=>s.name)})
 }
 let peak=0,n=0
 for(const [,d] of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))peak=Math.max(peak,n+=d)
 console.log(JSON.stringify({id,copied:all.length-jobs.length,workflow:run.head_sha,title:run.display_title,conclusion:run.conclusion,created:run.created_at,
 wallMinutes:run.status==='completed'?(Date.parse(run.updated_at)-Date.parse(run.created_at))/60000:null,
 minutes,peak,maxQueueSeconds:queue.length?Math.max(...queue):null,initialWaitSeconds:events.length?(events[0][0]-Date.parse(run.created_at))/1000:null,
 bytes:artifacts.reduce((s,a)=>s+a.size_in_bytes,0),expired:artifacts.filter(x=>x.expired).length,rows}))
}
