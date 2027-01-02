// Poziom C po stronie serwera: kasa przed każdym wywołaniem, przerwanie przed i w trakcie, rozliczenie po awarii. Dostawcę podaje operator.
// W tej dostawie jedynym dostawcą jest atrapa w testach. Plik nie zna klucza, adresu ani nazwy dostawcy i nie jest podłączony do One.
import {koszt,gornySzacunekWejscia} from '../drugi-czytelnik/budzet.mjs'
const MAX=400
export const powodZaplecza=e=>e?.powod??'awaria'
const odmowa=powod=>Object.assign(Error(powod),{powod})
// dostawca({system,messages,max_tokens},{sygnal}) → {tekst,zuzycie:{wejscie,wyjscie}}
export function zaplecze({kasa,dostawca=null}){
  return osoba=>async({instrukcja,pakiet},{sygnal}={})=>{
    if(!dostawca)throw odmowa('brak dostawcy')
    const z={system:instrukcja,messages:[{role:'user',content:JSON.stringify(pakiet)}],max_tokens:MAX}
    if(sygnal?.aborted)throw odmowa('przerwane')
    const nr=kasa.rezerwuj(osoba,'rozmowa',koszt({wejscie:gornySzacunekWejscia(z),wyjscie:MAX}));if(nr===null)throw odmowa('limit')
    // Anulowane między rezerwacją a wysłaniem: nic nie wyszło, więc nic nie kosztuje.
    if(sygnal?.aborted){kasa.rozlicz(nr,0);throw odmowa('przerwane')}
    let r;try{r=await dostawca(z,{sygnal})}catch(e){kasa.rozlicz(nr,null);throw e}
    const u=r?.zuzycie;kasa.rozlicz(nr,Number.isFinite(u?.wejscie)&&Number.isFinite(u?.wyjscie)?koszt(u):null)
    if(sygnal?.aborted)throw odmowa('przerwane')
    return r.tekst
  }
}
