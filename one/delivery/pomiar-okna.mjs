import os from 'node:os'
import {setTimeout as wait} from 'node:timers/promises'

function cpu(){
  return os.cpus().reduce(([idle,total],c)=>[idle+c.times.idle,total+Object.values(c.times).reduce((a,b)=>a+b,0)],[0,0])
}
export function wynik(f){
  if(f.length<10)throw Error('Za mało klatek')
  const ms=f.slice(1).map((t,i)=>t-f[i]).sort((a,b)=>a-b)
  if(!(ms[0]>0))throw Error('Błędny czas')
  const ogon=ms.slice(-Math.ceil(ms.length/100))
  return [1000/ms[Math.floor(ms.length/2)],1000*ogon.length/ogon.reduce((a,b)=>a+b,0),ms.at(-1)].map(n=>n.toFixed(1))
}
// Pomiary wyłącznie w ramce gry otwartej przez własną sesję Chrome.
function ustaw(){
  const gl=document.querySelector('canvas')?.getContext('webgl2')
  const pole=id=>document.getElementById(id)
  if(!gl||!pole('grafika')||!pole('pauza')||window.__bmPomiar)return false
  const stare=gl.fenceSync
  const m=window.__bmPomiar={f:[],blad:'',profil:pole('grafika').value,w:innerWidth,h:innerHeight}
  const ukrycie=()=>{if(document.hidden)m.blad='Ukryte okno'}
  document.addEventListener('visibilitychange',ukrycie)
  const koniec=m.koniec=()=>{
    if(gl.fenceSync===licz)delete gl.fenceSync
    document.removeEventListener('visibilitychange',ukrycie)
    delete window.__bmPomiar
  }
  function licz(...args){
    const t=performance.now()
    if(document.hidden||pole('pauza')?.innerText==='Wznów'||!document.body.classList.contains('gra')||
       pole('grafika')?.value!==m.profil||innerWidth!==m.w||innerHeight!==m.h)m.blad='Przerwa lub zmiana ustawień'
    if(m.f.length<5000)m.f.push(t)
    return stare.apply(this,args)
  }
  if(Object.hasOwn(gl,'fenceSync')){koniec();return false}
  gl.fenceSync=licz
  setTimeout(koniec,25000)
  return true
}
export async function pomiar(w){
  await w.cdp('Page.bringToFront')
  const ramka=(await w.cdp('Target.getTargets')).targetInfos.find(t=>t.type==='iframe'&&/^http:\/\/127\.0\.0\.1:\d+\/world\//.test(t.url))
  if(!ramka)throw Error('Brak gry')
  const {sessionId}=await w.cdp('Target.attachToTarget',{targetId:ramka.targetId,flatten:true})
  const js=async expression=>(await w.cdp('Runtime.evaluate',{expression,returnByValue:true},sessionId)).result.value
  try{
    await wait(1800)
    if(!await js('('+ustaw.toString()+')()'))throw Error('Brak WebGL')
    const a=cpu()
    await wait(12000)
    const b=cpu()
    const m=await js('(()=>{const m=window.__bmPomiar;m.koniec();return {...m,koniec:null}})()')
    if(!m||m.blad||m.f.at(-1)-m.f[0]<11000)throw Error('Przerwana próbka')
    const [fps,low,max]=wynik(m.f)
    return [m.profil,m.w+' × '+m.h,'Mediana '+fps+' FPS','1% low '+low,'Maks. '+max+' ms',
      'CPU systemu '+Math.round(100*(1-(b[0]-a[0])/(b[1]-a[1])))+'%',
      'Wolna RAM '+Math.round(os.freemem()/1048576)+' MiB'].join(' · ')
  }finally{
    await js('window.__bmPomiar?.koniec()').catch(()=>{})
    await w.cdp('Target.detachFromTarget',{sessionId}).catch(()=>{})
  }
}