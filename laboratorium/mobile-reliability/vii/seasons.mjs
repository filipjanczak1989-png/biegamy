import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const root=process.env.d
const load=name=>import(root+'/before/one/'+name+'.mjs')
const {swiat}=await load('convergence/swiat-zegarka')
const {doFit,swiatPrzebiegu}=await load('swiat-przebieg')
const {bezPomiarow,czytajFit}=await load('lapy')
const {SYSTEM}=await load('genesis/genesis')
const {DOPUSZCZENIE}=await load('convergence/fit-probny')
test('730 days',async t=>{
 const start=Date.UTC(2025,0,1,16),day=86400000
 t.mock.timers.enable({apis:['Date'],now:start})
 const x=await swiat(t),expected=new Map(),rest=[],audit=[]
 x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 let s=x.s,ver='before',phone,phone2=false
 async function login(){phone=(await s.toz(await s.zetonDla('sub-ola'),{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja}
 await login();await x.polacz(phone,'i7')
 const read=()=>s.ok('porownaj',{},phone)
 const pull=async()=>{await s.ok('zegarek',{typ:'synchronizuj'},phone);await s.zegarek().gotowe()}
 async function check(i){
  const rows=(await read()).wpisy
  const actual=rows.map(({id,dostawca,utc,metry,ruch,dzien,czas,strefa,zrodloImportu,urzadzenie})=>({id,dostawca,utc,metry,ruch,dzien,czas,strefa,zrodloImportu,urzadzenie}))

  const index=new Map(actual.map(r=>[r.utc,r]))
  const diff=[...expected.values()].filter(e=>['metry','ruch','dzien','czas','strefa',e.source?'zrodloImportu':'urzadzenie'].some(k=>index.get(e.utc)?.[k]!==e[k]))
  audit.push({i,phone:phone2?2:1,ver,n:rows.length,planned:expected.size,wrong:diff.length})
  if(i===730)writeFileSync('logs/seasons.json',JSON.stringify({rest,audit,expected:[...expected.values()],actual},null,1))
 }
 for(let i=1;i<=730;i++){
  t.mock.timers.setTime(start+(i-1)*day);await login()
  if(i===365){phone2=true;await login();await pull();await check(i)}
  const utc=Date.now()-3*3600000,timezone=i<180||i>580?'Europe/Warsaw':i<420?'America/New_York':'Pacific/Auckland'
  const dzien=new Date(utc).toLocaleDateString('sv-SE',{timeZone:timezone})
  const m=5000+i,device=i<=270?'Garmin A':'Garmin C'
  let id
  if(i>=118&&i<=131||i>=510&&i<=530)rest.push(i)
  else if([42,406].includes(i)){
    const bytes=doFit(swiatPrzebiegu([{s:900,v:10/3}],{szum:0,utc}))
    const lapy=bezPomiarow(czytajFit(bytes,{}))
    expected.set(utc,{i,utc,dzien,metry:3000,ruch:900,source:'FIT',zrodloImportu:'fit',czas:900,strefa:'Europe/Warsaw'})
    await s.ok('zapiszGpx',{lapy,zrodlo:'fit',wersja:(await read()).wersja,potwierdzam:true},phone)
    const j=await read(),row=j.wpisy.find(w=>w.utc===utc)
    assert.equal(row.zrodloImportu,'fit')
    const r=await s.post('koryguj',{wersja:j.wersja,dostawca:row.dostawca,id:row.id,operacja:'dystans',metry:3041},phone)
    console.log('correction',r.s)
    assert.equal(r.s,200);expected.get(utc).metry=3041
  }else{
    expected.set(utc,{i,utc,dzien,metry:m,ruch:1800,czas:1860,strefa:timezone,urzadzenie:device})
    id=x.icu.dodaj('i7',utc,m,1800,{device_name:device,timezone})
    x.icu.dodaj('i7',utc+35000,m-30,1790,{device_name:'COROS B',timezone})
  }
  if(i%7!==0&&i!==730)continue
  if([63,210,315,441,637].includes(i)){x.icu.awaria('cisza');await pull();continue}
  await pull()
  if(id&&i%35===0){
    await s.ok('koryguj',{wersja:(await read()).wersja,dostawca:'intervals',id,operacja:'dystans',metry:m+70},phone)
    expected.get(utc).metry=m+70;x.icu.zmien('i7',id,{distance:m+100})
  }
  await check(i)
  if([91,182,273,364,455,546,644,728].includes(i)){
   await s.stop();ver=[182,546].includes(i)?'before':'one'
   const {srodowisko}=await import(root+'/'+ver+'/one/convergence/srodowisko.mjs')
   s=srodowisko(t,{docelowy:true,katalogProby:x.s.katalog,zegarek:x.zegarek})
   await s.start();await login();await pull();await check(i)
  }
 }
 console.log(audit.at(-1))
 assert.ok(audit.every(w=>!w.wrong&&w.n===w.planned))
})
