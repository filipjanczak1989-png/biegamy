// Dodatek do strony One przy logowaniu kontem BiegaMy.run. One nie zna logowania: dostaje gotową sesję ze strony /genesis.
// Dopóki strona jest otwarta, przedłużamy tę sesję świeżym żetonem. Po przeładowaniu wracamy po nową, bez hasła.
// Gdy osoba wychodzi albo BiegaMy.run zamknął jej sesję, nic po niej na tym urządzeniu nie zostaje.
import {pamiec,swiezyDowod,zakonczSesje} from '/logowanie.mjs'
const CO=600000
let t=null
try{t=JSON.parse(sessionStorage.getItem('one-tozsamosc'))}catch{}
if(sessionStorage.getItem('one-wejscie')===null){
  if(pamiec.jest())location.replace('/genesis#one')
}else if(t?.zeton){
  const wejscie=q=>fetch('/v1',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q})})
  let kiedy=Date.now(),trwa=false
  async function odnow(){
    if(trwa||!t||Date.now()-kiedy<CO)return
    trwa=true
    try{
      const w=await swiezyDowod(t.dostawca.publiczne)
      const r=w&&await wejscie({typ:'odnow',zeton:t.zeton,dostawca:t.dostawca.nazwa,dowod:w.dowod})
      if(r?.ok)kiedy=Date.now()
      else if(!w||r.status===401)await wyjdz()
    }catch{}
    finally{trwa=false}
  }
  async function wyjdz(){
    const d=t?.dostawca.publiczne,zeton=t?.zeton
    t=null
    sessionStorage.removeItem('one-tozsamosc')
    if(zeton)void wejscie({typ:'wyloguj',zeton}).catch(()=>{})
    if(d)await zakonczSesje(d)
  }
  setInterval(odnow,30000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void odnow()})
  addEventListener('one-wyjscie',()=>void wyjdz())
  // Po ponownym starcie serwera sesja One znika, a zapamiętane logowanie zostaje. Wracamy sami do tej samej roli, najwyżej raz na minutę.
  addEventListener('one-wygasla',()=>{
    const teraz=Date.now()
    if(!pamiec.jest()||teraz-Number(sessionStorage.getItem('one-wrocil'))<60000)return
    sessionStorage.setItem('one-wrocil',String(teraz))
    location.replace('/genesis#one')
  })
}
