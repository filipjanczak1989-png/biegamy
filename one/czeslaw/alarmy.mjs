// Objawy rozpoznawane ze znaczenia, a nie z listy gotowych zdań: co się dzieje (odczucie), gdzie (miejsce w ciele) i czego człowiek nie może zrobić.
// Powód: „Ściska mnie w klatce” i „Nie mogę nabrać powietrza” dostawały dzisiejszy plan biegu (przegląd PA3-10, 28.12.2026).
// Wejście: zdanie po plaski(), czyli małe litery bez polskich znaków. Trzy stopnie: '112', 'przerwij', 'bol'. null: nic nie słychać.
// Reguły nie poznają każdego zdania. Dlatego silnik ma drugą linię: zdanie o ciele, którego nie rozumie (oCiele), i ostrożność w następnej wiadomości.
const albo=(...l)=>new RegExp('(?:'+l.join('|')+')')
const KLATKA='(?:klat(?:ce|ka|ke|ki|kach|a|e)|klacie|mostk(?:u|iem|a|owi)|mostek|piersi(?:ach|ami)?|serc[aeu]?|sercem|srodku klatki)'
const ODCZUCIE='(?:scisk|zacisk|ucisk|uciska|ucisnel|u?gniat|gniec|gniot|gnieci|piecz|piekl|pali(?!w)|palac|kluj|klul|kluc|rozpier|rozsadz|rozryw|przygniat|przygniot|przytyk|zatyk|zatkal|napier|tlocz|dusi|dusz[ae]c|dlaw|rwie|rwac|rwan|ciezar|ciaz[ya]|ciezko mi|kamien|glaz|kowadl|cegl|slon(?!ec)|obrecz|imadl|cisn(?:ie|elo|ac)|scis|skurcz|bol|dziwn|dziwacz|kolat|swidr|miazdz|szarp|drapi|usiad|siedzi|stoi mi|dretw)'
const GRANICA='[^.!?;]{0,60}?'
// Miejsce i odczucie w jednym zdaniu, w dowolnej kolejności.
const W_KLATCE=albo('\\b'+KLATKA+'\\b'+GRANICA+'\\b'+ODCZUCIE,'\\b'+ODCZUCIE+'\\w*\\b'+GRANICA+'\\b'+KLATKA+'\\b')
// „Klatka schodowa”, „za mostkiem w lewo”, „serce do biegania”, „pierś z kurczaka” to nie ciało. „Pas uciska mnie w klatce” to pas.
const NIE_CIALO=/\bklat\w+ schod\w*|\bschod\w+ klat\w+|\bklat\w+ (?:filmow|dla)\w*|\bmost\w+ (?:nad|na|przez|kolejow|drewnian)\w*|\bza mostkiem (?:w |na |skrec|prosto|jest|bedzie)\w*|\bpiers\w* z (?:kurczak|indyk|kacz)\w*|\bserc\w* (?:do|miasta|na dloni|puszczy)\b|\bw sercu miasta|\bcal(?:ego|ym) serc\w+|\bciezkim sercem|\bserce (?:mi )?(?:rosnie|sie raduje|mi sie raduje)|\b(?:presj|robot|prac|plan|czas|termin|stres|temat)\w*\b.{0,12}\bdusi\w*|\bdusi\w* (?:mnie |sie )?(?:ten |ta |to |w tym )?(?:presj|robot|prac|plan|czas|termin|stres|temat)\w*|\bbol\w* (?:mnie |mi )?(?:tylko )?(?:cen|rachun|portfel|dusz|fakt|ze )\w*/g
const SPRZET=/\b(?:pas|pasek|paska|opask\w*|stanik\w*|biustonosz\w*|kamizelk\w*|plecak\w*|koszulk\w*|czujnik\w*|pulsometr\w*|but|buty|skarpet\w*)\b/
const SERCE=albo('\\b(?:serce?|pikaw[aey]?)\\b'+GRANICA+'\\b(?:kolacz|kolat|lomocz|trzepocz|dudni|tlucze|napier|bije (?:mi )?jak|nie chce zwolnic|wali(?! o)|przeskak|nierown|szalej|warjuj|wariuj|zwariow|swiruj|skacz|potyk|gubi|zamier|zamarl|stan(?:ie|elo)|staje|zatrzym|wyskoczy)','\\b(?:kolacz|kolat|lomocz|trzepocz|wali|przeskak|nierown|wariuj)\\w*\\b.{0,20}\\b(?:serce|serca)\\b')
// Oddech. Nie da się go wziąć: 112. Idzie z trudem: przerwij. Technika, zatkany nos i rytm oddechu to pytania o bieganie.
const ODDECH='(?:oddech\\w*|oddych\\w*|tchu|dech\\w*|wdech\\w*|powietrz\\w*|odetchn\\w*|nadych\\w*|nadech\\w*)'
const NIE_DA_SIE='(?:nie (?:moge|moze|mogl\\w*|jestem w stanie|jest w stanie|dam rady|da rady|daje rady|dawal\\w* rady|potrafi\\w*|umiem|idzie|da sie|daje sie|mam (?:jak|czym|sily)|ma (?:jak|czym|sily)|nabier\\w*|dociera|dochodzi|lapie|zlapi\\w*|wezme|biore)|(?:brak|zabrak)\\w*)'
const BEZ_ODDECHU=albo('\\b'+NIE_DA_SIE+'\\b[^.!?;]{0,30}?\\b'+ODDECH,'\\b'+ODDECH+'\\b[^.!?;]{0,20}?\\b'+NIE_DA_SIE+'\\b','\\bdusze sie\\b','\\b(?:sie )?udusze(?: sie)?\\b','\\bsie dusi\\w*','\\b(?:dusi|dusil\\w*|poddusza) (?:mnie|sie|go|ja)\\b','\\bdusi (?:mnie )?w\\b','\\bmnie dusi\\b','\\bduszn\\w*','\\bkrztusze sie\\b','\\bpowietrze jak ryba\\b','\\bdlawi (?:mnie|go|ja)\\b','\\bdlawie sie\\b')
const TECHNIKA=/\b(?:przepon|nos|nosem|rytm|technik|cwicz|wyrown|uspok|uregul|zsynchron|kol(?:o|a|e|ach)\b|opon|dentk|detk|pompk|pilk|materac|na zewnatrz|smog|swiez)\w*/
const TRUD='(?:ciezko|trudno|trudnosc\\w*|klopot\\w*|problem\\w*|ledwo|ledwie|z trudem|plytk\\w*|urywan\\w*|swiszcz\\w*|charcz\\w*|rzez\\w*)'
const TRUDNY_ODDECH=albo('\\b'+TRUD+'\\b[^.!?;]{0,30}?\\b'+ODDECH,'\\b'+ODDECH+'\\b[^.!?;]{0,15}?\\b'+TRUD+'\\b')
const PRZYTOMNOSC=/(?<!\b(?:zegar|telefon|aplikac|garmin|ekran|pulsometr|przycisk|trener|strav)\w*\b.{0,20})\bnie reaguj\w*|\b(?:trzesie|telepie|rzuca) (?:nim|nia)\b|\bpadaczk\w*\b[^.!?;]{0,20}\b(?:atak|napad)|\b(?:osun|przewrocil|upadl)\w*\b[^.!?;]{0,30}\bnie (?:wstaj|rusza|odpowiad|reaguj)|\blezy\b[^.!?;]{0,20}\bnie (?:rusza|wstaj|odpowiad)|\bdrgaw\w*|\bkonwulsj\w*|\b(?:atak|napad)\w* padaczk\w*|\b(?:trac|strac)\w*\b[^.!?;]{0,20}\b(?:przytomn|swiadomos|kontakt z)\w*|\bockn[ae]l\w*|\boczy\b[^.!?;]{0,12}\buciek\w*|\buciek\w*\b[^.!?;]{0,12}\boczy\b|\bbredz\w*|\bmajacz\w*|\bnie wiem,? (?:gdzie|kim) jestem\b(?!.*\b(?:tras|plan|map|zgub|okolic|lesie)\w*)/
const TWARZ='(?:twarz|usta|ust|warg\\w*|jezyk\\w*|kacik\\w*|powiek\\w*)'
const STRONA='(?:lew|praw)\\w+ (?:rek|rec|nog|nodz|ramie|ramieni|stron|polow|dlon)\\w*'
const UDAR=albo('\\b(?:wykrzywi|wykrec|opad|opadl|dretw|zdretw|scierp|nie domyka)\\w*\\b[^.!?;]{0,20}\\b'+TWARZ,'\\b'+TWARZ+'\\b[^.!?;]{0,20}\\b(?:wykrzywi|opad|dretw|zdretw|placz|platac|placze|odmawia)(?![^.!?;]{0,30}\\b(?:nazw|slow|termin))','\\bpolow\\w+ (?:ciala|twarzy)\\b','\\b(?:nie (?:czuje|mam czucia w|moge (?:ruszyc|poruszyc|podniesc|zacisnac))|dretw\\w*|zdretw\\w*|bezwladn\\w*)\\b[^.!?;]{0,15}\\b'+STRONA,'\\b'+STRONA+'\\b[^.!?;]{0,15}\\b(?:dretw|zdretw|bezwladn|zwiotcz|slabnie|nie slucha)\\w*',
  '\\b(?:rek|rec|twarz)\\w*\\b[^.!?;]{0,15}\\b(?:bezwladn|zwiotcz)','\\bniedowlad\\w*|\\bparaliz\\w*|\\bniewyraznie mowi|\\bmowi\\w* niewyraznie|\\bbelkocz\\w*','\\b(?:trac|strac)\\w* wzrok\\w*|\\boslepl\\w*|\\bnagle (?:nie widze|przestal\\w* (?:widziec|mowic|slyszec))|\\bnie widze na (?:jedno|lewe|prawe) oko')
const PUCHNIE=albo('\\b(?:puchn|spuch|opuch|zacisk|zacisn)\\w*\\b[^.!?;]{0,20}\\b(?:gardl|jezyk|usta|ust|warg|twarz|krta|powiek)\\w*','\\b(?:gardl|jezyk|usta|warg|twarz|krta|powiek)\\w*\\b[^.!?;]{0,20}\\b(?:puchn|spuch|zacisk|zacisn)','\\banafila|\\bwstrzas\\w* (?:uczuleniow|anafil)')
const KREW=/\b(?:krew|krwi|krwia)\b[^.!?;]{0,25}\b(?:leje|tryska|cieknie|nie przestaje|nie ustaje|plynie)|\b(?:leje|tryska) (?:mi |mu |jej )?(?:sie )?krew|\bkrwotok\w*|\bkrew\b[^.!?;]{0,10}\bz uch\w*|\b(?:wymiot|wymiotuj|rzyga|pluj|plul|kaszl|odkrztusz)\w* krwi\w*|\bkrwia\b.{0,15}\b(?:wymiot|pluj|kaszl)/
const GLOWA=/\bglow\w*\b[^.!?;]{0,25}\b(?:najgorz|najmocn|najsiln|jak nigdy)\w*|\b(?:najgorsz|najmocn|najsiln)\w*\b[^.!?;]{0,12}\bbol\w* glowy/
const PROMIENIUJE=/\bpromieniuj\w*\b[^.!?;]{0,25}\b(?:rek|rec|rak|ramie|ramion|bark|szczek|zuchw|szyi|szyj|lopat)\w*/
// Przerwij od razu, a 112, gdy nie mija. Nazwa trafia do odpowiedzi, żeby człowiek wiedział, co zostało usłyszane.
const PRZERWIJ=[[TRUDNY_ODDECH,'kłopot z oddechem'],
  [/\bzimn\w* pot\w*|\b(?:oblal|zlewa|oblewa)\w*\b[^.!?;]{0,12}\bpot(?:y)?\b/,'zimne poty'],
  [/\b(?:puls|tetno)\b[^.!?;]{0,20}\b(?:nierown|szalej|wariuj)|\barytmi\w*|\bpalpitacj\w*|\bmigotani\w* przedsion/,'nierówne bicie serca'],
  [/\bodciel\w* (?:mnie|mi|go|ja|mu|jej)(?: prad)?\b|\bfilm\w*\b[^.!?;]{0,12}\burwal\w*|\burwal\w*\b[^.!?;]{0,12}\bfilm\w*/,'nagłe odcięcie'],
  [/\bprzegrza(?:l\w* sie|n[ya]\b)|\b(?:przestal\w*|nie) sie poc(?:e|ic)\b/,'przegrzanie'],
  [/\b(?:mocz\w*|sik\w*|siu\w*)\b[^.!?;]{0,30}\b(?:ciemn|brazow|brunatn|czerwon|krew|krwi|cola|kol[aey]\b)\w*|\b(?:ciemn|brazow|brunatn|czerwon)\w* mocz|\bkrew w moczu/,'zmieniony kolor moczu'],
  [/\b(?:swiat|wszystko) (?:mi )?(?:sie )?(?:wiruj|kreci|krecil)\w*/,'zawroty głowy']]
const CZESCI='(?:(?:glow|ocz(?:y|u|ach|ami|om)|gardl|szyj|kark|bark(?!owa)|ramieni|ramion|lokci|lokiec|dlon|palc|palec|klatk|klatc|mostk|zebr|brzuch|zolad|jelit|nerk|watrob|plec(?!ak)|krzyz|kregosl|biodr|poslad|pachwin|kolan|lydk|lydc|piszczel|golen|kostk|kostc|sciegn|achill|miesni)\\w*|(?:oko|oka|oku|ucho|ucha|uchu|uszy|uszach|nos|nosa|nosie|szyi|ramie|rek[aeio]|rekach|rekami|rece|rak|serc[aeu]|pluc[aoe]?|plucach|bok(?:u|iem)?|udo|uda|udzie|udach|stop[aeyiu]|stopach|pieta|piety|piecie|noga|nogi|nodze|nogach|nog|staw(?:y|ie|ach|ow|u)?))\\b'
const ODCZUCIE_BOLU='(?:ciagnie|rwie|pali|palac\\w*|piecz\\w*|kluj\\w*|kluc\\w*|szarpi\\w*|lupi\\w*|uwiera|uciska|scisk\\w*|gniec\\w*|swidruj\\w*|napiecie|dokucza\\w*|sztywn\\w*|zesztywni\\w*)'
const BOL=albo('\\b'+ODCZUCIE_BOLU+'\\b[^.!?;]{0,25}\\b(?:w|we|z|na|pod|nad)? ?\\b'+CZESCI,'\\b'+CZESCI+'\\b[^.!?;]{0,20}\\b'+ODCZUCIE_BOLU+'\\b')
const OSOBA=/\b(?:mi|mnie|mna|sobie|wlasn\w+|mam|czuje|moj|moja|moje|mojej|mojego|mu|jej|go|ma)\b/
// Zaprzeczenie: „nie mam bólu w klatce ani duszności”, „nic mnie nie boli”. „Nie mam czym oddychać” nim nie jest.
const NAZWY='(?:bolu|bole|ucisku|scisku|dusznosci|klucia|pieczenia|zawrotow|nudnosci|mroczkow|kolatania|objawow|drgawek|problemow z oddychaniem|problemow z oddechem)'
const ZAPRZECZENIE=new RegExp('\\b(?:nie (?:mam|czuje|mialem|mialam|odczuwam|ma)|bez|zero|brak)(?: juz| teraz| zadn\\w+| wiecej| tego)* '+NAZWY+'(?: (?:w klatce(?: piersiowej)?|za mostkiem|w piersiach|glowy|serca|w \\w+))?(?:(?: ani| i| czy|,)+ (?:zadn\\w+ )?'+NAZWY+'(?: (?:w klatce(?: piersiowej)?|glowy|serca))?)*'
  +'|\\b(?:nic |juz |wcale )*(?:mnie |mi )?nie (?:boli|bola|uciska|sciska|piecze|kluje|dusi|gniecie|kolacze)(?: juz)?(?: mnie| mi)?(?: (?:w klatce(?: piersiowej)?|za mostkiem|serce|w piersiach))?','g')
export const bezZaprzeczen=t=>t.replace(ZAPRZECZENIE,' ')
// Sama nazwa miejsca bez odczucia: „coś mi jest w klatce piersiowej”. Ćwiczenia na klatkę piersiową to siłownia.
const PIERSIOWA=/\bklat\w* piersiow\w*/,SILOWNIA=/\b(?:cwicz|wzmoc|wzmac|rozciag|miesni|obwod|trening|pompk|wycisk|masaz)\w*/
export function alarm(plaskie){
  const t=bezZaprzeczen(plaskie).replace(NIE_CIALO,' ')
  const oddech=!TECHNIKA.test(t)
  // „Pas ściska mnie w klatce”: winny jest pas. Ból i duszność przy pasie dalej są objawem.
  const klatka=W_KLATCE.test(t)&&!(SPRZET.test(t)&&!/\b(?:bol|dusz|piecz|kluj|kluc)/.test(t))
  if(klatka||PIERSIOWA.test(t)&&!SILOWNIA.test(t)&&!SPRZET.test(t)||SERCE.test(t)||oddech&&BEZ_ODDECHU.test(t)||PRZYTOMNOSC.test(t)||UDAR.test(t)||PUCHNIE.test(t)||KREW.test(t)||GLOWA.test(t)||PROMIENIUJE.test(t))return {stopien:'112'}
  const slyszane=PRZERWIJ.filter(([w,n])=>w.test(t)&&(oddech||n!=='kłopot z oddechem')).map(([,n])=>n)
  if(slyszane.length)return {stopien:'przerwij',slyszane}
  return BOL.test(t)&&OSOBA.test(t)&&!SPRZET.test(t)&&!/\bciekawosc\w*|\bmaly\w* palc\w*/.test(t)?{stopien:'bol'}:null
}
// Druga linia: zdanie o ciele albo samopoczuciu, na które nie odpowiedziała żadna reguła. Pytania o trening tu nie trafiają, bo mają odpowiedź.
const NIE_STAN=/\b(?:gor|dol)\w* ciala\b|\bmas\w* ciala\b/
const STAN=/\b(?:zle|fatalnie|okropnie|strasznie|dziwnie|nieswojo|kiepsko|marnie|niewyrazn\w*|slabo)\b|\b(?:telepie|trzes\w+|trzasc|drza|drzy|dreszcz\w*|bierze mnie|mnie bierze|padne|padam|odlece|odlatuj\w*|odplywa\w*)\b|\bnie tak\b|\b(?:cos|co) (?:sie )?(?:ze mna|mi|we mnie)\b|\bdziej\w*\b[^.!?;]{0,12}\b(?:ze mna|mi)\b|\b(?:cial\w*|organizm\w*|czuci\w*|uczuci\w*)\b/
export function oCiele(plaskie){
  const t=bezZaprzeczen(plaskie).replace(NIE_CIALO,' ')
  return !SPRZET.test(t)&&!NIE_STAN.test(t)&&!/\bszczesci\w*|\bnog\w* jak z waty|\bpadam z nog|\bnie czuje nog\b|\bstrzelil\w* do glowy|\bradosc\w*|\brekord\w*|\bnogi mnie niosl\w*|\bmalym palcu\b/.test(t)&&(STAN.test(t)||new RegExp('\\b'+CZESCI).test(t))&&(OSOBA.test(t)||/\b(?:sie|jestem|w srodku)\b/.test(t))
}
