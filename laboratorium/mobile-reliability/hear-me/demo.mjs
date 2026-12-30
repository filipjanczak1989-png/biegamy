import {player} from './player.mjs'
const audio=player(async()=>{}), status=document.querySelector('output')
let busy=false
for (const [id,button] of ['pause','distance'].entries()){
  document.getElementById(button).onclick=async()=>{
    if(busy)return
    busy=true
    status.textContent='Odtwarzanie…'
    try {
      const result=await audio.play(id)
      status.textContent=typeof result==='string'?'Przerwano.':
        (result.hit?'Pamięć podręczna':'Plik lokalny')+' · start po '+Math.round(result.ms)+' ms'
    } catch { status.textContent='Brak odtwarzania. Sprawdź pliki na localhost.' }
    finally {busy=false}
  }
}
document.getElementById('stop').onclick=()=>audio.stop()
