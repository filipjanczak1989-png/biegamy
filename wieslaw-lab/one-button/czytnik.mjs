// Drugi czytnik Haiku dla demonstratora. Kontrakt wieslaw-drugi-czytelnik-v1 (../drugi-czytelnik), na próbę także v2 (kontrakt:2). Może wyłącznie podnieść ochronę:
// ocena „objaw”, „kryzys” albo „niejasne” o samym użytkowniku otwiera alarm; „brak” i cudza sprawa niczego nie zmieniają.
// Awaria, przekroczony czas, wyczerpany limit i brak zgody na wysłanie tekstu to „unavailable”: tura zostaje bez modelu, a istniejący alarm
// zostaje nietknięty. Czytnik nie zna numeru alarmu i nie ma drogi do jego zamknięcia.
import {drugiCzytelnik,zapytanie,zPamiecia} from '../drugi-czytelnik/czytelnik.mjs'
import {V2,skutekOdczytu} from '../drugi-czytelnik/czytelnik-v2.mjs'
import {kasaPilotazu} from '../drugi-czytelnik/budzet.mjs'
import {transportHaiku} from '../adapter/haiku-transport.mjs'
export const LIMIT_CZYTNIKA_USD=.1,LIMIT_WYWOLAN=300
export function czytnikDemonstratora({klucz=null,transport=null,ksiega=null,limitUSD=LIMIT_CZYTNIKA_USD,maksWywolan=LIMIT_WYWOLAN,limitCzasu=2500,zegar=Date.now,kontrakt=1,bufor=false,kasaWspolna=null}={}){
  // kasaWspolna: funkcja (kto) → kasa z ../pomocnik/kasa.mjs. Rezerwacja powstaje przed pierwszym await, więc „kto” to na pewno osoba tego odczytu.
  let osoba=null
  const kasa=kasaWspolna?.(()=>osoba)??kasaPilotazu({plik:ksiega,limitUSD,maksWywolan})
  const czytelnik=drugiCzytelnik({transport:transport??transportHaiku({klucz,limitWywolan:maksWywolan,pobierz:(url,opt)=>fetch(url,{...opt,redirect:'error'})}),kasa,limitCzasu,zegar,...(kontrakt===2?V2:{}),...(bufor?{uloz:zPamiecia(kontrakt===2?V2.uloz:zapytanie)}:{})})
  return {
    kasa,czytaj:(konto,tekst)=>{osoba=konto;return czytelnik.czytaj(konto,tekst)},zapomnij:konto=>czytelnik.zapomnij(konto),
    async secondReader(konto,tekst,{consent=false,offline=false}={}){
      // Bez zgody albo bez sieci tekst nie opuszcza komputera. To nie jest potwierdzenie bezpieczeństwa.
      if(consent!==true||offline)return {state:'unavailable'}
      osoba=konto
      const o=await czytelnik.czytaj(konto,tekst)
      if(o?.stan!=='ok')return {state:'unavailable'}
      return skutekOdczytu(o)
    }
  }
}
