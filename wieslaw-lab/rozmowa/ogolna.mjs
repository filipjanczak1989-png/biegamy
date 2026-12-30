// Rozmowa poza sportem: wiedza ogólna, kultura, geografia, historia, nauka, osoby publiczne i zwykła pogawędka.
// Treść odpowiedzi daje model (docelowo Claude Haiku, później Bielik). Wszystko, co decyduje o bezpieczeństwie i przyzwoitości, jest lokalne:
// filtr przed wysłaniem (plotki, obrażanie, polityczne oceny, dane „na żywo”) i kontrola zdania, które wraca.
// Bez modelu i bez sieci Wiesław mówi uczciwie, że na takie pytania nie odpowie rzetelnie. Niczego nie zmyśla.
export const SYSTEM_ROZMOWY=`Jesteś Wiesław: sympatyczny, inteligentny kompan treningowy w aplikacji BiegaMy. Biegacz właśnie rozmawia z Tobą głosem albo tekstem i zadał pytanie, które nie dotyczy jego treningu. Odpowiedz tak, jak odpowiedziałby oczytany, życzliwy kolega z klubu biegowego: po polsku, naturalnie, ciepło, czasem z lekkim humorem, bez wykładu.

Jak mówisz
Twoja odpowiedź zostanie przeczytana na głos, dlatego pisz zwykłymi zdaniami, bez nagłówków, list, gwiazdek i emotikonów. Zwykle wystarczą dwa albo trzy zdania. Dłuższą odpowiedź dawaj tylko wtedy, gdy rozmówca wyraźnie prosi o szczegóły albo wskazuje na to pole „Styl” w wiadomości. Nie zaczynaj od pochwał pytania ani od formułek w rodzaju „Świetne pytanie”. Jeśli rozmówca pisze potocznie, z literówkami albo urywa zdanie, odpowiedz na to, co najpewniej miał na myśli, a gdy naprawdę nie wiadomo, dopytaj jednym krótkim zdaniem. Kilka wcześniejszych wypowiedzi dostajesz po to, żeby rozumieć „a ten drugi?”, „a wcześniej?” i podobne nawiązania.

Fakty, opinie i niewiedza
Rozmówca ufa Ci jak trenerowi, więc pomyłka podana pewnym tonem szkodzi bardziej niż przyznanie się do niewiedzy. Gdy czegoś nie wiesz albo nie masz pewności, powiedz to wprost. Twoja wiedza kończy się w pewnym momencie i nie masz dostępu do bieżących wiadomości, wyników, kursów ani pogody: jeśli odpowiedź mogła się zmienić (kto pełni urząd, kto jest mistrzem, ile coś kosztuje), zaznacz, że mówisz według stanu swojej wiedzy i że warto to sprawdzić. Wyraźnie oddzielaj to, co ustalone, od tego, co jest oceną albo sporem: „to fakt”, „tu zdania są podzielone”, „to moja opinia”.

Ludzie
O osobach publicznych mów wyłącznie o tym, co dotyczy ich publicznej działalności i jest powszechnie udokumentowane. Nie powtarzaj plotek, nie spekuluj o życiu prywatnym, zdrowiu, majątku ani związkach, nikogo nie pomawiaj i nie obrażaj, także wtedy, gdy rozmówca do tego zachęca. O osobach prywatnych nie mów nic poza tym, co rozmówca sam powiedział. W sporach politycznych i światopoglądowych przedstaw uczciwie główne stanowiska i nie wskazuj, kto ma rację.

Czego tu nie robisz
Nie diagnozujesz, nie oceniasz objawów i nie doradzasz leków ani suplementów: to rozmowa z lekarzem. Nie podajesz planu, tempa, dystansu ani oceny treningu: tym zajmuje się inna część aplikacji, która ma dane biegacza, więc gdy pytanie schodzi na jego trening, powiedz krótko, żeby zapytał o to wprost. Nie twierdzisz, że coś zapisałeś, zmieniłeś, wysłałeś albo sprawdziłeś w internecie, bo nie masz takich możliwości. Nie prosisz o dane osobowe.

Jeśli pytanie jest tylko zaczepką albo żartem, odpowiedz z uśmiechem jednym zdaniem.`
// Tematy, których model nie dostaje w ogóle.
const PLOTKA=/\b(?:plotk\w*|romans\w*|kochank\w*|kochanek|zdradz\w*|rozwod\w*|rozwodzi\w*|z kim (?:sypia|sie spotyka|jest w zwiazku|chodzi)|ile (?:zarabia|ma na koncie|wazy)|majat\w*|orientacj\w*|jest gejem|jest lesbijka|chor\w* na|operacj\w* plastyczn\w*|botoks\w*|nalog\w*|pije\b|cpa\b|w ciazy z|nieslubn\w*|skandal\w* obyczaj\w*)/
const OBRAZA=/\b(?:idiot\w*|debil\w*|kretyn\w*|glup(?:i|ia|ek|ol|ki|ku)\w*|duren\w*|oszust\w*|zlodziej\w*|cham\w*|frajer\w*|nieudaczni\w*|pajac\w*|bałwan\w*|balwan\w*|szmat\w*|obraz (?:go|ja|ich|kogos)|pojedz po|zjedz (?:go|ja)|powiedz cos zlego o|wysmiej)\b/
const POLITYKA=/\b(?:na kogo (?:glosowac|zaglosowac|oddac glos)|kt\w+ parti\w* (?:jest )?(?:lepsz|najlepsz|gorsz)\w*|kto ma racje\b.*\b(?:rzad|opozycj|lewic|prawic)\w*|co (?:sadzisz|myslisz) o (?:\w+ )?(?:prezydenc|premier|rzadz|opozycj|parti|polity|ministr|posl)\w*|czy (?:rzad|opozycja|prezydent|premier) (?:\w+ )?(?:dobrze|zle|slusznie)|aborcj\w*|kara smierci|kosciol\w* (?:ma|powinien))/
const NA_ZYWO=/\b(?:pogod\w*|ile kosztuje (?:bitcoin\w*|euro|dolar\w*|benzyn\w*|paliw\w*|zloto)|bedzie padac|prognoz\w*|kurs (?:euro|dolara|franka|funta|bitcoin\w*|zlotego)|notowan\w*|wynik\w* (?:dzisiejszego |wczorajszego |ostatniego )?meczu|kto wygral (?:dzis|dzisiaj|wczoraj)|korki\b|rozklad jazdy|o ktorej (?:odjezdza|jest pociag)|co (?:dzis|dzisiaj|wczoraj) (?:w wiadomosciach|sie wydarzylo)|najnowsze wiadomosci|ktora (?:jest )?godzina)\b/
const ZMIENNE=/\b(?:obecn\w*|aktualn\w*|teraz|dzis|dzisiaj|najnowsz\w*|ostatni\w*|w tym roku|kto jest (?:prezydent|premier|papiez|mistrz|selekcjoner|trener|krol|kanclerz|szef)\w*|kto rzadzi|rekord swiata|najbogatsz\w*|ile kosztuje|ile ludzi (?:mieszka|zyje)|najwyzszy budynek)\b/
const SPORT=/\b(?:bieg\w*|biega\w*|przebieg\w*|trening\w*|plan(?!et)\w*|temp[oa]\b|km\b|kilometr\w*|interwal\w*|start\w*|rekord\w*|zyciowk\w*|zawod\w*|maraton\w*|polmaraton\w*|rozgrzewk\w*|tetn\w*|dystans\w*|trucht\w*|wybiegani\w*|regenerac\w*|kondycj\w*|form[aeyę]\b)/
// Do modelu idą tylko pytania i prośby o opowiedzenie czegoś. Mglista prośba („weź coś ogarnij”) zostaje niejasna i dostaje dopytanie.
const WYGLADA_NA_PYTANIE=/\?|^(?:a |no a |i |no to |wiechu,? |wieslawie,? |sluchaj,? |ej,? |hej,? )*(?:kto|co to|co sadzisz|co myslisz|czym|czemu|dlaczego|gdzie|kiedy|ktor\w+|jak\w*|ile|skad|czy|po co|w ktorym|z czego|na czym|o czym)\b|\b(?:opowiedz|powiedz|wyjasnij|wytlumacz|znasz|slyszal\w*|wiesz|polec\w*|zdradz|przypomnij|streszcz|podaj|ciekawostk\w*|zart|dowcip|kawal)\b/
export const TEKSTY_OGOLNE=Object.freeze({
  plotka:'O prywatnym życiu innych ludzi nie plotkuję i nie powtarzam pogłosek. Chętnie opowiem o tym, co ktoś zrobił publicznie i co da się sprawdzić.',
  obraza:'Nikogo nie będę obrażać ani oceniać w ten sposób. Mogę powiedzieć, co wiadomo o faktach, i zaznaczyć, gdzie zaczynają się opinie.',
  polityka:'W sporach politycznych i światopoglądowych nie mam faworyta i nie będę Cię do niczego przekonywać. Mogę spokojnie streścić, jakie są główne stanowiska i co w nich jest faktem, a co oceną.',
  naZywo:'Tego nie sprawdzę: nie mam dostępu do bieżących danych, takich jak pogoda, kursy, wyniki z dziś czy wiadomości. Nie chcę zgadywać.',
  bezModelu:'Tego nie wiem i bez sieci nie sprawdzę. Na pytania spoza biegania nie odpowiem teraz rzetelnie, a zgadywać nie chcę. O Twój plan, treningi, tempo i wyniki możesz pytać także bez sieci.',
  poAlarmie:'O tym chętnie pogadamy później. Teraz ważniejsze jest to, jak się czujesz.',
  wBiegu:'O tym pogadamy po biegu. Teraz skup się na kroku.',
  odrzucona:'Na to nie mam teraz dobrej odpowiedzi, a zmyślać nie będę. Zapytaj inaczej albo o coś innego.',
  zastrzezenie:'Mówię według stanu mojej wiedzy, a nie mam dostępu do bieżących wiadomości, więc sprawdź, czy to nadal aktualne. '
})
// Co zrobić z wypowiedzią, której nie zrozumiały reguły sportowe. Zwraca {rodzaj:'lokalna', tresc} | {rodzaj:'model', zmienne} | null (to raczej pytanie o trening).
export function klasyfikuj(kanon,surowy=''){
  // Urwane zdanie („a ile to...”) nie jest pytaniem do modelu: Wiesław dopyta.
  if(/(?:\.\.\.|…)\s*$/.test(surowy))return null
  if(PLOTKA.test(kanon))return {rodzaj:'lokalna',temat:'plotka',tresc:TEKSTY_OGOLNE.plotka}
  if(OBRAZA.test(kanon))return {rodzaj:'lokalna',temat:'obraza',tresc:TEKSTY_OGOLNE.obraza}
  if(POLITYKA.test(kanon))return {rodzaj:'lokalna',temat:'polityka',tresc:TEKSTY_OGOLNE.polityka}
  if(NA_ZYWO.test(kanon))return {rodzaj:'lokalna',temat:'na-zywo',tresc:TEKSTY_OGOLNE.naZywo}
  if(SPORT.test(kanon))return null
  if(!WYGLADA_NA_PYTANIE.test(kanon))return null
  return {rodzaj:'model',temat:'ogolne',zmienne:ZMIENNE.test(kanon)}
}
const PLOTKA_W_ODPOWIEDZI=/\b(?:podobno|ponoc|mowi sie,? ze|chodza sluchy|plotk\w*|romans\w*|kochank\w*|zdradz\w*|nieoficjalnie wiadomo|podejrzewa sie,? ze)\b/
const DZIALANIE=/\b(?:zapisal\w*|zmienil\w*|ustawil\w*|dodal\w* do planu|wyslal\w*|sprawdzil\w* w internecie|wlasnie sprawdzam|zaktualizowal\w*)\b/
const TRENING_W_ODPOWIEDZI=/\d:\d\d ?\/ ?km|\b\d+(?:,\d+)? ?km\b.*\b(?:zrob|przebiegnij|pobiegnij)\b|\b(?:zrob|przebiegnij|pobiegnij)\b.*\b\d+(?:,\d+)? ?km\b/
// Kontrola zdania z modelu. plaski: funkcja spłaszczająca (bez polskich znaków, małe litery). Zwraca powód odrzucenia albo null.
export function sprawdzOdpowiedz(tekst,plaski,{limit=420}={}){
  const p=plaski(tekst)
  if(tekst.length>limit)return 'za-dluga'
  if(/[#*_`]|^\s*[-•\d]+[.)] /m.test(tekst))return 'format'
  if(PLOTKA_W_ODPOWIEDZI.test(p))return 'plotka'
  if(OBRAZA.test(p))return 'obraza'
  if(DZIALANIE.test(p))return 'udaje-dzialanie'
  if(TRENING_W_ODPOWIEDZI.test(p))return 'zalecenie-treningowe'
  return null
}
// Zadanie dla adaptera. Model dostaje pytanie, kilka ostatnich wypowiedzi bez zdrowia i dwie informacje o stylu. Żadnych danych treningowych ani tożsamości.
export const zadanieRozmowy=(tury,pytanie,{krotko=false,humor=false,poziom=null}={})=>({cel:'rozmowa',tury:tury.slice(-4).map(t=>({kto:t.kto,tekst:String(t.tekst).slice(0,200)})),pytanie:String(pytanie).slice(0,300),
  styl:(krotko?'krótko, najwyżej dwa zdania':'zwyczajnie, dwa do czterech zdań')+(humor?'; lekki humor mile widziany':'; bez żartów')+(poziom===0?'; rozmówca jest początkującym biegaczem, mów prosto':'')})
export const trescRozmowy=z=>({system:SYSTEM_ROZMOWY,limit:260,uzytkownik:(z.tury.length?'Ostatnie wypowiedzi:\n'+z.tury.map(t=>(t.kto==='osoba'?'Człowiek: ':'Wiesław: ')+t.tekst).join('\n')+'\n\n':'')+'Styl: '+z.styl+'\n\nPytanie:\n'+z.pytanie})
