// Świeży emulator przez pierwsze minuty aktualizuje i restartuje Usługi Google Play. Android zamyka wtedy procesy, które z nich korzystają, także ekran aplikacji (WebView i jego czcionki).
// Czekamy, aż przestaną się restartować, i piszemy, ile razy to zrobiły. Samo zamknięcie ekranu w trakcie biegu sprawdza odbior.mjs.
import {spawnSync} from 'node:child_process'
export async function spokoj({cisza=40,najwyzej=240}={}){
  const pid=()=>(spawnSync('adb',['shell','pidof','com.google.android.gms.persistent'],{encoding:'utf8'}).stdout??'').trim()
  let bylo=pid(),od=Date.now(),zmian=0;const start=od
  while(Date.now()-od<cisza*1000&&Date.now()-start<najwyzej*1000){await new Promise(r=>setTimeout(r,2000));const jest=pid();if(jest!==bylo){bylo=jest;od=Date.now();zmian++}}
  console.log('Usługi Google Play: zmian procesu '+zmian+', czekano '+Math.round((Date.now()-start)/1000)+' s')
}
