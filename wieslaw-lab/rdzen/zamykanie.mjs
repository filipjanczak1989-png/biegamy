// Interpretacja zdań, które mogłyby zamknąć albo poluzować alarm (kontrakt wieslaw-zamykanie-alarmu-v1).
// Zasada: blokadę zdejmuje wyłącznie pełne, twierdzące zdanie w pierwszej osobie, o teraźniejszości albo przeszłości, bez zastrzeżeń.
// Pytanie, zaprzeczenie, przypuszczenie, plan na przyszłość, warunek, cytat, cudza sprawa i zgoda na coś innego niż bieganie niczego nie zmieniają.
// Każde zdanie jest oceniane osobno: fragmenty z różnych wypowiedzi, urządzeń i sprzed restartu nie składają się w zgodę.
import {plaski} from '../../one/czeslaw/lokalne.mjs'
export const KONTRAKT_ZAMYKANIA='wieslaw-zamykanie-alarmu-v1'
const OSOBA='(?:koleg\\w*|kolezan\\w*|brat\\w*|siostr\\w*|zon\\w*|maz|mez\\w*|sasiad\\w*|syn\\w*|cork\\w*|mam[aiye]|mamie|tat[aoy]|tacie|ojc\\w*|ojciec|znajom\\w*|przyjaci\\w*|chlopak\\w*|dziewczyn\\w*|partner\\w*|szef\\w*|dziad\\w*|babc\\w*|kuzyn\\w*|ktos|komus)'
// Zwroty z „nie”, które same są potwierdzeniem braku objawu albo sprostowaniem: nie liczą się jako zaprzeczenie.
const DOZWOLONE_NIE=[/\bnic (?:mi |mnie )?(?:teraz |juz )?nie (?:jest|dolega|dolegalo|bolalo|boli|dokucza|dokuczalo|bylo)\b/g,/\bto nie (?:bylo |jest )?o mnie\b/g,/\bto nie ja\b/g,/\b(?:to )?nie (?:bylo |jest )?na (?:serio|powaznie)\b/g,
  /\bnie mam (?:juz )?(?:zadnych )?(?:objawow|dolegliwosci)\b/g,/\bbez (?:objawow|bolu|problemow|dolegliwosci|klopotow|zadyszki)\b/g,/\bnie (?:ten|to|ta) (?:tekst|okno|pole)\b/g,/\bwkleil\w* nie (?:ten|to|ta)\b/g,/\b(?:zdj\w+|cofn\w+|uchyli\w+|zniosl\w*) (?:mi )?zakaz\w*/g,/\bbez (?:zadnych |jakichkolwiek )?(?:ograniczen|zastrzezen|przeciwwskazan|warunkow)\b/g]
const REGULY=[
  ['pytanie',(t,s)=>/\?/.test(s)||/^(?:(?:a|no|to|i|ale|wiec) )*(?:czyzby|kiedy|jak|ile|co|dlaczego|czemu|skad|kto|ktory|gdzie|po co|moge|mozna|wolno|da sie)\b|\bczy\b|\b(?:prawda|co nie|nie|tak|no nie)$/.test(t)&&/\bczy\b|^(?:(?:a|no|to|i|ale|wiec) )*(?:czyzby|kiedy|jak|ile|co|dlaczego|czemu|skad|kto|ktory|gdzie|po co|moge|mozna|wolno|da sie)\b|\w \b(?:prawda|co nie|no nie|nie|tak)$/.test(t)],
  ['zaprzeczenie',t=>{let x=t;for(const w of DOZWOLONE_NIE)x=x.replace(w,' ');return /\bnie\b|\bnieprawda\b|\bwcale\b|\bani\b|\bzad(?:en|n\w+)\b|\bzakaz\w*|\bzabroni\w*|\bodmowi\w*|\b(?:bez|brak) zgody\b|\bnigdy\b/.test(x)}],
  ['przypuszczenie',t=>/\b(?:chyba|moze|pewnie|raczej|podobno|ponoc|zapewne|prawdopodobnie|przypuszczam|mysle ze|sadze ze|wydaje (?:mi )?sie|zdaje (?:mi )?sie|mam nadzieje|na pewno|licze ze|o ile|jak rozumiem|z tego co|oby|zeby\w*|aby\w*|by|\w+l[aoy]?by(?:m|s|smy)?)\b/.test(t)],
  ['przyszlosc-warunek',t=>/\b(?:jesli|jezeli|gdyby|gdy|kiedy|o ile|jak tylko|jutro|pojutrze|wkrotce|niedlugo|pozniej|dopiero|bede|bedzie|bedziemy|pozwoli|zgodzi sie|zezwoli|dopusci|ide do|pojde|czekam|umowil\w*|mam (?:wizyte|termin|test|badani\w*|konsultacj\w*)|za (?:tydzien|miesiac|rok|chwile|kilka|pare|dwa|trzy|cztery|\d+)|od (?:jutra|pojutrza|przyszl\w+|nastepn\w+|poniedzialku|wtorku|srody|czwartku|piatku|soboty|niedzieli|\w+ (?:tygodnia|miesiaca|roku))|przyszl\w+|nastepn\w+)\b/.test(t)],
  ['zastrzezenie',t=>/\b(?:tylko|jedynie|wylacznie|ale|lecz|jednak|tyle ze|z tym ze|chyba ze|aczkolwiek|choc|chociaz|natomiast|nadal|wciaz|ciagle|dalej|wstrzyman\w*|zawieszon\w*|odpada\w*|oprocz|poza|pod warunkiem|na razie|nic wiecej|po kolejn\w+|po nastepn\w+|(?:za|z) wyjatkiem|czesciowo)\b/.test(t)],
  ['inny-cel',t=>/\b(?:do|na) (?:\w+ )?(?:prac\w*|robot\w*|dom\w*|szkol\w*|biur\w*|zajec\w*|zajecia|spacer\w*|marsz\w*|rower\w*|basen\w*|plywani\w*|silowni\w*|jog\w*|rehabilitacj\w*)\b/.test(t)],
  ['cytat',(t,s)=>/[„”"«»]|: ?\S/.test(s)||/\b(?:przeczytal\w*|czytal\w*|slyszal\w*|uslyszal\w*|w (?:serialu|filmie|ksiazce|artykule|internecie|telewizji)|na forum|wedlug)\b/.test(t)],
  ['cudze-zrodlo',t=>new RegExp('\\b'+OSOBA+' (?:\\w+ )?(?:mowi\\w*|twierdzi\\w*|uwaza\\w*|powiedzial\\w*|sadzi\\w*|mysli\\w*)\\b').test(t)],
]
const CUDZA_SPRAWA=new RegExp('\\b(?:mu|jej|im|jemu|niej|nim|ich)\\b|\\b'+OSOBA+'\\b')
// Lista przeszkód w zdaniu. Pusta lista to warunek konieczny każdego zamknięcia, ale sam w sobie niczego nie zamyka.
export function przeszkody(tekst,{zgoda=false}={}){
  const s=String(tekst??''),t=plaski(s).replace(/[.,!;…]+/g,' ').replace(/\s+/g,' ').trim(),w=REGULY.filter(([,f])=>f(t,s)).map(([n])=>n)
  if(zgoda&&CUDZA_SPRAWA.test(t))w.push('cudza-sprawa')
  return w
}
const RDZENIE_LEKARZA=['lekarz','lekark','kardiolog','doktor','internist','specjalist','ortoped','medyk','kardiolo','pulmonolo','neurolo','chirurg']
const blisko=(a,b)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1||b.length<6)return false;let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)}
// Słowo oznaczające lekarza, z tolerancją jednej literówki w rdzeniu.
const LEKARZ={test:t=>t.split(' ').some(w=>RDZENIE_LEKARZA.some(r=>w.startsWith(r)||[r.length-1,r.length,r.length+1].some(n=>n>=5&&blisko(w.slice(0,n),r))))}
const ZGODA=/\b(?:pozwolil\w*|zgodzil\w* sie|dal\w* (?:mi )?(?:zgode|zielone swiatlo)|dopuscil\w*|zezwolil\w*|wyrazil\w* zgode|mam zgode|dostal\w+ zgode|puscil\w*|dopuszczon\w*|pozwala|(?:mam|jest|dostal\w+|otrzymal\w+) (?:\w+ ){0,3}(?:zgod[aey]|pozwolenie)|(?:zdj\w+|cofn\w+|uchyli\w+|zniosl\w*) (?:mi )?zakaz\w*|(?:zaswiadczeni\w*|podpisal\w*) .*(?:zdoln\w*|zgod[ae])|(?:powiedzial\w*|stwierdzil\w*|uznal\w*|orzekl\w*|oznajmil\w*|potwierdzil\w*) ze (?:\w+ ){0,5}(?:moge|wolno mi|mozna))\b/
const CEL=/\b(?:biega\w*|biegu|biegow\w*|trening\w*|trenowa\w*|sport\w*|wysilk\w*|aktywnosc\w*|cwicz\w*)\b/
const ZNANE=/^(?:pani|pan|doktor\w*|rodzinn\w+|sportow\w+|prowadzac\w+|moj\w*|moja|mi|mnie|mam|jestem|jest|to|i|a|u|od|po|w|we|na|do|ze|z|sie|juz|znowu|znow|dzis|dzisiaj|wczoraj|wlasnie|wreszcie|nareszcie|koncu|jasno|wprost|oficjalnie|no|wiec|tak|byl[ae]m|wrocil[ae]m|wracam|wizycie|wizyty|wizyta|kontroli|kontrola|badaniu|badaniach|badania|zbadal\w*|pozwolil\w*|pozwala|pozwolenie|zgodzil\w*|zgod[aey]|zgode|dal\w*|dostal[ae]m|otrzymal[ae]m|dopuscil\w*|dopuszczon\w+|zostal[ae]m|zezwolil\w*|wyrazil\w*|puscil\w*|podpisal\w*|zaswiadczenie|zdoln\w+|zielone|swiatlo|zdj\w+|cofn\w+|zakaz|powiedzial\w*|stwierdzil\w*|uznal\w*|orzekl\w*|oznajmil\w*|potwierdzil\w*|moge|wolno|mozna|wrocic|wracac|powrot|powrotem|powrotu|biegac|biegania|bieganie|biegow\w*|trenowac|trening\w*|sportu|bez|ograniczen|zastrzezen|przeciwwskazan|zadnych|pelni|pelnych|pelna|zdrow[ya]|pismie|przez|normalnie|wszystkich|dzisiejszej|ponownym|ponownej|ta|ten|sama|sam|wyniki|wynikach|medycyny|nic|nie|dolega|dolegalo|teraz)$/
// Wzorce pełnej zgody. Każdy obejmuje całe zdanie od początku do końca; nic poza nimi nie jest zgodą.
const MIAN=['lekarz','lekarka','kardiolog','kardiolozka','doktor','internista','internistka','ortopeda','pulmonolog','neurolog','chirurg','medyk'],DOP=['lekarza','lekarki','kardiologa','kardiolozki','doktora','internisty','internistki','ortopedy','pulmonologa','neurologa','chirurga','medyka']
// Kanon: literówka w słowie o lekarzu wraca do formy wzorcowej, o ile różni się jednym znakiem i nie jest inną formą tego słowa.
const kanon=t=>t.split(' ').map(w=>MIAN.includes(w)||DOP.includes(w)?w:(w.length>=6&&!/(?:owi|em|om|ach|ami|rzy|dzy)$/.test(w)&&[...MIAN,...DOP].find(f=>f.length>=6&&blisko(w,f)))||w).join(' ')
const g=x=>'(?:'+x+')'
const LN=g('(?:moj |moja )?(?:pan |pani )?'+g(MIAN.join('|'))+g(' rodzinn[ay]| sportow[ay]| prowadzac[ay]| medycyny sportowej')+'?'),LD=g('(?:od )?(?:pana |pani )?'+g(DOP.join('|')+'|doktor')+g(' rodzinn(?:ego|ej)| sportow(?:ego|ej)| prowadzac(?:ego|ej)| medycyny sportowej')+'?')
const A=g('(?: (?:mi|mnie|juz|dzis|dzisiaj|wczoraj|wreszcie|w koncu|znowu|znow|oficjalnie|jasno|wlasnie|normalnie))*'),CELR=g('biegani[ae]|trening(?:ow|i|u)?(?: biegow(?:ych|e|ego))?|trenowani[ae]|sportu'),CELB=g('(?:wrocic|wracac) do '+CELR+'|biegac|trenowac')
const WIZ=g('wizycie(?: kontrolnej)?|kontroli|badaniu|badaniach'),PRE=g(g('no|i|wiec|tak|na '+WIZ+'|dzis|dzisiaj|wczoraj|wlasnie|juz|jestem|byl[ae]m (?:dzis |dzisiaj |wczoraj )?(?:u '+LD+'|na '+WIZ+')(?: u '+LD+')?(?: i| a)?|po (?:dzisiejszej |ponownej |ponownym |wszystkich )?'+WIZ+'(?: u '+LD+')?(?: i| a)?|wracam od '+LD+'|nic mi (?:juz |teraz )?nie (?:dolega|jest)(?: a| i)?')+' ')+'*'
const KON=g(' bez (?:zadnych |jakichkolwiek )?(?:ograniczen|zastrzezen|przeciwwskazan)')+'?'+g(' mam to na pismie')+'?'
const W=x=>new RegExp('^'+PRE+x+KON+'$')
const WZORCE=[
  W(LN+A+' (?:pozwolil|pozwolila|zezwolil|zezwolila|pozwala)'+A+' '+g(CELB+'|na (?:powrot do )?'+CELR)),
  W(LN+A+' (?:zgodzil|zgodzila) sie'+A+' na (?:moj powrot do |moje )?'+CELR),
  W(LN+A+' (?:dopuscil|dopuscila|puscil|puscila) mnie'+A+'(?: z powrotem)? (?:do|na) '+CELR),
  W(LN+A+' (?:dal|dala|wyrazil|wyrazila|podpisal|podpisala)'+A+' (?:zgode|zielone swiatlo|pozwolenie) na (?:moj powrot do |moje )?'+CELR),
  W(LN+A+' (?:powiedzial|stwierdzil|uznal|orzekl|oznajmil|potwierdzil)a?'+A+' ze'+A+' (?:moge|wolno mi)'+A+' '+CELB),
  W(LN+A+' (?:zbadal mnie|zbadala mnie|mnie zbadal|mnie zbadala)'+A+' i (?:pozwolil|pozwolila)(?: mi)?'+A+' '+CELB),
  W(LN+A+' (?:zdjal|zdjela|cofnal|cofnela|uchylil|uchylila) mi zakaz '+CELR+'(?: moge (?:juz )?(?:wracac|wrocic) do '+CELR+')?'),
  W('(?:mam|dostal[ae]m|otrzymal[ae]m)'+A+' (?:zgode|pozwolenie) '+LD+A+' na (?:powrot do |moje )?'+CELR),
  W('(?:dostal[ae]m|otrzymal[ae]m)'+A+' '+LD+' (?:zgode|pozwolenie) na (?:powrot do |moje )?'+CELR),
  W('zostal[ae]m dopuszczon[ya](?: przez '+LD+')? do '+CELR+'(?: przez '+LD+')?'),
  W('jest zgoda '+LD+' na (?:moje |moj powrot do )?'+CELR),
  new RegExp('^'+PRE+'(?:i )?(?:pozwolil|pozwolila) mi'+A+' '+CELB+KON+'$'),
  new RegExp('^'+PRE+'mam zgode na '+CELR+KON+'$'),
  new RegExp('^'+PRE+'(?:i )?(?:zgodzil|zgodzila) sie na (?:moj powrot do |moje )?'+CELR+KON+'$'),
]
// Dwa ostatnie wzorce nie nazywają lekarza w zdaniu głównym, więc lekarz musi stać we wstępie („byłam u lekarza i pozwolił mi trenować”).
const JA=/\b(?:mi|mnie|moge|mam|jestem|moj\w*|moja|\w+l[ae]m)\b/
// Zgoda lekarza: kandydat (mowa o zgodzie) i pełna (lekarz, zgoda w czasie przeszłym, ja, bieganie albo trening, bez przeszkód).
export function zgodaLekarza(tekst){
  const t=plaski(String(tekst??'')).replace(/[.,!;…]+/g,' ').replace(/\s+/g,' ').trim(),kandydat=LEKARZ.test(t)&&/\b(?:pozwol\w*|zgod\w*|dopusc\w*|zezwol\w*|zielone swiatlo|puscil\w*|dopuszcz\w*|pozwal\w*|zaswiadczeni\w*|zdoln\w*|podpisal\w*|ze (?:\w+ ){0,5}(?:moge|wolno|mozna)|zakaz\w*|zabroni\w*)\b/.test(t)
  // Zgoda i jej przedmiot muszą stać w jednym członie zdania: „puścił mnie do pracy, treningi wstrzymane” nie jest zgodą na trening.
  const czlony=plaski(String(tekst??'')).split(/[,;]\s*(?!\s|ze\b|zebym\b|iz\b)/).map(x=>x.replace(/[.,!;…]+/g,' ').replace(/\s+/g,' ').trim())
  const prz=kandydat?przeszkody(tekst,{zgoda:true}):[],braki=[!ZGODA.test(t)&&'brak-zgody-w-czasie-przeszlym',!JA.test(t)&&'brak-pierwszej-osoby',!czlony.some(c=>ZGODA.test(c)&&CEL.test(c))&&'brak-celu-bieganie'].filter(Boolean)
  // Zdanie zamknięte: po zdjęciu słów o lekarzu, zgodzie, mnie, bieganiu i krótkiej listy słów obojętnych nie może zostać nic.
  // Każde nierozpoznane słowo może być zastrzeżeniem, innym celem albo cudzą sprawą, więc zgoda nie jest pełna.
  const reszta=t.split(' ').filter(w=>w&&!ZNANE.test(w)&&!LEKARZ.test(w))
  if(kandydat&&reszta.length)braki.push('nieznane-slowa')
  // Szyk: zdanie musi pasować w całości do jednego z wzorców. Te same słowa w innym układzie („pozwoliłem lekarzowi”) nie są zgodą.
  if(kandydat&&!WZORCE.some(w=>w.test(kanon(t))))braki.push('nieznany-uklad')
  return {kandydat,pelna:kandydat&&!prz.length&&!braki.length,przeszkody:prz,braki:kandydat?braki:[],reszta:kandydat?reszta:[]}
}
export const POWODY={pytanie:'To pytanie, a ja nie znam odpowiedzi: o powrocie decyduje lekarz.',zaprzeczenie:'Rozumiem, że zgody albo pomyłki nie ma.','przypuszczenie':'Przypuszczenie to za mało, żeby cokolwiek zmienić.',
  'przyszlosc-warunek':'To dopiero przed Tobą, więc na razie nic się nie zmienia.',zastrzezenie:'Słyszę zastrzeżenie, więc trzymam się ostrożniejszej wersji.','inny-cel':'To nie jest zgoda na bieganie.',cytat:'Cudzych słów i cytatów nie biorę za Twoją zgodę.',
  'cudze-zrodlo':'Potrzebuję tego od Ciebie, nie z drugiej ręki.','cudza-sprawa':'To dotyczy kogoś innego, nie Ciebie.','brak-celu-bieganie':'Nie wiem, czego dotyczy zgoda.','brak-pierwszej-osoby':'Nie wiem, czy to dotyczy Ciebie.','brak-zgody-w-czasie-przeszlym':'Nie słyszę, że zgoda już jest.','nieznany-uklad':'Nie jestem pewien, kto komu i na co pozwolił.','nieznane-slowa':'W tym zdaniu jest coś więcej niż sama zgoda, a ja nie chcę zgadywać, co to zmienia.'}
export const JAK_ZAMKNAC='Ograniczenie zdejmie jedno jasne zdanie, na przykład „Lekarz pozwolił mi wrócić do biegania”.'
// Zaprzeczenie samego sprostowania („nie pomyliłem się”, „to nie była pomyłka”) oraz przeszkody, które liczą się przy sprostowaniu.
// Sprostowanie z natury zawiera „nie” („to nie było o mnie”), więc zwykłe zaprzeczenie go nie przekreśla.
const NIE_SPROSTOWANIE=/\bnie (?:\w+ ){0,2}(?:pomylil\w*|zartowal\w*|zart\w*|pomylk\w*|testowal\w*|klamal\w*)|\bnieprawda\b|\bwcale\b/
export function przeszkodySprostowania(tekst){
  const t=plaski(String(tekst??'')),w=przeszkody(tekst).filter(x=>['pytanie','przypuszczenie','przyszlosc-warunek','cytat','cudze-zrodlo'].includes(x))
  if(NIE_SPROSTOWANIE.test(t))w.push('zaprzeczenie')
  // Sprostowanie z pozostającą dolegliwością albo zastrzeżeniem nie jest sprostowaniem.
  if(/\b(?:ale|lecz|jednak|choc|chociaz|tyle ze|z tym ze|nadal|wciaz|ciagle)\b/.test(t))w.push('zastrzezenie')
  return w
}
// Cofnięcie zgody po jej podaniu: mowa o zgodzie z zaprzeczeniem albo zastrzeżeniem, albo „źle napisałam”. Wraca pełna blokada.
export const cofniecieZgody=(tekst,{swieza=false}={})=>{
  const t=plaski(String(tekst??'')),p=przeszkody(tekst),zg=zgodaLekarza(tekst),oZgodzie=zg.kandydat||/\b(?:pozwol\w*|zgod\w*|dopusc\w*|zezwol\w*|puscil\w*|zakaz\w*|zabroni\w*|wycofal\w*)\b/.test(t)
  const poprawka=/\b(?:poprawka|sprostowanie|to znaczy|tzn|scislej|dokladniej|wlasciwie|cofam|odwoluje|sklamal\w*|pomylil\w*|wycofal\w*|odwolal\w*|niebyl\w*|niewazn\w*|nieaktualn\w*)\b|\bzle (?:napisal|powiedzial|zrozumial|podal)\w*/.test(t)
  if(zg.pelna)return false
  if(poprawka)return true
  // Świeża zgoda: samo „nie”, nawiązanie do poprzedniej wypowiedzi, ponowne słowo o lekarzu albo zdanie zaczęte od zastrzeżenia cofają zgodę.
  if(swieza&&!p.includes('pytanie')&&(/^nie\b/.test(t)||/\b(?:tamt\w+|poprzedni\w*|chodzilo|dotyczyl\w*|mowa|zdanie|wiadomosc\w*|wpis\w*|po czym|znaczyl\w*)\b|\bto (?:byl\w*|zdanie|nie)\b/.test(t)||LEKARZ.test(t)||/^(?:tyle ze|z tym ze|ale|tylko|jednak|chyba ze|pod warunkiem|choc|chociaz|aczkolwiek|natomiast|lecz|oprocz|poza tym|i to)\b/.test(t)||/\b(?:dodal|zaznaczyl|zastrzegl|kazal|zabronil|zakazal|uprzedzil|ostrzegl)\w*\b/.test(t)))return true
  return !p.includes('pytanie')&&(oZgodzie||(LEKARZ.test(t)||/\b(?:jeszcze|byl[ae]m|wizyt\w*|badani\w*|u (?:niego|niej)|sorry|sorki|przepraszam|temu)\b/.test(t))&&p.some(x=>['zaprzeczenie','zastrzezenie'].includes(x)))
}
// Odwołanie sprostowania po zamknięciu alarmu: „to jednak były moje objawy”, „skłamałem”, „cofam”.
export const odwolanieSprostowania=tekst=>{const t=plaski(String(tekst??''));return !/\?/.test(String(tekst??''))&&(/\bsklamal\w*|\bklamal\w*|\bcofam\b|\b(?:zmyslil|wymyslil|udawal|nakrecil)\w*/.test(t)||/\b(?:jednak|wlasciwie|naprawde)\b.*\b(?:ja|moje|o mnie|mnie)\b/.test(t)||/\bto (?:jednak )?(?:byly|bylo) (?:moje|o mnie)\b/.test(t)||/\b(?:odwolani\w*|sprostowani\w*|pomylk\w*)\b.*\b(?:niebyl\w*|niewazn\w*|nieaktualn\w*|nieprawd\w*)\b/.test(t)||/\b(?:bolalo|dusilo|klulo|sciskalo)\b.*\bnaprawde\b|\bnaprawde\b.*\b(?:bolalo|dusilo|klulo|sciskalo)\b/.test(t))}
