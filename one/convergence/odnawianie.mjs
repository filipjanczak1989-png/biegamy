// Dodatek do strony One przy logowaniu kontem BiegaMy.run. One nie zna logowania: dostaje gotową sesję ze strony /genesis.
// Dopóki strona jest otwarta, przedłużamy tę sesję świeżym żetonem. Po przeładowaniu wracamy po nową, bez hasła.
// Gdy osoba wychodzi albo BiegaMy.run zamknął jej sesję, nic po niej na tym urządzeniu nie zostaje.
import {pamiec,swiezyDowod,zakonczSesje} from '/logowanie.mjs'
const CO=600000,ROLA_TELEFONU='one-rola-telefon'
const odczyt=(m,k)=>{try{return JSON.parse(m.getItem(k))}catch{return null}}
const api=document.querySelector('meta[name=one-alpha]')?.dataset.api
const wejscie=q=>fetch('/v1',{method:'POST',keepalive:true,headers:{'content-type':'application/json',...(api?{'X-One-API':api}:{})},body:JSON.stringify({typ:'wejscie',q})})
const dane=async q=>{const r=await wejscie(q);if(!r.ok)throw Object.assign(Error(String(r.status)),{kod:r.status});return r.json()}
let t=odczyt(sessionStorage,'one-tozsamosc')
// Powrót bez przechodzenia przez stronę konta: jedno wczytanie zamiast trzech. Oddaje true, gdy sesja One czeka na panel.
// Wszystko, co wymaga człowieka (nowe konto, regulamin, brak roli), zostaje na stronie konta.
async function wroc(){
  const d=(await dane({typ:'dostawcy'})).dostawcy.find(d=>d.publiczne)
  if(!d)throw Error('Brak dostawcy')
  const w=await swiezyDowod(d.publiczne)
  if(!w)return false
  const {zeton}=await dane({typ:'zaloguj',dostawca:d.nazwa,dowod:w.dowod})
  try{
    const ja=await dane({typ:'ja',zeton}),chce=odczyt(sessionStorage,'one-rola')??odczyt(localStorage,ROLA_TELEFONU)
    const rola=ja.regulamin!==false&&(ja.role.find(r=>r.org===chce?.org&&r.rola===chce?.rola)??ja.role.find(r=>r.org!=='platforma'))
    if(!rola)throw Error('Strona konta')
    const kontekst={org:rola.org,rola:rola.rola},{sesja}=await dane({typ:'wejdz',zeton,...kontekst})
    sessionStorage.setItem('one-wejscie',sesja)
    sessionStorage.setItem('one-rola',JSON.stringify(kontekst))
    if(d.publiczne.parowanie)localStorage.setItem(ROLA_TELEFONU,JSON.stringify(kontekst))
    t={zeton,dostawca:{nazwa:d.nazwa,publiczne:d.publiczne}}
    sessionStorage.setItem('one-tozsamosc',JSON.stringify(t))
    return true
  }catch(e){
    void wejscie({typ:'wyloguj',zeton}).catch(()=>{})
    throw e
  }
}
// Prywatny serwer po aktualizacji albo telefon po godzinie w kieszeni: sesja One przepadła, a logowanie osoby na jej urządzeniu nie. Panel prosi o nową
// i zostaje na tym samym ekranie, z tym samym formularzem. Czy to nadal ta sama osoba i rola, sprawdza panel (panel.mjs, odnowCicho).
let odnawiam=null,probaCicha=0
globalThis.oneOdnow=()=>{
  if(!t?.dostawca?.publiczne?.serwer||!pamiec.naStale())return null
  if(odnawiam)return odnawiam
  if(Date.now()-probaCicha<5000)return null
  probaCicha=Date.now()
  return odnawiam=wroc().then(ok=>{
    const s=ok?sessionStorage.getItem('one-wejscie'):null
    sessionStorage.removeItem('one-wejscie')
    return s
  },()=>null).finally(()=>{odnawiam=null})
}
function pilnuj(){
  let kiedy=Date.now(),trwa=false
  async function odnow(){
    if(trwa||!t||Date.now()-kiedy<CO)return
    trwa=true
    try{
      const w=await swiezyDowod(t.dostawca.publiczne)
      const r=w&&await wejscie({typ:'odnow',zeton:t.zeton,dostawca:t.dostawca.nazwa,dowod:w.dowod})
      if(r?.ok)kiedy=Date.now()
      // Telefon leżał w kieszeni dłużej niż pół godziny: sesja One wygasła, ale logowanie, które osoba kazała zapamiętać, nadal działa. Wracamy, zamiast je kasować.
      else if(r?.status===401&&pamiec.naStale()){if(!t.dostawca.publiczne.serwer)dispatchEvent(new Event('one-wygasla'))}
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
  // Kto na swoim telefonie kazał się nie wylogowywać, tego kwadrans przerwy nie zamyka. Ekran telefonu ma własną blokadę.
  if(t?.dostawca?.publiczne?.komputer&&!pamiec.naStale())void import('/komputer.mjs').then(m=>m.pilnujPrzerwy(async()=>{
    dispatchEvent(new Event('one-kwadrans'))
    await wyjdz()
  }))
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
// Panel czeka na wynik, zanim zapyta o osobę (panel.mjs, wejscie).
if(sessionStorage.getItem('one-wejscie')===null){
  if(pamiec.jest())globalThis.oneWraca=wroc().then(ok=>{if(ok)pilnuj();return ok},()=>{location.replace('/genesis#one');return true})
}else if(t?.zeton)pilnuj()
