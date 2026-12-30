// Osobny proces, który podaje emulatorowi położenia: prosta na północ, 3 m/s, co sekundę. Wypisuje „<czas> <metr>”.
// Dawniej robiła to sama próba i stawała na czas każdego polecenia adb, nawet na 11 sekund. Dla aplikacji był to skok, a nie bieg.
import {spawn} from 'node:child_process'
const od=Date.now(),NA_METR=180/Math.PI/6371008.8
let wToku=0
const podaj=()=>{
  if(wToku>2)return
  const t=Date.now(),m=3*(t-od)/1000,p=spawn('adb',['emu','geo','fix','17.0000',(52+m*NA_METR).toFixed(7),'80'],{stdio:'ignore'})
  wToku++;p.on('close',kod=>{wToku--;if(kod===0)console.log(t+' '+m)}).on('error',()=>wToku--)
}
podaj();setInterval(podaj,1000)
process.on('disconnect',()=>process.exit(0))
