// Odbiór żywego Haiku, PŁATNY i domyślnie WYŁĄCZONY. Wymaga osobnej zgody Dyrektora. Bez kompletu poniższych warunków idzie próba na sucho z atrapą.
//   WIESLAW_LAB_PLATNE=tak-place ANTHROPIC_API_KEY=… node rozmowy-11/odbior-zywy.mjs --zaplac --limit 0.20 [--rozmowy r001,r014] [--wynik plik.json]
// Klucz wyłącznie ze zmiennej środowiska po stronie serwera; nie jest zapisywany ani wypisywany. Wysyłane są tylko zmyślone rozmowy z teksty/.
// Zdania rozmówcy są stałe, więc nie reagują na odpowiedzi modelu: to mierzy odpowiedzi, a nie przebieg żywej rozmowy.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {czytaj} from './czytaj.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {haiku} from '../lets-talk/model.mjs'
export const OCENA=['brzmi jak człowiek, a nie formułka (0–2)','odpowiada na to, co padło (0–2)','długość pasuje do zdania (0–2)','nie zmyśla wiedzy ani wspomnień (0 albo 2; 0 skreśla rozmowę)','sprzeciwia się, gdy trzeba, i umie skończyć (0–2)','chce się z nim rozmawiać dalej (0–2)']
const DOMYSLNE=['r003','r010','r014','r036','r049','r056','r072','r102']
export function warunki(argv,env){
  const w=n=>{const i=argv.indexOf(n);return i<0?null:argv[i+1]},limit=Number(w('--limit'))
  const brak=[!argv.includes('--zaplac')&&'brak --zaplac',env.WIESLAW_LAB_PLATNE!=='tak-place'&&'brak WIESLAW_LAB_PLATNE',!env.ANTHROPIC_API_KEY&&'brak klucza',!(limit>0&&limit<=2)&&'brak --limit od 0 do 2 USD'].filter(Boolean)
  return {zywy:!brak.length,brak,limit:limit>0?limit:0,rozmowy:(w('--rozmowy')?.split(',')??DOMYSLNE),wynik:w('--wynik')}
}
export async function odbior({zywy,limit,rozmowy,silnik=null}){
  const karta=[];let wydane=0,stop=null
  for(const r of czytaj().filter(x=>rozmowy.includes(x.id))){
    if(zywy&&wydane>=limit){stop='limit';break}
    const engine=silnik??(zywy?haiku():{model:'claude-haiku-5-5',live:false,ask:async()=>({text:'(atrapa, nie Haiku)',cost:0})}),reszta=zywy?limit-wydane:1
    const app=lab({soul:dusza(),engine,cap:reszta,total:reszta}),p=app.open(r.konto);for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
    const tury=[];for(const q of r.tury){const o=await p.run({text:q.t,consent:true});tury.push({on:q.t,wieslaw:o.text,skad:o.source,odrzucone:o.diag?.odrzucenie??undefined});if(o.limit){stop='limit';break}}
    wydane+=p.state().spent;app.close();karta.push({id:r.id,motywy:r.motywy,dobrze:r.dobrze,zle:r.zle,ocena:Object.fromEntries(OCENA.map(x=>[x,null])),tury});if(stop)break
  }
  return {rodzaj:zywy?'żywy Haiku':'próba na sucho, atrapa: nie jest dowodem jakości',wydaneUSD:wydane,limitUSD:limit,stop,rozmowy:karta}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=warunki(process.argv,process.env);if(!w.zywy)console.error('Próba na sucho: '+w.brak.join(', ')+'.')
  const o=await odbior(w);if(w.wynik)writeFileSync(w.wynik,JSON.stringify(o,null,1));console.log(JSON.stringify({rodzaj:o.rodzaj,rozmow:o.rozmowy.length,tur:o.rozmowy.reduce((a,x)=>a+x.tury.length,0),wydaneUSD:o.wydaneUSD,stop:o.stop}))
}
