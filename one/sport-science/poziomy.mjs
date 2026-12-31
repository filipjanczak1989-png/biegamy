// Kontrakt odpowiedzi sportowych w trzech poziomach (Sports Brain II). Ten sam wynik narzędzia, trzy długości:
// krótka do słuchania w biegu (jedno zdanie, najwyżej dwie liczby, bez znaków, których nie da się powiedzieć), normalna do rozmowy,
// szczegółowa dla trenera (każda liczba z wartością dokładną, źródłem, podstawą, niepewnością i metodą).
// Moduł nie jest głosem ani osobowością Wiesława: układa szkielet treści, a styl należy do Cloud III. Każda liczba w tekście ma ślad:
// pochodzi z pola zapis liczby narzędzia, z jej przedziału albo z założenia narzędzia. sprawdzSlad to potwierdza i tak samo sprawdza wypowiedź modelu.
import {wybierzTwierdzenia} from './lata.mjs'
import {metodyDla} from './metody.mjs'
import {czytelny} from './jednostki.mjs'
export const KONTRAKT_ODPOWIEDZI='biegamy-odpowiedz-sportowa-v1'
export const POZIOMY={krotka:{nazwa:'krótka, do słuchania w biegu',liczb:2,znakow:160,zastrzezen:1},normalna:{nazwa:'normalna, do rozmowy',liczb:5,znakow:520,zastrzezen:2},szczegolowa:{nazwa:'szczegółowa, dla trenera',liczb:Infinity,znakow:Infinity,zastrzezen:Infinity}}
// Liczby główne funkcji, w kolejności ważności. Nazwa z gwiazdką pasuje do początku nazwy.
export const GLOWNE={tempo:['tempo','prędkość'],czas:['czas','tempo'],dystans:['dystans','dystans w milach'],przelicz:['tempo','dystans','prędkość','tempo na milę','dystans w milach','czas okrążenia 400 m'],miedzyczasy:['czas końcowy','tempo średnie','liczba odcinków'],
  okrazenia:['liczba okrążeń','czas okrążenia','tempo'],na_stadionie:['liczba okrążeń','czas okrążenia','tempo'],interwaly_plan:['czas całego treningu','czas odcinków','czas przerw','dystans odcinków','liczba powtórzeń'],prognoza:['prognoza*'],
  plan_wykonanie:['realizacja jednostek','realizacja dystansu','jednostki wykonane','jednostki niewykonane','dystans wykonany'],plan_trenera:['realizacja jednostek','realizacja dystansu','jednostki wykonane','jednostki niewykonane','dystans wykonany'],
  statystyki:['dystans','biegi','tempo całkowite','tempo w ruchu','czas całkowity'],rekordy:['rekord*'],obciazenie:['obciążenie z 7 dni','7 dni wobec średniej 4 tygodni','świeżość','monotonia (7 dni)'],tempo_treningu:['tempo całkowite','tempo w ruchu','postoje'],
  porownaj:['różnica tempa','różnica czasu','tempo: a','tempo: b'],przewyzszenia:['dystans równoważny po płaskim','przewyższenie na kilometr','tempo równoważne po płaskim','średnie nachylenie'],ocena_wykonania:['realizacja','różnica','plan','wykonano'],
  wyjasnij_jednostke:['plan: dystans','jednostki biegowe w tygodniu','udział w planie tygodnia','dni od poprzedniej jednostki'],dlaczego:['plan: dystans','jednostki biegowe w tygodniu','udział w planie tygodnia','dni od poprzedniej jednostki','7 dni wobec średniej 4 tygodni'],
  sprawdz_spojnosc:['różnica tempa','tempo z dystansu i czasu','tempo podane'],na_kilometr:['tempo','tempo na milę','czas okrążenia 400 m'],do_celu:['różnica tempa','różnica czasu','tempo na cel','tempo teraz','różnica na okrążeniu 400 m'],
  sezon_przeglad:['dystans','średnio na tydzień','tygodnie z biegiem','najdłuższa przerwa','trend tygodniowego dystansu','zmiana tempa biegów spokojnych na 4 tygodnie','zmienność tygodni'],sezon_przygotowania:['różnica: dystans','różnica: najdłuższy bieg','przygotowanie: dystans','poprzednie przygotowanie: dystans','różnica: tygodnie bez biegu','przygotowanie: ostatnie dwa tygodnie wobec szczytu'],
  sezon_starty:['różnica czasu','różnica tempa','wcześniejszy start: temperatura','późniejszy start: temperatura','wcześniejszy start: podejścia na kilometr','późniejszy start: podejścia na kilometr'],sezon_odchylenia:['realizacja jednostek','niewykonane','odchylenia: brak przyczyny w danych','odchylenia: zgłoszona niedostępność w tym dniu','niewykonane w przerwie w bieganiu dłuższej niż 14 dni','realizacja dystansu'],
  sezon_zmiana:['zmiana: dystans na tydzień','zmiana: biegi na tydzień','zmiana: tempo biegów spokojnych','zmiana: najdłuższy bieg','zmiana: realizacja jednostek planu'],sezon_gdyby:['realizacja dystansu, gdyby je wykonano','realizacja dystansu teraz','dystans na tydzień przy podanej liczbie biegów','różnica na tydzień','dystans, gdyby je wykonano'],sezon_dane:['zapisy wykluczone','zapisy biegów','biegi z pomiarem: czas ruchu','biegi z pomiarem: tętno','biegi z pomiarem: przewyższenia'],
  okres_podsumowanie:['dystans','biegi','czas biegu','dni z biegiem','zmiana dystansu po zamknięciu okresu','najdłuższy bieg'],lata_porownanie:['różnica: dystans','teraz: dystans','wcześniej: dystans','różnica: biegi','różnica: najlepszy start*','różnica: tygodnie z biegiem'],
  lata_regularnosc:['zmiana: udział tygodni z biegiem','teraz: udział tygodni z biegiem','wcześniej: udział tygodni z biegiem','zmiana: najdłuższa przerwa','zmiana: biegi na tydzień'],lata_strata:['największy niedobór wobec planu','najsłabszy miesiąc wobec typowego','najdłuższa przerwa','dni w przerwach dłuższych niż 14 dni','typowy miesiąc: dystans'],
  lata_wolniej:['zmiana tempa biegów spokojnych','teraz: tempo biegów spokojnych','wcześniej: tempo biegów spokojnych','zmiana wobec roku wcześniej','teraz: temperatura biegów','wcześniej: temperatura biegów'],lata_rekord:['start: czas','różnica wobec poprzedniego najlepszego','poprzedni najlepszy start*','różnica wobec najlepszego na tej trasie','start: dystans zmierzony'],
  lata_postep:['różnica: najlepszy start*','zmiana tempa biegów spokojnych','zmiana tętna biegów spokojnych','zmiana dystansu','ostatnie 365 dni: dystans'],
  porownaj_start:['różnica czasu','różnica tempa','ostatni start: czas','wynik: czas','poprzedni start: czas'],interwaly_wykonanie:[]}
const DO_SLUCHANIA=[[/ s\/km/g,' sekundy na kilometr'],[/ m\/km/g,' metra na kilometr'],[/\/km/g,' na kilometr'],[/\/milę/g,' na milę'],[/ km\/h/g,' kilometra na godzinę'],[/ mph/g,' mili na godzinę'],[/ m\/h/g,' metra na godzinę'],[/ m\/s/g,' metra na sekundę'],[/%/g,' procent'],[/ pkt\/dzień/g,' punktu dziennie'],[/ pkt\/min/g,' punktu na minutę'],[/ pkt/g,' punktów'],[/ szt\./g,''],[/−/g,'minus '],[/\+/g,'plus '],[/ ×/g,' razy'],[/ – /g,' do ']]
export const doSluchania=z=>DO_SLUCHANIA.reduce((s,[a,b])=>s.replace(a,b),String(z))
const wybierz=(wynik,ile)=>{
  const jest=(wynik.liczby??[]),wz=GLOWNE[wynik.funkcja]??[],l=[]
  for(const n of wz)for(const x of jest)if((n.endsWith('*')?x.nazwa.startsWith(n.slice(0,-1)):x.nazwa===n)&&!l.includes(x))l.push(x)
  for(const x of jest)if(!l.includes(x))l.push(x)
  return (Number.isFinite(ile)?[...l.filter(x=>x.wartosc!==null),...l.filter(x=>x.wartosc===null)]:l).slice(0,ile)
}
const szacunek=l=>l.niepewnosc?.stan==='przedział'||/umow/.test(l.niepewnosc?.opis??'')||l.nazwa.startsWith('prognoza')
const zapisLiczby=(l,mowa)=>{const z=l.wartosc===null?null:l.niepewnosc?.stan==='przedział'?'od '+l.niepewnosc.zapis.replace(' – ',' do '):l.zapis;return z===null?null:mowa?doSluchania(z):z}
const zdanie=s=>{const t=String(s).trim();return t?t[0].toUpperCase()+t.slice(1)+(/[.?!…]$/.test(t)?'':'.'):''}
const pierwsze=(s,n)=>{const t=String(s);if(t.length<=n)return t;const k=t.slice(0,n).lastIndexOf(' ');return t.slice(0,k>40?k:n).replace(/[,;:]$/,'')+'…'}
export function odpowiedzSportowa(wynik,{poziom='normalna',obliczenie=wynik?.obliczenie??null}={}){
  const P=POZIOMY[poziom];if(!P)throw new Error('poziom: krotka, normalna albo szczegolowa')
  const baza={kontrakt:KONTRAKT_ODPOWIEDZI,poziom,funkcja:wynik.funkcja,stan:wynik.stan,obliczenie}
  const zrodla=l=>l.map((x,i)=>({nr:i+1,nazwa:x.nazwa,zapis:x.zapis,wartosc:x.wartosc,jednostka:x.jednostka,zrodlo:x.zrodlo??null,podstawa:x.podstawa??null,niepewnosc:x.niepewnosc?.stan??'brak',...(x.niepewnosc?.zapis?{przedzial:x.niepewnosc.zapis}:{}),...(x.okres?{okres:x.okres}:{}),obliczenie}))
  if(!['policzone','czesciowe','sprzeczne'].includes(wynik.stan)){
    const q=wynik.pytanie,opis=q?.opis??'nie ma liczby',pyt=wynik.stan==='dopytaj'
    const tekst=poziom==='krotka'?zdanie(pierwsze(pyt?opis:'Nie podam liczby: '+opis,P.znakow-2)):
      zdanie((pyt?'Potrzebne doprecyzowanie: ':wynik.stan==='odmowa'?'Nie podam tej liczby: ':wynik.stan==='brak danych'?'Brak danych: ':'Nie da się policzyć: ')+opis)+(poziom==='szczegolowa'&&q?.propozycje?' Możliwe odpowiedzi: '+q.propozycje.map(p=>typeof p==='string'?p:p.znaczenie).join('; ')+'.':'')
        +(poziom!=='krotka'&&q?.przyklady?.length?' Przykłady (nie są odpowiedzią osoby): '+q.przyklady.map(p=>p.zmiana+' daje '+p.liczby.slice(0,2).map(l=>l.zapis).join(', ')).join('; ')+'.':'')
    return {...baza,tekst,liczby:[],przyklady:q?.przyklady??[],zastrzezenia:[],pytanie:q??null}
  }
  const l=wybierz(wynik,P.liczb),mowa=poziom==='krotka',zas=[...(wynik.nieWiadomo??[]),...(wynik.uwagi??[]),...(wynik.zalozenia??[])]
  if(poziom==='szczegolowa'){
    const linie=l.map(x=>'• '+x.nazwa+': '+(x.wartosc===null?'brak ('+(x.niepewnosc?.opis??'brak pomiaru')+')':zapisLiczby(x,false)+(x.niepewnosc?.stan==='zaokrąglenie'||x.niepewnosc?.stan==='przedział'?' [wartość '+String(x.wartosc).replace('.',',')+' '+x.jednostka+']':''))
      +(x.zrodlo?'; źródło: '+x.zrodlo:'')+(x.podstawa?'; podstawa: '+x.podstawa:'')+(x.okres?.od?'; okres: '+x.okres.od+' – '+x.okres.do:'')+(x.niepewnosc&&!['brak','zaokrąglenie','brak liczby'].includes(x.niepewnosc.stan)?'; niepewność: '+x.niepewnosc.stan+(x.niepewnosc.opis?' ('+x.niepewnosc.opis+')':''):''))
    const met=metodyDla(wynik.funkcja)
    return {...baza,tekst:[(obliczenie?'Obliczenie '+obliczenie+', ':'')+'funkcja '+wynik.funkcja+', stan: '+wynik.stan+(wynik.odniesienie?', liczone od obliczenia '+wynik.odniesienie.obliczenie:'')+'.',...linie,...(wynik.werdykt?['Wynik narzędzia: '+wynik.werdykt+'.']:[]),...(wynik.twierdzenia?.length?wynik.twierdzenia.map(t=>({fakt:'Fakt',obliczenie:'Obliczenie',hipoteza:'Hipoteza',brak:'Brak informacji'})[t.rodzaj]+': '+t.tresc+'.'):wynik.nieWiadomo?.length?['Nie wiadomo: '+wynik.nieWiadomo.join('; ')+'.']:[]),...(wynik.uwagi?.length?['Uwagi: '+wynik.uwagi.join('; ')+'.']:[]),
      ...(wynik.zalozenia?.length?['Założenia: '+wynik.zalozenia.join('; ')+'.']:[]),...met.map(m=>'Metoda „'+m.nazwa+'”: '+m.wzor+'. Zakres: '+m.zakres+'. Ograniczenia: '+m.ograniczenia.join('; ')+'. Źródła: '+m.zrodla.map(z=>z.opis+' ['+z.pewnosc+']').join(' | ')+'.')].join('\n'),
      liczby:zrodla(l),zastrzezenia:zas,metody:met.map(m=>m.id),pytanie:wynik.pytanie??null,...(wynik.twierdzenia?{twierdzenia:wynik.twierdzenia}:{})}
  }
  const czesci=l.filter(x=>x.wartosc!==null).map(x=>x.nazwa+(mowa?' ':': ')+zapisLiczby(x,mowa)),braki=l.filter(x=>x.wartosc===null)
  const tw=wynik.twierdzenia?.length?wybierzTwierdzenia(wynik.twierdzenia.filter(t=>t.rodzaj!=='obliczenie'||wynik.twierdzenia.indexOf(t)>0),mowa?2:P.zastrzezen):null
  const jestSzacunek=l.some(x=>x.wartosc!==null&&szacunek(x)),wybrane=tw?tw.map(t=>t.tresc):mowa?[...(jestSzacunek?['to szacunek, nie obietnica']:[]),...(wynik.nieWiadomo??[]).slice(0,1),...(wynik.stan==='sprzeczne'?['podane liczby nie zgadzają się ze sobą']:[])].slice(0,P.zastrzezen):[...(wynik.nieWiadomo??[]),...(wynik.stan==='sprzeczne'?['podane liczby nie zgadzają się ze sobą']:[]),...(wynik.uwagi??[]),...(wynik.zalozenia??[])].slice(0,P.zastrzezen)
  let tekst=(wynik.werdykt?zdanie(wynik.werdykt[0].toUpperCase()+wynik.werdykt.slice(1))+' ':'')+zdanie(czesci.join(mowa?', ':'; '))+(braki.length&&!mowa?' '+zdanie('Brak: '+braki.map(x=>x.nazwa+' ('+(x.niepewnosc?.opis??'brak pomiaru')+')').join('; ')):'')
  for(const z of wybrane){const d=' '+zdanie(mowa?pierwsze(z,tw?110:70):z);if(tekst.length+d.length<=P.znakow)tekst+=d}
  if(!czesci.length)tekst=zdanie('Brak liczb: '+(braki[0]?.niepewnosc?.opis??wynik.pytanie?.opis??'brak danych'))
  return {...baza,tekst:tekst.length>P.znakow?pierwsze(tekst,P.znakow-1):tekst,liczby:zrodla(l.filter(x=>x.wartosc!==null)),zastrzezenia:wybrane,pytanie:wynik.pytanie??null,...(tw?{twierdzenia:tw}:{})}
}
// Ślad liczb: każda grupa cyfr w tekście musi występować w tekstach źródłowych (zapisy liczb, przedziały, założenia, uwagi, pytanie narzędzia).
// Liczebniki słowne są najpierw zamieniane na cyfry (jednostki.mjs: czytelny), więc „pięć minut” też wymaga źródła.
const cyfry=s=>(czytelny(String(s)).match(/\d+(?:[:.,]\d+)*/g)??[]).map(x=>x.replace(/[.,]$/,''))
export function pulaLiczb(...teksty){return new Set(teksty.flat(Infinity).filter(x=>x!==null&&x!==undefined).flatMap(x=>cyfry(typeof x==='string'?x:JSON.stringify(x))))}
export function sprawdzSlad(tekst,pula){const obce=[...new Set(cyfry(tekst).filter(x=>!pula.has(x)&&!pula.has(x.replace('.',','))))];return {zgodne:!obce.length,obce}}
export const zrodlaWyniku=w=>[(w.liczby??[]).flatMap(l=>[l.nazwa,l.zapis,l.niepewnosc?.zapis,l.zrodlo,l.podstawa,l.okres,l.niepewnosc?.opis,l.wartosc===null?null:String(l.wartosc).replace('.',',')]),w.zalozenia,w.uwagi,w.nieWiadomo,w.twierdzenia,w.werdykt,w.pytanie,w.odniesienie,w.obliczenie,metodyDla(w.funkcja)]
export const sladOdpowiedzi=(odp,wynik)=>sprawdzSlad(odp.tekst,pulaLiczb(zrodlaWyniku(wynik)))
export const kontraktOdpowiedzi=()=>({kontrakt:KONTRAKT_ODPOWIEDZI,poziomy:Object.fromEntries(Object.entries(POZIOMY).map(([k,p])=>[k,{nazwa:p.nazwa,najwyzejLiczb:Number.isFinite(p.liczb)?p.liczb:'wszystkie',najwyzejZnakow:Number.isFinite(p.znakow)?p.znakow:'bez limitu',najwyzejZastrzezen:Number.isFinite(p.zastrzezen)?p.zastrzezen:'wszystkie'}])),
  pola:['kontrakt','poziom','funkcja','stan','obliczenie','tekst','liczby[{nr,nazwa,zapis,wartosc,jednostka,zrodlo,podstawa,niepewnosc,przedzial?,okres?,obliczenie}]','zastrzezenia','metody (tylko szczegółowa)','pytanie'],liczbyGlowne:GLOWNE,
  zasady:['każda liczba w tekście pochodzi z pola zapis liczby narzędzia, z jej przedziału albo z założenia narzędzia; sprawdza to sprawdzSlad','przedział podaje się jako przedział na każdym poziomie, także w odpowiedzi krótkiej','prognoza i liczba z umowy dostają w odpowiedzi krótkiej dopisek, że to szacunek',
    'brak liczby jest nazwany razem z powodem; nie zastępuje go zero ani przybliżenie','odpowiedź krótka nie zawiera znaków, których nie da się powiedzieć (/, %, ×, −)','pytanie zwrotne jest na każdym poziomie pytaniem, nie liczbą','tekst jest szkieletem treści: styl i głos należą do Cloud III, liczby i zastrzeżenia nie']})
