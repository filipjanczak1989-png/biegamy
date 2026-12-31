// Stan wiedzy o zawodniku (Sports Brain II). Zanim padnie pytanie o liczbę, moduł mówi, co o tej osobie w ogóle wiadomo: które pomiary są,
// które są częściowe, a których nie ma i dlaczego. Nic tu nie jest liczone na nowo: stany pochodzą z mechanizmów One (forma.mjs, rodzaje.mjs)
// i z istniejących funkcji modułu. „Brak” nigdy nie jest zerem i nigdy nie jest zgadywany: bieg bez czasu ruchu to nieznane postoje, a nie brak postojów.
import {aktywne,biegowe,pomiar,dni,srodowisko} from './dziennik.mjs'
import {pomiarTempa,metryTreningu,czasTreningu,zmierzonyRuch} from '../rodzaje.mjs'
import {forma,rodzajWagi} from '../forma.mjs'
import {wyniki,prognozy} from './wydolnosc.mjs'
export const KONTRAKT_STANU_WIEDZY='biegamy-stan-wiedzy-v1'
export const STANY_WIEDZY={'dostępne':'pomiar albo fakt jest dla wszystkich biegów, których dotyczy','częściowe':'jest dla części biegów; pokrycie mówi, dla jakiej','brak':'nie ma go wcale; powód mówi dlaczego'}
// Obszar wiedzy → narzędzia kalkulatora, które bez niego nie mają sensu. Narzędzia czysto arytmetyczne (tempo, czas, dystans, przelicz…) nie zależą od danych.
export const WYMAGA={biegi:['statystyki','tempo_treningu','sezon_przeglad','sezon_zmiana','sezon_dane','okres_podsumowanie','lata_porownanie','lata_regularnosc','lata_strata','lata_wolniej','lata_postep'],'tempo w ruchu':[],forma:['obciazenie'],rekordy:['rekordy'],prognoza:['prognoza'],plan:['plan_wykonanie','ocena_wykonania','wyjasnij_jednostke','sezon_odchylenia'],'plan trenera':['plan_trenera'],odcinki:['interwaly_wykonanie'],starty:['porownaj_start','sezon_starty','sezon_przygotowania','lata_rekord']}
const POWODY_FORMY={'brak wpisów':'dziennik jest pusty','cisza':'od ostatniego treningu minęło ponad 14 dni','za krótko':'ciągła historia treningów jest krótsza niż 42 dni','braki':'trening z ostatnich 42 dni nie ma rodzaju albo czasu'}
const pokrycie=(ile,z)=>z?Math.round(1000*ile/z)/1000:null
const obszar=(nazwa,ile,z,powod,inne={})=>({obszar:nazwa,stan:!z||!ile?'brak':ile<z?'częściowe':'dostępne',ile,z,pokrycie:pokrycie(ile,z),powod:!z||!ile?powod:ile<z?powod:null,...inne})
export function stanWiedzy(dane){
  const {wpisy,pominiete,doSprawdzenia}=aktywne(dane.zapisy??[]),dzis=dane.dzis,b=wpisy.filter(w=>biegowe(w)&&w.dzien<=dzis),n=b.length,jednostki=(dane.jednostki??[]).filter(j=>j.data<=dzis),ostatni=b.at(-1)?.dzien??null
  const p=pomiarTempa(b),f=forma(wpisy.filter(w=>w.dzien<=dzis),jednostki,dzis),wyn=wyniki(b),prog=n?prognozy(b,dzis):[],zawody=b.filter(w=>srodowisko(w)==='zawody'),trener=jednostki.filter(j=>j.autor==='trener'),wlasne=jednostki.filter(j=>j.autor&&j.autor!=='trener')
  const dostawcy=[...new Set((dane.zapisy??[]).map(z=>z.dostawca))],reczne=b.filter(w=>w.zrodlo==='recznie').length,odc=(dane.treningi??[]).filter(t=>t.odcinki?.length&&t.dzien<=dzis).length
  const obszary=[
    {obszar:'biegi',stan:n?'dostępne':'brak',ile:n,z:n,pokrycie:n?1:null,powod:n?null:'w dzienniku nie ma żadnego biegu',okres:n?{od:b[0].dzien,do:ostatni}:null,dniOdOstatniego:ostatni?dni(ostatni,dzis):null},
    obszar('dystans',b.filter(w=>metryTreningu(w)!==null).length,n,'część biegów nie ma zapisanego dystansu'),
    obszar('tempo całkowite',p.calkowite.biegow,n,'tempo jest tylko z biegów, które mają dystans i czas'),
    obszar('tempo w ruchu',b.filter(w=>zmierzonyRuch(w)&&metryTreningu(w)!==null).length,n,'bieg bez pomiaru czasu ruchu ma tylko tempo z czasu całkowitego'),
    {obszar:'postoje',stan:{'postoje':'dostępne','bez postojów':'dostępne','częściowy pomiar':'częściowe'}[p.postoje.stan]??'brak',ile:p.postoje.zPomiarem,z:n,pokrycie:pokrycie(p.postoje.zPomiarem,n),powod:p.postoje.stan==='brak pomiaru'||p.postoje.stan==='brak biegów'?'bez pomiaru czasu ruchu postoje są nieznane, a nie zerowe':p.postoje.stan==='częściowy pomiar'?'postoje znane tylko z biegów z pomiarem czasu ruchu':null},
    obszar('tętno',b.filter(w=>pomiar(w,'tetno')!==null).length,n,'zapis bez czujnika tętna'),
    obszar('przewyższenia',b.filter(w=>typeof w.pomiary?.podejscia==='number').length,n,'zapis bez wysokości'),
    obszar('rodzaj treningu',b.filter(w=>rodzajWagi(w.rodzaj)!==null).length,n,'bieg bez rodzaju nie ma punktów obciążenia'),
    {obszar:'odcinki',stan:odc?'dostępne':'brak',ile:odc,z:odc,pokrycie:odc?1:null,powod:odc?null:'żaden trening nie ma zapisanych odcinków'},
    {obszar:'forma',stan:f.stan==='policzona'?'dostępne':'brak',ile:null,z:null,pokrycie:null,powod:f.stan==='policzona'?null:POWODY_FORMY[f.stan]??f.stan,stanOne:f.stan},
    {obszar:'starty',stan:zawody.length?'dostępne':'brak',ile:zawody.length,z:zawody.length,pokrycie:zawody.length?1:null,powod:zawody.length?null:'w dzienniku nie ma biegu oznaczonego jako start',ostatni:zawody.at(-1)?.dzien??null},
    {obszar:'rekordy',stan:wyn.length?'dostępne':'brak',ile:new Set(wyn.map(w=>w.dystans)).size,z:null,pokrycie:null,powod:wyn.length?null:'nie ma całego biegu na dystansie z listy rekordów',dystanse:[...new Set(wyn.map(w=>w.dystans))]},
    (l=>({obszar:'prognoza',stan:!l.length?'brak':l.length<prog.length?'częściowe':'dostępne',ile:l.length,z:prog.length,pokrycie:pokrycie(l.length,prog.length),powod:l.length===prog.length&&l.length?null:prog.find(x=>x.prognoza.wartosc===null)?.prognoza.powodBraku??'brak wyniku źródłowego',dystanse:l.map(x=>x.dystans)}))(prog.filter(x=>x.prognoza.wartosc!==null)),
    {obszar:'plan',stan:jednostki.length?'dostępne':'brak',ile:jednostki.length,z:jednostki.length,pokrycie:jednostki.length?1:null,powod:jednostki.length?null:'osoba nie ma planu w One'},
    {obszar:'plan trenera',stan:trener.length?'dostępne':'brak',ile:trener.length,z:jednostki.length,pokrycie:pokrycie(trener.length,jednostki.length),powod:trener.length?null:jednostki.length?'plan ułożyła sama osoba: nie jest to plan trenera':'osoba nie ma planu w One',wlasne:wlasne.length},
    {obszar:'cel jednostki',stan:'brak',ile:0,z:jednostki.length,pokrycie:null,powod:'One nie przechowuje uzasadnienia jednostki: zamiar autora planu jest nieznany'},
    {obszar:'urządzenia',stan:dostawcy.length>1?(doSprawdzenia.length?'częściowe':'dostępne'):dostawcy.length?'dostępne':'brak',ile:dostawcy.length,z:dostawcy.length,pokrycie:null,powod:doSprawdzenia.length?'pary zapisów, które mogą być tym samym biegiem, czekają na decyzję osoby':null,dostawcy,pominiete,doSprawdzenia:doSprawdzenia.length},
    {obszar:'wpisy ręczne',stan:reczne?(reczne<n?'częściowe':'dostępne'):'brak',ile:reczne,z:n,pokrycie:pokrycie(reczne,n),powod:reczne?'dystans i czas wpisane przez osobę: bez śladu GPS, czasu ruchu i przewyższeń':'wszystkie biegi pochodzą z urządzenia: nie ma wpisów ręcznych'}]
  const mapa=Object.fromEntries(obszary.map(o=>[o.obszar,o])),niedostepne=Object.entries(WYMAGA).filter(([o])=>mapa[o].stan==='brak').flatMap(([o,l])=>l.map(n=>({narzedzie:n,obszar:o,powod:mapa[o].powod})))
  return {kontrakt:KONTRAKT_STANU_WIEDZY,dzis,obszary,niedostepne,
    zasady:['brak pomiaru nie jest zerem: nieznane postoje to nie „bez postojów”, a brak tętna to nie „niskie tętno”','częściowy pomiar podaje się razem z pokryciem','narzędzia z listy niedostepne model pomija; na pytanie o nie odpowiada powodem z tej listy']}
}
// Skrót do pakietu dla modelu: tylko nazwy obszarów w trzech grupach i powody braków, bez liczb z dziennika.
export const skrotStanu=s=>({jest:s.obszary.filter(o=>o.stan==='dostępne').map(o=>o.obszar),czesciowo:s.obszary.filter(o=>o.stan==='częściowe').map(o=>[o.obszar,o.pokrycie]),brak:s.obszary.filter(o=>o.stan==='brak').map(o=>[o.obszar,o.powod])})
