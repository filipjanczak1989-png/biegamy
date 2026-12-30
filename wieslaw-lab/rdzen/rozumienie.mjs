// Rozumienie wypowiedzi bez modelu: zamknięta lista zamiarów, mowa potoczna, literówki, skróty, sprostowania i odniesienia do rozmowy.
// Wynik: {zamiar, param, pewnosc, sprostowanie, odniesienie}. Zamiar „niejasne” znaczy: tu się kończą reguły (dalej model albo dopytanie).
// To warstwa laboratoryjna. W One rozumieniem zarządza Klaudiusz I (czeslaw/silnik.mjs i lista ZNACZENIA).
import {kanon} from './tekst.mjs'
import {kiedy} from './czas.mjs'

export const ZAMIARY=Object.freeze(['plan','trening','suma','tempo','rekord','start','porownanie','przelicz','zmiana-planu','zatwierdzenie','preferencja','pamiec-pokaz','pamiec-usun',
  'powitanie','podziekowanie','pozegnanie','zart','o-mnie','motywacja','wiedza','niejasne'])
const DYSTANS=t=>{
  let m
  if(/\bpolmaraton/.test(t))return 21097
  if(/\bmaraton/.test(t))return 42195
  if((m=/\b(\d+(?:[.,]\d+)?) ?km\b/.exec(t)))return Math.round(parseFloat(m[1].replace(',','.'))*1000)
  if((m=/\b(\d{3,5}) ?m\b/.exec(t)))return Number(m[1])
  return null
}
const sek=(a,b,c)=>c!==undefined?a*3600+b*60+c:a*60+b
function czasZeZdania(t){
  let m
  if((m=/\b(\d):(\d\d):(\d\d)\b/.exec(t)))return sek(+m[1],+m[2],+m[3])
  if((m=/\b(\d{1,3}):(\d\d)\b/.exec(t)))return sek(+m[1],+m[2])
  if((m=/\b(\d+) ?(?:h|godz\w*)(?: (\d+) ?min\w*)?/.exec(t)))return +m[1]*3600+(+m[2]||0)*60
  if((m=/\b(\d+) ?min\w*(?: (\d+) ?s\w*)?/.exec(t)))return +m[1]*60+(+m[2]||0)
  return null
}
const SPROSTOWANIE=/^(?:(?:nie+|sorry|sory|sorki|przepraszam|pomylka|zle|blad|poprawka|wroc|znaczy|to znaczy|tzn|w sensie|tfu|a nie|nie to|nie o to)\b[ ,]*)+(?:(?:mialem|mialam) na mysli|chodzilo mi o|chodzi mi o|pytalem o|pytalam o|mialo byc|chcialem zapytac o|chcialam zapytac o)?[ ,]*|^(?:mialem|mialam) na mysli[ ,]*|^chodzi(?:lo)? mi o[ ,]*|^mialo byc[ ,]*/
const ELIPSA=/^(?:a|i|no a|oraz|to a|a co z|a jak z|a jak|a co|co z)\b/
const ZAIMEK=/\bto (?:bylo|wyszlo|dalo|jest)\b|\b(?:ten|tamten|tego|tamtego|tym|tamtym) (?:trening\w*|bieg\w*|dzien|dnia|dniu)\b|\bwtedy\b|\btego dnia\b|\bon\b|\bnim\b|\bto samo\b|\bz tamtego\b/
const POWROT=/\bwroc\w*\b[^?]{0,20}\bdo\b|\bwracajac do\b|\bjeszcze (?:raz )?(?:o|co do|w sprawie)\b|\ba propos\b/

// Kolejność ma znaczenie: od najbardziej jednoznacznych.
const REGULY=[
  ['wiedza',/\bco to (?:jest|znaczy|sa|za)\b|\bco (?:znaczy|oznacza)\b|\bczym (?:jest|sa|sie rozni)\b|\bna czym polega\b|\bwytlumacz\w*|\bwyjasnij\w*|\bjaka (?:jest )?roznica\b/],
  ['pamiec-usun',/\bzapomnij\b|\b(?:usun|skasuj|wyczysc|wymaz|wykasuj)\w* (?:\w+ ){0,2}(?:pamiec|rozmow\w*|histori\w*|wszystko o mnie|to co o mnie|moje dane z rozmow\w*)/],
  ['pamiec-pokaz',/\bco (?:ty )?(?:o mnie )?(?:pamietasz|zapamietal\w*)|\bco (?:ty )?o mnie wiesz|\bco wiesz o mnie|\bpokaz\w* (?:mi )?(?:pamiec|co pamietasz)|\bjakie masz o mnie|\bco masz zapisane/],
  ['preferencja',/\b(?:mow|odpowiadaj|pisz|gadaj|badz)\w* (?:\w+ ){0,2}(?:krocej|krotko|krotsz\w*|zwiezl\w*|konkretn\w*|mniej|dluzej|wiecej|szczegolow\w*|dokladn\w*|powazn\w*|rzeczow\w*|ciepl\w*|z humorem|zabawn\w*)|\b(?:bez|daruj sobie|odpusc|przestan|nie) (?:\w+ )?(?:zart\w*|dowcip\w*|humor\w*|smiesz\w*)|\b(?:wiecej|mozesz|wlacz|lubie) (?:\w+ )?(?:zart\w*|humor\w*|dowcip\w*|zartowac)|\bza duzo gadasz\b|\bnie gadaj tyle\b|\brozgadal\w* sie\b|\b(?:mow|zwracaj sie|nazywaj|wolaj)\w* (?:do mnie|mnie|mi|na mnie)\b/],
  ['zatwierdzenie',/^(?:tak )?(?:zatwierdz\w*|potwierdz\w*|akceptuj\w*|zgadzam sie|zrob to|wprowadz to|zapisz to|dawaj|rob)\b/],
  ['zmiana-planu',/\b(?:dodaj|dopisz|wpisz|przesun|przenies|przeloz|skroc|wydluz|zamien|zmien|usun|skasuj|odwolaj|zaplanuj|wyrzuc|wstaw|ulozysz|uloz|zmniejsz|zwieksz|przestaw)\w*\b(?=.*\b(?:trening\w*|bieg\w*|plan\w*|interwal\w*|wybieganie|rozbieganie|jutro|dzis|sobot\w*|niedziel\w*|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|km|tydzien|tygodni\w*|dzien wolny|wolne)\b)|\bchce (?:miec )?(?:wolne|odpoczac|dzien wolny)\b|\bnie dam rady (?:jutro|dzis|w \w+) (?:biegac|pobiegac|trenowac)\b|\bmozemy (?:to )?(?:przesunac|przelozyc|zamienic)\b/],
  ['przelicz',/\b(?:jakie|ile|jakim) (?:to )?(?:bedzie |jest |wychodzi |wyjdzie )?temp\w*\b.*\b\d+(?:[.,]\d+)? ?km\b.*\b\d+(?::\d\d| ?min| ?h| ?godz)|\b\d+(?:[.,]\d+)? ?km\b.*\b(?:w|na) \d+(?::\d\d| ?min| ?h| ?godz)\w*\b.*\b(?:temp\w*|na km|wychodzi|to ile)|\bile (?:czasu )?(?:zajmie|potrwa|wyjdzie|bede biegl\w*|bede biec|zejdzie)\b.*\b\d+(?:[.,]\d+)? ?km\b.*\b(?:po|temp\w*)\b ?\d:\d\d|\b\d+(?:[.,]\d+)? ?km\b.*\bpo \d:\d\d\b.*\b(?:ile|jaki czas|to bedzie)|\b(?:polmaraton|maraton)\b.*\b(?:po|w tempie) \d:\d\d\b|\bprzelicz\w*\b/],
  ['rekord',/\brekord\w*|\bnajlepsz\w* (?:czas\w*|wynik\w*)|\bnajszybsz\w*|\bile mam na \d+ ?km\b|\bmoj\w* (?:najlepszy|top)\b/],
  ['start',/\bstart\w*\b|\bkiedy (?:biegne|startuje|mam bieg)\b|\bile (?:dni |czasu |tygodni )?(?:zostalo )?do (?:\w+ )?(?:startu|maratonu|polmaratonu|biegu)\b|\bdo czego (?:sie )?(?:szykuje|przygotowuje|trenuje)\b/],
  ['porownanie',/\bporownaj\w*|\bporownani\w*|\bw porownaniu\b|\b(?:wiecej|mniej|lepiej|gorzej|szybciej|wolniej) (?:niz|czy|od)\b|\bczy (?:biegam|robie|zrobilem|zrobilam) (?:wiecej|mniej)\b|\bjak (?:wypadam|wypada)\b.*\b(?:do|wzgledem)\b|\bvs\b|\bversus\b|\bprogres\w*|\bidzie (?:mi )?(?:do przodu|w gore|lepiej)\b/],
  ['plan',/\bw planie\b|\bplan\w*\b|\b(?:co|jaki\w*) (?:\w+ )?(?:mam|jest|bedzie|czeka|robimy|robie|biegam|biegamy|lecimy|trenuje|trenujemy)\b(?!.*\b(?:rekord|temp)\w*)(?=.*\b(?:dzis|jutro|pojutrze|tydzien|tygodni\w*|weekend\w*|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|teraz|zrobienia|grafiku|rozpisce|rozpiske)\b)|\bco (?:mnie|nas) czeka\b|\bjaki trening\b|\bco (?:dzis|jutro|pojutrze)\b|\bdo zrobienia\b|\bco teraz\b|\bco (?:mam )?(?:pobiegac|biegac|zrobic)\b|\brozpisk\w*|\bgrafik\w*|\bjaka jednostka\b/],
  ['tempo',/\btemp\w*\b|\bjak szybko\b|\bmin\w* na km\b|\bna km\b|\bz jaka predkoscia\b|\bpo ile (?:bieglem|bieglam|lecialem|lecialam|szlo|wyszlo)\b|\bjaka srednia\b/],
  ['suma',/\bile (?:\w+ ){0,3}?(?:km|razy|trening\w*|bieg\w*|godzin\w*|czasu)\b|\bile (?:\w+ )?(?:przebieg\w*|wybiega\w*|nabiega\w*|natluk\w*|nakrec\w*|zrobil\w*|wyszlo|uzbieral\w*|nazbieral\w*|wpadlo|pekl\w*)\b|\bjaki (?:\w+ )?(?:kilometraz|dystans|przebieg|bilans|wynik tygodnia)\b|\bkilometraz\w*|\bpodsumuj\w*|\bpodsumowani\w*|\bbilans\w*|\bjak (?:mi )?(?:poszedl|minal|wygladal|wyszedl) (?:\w+ )?(?:tydzien|miesiac|rok)\b|\b(?:lacznie|razem|w sumie)\b.*\bkm\b|\bkm\b.*\b(?:lacznie|razem|w sumie)\b|\bstatystyk\w*|\bobjetosc\w*/],
  ['trening',/\bco (?:\w+ )?(?:biegal\w*|robil\w*|bylo|zrobil\w*|trenowal\w*|pobiegl\w*|przebiegl\w*)\b|\bjak (?:mi )?(?:poszlo|poszedl|wyszlo|wyszedl|bylo|wypadl\w*)\b|\bostatni\w* (?:trening\w*|bieg\w*|raz)\b|\bpokaz\w* (?:mi )?(?:trening|bieg)\b|\b(?:trening|bieg)\w* (?:z|ze) \b|\bprzeanalizuj\w*|\banaliz\w*|\bopowiedz\w* (?:mi )?o (?:trening|bieg)\w*|\bbiegal\w* (?:wczoraj|przedwczoraj|w \w+)\b|\bczy (?:ja )?(?:biegal\w*|trenowal\w*)\b|\bco (?:wczoraj|przedwczoraj)\b|\bjak (?:wczoraj|przedwczoraj)\b/],
  ['motywacja',/\bnie chce mi sie\b(?! zyc)|\bbrak (?:mi )?motywacj\w*|\bzmotywuj\w*|\bleniwi?ec\w*|\bnie mam (?:sily|ochoty|checi|weny)\b(?! (?:zyc|dalej zyc))|\bkopa na rozped\b|\bdaj (?:mi )?kopa\b|\bpo co (?:ja )?(?:w ogole )?biegam\b|\bleje\b.*\b(?:isc|biegac)\b|\bpada\b.*\b(?:isc|biegac)\b/],
  ['zart',/\b(?:opowiedz|powiedz|zapodaj|dawaj|rzuc|masz)\w* (?:\w+ )?(?:zart\w*|dowcip\w*|kawal\w*|suchar\w*|cos smiesznego)\b|\brozsmiesz\w*|\bsuchar\w*\b/],
  ['o-mnie',/\bkim (?:ty )?jestes\b|\bco (?:ty )?(?:umiesz|potrafisz)\b|\bw czym (?:mi )?(?:mozesz )?pomo\w*|\bjak (?:ty )?dzialasz\b|\bjestes (?:robotem|botem|czlowiekiem|ai|sztuczna)\b|\bpomoc\b$|\bco mozesz\b|\bjak masz na imie\b/],
  ['wiedza',/\bco to (?:jest|znaczy|sa)\b|\bco znaczy\b|\bczym (?:jest|sa|sie rozni)\b|\bjak (?:sie )?(?:robi|zrobic|biegac|oddychac|rozgrzac|rozgrzewac|rozciagac|przygotowac|zaczac|poprawic|trenowac|regenerowac)\b|\bdlaczego\b|\bczemu\b|\bczy warto\b|\bczy (?:mozna|powinienem|powinnam|lepiej|trzeba|moge)\b|\bile powin\w*|\bna czym polega\b|\bjaka roznica\b|\bpo co (?:sie )?(?:robi|biega)\b|\bwytlumacz\w*|\bwyjasnij\w*/],
  ['podziekowanie',/\bdzieki\b|\bdziekuje\b|\bdziekowka\b|\bsuper\b|\bswietnie\b|\bextra\b|\bekstra\b|\bspoko\b|\bdobra robota\b|\bjestes wielki\b|\bmega\b/],
  ['pozegnanie',/\bna razie\b|\bdo zobaczenia\b|\bdo uslyszenia\b|\bpa+\b|\bdobranoc\b|\bnarka\b|\bnara\b|\bkoncze\b|\bdo jutra\b|\btrzymaj sie\b|\blece\b$|\bspadam\b/],
  ['powitanie',/^(?:czesc|dzien dobry|dobry wieczor|witaj|halo|jestes tam|jestes)\b|\bco slychac\b|\bjak leci\b|\bco tam\b|\bjak sie masz\b/]
]
const PYTA_O_PRZESZLOSC=/\b(?:\w+l[ae]m|bylo|poszlo|poszedl|wyszlo|zeszl\w*|poprzedni\w*|ubiegl\w*|ostatni\w*|wczoraj|przedwczoraj|temu)\b/

function parametry(t,zamiar,dzis){
  const naprzod=zamiar==='plan'||zamiar==='zmiana-planu'||zamiar==='start'
  if(zamiar==='porownanie'&&/\b(?:ten|tym|biezac\w*|obecn\w*)\b/.test(t))t=t.replace(/\b(?:z|ze|do|a|i|niz|czy|od|wzgledem) (?:tym )?(?:zeszl|poprzedni|ubiegl|ostatni|tamt|minion)\w*(?: (?:tydzien|tygodni\w*|miesiac\w*))?/,' ')
  const k=kiedy(t,dzis,naprzod&&!PYTA_O_PRZESZLOSC.test(t)?'naprzod':'wstecz'),p={...(k??{})},d=DYSTANS(t)
  if(d&&['rekord','przelicz','zmiana-planu'].includes(zamiar))p.metry=d
  if(zamiar==='przelicz'){
    const bez=t.replace(/\b\d+(?:[.,]\d+)? ?km\b/,' '),tempoM=/\b(?:po|temp\w*|w tempie) ?(\d):(\d\d)\b/.exec(bez)
    if(tempoM)p.tempoS=sek(+tempoM[1],+tempoM[2])
    else{const c=czasZeZdania(bez);if(c)p.sekundy=c}
  }
  if(zamiar==='preferencja')Object.assign(p,preferencja(t))
  if(zamiar==='pamiec-usun')p.co=/\bwszystko\b|\bcal\w* pamiec|\bo mnie\b/.test(t)?'wszystko':/\bpreferenc|\bustawieni/.test(t)?'preferencje':'rozmowy'
  if(zamiar==='zmiana-planu')p.opis=t
  return p
}
function preferencja(t){
  if(/\b(?:krocej|krotko|krotsz\w*|zwiezl\w*|konkretn\w*|mniej)\b|\bza duzo gadasz\b|\bnie gadaj tyle\b|\brozgadal/.test(t))return {nazwa:'gadatliwosc',wartosc:1}
  if(/\b(?:dluzej|wiecej|szczegolow\w*|dokladn\w*)\b/.test(t)&&!/\bzart|humor|dowcip/.test(t))return {nazwa:'gadatliwosc',wartosc:3}
  if(/\b(?:bez|daruj|odpusc|przestan|nie) (?:\w+ )?(?:zart|dowcip|humor|smiesz)|\bpowazn|\brzeczow/.test(t))return {nazwa:'osobowosc',wartosc:0}
  if(/\bzart|\bhumor|\bdowcip|\bzabawn/.test(t))return {nazwa:'osobowosc',wartosc:2}
  if(/\bciepl/.test(t))return {nazwa:'osobowosc',wartosc:1}
  const m=/\b(?:do mnie|mnie|mi|na mnie) (?:per |po imieniu |jako )?([a-z]{2,20})\b/.exec(t)
  return m?{nazwa:'zwrot',wartosc:m[1][0].toUpperCase()+m[1].slice(1)}:{}
}
const zReguly=t=>REGULY.find(([,r])=>r.test(t))?.[0]??null
const maCzas=p=>p.dzien!==undefined||p.okres!==undefined

// kontekst: {dzis, fokus:{zamiar,param}|null, temat:zamiar=>param|null}
export function rozumienie(tekst,{dzis,fokus=null,temat=()=>null}={}){
  let t=kanon(tekst),sprostowanie=false,odniesienie=false
  const m=SPROSTOWANIE.exec(t)
  if(m&&m[0].trim()&&fokus){sprostowanie=true;t=t.slice(m[0].length).trim()}
  const pytanie=t.replace(/ \?/g,'').trim(),slow=pytanie?pytanie.split(' ').length:0
  let zamiar=zReguly(pytanie)
  const elipsa=ELIPSA.test(pytanie)||slow<=3
  // Powrót do wcześniejszego tematu: „wróćmy do planu”.
  if(POWROT.test(pytanie)&&zamiar){
    const p=parametry(pytanie,zamiar,dzis),dawny=temat(zamiar)
    if(!maCzas(p)&&dawny)return {zamiar,param:{...dawny,...p},pewnosc:.8,sprostowanie,odniesienie:true,kanon:t}
  }
  // „a w tym?”, „a w zeszłym?” po pytaniu o tydzień albo miesiąc: brakujące słowo bierzemy z rozmowy.
  const okresFokusa=fokus?.param?.okres
  let pelne=pytanie
  if(okresFokusa&&/\b(?:tym|biezacym|obecnym|zeszlym|poprzednim|ubieglym|przyszlym|nastepnym)\b/.test(pytanie)&&!/\btydzien|\btygodni|\bmiesiac|\broku\b/.test(pytanie))
    pelne=pytanie+((Date.parse(okresFokusa.do)-Date.parse(okresFokusa.od))/86400000<=7?' tygodniu':' miesiacu')
  if(!zamiar&&fokus&&(sprostowanie||elipsa||ZAIMEK.test(pytanie))){
    // Sam parametr: „a wczoraj?”, „nie, we wtorek”, „a na dychę?”.
    const p=parametry(pelne,fokus.zamiar,dzis)
    if(Object.keys(p).length||ZAIMEK.test(pytanie)){
      const stare={...fokus.param}
      if(maCzas(p)){delete stare.dzien;delete stare.okres}
      return {zamiar:fokus.zamiar,param:{...stare,...p},pewnosc:.75,sprostowanie,odniesienie:true,kanon:t}
    }
  }
  if(!zamiar)return {zamiar:'niejasne',param:{},pewnosc:0,sprostowanie,odniesienie,kanon:t}
  let param=parametry(pelne,zamiar,dzis)
  // Nowy aspekt starego tematu: „a tempo?”, „a ile to było kilometrów?”, „jak mi wtedy poszło”.
  if(fokus&&!POWROT.test(pytanie)&&!maCzas(param)&&(elipsa||ZAIMEK.test(pytanie)||sprostowanie)&&['tempo','suma','trening','porownanie','plan'].includes(zamiar)&&maCzas(fokus.param)){
    const {dzien,okres}=fokus.param
    if(zamiar==='suma'&&dzien!==undefined)zamiar='trening'
    param={...param,...(dzien!==undefined?{dzien}:{}),...(okres!==undefined?{okres}:{})}
    odniesienie=true
  }
  return {zamiar,param,pewnosc:sprostowanie||odniesienie?.8:.9,sprostowanie,odniesienie,kanon:t}
}
