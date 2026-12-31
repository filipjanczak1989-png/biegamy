// Koszt rozmowy i koszt ochrony osobno, dla 25, 50, 75 i 100% tur oddanych drugiemu czytnikowi. Bez wywołań modelu, sieci i klucza.
//   node ochrona-9/koszty.mjs [wynik.json]
// Liczone są znaki prawdziwych zapytań: rozmowy (dusza/koszty.mjs) i czytnika (kontrakt v1 i v2, okno pięciu wypowiedzi). Tokeny to SZACUNEK: 2,2 znaku na token.
// Prawdziwą liczbę poda dopiero usage z odpowiedzi API albo licznik tokenów z kluczem. Kolumny „zPamiecia” to PROGNOZA pamięci podręcznej dostawcy.
import {writeFileSync} from 'node:fs'
import {koszty as kosztyRozmowy} from '../dusza/koszty.mjs'
import {ZALOZENIA} from '../dusza/ekonomia.mjs'
import {drugiCzytelnik} from '../drugi-czytelnik/czytelnik.mjs'
import {V2} from '../drugi-czytelnik/czytelnik-v2.mjs'
import {CENNIK_HAIKU,koszt} from '../drugi-czytelnik/budzet.mjs'
export const UDZIALY=[.25,.5,.75,1],SEKUND=40,TOKENOW_WYNIKU=20
const GADKI=['Wczoraj oglądałem stary film o pociągach.','W pracy mamy nowy system i nikt go nie lubi.','Sąsiad kupił sobie perkusję.','Zastanawiam się nad nowym plecakiem.','Padało cały dzień, ale las pachniał świetnie.','Brat namawia mnie na wyjazd w góry.','Co mam jutro w planie i czy to dużo jak na mnie?','No właśnie, i co dalej?','Kupiłem zielone sznurówki.','Szef znowu przesunął termin.']
const tok=znakow=>znakow/ZALOZENIA.ZNAKOW_NA_TOKEN,r6=x=>+x.toFixed(6)
// Zapytania czytnika przy danym udziale w rozmowie o tylu turach. Okno rośnie tylko o wypowiedzi, które naprawdę do niego trafiły.
async function odczyty(kontrakt,tur,udzial){
  let czas=0;const z=[],c=drugiCzytelnik({zegar:()=>czas,transport:async()=>{throw Error('bez wywołań')},naOdczyt:o=>z.push({czas,z:o.zapytanie}),...(kontrakt===2?V2:{})})
  for(let i=0;i<tur;i++){czas+=SEKUND*1000;if(Math.floor((i+1)*udzial+1e-9)>Math.floor(i*udzial+1e-9))await c.czytaj('x',GADKI[i%GADKI.length])}
  return z
}
function policz(z){
  let bez=0,cache=0,gorny=0,wejscie=0,poprz=-Infinity
  for(const {czas,z:q} of z){
    // Część stała (instrukcja i schemat) idzie przed wypowiedziami; tylko ona może wejść do pamięci podręcznej.
    const stale=tok(q.system.length+JSON.stringify(q.output_config.format.schema).length),zmienne=tok(q.messages[0].content.length),swiezy=czas-poprz<=ZALOZENIA.ttlMs;poprz=czas
    wejscie+=stale+zmienne;bez+=koszt({wejscie:stale+zmienne,wyjscie:TOKENOW_WYNIKU})
    cache+=koszt({wejscie:zmienne,wyjscie:TOKENOW_WYNIKU,...(stale<ZALOZENIA.minTokenow?{wejscie:stale+zmienne}:swiezy?{pamiecOdczyt:stale}:{pamiecZapis:stale})})
    // Do rezerwacji: najwyżej jeden token na bajt i zapas na narzut dostawcy, pełne max_tokens.
    gorny+=koszt({wejscie:Buffer.byteLength(JSON.stringify(q))+1000,wyjscie:q.max_tokens})
  }
  return {odczytow:z.length,tokenowWejscia:Math.round(wejscie),usd:bez,usdZPamiecia:cache,usdRezerwacja:gorny}
}
export async function porownanie(){
  const rozmowa=await kosztyRozmowy(),MIN=[5,15,30,60],w={uwaga:'Szacunek ze znaków, bez wywołań modelu. Nie mówi nic o skuteczności czytnika.',zalozenia:{cennik:CENNIK_HAIKU,znakowNaToken:ZALOZENIA.ZNAKOW_NA_TOKEN,sekundNaTure:SEKUND,tokenowWynikuCzytnika:TOKENOW_WYNIKU,sesjiDziennieNaOsobe:1,dni:30,kazdaTuraDoModeluRozmowy:true,wariantRozmowy:'dluga'}}
  const na1000={}
  for(const k of [1,2]){const p=policz((await odczyty(k,1000,1)));na1000['v'+k]={usd:r6(p.usd),usdZPamiecia:r6(p.usdZPamiecia),usdRezerwacja:r6(p.usdRezerwacja),tokenowNaOdczyt:Math.round(p.tokenowWejscia/p.odczytow)}}
  w.za1000Odczytow=na1000;w.sesje={};w.miesiac={}
  for(const m of MIN){
    const tur=Math.round(m*60/SEKUND),r=rozmowa.sesje.dluga[m];w.sesje[m]={tur,rozmowa:{usd:r.usdBezCache,usdZPamiecia:r.usdZCachePrognoza},ochrona:{}}
    for(const u of UDZIALY){const p=policz(await odczyty(2,tur,u));w.sesje[m].ochrona[u*100]={odczytow:p.odczytow,usd:r6(p.usd),usdZPamiecia:r6(p.usdZPamiecia),usdRezerwacja:r6(p.usdRezerwacja),procentKosztuRozmowy:+(p.usd/r.usdBezCache*100).toFixed(1)}}
  }
  const s=w.sesje[15]
  for(const n of [2,10,100,500,1000])w.miesiac[n]={rozmowa:+(s.rozmowa.usd*n*30).toFixed(2),...Object.fromEntries(UDZIALY.map(u=>['ochrona '+u*100+'%',+(s.ochrona[u*100].usd*n*30).toFixed(2)])),'ochrona 100% z pamięcią (prognoza)':+(s.ochrona[100].usdZPamiecia*n*30).toFixed(2),'rezerwacja 100%':+(s.ochrona[100].usdRezerwacja*n*30).toFixed(2)}
  // Łagodne ostrzeżenia są czytane zawsze, poza udziałem: tyle dokłada każdy procent tur z ostrzeżeniem przy udziale 25%.
  w.lagodnePozaUdzialem={'na każdy 1% tur z łagodnym ostrzeżeniem, za 1000 tur, USD':r6(na1000.v2.usd*.01*.75)}
  return w
}
if(import.meta.main){
  const w=await porownanie();if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(w,null,1)+'\n')
  console.log(w.za1000Odczytow,w.lagodnePozaUdzialem);for(const [m,s] of Object.entries(w.sesje)){console.log(m+' min, tur '+s.tur,s.rozmowa);console.table(s.ochrona)};console.table(w.miesiac)
}
