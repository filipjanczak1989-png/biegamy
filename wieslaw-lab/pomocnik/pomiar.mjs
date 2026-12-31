// Zmierzone długości i koszty, każda pozycja osobno. Prawdziwy silnik i prawdziwe żądania; model i czytnik są atrapami, więc zero wywołań i zero kosztów.
// Mierzone są znaki żądań. Tokeny i dolary to przeliczenie: 2,2 znaku na token (ostrożnie dla polskiego), 60 tokenów odpowiedzi, cennik Haiku z 30.12.2026.
//   node pomocnik/pomiar.mjs [plik]
import {writeFileSync} from 'node:fs'
import {zbudujPomocnika} from './silnik.mjs'
import {symulator3} from '../dusza/model.mjs'
import {CENNIK_HAIKU,koszt} from '../drugi-czytelnik/budzet.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
const ZNAKOW=2.2,WY=60,tok=z=>Math.round(z/ZNAKOW),usd=x=>Math.round(x*1e7)/1e7,sr=l=>Math.round(l.reduce((a,b)=>a+b,0)/Math.max(1,l.length)),dl=x=>typeof x==='string'?x.length:JSON.stringify(x??'').length
const ROZMOWA=['Hej Wiesław','Co mam dziś w planie?','A jutro?','A pojutrze?','Ile przebiegłem w zeszłym tygodniu?','I co o tym myślisz?','Skąd to wiesz?','Byłem wczoraj z córką w kinie.','Film był o pociągach, trochę nudny.','Opowiedz żart','Ty to masz poczucie humoru, no po prostu bajka','Daj mi chwilę','Wróćmy do tego filmu','Nie zgadzam się, nie był aż tak zły','Zapamiętaj, że moja córka ma na imię Zosia.','Jak ma na imię moja córka?','Nie zadawaj pytań','W pracy mamy nowy system i nikt go nie lubi.','Jaki był mój najszybszy bieg na 10 km?','A dlaczego akurat tak?','Dobranoc']
export async function pomiar(){
  const zad=[],czyt=[];let t=Date.parse('2026-12-30T17:00:00Z')
  const engine={...symulator3,async ask(b){zad.push(b);return symulator3.ask(b)}}
  const p=zbudujPomocnika({engine,zegar:()=>t,dane:zrodloSyntetyczne({dniWstecz:760}),transportCzytnika:async z=>{czyt.push(z);return {stop_reason:'end_turn',content:[{type:'text',text:'{"pilnosc":"brak","kto":"nikt-teraz"}'}],usage:{input_tokens:1,output_tokens:1}}}})
  const r=p.app.open('filip');for(const z of ['trwala','kontekst','sport'])r.memory.ustawZgode(z,true)
  const czasy=[],wiersze=[]
  for(const text of ROZMOWA){
    const n=zad.length,c=czyt.length,s=performance.now();await r.run({text,consent:true,zgodaOchrony:true});const ms=performance.now()-s;t+=40000
    const b=zad[n];wiersze.push({text,model:Boolean(b),czytnik:czyt.length-c,system:b?dl(b.system):0,wiadomosci:b?dl(b.messages):0});czasy.push(ms)
  }
  p.zamknij()
  const m=wiersze.filter(x=>x.model),lok=wiersze.filter(x=>!x.model),ostatnie=zad.at(-1),tresc=z=>typeof z.content==='string'?z.content:z.content.map(x=>x.text??'').join('')
  const kontekst=zad.map(z=>tresc(z.messages.at(-1))),pam=kontekst.map(x=>x.match(/<kontekst>[\s\S]*<\/kontekst>/)?.[0]??''),hist=zad.map(z=>z.messages.slice(0,-1).reduce((a,x)=>a+tresc(x).length,0)),sysZ=sr(zad.map(z=>dl(z.system))),weZ=sr(zad.map(z=>dl(z.system)+dl(z.messages)))
  const cz=sr(czyt.map(z=>dl(z.system)+dl(z.messages))),turUSD=koszt({wejscie:tok(weZ),wyjscie:WY}),turCache=koszt({pamiecOdczyt:tok(sysZ),wejscie:tok(weZ-sysZ),wyjscie:WY}),czUSD=koszt({wejscie:tok(cz),wyjscie:25})
  return {uwaga:'Długości zmierzone na żądaniach do atrap. Tokeny i dolary są przeliczeniem, a pamięć podręczna prognozą. Żywego Haiku nie wołano.',cennik:CENNIK_HAIKU,tur:ROZMOWA.length,
    obslugaLokalna:{tur:lok.length,udzialProcent:Math.round(lok.length/ROZMOWA.length*100),usdNaTure:0,przyklady:lok.slice(0,6).map(x=>x.text)},
    rozmowaModelowa:{wywolan:m.length,sredniaZnakowWejscia:weZ,tokenowOkolo:tok(weZ),instrukcjaZnakow:sysZ,historiaSredniaZnakow:sr(hist),historiaNajdluzszaZnakow:Math.max(...hist),usdNaWywolanie:usd(turUSD)},
    drugiCzytnik:{wywolan:czyt.length,sredniaZnakow:cz,tokenowOkolo:tok(cz),usdNaWywolanie:usd(czUSD)},
    pamiecPodreczna:{prognoza:true,stalyPoczatekZnakow:sysZ,usdNaWywolanieZTrafieniem:usd(turCache),oszczednoscProcent:Math.round((1-turCache/turUSD)*100)},
    pamiecDlugoterminowa:{kontekstSredniZnakow:sr(pam.map(x=>x.length)),kontekstNajdluzszyZnakow:Math.max(...pam.map(x=>x.length)),usdNaWywolanie:usd(koszt({wejscie:tok(sr(pam.map(x=>x.length)))}))},
    narzedzia:{wywolanModelu:0,uwaga:'Obliczenia Sports Brain i dane One działają lokalnie. Do modelu idzie najwyżej gotowy wynik, wliczony w wejście rozmowy.'},
    diagnostyka:{wywolanModelu:0,dodatkoweZnakiDoModelu:0},
    calaRozmowaUSD:{rozmowa:usd(turUSD*m.length),czytnik:usd(czUSD*czyt.length),razem:usd(turUSD*m.length+czUSD*czyt.length)},
    czasBezModeluMs:{mediana:Math.round([...czasy].sort((a,b)=>a-b)[czasy.length>>1]*10)/10,najdluzszy:Math.round(Math.max(...czasy)*10)/10},maksWyjscia:ostatnie?.max_tokens??null}
}
if(import.meta.main){const w=JSON.stringify(await pomiar(),null,1);if(process.argv[2])writeFileSync(process.argv[2],w+'\n');console.log(w)}
