// Minimalny pakiet danych dla modelu (Sports Brain II, ekonomia Haiku). Haiku objaśnia wyniki narzędzi; nie ustanawia liczb.
// Do modelu idzie tylko to, co potrzebne do zdania na wybranym poziomie: nazwy i gotowe zapisy liczb głównych, najwyżej dwa zastrzeżenia,
// pytanie zwrotne. Wartości dokładne, podstawy, wątek i tabele zostają po stronie narzędzi.
// Zgody (XXIII-02 Wicedyrektora): każdy fragment niesie zakres. 'pytanie' to liczby, które osoba podała sama; 'sport' to plan i dziennik z One.
// Fragment o zakresie sport nie trafia do modelu bez zgody na dane sportowe: ani jako wynik narzędzia, ani jako wcześniejsza odpowiedź w historii,
// ani jako skrót, także po cofnięciu zgody. Dostęp właściciela do własnego planu po stronie One zostaje bez zmian.
import {GLOWNE,POZIOMY,pulaLiczb,sprawdzSlad,zrodlaWyniku} from './poziomy.mjs'
import {narzedzia as narzedziaKalkulatora,FUNKCJE} from './kalkulator.mjs'
import {narzedziaRozmowy,NARZEDZIA_ROZMOWY} from './rozmowa.mjs'
import {narzedziaSezonu as narzSez,NARZEDZIA_SEZONU as N_SEZ} from './sezon.mjs'
import {narzedziaLat,NARZEDZIA_LAT,wybierzTwierdzenia} from './lata.mjs'
const NARZEDZIA_SEZONU=[...N_SEZ,...NARZEDZIA_LAT],narzedziaSezonu=()=>[...narzSez(),...narzedziaLat()]
export const pelnaNazwa=n=>/^(rozmowa_|sezon_|lata_|okres_)/.test(n)?n:'kalkulator_'+n
export const KONTRAKT_PAKIETU='biegamy-pakiet-dla-modelu-v1'
export const ZGODY={model:'rozmowa z modelem zewnętrznym',sport:'przekazywanie modelowi danych sportowych z One (plan, dziennik, wyniki)',zdrowie:'przekazywanie modelowi odczuć i pomiarów regeneracji'}
export const ZAKRESY={pytanie:['model'],sport:['model','sport'],zdrowie:['model','sport','zdrowie']}
const Z_DANYCH=new Set([...FUNKCJE.filter(f=>f.dane).map(f=>f.nazwa),...NARZEDZIA_ROZMOWY.filter(f=>f.dane).map(f=>f.nazwa),...NARZEDZIA_SEZONU.map(f=>f.nazwa)])
export const zakresWyniku=w=>w?.zakres??(Z_DANYCH.has(w?.funkcja)||w?.zDanych?'sport':'pytanie')
export const wolno=(zakres,zgody={})=>(ZAKRESY[zakres]??['model','sport','zdrowie']).every(z=>zgody[z]===true)
const tnij=(s,n)=>{const t=String(s);return t.length<=n?t:t.slice(0,t.slice(0,n).lastIndexOf(' '))+'…'}
// Pakiet jednego wyniku. Klucze jednoliterowe są częścią kontraktu: o obliczenie, f funkcja, s stan, l liczby [nazwa, zapis], b braki [nazwa, powód],
// z zastrzeżenia, n czego nie wiadomo, q pytanie zwrotne, r odniesienie do wcześniejszego obliczenia, k zakres zgody.
export function pakietDlaModelu(wynik,{zgody={},poziom='normalna',zakres=zakresWyniku(wynik)}={}){
  if(!wolno(zakres,zgody))return {pakiet:null,zakres,powod:zgody.model!==true?'brak zgody na rozmowę z modelem':zgody.sport===true?'brak zgody na przekazywanie modelowi danych o zdrowiu: odpowiedź układa się lokalnie':'brak zgody na przekazywanie modelowi danych sportowych: odpowiedź układa się lokalnie'}
  const P=POZIOMY[poziom],wz=GLOWNE[wynik.funkcja]??[],jest=(wynik.liczby??[]),l=[]
  for(const n of wz)for(const x of jest)if((n.endsWith('*')?x.nazwa.startsWith(n.slice(0,-1)):x.nazwa===n)&&!l.includes(x))l.push(x)
  for(const x of jest)if(!l.includes(x))l.push(x)
  const ile=Number.isFinite(P.liczb)?P.liczb:12,wybrane=l.filter(x=>x.wartosc!==null).slice(0,ile),braki=l.filter(x=>x.wartosc===null).slice(0,2),q=wynik.pytanie
  const zas=[...(wynik.stan==='sprzeczne'?['podane liczby nie zgadzają się ze sobą']:[]),...(wynik.uwagi??[]),...(wynik.zalozenia??[])].slice(0,Number.isFinite(P.zastrzezen)?P.zastrzezen:4).map(z=>tnij(z,140))
  const pakiet={...(wynik.obliczenie?{o:wynik.obliczenie}:{}),f:wynik.funkcja,s:wynik.stan,k:zakres,
    ...(wybrane.length?{l:wybrane.map(x=>[x.nazwa,x.niepewnosc?.stan==='przedział'?'od '+x.niepewnosc.zapis.replace(' – ',' do ')+' (szacunek)':x.zapis])}:{}),
    ...(braki.length?{b:braki.map(x=>[x.nazwa,tnij(x.niepewnosc?.opis??'brak pomiaru',100)])}:{}),...(zas.length?{z:zas}:{}),...(wynik.twierdzenia?.length?{t:wybierzTwierdzenia(wynik.twierdzenia,poziom==='krotka'?3:poziom==='normalna'?6:99).map(x=>[x.rodzaj[0],tnij(x.tresc,190)])}:wynik.nieWiadomo?.length?{n:wynik.nieWiadomo.slice(0,2).map(x=>tnij(x,140))}:{}),...(wynik.werdykt?{w:wynik.werdykt}:{}),
    ...(q?{q:{co:q.co,opis:tnij(q.opis,200),...(q.propozycje?{p:q.propozycje.slice(0,3).map(p=>typeof p==='string'?p:p.znaczenie)}:{}),...(q.przyklady?.length?{e:q.przyklady.map(p=>[p.zmiana,...p.liczby.slice(0,2).map(x=>x.zapis)])}:{})}}:{}),
    ...(wynik.odniesienie?{r:wynik.odniesienie.obliczenie}:{}),...(wynik.zalozeniePytania&&wynik.zalozeniePytania.zgodne===false?{x:'pytanie zakłada: '+wynik.zalozeniePytania.oczekiwany+'; w planie: '+wynik.zalozeniePytania.wPlanie}:{}),
    ...(wynik.wejscie?.jednostka?{j:[wynik.wejscie.jednostka.dzien,wynik.wejscie.jednostka.typ,wynik.wejscie.jednostka.stan]}:{}),...(wynik.kierunek?{d:wynik.kierunek}:{})}
  return {pakiet,zakres,powod:null}
}
// Wypowiedź modelu wobec pakietu: każda liczba w zdaniu musi stać w pakiecie. Liczba spoza pakietu oznacza, że model ustanowił fakt sam.
export function sprawdzWypowiedz(wypowiedz,pakiety){const p=pulaLiczb(pakiety);return sprawdzSlad(wypowiedz,p)}
// Instrukcja stała dla modelu: krótka, bo jest w każdym wywołaniu.
export const INSTRUKCJA='Liczby sportowe podajesz wyłącznie z pola l pakietu narzędzia, dokładnie w zapisie, który tam stoi. Nie liczysz, nie zaokrąglasz i nie szacujesz sam. Pole b to braki: mówisz, że liczby nie ma i dlaczego. Pole q to pytanie do osoby: zadajesz je zamiast odpowiadać; przykłady z pola e nazywasz przykładami. Pola z i n to zastrzeżenia: nie pomijasz ich przy prognozie i przy pytaniu o cel treningu. Prognoza jest szacunkiem, nie obietnicą. Nie oceniasz zdrowia, nie zmieniasz planu i nie zgadujesz zamiaru trenera. Pole t to twierdzenia z rodzajem: f fakt, o obliczenie, h hipoteza, b brak informacji. Hipotezę mówisz jako możliwość, nigdy jako przyczynę; braku nie wypełniasz domysłem i nie dodajesz własnych wyjaśnień.'

// ── Historia i zgody (XXIII-02) ──
// Fragment historii: {rola, tresc, zakres, obliczenie?}. Zakres odpowiedzi asystenta to najszerszy zakres wyników, z których powstała.
export const fragment=(rola,tresc,{zakres='pytanie',obliczenie=null}={})=>({rola,tresc,zakres,...(obliczenie?{obliczenie}:{})})
const SZEROKOSC={pytanie:0,sport:1,zdrowie:2}
export const zakresLaczny=zakresy=>zakresy.reduce((a,b)=>SZEROKOSC[b]>SZEROKOSC[a]?b:a,'pytanie')
export const POMINIETE='[pominięto: dane sportowe bez zgody na przekazanie modelowi]'
// Filtr przed wysyłką. Sprawdzany przy każdym żądaniu z aktualnymi zgodami, więc cofnięcie zgody działa także na starą historię.
// Fragment bez zakresu jest traktowany jak najszerszy: nieoznaczone nie wychodzi.
export function filtrujHistorie(fragmenty,zgody={}){
  const wynik=[],pominiete=[]
  for(const f of fragmenty??[]){
    if(wolno(f.zakres??'zdrowie',zgody))wynik.push({rola:f.rola,tresc:f.tresc})
    else{pominiete.push(f);if(zgody.model===true&&f.rola==='asystent')wynik.push({rola:f.rola,tresc:POMINIETE})}
  }
  return {historia:wynik,pominiete:pominiete.length}
}
// Skrót albo epizod dziedziczy najszerszy zakres swoich fragmentów: streszczenie rozmowy o planie jest danymi sportowymi.
export const skrotHistorii=(tresc,fragmenty)=>fragment('skrot',tresc,{zakres:zakresLaczny((fragmenty??[]).map(f=>f.zakres??'zdrowie'))})
export function filtrujRejestr(rejestr,zgody={}){
  if(!rejestr)return rejestr
  return {...rejestr,wpisy:rejestr.wpisy.filter(w=>wolno(w.zakres,zgody)).map(({watek,watekTekstowy,argumenty,...w})=>({...w,liczby:w.liczby.map(l=>[l.nazwa,l.zapis])})),oczekuje:rejestr.oczekuje?{funkcja:rejestr.oczekuje.funkcja,co:rejestr.oczekuje.pytanie?.co}:null}
}
// Ostatnia kontrola żądania: zapisy liczb z obliczeń o zakresie, na który nie ma zgody, nie mogą wystąpić nigdzie w treści wysyłanej do modelu.
// Krótkie zapisy (jedna albo dwie cyfry) są pomijane, bo występują w zwykłych zdaniach; chroni je filtr fragmentów, a nie ta kontrola.
export function kontrolaWysylki(zadanie,rejestr,zgody={}){
  const tekst=typeof zadanie==='string'?zadanie:JSON.stringify(zadanie),zakazane=[...new Set((rejestr?.wpisy??[]).filter(w=>!wolno(w.zakres,zgody)).flatMap(w=>w.liczby.map(l=>l.zapis)).filter(z=>typeof z==='string'&&z.replace(/\D/g,'').length>=3))]
  const przecieki=zakazane.filter(z=>tekst.includes(z))
  return {czyste:!przecieki.length,przecieki}
}
// Narzędzia, które model w ogóle dostaje: bez zgody na dane sportowe tylko arytmetyka; ze stanem wiedzy bez narzędzi, dla których nie ma danych.
// zwiezle: powtarzające się opisy pól (dystans, czas, tempo) zostają tylko przy pierwszym wystąpieniu. Oszczędność mierzy test; zachowania modelu
// na zwięzłych schematach nie sprawdzono (bez płatnych wywołań).
export function narzedziaDlaModelu({zgody={},stan=null,zwiezle=false}={}){
  if(zgody.model!==true)return []
  const zDanych=new Set([...FUNKCJE.filter(f=>f.dane).map(f=>'kalkulator_'+f.nazwa),...NARZEDZIA_ROZMOWY.filter(f=>f.dane).map(f=>'rozmowa_'+f.nazwa),...NARZEDZIA_SEZONU.map(f=>f.nazwa)]),brak=new Set((stan?.niedostepne??[]).flatMap(n=>['kalkulator_'+n.narzedzie,'rozmowa_'+n.narzedzie,n.narzedzie]))
  let l=[...narzedziaKalkulatora(),...narzedziaRozmowy(),...narzedziaSezonu()].filter(n=>(zgody.sport===true||!zDanych.has(n.name))&&!brak.has(n.name))
  if(zwiezle){const bylo=new Set,chudnij=x=>Array.isArray(x)?x.map(chudnij):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k,v])=>!(k==='description'&&typeof v==='string'&&v.length>40&&bylo.has(v))).map(([k,v])=>{if(k==='description'&&typeof v==='string')bylo.add(v);return [k,chudnij(v)]})):x
    l=l.map(n=>({name:n.name,description:n.description,input_schema:chudnij(n.input_schema)}))}
  return l
}
export const rozmiar=x=>{const znaki=(typeof x==='string'?x:JSON.stringify(x)).length;return {znaki,tokeny:Math.round(znaki/2.2)}}
export const kontraktPakietu=()=>({kontrakt:KONTRAKT_PAKIETU,zgody:ZGODY,zakresy:ZAKRESY,instrukcja:INSTRUKCJA,
  pola:{o:'numer obliczenia',f:'funkcja',s:'stan',k:'zakres zgody',l:'liczby: [nazwa, zapis]',b:'braki: [nazwa, powód]',z:'zastrzeżenia',n:'czego nie wiadomo',q:'pytanie zwrotne {co, opis, p propozycje, e przykłady}',r:'obliczenie, od którego liczono',x:'założenie pytania niezgodne z planem',j:'jednostka planu [dzień, typ, stan]',d:'kierunek różnicy',t:'twierdzenia: [rodzaj, treść]; rodzaj f fakt, o obliczenie, h hipoteza, b brak informacji',w:'etykieta wyniku narzędzia'},
  zasady:['model dostaje zapis liczby, nie wartość dokładną: nie ma z czego liczyć na nowo','wynik o zakresie sport nie trafia do modelu bez zgody sport; odpowiedź układa się wtedy lokalnie (poziomy.mjs)','historia jest filtrowana przy każdym żądaniu z aktualnymi zgodami, także po cofnięciu zgody',
    'skrót i epizod dziedziczą najszerszy zakres fragmentów, z których powstały','fragment bez zakresu nie wychodzi','wypowiedź modelu z liczbą spoza pakietu jest odrzucana (sprawdzWypowiedz)','filtr dotyczy tylko tego, co wychodzi do modelu: lokalny dostęp osoby do własnego planu zostaje']})
// Dobór narzędzi do pytania: definicje narzędzi są największą częścią kontekstu, więc model dostaje tylko grupy, których dotyczy zdanie.
// Reguły są jawne i ostrożne: gdy żadna nie pasuje, model dostaje wszystko, na co pozwalają zgody. Skuteczność mierzy test na przykładach.
export const GRUPY_NARZEDZI={
  arytmetyka:{slowa:/\d|tempo|tempie|pręd|szybk|ile zajmie|ile potrwa|mil|kilometr|km\b|minut|sekund/,narzedzia:['tempo','czas','dystans','przelicz','sprawdz_spojnosc','porownaj','tempo_treningu']},
  start:{slowa:/międzyczas|okrąże|stadion|półmaraton|maraton|prognoz|mogę liczyć|pobiegnę|podbieg|przewyższ|podejś|po płaskim|start|zawod/,narzedzia:['miedzyczasy','okrazenia','prognoza','przewyzszenia','rekordy','rozmowa_porownaj_start']},
  odcinki:{slowa:/×| x |razy|powtórze|interwał|odcink|przerw|seri/,narzedzia:['interwaly_plan','interwaly_wykonanie','ocena_wykonania']},
  plan:{slowa:/plan|trener|jednostk|realizuj|miało być|zaplanowan|dlaczego|po co|czemu|dziś|dzisiaj|jutro/,narzedzia:['plan_wykonanie','ocena_wykonania','wyjasnij_jednostke','rozmowa_plan_trenera','rozmowa_dlaczego']},
  dziennik:{slowa:/przebieg|tydzie|tygod|miesi|listopad|grud|paździer|rekord|życiów|obciąże|zmęcz|form|rośnie|ostatni|wobec/,narzedzia:['statystyki','rekordy','obciazenie','interwaly_wykonanie','ocena_wykonania','prognoza']},
  sezon:{slowa:/sezon|rok\b|roku|skróc|krótsz|regularn|progres|przygotowa|poprawi|postęp|warunk|pogod|upał|tras|odchyle|opuszcza|odpuszcza|przyczyn|co się zmieni|gdyb|brakuje|niewiarygod|wiarygod|jakość dan/,narzedzia:N_SEZ.map(f=>f.nazwa)},
  lata:{slowa:/\brok|roku|\blat\b|sezon|wolniej|słabiej|rekord|życiówk|strac|ubył|podsum|regularn|systematyczn|postęp|rozwijam|lepszy|gorszy|poprzedni|zeszł|ubiegł/,narzedzia:NARZEDZIA_LAT.map(f=>f.nazwa)},
  rozmowa:{slowa:/gdyb|a ile to|wychodzi|a na |pomyli|chodziło|poprawi|brakuje|porównaj|^a |^nie[, ]|wolniej|szybciej/,narzedzia:['rozmowa_na_kilometr','rozmowa_na_stadionie','rozmowa_co_gdyby','rozmowa_popraw','rozmowa_do_celu','rozmowa_porownaj_start']}}
export function dobierzNarzedzia(tekst,{zgody={},stan=null,rejestr=null,zwiezle=true}={}){
  const wszystkie=narzedziaDlaModelu({zgody,stan,zwiezle}),t=String(tekst).toLowerCase(),grupy=Object.entries(GRUPY_NARZEDZI).filter(([k,g])=>g.slowa.test(t)&&(k!=='rozmowa'||rejestr?.wpisy?.length)).map(([k])=>k)
  if(!grupy.length)return {narzedzia:wszystkie,grupy:[],wszystkie:true}
  const nazwy=new Set(grupy.flatMap(g=>GRUPY_NARZEDZI[g].narzedzia).map(pelnaNazwa))
  return {narzedzia:wszystkie.filter(n=>nazwy.has(n.name)),grupy,wszystkie:false}
}
