import {execFileSync as exe} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import * as old from '../../one/przebieg.mjs'
import {doFit,doGpx,doTcx,swiatPrzebiegu as gen} from '../../one/swiat-przebieg.mjs'
import {opisAktywnosci} from '../../one/convergence/intervals.mjs'
import {oblicz} from '../../one/wartosci-treningu.mjs'
const tmp=mkdtempSync(tmpdir()+'/noise-')
const git=ref=>exe('git',['show',ref])
let after
try{
 writeFileSync(tmp+'/przebieg.mjs',git('8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7:one/przebieg.mjs'))
 exe('patch',['--fuzz=0','-s','-p2'],{cwd:tmp,input:git('438744a0ccdc5ced32cf337c0734f46836eca45f:one/mapy/propozycje/przebieg-dystans-sladu.patch')})
 after=await import(tmp+'/przebieg.mjs')
}finally{rmSync(tmp,{recursive:true})}
const read=(mod,b,i=0)=>mod.przebieg(mod.czytajPrzebieg(b),i)
const rows=[]
for(const shape of ['prosta','kolo','nawroty','postoj','luka'])for(const noise of [0,0.5,1.5,3])for(const step of [1,5])for(let s=1;s<=5;s++){
 let seed=12713*s
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)+1)/4294967297
 const jitter=()=>noise*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
 const r=1200/(4*Math.PI)
 const trace=gen([{v:2.5,s:480}],{szum:0})
 trace.probki=trace.probki.filter(p=>p.t%step===0&&!(shape==='luka'&&p.t>130&&p.t<180))
 for(const p of trace.probki){
  const d=p.t*2.5
  const x=shape==='kolo'?r*Math.sin(d/r):shape==='nawroty'?50-Math.abs(50-d%100):shape==='postoj'?0:d
  const y=shape==='kolo'?r*Math.cos(d/r):0
  p.lat=50+(y+jitter())/111194.9266
  p.lon=17+(x+jitter())/(111194.9266*Math.cos(50*Math.PI/180))
 }
 const b=doGpx(trace),target=shape==='postoj'?0:1200
 const pair=[old,after].map(mod=>{try{return read(mod,b).metry}catch{return null}})
 rows.push({shape,noise,step,s,target,before:pair[0],after:pair[1]})
}
writeFileSync('wyniki/gpx.json',JSON.stringify(rows))
for(const shape of new Set(rows.map(r=>r.shape)))for(const noisy of [false,true]){
 const group=rows.filter(r=>r.shape===shape&&!!r.noise===noisy)
 const score=k=>{const err=group.filter(r=>r[k]!==null).map(r=>Math.abs(r[k]-r.target))
 return {n:err.length,mae:Math.round(err.reduce((a,b)=>a+b,0)/err.length*100)/100,max:Math.round(Math.max(...err)*100)/100}}
 console.log(shape,noisy?'szum':'czysto',score('before'),score('after'))
}
const v=gen([{v:3,s:200},{v:0,s:60,stop:true},{v:3,s:200}],{szum:0,tetno:false,kadencja:false})
const summary=(b,i=0)=>{try{const p=read(old,b,i),m=old.miary(p);return [p.metry,p.czas,m.ruch,p.okrazenia.length,p.dyscyplina,p.utc]}catch{return 'odrzucony'}}
for(const fn of [doFit,doGpx,doTcx]){
 const b=fn(v)
 console.log(fn.name,summary(b),'ucięty',summary(b.slice(0,-29)),'krótki',summary(b.slice(0,16)))
 console.log('zdublowany lap',summary(fn({...v,lapy:[v.lapy[0],...v.lapy]})))
}
const multi=doFit([{...v,sport:1},{...gen([{s:60,v:5}],{utc:v.utc+600000}),sport:2}])
console.log('FIT multisport',summary(multi),summary(multi,1))
console.log('FIT bez GPS',summary(doFit(gen([{s:180,v:3}],{gps:false}))))
const a={id:'i45',type:'Run',start_date:'2026-10-25T01:15:00Z',start_date_local:'2026-10-25T02:15:00',timezone:'Europe/Warsaw',distance:7315.2,moving_time:2580,elapsed_time:2700,source:'COROS',trainer:true}
for(const delta of [{},{moving_time:0},{moving_time:2900},{distance:-5},{start_date:'bad'},{id:''}]){
 const r=opisAktywnosci({...a,...delta},Date.UTC(2026,11,1))
 console.log('Intervals',delta,r&&[r.metry,r.czas,r.ruch,r.rodzaj,r.utc,r.strefa])
}
console.log('manual',oblicz({metry:7500,tempo:330}))
const treadmill=doFit([{...gen([{s:180,v:3}],{gps:false,szum:0}),sport:1,podsport:1}])
console.log('FIT bieżnia',summary(treadmill),read(old,treadmill).wewnatrz)
for(const fn of [doFit,doTcx]){
 const b=fn(v)
 console.log('Kontrola dystansu urządzenia',fn.name,read(old,b).metry,read(after,b).metry)
}
