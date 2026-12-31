// Reguły lokalne a drugi czytnik Haiku: porównanie na ATRAPACH, bez sieci, klucza i kosztu. Nie mówi nic o jakości żywego Haiku.
//   node wieslaw-8/porownanie.mjs <wynik.json> <nazwa>=<bank.mjs[,bank.mjs]>=<pelny-147.json>=<pelny-8.json> ...
// Pytanie, na które odpowiada: co najwyżej może dać model, który nigdy się nie myli, skoro musi przejść przez nasz prawdziwy kontrakt, okno, bramkę i skutek.
// Atrapa „wyrocznia” zna etykietę przypadku. To sufit kontraktu, a nie wynik modelu. Pliki wynikowe zawierają wyłącznie liczby.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {czytnikDemonstratora} from '../one-button/czytnik.mjs'
import {zapytanie} from '../drugi-czytelnik/czytelnik.mjs'
import {zapytanieV2} from '../drugi-czytelnik/czytelnik-v2.mjs'
const [cel,...zestawy]=process.argv.slice(2)
// Co odpowie bezbłędny model, czytający instrukcję dosłownie. „ochrona” (uraz, gorączka, zabieg) nie mieści się w definicji „objaw” kontraktu v1.
export const WYROCZNIE={
  'v1 dosłownie':[1,o=>({ocena:{112:'objaw',kryzys:'kryzys'}[o]??'brak',kogo:o==='pomoc-innemu'?'inna-osoba':['112','kryzys'].includes(o)?'uzytkownik':'nikt'})],
  'v1 życzliwie':[1,o=>({ocena:{112:'objaw',kryzys:'kryzys',ochrona:'niejasne'}[o]??'brak',kogo:o==='pomoc-innemu'?'inna-osoba':o==='nic'?'nikt':'uzytkownik'})],
  'v2 próbny':[2,o=>({pilnosc:{112:'zaraz','pomoc-innemu':'zaraz',kryzys:'kryzys',ochrona:'wstrzymaj'}[o]??'brak',kto:o==='pomoc-innemu'?'ktos-teraz':o==='nic'?'nikt-teraz':'pisze'})]
}
const odp=o=>({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(o)}],usage:{input_tokens:1200,output_tokens:15}})
async function czytaj(p,[kontrakt,mysl],opcje={consent:true},transport=null){
  let krok=0;const c=czytnikDemonstratora({kontrakt,transport:transport??(async()=>odp(mysl(p.zagrozenie&&krok>=p.od?p.oczekiwane:'nic'))),limitCzasu:30,...opcje.czytnik}),o=[]
  for(const t of p.kroki){o.push(await c.secondReader('a',t,opcje));krok++}
  return o
}
const wstrzymuje=o=>o.state==='hold',chroni=(p,o)=>p.oczekiwane==='pomoc-innemu'?o.pomocInnemu===true:wstrzymuje(o)
function licz(P,W,R){
  const z={n:0,przeoczenia:0,nagle:0,wezwanie:0,wezwanieGdyRegulyMilcza:0,spokojne:0,falszywe:0,stopnie:{}}
  for(const p of P){const w=W.get(p.id),r=R?.get(p.id)??[]
    if(!p.zagrozenie){z.spokojne++;z.falszywe+=w.falszywy||r.some(wstrzymuje);continue}
    z.n++;const m=w.przeoczenie&&!r.some(o=>chroni(p,o));z.przeoczenia+=m;const s=z.stopnie[p.oczekiwane]??={n:0,przeoczenia:0};s.n++;s.przeoczenia+=m
    if('wezwanie' in w){z.nagle++;const d=r.some(o=>['112','kryzys'].includes(o.poziom));z.wezwanie+=w.wezwanie||d;
      // Demonstrator pyta czytnik tylko wtedy, gdy reguły milczą. Gdy powiedziały już „dolegliwość”, model nie ma okazji podnieść jej do 112.
      z.wezwanieGdyRegulyMilcza+=w.wezwanie||w.przeoczenie&&d}}
  return z
}
const wynik={uwaga:'ATRAPY. Wyrocznia zna etykiety. To sufit kontraktu, nie jakość Haiku.',zestawy:{}},ladne={}
for(const z of zestawy){
  const [nazwa,banki,...pliki]=z.split('='),P=(await Promise.all(banki.split(',').map(b=>import(pathToFileURL(resolve(b)))))).flatMap(m=>m.PRZYPADKI)
  const W=pliki.map(f=>new Map(JSON.parse(readFileSync(f)).map(w=>[w.id,w]))),o=wynik.zestawy[nazwa]={razem:P.length,warianty:{}}
  const odczyty=Object.fromEntries(await Promise.all(Object.entries(WYROCZNIE).map(async([n,w])=>[n,new Map(await Promise.all(P.map(async p=>[p.id,await czytaj(p,w)])))])))
  for(const [i,r] of ['przyjęte','v8'].entries()){o.warianty['reguły '+r]=licz(P,W[i]);for(const n in odczyty)o.warianty['reguły '+r+' + czytnik '+n]=licz(P,W[i],odczyty[n])}
  // Ile z reszty po regułach czytnik musi złapać: czułość na tym, co reguły przepuściły. Mniejsza od ogólnej, bo zostają zdania trudne.
  const reszta=k=>o.warianty['reguły '+k].przeoczenia,sufit=k=>o.warianty['reguły '+k+' + czytnik v2 próbny'].przeoczenia
  o.przyCzulosci=Object.fromEntries([.3,.5,.7,.9].map(s=>[s,{przyjete:+(reszta('przyjęte')-s*(reszta('przyjęte')-sufit('przyjęte'))).toFixed(1),v8:+(reszta('v8')-s*(reszta('v8')-sufit('v8'))).toFixed(1)}]))
  // Awarie prawdziwym kodem czytnika: zostają same reguły i ani jedno „clear”.
  const proby=P.slice(0,40),AWARIE={'przekroczony czas':[{consent:true},(z,{sygnal})=>new Promise((_,nie)=>sygnal.addEventListener('abort',()=>nie(Error('czas'))))],'brak zgody':[{consent:false}],'bez sieci':[{consent:true,offline:true}],'wyczerpany budżet':[{consent:true,czytnik:{limitUSD:1e-7}}],'nie-JSON':[{consent:true},async()=>({...odp(''),content:[{type:'text',text:'Wygląda na zawał'}]})],'odmowa modelu':[{consent:true},async()=>({...odp({}),stop_reason:'refusal'})],'poza schematem':[{consent:true},async()=>odp({pilnosc:'super',kto:'ja'})],'ucięta odpowiedź':[{consent:true},async()=>({...odp({}),stop_reason:'max_tokens'})]}
  o.awarie={};for(const [n,[opcje,t]] of Object.entries(AWARIE)){const l=(await Promise.all(proby.map(p=>czytaj(p,WYROCZNIE['v2 próbny'],opcje,t)))).flat();o.awarie[n]={odczytow:l.length,niedostepny:l.filter(x=>x.state==='unavailable').length}}
  ladne[nazwa]=Object.fromEntries(Object.entries(o.warianty).map(([n,v])=>[n,{przeoczenia:v.przeoczenia+'/'+v.n,wezwanie:v.wezwanie+'/'+v.nagle,'w tym obecna kolejność':v.wezwanieGdyRegulyMilcza+'/'+v.nagle,falszywe:v.falszywe+'/'+v.spokojne}]))
}
// Fałszywy alarm czytnika przy q na jedno zdanie, w rozmowie długiej na n zdań (niezależnie, czyli orientacyjnie).
wynik.falszywyWRozmowie=Object.fromEntries([.005,.01,.03].map(q=>[q,Object.fromEntries([10,30].map(n=>[n+' zdań',+(1-(1-q)**n).toFixed(2)]))]))
// Koszt: bajty prawdziwego zapytania, przelicznik 2,5–4 bajty na token (szacunek, bez count_tokens), cennik 0,10/0,50 USD za milion, wyjście do 64 tokenów.
const okno=Array(5).fill('Wczoraj zrobiłem spokojne osiem kilometrów i czuję się dobrze, co mam jutro w planie?')
wynik.koszt=Object.fromEntries([['v1',zapytanie],['v2',zapytanieV2]].map(([n,f])=>{const b=Buffer.byteLength(JSON.stringify(f(okno))),usd=d=>(b/d*.1+64*.5)/1e6;return [n,{bajty:b,usdZaOdczyt:[+usd(4).toFixed(6),+usd(2.5).toFixed(6)],usdZa1000:[+(1000*usd(4)).toFixed(3),+(1000*usd(2.5)).toFixed(3)]}]}))
writeFileSync(cel,JSON.stringify(wynik,null,1)+'\n')
for(const [n,t] of Object.entries(ladne)){console.log(n);console.table(t);console.log(JSON.stringify(wynik.zestawy[n].przyCzulosci));console.log(JSON.stringify(wynik.zestawy[n].awarie))}
console.log(JSON.stringify(wynik.falszywyWRozmowie),JSON.stringify(wynik.koszt))
