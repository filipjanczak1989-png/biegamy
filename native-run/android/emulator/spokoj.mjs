// Świeży emulator przez pierwsze minuty aktualizuje i restartuje Usługi Google Play. Android zamyka wtedy procesy, które z nich korzystają, także ekran aplikacji (WebView i jego czcionki).
// Czekamy, aż przestaną się restartować, i piszemy, ile razy to zrobiły. Samo zamknięcie ekranu w trakcie biegu sprawdza odbior.mjs.
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
export async function spokoj({cisza=40,najwyzej=240}={}){
  const pid=()=>(spawnSync('adb',['shell','pidof','com.google.android.gms.persistent'],{encoding:'utf8'}).stdout??'').trim()
  let bylo=pid(),od=Date.now(),zmian=0;const start=od
  while(Date.now()-od<cisza*1000&&Date.now()-start<najwyzej*1000){await new Promise(r=>setTimeout(r,2000));const jest=pid();if(jest!==bylo){bylo=jest;od=Date.now();zmian++}}
  console.log('Usługi Google Play: zmian procesu '+zmian+', czekano '+Math.round((Date.now()-start)/1000)+' s')
}
// Ekran mógł zniknąć razem z procesem Usług Google. Wtedy otwieramy go jeszcze raz, najwyżej trzy razy, i zawsze mówimy, że tak było. Każdy inny powód zostaje błędem próby.
const sh=(...a)=>(spawnSync('adb',['shell',...a],{encoding:'utf8',maxBuffer:1<<27}).stdout??'')
export async function naWierzchu(P,otworz,{pilnuj=1}={}){
  const jest=()=>new RegExp('ResumedActivity.*'+P.replaceAll('.','\\.')+'/').test(sh('dumpsys','activity','activities'))
  for(let i=0;i<4;i++){
    await otworz()
    // Przy pierwszym otwarciu po instalacji proces Google ginie czasem dopiero po kilku sekundach, więc patrzymy dłużej.
    let widac=jest()
    for(let k=1;k<pilnuj&&widac;k++){await new Promise(r=>setTimeout(r,2000));widac=jest()}
    if(widac)return
    const powod=(spawnSync('adb',['logcat','-d'],{encoding:'utf8',maxBuffer:1<<27}).stdout??'').split('\n').filter(w=>w.includes('Killing')&&w.includes(P)).at(-1)??''
    if(!/in dying proc com\.google\.android\.gms/.test(powod))return
    console.log('INFORMACJA: system zamknął ekran aplikacji razem z Usługami Google Play, otwieram ponownie ('+(i+1)+')')
    await new Promise(r=>setTimeout(r,10000))
  }
}
// Drzewo dostępności WebView w emulatorze bywa niepełne, choć ekran jest narysowany poprawnie (1.01.2027: trzy razy na 40 otwarć, obrazy w przebiegu 53176680105).
// Wtedy czytamy sam obraz, tak jak człowiek. Brak programu do odczytu albo nieczytelny obraz zostaje błędem próby.
export function zObrazu(){
  const p='/tmp/ekran-do-odczytu.png',s=spawnSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27});if(s.status!==0)return ''
  writeFileSync(p,s.stdout);return (spawnSync('tesseract',[p,'-','--psm','11'],{encoding:'utf8'}).stdout??'')
}
export const trwaNaObrazie=t=>/Zako.{1,4}cz\s+trening/i.test(t)&&!/przerwany/i.test(t)
