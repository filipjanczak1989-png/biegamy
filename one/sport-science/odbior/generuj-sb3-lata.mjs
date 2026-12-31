// Generuje pliki „A Year With Your Coach” z kodu: kontrakt dla Cloud III (JSON) i pomiar doboru narzędzi na drugim zestawie pytań.
// node one/sport-science/odbior/generuj-sb3-lata.mjs zapisuje pliki; test sprawdza, że pliki w repozytorium są równe temu, co daje kod.
import {writeFileSync,readFileSync} from 'node:fs'
import {kontraktLat,NARZEDZIA_LAT,twierdzeniaWyniku} from '../lata.mjs'
import {KONTRAKT_OKRESOW,OSTATNIE,REGULY_ZAOKRAGLEN,DYSTANSE_REKORDOW} from '../okresy.mjs'
import {kontraktPamieci} from '../pamiec-wynikow.mjs'
import {ograniczNarzedzia,rozmiarDoboru,katalogNarzedzi,LIMIT} from '../dobor.mjs'
import {narzedziaDlaModelu,pakietDlaModelu,rozmiar,INSTRUKCJA,kontraktPakietu} from '../pakiet.mjs'
import {krok,nowyRejestr,rozpoznaj} from '../rozmowa.mjs'
import {odpowiedzSportowa} from '../poziomy.mjs'
import {PROFILE_LAT,GRUPY_PROFILI,opisLat,historia,START_LAT,DZIS_LAT} from '../profile-lata.mjs'
import {PRZYPADKI_CZASU,przypadekCzasu} from '../przypadki-czasu.mjs'
import {PYTANIA_LAT} from './pytania-sb3-lata.mjs'
import {metodyDla} from '../metody.mjs'
const P=p=>new URL(p,import.meta.url),ZGODA={model:true,sport:true,zdrowie:false},TRWA={kontrakt:'biegamy-rejestr-obliczen-v1',wpisy:[{id:'o1'}]},sr=l=>Math.round(l.reduce((a,b)=>a+b,0)/l.length)
export const OSIEM=['Czy robię postępy?','Dlaczego ostatnio biegam wolniej?','Czy ten rok był lepszy od poprzedniego?','Jak zmieniła się moja regularność?','Gdzie straciłem najwięcej?','Dlaczego trener zaplanował taki trening?','Co zmieniłoby skrócenie dystansu o 20 procent?','Czy poprawiłem rekord czy tylko wynik na podobnej trasie?']
export function ekonomia(){
  const w=PYTANIA_LAT.map(([t,ocz,trwa])=>{const d=ograniczNarzedzia(t,{zgody:ZGODA,rejestr:trwa?TRWA:null});return {pytanie:t,oczekiwane:ocz,tryb:d.tryb,narzedzi:d.narzedzia.length,tokeny:rozmiarDoboru(d).narzedzia,zKatalogiem:rozmiarDoboru(d).narzedzia+rozmiarDoboru(d).katalog,trafione:ocz==='(katalog)'?d.tryb==='katalog':d.narzedzia.some(n=>n.name===ocz),wKatalogu:d.katalog.some(n=>n.name===ocz)}})
  const wyniki=PROFILE_LAT.slice(0,8).flatMap(k=>NARZEDZIA_LAT.map(n=>krok(nowyRejestr(),n.nazwa,{},{dane:historia(k)}).wynik)),bez=narzedziaDlaModelu({zgody:{model:true,sport:false}}).map(n=>n.name)
  return {opis:'Dobór narzędzi na drugim, niewidzianym wcześniej zestawie pytań. Tokeny są szacunkiem z długości tekstu (2,2 znaku na token), nie pomiarem tokenizera. Modelu nie uruchamiano.',narzedziDostepnych:narzedziaDlaModelu({zgody:ZGODA}).length,limit:LIMIT,
    definicje:{wszystkiePelne:rozmiar(narzedziaDlaModelu({zgody:ZGODA})).tokeny,wszystkieZwiezle:rozmiar(narzedziaDlaModelu({zgody:ZGODA,zwiezle:true})).tokeny,samKatalog:rozmiar(katalogNarzedzi({zgody:ZGODA})).tokeny,doborZLimitem:sr(w.map(x=>x.tokeny)),doborZLimitemIKatalogiemReszty:sr(w.map(x=>x.zKatalogiem)),instrukcjaZnakow:INSTRUKCJA.length},
    pytania:{ile:w.length,pierwszyPomiar:{trafioneOdRazu:21,chybioneAleWKatalogu:15,uwaga:'pomiar przed jakąkolwiek zmianą; liczby wpisane ręcznie z tego pomiaru'},
      uwaga:'po pierwszym pomiarze zmieniono tylko mechanizm (wolne miejsca dzielone po równo między pasujące grupy); słownika nie strojono pod te pytania, więc wynik poniżej nie jest niezależnym pomiarem zmiany',
      trafioneOdRazu:w.filter(x=>x.trafione).length,chybioneAleWKatalogu:w.filter(x=>!x.trafione&&x.wKatalogu).length,nieosiagalne:w.filter(x=>!x.trafione&&!x.wKatalogu&&x.oczekiwane!=='(katalog)').length,srednioNarzedzi:Math.round(w.reduce((a,x)=>a+x.narzedzi,0)/w.length*10)/10,
      chybione:w.filter(x=>!x.trafione).map(x=>({pytanie:x.pytanie,oczekiwane:x.oczekiwane,tryb:x.tryb}))},
    zgody:{bezZgodySport:{narzedzi:bez.length,narzedziaZDanych:bez.filter(n=>/^(sezon_|lata_|okres_)/.test(n)).length},uwaga:'bez zgody na dane sportowe model nie dostaje żadnego narzędzia czytającego dziennik; dobór wybiera tylko z tego, co zostało'},
    wynikNarzedziaWieloletniego:{pelnyWynik:sr(wyniki.map(x=>rozmiar(x).tokeny)),pakietNormalny:sr(wyniki.map(x=>rozmiar(pakietDlaModelu(x,{zgody:ZGODA}).pakiet).tokeny)),pakietKrotki:sr(wyniki.map(x=>rozmiar(pakietDlaModelu(x,{zgody:ZGODA,poziom:'krotka'}).pakiet).tokeny))}}
}
export function przykladyOsmiu(){
  const dane=historia('upal');return OSIEM.map(q=>{const r=rozpoznaj(q,{dane}),w=krok(nowyRejestr(),r.nazwa,r.argumenty,{dane}).wynik
    return {pytanie:q,narzedzie:r.nazwa,argumenty:r.argumenty,stan:w.stan,pakiet:pakietDlaModelu(w,{zgody:ZGODA}).pakiet,odpowiedzNormalna:odpowiedzSportowa(w).tekst,odpowiedzKrotka:odpowiedzSportowa(w,{poziom:'krotka'}).tekst,twierdzenia:twierdzeniaWyniku(w)}})
}
export const kontrakt=()=>({kontrakt:'biegamy-sports-brain-3-lata-v1',uwaga:'Kontrakt „A Year With Your Coach”: okresy, analizy wieloletnie, rodzaje twierdzeń, pamięć wyników. Dane w profilach są syntetyczne. Moduł nie jest głosem, pamięcią rozmów ani osobowością Wiesława, nie podejmuje decyzji medycznych i nie zmienia planu.',
  okresy:{kontrakt:KONTRAKT_OKRESOW,ostatnieDni:OSTATNIE,definicje:{rok:'1 stycznia – 31 grudnia',sezon:'1 listopada – 31 października (reguła One)',tydzien:'ISO 8601: od poniedziałku; tydzień 1 zawiera pierwszy czwartek roku',ostatnie:'dziś i N−1 dni wstecz',dzienBiegu:'lokalny dzień startu w strefie zapisu; bieg przez północ liczy się w całości do dnia startu',
    zamkniecie:'północ czasu Europe/Warsaw po ostatnim dniu okresu; wpis albo korekta zapisane później są liczone, a narzędzie mówi, ile ich jest i o ile zmieniły dystans'},dystanseRekordow:DYSTANSE_REKORDOW,zaokraglenia:REGULY_ZAOKRAGLEN,
    wymaganePolaZapisu:['dostawca','id','wersja','aktywny','utc','strefa','metry','czas','ruch','grupa','rodzaj','zrodlo','szczegoly.zawody','szczegoly.teren','szczegoly.luzno','nazwa','pomiary.tetno','pomiary.podejscia','pomiary.temperatura','zapisano (dziś brak w One: SB3-02)']},
  lata:kontraktLat(),pamiec:kontraktPamieci(),metody:Object.fromEntries([...NARZEDZIA_LAT.map(n=>n.nazwa),'sezon_gdyby'].map(n=>[n,metodyDla(n).map(m=>m.id)])),
  pakiet:{pola:kontraktPakietu().pola,instrukcja:INSTRUKCJA,twierdzenia:'pole t: [rodzaj, treść]; rodzaj f fakt, o obliczenie, h hipoteza, b brak informacji. Poziom krótki: najwyżej 3, normalny: 6, szczegółowy: wszystkie. Hipoteza nie wypada przed obliczeniem, a brak informacji nie znika pierwszy.',
    starszeNarzedzia:'twierdzeniaWyniku(wynik) daje te same cztery rodzaje dla narzędzi bez pola twierdzenia: liczba przepisana z zapisu to fakt, policzona to obliczenie, brak liczby i pole nieWiadomo to brak informacji'},
  wywolanie:{funkcja:'krok(rejestr, nazwa, argumenty, {dane, odbiorca, zgody})',korekta:'rozmowa_popraw z polem okres: słowa („sezon”, „zeszły rok”, „ostatnie 60 dni”) albo zmiany (skala, dni, start, okres, procent, doMetrow); poprzedni wynik traci ważność',
    portTekstowy:'rozpoznaj(tekst,{dane}) zna osiem pytań z zamówienia; „Dlaczego trener zaplanował taki trening?” trafia do rozmowa_dlaczego, które mówi wprost, że zamiaru autora planu w danych nie ma',pamiec:'zPamieci(pamiec,{osoba,narzedzie,argumenty,odbiorca,zgody,dane},()=>krok(...).wynik)'},
  osiemPytan:przykladyOsmiu(),
  profile:{okres:{od:START_LAT,do:DZIS_LAT},grupy:GRUPY_PROFILI,historie:PROFILE_LAT.map(k=>({klucz:k,...opisLat(k)})),przypadkiCzasu:PRZYPADKI_CZASU.map(k=>({klucz:'czas-'+k,opis:przypadekCzasu(k).opis}))}})
if(import.meta.url==='file://'+process.argv[1]){
  writeFileSync(P('../kontrakt-sports-brain-3-lata.json'),JSON.stringify(kontrakt(),null,1)+'\n');writeFileSync(P('./ekonomia-sb3-lata.json'),JSON.stringify(ekonomia(),null,1)+'\n')
  const e=ekonomia();console.log(JSON.stringify({definicje:e.definicje,pytania:{...e.pytania,chybione:e.pytania.chybione.length},zgody:e.zgody,wynik:e.wynikNarzedziaWieloletniego},null,1))
}
