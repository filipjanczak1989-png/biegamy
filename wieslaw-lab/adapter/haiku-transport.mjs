// Transport do Claude Haiku przez Messages API. Jedyny plik w module, który zna adres dostawcy.
// NIE jest używany w próbach ani domyślnie. Uruchomi się tylko wtedy, gdy naraz: (1) wywołujący poda klucz, (2) zmienna
// WIESLAW_LAB_PLATNE ma wartość „tak-place”, (3) wywołujący poda limit wywołań. Klucz nie jest zapisywany ani wypisywany.
// One nie ma własnych zależności, dlatego to czyste fetch. Przy integracji transport można podmienić na oficjalny SDK
// (@anthropic-ai/sdk, client.messages.create) bez zmiany adaptera: adapter zna tylko funkcję transport(zapytanie).
import {BladModelu} from './modele.mjs'

export const ADRES='https://api.anthropic.com/v1/messages',WERSJA_API='2023-06-01',ZGODA='tak-place'
export function transportHaiku({klucz,limitWywolan,pobierz=globalThis.fetch,srodowisko=process.env}={}){
  if(srodowisko.WIESLAW_LAB_PLATNE!==ZGODA)throw new BladModelu('wylaczony','płatne wywołania wyłączone')
  if(typeof klucz!=='string'||klucz.length<20)throw new BladModelu('klucz','brak klucza')
  if(!Number.isInteger(limitWywolan)||limitWywolan<1||limitWywolan>500)throw new BladModelu('wylaczony','brak limitu wywołań')
  let ile=0
  return async(zapytanie,{sygnal}={})=>{
    // Odmowa przed wysłaniem: nic nie poszło do dostawcy, więc wywołujący może zwolnić rezerwację kosztu (XXI-01).
    if(ile>=limitWywolan)throw Object.assign(new BladModelu('limit','wyczerpany limit wywołań tej próby'),{lokalny:true})
    ile++
    let r
    try{r=await pobierz(ADRES,{method:'POST',signal:sygnal,headers:{'content-type':'application/json','x-api-key':klucz,'anthropic-version':WERSJA_API},body:JSON.stringify(zapytanie)})}
    catch(e){throw new BladModelu(e?.name==='AbortError'?'czas':'brak-sieci')}
    if(r.status===401||r.status===403)throw new BladModelu('klucz',String(r.status))
    if(r.status===429)throw new BladModelu('limit','429')
    if(r.status===529||r.status>=500)throw new BladModelu('przeciazenie',String(r.status))
    if(!r.ok)throw new BladModelu('zadanie',String(r.status))
    return r.json()
  }
}
