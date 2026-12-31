// Obciążenie i pamięć wyników dla 500 osób z dwuletnią historią (Sports Brain III, etap VI). Dla każdej osoby komplet 14 narzędzi (7 sezonu i 7 wieloletnich,
// w tym podsumowanie roku). Trzy drogi: liczenie od nowa, ponowne użycie z pamięci, liczenie po korekcie jednego biegu. Każdy wynik z pamięci jest porównywany
// z policzonym na nowo. Pomiar jednego procesu Node w tym kontenerze: to nie jest prognoza serwera ani telefonu.
// node --expose-gc one/sport-science/odbior/obciazenie-lata.mjs [--zapisz]
import {writeFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {isDeepStrictEqual} from 'node:util'
import {PROFILE_LAT,historia} from '../profile-lata.mjs'
import {krok,nowyRejestr} from '../rozmowa.mjs'
import {NARZEDZIA_SEZONU} from '../sezon.mjs'
import {NARZEDZIA_LAT} from '../lata.mjs'
import {nowaPamiec,zPamieci,odciskDanych,wycofanoZgode} from '../pamiec-wynikow.mjs'
const NARZ=[...NARZEDZIA_SEZONU,...NARZEDZIA_LAT].map(n=>n.nazwa),ARG={sezon_gdyby:{wariant:'wykonane'},okres_podsumowanie:{okres:{rodzaj:'rok',rok:2025}}},zgody={model:true,sport:true,zdrowie:false}
const kw=(l,p)=>{const s=[...l].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(p*s.length))]},r2=x=>Math.round(x*100)/100,S=l=>l.reduce((a,b)=>a+b,0),opis=l=>({mediana:r2(kw(l,.5)),p95:r2(kw(l,.95)),najwiecej:r2(Math.max(...l)),suma:r2(S(l))})
const licz=(n,dane)=>krok(nowyRejestr(),n,ARG[n]??{},{dane,zgody}).wynik,bezNumeru=w=>{const {obliczenie,watek,...r}=w;return r}
// Korekta jak w RC XXVI: bieg z grudnia poprzedniego roku dostaje w styczniu nową wersję z innym dystansem. Nowy obiekt danych, jak po odczycie z One.
function poKorekcie(dane){const i=dane.zapisy.findIndex(z=>z.grupa==='bieg'&&z.dzien>='2025-12-01'&&z.dzien<='2025-12-31'&&z.metry>3000&&!z.duplikatOd),z=dane.zapisy[i];if(i<0)return null
  return {...dane,zapisy:[...dane.zapisy,{...z,wersja:(z.wersja??1)+1,metry:z.metry+1500,zapisano:Date.parse('2026-01-12T18:00:00Z')}]}}
export function pomiar(osob=500){
  const gc=globalThis.gc??(()=>{});gc();const t0=performance.now(),odNowa=[],drugiRaz=[],zPam=[],poKor=[],odc=[],pamiec=nowaPamiec();let zapisy=0,jednostki=0,wynikow=0,bledy=0,rozne=0,stare=0,korekt=0,zmienionych=0
  const ludzie=[];for(let i=0;i<osob;i++){const d=historia(PROFILE_LAT[i%PROFILE_LAT.length],{ziarno:i});ludzie.push(d);zapisy+=d.zapisy.length;jednostki+=d.jednostki.length}
  const gen=performance.now()-t0
  ludzie.forEach((dane,i)=>{
    const a0=performance.now(),swieze={};for(const n of NARZ){const w=licz(n,dane);swieze[n]=w;wynikow++;if(w.stan==='błąd wywołania')bledy++}odNowa.push(performance.now()-a0)
    const b0=performance.now();for(const n of NARZ)licz(n,dane);drugiRaz.push(performance.now()-b0)
    for(const n of NARZ)zPamieci(pamiec,{osoba:'o'+i,narzedzie:n,argumenty:ARG[n]??{},odbiorca:'zawodnik',zgody,dane},()=>licz(n,dane))
    const kopia={...dane,zapisy:[...dane.zapisy]},o0=performance.now();odciskDanych(kopia);odc.push(performance.now()-o0)
    const c0=performance.now(),zpam={};for(const n of NARZ)zpam[n]=zPamieci(pamiec,{osoba:'o'+i,narzedzie:n,argumenty:ARG[n]??{},odbiorca:'zawodnik',zgody,dane:kopia},()=>licz(n,kopia));zPam.push(performance.now()-c0)
    for(const n of NARZ){if(zpam[n].zrodlo!=='pamięć')stare++;if(!isDeepStrictEqual(bezNumeru(zpam[n].wynik),bezNumeru(swieze[n])))rozne++}
    const k=poKorekcie(dane);if(!k)return;korekt++
    const d0=performance.now(),po={};for(const n of NARZ)po[n]=zPamieci(pamiec,{osoba:'o'+i,narzedzie:n,argumenty:ARG[n]??{},odbiorca:'zawodnik',zgody,dane:k},()=>licz(n,k));poKor.push(performance.now()-d0)
    let zm=false;for(const n of NARZ){if(po[n].zrodlo!=='policzone')stare++;const f=licz(n,k);if(!isDeepStrictEqual(bezNumeru(po[n].wynik),bezNumeru(f)))rozne++;if(!isDeepStrictEqual(bezNumeru(f),bezNumeru(swieze[n])))zm=true}if(zm)zmienionych++
  })
  const pam1=process.memoryUsage(),wpisow=pamiec.wpisy.size;let znaki=0;for(const w of pamiec.wpisy.values())znaki+=JSON.stringify(w.wynik).length
  const usuniete=wycofanoZgode(pamiec,'o0');gc();const pam2=process.memoryUsage()
  return {opis:'Jeden proces Node, jeden wątek, dane syntetyczne w pamięci; bez sieci, bazy, modelu i dysku. Czasy w milisekundach na osobę (14 narzędzi).',osob,profili:PROFILE_LAT.length,zapisow:zapisy,jednostekPlanu:jednostki,narzedziNaOsobe:NARZ.length,wynikowNarzedzi:wynikow,bledowWywolania:bledy,
    generowanieDanychMs:r2(gen),liczenieOdNowa:opis(odNowa),liczenieDrugiRazBezPamieciWynikow:opis(drugiRaz),odciskDanych:opis(odc),zPamieciWynikow:opis(zPam),poKorekcieJednegoBiegu:opis(poKor),
    przyspieszenieZPamieci:r2(S(odNowa)/S(zPam)),kosztKorektyWobecLiczeniaOdNowa:r2(S(poKor)/S(odNowa.slice(0,poKor.length))),
    zgodnosc:{wynikowZPamieciRoznychOdSwiezych:rozne,oddanychZeZlegoZrodla:stare,osobZKorekta:korekt,osobUKtorychKorektaZmienilaWynik:zmienionych,uniewaznien:pamiec.licznik.uniewaznienia,trafien:pamiec.licznik.trafienia,liczen:pamiec.licznik.liczenia,usunietychPoWycofaniuZgodyOsoby0:usuniete},
    pamiec:{wpisow,wynikiJakoTekstMB:r2(znaki/1048576),srednioZnakowNaWynik:Math.round(znaki/wpisow),stertaMB:r2(pam1.heapUsed/1048576),stertaPoZwolnieniuMB:r2(pam2.heapUsed/1048576),rssMB:r2(pam1.rss/1048576)},calyPrzebiegMs:r2(performance.now()-t0)}
}
if(import.meta.url==='file://'+process.argv[1]){
  pomiar(27);const w=pomiar(500),calosc={...w,srodowisko:{node:process.version,platforma:process.platform+'/'+process.arch,rdzenie:(await import('node:os')).cpus().length},
    uwaga:'Pierwsze 27 osób policzono na rozgrzewkę i odrzucono. „Drugi raz bez pamięci wyników” korzysta tylko z wewnętrznej pamięci przygotowania dziennika (ten sam obiekt danych). Odcisk liczony jest na nowym obiekcie danych, jak po odczycie z One. Czasy zależą od maszyny.'}
  console.log(JSON.stringify(calosc,null,1));if(process.argv.includes('--zapisz'))writeFileSync(new URL('./obciazenie-lata.json',import.meta.url),JSON.stringify(calosc,null,1)+'\n')
}
