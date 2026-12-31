// Kontrakt integracyjny Fair Play dla 1.4.7, generowany z kodu i zmierzonych wyników: node one/sport-science/odbior/generuj-sb5.mjs. Test pilnuje zgodności.
import {readFileSync,writeFileSync} from 'node:fs'
import {KONTRAKT_FAIR_PLAY,PROGI,POWODY,NOMINALNE,przeglad,wkladAkcji,rekordyWysilkow} from '../zasady-wysilku.mjs'
import {KONTRAKT_ZRODLA,zrodloLiczby} from '../zrodlo-liczby.mjs'
import {kontraktZamkniecia} from '../zamkniecie-akcji.mjs'
import {PRZYJETE} from '../pomiary.mjs'
const P=p=>new URL(p,import.meta.url),J=p=>JSON.parse(readFileSync(P(p),'utf8')),U=Date.UTC(2026,5,7,6),b=(id,metry,czas,o={})=>({id,zapisano:U+9e6,utc:U,czas,ruch:null,metry,zrodlo:'sprzet',dyscyplina:'bieg',miejsce:'teren',luki:0,slad:null,poprawki:[],...o})
const G={zrodlo:'gps'},MIN=60000
export const PRZYPADKI=[
  ['Trzy urządzenia, jeden bieg',[b('czujnik',9990,3000),b('telefon',10110,3003,G),b('zegarek',10020,3001)]],
  ['Zegarek rozładowany na 35 km, telefon do końca',[b('telefon',42260,14400,G),b('zegarek',35020,11900)]],
  ['Zmiana urządzenia w trakcie: części się nie nakładają',[b('zegarek',6000,1800),b('telefon',4000,1200,{...G,utc:U+1800000+3*MIN})]],
  ['F16: licznik 5000 m, pozycja GPS stoi',[b('zegarek',5000,1500,{slad:0})]],
  ['F20: licznik 5000 m, ślad 10 000 m',[b('zegarek',5000,1500,{slad:10000})]],
  ['F16, ale telefon potwierdza dystans',[b('zegarek',5000,1500,{slad:0}),b('telefon',5060,1502,G)]],
  ['F16 na bieżni: brak śladu to norma',[b('zegarek',5000,1500,{slad:0,miejsce:'bieżnia'})]],
  ['F16, osoba potwierdza rekord, organizator milczy',[b('zegarek',5000,1500,{slad:0})],{potwierdzone:['zegarek']}],
  ['Telefon oznaczony jako osobny, bez zgody',[b('zegarek',10020,3001),b('telefon',10110,3003,G)],{decyzje:{telefon:'osobny'}}],
  ['Telefon oznaczony jako osobny, organizator zgadza się',[b('zegarek',10020,3001),b('telefon',10110,3003,G)],{decyzje:{telefon:'osobny'},zgodaOrganizatora:['telefon']}],
  ['Osoba wybiera telefon, który pokazał więcej',[b('zegarek',10020,3001),b('telefon',10110,3003,G)],{wybory:['telefon']}],
  ['Usunięty zegarek, zostaje telefon',[b('zegarek',10020,3001,{poprawki:[{zapisano:U+9e7,typ:'wycofaj'}]}),b('telefon',10110,3003,G)]],
  ['Dystans podniesiony ręcznie z 9,0 na 10,0 km',[b('zegarek',9000,3000,{poprawki:[{zapisano:U+9e7,typ:'dystans',metry:10000}]})]],
  ['Trenażer',[b('zegarek',25000,3000,{dyscyplina:'rower',miejsce:'trenażer'})]],
  ['Trenażer, a telefon zapisał ten sam czas jako bieg',[b('zegarek',25000,3600,{dyscyplina:'rower',miejsce:'trenażer'}),b('telefon',25000,3600,G)]],
  ['Maraton treningowy 42 192 m',[b('zegarek',42192,14400)]],['Maraton treningowy 42 195 m',[b('zegarek',42195,14400)]],
  ['Maraton oficjalny, zegarek pokazał 42 900 m',[b('zegarek',42900,14410)],{zawody:[{id:'bieg w mieście',dzien:'2026-06-07',nominalny:42195,czas:14395}]}]]
export const wynikPrzypadku=([opis,pomiary,o={}])=>{const w=przeglad(pomiary,{wybory:new Set(o.wybory),decyzje:o.decyzje??{},potwierdzone:new Set(o.potwierdzone),zgodaOrganizatora:new Set(o.zgodaOrganizatora)}),a=wkladAkcji(w,{od:'2026-06-01',do:'2026-06-30'})
  return {opis,dane:{pomiary,...o},dziennik:w.flatMap(x=>x.dziennik),akcjaM:a.metry,czekaM:a.czeka.reduce((n,x)=>n+x.metry,0),rekordy:Object.fromEntries(Object.entries(rekordyWysilkow(w,o.zawody)).map(([k,x])=>[k,x.czas]))}}
const PYTANIA=[['Maszeruję 4,5 km/h przez godzinę. Ile to kilometrów?'],['Gdybym szła 4,5 km/h, ile to minut na kilometr?'],['A ile to km/h?','pytanie'],['Ile to będzie w km/h?'],['Jaka była prędkość mojego ostatniego biegu?'],['Czy wczoraj biegłem szybciej niż 5:30?']]
export const kontrakt=()=>{const f=J('./wyniki-147/fair-play.json'),z=J('./wyniki-147/zrodlo-zamrozony-pierwszy.json').suma,p=J('./wyniki-147/podstawianie-zamrozony.json')
  return {kontrakt:KONTRAKT_FAIR_PLAY,odbiorca:'Klaudiusz I (dziennik, rekordy, akcje, rozmowa), do 1.4.7',specyfikacja:'ZASADY-FAIR-PLAY.md',wzorce:{js:'zasady-wysilku.mjs',python:'odbior/fair-play-wzorzec.py'},przyjeteZasady:PRZYJETE,progi:PROGI,powody:POWODY,dystanse:NOMINALNE,
    stany:{rekord:['dopuszczony','do wyjaśnienia','nie dotyczy'],klasyfikacja:['dopuszczony','do wyjaśnienia','nie dotyczy'],ktoWyjasnia:{rekord:'osoba',klasyfikacja:'organizator akcji'}},
    decyzjaOdznaki:{data:'2026-12-31',autor:'Dyrektor',punkty:['Zdobyte odznaki i medale zostają w gablocie po korekcie treningu.','Korekta aktualizuje kilometry, statystyki, rekordy i klasyfikacje.','Wspólne kamienie milowe zostają zachowane.','Potwierdzone oszustwo wymaga osobnego rozstrzygnięcia organizatora.','Zamrożone wyniki Biegu Mikołajkowego są nietknięte.','Nie projektujemy nagród rzeczowych, wysyłek ani rekompensat.'],audyt:'ODZNAKI-AUDYT.md',noweZasadyZdobywania:false},
    zmianyWOne:[
      {plik:'one/dziennik.mjs',dzis:'zostaje pierwszy zapisany pomiar; usunięcie go nie przywraca odłożonego',maByc:'wszystkie pomiary zostają zapisane, a wybór liczy się przy odczycie z całego wysiłku; usunięcie źródła samo odsłania następny pomiar'},
      {plik:'one/lapy.mjs',dzis:'sprzeczny ślad daje tylko zdanie ostrzeżenia',maByc:'długość śladu zapisana przy pomiarze (pole slad), próg bez zmian: 300 m i 25%'},
      {plik:'one/rekordy.mjs',dzis:'każdy wpis z dziennika staje do rekordu',maByc:'tylko czesci z rekord.stan = dopuszczony; oczekujące widoczne osobno; próg pełnego dystansu bez zmian'},
      {plik:'one/los-medalu.mjs, one/heritage/most.mjs (uzgodnij), one/heritage/ciaglosc.mjs',dzis:'w 1.4.6 po korekcie treningu odznaka dostaje stan „unieważniona”; na gałęzi 1.4.7 (39789098) Klaudiusz I już to zmienił',maByc:'zdobyta odznaka zostaje ważna mimo korekty (decyzja Dyrektora z 31.12.2026); historia ocen i osobne rozstrzygnięcie organizatora o oszustwie bez zmian; testy oczekujące unieważnienia po korekcie zmienia integrator z powołaniem na tę decyzję'},
      {plik:'one/akcje.mjs',dzis:'suma wszystkich wpisów; okno zamknięte zwraca metry: null; zapisany kamień nie wraca po korekcie sumy',maByc:'suma z doKlasyfikacji, gdzie klasyfikacja.stan = dopuszczony; osobna historia wersji zamkniętej akcji (zamkniecie-akcji.mjs); kamienie bez zmian'},
      {plik:'one/czeslaw/rachunek.mjs, jednostki()',dzis:'pytanie o jednostkę bez rozpoznanego dystansu czyta ostatni bieg',maByc:'najpierw zrodloLiczby(tekst, {poprzednie}); dziennik tylko dla „dziennik”, dla „poprzednie” ostatni rachunek z rozmowy, dla „niejasne” dopytanie'}],
    przeliczenieDawnych:kontraktZamkniecia(),
    granicePrzeliczenia:['Dawny pomiar bez zapisanego śladu nie może dostać powodu „slad”: wymaga ponownego odczytu pliku FIT albo zostaje dopuszczony.','Wyniki z zamrożonym regulaminem (Wirtualny Bieg Mikołajkowy) mają wyjątki organizatora, których wzorzec nie zna.'],
    przypadki:PRZYPADKI.map(wynikPrzypadku),
    zrodloLiczby:{kontrakt:KONTRAKT_ZRODLA,przyklady:PYTANIA.map(([t,poprzednie])=>({pytanie:t,...(poprzednie?{poprzednie}:{}),...zrodloLiczby(t,{poprzednie})})),zmierzone:{zbior:'200 pytań niewidzianych przy budowie, pierwszy pomiar',...z,podstawienia146:Object.fromEntries(Object.entries(p).map(([k,x])=>[k,{pytan:x.pytan,liczbaZDziennika:x.liczbaZDziennika,poBramce:x.poBramce.liczbaZDziennika}]))}},
    symulacja:f,symulacja100:J('./wyniki-147/sto-akcji.json'),pozaZakresem:['nagrody rzeczowe: BiegaMy ich nie wysyła','nowe odznaki, medale i kamienie: nic nie dodajemy']}}
if(import.meta.url==='file://'+process.argv[1])writeFileSync(P('../kontrakt-fair-play.json'),JSON.stringify(kontrakt(),null,1)+'\n')
