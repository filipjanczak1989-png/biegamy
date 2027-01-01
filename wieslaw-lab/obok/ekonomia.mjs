// ETAP VI: koszt miesiąca dla 2, 10, 100, 500 i 1000 osób, każda pozycja osobno. Długości zmierzone na żądaniach do atrap (../pomocnik/pomiar.mjs), zero wywołań dostawcy.
// Założenia są jawne i do zmiany w jednym miejscu. Żywe zużycie pokaże dopiero autoryzowany odbiór Haiku.
//   node obok/ekonomia.mjs [plik]
import {writeFileSync} from 'node:fs'
import {pomiar} from '../pomocnik/pomiar.mjs'
import {koszt,CENNIK_HAIKU} from '../drugi-czytelnik/budzet.mjs'
export const ZALOZENIA=Object.freeze({
  znakowNaToken:2.2,tokenowOdpowiedzi:60,tokenowCzytnika:25,turWRozmowie:12,
  // Wypowiedzi miesięcznie i udział osób. Nie pochodzi z pomiaru: nikt jeszcze nie używa Wiesława na żywo.
  osoby:[['mało',60,.5],['zwykle',300,.35],['dużo',1200,.15]],
  // Udział tur, które idą do modelu: 180 z 259 w niezależnych rozmowach z tego etapu.
  udzialModelu:180/259,
  // Nieudane wywołania: policzone w całości i powtórzone przez człowieka.
  bledy:.03,
  // Trafienie w pamięć podręczną: wszystkie tury rozmowy poza pierwszą, która płaci stawkę zapisu. Przerwa dłuższa niż 5 minut zeruje trafienie, stąd zapas.
  trafienia:.75})
export async function ekonomia(z=ZALOZENIA){
  const m=await pomiar(),tok=x=>x/z.znakowNaToken,r=m.rozmowaModelowa,stala=tok(r.instrukcjaZnakow),hist=tok(r.historiaSredniaZnakow),histMax=tok(r.historiaNajdluzszaZnakow),pam=tok(m.pamiecDlugoterminowa.kontekstSredniZnakow),pamMax=tok(m.pamiecDlugoterminowa.kontekstNajdluzszyZnakow),reszta=Math.max(0,tok(r.sredniaZnakowWejscia)-stala-hist-pam)
  const tur=z.osoby.reduce((a,[,n,u])=>a+n*u,0),model=tur*z.udzialModelu,wy=koszt({wyjscie:z.tokenowOdpowiedzi}),cz=koszt({wejscie:tok(m.drugiCzytnik.sredniaZnakow),wyjscie:z.tokenowCzytnika})
  const instr=koszt({wejscie:stala}),instrC=z.trafienia*koszt({pamiecOdczyt:stala})+(1-z.trafienia)*koszt({pamiecZapis:stala}),we=x=>koszt({wejscie:x})
  // Jedna osoba na miesiąc, pozycja po pozycji.
  const poz=(instrukcja,h,p)=>{const o={model:model*(instrukcja+we(reszta)+wy),historia:model*we(h),pamiec:model*we(p),drugiCzytnik:tur*cz,narzedzia:0};o.bledy=z.bledy*(o.model+o.historia+o.pamiec+o.drugiCzytnik);o.razem=Object.values(o).reduce((a,b)=>a+b,0);return o}
  const w={lokalny:{model:0,historia:0,pamiec:0,drugiCzytnik:0,narzedzia:0,bledy:0,razem:0},'hybrydowy, bez pamięci podręcznej':poz(instr,hist,pam),'hybrydowy, z pamięcią podręczną':poz(instrC,hist,pam),'hybrydowy z pamięcią podręczną, długa historia i pełna pamięć':poz(instrC,histMax,pamMax)}
  const zaokr=x=>Math.round(x*1e4)/1e4
  return {uwaga:'Prognoza. Długości zmierzone na atrapach, zużycie osób założone, Haiku nie wołano.',cennik:CENNIK_HAIKU,zalozenia:z,turNaOsobeMiesiecznie:tur,tokenyWejscia:{instrukcja:Math.round(stala),historia:Math.round(hist),pamiec:Math.round(pam),reszta:Math.round(reszta)},
    naOsobe:Object.fromEntries(Object.entries(w).map(([n,o])=>[n,Object.fromEntries(Object.entries(o).map(([k,v])=>[k,zaokr(v)]))])),
    miesiac:Object.fromEntries(Object.entries(w).map(([n,o])=>[n,Object.fromEntries([2,10,100,500,1000].map(k=>[k,Math.round(o.razem*k*100)/100]))]))}
}
if(import.meta.main){const w=JSON.stringify(await ekonomia(),null,1);if(process.argv[2])writeFileSync(process.argv[2],w+'\n');console.log(w)}
