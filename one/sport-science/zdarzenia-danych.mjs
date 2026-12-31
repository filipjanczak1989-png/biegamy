// Co przestaje być prawdą po zmianie danych (Sports Brain IV, etap III). Dla sterownika rozmowy i pamięci wyników. Moduł niczego nie zapisuje.
// Zdarzenie: {typ, dzien?, dzienPrzed?, zapisano?, relacja?, zgoda?}. dzien to lokalny dzień WYKONANIA biegu, zapisano to chwila ZAPISU w One (ms).
// Dwie daty mają różne zadania: dzień wykonania decyduje, do którego okresu należy bieg; chwila zapisu mówi, co było wiadomo wcześniej i czy okres był już zamknięty.
import {okresZ,chwilaZamkniecia,sezonSportowy} from './okresy.mjs'
export const KONTRAKT_ZDARZEN='biegamy-zdarzenia-danych-v1'
export const ZDARZENIA=Object.freeze({
  'nowy bieg':{dane:true,opis:'bieg z dzisiaj albo z wczoraj'},
  'późny import':{dane:true,opis:'bieg zapisany później niż dzień po wykonaniu; liczy się do dnia wykonania'},
  'korekta pomiaru':{dane:true,opis:'poprawiony dystans, czas, czas ruchu albo data; liczy się ostatnia wersja'},
  'wycofanie biegu':{dane:true,opis:'bieg ukryty; historia wersji zostaje'},
  'rozstrzygnięte powtórzenie':{dane:true,opis:'dwa pomiary jednego biegu: został inny pomiar albo oba'},
  'zmiana planu':{dane:true,opis:'jednostka dodana, zmieniona, odwołana albo powiązana z biegiem'},
  'nowy dzień':{dane:true,opis:'okna „ostatnie N dni”, bieżący tydzień, miesiąc i rok przesuwają się'},
  'wycofana zgoda':{zgoda:true,opis:'dane sportowe albo zdrowotne nie mogą już trafić do modelu ani do trenera'},
  'udzielona zgoda':{zgoda:true,opis:'nowy zakres działa od tej chwili; o historii sprzed zgody rozstrzyga One, nie rozmowa'},
  'zmiana klubu':{relacja:true,opis:'koniec relacji z trenerem i początek nowej'}})
const REKORDY=['rekord życiowy','rekord roku','rekord sezonu','rekord na tej samej trasie']
// Które okresy obejmują dany dzień. Zamknięty okres też się zmienia: podsumowanie roku nie jest zamrożone.
export function okresyDnia(dzien,dzis){
  const l=[['rok',dzien.slice(0,4)],['sezon',sezonSportowy(dzien)],['miesiąc',dzien.slice(0,7)]].map(([rodzaj,x])=>rodzaj==='sezon'?{rodzaj,...x}:rodzaj==='rok'?{rodzaj,od:x+'-01-01',do:x+'-12-31'}:{rodzaj,od:x+'-01',do:new Date(Date.UTC(+x.slice(0,4),+x.slice(5),0)).toISOString().slice(0,10)})
  for(const n of [7,28,90,365]){const od=new Date(Date.parse(dzis+'T00:00Z')-(n-1)*864e5).toISOString().slice(0,10);if(dzien>=od&&dzien<=dzis)l.push({rodzaj:'ostatnie '+n+' dni',od,do:dzis})}
  return l
}
export function skutki(z,{dzis}={}){
  const o=ZDARZENIA[z?.typ];if(!o)throw new RangeError('Nieznane zdarzenie: '+z?.typ)
  const dni=[...new Set([z.dzien,z.dzienPrzed].filter(Boolean))],okresy=[...new Map(dni.flatMap(d=>okresyDnia(d,dzis)).map(x=>[x.rodzaj+x.od,x])).values()].map(x=>({...x,zamkniety:z.zapisano!==undefined&&z.zapisano>=chwilaZamkniecia(x.do)}))
  const bieg=['nowy bieg','późny import','korekta pomiaru','wycofanie biegu','rozstrzygnięte powtórzenie'].includes(z.typ)
  return {kontrakt:KONTRAKT_ZDARZEN,typ:z.typ,okresy,rekordy:bieg?REKORDY:[],
    // zakres: czyje wyniki w pamięci tracą ważność. 'odcisk' znaczy: sterownik nie musi nic wołać, bo zmienione dane dają inny odcisk.
    pamiec:o.dane?{jak:'odcisk',wolaj:null}:z.typ==='wycofana zgoda'?{jak:'usuń wszystko osoby',wolaj:'wycofanoZgode(pamiec,osoba)'}:z.typ==='zmiana klubu'?{jak:'usuń wyniki tamtego trenera',wolaj:'zakonczonoRelacje(pamiec,osoba,relacja)'}:{jak:'inny klucz',wolaj:null},
    rejestr:o.dane?'obliczenia z danych sportowych tracą ważność; rachunki na liczbach z pytania zostają':z.typ==='wycofana zgoda'?'obliczenia z cofniętego zakresu znikają':z.typ==='zmiana klubu'?'rozmowa trenera kończy się z relacją; rozmowa zawodnika zostaje':'bez zmian',
    // Zdanie faktyczne dla Cloud III. Liczby podaje dopiero przeliczone narzędzie.
    powiedz:o.dane&&z.typ!=='nowy dzień'?'Od poprzedniej odpowiedzi zmieniły się dane'+(okresy.some(x=>x.zamkniety)?', także w okresie, który był już zamknięty':'')+'. Liczę jeszcze raz.':null}
}
// Rejestr rozmowy po zdarzeniu. Nieważnego obliczenia nie da się już wskazać ani użyć w dopowiedzeniu (rozmowa.mjs: wskaz bierze tylko ważne).
export function rejestrPo(rejestr,z){
  const o=ZDARZENIA[z?.typ];if(!o||!rejestr)return rejestr
  if(o.dane)return {...rejestr,oczekuje:rejestr.oczekuje,wpisy:rejestr.wpisy.map(w=>w.zakres==='pytanie'?w:{...w,wazne:false,nieaktualne:z.typ})}
  if(z.typ==='wycofana zgoda'){const zostaje=z.zgoda==='zdrowie'?['pytanie','sport']:['pytanie'];return {...rejestr,oczekuje:null,wpisy:rejestr.wpisy.filter(w=>zostaje.includes(w.zakres))}}
  return rejestr
}
export const kontraktZdarzen=()=>({kontrakt:KONTRAKT_ZDARZEN,daty:{dzien:'lokalny dzień rozpoczęcia biegu; decyduje o okresie, tygodniu, sezonie i rekordzie roku',zapisano:'chwila zapisu w One; mówi, czy bieg doszedł po zamknięciu okresu i czy trener miał go już przed zgodą'},
  zdarzenia:Object.fromEntries(Object.entries(ZDARZENIA).map(([k,v])=>[k,v.opis])),funkcje:{skutki:'(zdarzenie,{dzis}) → {okresy,rekordy,pamiec,rejestr,powiedz}',rejestrPo:'(rejestr,zdarzenie) → rejestr',okresyDnia:'(dzien,dzis) → okresy obejmujące dzień'}})
