// Ograniczenie pakietu narzędzi dla modelu (Sports Brain III, punkt 8). Definicje narzędzi są największą częścią kontekstu jednej tury,
// więc model dostaje najwyżej LIMIT narzędzi wybranych do zdania, a gdy żadna reguła nie pasuje — sam katalog (nazwa i jedno zdanie, bez schematów).
// Schemat narzędzia z katalogu sterownik dosyła dopiero wtedy, gdy model o nie poprosi (schematNarzedzia). Reguły są jawne; skuteczność mierzy
// odbior/pytania-sb3.mjs na pytaniach napisanych po regułach. Dobór niczego nie liczy i nie zastępuje zgód: wybiera tylko z tego, na co pozwala pakiet.mjs.
import {narzedziaDlaModelu,GRUPY_NARZEDZI,rozmiar,pelnaNazwa} from './pakiet.mjs'
export const KONTRAKT_DOBORU='biegamy-dobor-narzedzi-v1'
export const LIMIT=6
export const SLOWA_NARZEDZI={
  kalkulator_tempo:/jakie tempo|jakim tempie|tempo na|żeby (zrobić|pobiec|złamać|zejść)/,kalkulator_czas:/ile zajmie|ile potrwa|jaki czas|w ile/,kalkulator_dystans:/ile (km|kilometr)|jaki dystans|ile przebiegnę|jak daleko/,
  kalkulator_przelicz:/\bmil|km\/h|mph|przelicz|na godzinę/,kalkulator_miedzyczasy:/międzyczas|rozpisk|co kilometr|drug(a|ą) połow/,kalkulator_okrazenia:/okrąże|stadion|na 400/,
  kalkulator_interwaly_plan:/×|\d ?x ?\d|razy po|powtórze/,kalkulator_interwaly_wykonanie:/odcink|interwał|przerw/,kalkulator_prognoza:/prognoz|mogę liczyć|stać mnie|pobiegnę|złami/,
  kalkulator_plan_wykonanie:/realiz|ile z planu|trzymam się planu|wykona\w* plan/,kalkulator_statystyki:/ile (prze)?bieg|kilometraż|w (tym|zeszłym|poprzednim|ostatnim) (tygodniu|miesiącu)|ostatnich \d+ dni/,
  kalkulator_rekordy:/rekord|życiów|najszybsz|najlepszy wynik/,kalkulator_obciazenie:/obciąż|zmęcz|form[aęy]|śwież|monoton|za dużo/,kalkulator_tempo_treningu:/średnie tempo|tempo w ruchu|tempo (ostatniego|wczorajszego|dzisiejszego)/,
  kalkulator_porownaj:/który szybszy|co szybsze|różnica między/,kalkulator_przewyzszenia:/podbieg|przewyższ|podejś|po płaskim|górk|pod górę/,kalkulator_ocena_wykonania:/jak (mi )?poszł|oceń|zamiast|krócej niż|dłużej niż/,
  kalkulator_wyjasnij_jednostke:/co znaczy|co to jest|wyjaśnij|na czym polega/,kalkulator_sprawdz_spojnosc:/zgadza|spójn|czy to możliwe|pomyłk/,
  kalkulator_dopowiedz:/^.{0,25}$/,
  rozmowa_na_kilometr:/na kilometr|ile to wychodzi|na km/,rozmowa_na_stadionie:/stadion|okrąż/,rozmowa_co_gdyby:/gdyb|a jak|wolniej|szybciej/,rozmowa_popraw:/pomyli|chodziło|^nie[, ]|miało być|popraw|źle (powiedzia|poda)/,
  rozmowa_do_celu:/brakuje (mi )?do|do celu|ile jeszcze|do złamania/,rozmowa_porownaj_start:/poprzedni\w* (start|bieg|wynik)|ostatni\w* start/,rozmowa_plan_trenera:/trener\w* (zaplan|dał|ustawi|rozpis)|co mam (dziś|dzisiaj|jutro)|plan od trenera/,rozmowa_dlaczego:/dlaczego|po co|czemu/,
  sezon_przeglad:/sezon|\brok|regularn|progres|systematyczn/,sezon_przygotowania:/przygotowa|przed (startem|zawodami|maratonem|półmaratonem)/,sezon_starty:/poprawi|postęp|warunk|pogod|upał|gorąc|inna trasa|trudniejsz/,
  sezon_odchylenia:/odchyle|opuszcza|odpuszcza|przyczyn|nie realizuj|wypada/,sezon_zmiana:/co się zmieni|zmieniło|inaczej niż|w porównaniu/,sezon_gdyby:/gdyb\w*.*(opuszcza|odpuszcza|wykona|razy w tygodniu|częściej|rzadziej)|skróc|krótsz|krócej/,
  okres_podsumowanie:/podsum|w (tym|zeszłym|poprzednim|ubiegłym|całym) (roku|sezonie)|rok\w* 20\d\d|cały (rok|sezon)/,lata_porownanie:/rok do roku|niż (rok|w zeszłym|w poprzednim|w ubiegłym)|lepszy|gorszy|(poprzedni|zeszł|ubiegł)\w* (rok|sezon)/,
  lata_regularnosc:/regularn|systematyczn/,lata_strata:/strac|ubył|zgubi|najsłabsz/,lata_wolniej:/wolniej|słabiej|gorzej (mi )?(idzie|się biega)|spad\w* temp/,lata_rekord:/rekord|życiówk|tej samej trasie|podobn\w* tras/,lata_postep:/postęp|rozwijam|do przodu|coraz lepiej|poprawiam się/,
  sezon_dane:/brakuje\w* .*dan|niewiarygod|wiarygod|jakość dan|błęd\w* .*(zapis|dan)|czego nie wiesz/}
const zdanie=n=>({name:n.name,description:n.description.split(/(?<=[.?])\s/)[0]})
export const katalogNarzedzi=opcje=>narzedziaDlaModelu({...opcje,zwiezle:true}).map(zdanie)
export const schematNarzedzia=(nazwa,opcje)=>narzedziaDlaModelu({...opcje,zwiezle:true}).find(n=>n.name===nazwa)??null
// Wynik: narzedzia (pełne definicje, najwyżej limit), katalog (pozostałe dostępne: nazwa i zdanie), tryb 'dobrane' albo 'katalog'.
export function ograniczNarzedzia(tekst,{zgody={},stan=null,rejestr=null,limit=LIMIT}={}){
  const wszystkie=narzedziaDlaModelu({zgody,stan,zwiezle:true}),t=String(tekst).toLowerCase(),trwa=!!rejestr?.wpisy?.length
  const grupy=Object.entries(GRUPY_NARZEDZI).filter(([k,g])=>g.slowa.test(t)&&(k!=='rozmowa'||trwa)),wGrupie=new Set(grupy.flatMap(([,g])=>g.narzedzia).map(pelnaNazwa))
  const oceny=wszystkie.map((n,i)=>({n,i,ocena:(SLOWA_NARZEDZI[n.name]?.test(t)&&(trwa||!/^rozmowa_(na_|co_gdyby|popraw|do_celu)|^kalkulator_dopowiedz$/.test(n.name))?2:0)+(wGrupie.has(n.name)?1:0)})).filter(x=>x.ocena>0).sort((a,b)=>b.ocena-a.ocena||a.i-b.i)
  // Narzędzia trafione własnym słowem idą pierwsze. Miejsca, które zostają, dzieli się po równo między pasujące grupy (po jednym na zmianę),
  // żeby grupa stojąca wcześniej na liście nie zajęła całego limitu samą kolejnością.
  const pewne=oceny.filter(x=>x.ocena>=2).map(x=>x.n),ma=new Set(pewne.map(n=>n.name)),kolejki=grupy.map(([,g])=>g.narzedzia.map(pelnaNazwa).map(nz=>wszystkie.find(n=>n.name===nz)).filter(n=>n&&!ma.has(n.name))),reszta=[]
  for(let i=0;kolejki.some(k=>k.length>i);i++)for(const k of kolejki)if(k[i]&&!ma.has(k[i].name)){ma.add(k[i].name);reszta.push(k[i])}
  const wybrane=[...pewne,...reszta].slice(0,limit),nazwy=new Set(wybrane.map(n=>n.name))
  return {tryb:wybrane.length?'dobrane':'katalog',narzedzia:wybrane,katalog:wszystkie.filter(n=>!nazwy.has(n.name)).map(zdanie),dostepne:wszystkie.length}
}
export const rozmiarDoboru=d=>({narzedzia:rozmiar(d.narzedzia).tokeny,katalog:rozmiar(d.katalog).tokeny})
export const kontraktDoboru=()=>({kontrakt:KONTRAKT_DOBORU,limit:LIMIT,tryby:{dobrane:'model dostaje pełne definicje wybranych narzędzi; katalog reszty jest opcjonalny',katalog:'żadna reguła nie pasuje: model dostaje sam katalog i prosi o schemat po nazwie'},
  zasady:['dobór wybiera tylko spośród narzędzi dozwolonych przez zgody i stan wiedzy','narzędzie spoza wybranych nie jest zakazane: sterownik dosyła jego schemat, gdy model poda nazwę z katalogu','narzędzia korekty i odniesienia (rozmowa_na_*, co_gdyby, popraw, do_celu) oraz dopowiedzenie do krótkiej odpowiedzi (kalkulator_dopowiedz) wchodzą tylko wtedy, gdy rejestr ma obliczenie','reguły są słownikowe i polskie: zdanie w innym języku albo bez słów kluczowych kończy się katalogiem, nie zgadywaniem']})
