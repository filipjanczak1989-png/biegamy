import {czytnik} from '../fitness.mjs'

// Wyłącznie pomiary, bez charakterystyk Control Point.
export const profile=[
 [0x1826,0x2acd,'bieznia','FTMS · bieżnia'],[0x1826,0x2ad2,'rower','FTMS · rower'],
 [0x1814,0x2a53,'rsc','RSC'],[0x1818,0x2a63,'cps','Cycling Power'],
 [0x1816,0x2a5b,'csc','CSC'],[0x180d,0x2a37,'hr','Heart Rate']
]
const uslugi=[...new Set(profile.map(x=>x[0]))]
export async function dostep(n){
 const b=n.bluetooth
 let stan='nieznany'
 if(b?.getAvailability)try{stan=await b.getAvailability()?'dostępny':'niedostępny'}catch{}
 return {ble:!!b?.requestDevice,stan,usb:!!n.usb,serial:!!n.serial,hid:!!n.hid}
}
export function radio(bt,zmiana,dane){
 const otwarte=new Set()
 let pokolenie=0,zajete=false
 function zamknij(x){
  if(!otwarte.delete(x))return
  x.d.removeEventListener('gattserverdisconnected',x.off)
  for(const [c,f] of x.sluchacze)c.removeEventListener('characteristicvaluechanged',f)
  try{x.d.gatt.disconnect()}catch{}
  zmiana(x,'rozłączono')
 }
 return {
  rozlacz(){pokolenie++;for(const x of otwarte)zamknij(x)},
  async wybierz(opcje={}){
   if(zajete||otwarte.size>=4)throw Error('Zakończ poprzedni wybór lub rozłącz źródła.')
   const start=pokolenie
   let x
   zajete=true
   try{
    const d=await bt.requestDevice({filters:uslugi.map(n=>({services:[n]})),optionalServices:uslugi})
    if(start!==pokolenie)return
    if([...otwarte].some(o=>o.d===d||d.id&&d.id===o.d.id))throw Error('To urządzenie jest już wybrane.')
    x={d,sluchacze:[],uslugi:new Set(),bledy:0}
    const obecne=()=>otwarte.has(x)
    x.off=()=>zamknij(x)
    otwarte.add(x)
    d.addEventListener('gattserverdisconnected',x.off)
    zmiana(x,'łączenie')
    const g=await d.gatt.connect()
    if(!obecne()){g.disconnect();return}
    for(const id of uslugi){
     if(!obecne())return
     let s
     try{s=await g.getPrimaryService(id)}catch{continue}
     x.uslugi.add(id)
     for(const [,nr,profil,nazwa] of profile.filter(p=>p[0]===id)){
      if(!obecne())return
      try{
       const c=await s.getCharacteristic(nr)
       if(!obecne()||!(c.properties.notify||c.properties.indicate))continue
       const dekoduj=czytnik(profil,opcje)
       const f=e=>{
        if(!obecne())return
        const v=e.target.value,t=performance.timeOrigin+e.timeStamp
        let p
        try{p=dekoduj(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),t)}catch{x.bledy++;zmiana(x,'błąd ramki');return}
        if(p)dane(x,p,nazwa)
       }
       c.addEventListener('characteristicvaluechanged',f)
       x.sluchacze.push([c,f])
       try{await c.startNotifications()}catch{c.removeEventListener('characteristicvaluechanged',f);x.sluchacze.pop()}
      }catch{continue}
     }
    }
    if(!obecne())return
    if(!x.sluchacze.length)throw Object.assign(Error(x.uslugi.size?'Usługa nie udostępnia wymaganych powiadomień.':'Brak dostępnej standardowej usługi fitness.'),{brakUslugi:true})
    zmiana(x,'połączono')
   }catch(e){
    if(x)zamknij(x)
    if(start!==pokolenie)return
    if(e.name==='Error'&&(!x||e.brakUslugi))throw e
    if(e.name==='NetworkError')throw Error('Połączenie niedostępne. Urządzenie może być zajęte przez inną aplikację.')
    if(e.name==='SecurityError'||e.name==='NotAllowedError')throw Error('Brak zgody na Bluetooth. Sprawdź uprawnienia przeglądarki.')
    throw Error(e.name==='NotFoundError'?'Anulowano wybór lub nie znaleziono zgodnego urządzenia.':'Nie uzyskano odczytu. Sprawdź zgodę, profil i inne aplikacje.')
   }finally{zajete=false}
  }
 }
}
