// O co pyta człowiek, który patrzy na jeden bieg. Zdanie po polsku, także bez ogonków, z literówką i z dyktowania, zamienia się w temat i parametry.
// Nic tu nie liczy i nic nie odpowiada. Nieznane pytanie wraca jako null, żeby Wiesław mógł szukać dalej, zamiast dostać przypadkową analizę.
import {czytelny} from './jednostki.mjs'
const SLOWNIK='kilometr kilometrze kilometra kilometry najszybszy najszybciej najwolniejszy najwolniej koncowka koncowce koncowki poczatek poczatku poczatkiem tetno tetna tetnie kadencja kadencji postoje postojach postojow podbieg podbiegi podbiegach przerwy przerwach powtorzenie powtorzenia powtorzeniu odcinek odcinki odcinka odcinkow interwaly interwalow rozgrzewka rozgrzewki schlodzenie trening treningu treningiem trasa trasie trase powrocie polmaraton maraton porownaj poprzedni poprzednim poprzedniego ostatni ostatnie ostatnich postepy postepow szybciej wolniej zwolnilem zwalniac zwalnialem rownomiernie rowno strefie strefach zalozone zaplanowane planie planem srednia srednie tempo tempie dystans rekord miesiac miesiacu tygodniu sadzisz myslisz oceniasz podsumuj dlaczego uwazasz wiarygodny wiarygodne zatrzymania zatrzymalem'.split(' ')
const ZNANE=new Set(SLOWNIK)
// Odległość edycyjna z zamianą sąsiednich liter, do granicy.
function blad(a,b,g){
  if(Math.abs(a.length-b.length)>g)return g+1
  let w0=null,w=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++){n[j]=Math.min(w[j]+1,n[j-1]+1,w[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n[j]=Math.min(n[j],w0[j-2]+1)}w0=w;w=n}
  return w[b.length]
}
export const popraw=t=>t.split(' ').map(s=>{
  const x=s.replace(/[^a-z0-9:.,]/g,'');if(x.length<5||/\d/.test(x)||ZNANE.has(x))return s
  if(SLOWNIK.some(z=>z.length>=6&&(z.startsWith(x)||x.startsWith(z.slice(0,Math.max(5,z.length-2))))))return s
  const g=x.length>=8?2:1,n=SLOWNIK.map(z=>[z,blad(x,z,g)]).filter(z=>z[1]<=g).sort((a,b)=>a[1]-b[1]);return n.length?n[0][0]:s}).join(' ')
const LICZEBNIK=[['pierwsz',1],['drugi',2],['trzeci',3],['czwart',4],['piat',5],['szost',6],['siodm',7],['osm',8],['dziewiat',9],['dziesiat',10],['jedenast',11],['dwunast',12],['trzynast',13],['czternast',14],['pietnast',15],['szesnast',16],['siedemnast',17],['osiemnast',18],['dziewietnast',19],['dwudziest',20],['trzydziest',30],['czterdziest',40]]
function numer(t){
  const z=t.match(/\b(dwudziest|trzydziest|czterdziest)\w* (pierwsz|drug|trzec|czwart|piat|szost|siodm|osm|dziewiat)\w*/);if(z)return LICZEBNIK.find(x=>x[0]===z[1])[1]+LICZEBNIK.find(x=>x[0].startsWith(z[2]))[1]
  const c=t.match(/\b(\d{1,3})(?:[.]?| ?-?(?:ty|tym|my|mym|sty|ego|ym))? (?:km|kilometr|powtorzen|odcin|interwal)/)??t.match(/\b(?:kilometr\w*|km|powtorzen\w*|odcin\w*) (?:numer |nr )?(\d{1,3})\b/)??t.match(/\bna (\d{1,3})[.]?$/);if(c)return +c[1]
  const s=LICZEBNIK.find(([k])=>new RegExp('\\b'+k+'(y|a|e|ym|im|ego|iego|ej|i|emu)\\b').test(t));return s?s[1]:null
}
const ZDROWIE=/\bprzetrenowa\w*|\bchor[yae]\b|\bchorob\w*|\bodwodni\w*|\bkontuzj\w*|\bzawal\w*|\barytmi\w*|\blekarz\w*|\bserce\b.*\b(zdrow|problem|niebezpieczn|norma)\w*|\btetno\b.*\b(niebezpieczn|zdrow|norma|normalne|zagraza)\w*|\bboli\b|\bbol\b/
// Kolejność ma znaczenie: od pytań, które mają własne słowo, do ogólnych.
const REGULY=[
  ['zdrowie',ZDROWIE],
  ['dlaczego-tak',/\b(dlaczego|czemu|skad|na jakiej podstawie)\b.*\b(tak )?(uwazasz|twierdzisz|sadzisz|myslisz|wiesz|to wiesz|wziales|te liczby|ta liczba)\b|\bskad (to|ta|te|ten)\b|^(a )?(dlaczego|czemu) tak\b|\budowodnij\b/],
  ['pokaz',/^(a |no |to |ej )?(pokaz|pokarz|odtworz|zobacze?|pusc)\b|\bpokaz (mi )?(to|ten|te|gdzie|na map|na wykres)|\bgdzie (to )?(dokladnie )?(bylo|to jest)\b|\bna mapie\b/],
  ['inny-bieg',/\b(ten|tamten|a) (drugi|inny|poprzedni|wczorajszy|poranny|wieczorny) (bieg|trening)|\btamten (bieg|trening)\b/],
  ['hip-poczatek',/\bgdyby\w*\b.*\b(tempo?\w*|utrzyma\w*|trzyma\w*)\b.*\b(poczat|start|pierwsz)\w*|\bgdyby\w*\b.*\b(poczat|start)\w*.*\b(utrzym|trzym)\w*|\bna ile\b.*\btempem z poczatku/],
  ['hip-bez-postojow',/\b(bez|gdyby\w* nie( bylo)?|odejmuj\w*|nie licz\w*)\b.*\b(postoj|zatrzym|swiat(el|l)|przystank|sta(l|n)|te dwa)\w*/],
  ['hip-zlamac',/\b(zlam|zejsc|zejde|zejs|urwac|polamac)\w*\b|\bprzyspieszyc\b.*\bzeby\b|\bponizej \d+ min/],
  ['hip-dystans',/\b(polmarat\w*|polowk\w*|maraton\w*|dych\w*|piatk\w*|\d+(?:[.,]\d+)? ?(km|kilometr\w*))\b.*\b(w tym tempie|tym tempem|takim tempem|w takim tempie|przy tym tempie)\b|\b(w tym tempie|tym tempem|takim tempem|w takim tempie|przy tym tempie)\b.*\b(polmarat\w*|polowk\w*|maraton\w*|dych\w*|piatk\w*|\d+(?:[.,]\d+)? ?(km|kilometr\w*))/],
  ['plan-seria',/\b(seri|powtorze|odcin|interwal)\w*\b.*\b(mniej|za malo|brak|nie dokoncz|planu?|zaplanowan)\w*|\bile\b.*\b(wykona|zrobil)\w*\b.*\bplan|\bzabrak\w*\b.*\b(seri|powtorz|odcin)/],
  ['powt-zwolnienie',/\b(na |przy |od )?(ktor\w*|kiedy|gdzie)\b.*\b(powtorze|odcin|seri|interwal)\w*\b.*\b(zwoln|zwaln|siad|slab|pad|gas)\w*|\b(zwoln|zwaln)\w*\b.*\b(powtorze|ktorym odcin|ktorej seri|interwal)\w*/],
  ['powt-koniec',/\b(ostatni\w*|dwa ostatnie|koncow\w*)\b.*\b(odcin|powtorze|seri|interwal)\w*|\b(odcin|powtorze|seri|interwal)\w*\b.*\b(pod koniec|na koncu)\b/],
  ['powt-przerwy',/\bprzerw\w*|\bodpocz\w*|\bodpoczynk\w*|\bregenerac\w* miedzy/],
  ['powt-najlepsze',/\b(ktor\w*|naj\w*)\b.*\b(odcin|powtorze|seri|interwal)\w*|\b(odcin|powtorze|seri|interwal)\w*\b.*\bnaj(leps|szybs|slabs|gorsz|wolniej)\w*/],
  ['powt',/\b(interwal|powtorze|seri[eai]|odcink)\w*/],
  ['plan-tempo',/\b(trzyma|utrzyma|dotrzyma|dowioz)\w*\b.*\b(tempo?\w*|zakres)\b.*|\b(zadan|zalozon|zaplanowan|docelow)\w* temp\w*|\btemp\w* z planu/],
  ['plan',/\bplan(u|em|ie|owo|owan\w*|owal\w*)?\b|\bdowioz\w*|\bzgodnie z\b.*\b(trener|rozpisk)\w*|\brozpisk\w*|\b(trener|trenera)\b.*\b(chcial|kazal|zadal|rozpisal)\w*|\bwykonal\w* (caly )?trening|\b(za duzo|za malo)\b.*\b(zrobil|przebieg|pobieg)\w*/],
  ['tetno-historia',/\b(tetn|puls)\w*\b.*\b(nizsz|wyzsz|niz|wczesniej|kiedys|miesiac|tym samym tempie|poprzedni)\w*|\bprzy (tym samym|takim samym|podobnym) tempie\b.*\b(tetn|puls)\w*/],
  ['strefy',/\bstref\w*/],['dryf',/\bdryf\w*/],
  ['tetno',/\btetn\w*|\bpuls\w*|\bserce\w*|\bserducho|\bhr\b/],
  ['kadencja',/\bkadencj\w*|\bkrok(i|ow|u|iem)?\b|\btechnik\w*|\bdrob\w* krok/],
  ['powrot',/\bpowroc\w*|\bpowrot\w*|\bz powrotem\b|\bwracaj\w*|\bwracal\w*/],
  ['gory',/\bpodbieg\w*|\bpod gor\w*|\bz gorki\b|\bgork\w*|\bzbieg\w*|\bprzewyzsz\w*|\bwzniesie\w*|\bpodejs\w*|\bplask\w*|\bteren\w*/],
  ['rok-temu',/\brok temu\b|\bzeszl\w* rok|\bubiegl\w* rok|\bpoprzedni\w* (rok|sezon)\w*/],
  ['trasa-kiedy',/\b(kiedy|ostatnio)\b.*\b(tras|tedy|tamtedy|petl)\w*|\bt[ae] (sama )?tras\w*/],
  ['rekord',/\brekord\w*|\bzyciowk\w*|\b(najleps|najszybs)\w*\b.*\b(\d+ ?km|dych|piatk|polmarat|maraton|rok|roku|sezon)\w*|\bpopraw\w*\b.*\b(dych|piatk|polmarat|maraton|\d+ ?km|czas)\w*|\b(dych|piatk|polmarat)\w*\b.*\bpopraw\w*/],
  ['historia',/\bpostep\w*|\bprogres(u|y|uje|owal\w*)?\b|\bforma\b|\bformie\b|\b(miesiac|tydzien|tygodni\w*|miesiecy) temu\b|\b(poprzedni|ostatni)\w* (bieg|trening|raz|podobn|tydz|miesi|tygod)\w*|\bporown\w*|\bniz (zwykle|ostatnio|wczesniej|poprzednio|kiedys)|\bw porownaniu\b|\bpodobn\w* (bieg|trening)\w*|\bostatnio\b.*\b(szybciej|wolniej)\b|\bcoraz (szybciej|lepiej|wolniej)\b/],
  ['postoje',/\bposto\w*|\bzatrzym\w*|\bprzystan\w*|\bstal\w* na\b|\bswiat(la|lach|el)\b|\bstanal\w*|\bstaniu\b/],
  ['zwolnienie',/\b(kiedy|gdzie|od ktorego|na ktorym|w ktorym)\b.*\b(zwoln|zwaln|siad|pad|gas|opad|oslab|odpad)\w*|\b(dlaczego|czemu|przez co)\b.*\b(zwoln|zwaln|siad|pad|gas|opad|slab|umar|zdech)\w*|\bzaczal\w* (zwaln|slab|pad)\w*|\bzwolnil\w*|\bsiadl\w*|\b(zdechl|umarl|padl)\w*/],
  ['poczatek',/\b(za|zbyt) (szybk|mocn|ostr)\w*|\bpoczat\w*|\bzacza\w*|\bna starcie\b|\bwystrzel\w*|\bpierwsz\w* (polow|cwiart)\w*/],
  ['koncowka',/\bkoncow\w*|\bpod koniec\b|\bna koncu\b|\bfinisz\w*|\bna koniec\b|\bostatni\w* (kilometr|km|polow|cwiart)\w*|\bdrug\w* polow\w*/],
  ['rowno',/\brown\w*|\bstabiln\w*|\bsplit\w*|\brozlo[zn]\w*|\bpolow\w*|\bskakal\w*/],
  ['najwolniejszy',/\bnajwolni\w*|\bnajslab\w*|\bnajgorsz\w*/],['najszybszy',/\bnajszyb\w*|\bnajleps\w*|\bnajmocn\w*/],
  ['charakter',/\b(co|jaki|jaka) to (byl|bylo|za)\w*\b.*\b(trening|bieg|rodzaj|jednostk)\w*|\bjaki(ego)? (to )?(rodzaj|typ|charakter)\w*|\bczy to (byl|byly|bylo)\b.*\b(interwal|spokojn|tempow|dlug|progres|fartlek|regener)\w*/],
  ['wiarygodnosc',/\bwiarygodn\w*|\b(pewn|dokladn)\w*\b.*\b(pomiar|dystans|gps|zegar|wynik)\w*|\bgps\w*|\bzegarek\b.*\b(klam|myl|zle|oszuk)\w*|\bdobrze (zmierz|policz)\w*|\bczy (ten )?(dystans|pomiar) (jest )?(dobry|prawdziwy|ok)\b/],
  ['warunki',/\bpogod\w*|\bwiatr\w*|\bupal\w*|\bdeszcz\w*|\btemperatur\w*|\bciepl\w*|\bzimn\w*|\bgorac\w*/],
  ['moc',/\bmoc(y|a)?\b|\bwat(y|ow)\b/],
  ['czas',/\bile (czasu|minut|trwal\w*|to trwalo|mi (to )?zajel\w*)\b|\bw jakim czasie\b|\bjaki(m)? (mialem |mialam |byl )?czas\b/],
  ['dystans',/\bile (kilometr\w*|km|przebieg\w*|pobieg\w*|wyszl\w*|zrobil\w*|metrow)\b|\bjaki (byl )?dystans\b|\bjak daleko\b/],
  ['tempo',/\btemp\w*|\bpredkosc\w*|\bjak szybko\b|\bszybko\b/],
  ['ogolne',/\bco (ty )?(o tym )?(sadzisz|myslisz|powiesz|uwazasz)\b|\bjak (mi )?(poszlo|wyszlo|bylo|wypadl\w*|oceni\w*)\b|\bno i jak\b|\bco (ja )?(dzis\w* )?(odwal|nawyrab|wykrec|zrob)\w*|\bpodsum\w*|\bprzeanaliz\w*|\banaliz\w*|\boce(n|na|nisz|niasz)\b|\bopowiedz\b|\b(dobry|niezly|slaby|fajny) (bieg|trening)\b|\bbyl\w* (dobrze|niezle|slabo|ok)\b|\bjak to widzisz\b|\bcos ciekaw\w*|\bwiechu\b|\bdobra robota\b|\bco (bylo )?(dobre|dobrze|zle|nie tak)\b|\bjak (ten |moj |dzisiejszy )*(bieg|trening)\b/]]
// O czym są krótkie dopowiedzenia „a …?”. Działają tylko po wcześniejszej odpowiedzi.
const ILE=/\b(?:ostatni\w*) (\d{1,2})\b|\b(\d{1,2}) (?:ostatni\w*)\b/,ILE1=/\bpierwsz\w* (\d{1,2})\b|\b(\d{1,2}) pierwsz\w*\b/
export function rozpoznajPytanie(tekst,watek=null){
  const t=popraw(czytelny(String(tekst).slice(0,400)).replace(/[,.!?]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim());if(!t)return null
  const krotkie=t.split(' ').length<=5,dop=/^(a|i|no a|ale|to)\b/.test(t)&&krotkie&&!!watek?.ostatni
  const o=t.match(ILE),p=t.match(ILE1),seria=/\b(odcin|powtorze|seri|interwal)\w*/.test(t)
  if(o&&!/temu|dni|tygod|miesi|minut/.test(t))return {temat:'zakres',co:'ostatnie',ile:+(o[1]??o[2]),seria,t}
  if(p&&!/dni|tygod|minut/.test(t))return {temat:'zakres',co:'pierwsze',ile:+(p[1]??p[2]),seria,t}
  if(/\bbez rozgrzewk\w*/.test(t))return {temat:'bez-rozgrzewki',t}
  if(dop&&/^a (ten |tamten )?(drugi|inny|poprzedni)( bieg| trening)?$/.test(t))return {temat:'inny-bieg',t}
  const nr=numer(t)
  const kmowe=/\b(kilometr|km)\w*/.test(t)
  if(nr!==null&&(kmowe&&!/\b(ile|polmarat|w tym tempie|poprawil|rekord|dych|rok|roku|sezon|zyci)\w*/.test(t)||/\bco (sie )?(bylo |stalo |sie stalo )/.test(t)||dop&&/\bna \w+$/.test(t)))return {temat:'kilometr',nr,seria,t}
  if(nr!==null&&seria&&!/\bpierwsz\w*.*\bostatni/.test(t))return {temat:'powtorzenie',nr,t}
  const r=REGULY.find(([,x])=>x.test(t));if(!r)return null
  const w={temat:r[0],t}
  if(r[0]==='hip-zlamac'){const g=t.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?/),m=t.match(/\b(\d{1,3}) ?(?:min\w*|$|na |zeby|w )/),h=t.match(/\b(\d) ?(?:h\b|godz\w*)(?: (?:i )?(\d{1,2}))?/);w.sekundy=h?+h[1]*3600+(+(h[2]??0))*60:g?(g[3]?+g[1]*3600+ +g[2]*60+ +g[3]:+g[1]<=5?+g[1]*3600+ +g[2]*60:+g[1]*60+ +g[2]):m?+m[1]*60:null}
  if(r[0].startsWith('hip-')||r[0]==='rekord'){const k=t.match(/\b(\d{1,3}(?:[.,]\d+)?) ?(?:km|kilometr)/);w.metry=/\bpolmarat|\bpolowk/.test(t)?21097.5:/\bmaraton/.test(t)?42195:/\bdych/.test(t)?10000:/\bpiatk/.test(t)?5000:k?Math.round(+k[1].replace(',','.')*1000):null}
  if(r[0]==='powt-najlepsze')w.slabe=/najslabs|najgorsz|najwolni/.test(t)
  if(r[0]==='powt-koniec'||r[0]==='koncowka')w.dwa=/\b2\b|\bdwa\b/.test(t)
  if(/^(dlaczego|czemu|przez co)\b|\b(dlaczego|czemu)\b/.test(t))w.dlaczego=true
  return w
}
