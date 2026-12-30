const dir=process.argv[2]+'/wieslaw-lab/one-button/'
const {rozmowaGlosowa}=await import(dir+'sterownik.mjs')
const {uchoAtrapa,zegarWirtualny}=await import(dir+'atrapy.mjs')
let seed=87144
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n)
const ear=uchoAtrapa(),z=zegarWirtualny(10000),stats={}
let q,active,calls=0,speech=0,overlap=0,failed=0
const c=rozmowaGlosowa({ucho:ear,zegar:z,usta:{dostepne:()=>true,mow(text,ev){
 if(ear.aktywne()||active)overlap++
 speech++;active=ev
 return {przerwij(){if(active===ev)active=null}}
}},pytaj(){calls++;return q.promise},stopTreningu(){return {text:'test'}}})
for(let i=1;i<=1000;i++){
 const k=['normal','stop','late','stale','disconnect','noEnd','double','error','cancel','normal','normal'][rand(11)]
 const s=stats[k]??={total:0,fail:0};s.total++
 if(!ear.aktywne()){c.kliknij();await z.plyn(600)}
 const ready=ear.aktywne(),before=calls,spoken=speech
 q=Promise.withResolvers()
 ear.slychac('Opowiedz mi o muzyce.')
 await z.plyn(2000+rand(900))
 if(k==='stop')for(let j=0;j<10;j++)c.stop()
 if(k==='late')c.zakoncz()
 if(k==='disconnect')q.reject(Error('offline'))
 else q.resolve(k==='stale'?{stale:true}:{text:'Lubię jazz.'})
 await z.plyn(300)
 const t=active
 if(t){
 if(k==='cancel')c.zakoncz()
 if(k==='error')t.naBlad()
 else if(k!=='noEnd'){
   active=null;t.naKoniec();if(k==='double')t.naKoniec()
 }
 }
 await z.plyn(k==='noEnd'?31000:1400)
 const resume=['double','normal'].includes(k)
 const ok=ready&&calls===before+1&&!active&&ear.aktywne()===resume&&!overlap&&(['late','stop','stale'].includes(k)?speech===spoken:speech>spoken)
 if(!ok){s.fail++;if(++failed<=4)console.log({i,k,ready,calls,spoken,speech,state:c.stan(),overlap})}
}
c.zakoncz()
console.log(JSON.stringify({seed:87144,stats,calls,failed,overlap,live:ear.aktywne(),ms:z.teraz()-10000}))
process.exitCode=Number(!!failed)
