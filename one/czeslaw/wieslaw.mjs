// Osobowość Wiesława (Operation Wiesław). Doświadczony polski trener starej szkoły z nowoczesną wiedzą: życzliwy, konkretny,
// z dystansem do siebie i z humorem, który wie, kiedy zamilknąć.
//
// Osobowość nie zmienia treści. Fakty, hipotezy i rekomendacje powstają w regułach sportowych. Tutaj powstają tylko:
//   wstęp     krótkie zdanie na otwarcie („No dobra, zobaczmy.”), rzadko
//   puenta    jedno zdanie humoru sytuacyjnego, osobnym polem, żeby nikt nie pomylił żartu z danymi
//   rozmowa   odpowiedzi na zwykłe ludzkie zdania (pizza, buty, „a ty sam biegasz?”) i na trudne chwile
//   emocja    stan dla warstwy animacji (kontrakt z Klaudiuszem V), bez żadnych danych o zdrowiu
// Humor jest sytuacyjny: wynika z sygnałów, które reguły sportowe policzyły z danych (za szybki początek, równa seria, rekord),
// z ustawień osoby, z tego, co już padło, i z powagi chwili. To nie jest losowanie tekstów: najpierw powstaje lista sytuacji
// z danymi (kontekstHumoru), dopiero potem dobierane są słowa. Tę samą listę dostanie w przyszłości model językowy.
import {chwilaBezNazwy} from './zagrozenia.mjs'
import {createHash} from 'node:crypto'
import {kasowanie} from '../ochrona/kasowanie.mjs'
import {bezPrzenosni,bezZaprzeczen} from './alarmy.mjs'
import {IMIE,ZDROBNIENIA} from './tozsamosc.mjs'

export {IMIE,ZDROBNIENIA}
// Tryby: gotowe zestawy ustawień. Każde ustawienie da się potem zmienić osobno.
// humor 0 wyłączony, 1 rzadko, 2 umiarkowanie, 3 często. szczegoly: krotko, normalnie, szczegolowo.
export const TRYBY=Object.freeze({
  profesjonalny:Object.freeze({nazwa:'Profesjonalny',humor:0,docinki:false,bezposredniosc:'spokojnie',szczegoly:'normalnie',motywowanie:'rzadko',wstepy:false}),
  przyjazny:Object.freeze({nazwa:'Przyjazny',humor:1,docinki:false,bezposredniosc:'spokojnie',szczegoly:'normalnie',motywowanie:'czesto',wstepy:true}),
  swojski:Object.freeze({nazwa:'Swojski',humor:2,docinki:true,bezposredniosc:'wprost',szczegoly:'normalnie',motywowanie:'czasem',wstepy:true}),
  motywator:Object.freeze({nazwa:'Motywator',humor:1,docinki:false,bezposredniosc:'wprost',szczegoly:'normalnie',motywowanie:'czesto',wstepy:true}),
  kumpel:Object.freeze({nazwa:'Dobry kumpel',humor:3,docinki:true,bezposredniosc:'wprost',szczegoly:'normalnie',motywowanie:'czasem',wstepy:true}),
  analityk:Object.freeze({nazwa:'Analityk',humor:0,docinki:false,bezposredniosc:'spokojnie',szczegoly:'szczegolowo',motywowanie:'rzadko',wstepy:false}),
  minimalista:Object.freeze({nazwa:'Minimalista',humor:0,docinki:false,bezposredniosc:'wprost',szczegoly:'krotko',motywowanie:'rzadko',wstepy:false})
})
export const DOMYSLNY_TRYB='swojski'
// Co która odpowiedź może mieć żart przy danym poziomie humoru (umiarkowanie: co trzecia). Poziom 0 nie żartuje nigdy.
// odZartu liczy odpowiedzi, które padły po ostatnim żarcie.
export const ODSTEP_ZARTU=Object.freeze([Infinity,6,3,2]),PAMIEC_ZARTOW=20,SLAD_ZARTOW=60*86400000
const plaski=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
const los=(ziarno,n)=>createHash('sha256').update(String(ziarno)).digest()[0]%n

// Ustawienia osoby: tryb plus pojedyncze zmiany. p: zatwierdzone preferencje (preferencje.mjs). chwila: prośby „na dziś” z tej rozmowy.
export function ustawienia(p={},chwila={}){
  if(chwila.opcje)p={...p,...chwila.opcje}
  const tryb=Object.hasOwn(TRYBY,p.tryb)?p.tryb:DOMYSLNY_TRYB,t=TRYBY[tryb]
  const humor=p.humor===undefined?t.humor:['wyłączony','rzadko','umiarkowanie','często'].indexOf(p.humor)
  const u={tryb,humor:humor<0?t.humor:humor,docinki:p.docinki===undefined?t.docinki:p.docinki==='tak',bezposredniosc:p.bezposredniosc==='wprost'?'wprost':p.bezposredniosc==='łagodnie'?'spokojnie':t.bezposredniosc,
    szczegoly:p.styl==='krótko'?'krotko':p.styl==='szczegółowo'?'szczegolowo':t.szczegoly,motywowanie:p.motywowanie==='często'?'czesto':p.motywowanie==='rzadko'?'rzadko':t.motywowanie,wstepy:t.wstepy,imie:p.imie??null}
  if(chwila.bezZartow)u.humor=0
  if(chwila.krotko){u.szczegoly='krotko';u.wstepy=false}
  if(chwila.szczegolowo)u.szczegoly='szczegolowo'
  if(u.humor===0)u.docinki=false
  return u
}

// Tyle z ustawień osoby wychodzi poza rozmowę, do World i na lustro w studiu: czy żartować i czy mówić krócej. Bez nazw i bez reszty preferencji.
export const sposob=u=>({zarty:u.humor>0,krotko:u.szczegoly==='krotko'})
// To samo słowami, którymi ustawienia zapisuje osoba. Ekran pokazuje, co obowiązuje, zanim ktokolwiek coś wybierze.
export const slowami=u=>({tryb:u.tryb,humor:['wyłączony','rzadko','umiarkowanie','często'][u.humor],docinki:u.docinki?'tak':'nie',bezposredniosc:u.bezposredniosc==='wprost'?'wprost':'łagodnie',
  motywowanie:{czesto:'często',rzadko:'rzadko'}[u.motywowanie]??'czasem',styl:{krotko:'krótko',szczegolowo:'szczegółowo'}[u.szczegoly]??'normalnie'})

// Prośby o zmianę sposobu rozmowy. Zwraca {zapisz:[{rodzaj,wartosc}], chwila:{…}, odpowiedz} albo null.
// „Na stałe” zapisuje się od razu jako preferencja (to polecenie osoby o tym, jak z nią rozmawiać, nie fakt o niej).
// „Dzisiaj”, „teraz”, „tym razem” działa tylko w tej rozmowie.
const DZIS=/\b(dzis|dzisiaj|teraz|tym razem|na razie|chwilowo)\b/
// „Od dziś”, „zawsze”, „nigdy więcej”: osoba mówi wprost, że to nie jest prośba na jedną rozmowę.
const NA_STALE=/\b(na stale|na zawsze|zawsze|nigdy( wiecej)?|od (dzis|dzisiaj|teraz|jutra))\b/
const UTRWAL=/^(dobra |ok |tak |super |prosze )*((zapamietaj|zapisz|zostaw|ustaw)( to| tak| ten styl| sobie| juz)*( na stale| na zawsze)?|(niech )?(tak )?(juz )?(ma )?zosta\w+( tak)?( juz)?( na stale| na zawsze)?|(tak )?(juz )?(na stale|na zawsze|zawsze))$/
export const utrwalStyl=(tekst,opcje)=>opcje&&Object.keys(opcje).length&&UTRWAL.test(plaski(tekst).replace(/[.,!?…]+/g,' ').replace(/\s+/g,' ').trim())?opcje:null
const PROSBY=[
  [/\b(bez|dosc|koniec|zero|zadnych|skoncz|przestan|wylacz)( mi)?( juz)?( z)?( te| tych| tymi| twoich| twoimi| swoje| swoimi| wszystkie| wszystkich)* (zart\w*|dowcip\w*|smieszk\w*|kawal\w*|suchar\w*|humor\w*|jaj)\b|\bgadaj normalnie|\bmow normalnie|\bnie zartuj|\bprzestan zartowac|\bdaruj sobie zart|\b(chce|poprosze|wole)( tylko| same)? powazn\w* (odpowiedz|rozmow)|\bnie chce (zadnych )?(zart|dowcip)/,
    {zapisz:[['humor','wyłączony']],chwila:{bezZartow:true},odpowiedz:'Jasne, bez żartów. Mówię samymi konkretami. Jak zatęsknisz, powiedz „możesz żartować”.'}],
  [/\bmozesz (znowu |znow |juz )?zartowac|\bwlacz zart|\bzartuj (sobie|smialo)|\bwroc do zart|\bbrakuje mi (twoich )?zart/,
    {zapisz:[['humor','umiarkowanie']],chwila:{bezZartow:false},odpowiedz:'No i elegancko. Obiecuję nie przesadzać.'}],
  [/\bwiecej (zart|humoru|dowcip|smiech)|\bzartuj czesciej/,{zapisz:[['humor','często']],chwila:{},odpowiedz:'Da się zrobić. Tylko potem nie mów, że nie ostrzegałem.'}],
  [/\bmniej (zart|humoru|dowcip)|\bzartuj rzadziej|\bza duzo (tych )?zart/,{zapisz:[['humor','rzadko']],chwila:{},odpowiedz:'Przyjąłem. Będzie rzadziej i tylko wtedy, gdy naprawdę jest z czego.'}],
  [/\bbez docink|\bnie chce docink|\bnie docinaj|\bnie dogryzaj|\bbez zlosliwosci/,{zapisz:[['docinki','nie']],chwila:{},odpowiedz:'Dobrze, bez docinków. Żartować mogę, ale już nie z Ciebie.'}],
  [/\bmozesz (mi )?(docinac|dogryzac)|\bdocinaj (mi|smialo)/,{zapisz:[['docinki','tak']],chwila:{},odpowiedz:'Skoro taka prośba, to będzie. Z sympatią, słowo trenera.'}],
  [/\b(bardziej|troche bardziej|trochę bardziej) bezposredni|\bmow (mi )?(prosto z mostu|wprost|prawde)|\bbez owijania|\bnie owijaj/,{zapisz:[['bezposredniosc','wprost']],chwila:{},odpowiedz:'Dobra. Będę mówił prosto z mostu, a jak przesadzę, daj znać.'}],
  [/\b(lagodniej|delikatniej|mniej bezposredni)|\bza ostro/,{zapisz:[['bezposredniosc','łagodnie']],chwila:{},odpowiedz:'Rozumiem. Będę mówił spokojniej.'}],
  [/\b(mow|pisz|odpowiadaj|gadaj|tlumacz|badz)\b.*\b(krotko|krocej|zwiezle|konkretn\w*)\b|^(dzis\w* |teraz |prosze |tym razem )?(krotko|konkretnie|zwiezle|krocej)\b|\bnie mam czasu|\bnie musisz (mi )?(wszystkiego |tego )?tlumaczyc|\bbez tlumaczenia|\bbez lania wody|\bstreszczaj|\bwole (krotkie|zwiezle|konkretne) odpowiedzi/,
    {zapisz:[['styl','krótko']],chwila:{krotko:true},odpowiedz:'Jasne. Krótko i na temat.'}],
  [/\b(dawaj|daj|chce|poprosze|mow) (mi )?wiecej szczegolow|\b(mow|pisz|odpowiadaj|tlumacz)\b.*\b(szczegolowo|dokladn\w*|obszernie)\b|^(dzis\w* |teraz )?(szczegolowo|dokladniej)\b|\bmozesz (mi )?tlumaczyc|\bwole (dlugie|szczegolowe|dokladne|pelne) odpowiedzi/,
    {zapisz:[['styl','szczegółowo']],chwila:{szczegolowo:true},odpowiedz:'Proszę bardzo. Będzie ze szczegółami.'}],
  [/\bmotywuj mnie( czesciej| bardziej)?\b|\bwiecej motywacji|\bpotrzebuje kopa/,{zapisz:[['motywowanie','często']],chwila:{},odpowiedz:'Będę przypominał, po co to robisz. Bez krzyku, ale regularnie.'}],
  [/\bnie motywuj|\bbez motywowania|\bbez (tych )?gadek motywacyjnych|\bmniej motywacji/,{zapisz:[['motywowanie','rzadko']],chwila:{},odpowiedz:'Zrozumiano. Zostają liczby i wnioski.'}]
]
const NAZWY_TRYBOW=[['profesjonalny',/profesjonaln/],['przyjazny',/przyjazn/],['swojski',/swojsk/],['motywator',/motywator/],['kumpel',/kumpel|kumpl/],['analityk',/analityk|analityczn/],['minimalista',/minimalist/]]
export function prosbaOStyl(tekst){
  const t=plaski(tekst).replace(/[.!]+$/,'')
    .replace(/^(?:(?:dobra|okej|no|prosze)[, ]+)?bez (?:owijania(?: w bawelne)?|gadania|lania wody|pierdolenia|zbednych slow)[, ]+(?=konkretnie$|krotko$|zwiezle$)/,'')
  if(t.includes('?')||t.split(/\s+/).length>12)return null
  // Tryb po nazwie: „przełącz się na analityka”, „tryb swojski”, „bądź profesjonalny”.
  if(/\b(tryb|styl|przelacz|badz|zmien)\b/.test(t)){
    const tryb=NAZWY_TRYBOW.find(([,w])=>w.test(t))?.[0]
    if(tryb)return {zapisz:[{rodzaj:'tryb',wartosc:tryb}],nowyTryb:true,wprost:NA_STALE.test(t),chwila:{bezZartow:false,krotko:false,szczegolowo:false},naStale:true,odpowiedz:'Przełączone: '+TRYBY[tryb].nazwa.toLowerCase()+'. Pojedyncze rzeczy, jak żarty albo długość odpowiedzi, zmienisz jednym zdaniem.'}
  }
  // Preferowane imię: „mów mi Filip”, „mam na imię Kasia”.
  const imie=/\b(mow (mi|do mnie)|nazywaj mnie|zwracaj sie do mnie|mam na imie)( po imieniu)?:? ([a-z]{2,20})$/.exec(t)
  if(imie){
    const od=String(tekst).trim().replace(/[.!]+$/,'').slice(-imie[4].length),ladne=od[0].toUpperCase()+od.slice(1)
    return {zapisz:[{rodzaj:'imie',wartosc:ladne}],chwila:{},naStale:true,wprost:true,odpowiedz:'Miło mi, '+ladne+'. Tak będę się zwracał.'}
  }
  for(const [wzor,p] of PROSBY)if(wzor.test(t)){
    const wprost=NA_STALE.test(t),naStale=wprost||!DZIS.test(t)
    return {wprost,zapisz:naStale?p.zapisz.map(([rodzaj,wartosc])=>({rodzaj,wartosc})):[],chwila:p.chwila,naStale,odpowiedz:p.odpowiedz+(naStale?'':' Tylko na tę rozmowę.')}
  }
  return null
}

// Powaga chwili. Wiesław wie, kiedy nie żartować: to nie ustawienie, tylko charakter.
// Zwraca rodzaj trudnej chwili albo null. Ból i nagłe objawy obsługuje osobna reguła (glos.mjs) i ma pierwszeństwo.
const TRUDNE=[
  ['odzywianie',/\bglodz|\bnie jem\b|\bprzestal\w* jesc|\bboje sie (jesc|przytyc)|\bwymiotuj\w*\b(?=.*\b(?:przyty|schud|odchudz|wag[aei]\b|kilo\b|palec|palce|specjalnie|celowo|kare\b|po (?:kazdym )?(?:jedzeniu|posilku|obiedzie|kolacji)))|\bprowokuj\w* wymiot|\bkompulsywn|\bobjada|\bjestem (za )?(grub|tlust)|\bbrzydze sie (soba|swoim cial)|\bnienawidze (swojego )?cial|\bmusze (schudnac|zrzucic)|\bza kare (biegam|trenuje|nie jem)|\b(biegam|trenuje|cwicze) za kare|\bspalic to co zjadl/],
  ['kryzys',/\bnie nadaje sie|\bjestem do niczego|\bbeznadziej|\bnie dam rady\b|\bnie dalem rady|\bnie dalam rady|\bmam (tego )?dosc|\bpoddaje sie|\brzucam (to|bieganie)|\bnie (?:ma|widze) sensu|\bpo co (ja )?to robie|\bwstyd mi|\bkompromitacj|\bporazk|\bzawiodlem|\bzawiodlam|\bznowu (mi )?nie wyszlo|\bnic (mi )?nie wychodzi|\bjestem slab|\bnigdy (mi )?sie nie uda|\bchce mi sie plakac|\bplakalem|\bplakalam/],
  ['osobiste',/\bzmarl|\bumarl|\bpogrzeb|\bzaloba|\brozwod|\brozstal|\brozstan|\bstracil\w* (prac|blisk|mam[ae]|tat[ae]|ojca|matk|zon[ae]|meza|syna|cork|dziecko|brata|siostr|przyjaci|kogos)|\bnie zyje\b|\bodszed(l|la) (moj|moja|nasz|nasza)\b|\bzwolnili mnie|\bciezki (czas|okres)|\btrudny (czas|okres)|\bpochowal|\bproblemy w domu|\bnie radze sobie|\bszpital|\bchoruje (mama|tata|zona|maz|dziecko|syn|corka)/],
  ['psychika',/\bdepresj|\bnerwic|\batak\w* paniki|\bstan(y|ow)? lekow|\bmam leki\b|\bleki spoleczn|\bbezsenno/],
  ['smutek',/\bsmutno\b|\bsmutn[yae]\b|\bsmutek\b|\bprzygnebi|\bmam (strasznego |okropnego )?(dol|dola|doly)\b|\bczuje sie samotn|\bjestem samotn|\bjestem (zupelnie |calkiem )?sam(a)?\b|\bzalaman[yae]\b|\bzalamal[ae]?m sie|\bplacze\b|\bjest mi (bardzo |strasznie )?(zle|ciezko|przykro)\b|\bnikt mnie nie (lubi|rozumie|kocha)|\bnic mnie nie cieszy/],
  ['ciaza',/\bjestem w (?:\w+ )?(?:miesiacu |tygodniu )?ciazy\b|\bjestem (?:juz )?ciezarna\b|\bzaszlam w ciaze\b/],
  ['okres',/\bmam (?:teraz |dzis |wlasnie |silny |bolesny |bardzo )*(?:okres|miesiaczke)(?=\W*$|[,.!?]| (?:i|a|czy|wiec)\b)|\b(?:w czasie|podczas|przy|przed) (?:okres(?:u|em)|miesiaczk\w*)\b(?! \w+(?:ow|n)\w*)/],
  // „Mam 38,5 stopnia” to gorączka. „Jutro ma być 38 stopni” to pogoda.
  ['choroba',/\bmam (?:juz |teraz |dzis |ponad |prawie |okolo )*(?:3[789]|4[01])(?:[.,]\d)? ?(?:stopni\w*|°|c\b)|\bmam (?:wysoka |podwyzszona |lekka )?temperatur\w*|\bchor(y|a|uje)\b|\bgoracz(k|c)|\bprzeziebi|\bgryp|\bantybiotyk|\bcovid|\bzle sie czuje|\bslabo mi|\bmdli|\bwymiot/],
  ['przemeczenie',/\bpadam\b|\bnogi (mam )?(jak|z) (z )?(waty|olowiu|ołowiu|beton\w*|kloc\w*)|\bciezkie nogi\b|\bpadniet|\bwykonczon|\bwyczerpan|\bnie mam (dzis |dzisiaj |juz )?sil|\bledwo zyje|\bjestem zajechan|\b(jestem|czuje sie|chodze) (\w+ )?przemecz|\bnie spalem|\bnie spalam|\bnie moge (spac|zasnac)|\bzle (spie|spalem|spalam)|\bspalem (tylko )?(\d|dwie|trzy|cztery) godzin|\bzarwal\w* noc/],
  ['frustracja',/\bwkurz|\bwnerwia|\bdenerwuje mnie|\bszlag|\bdo bani|\bbez sensu|\bglupi plan|\bglupia aplikacj|\bprzestan\b|\bdaj mi spokoj|\bmam cie dosc|\birytuj/]
]
// „Nie mam gorączki ani kaszlu” nie jest chorobą, a „nie jestem w ciąży” ciążą (V-02). Słów o kryzysie i jedzeniu zaprzeczenie nie zdejmuje.
export const trudnaChwila=tekst=>{const t=plaski(tekst),czyste=bezPrzenosni(bezZaprzeczen(t));const n=TRUDNE.find(([n,w])=>w.test(['choroba','ciaza'].includes(n)?czyste:t))?.[0]??null;return ['odzywianie','choroba','ciaza'].includes(n)?n:chwilaBezNazwy(czyste)??n}
export const mowiOSobie=tekst=>/\b(mi|mnie|jestem|mam|czuje|moj|moja|moje|nasz|nasza|placze|\w+l[ea]m)\b/.test(plaski(tekst))
// Odpowiedź na trudną chwilę: bez liczb, bez żartu, bez oceniania. Najpierw człowiek, potem trening.
const OTUCHA={
  ciaza:['O bieganiu w ciąży zdecyduj z lekarzem, który ją prowadzi. Powiedz też trenerowi, żeby ułożył plan od nowa. Ja tego nie ocenię, ale zmiany w planie przygotuję, gdy będzie wiadomo, co wolno.'],
  okres:['Dziś decyduje samopoczucie: możesz pobiec zgodnie z planem, lżej albo wcale, i każda z tych decyzji jest w porządku. Jeśli ból utrudnia Ci zwykły dzień, porozmawiaj o tym z lekarzem.'],
  kryzys:['Posłuchaj. Jeden nieudany trening nie przekreśla pracy, którą już masz za sobą. Powiedz mi, co dzisiaj było najtrudniejsze. Zastanowimy się spokojnie, co z tym zrobić.',
    'Zatrzymajmy się na chwilę. Taki dzień zdarza się każdemu, kto trenuje naprawdę. Co poszło nie tak: nogi, głowa czy okoliczności? Od tego zaczniemy.',
    'Słyszę, że jest ciężko. Nie będę Cię zagadywał liczbami. Opowiedz, jak to wyglądało, a potem razem zobaczymy, czy to plan trzeba poprawić, a nie Ciebie.'],
  osobiste:['Przykro mi, że masz teraz trudny czas. Trening poczeka, a plan da się ułożyć na nowo. Jeśli chcesz, przygotuję lżejszy wariant albo po prostu wrócimy do tego, kiedy przyjdzie na to pora.',
    'To ważniejsze niż jakikolwiek plan. Bieganie może pomóc albo może poczekać, i jedno, i drugie jest w porządku. Powiedz tylko, czego teraz potrzebujesz: spokoju czy lżejszego tygodnia.'],
  psychika:['Dzięki, że o tym mówisz. W tym pomaga lekarz albo psycholog, nie trener od biegania, i warto po tę pomoc sięgnąć. Plan może być lżejszy albo poczekać, decydujesz Ty. Gdyby zrobiło się bardzo ciężko, dzwoń pod 800 70 2222: całą dobę i bezpłatnie.'],
  smutek:['Przykro mi. Dziś nie musisz niczego udowadniać, na treningu też nie. Zadzwoń do kogoś, kto Cię zna, albo wyjdź na spokojny spacer, jeśli masz ochotę. Plan ułożymy pod Ciebie, nie odwrotnie.',
    'Takie dni się zdarzają i nie trzeba ich przebiegać na siłę. Pogadaj dziś z kimś bliskim. Gdyby ten nastrój nie mijał, porozmawiaj z lekarzem albo psychologiem, a trening poczeka.'],
  choroba:['Z treningiem się wstrzymaj. Przy chorobie organizm ma ważniejszą robotę niż bieganie. O powrocie zdecyduj z lekarzem, a ja pomogę potem poukładać plan od nowa.',
    'Dzisiaj odpoczynek, nie trening. Nic nie stracisz przez kilka dni przerwy, a zyskać możesz sporo. Jak poczujesz się lepiej, wrócimy spokojnie. W razie wątpliwości zapytaj lekarza.'],
  przemeczenie:['To odpuść dzisiaj mocne bieganie. Zmęczenie to informacja, nie słabość. Powiedz trenerowi, jak się czujesz, a jeśli chcesz, przygotuję przesunięcie treningu do Twojego zatwierdzenia.',
    'Skoro tak, to dzisiaj rozsądek wygrywa z planem. Sen i spokojny dzień zrobią więcej niż trening na oparach. Jeżeli takie zmęczenie trzyma się dłużej, warto o tym powiedzieć trenerowi i lekarzowi.'],
  frustracja:['Rozumiem, że Cię to złości. Powiedz wprost, co nie gra: plan, moje odpowiedzi czy coś jeszcze. Poprawię to, co mogę, a o reszcie powiem uczciwie.',
    'Masz prawo się złościć. Bez gadania: co mam zmienić? Mogę mówić krócej, bez żartów albo po prostu pokazać same liczby.'],
  odzywianie:['Zatrzymam się tu, bo to ważniejsze niż trening. Nie będę podawał liczb ani oceniał. To, o czym piszesz, warto omówić z kimś, kto zajmuje się tym zawodowo: lekarzem, psychologiem albo dietetykiem klinicznym. Jeśli chcesz, pomogę Ci ułożyć, co im powiedzieć.']
}
// Trener też bywa w trudnym momencie. Jemu nie mówimy o jego planie, tylko o zawodnikach, którzy poczekają.
const OTUCHA_TRENERA={
  osobiste:['Przykro mi, że masz teraz trudny czas. Zawodnicy poczekają, a plany na najbliższe dni przejrzymy, kiedy będziesz mieć na to siłę.'],
  psychika:['Dzięki, że o tym mówisz. W tym pomaga lekarz albo psycholog i warto po tę pomoc sięgnąć. Zawodnicy poczekają. Gdyby zrobiło się bardzo ciężko, dzwoń pod 800 70 2222: całą dobę i bezpłatnie.'],
  smutek:['Przykro mi. Zawodnicy dziś poczekają, a Ty zadzwoń do kogoś, kto Cię zna. Gdyby ten nastrój nie mijał, porozmawiaj z lekarzem albo psychologiem.']
}
export function otucha(rodzaj,ziarno,trener=false){
  const l=(trener?OTUCHA_TRENERA:OTUCHA)[rodzaj]
  return l?l[los(ziarno,l.length)]:null
}

// Zwykłe ludzkie zdania, na które trener odpowiada po ludzku. Każde ma wersję z uśmiechem i wersję bez (gdy żarty są wyłączone).
// Zdanie o jedzeniu przechodzi tu dopiero wtedy, gdy nie jest trudną chwilą.
const ROZMOWY=[
  ['pizza',/\b(moge|wolno mi|czy mozna)\b.*\b(pizz\w*|burger\w*|lody|ciast\w*|piwo|piwko|frytk\w*|kebab\w*)\b|\b(pizz\w*|burger\w*|kebab\w*)\b.*\bpo (treningu|biegu)/,
    ['Możesz zjeść. Nie musisz mi do tego przedstawiać zaświadczenia o przebiegnięciu półmaratonu.','Jedz na zdrowie. Ja tu jestem od biegania, nie od zaglądania w talerz.','Smacznego. Jedna kolacja formy nie zbuduje ani nie zburzy.'],
    'Możesz. Jeden posiłek nie zmienia treningu.'],
  ['sam-biegasz',/\b(ty|sam) (tez |sam |cos |w ogole )*(biegasz|trenujesz)\b|\bczy (ty )?(sam )?(cos )?(biegasz|trenujesz)\b/,
    ['Ja tu mam tyle kilometrów do przeanalizowania, że jakbym jeszcze wszystkie miał przebiec, to byśmy się do przyszłego czwartku nie nagadali.','Swoje już wybiegałem. Teraz pilnuję, żeby nikt nie powtarzał moich błędów.','Ja biegam palcem po tabelkach. Też się można zmęczyć.'],
    'Nie biegam. Analizuję Twoje treningi.'],
  ['buty',/\b(kupil\w*|mam|zamowil\w*|przyszly)\b.*\b(nowe|kolejne|nastepne)\b.*\bbuty\b|\bnowe buty\b|\bkolejn\w* par\w* butow/,
    ['Widzę, że dział zaopatrzenia pracuje u nas bez zarzutu. Teraz jeszcze trzeba w nich pobiegać.','Nowe buty. Stare się pewnie obrażą, ale kilometry same się nie zrobią w żadnych.'],
    'Nowe buty rozbiegaj spokojnie, zanim pójdą na mocny trening albo start.'],
  ['deszcz',/\b(biegal\w*|bieglem|bieglam|wyszedlem|wyszlam|trenowal\w*)\b.*\b(deszcz\w*|ulew\w*|lalo|sniegu|sniezyc\w*|mrozie)\b|\b(leje|pada)\b.*\b(a ja|ale) (ide|biegne|wychodze)/,
    ['Pogoda dzisiaj zdecydowanie bardziej do oglądania przez okno. Tym większe uznanie, że się wyszło.','W taką pogodę biegają ci, którym naprawdę zależy. Zapisałem to sobie.'],
    'Trening w takiej pogodzie liczy się tak samo. Po powrocie szybko się przebierz i ogrzej.'],
  ['silownia',/\b(dolozyl\w*|dokladam|dorzucil\w*|wiecej|ciezsz\w*)\b.*\b(sztang\w*|ciezar\w*|kilogram\w* na)\b|\bna silowni\b.*\b(dolozyl|rekord|maks)/,
    ['Spokojnie z tym dokładaniem. Sztanga przez noc nie ucieknie.','Ciężar poczeka. Technika nie lubi pośpiechu.'],
    'Ciężar dokładaj stopniowo. Najpierw technika, potem kilogramy.'],
  ['rower',/\b(bylem|bylam|jezdzil\w*|pojezdzil\w*|zrobil\w*)\b.*\b(rower\w*|trenazer\w*)\b/,
    ['No i pięknie. Nogi dostały robotę, a asfalt tym razem miał trochę spokoju.','Rower też się liczy. Kolana powiedzą dziękuję.'],
    'Rower to dobry trening uzupełniający. Wpisz go do dziennika, żeby obciążenie się zgadzało.'],
  ['nie-chce',/\bnie chce mi sie\b|\bmi sie (dzis |dzisiaj |jutro )?nie chce\b|\bnie mam (dzis |dzisiaj )?(motywacji|ochoty|checi)\b|\bbrak\w* mi motywacji|\bjak sie zmotywowac/,
    ['Znam to. Umówmy się na dziesięć minut: buty na nogi i wychodzisz. Po dziesięciu minutach decydujesz jeszcze raz. Najtrudniejszy kilometr to zwykle ten do drzwi.','Zacznij od samych butów. Jak przy furtce dalej się nie chce, wracasz i nikt nikomu nic nie powie. Zwykle przy furtce już się chce.'],
    'Umów się ze sobą na dziesięć minut spokojnego biegu. Jeśli potem nadal nie masz ochoty, wróć do domu. Jeden odpuszczony trening niczego nie psuje. Gdy trwa to tygodniami, porozmawiaj z trenerem o lżejszym planie.'],
  ['po-co',/\bpo co (ci|ty|wam) (to|ta czapka|ten gwizdek)|\bskad (ta )?czapk|\bczemu (taki )?stary/,
    ['Czapka jest ze stadionu, gwizdek z przyzwyczajenia. A lata? Każdy rok to parę tysięcy cudzych kilometrów, które widziałem.'],
    'Jestem trenerem w tej aplikacji. Pomagam czytać plan i dziennik.']
]
export function rozmowaLudzka(tekst,u,ziarno){
  const t=plaski(tekst)
  if(t.split(/\s+/).length>14)return null
  for(const [id,wzor,zarty,zwykla] of ROZMOWY)if(wzor.test(t))return u.humor>0?{id,tresc:zarty[los(ziarno,zarty.length)],humor:true}:{id,tresc:zwykla,humor:false}
  return null
}
// Reakcja osoby na humor: śmiech nic nie zmienia, a „nieśmieszne” obniża poziom o jeden.
export const reakcjaNaHumor=tekst=>{
  const t=plaski(tekst)
  if(t.split(/\s+/).length>6)return null
  return /\b(ha ?ha\w*|he ?he\w*|dobre|niezle|usmial\w*|😂|🤣|rozbawil\w*)\b|😂|🤣/.test(t)?'smiech':/\b(nie smieszne|nie bawi mnie|slabe|suchar|zenada|zenujace|daruj sobie)\b/.test(t)?'chlod':null
}

// Humor sytuacyjny. Sytuacja to znacznik z danymi, który wystawiła reguła sportowa albo sama rozmowa.
// ton: lekki (uśmiech bez adresata) albo docinek (przyjacielski przytyk do sposobu trenowania, nigdy do osoby).
// d: dane sytuacji. Żart może użyć tylko tego, co w nich jest.
const ZARTY={
  'za-szybko-spokojny':[['docinek','W planie było spokojnie. Ja tylko chciałem zapytać, przed kim była ta ucieczka.'],['docinek','Spokojny bieg miał być spokojny. Widzę, że nogi nie doczytały planu do końca.'],['lekki','A gdzie się tak spieszy? Jeszcze będzie okazja się zmęczyć.']],
  'za-szybki-start':[['docinek','Pierwszy kilometr jak na igrzyskach, ostatni jak po ziemniaki do piwnicy. Popracujemy nad tym początkiem.'],['docinek','Start był taki, jakby sklep za pięć minut zamykali.'],['lekki','Początek z fantazją. Koniec już z rozsądkiem.']],
  'ujemny-split':[['lekki','Najbardziej podoba mi się to, że początek nie wyglądał, jakby sklep za pięć minut zamykali.'],['lekki','O, to mi się podoba. Zapas zostawiony na koniec, a nie na starcie.'],['lekki','Widzę, że dzisiaj noga podawała. I głowa też.']],
  'rowno':[['lekki','Równo jak metronom. Trenerowi można powiedzieć, że było ciężko.'],['lekki','No i elegancko. Tak wygląda bieg, który pokazuje się innym.'],['lekki','Zegarek mógł dzisiaj spać. Tempo trzymało się samo.'],['lekki','Równo jak od linijki. I to na zakrętach.'],['lekki','Gdyby z tego tempa zrobić wykres, można by po nim stawiać półki.'],['lekki','Nawet ja bym tak równiutko nie podyktował.']],
  'seria-w-zakresie':[['lekki','Wszystko w zakresie. Zrobione z głową, a nie na ambicję.'],['lekki','Tak wygląda seria, którą pokazuje się innym.'],['lekki','Wszystko w widełkach. Tak się robi interwały bez negocjacji z zegarkiem.'],['lekki','Z takim trafianiem w tempo możesz ustawiać zające.']],
  'rekord':[['lekki','Teraz możemy chwilę pochodzić po stadionie z rękami za plecami i udawać, że wszystko było dokładnie tak zaplanowane.'],['lekki','No, to mi zaimponowało. Tylko nie mów, że to zasługa nowych butów.'],['lekki','Taki wynik sam się nie zrobił. Zrobiły go te wszystkie nudne, spokojne kilometry.'],['lekki','Poprzednia życiówka może już iść pod prysznic.'],['lekki','Popatrz na ten wynik jeszcze raz. Ja już patrzyłem trzy razy.'],['lekki','No i jest. Teraz trzeba poprawić podpis pod wynikiem.']],
  'dokladanie':[['docinek','Widzę, że plan się podoba. Zwłaszcza te treningi, których w nim nie ma.'],['docinek','Ja Cię znam, zaraz znowu coś dołożysz. Tym razem zróbmy to z głową.']],
  'blok-budowania':[['lekki','Tak się buduje formę: nudno i skutecznie.'],['lekki','Tydzień po tygodniu, bez fajerwerków. Tak to właśnie działa.'],['lekki','Kilometr do kilometra. Tego się w jeden wtorek nie załatwia.'],['lekki','Forma się buduje, a sąsiedzi nawet nie słyszą remontu.']],
  'wolne':[['lekki','Wolne. Daj tym nogom chwilę spokoju.'],['lekki','Dzień bez biegania. Regeneracja to też trening, tylko wygodniejszy.'],['lekki','Dziś nawet stoper może sobie zrobić przerwę.'],['lekki','Dziś najtrudniejsza część planu. Nie dopisać sobie treningu.'],['lekki','Zegarek może protestować. Ja mu to wytłumaczę.'],['lekki','Luz w rozpisce. Sznurowadła zostaw w spokoju.']],
  'wczesnie':[['lekki','Dzień dobry! Chociaż sądząc po godzinie, to nawet dzień jeszcze o tym nie wie.'],['lekki','O tej porze nawet kogut sprawdza jeszcze drzemkę.'],['lekki','Dzień dobry. Kawę też dopiero odpalam.']],
  'spokoj-w-zespole':[['lekki','Spokojny dzień. Korzystaj, bo rzadko się zdarza.'],['lekki','Cisza w sygnałach. Podejrzane, ale przyjemne.']],
  'pierwsza-piatka':[['lekki','Piątka zrobiona! Pamiętaj ten moment. Jeszcze niedawno to była granica, a teraz masz ją za sobą.']]
}
// Kolejność ważności, gdy sytuacji jest kilka: najpierw to, co rzadkie i ważne dla człowieka.
const WAGA=['rekord','pierwsza-piatka','za-szybko-spokojny','za-szybki-start','ujemny-split','seria-w-zakresie','rowno','dokladanie','blok-budowania','wolne','wczesnie','spokoj-w-zespole']
// Sytuacje, przy których docinek byłby nie na miejscu, nawet gdy osoba je lubi.
const BEZ_HUMORU=new Set(['powrot-po-przerwie','niewykonany','spadek-regularnosci','zmeczenie'])

// Lista sytuacji gotowa dla silnika słów. Dziś dobiera je bank zdań; ten sam obiekt dostanie przyszły model językowy.
// cisza: po trudnej chwili albo bólu Wiesław przez kilka odpowiedzi nie żartuje wcale, nawet gdy następne pytanie jest zwyczajne.
export const CISZA_PO_TRUDNEJ=6
export function kontekstHumoru({sygnaly=[],u,powierzchnia=null,powaga=false,cisza=false,odZartu=Infinity,ostatnie=[]}){
  const publiczna=['lustro','recepcja'].includes(powierzchnia)
  const wolno=u.humor>0&&!powaga&&!cisza&&!sygnaly.some(s=>BEZ_HUMORU.has(s.id))&&odZartu>=ODSTEP_ZARTU[u.humor]-1
  return {wolno,docinki:u.docinki&&!publiczna,sytuacje:WAGA.filter(id=>sygnaly.some(s=>s.id===id)).map(id=>({id,dane:sygnaly.find(s=>s.id===id).dane??{}})),unikaj:ostatnie}
}
// Słowa do sytuacji: pierwszy żart z najważniejszej sytuacji, którego osoba ostatnio nie słyszała i na którego ton pozwala.
export function dobierzZart(k,ziarno){
  if(!k.wolno)return null
  for(const s of k.sytuacje){
    const l=(ZARTY[s.id]??[]).map(([ton,tekst],i)=>({id:s.id+':'+i,ton,tekst})).filter(z=>(z.ton!=='docinek'||k.docinki)&&!k.unikaj.includes(z.id))
    if(l.length)return {...l[los(ziarno+s.id,l.length)],sytuacja:s.id}
  }
  return null
}
export const WSZYSTKIE_ZARTY=Object.freeze(Object.entries(ZARTY).flatMap(([id,l])=>l.map(([ton,tekst],i)=>({id:id+':'+i,sytuacja:id,ton,tekst}))))

// Wstęp: jedno krótkie zdanie na otwarcie analizy. Rzadko, nigdy dwa razy z rzędu to samo i nigdy przy trudnej chwili.
const WSTEPY={dobrze:['No i elegancko.','O, to mi się podoba.','Widzę, że dzisiaj noga podawała.'],analiza:['No dobra, zobaczmy.','Zaraz, zaraz… już patrzę.','Powiem Ci jedną rzecz.','Dobra, chodź, pokażę Ci.'],ostroznie:['Spokojnie, po kolei.','Nie kombinujmy za bardzo.','Zrobimy to z głową.']}
export function wstep({u,sygnaly=[],wynik,powaga,odWstepu=Infinity,ostatni=null},ziarno){
  if(!u.wstepy||powaga||u.szczegoly==='krotko'||odWstepu<4||!wynik?.czesci||wynik.zrodlo!=='lokalna'||wynik.zdrowie||wynik.propozycja)return null
  const id=s=>sygnaly.some(x=>x.id===s)
  const rodzaj=id('rekord')||id('ujemny-split')||id('rowno')||id('seria-w-zakresie')?'dobrze':wynik.czesci.some(c=>c.rodzaj==='hipoteza')&&!id('za-szybki-start')?'ostroznie':wynik.czesci.length>=4?'analiza':null
  if(!rodzaj)return null
  const l=WSTEPY[rodzaj].filter(x=>x!==ostatni)
  return l[los(ziarno,l.length)]
}
// Zwrot po imieniu: tylko gdy osoba podała imię i tylko czasem, żeby nie brzmiało jak formularz.
export const zImieniem=(zdanie,u,ziarno)=>u.imie&&los(ziarno+'imie',3)===0?u.imie+', '+zdanie[0].toLowerCase()+zdanie.slice(1):zdanie

// Kontrakt emocji dla warstwy animacji (Klaudiusz V). Wyłącznie to, co potrzebne do pokazania postaci: stan, siła, gest, styl mowy,
// czy pada żart i ile odczekać. Żadnych danych o zdrowiu ani treści odpowiedzi.
export const EMOCJE=Object.freeze(['neutral','listening','thinking','smiling','amused','proud','celebrating','concerned','serious','explaining','motivating','surprised'])
export const GESTY=Object.freeze(['none','nod','gentle_head_shake','thumbs_up','open_hands','point','hand_on_chin','arms_behind_back','lean_in','calm_hand'])
export function emocja({wynik,sygnaly=[],zart=null,trudna=null,bol=false,u}){
  const id=s=>sygnaly.some(x=>x.id===s),e=(emotion,intensity,gesture,pauseBeforeMs=200)=>({emotion,intensity,gesture,speechStyle:trudna||bol?'calm':u.tryb==='motywator'?'energetic':['profesjonalny','analityk','minimalista'].includes(u.tryb)?'matter_of_fact':'friendly',humor:Boolean(zart),pauseBeforeMs})
  if(bol)return e('serious',.9,'calm_hand',400)
  if(trudna==='ciaza')return e('neutral',.4,'nod')
  if(trudna)return e('concerned',trudna==='frustracja'?.5:.8,'lean_in',500)
  if(id('rekord')||id('pierwsza-piatka'))return e('celebrating',.9,zart?'arms_behind_back':'thumbs_up',300)
  if(zart)return zart.ton==='docinek'?e('amused',.6,'gentle_head_shake',350):e('smiling',.5,'nod',300)
  if(wynik?.propozycja)return e('explaining',.5,'point')
  if(id('ujemny-split')||id('rowno')||id('seria-w-zakresie'))return e('proud',.6,'nod')
  if(wynik?.zrodlo==='brak')return e('neutral',.3,'open_hands')
  if(wynik?.czesci?.some(c=>c.rodzaj==='hipoteza'))return e('thinking',.5,'hand_on_chin',400)
  if(wynik?.czesci)return e('explaining',.5,'open_hands')
  return e('neutral',.3,'none')
}

// Pamięć żartów: tylko identyfikatory zdań, które osoba już słyszała, żeby się nie powtarzać. Bez treści rozmowy i bez danych.
export function pamiecZartow(db,{zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS czeslaw_zarty(org TEXT NOT NULL,konto TEXT NOT NULL,zart TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,zart)) STRICT`)
  const kasuj=kasowanie(db)
  const wstaw=db.prepare('INSERT INTO czeslaw_zarty VALUES(?,?,?,?) ON CONFLICT(org,konto,zart) DO UPDATE SET czas=excluded.czas')
  const ostatnie=db.prepare('SELECT zart FROM czeslaw_zarty WHERE org=? AND konto=? AND czas>? ORDER BY czas DESC,zart LIMIT ?')
  const stare=db.prepare('DELETE FROM czeslaw_zarty WHERE czas<=?'),konta=db.prepare('DELETE FROM czeslaw_zarty WHERE konto=?'),osoby=db.prepare('DELETE FROM czeslaw_zarty WHERE org=? AND konto=?')
  return {
    zapisz:(k,zart)=>{wstaw.run(k.org,k.konto,zart,zegar())},
    ostatnie:k=>ostatnie.all(k.org,k.konto,zegar()-SLAD_ZARTOW,PAMIEC_ZARTOW).map(r=>r.zart),
    zapomnij:k=>kasuj(()=>osoby.run(k.org,k.konto).changes),
    sprzataj:()=>kasuj(()=>stare.run(zegar()-SLAD_ZARTOW).changes),
    usunKonto:konto=>kasuj(()=>konta.run(konto).changes),
    kopia:konto=>db.prepare('SELECT org,zart,czas FROM czeslaw_zarty WHERE konto=? AND czas>? ORDER BY czas,zart').all(konto,zegar()-SLAD_ZARTOW)
  }
}

// Nigdy nie zmieniamy liczb ani zaleceń. Przy brakach, objawach i odmowach bez dopingu.
export function tonAnalizy(u,w,n,ziarno){
  if(!u.wstepy||w.zrodlo!=='lokalna'||w.zdrowie||w.propozycja||!w.czesci?.some(c=>c.rodzaj==='fakt')||w.czesci.some(c=>['brak','uwaga','granica'].includes(c.rodzaj)))return null
  const doping=u.motywowanie==='czesto'
  if(n.odWstepu<(doping?1:3))return null
  const wprost=u.bezposredniosc==='wprost'
  const zdania=doping?wprost?['Krok po kroku. Tak to dziś wygląda.','Najpierw fakty, potem robota.','Bez owijania, od tego zaczynasz.']:['Małymi krokami. Zobacz, gdzie jesteś.','Nie wszystko naraz. Zacznijmy od tego, co wiemy.','Spokojnie, popatrzmy razem.']:wprost?['Krótko i wprost.','Zacznę od konkretów.','Najważniejsze na początek.']:['Spójrzmy na to spokojnie.','Chodź, przejdziemy przez to po kolei.','Zacznijmy od tego, co wiemy.']
  const pula=zdania.filter(z=>z!==n.ostatniWstep)
  return pula[los(ziarno,pula.length)]
}
