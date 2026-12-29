// Druga linia rozumienia. Reguły znają konkretne sformułowania, a ludzie mówią po swojemu: na świeżych, potocznych zdaniach 1.4.0 odpowiada dobrze
// na mniej więcej co trzecie (pomiar 29.12.2026, dokumenty/WIESLAW-WARIANTY.md). Tutaj zdanie porównujemy z przykładami pytań, także z literówkami, i wybieramy najbliższe
// znaczenie. Bez modelu, bez sieci i bez danych osoby: moduł dostaje samo zdanie, a oddaje pytanie, na które reguły umieją odpowiedzieć na świeżych danych.
// Dwa progi: pewne znaczenie odpowiada od razu, niepewne wraca jako krótkie pytanie „Chodzi Ci o…”. Prośba o zmianę planu nigdy nie jest zgadywana.
import {plaski} from './lokalne.mjs'

// przed: znaczenie, które przy dużym podobieństwie wyprzedza reguły, bo te łapały w nim pojedyncze słowo. Pozostałe czekają, aż reguły nic nie powiedzą.
// znaczenie: n (nazwa do dopytania), q (pytanie kanoniczne) albo o (gotowa odpowiedź ogólna, bez danych), p (przykłady, jak mówią ludzie).
export const ZNACZENIA=Object.freeze([
  {id:'dzis',n:'dzisiejszy trening',q:'Co mam dziś w planie?',p:['co tam dziś','co dziś robimy','jaki trening dzisiaj','czy dziś coś biegam','mam dzisiaj bieganie','co przygotowałeś na dziś','dzisiaj biegać czy wolne','co mnie dziś czeka','jest dziś jakiś trening','dzisiejsza jednostka','na dziś jakieś zadanie']},
  {id:'jutro',n:'jutrzejszy trening',q:'Co mam jutro w planie?',p:['jutro wolne czy biegam','jutro odpoczynek czy trening','co robię jutro','co mnie czeka jutro','jaki bieg jutro','co radzisz na jutro','jutro coś mocnego','jutro mam luźno','jutrzejsza jednostka','jak wygląda jutro']},
  {id:'tydzien',n:'plan tego tygodnia',q:'Co mam w planie na ten tydzień?',p:['jak wygląda mój tydzień','rozpiska na tydzień','co w tym tygodniu biegam','treningi do niedzieli','co jeszcze w tym tygodniu','plan do końca tygodnia','jaki mam układ tygodnia']},
  {id:'cel',n:'cel tygodnia',q:'Ile kilometrów zostało mi do celu tygodnia?',p:['ile brakuje do celu','czy dobiję do celu','ile jeszcze muszę w tym tygodniu','ile zostało do planu tygodniowego','dużo mi brakuje do celu']},
  {id:'kilometry',n:'kilometry w tym tygodniu',q:'Ile przebiegłem w tym tygodniu?',p:['ile już nabiegane','ile mam w tym tygodniu na liczniku','ile kilometrów zrobione','ile wyszło w tym tygodniu']},
  {id:'dlugi',n:'ostatni długi bieg',q:'Jaki był mój najdłuższy bieg w tym miesiącu?',p:['kiedy biegałem coś dłuższego','ostatnie długie wybieganie','kiedy było ostatnie wybieganie','jak długi był ostatni długi bieg','dawno nie robiłem długiego']},
  {id:'ostatni',n:'ostatni trening',q:'Jak wypadł mój ostatni trening?',p:['jak mi poszło ostatnio','co biegałem ostatnio','oceń ostatni bieg','jak wyglądał poprzedni trening','jak mi wyszło bieganie','co powiesz o ostatnim biegu']},
  {id:'wolno',n:'dlaczego ostatni bieg był wolniejszy',q:'Dlaczego ostatni bieg był wolniejszy?',p:['czemu tak wolno biegłem','czemu ostatnio tak słabo','skąd to wolne tempo','dlaczego nogi nie niosły','czemu szło mi ciężko','co się stało że byłem wolny','dlaczego wczoraj było wolno']},
  {id:'tempo-ostatnie',n:'tempo ostatniego biegu',q:'Jakie było tempo ostatniego biegu?',p:['średnie tempo z wczoraj','jakim tempem biegłem','jak szybko wczoraj biegłem','ile na kilometr ostatnio','tempo z ostatniego treningu','po ile leciałem']},
  {id:'postepy',n:'postępy z miesiąca na miesiąc',q:'Czy robię postępy w porównaniu z poprzednim miesiącem?',p:['ten miesiąc lepszy od poprzedniego','ten miesiąc gorszy czy lepszy','idzie mi lepiej niż miesiąc temu','rozwijam się','widać poprawę','czy się poprawiam','jak wypadam na tle zeszłego miesiąca','jest progres','porównaj miesiące']},
  {id:'forma',n:'forma',q:'Jak wygląda moja forma?',p:['w jakiej jestem formie','jak stoję z formą','jestem w gazie','forma rośnie czy spada','jak u mnie z formą','czy forma idzie w górę']},
  {id:'przeciazenie',n:'czy nie za dużo trenujesz',q:'Czy się przetrenowuję?',p:['za mocno ostatnio trenuję','nie przesadzam z bieganiem','czy nie za dużo biegam','trenuję za ostro','czy nie za szybko zwiększam kilometry','nie za dużo tego','czy powinienem zwolnić z kilometrami','za duże obciążenie']},
  {id:'odpoczynek',n:'czy dziś odpocząć',q:'Czy powinienem dziś odpocząć?',p:['dać sobie dziś wolne','potrzebuję odpoczynku','lepiej odpuścić','robić sobie przerwę','odpocząć czy biegać']},
  {id:'gotowosc',n:'gotowość do startu',q:'Czy jestem gotowy na start?',p:['dam radę na zawodach','zdążę się przygotować','czy jestem przygotowany','starczy mi treningu do zawodów','mam szansę na zawodach','jak stoję przed startem']},
  {id:'prognoza-10',n:'prognoza na 10 km',q:'Jaka jest prognoza na 10 km?',p:['na ile pobiegnę dychę','jaki czas na 10 km dam radę','ile mogę pobiec na dychę','ile bym teraz pobiegł dychę','na co mnie stać na 10 km']},
  {id:'prognoza-5',n:'prognoza na 5 km',q:'Jaka jest prognoza na 5 km?',p:['na ile pobiegnę piątkę','jaki czas na 5 km dam radę','ile mogę pobiec na piątkę','na co mnie stać na 5 km']},
  {id:'prognoza-21',n:'prognoza na półmaraton',q:'Jaka jest prognoza na półmaraton?',p:['na ile pobiegnę połówkę','jaki czas na półmaraton dam radę','ile mogę pobiec w półmaratonie','na co mnie stać na połówkę']},
  {id:'do-startu',n:'ile dni do startu',q:'Ile dni do startu?',p:['kiedy zawody','ile czasu do zawodów','ile zostało do startu','kiedy biegnę zawody','za ile start']},
  {id:'rekordy',n:'Twoje rekordy',q:'Moje rekordy',p:['moje najlepsze czasy','najlepszy czas na dychę','najlepsze 10 km','najlepsza piątka','moje życiówki','jaki mam najlepszy wynik','najszybszy bieg na 5 km','mój top']},
  {id:'interwaly-kiedy',n:'następne interwały',q:'Kiedy mam następne interwały?',p:['kiedy szybkie bieganie','kiedy znowu powtórzenia','następny mocny trening','kiedy akcent']},
  {id:'interwaly-jak',n:'ostatnie interwały',q:'Jak mi poszły ostatnie interwały?',p:['ile powtórzeń zrobiłem','jak wyszły odcinki','jak poszły powtórzenia','czy równo biegłem odcinki','oceń moje interwały']},
  {id:'sen',n:'sen',q:'Jak spałem?',p:['ile spałem','jak z moim snem','czy dobrze śpię','jak wyglądał sen w tym tygodniu']},
  {id:'buty',n:'kilometry butów',q:'Ile kilometrów mają moje buty?',p:['czy buty do wymiany','ile przebiegły moje buty','buty już zużyte','kiedy nowe buty','ile jeszcze wytrzymają buty']},
  {id:'trener',n:'wiadomości od trenera',q:'Czy trener coś do mnie napisał?',p:['jest coś od trenera','odpisał mi trener','wiadomość od trenera','co pisał trener']},
  {id:'rok',n:'ten rok',q:'Jak wygląda mój rok?',p:['na tle zeszłego roku','lepiej niż rok temu','ile w tym roku','podsumuj rok','jak mi idzie w tym roku','statystyki z roku','rok do roku']},
  {id:'do-trenera',n:'pytania do trenera',q:'Co omówić z trenerem?',p:['o co zapytać trenera','co powiedzieć trenerowi','o czym pogadać z trenerem','przygotuj rozmowę z trenerem']},
  {id:'co-poprawic',n:'co poprawić',q:'Co powinienem poprawić?',p:['nad czym pracować','co robię źle','co mogę zrobić lepiej','moje słabe strony','co bym mógł poprawić']},
  // Pytania o zasady. Odpowiedź jest ogólna i mówi to wprost. Nie zależy od danych osoby.
  {id:'rozgrzewka',n:'jak się rozgrzać',o:'Zacznij od 10–15 minut spokojnego biegu. Potem kilka minut ćwiczeń w ruchu: wymachy, skipy, krążenia. Na koniec 3–4 krótkie przebieżki i dopiero wtedy szybkie odcinki. Przed spokojnym biegiem wystarczy wolny pierwszy kilometr. To ogólna zasada, szczegóły ustala trener.',
    p:['jak się rozgrzać','jaka rozgrzewka przed interwałami','rozgrzewka przed zawodami','co zrobić przed szybkim bieganiem','jak przygotować się do interwałów','ile rozgrzewki']},
  {id:'picie',n:'picie w biegu',o:'Pij wtedy, gdy czujesz pragnienie, małymi łykami. Przed krótkim, spokojnym biegiem w chłodzie zwykle nie trzeba nic zabierać. Na długim biegu i w upale miej picie przy sobie. Nie pij na siłę ani na zapas, bo nadmiar wody w długim biegu też jest groźny. Sposób na zawody sprawdź wcześniej na treningu. To ogólna zasada, a nie zalecenie dla Ciebie.',
    p:['ile pić na biegu','ile wody na maratonie','co pić podczas biegania','czy brać wodę na trening','kiedy pić na długim biegu','nawadnianie na zawodach','ile pić przed biegiem']},
  {id:'tydzien-startowy',n:'ostatni tydzień przed startem',o:'W ostatnim tygodniu przed startem biega się wyraźnie mniej, ale zostawia kilka krótkich, żywszych odcinków. Nie nadrabiaj opuszczonych treningów i nie próbuj nowych butów ani jedzenia. Najwięcej daje sen. Dokładny układ dni ustala trener.',
    p:['co robić w tygodniu startowym','jak trenować przed zawodami','tydzień przed startem','ostatnie dni przed zawodami','ile biegać przed startem','jak odpocząć przed zawodami']},
  {id:'tempo-startu',n:'jak zacząć zawody',o:'Pierwsze kilometry biegnij odrobinę wolniej niż tempo docelowe, bo na starcie prawie każdy rusza za szybko. W drugiej połowie możesz przyspieszyć. Własny plan tempa na konkretny bieg ułożysz w „Starty”, w karcie startu.',
    p:['jak zacząć półmaraton','w jakim tempie ruszyć na zawodach','jakim tempem zacząć bieg','strategia na zawody','jak rozłożyć siły','jak rozłożyć tempo na maratonie','ruszyć szybko czy wolno']},
  {id:'ile-na-start',n:'ile biegać przed startem',o:'Jednej liczby nie ma. Zależy od dystansu, stażu i czasu, który masz. Ważniejsza od rekordowego tygodnia jest regularność przez kilka miesięcy i stopniowe wydłużanie najdłuższego biegu. Ile to ma być u Ciebie, ustal z trenerem. Mogę pokazać, ile biegasz teraz.',
    p:['ile kilometrów tygodniowo na półmaraton','ile trzeba biegać na maraton','ile biegać żeby przebiec połówkę','jaki kilometraż na maraton']},
  {id:'zapis',n:'wpisanie biegu za Ciebie',o:'Biegu nie zapisuję z rozmowy, żeby nic nie trafiło do dziennika przez pomyłkę. Dotknij „Dodaj aktywność”: wpiszesz dystans i czas albo wczytasz plik z zegarka.',
    p:['zapisz że biegałem','zapisz że wczoraj biegałem 5 km','dopisz mi bieg do dziennika','wpisz trening za mnie','dodaj do dziennika wczorajszy bieg','zanotuj bieganie','zapisz mój bieg']},
  {id:'znajomi',n:'znajomi',o:'O znajomych nie opowiadam, bo widzę tylko Twoje dane. Ich wpisy znajdziesz w „Społeczność”.',
    p:['kto biegał ze znajomych','co u znajomych','co robią inni','kto dziś trenował','jak biegają koledzy','jak poszło kasi']},
  {id:'lzej',n:'lżejszy tydzień',o:'Mogę przygotować lżejszą wersję pojedynczego treningu, na przykład: „Skróć jutrzejszy bieg do 6 km” albo „Przesuń sobotni bieg na niedzielę”. Całego tygodnia nie zmieniam za jednym razem, żeby każda zmiana była Twoją decyzją.',
    p:['zrób lżejszy tydzień','ułóż mi tydzień lżej','odchudź mi plan','zmniejsz mi obciążenie w tym tygodniu','nie dam rady jutro wymyśl coś','coś lżejszego na jutro','zaproponuj lżejszy trening']},
  {id:'pora',n:'pora treningu',o:'Najlepsza pora to ta, o której naprawdę wyjdziesz. Zimą wybierz godzinę ze światłem albo zabierz lampkę, latem unikaj środka dnia. Mocny trening rób dwie, trzy godziny po większym posiłku.',
    p:['o której wyjść biegać','rano czy wieczorem','kiedy najlepiej biegać','o której jutro pobiec','jaka pora na trening']}
])

export const PRZED=new Set(['znajomi','zapis','tydzien-startowy','prognoza-5','prognoza-10','prognoza-21','wolno','rozgrzewka','picie','przeciazenie'])
const STOP=new Set('a i o w z na do mi ja to ten ta te tam no moj moja moje mam jest czy sie ci tak juz mnie ze za jak co ile kiedy'.split(' '))
// Rdzeń z pierwszych liter wystarcza do odmiany, a trójki liter wybaczają literówkę.
function cechy(tekst){
  const m=new Map(),dodaj=(k,w)=>m.set(k,(m.get(k)??0)+w)
  const slowa=plaski(tekst).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean)
  for(const s of slowa){
    dodaj('s:'+s.slice(0,5),STOP.has(s)?.25:1)
    if(s.length>3){const o='_'+s+'_';for(let i=0;i<o.length-2;i++)dodaj('t:'+o.slice(i,i+3),.28)}
  }
  for(let i=1;i<slowa.length;i++)dodaj('p:'+slowa[i-1].slice(0,4)+' '+slowa[i].slice(0,4),.4)
  return m
}
const PRZYKLADY=ZNACZENIA.flatMap(z=>[z.n,...(z.q?[z.q]:[]),...z.p].map(p=>({z,c:cechy(p)})))
const W_ILU=new Map()
for(const {c} of PRZYKLADY)for(const k of c.keys())W_ILU.set(k,(W_ILU.get(k)??0)+1)
const waga=k=>Math.log(1+PRZYKLADY.length/(1+(W_ILU.get(k)??0)))
const waz=c=>{let n=0;const w=new Map();for(const [k,v] of c){const x=v*waga(k);w.set(k,x);n+=x*x}return {w,n:Math.sqrt(n)||1}}
const WEKTORY=PRZYKLADY.map(({z,c})=>({z,...waz(c)}))
export const PROGI=Object.freeze({pewne:.52,moze:.42,przewaga:.06,przed:.58})
export function podobienstwa(tekst){
  const a=waz(cechy(tekst)),naj=new Map()
  for(const b of WEKTORY){
    let s=0
    for(const [k,v] of a.w){const u=b.w.get(k);if(u)s+=u*v}
    s/=a.n*b.n
    if(s>(naj.get(b.z)??0))naj.set(b.z,s)
  }
  return [...naj].map(([znaczenie,wynik])=>({znaczenie,wynik})).sort((x,y)=>y.wynik-x.wynik)
}
// Prośba o zmianę planu, zdanie o ciele i długi wywód nie są do zgadywania.
const ZMIANA=/^(?:prosze |mozesz |a |to )*(?:dodaj|dopisz|wpisz|usun|skasuj|przesun|przenies|skroc|wydluz|zamien|zmien|ustaw|zaplanuj)\b/
// null: nie wiadomo. {pewne:znaczenie} albo {moze:[znaczenia]}, najwyżej dwa.
export function domysl(tekst){
  const t=plaski(tekst).trim(),slow=t.split(/\s+/).length
  if(slow<2||slow>16)return null
  const l=podobienstwa(t),[a,b]=l
  if(!a||a.wynik<PROGI.moze)return null
  // Prośba o zmianę zawsze idzie najpierw zwykłą drogą. Dopiero gdy tam nikt jej nie zrozumiał, wolno powiedzieć, jak o nią poprosić.
  const zmiana=ZMIANA.test(t)
  if(zmiana)return a.znaczenie.o&&a.wynik>=PROGI.pewne?{pewne:a.znaczenie,wynik:a.wynik,zmiana}:null
  if(a.wynik>=PROGI.pewne&&a.wynik-(b?.wynik??0)>=PROGI.przewaga)return {pewne:a.znaczenie,wynik:a.wynik}
  return {moze:l.filter(x=>x.wynik>=Math.max(PROGI.moze,a.wynik-.12)).slice(0,2).map(x=>x.znaczenie),wynik:a.wynik}
}
// Zdanie wskazuje inny dzień niż pytanie, do którego jest podobne: „co mam w sobotę” to nie pytanie o dziś.
const DZIEN=/\b(?:poniedzial\w*|wtor\w*|srod[aeyę]\w*|czwart\w*|piatek|piatku|piatkow\w*|sobot\w*|niedziel\w*|pojutrze|przedwczoraj|weekend\w*|\d{1,2}[./]\d{1,2}|\d{1,2} (?:stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrzes|pazdz|listop|grud)\w*)/g
export const INNY_DZIEN=(tekst,z)=>{const w=plaski([z.q??z.o,z.n,...z.p].join(' '));return (plaski(tekst).match(DZIEN)??[]).some(d=>!w.includes(d.slice(0,5)))}
export function dopytanieODomysl(l){
  return l.length===1?'Chodzi Ci o: '+l[0].n+'? Napisz „tak” albo zapytaj inaczej.':'Nie mam pewności. Chodzi Ci o: 1) '+l[0].n+' czy 2) '+l[1].n+'?'
}
export function wybranyDomysl(tekst,ids){
  if(!ids?.length)return null
  const t=plaski(tekst).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),l=ids.map(id=>ZNACZENIA.find(z=>z.id===id)).filter(Boolean)
  if(/^(?:tak|no tak|dokladnie|wlasnie|zgadza sie|jasne|1|jeden|pierwsz\w*|o pierwsz\w*|(?:to |o )?(?:to|ten) pierwsz\w*)$/.test(t)&&(l.length===1||!/^(?:tak|no tak|dokladnie|wlasnie|zgadza sie|jasne)$/.test(t)))return l[0]??null
  if(l[1]&&/^(?:2|dwa|drug\w*|o drug\w*|(?:to |o )?(?:to|ten) drug\w*)$/.test(t))return l[1]
  return l.find(z=>plaski(z.n)===t)??null
}
