// Jedna instancja na jedno wybrane źródło i charakterystykę. Bez transportu.
import {biezniaFTMS,rowerFTMS,tetnoBLE} from './dekodery.mjs'
const typy=new Map([['bieznia','bieznia'],['rower','rower'],['rsc','bieznia'],['csc','rower'],['cps','rower'],['hr','pas']])
const pola=['ms','metry','kadencja','wat','procent','bpm']
export function czytnik(profil,{obwodM,zrodlo='adapter'}={}){
 const sensor=typy.get(profil)
 if(!sensor||!['adapter','demo'].includes(zrodlo))throw RangeError()
 let ostatni=-Infinity,baza={}
 function wynik(t,w,stan='polaczony'){
  const dostepne=pola.filter(k=>Number.isFinite(w[k]))
  return {profil,zrodlo,sensor,t,stan,dostepne,jakosc:!dostepne.length?'brak':sensor!=='pas'&&!dostepne.includes('ms')?'czesciowa':'pomiar',
   ...Object.fromEntries(pola.map(k=>[k,dostepne.includes(k)?w[k]:null]))}
 }
 return function czytaj(b,t){
  if(!Number.isFinite(t)||t<=ostatni)return null
  ostatni=t
  if(b===null){baza={};return wynik(t,{},'rozlaczony')}
  if(!(b instanceof Uint8Array))throw TypeError()
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),w={},nowa={...baza}
  let i=0
  function wez(n){const j=i;i+=n;if(i>b.length)throw RangeError('Niepełny pomiar');return j}
  const u8=()=>d.getUint8(wez(1)),u16=()=>d.getUint16(wez(2),true),u32=()=>d.getUint32(wez(4),true)
  function obroty(k,kolo){
   const licznik=kolo?u32():u16(),czas=u16(),p=baza[k]
   if(p&&licznik===p.licznik&&czas===p.czas)return
   nowa[k]={licznik,czas,t}
   if(!p||t-p.t>10000)return
   const dt=(czas-p.czas)&65535,n=kolo?(licznik-p.licznik)>>>0:(licznik-p.licznik)&65535
   if(!dt||!n)return
   const hz=n*1024/dt
   if(kolo){
    if(obwodM>0&&Number.isFinite(obwodM)&&hz*obwodM<=18)w.ms=hz*obwodM
   }else if(hz<=5)w.kadencja=hz*60
  }
  if(profil==='bieznia'||profil==='rower'){
   const f=u16()
   if(f&0xe000)throw RangeError()
   const {wartosci:a,lokalnie}=(profil==='rower'?rowerFTMS:biezniaFTMS)(b)
   if(a.predkosc!==655.35)w.ms=a.predkosc/3.6
   if(a.dystans!==0xffffff)w.metry=a.dystans
   if(a.kadencja!==32767.5)w.kadencja=a.kadencja
   if(a.nachylenie!==3276.7)w.procent=a.nachylenie
   if(lokalnie?.tetno&&lokalnie.tetno!==255)w.bpm=lokalnie.tetno
   // Studio ogranicza moc do nieujemnej. Zachowaj znak na ekranie laboratoryjnym.
   if(profil==='rower'&&(f&64)){
    const j=2+(f&1?0:2)+(f&2?2:0)+(f&4?2:0)+(f&8?2:0)+(f&16?3:0)+(f&32?2:0)
    const v=d.getInt16(j,true)
    if(v!==32767)w.wat=v
   }else w.wat=a.moc
  }else if(profil==='hr'){
   const f=u8()
   if(f&224)throw RangeError()
   wez(f&1?2:1)
   if(f&8)wez(2)
   if(f&16){wez(2);while(i<b.length)wez(2)}
   w.bpm=tetnoBLE(b).lokalnie.tetno||null
  }else if(profil==='rsc'){
   const f=u8()
   if(f&248)throw RangeError()
   w.ms=u16()/256;w.kadencja=u8()
   if(f&1)wez(2)
   if(f&2)w.metry=u32()/10
  }else if(profil==='csc'){
   const f=u8()
   if(!f||f>3)throw RangeError()
   if(f&1)obroty('kolo',true)
   if(f&2)obroty('korba',false)
  }else{
   const f=u16()
   if(f&0xe000)throw RangeError()
   w.wat=d.getInt16(wez(2),true)
   if(f&1)wez(1)
   if(f&4)wez(2)
   if(f&16)wez(6)
   if(f&32)obroty('korba',false)
   for(const [bit,n] of [[64,4],[128,4],[256,3],[512,2],[1024,2],[2048,2]])if(f&bit)wez(n)
  }
  if(!['rower','bieznia'].includes(profil)&&i!==b.length)throw RangeError()
  baza=nowa
  return wynik(t,w)
 }
}
// Do World przechodzi wyłącznie minimalna projekcja. HR pozostaje przy stanowisku.
export function doWorld(p,okresMs){
 if(!p||p.sensor==='pas')return null
 const {sensor:typ,t,ms,stan}=p
 if(stan==='rozlaczony')return {typ,t,stan}
 return Number.isFinite(ms)?{typ,t,ms,okresMs}:null
}
export function swiezy(p,teraz){
 return p&&Number.isFinite(p.t)&&p.t<=teraz&&teraz-p.t<=250
}
export function wazny(p,teraz){
 const okres=['bieznia','rower'].includes(p?.sensor)&&[500,1000].includes(p.okresMs)?p.okresMs:0
 return p&&p.stan!=='rozlaczony'&&Number.isFinite(p.t)&&p.t<=teraz&&teraz-p.t<=okres+250
}
export function probka(rower,kmh,m){
 const v=Math.round(kmh*100),n=Math.floor(m)
 const dane=[rower?84:12,0,v,v>>8]
 if(rower)dane.push(v?164:0,0)
 dane.push(n,n>>8,n>>16)
 dane.push(...(rower?[v?185:0,0]:[10,0,6,0]))
 return Uint8Array.from(dane)
}

// Host przekazuje już wybraną subskrypcję. Bez skanowania, pamięci ostatniej
// próbki i automatycznego wznawiania. Czas pochodzi z chwili odbioru u źródła.
export function mostFitness({profil,okresMs,obwodM,subskrybuj}){
 return {obserwuj(wyslij,sygnal){
  if(sygnal.aborted)return
  const dekoduj=czytnik(profil,{obwodM})
  subskrybuj((b,t)=>{
   if(sygnal.aborted||!swiezy({t},performance.timeOrigin+performance.now()))return
   let p
   try{p=dekoduj(b,t)}catch{return}
   const r=doWorld(p,okresMs)
   if(r)wyslij(r)
  },sygnal)
 }}
}
