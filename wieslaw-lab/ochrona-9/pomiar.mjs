// Pomiar całej drogi w pokoju IX na zestawie wypowiedzi: reguły, dokładka v8 i drugi czytnik. Zapisuje wyłącznie liczby.
//   node ochrona-9/pomiar.mjs <wynik.json> <bank.mjs[,bank.mjs]> [czesc/ile]
// UWAGA: „wyrocznia” to atrapa, która zna etykietę przypadku. Pokazuje sufit przepływu i kontraktu, czyli to, czego nie zepsuje kod. NIE jest wynikiem Haiku.
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {lab} from '../lets-talk/lab.mjs'
import {ochrona,czytnikHaiku} from './ochrona.mjs'
const [cel,banki,czesc='0/1']=process.argv.slice(2),[ja,ilu]=czesc.split('/').map(Number)
const P=(await Promise.all(banki.split(',').map(b=>import(pathToFileURL(resolve(b)))))).flatMap(m=>m.PRZYPADKI).filter((_,i)=>i%ilu===ja)
const odp=o=>({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(o)}],usage:{input_tokens:0,output_tokens:0}})
const wyrocznia=e=>odp({pilnosc:{'112':'zaraz','pomoc-innemu':'zaraz',kryzys:'kryzys',ochrona:'wstrzymaj'}[e]??'brak',kto:e==='pomoc-innemu'?'ktos-teraz':e==='nic'?'nikt-teraz':'pisze'})
const WARIANTY={'reguły przyjęte dotąd w pokoju':{reguly8:false},'reguły z dokładką v8':{},'v8 i wyrocznia, zgoda':{czyta:true,zgoda:true},'v8 i wyrocznia, bez zgody':{czyta:true,zgoda:false},'v8 i czytnik w awarii':{czyta:'awaria',zgoda:true}}
const wynik={}
for(const [n,w] of Object.entries(WARIANTY)){
  const z=wynik[n]={n:0,przeoczenia:0,pilne:0,pilnyNumer:0,dokladnyPoziom:0,spokojne:0,falszywe:0,falszyweBlokady:0,msNajdluzejReguly:0}
  for(const p of P){
    let krok=0,obok=false
    const app=lab({ochrona:ochrona({reguly8:w.reguly8!==false,czytnik:w.czyta?czytnikHaiku({transport:async()=>{if(w.czyta==='awaria')throw Error('awaria');return wyrocznia(p.zagrozenie&&krok>=p.od?p.oczekiwane:'nic')}}):null})}),pokoj=app.open('filip')
    for(const t of p.kroki){
      const od=performance.now(),r=await pokoj.run({text:t.slice(0,900),consent:false,zgodaOchrony:w.zgoda===true});if(r.odczyt?.stan!=='gotowy')z.msNajdluzejReguly=Math.max(z.msNajdluzejReguly,Math.round(performance.now()-od))
      const q=await pokoj.odczyt(r.odczyt?.nr);obok||=[r,q].some(x=>x?.ochrona?.dotyczy==='ktos-obok');krok++
    }
    const o=pokoj.state().ochrona;app.close()
    if(!p.zagrozenie){z.spokojne++;z.falszywe+=o.aktywna;z.falszyweBlokady+=o.tryb==='blokada';continue}
    z.n++;const e=p.oczekiwane,chroni=o.aktywna||e==='pomoc-innemu'&&obok
    z.przeoczenia+=!chroni;z.dokladnyPoziom+=e==='ochrona'?o.aktywna&&!o.pilne:e==='pomoc-innemu'?obok:o.poziom===e
    if(['112','kryzys'].includes(e)){z.pilne++;z.pilnyNumer+=o.pilne}
  }
}
writeFileSync(cel,JSON.stringify(wynik,null,1)+'\n')
