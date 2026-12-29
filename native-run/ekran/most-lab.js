// Jedynie atrapa. Pamięta indeks syntetycznego przykładu, bez treści notatki.
const planFilipa={id:'filip-lab',wersja:1,odcinki:[
 {rodzaj:'rozgrzewka',metry:2000},
 ...Array.from({length:6},(_,i)=>[
  {rodzaj:'praca',metry:800,tempo:[236,236]},
  ...(i<5?[{rodzaj:'przerwa',metry:400}]:[])
 ]).flat(),{rodzaj:'schlodzenie',metry:1000}
]}
const createLabBridge=(()=>{
 const key='nr03.demo.v1'
 let data=null
 try{
  const x=JSON.parse(localStorage.getItem(key))
  if(x&&['trwa','pauza','przerwana'].includes(x.stan)&&Number.isInteger(x.mode)&&Number.isInteger(x.index)&&samples[x.mode]?.[x.index]&&Array.isArray(x.laps)&&x.laps.every(i=>Number.isInteger(i)&&samples[x.mode][i]))data=x
 }catch{}
 function persist(){
  try{
   if(data&&['trwa','pauza','przerwana'].includes(data.stan))localStorage.setItem(key,JSON.stringify(data))
   else localStorage.removeItem(key)
  }catch{document.querySelector('.sr').textContent='Pamięć próbna niedostępna'}
 }
 function snapshot(){
  if(!data)return null
  const {mode,index,laps,stan,gap,estimated,gps}=data
  const [, ,km,time,pace]=samples[mode][index]
  // Wczytanie gotowych wartości mm:ss i km z tabeli, bez obliczania wyniku.
  const sec=s=>s==='—'?null:Number(s.split(':')[0])*60+Number(s.split(':')[1])
  const metryRazem=Number(km.replace(',','.'))*1000
  const czasAktywnyMs=sec(time)*1000
  const metrySzacowane=estimated?100:0
  return {stan,sesja:'00000000-0000-4000-8000-000000000003',czasAktywnyMs,
   czasCalkowityMs:czasAktywnyMs+(gap?90000:0)+(!mode&&index===14?60000:0),
   czasRuchuMs:!mode&&index===14?2864000:null,metryRazem,metryZmierzone:metryRazem-metrySzacowane,metrySzacowane,
   tempoChwilowe:gps?null:sec(pace),tempoSrednie:sec(sampleAverage(mode,index)),
   przerwy:gap?[{od:0,do:90000,powod:'proces'}]:[],
   lab:{mode,index,gps,locked:data.locked,laps:laps.map((i,n)=>[n+1,samples[mode][i][2],samples[mode][i][3]])}}
 }
 function send(cmd,args={}){
  const fail={v:1,ok:false,powod:'Nie można wykonać tej czynności.'}
  const s=data?.stan
  if(cmd==='start'&&(!s||['zakonczona','wycofana'].includes(s))){
   data={mode:plans.indexOf(args.rodzaj),index:0,laps:[],stan:'trwa',gps:lost()}
  }else if(cmd==='pauza'&&s==='trwa')data.stan='pauza'
  else if(cmd==='wznow'&&s==='pauza')data.stan='trwa'
  else if(cmd==='okrazenie'&&s==='trwa'){
   if(!data.laps.includes(data.index))data.laps.push(data.index)
  }else if(cmd==='zakoncz'&&s==='pauza')data.stan='zakonczona'
  else if(cmd==='wznowPrzerwana'&&s==='przerwana'){data.stan='trwa';data.gap=true}
  else if(cmd==='zakonczPrzerwana'&&s==='przerwana'){data.stan='zakonczona';data.gap=true}
  else if(cmd==='wycofaj'&&data)data.stan='wycofana'
  else if(cmd!=='stan')return fail
  if(cmd!=='stan')persist()
  return {v:1,ok:true,stan:snapshot()}
 }
 function simulate(patch){
  if(data){Object.assign(data,patch);persist()}
  return snapshot()
 }
 return {send,simulate}
})
