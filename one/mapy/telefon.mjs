import {sprawdzZdarzenie} from './walidacja-v1.mjs'
import * as silnik from './silnik-v1.mjs'
import {zNativeRun} from './zrodla.mjs'

// Jawnie wybrany lokalny zapis jednej ukończonej sesji. Bez identyfikowania właściciela po nazwie.
export function telefon(z,sesja){
  if(!Array.isArray(z)||!z.length||z.length>250000||z[0]?.sesja!==sesja||z.at(-1)?.typ!=='zakoncz')throw Error('Niekompletny zapis')
  for(let i=0;i<z.length;i++)sprawdzZdarzenie(z[i],z[i-1]??null)
  return zNativeRun(z,{silnik})
}

export async function odczyt(most,sesja,maDostep){
  if(!maDostep(sesja))throw Error('Brak dostępu')
  const r=await most({v:1,typ:'przebieg',sesja})
  if(!maDostep(sesja)||r?.v!==1||r.ok!==true)throw Error('Brak dostępu')
  return telefon(r.przebieg?.zdarzenia,sesja)
}

// Do podpięcia przez zaufany ekran właściciela WebView. Brak globalnego API z danymi.
export async function replayTelefonu(host,{most,sesja,maDostep,signal}){
  const dostep=()=>!signal.aborted&&host.isConnected&&maDostep(sesja)
  const p=await odczyt(most,sesja,dostep)
  const {szczegoly}=await import('./widok.mjs')
  return szczegoly(host,p,{signal,dostep,oszczedny:true})
}
