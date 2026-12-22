// Heart Rate Measurement (0x2A37). Kontakt wymagany tylko dla nadajników, które go rozpoznają.
export function tetno(v){
  if(!(v instanceof DataView)||v.byteLength<2)return null
  const flagi=v.getUint8(0)
  if((flagi&4)&&!(flagi&2)||flagi&224)return null
  const ile=flagi&1?3:2
  const koniec=ile+(flagi&8?2:0)
  if(flagi&16?v.byteLength<koniec+2||(v.byteLength-koniec)%2:v.byteLength!==koniec)return null
  const n=ile===3?v.getUint16(1,true):v.getUint8(1)
  return n>0&&n<=255?n:null
}
export function pulsometr(odbierz,stan){
  let numer=0,urzadzenie,cecha
  const pomiar=e=>{if(e.target===cecha)odbierz(tetno(e.target.value))}
  function odlacz(){
    numer++
    cecha?.removeEventListener('characteristicvaluechanged',pomiar)
    urzadzenie?.removeEventListener('gattserverdisconnected',utrata)
    if(urzadzenie?.gatt.connected)urzadzenie.gatt.disconnect()
    urzadzenie=cecha=null
  }
  function utrata(){odlacz();odbierz(null);stan('Pulsometr rozłączony. Możesz połączyć go ponownie.')}
  async function polacz(bt){
    odlacz()
    const id=numer
    try{
      const d=await bt.requestDevice({filters:[{services:['heart_rate']}]})
      if(id!==numer)return
      urzadzenie=d
      d.addEventListener('gattserverdisconnected',utrata)
      const g=await d.gatt.connect()
      if(id!==numer){if(urzadzenie!==d)g.disconnect();return}
      const serwis=await g.getPrimaryService('heart_rate')
      if(id!==numer)return
      const x=await serwis.getCharacteristic('heart_rate_measurement')
      if(id!==numer)return
      cecha=x
      x.addEventListener('characteristicvaluechanged',pomiar)
      await x.startNotifications()
      if(id===numer)stan('Połączono z pulsometrem.')
    }catch{if(id===numer)utrata()}
  }
  return {polacz,odlacz}
}

export function pozycja(p,teraz,ostatni){
  if(!Number.isFinite(p.timestamp)||p.timestamp<=ostatni||p.timestamp>teraz+1000||teraz-p.timestamp>10000)return null
  const {latitude:lat,longitude:lon,accuracy:dokladnosc}=p.coords
  if(![lat,lon,dokladnosc].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||dokladnosc<0||dokladnosc>30)return null
  return {lat,lon,dokladnosc}
}
