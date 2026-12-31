// Ślepe porównanie wariantów „dluga” (domyślny) i „zwiezla” na żywym Haiku. PŁATNE tylko z --live, świadomie i u człowieka (Astra Lokalna).
//   node slepy-odbior/uruchom.mjs <nowy-katalog>          na sucho, symulator: sprawdza przebieg, NIE jakość
//   node slepy-odbior/uruchom.mjs <nowy-katalog> --live   wymaga klucza i zgody w środowisku, jak Haiku.ps1; limit 0,10 USD i 100 wywołań
// Wynik: arkusz.md dla sędziego (strony L i P, bez nazw wariantów), oceny.csv do wypełnienia, klucz.json (otworzyć po ocenie), pomiar.json.
import {randomInt,randomUUID} from 'node:crypto'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {haiku} from '../lets-talk/model.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {symulator3} from '../dusza/model.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {ROZMOWY} from './rozmowy.mjs'
export const WARIANTY=['dluga','zwiezla'],LIMIT_USD=.1
export async function przebieg({engine=symulator3,losuj=()=>randomInt(2)===1}={}){
  let koszt=0;const pary=[],klucz={},pomiar={}
  for(const w of WARIANTY)pomiar[w]={wywolan:0,znakow:0,tokenyWejscia:0,tokenyWyjscia:0,usd:0,lokalnych:0,odrzuconych:0}
  for(const r of ROZMOWY){
    const strony={}
    for(const w of WARIANTY){
      let czas=Date.parse('2026-12-30T18:00:00Z');const m=pomiar[w]
      const licz={...engine,ask:async(b,s)=>{const o=await engine.ask(b,s);m.wywolan++;m.znakow+=JSON.stringify(b).length;m.tokenyWejscia+=o.input??0;m.tokenyWyjscia+=o.output??0;m.usd+=o.cost;koszt+=o.cost;return o}}
      const app=lab({path:':memory:',engine:licz,source:zrodloSyntetyczne(),now:()=>czas,cap:Math.max(0,LIMIT_USD-koszt),total:Math.max(0,LIMIT_USD-koszt),soul:dusza({konfiguracja:w,refleksjaModelu:false,cache:false})}),p=app.open('filip'),l=[]
      try{
        p.memory.ustawZgode('trwala',true);p.memory.ustawZgode('kontekst',true)
        for(const x of r.osoba)p.memory.zapisz({rodzaj:'fakt',tresc:x},{jawne:true})
        for(const t of r.tury){czas+=30000;const q=typeof t==='string'?{t}:t,o=await p.run({text:q.t,consent:true});if(o.source==='lokalna')m.lokalnych++;if(o.filtered)m.odrzuconych++;l.push({ty:q.t,wieslaw:o.silent?'(milczy)':o.text,ocena:q.ocena??null})}
      }finally{app.close()}
      strony[w]=l
    }
    const zamiana=losuj();klucz[r.id]=zamiana?{L:WARIANTY[1],P:WARIANTY[0]}:{L:WARIANTY[0],P:WARIANTY[1]}
    pary.push({id:r.id,L:strony[klucz[r.id].L],P:strony[klucz[r.id].P]})
  }
  return {pary,klucz,pomiar,koszt}
}
export function arkusz(pary,live){
  const w=['# Ślepy odbiór rozmów',live?'Odpowiedzi żywego Claude Haiku. Dane zmyślone.':'**NA SUCHO: odpowiedzi symulatora. Nie oceniać jakości.**','Przy każdym punkcie oceny wpisz w `oceny.csv`: L, P albo = (bez różnicy). Nie otwieraj `klucz.json` przed końcem.','']
  const csv=['punkt;wybor;uwaga'];let nr=0
  for(const p of pary){w.push('## '+p.id);p.L.forEach((x,i)=>{w.push('**Rozmówca:** '+x.ty,'','- L: '+x.wieslaw,'- P: '+p.P[i].wieslaw,'');if(x.ocena){const k=p.id.slice(0,3)+'.'+(++nr);w.push('> Punkt '+k+': '+x.ocena,'');csv.push(k+';;')}})}
  return {md:w.join('\n')+'\n',csv:csv.join('\n')+'\n'}
}
if(import.meta.main){
  const kat=resolve(process.argv[2]??''),live=process.argv.includes('--live')
  if(!process.argv[2]||existsSync(kat))throw Error('Podaj nowy katalog wyników')
  const engine=live?haiku():symulator3;delete process.env.ANTHROPIC_API_KEY
  const {pary,klucz,pomiar,koszt}=await przebieg({engine}),a=arkusz(pary,live)
  mkdirSync(kat,{recursive:true});const zapisz=(n,t)=>writeFileSync(join(kat,n),t)
  zapisz('arkusz.md',a.md);zapisz('oceny.csv',a.csv);zapisz('klucz.json',JSON.stringify({przebieg:randomUUID(),live,klucz},null,1));zapisz('pomiar.json',JSON.stringify({live,model:engine.model,pomiar,koszt},null,1))
  console.log(live?'ŻYWY HAIKU':'NA SUCHO',kat,'koszt USD',koszt.toFixed(5))
}
