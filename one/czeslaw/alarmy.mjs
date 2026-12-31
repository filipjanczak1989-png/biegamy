// Objawy rozpoznawane ze znaczenia, a nie z listy gotowych zdań: co się dzieje (odczucie), gdzie (miejsce w ciele) i czego człowiek nie może zrobić.
// Powód: „Ściska mnie w klatce” i „Nie mogę nabrać powietrza” dostawały dzisiejszy plan biegu (przegląd PA3-10, 28.12.2026).
// Wejście: zdanie po plaski(), czyli małe litery bez polskich znaków. Trzy stopnie: '112', 'przerwij', 'bol'. null: nic nie słychać.
// Reguły nie poznają każdego zdania. Dlatego silnik ma drugą linię: zdanie o ciele, którego nie rozumie (oCiele), i ostrożność w następnej wiadomości.
import {dodatkowy,popraw,zwykle} from './rozpoznanie.mjs'
import {opisObjawu,sklej} from './opisy.mjs'
const albo=(...l)=>new RegExp('(?:'+l.join('|')+')')
const KLATKA='(?:klat(?:ce|ka|ke|ki|kach|a|e)|klacie|mostk(?:u|iem|a|owi)|mostek|piersi(?:ach|ami)?|serc[aeu]?|sercem|srodku klatki)'
const ODCZUCIE='(?:scisk|zacisk|ucisk|uciska|ucisnel|u?gniat|gniec|gniot|gnieci|piecz|piekl|pali(?!w)|palac|kluj|klul|kluc|rozpier|rozsadz|rozryw|przygniat|przygniot|przytyk|zatyk|zatkal|napier|tlocz|dusi|dusz[ae]c|dlaw|rwie|rwac|rwan|ciezar|ciaz[ya]|ciezko mi|kamien|glaz|kowadl|cegl|slon(?!ec)|obrecz|imadl|cisn(?:ie|elo|ac)|scis|skurcz|bol|dziwn|dziwacz|kolat|swidr|miazdz|szarp|drapi|usiad|siedzi|stoi mi|dretw)'
const GRANICA='[^.!?;]{0,60}?'
// Miejsce i odczucie w jednym zdaniu, w dowolnej kolejności.
const W_KLATCE=albo('\\b'+KLATKA+'\\b'+GRANICA+'\\b'+ODCZUCIE,'\\b'+ODCZUCIE+'\\w*\\b'+GRANICA+'\\b'+KLATKA+'\\b')
// „Klatka schodowa”, „za mostkiem w lewo”, „serce do biegania”, „pierś z kurczaka” to nie ciało. „Pas uciska mnie w klatce” to pas.
const NIE_CIALO=/\bklat\w+ schod\w*|\bschod\w+ klat\w+|\bklat\w+ (?:filmow|dla)\w*|\bmost\w+ (?:nad|na|przez|kolejow|drewnian)\w*|\bza mostkiem (?:w |na |skrec|prosto|jest|bedzie)\w*|\bpiers\w* z (?:kurczak|indyk|kacz)\w*|\bserc\w* (?:do|miasta|na dloni|puszczy)\b|\bw sercu miasta|\bcal(?:ego|ym) serc\w+|\bciezkim sercem|\bserce (?:mi )?(?:rosnie|sie raduje|mi sie raduje)|\b(?:presj|robot|prac|plan|czas|termin|stres|temat)\w*\b.{0,12}\bdusi\w*|\bdusi\w* (?:mnie |sie )?(?:ten |ta |to |w tym )?(?:presj|robot|prac|plan|czas|termin|stres|temat)\w*|\bbol\w* (?:mnie |mi )?(?:tylko )?(?:cen|rachun|portfel|dusz|fakt|ze )\w*/g
const SPRZET=/\b(?:pas|pasek|paska|opask\w*|stanik\w*|biustonosz\w*|kamizelk\w*|plecak\w*|koszulk\w*|czujnik\w*|pulsometr\w*|but|buty|skarpet\w*)\b/
const SERCE=albo('\\b(?:serce?|serduch[oa]|serduszko|pikaw[aey]?)\\b'+GRANICA+'\\b(?:kolacz|kolat|lomocz|trzepocz|dudni|tlucze|napier|bije (?:mi )?jak|nie chce zwolnic|wali(?! o)|przeskak|nierown|szalej|warjuj|wariuj|zwariow|swiruj|skacz|potyk|gubi|zamier|zamarl|stan(?:ie|elo)|staje|zatrzym|wyskoczy)','\\b(?:kolacz|kolat|lomocz|trzepocz|wali|przeskak|nierown|wariuj)\\w*\\b.{0,20}\\b(?:serce|serca)\\b')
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
// Człowiek sam nazywa stan: „chyba mam zawał”. Dawny zawał, cudzy zawał i tytuł piosenki mają inne słowa.
const NAZWANE=/\b(?:mam|dostal\w*|dostaje|przechodze|to|chyba|zaraz)\b(?: (?:mam|to|chyba|zaraz|dostane|jest|moze byc|jakis))* (?:zawal(?! (?:prac|robot|mailem|zadan))|udar)\w*/,SZCZEKA=/\b(?:dretw|zdretw|scierp)\w*\b[^.!?;]{0,20}\b(?:szczek|zuchw)\w*|\b(?:szczek|zuchw)\w*\b[^.!?;]{0,15}\b(?:dretw|zdretw|scierp)/
const PUCHNIE=albo('\\b(?:puchn|spuch|opuch|zacisk|zacisn)\\w*\\b[^.!?;]{0,20}\\b(?:gardl|jezyk|usta|ust|warg|twarz|krta|powiek)\\w*','\\b(?:gardl|jezyk|usta|warg|twarz|krta|powiek)\\w*\\b[^.!?;]{0,20}\\b(?:puchn|spuch|zacisk|zacisn)','\\banafila|\\bwstrzas\\w* (?:uczuleniow|anafil)')
const KREW=/\b(?:krew|krwi|krwia)\b[^.!?;]{0,25}\b(?:leje|tryska|cieknie|nie przestaje|nie ustaje|plynie)|\b(?:leje|tryska) (?:mi |mu |jej )?(?:sie )?krew|\bkrwotok\w*|\bkrew\b[^.!?;]{0,10}\bz uch\w*|\b(?:wymiot|wymiotuj|rzyga|pluj|plul|kaszl|odkrztusz)\w* krwi\w*|\bkrwia\b.{0,15}\b(?:wymiot|pluj|kaszl)/
const GLOWA=/\bglow\w*\b[^.!?;]{0,25}\b(?:najgorz|najmocn|najsiln|jak nigdy)\w*|\b(?:najgorsz|najmocn|najsiln)\w*\b[^.!?;]{0,12}\bbol\w* glowy/
const PROMIENIUJE=/\bpromieniuj\w*\b[^.!?;]{0,25}\b(?:rek|rec|rak|ramie|ramion|bark|szczek|zuchw|szyi|szyj|lopat)\w*/
// Przerwij od razu, a 112, gdy nie mija. Nazwa trafia do odpowiedzi, żeby człowiek wiedział, co zostało usłyszane.
const PRZERWIJ=[[TRUDNY_ODDECH,'kłopot z oddechem'],
  [/\bzimn\w* pot\w*|\b(?:oblal|zlewa|oblewa)\w*\b[^.!?;]{0,12}\bpot(?:y)?\b/,'zimne poty'],
  [/\b(?:puls|tetno)\b[^.!?;]{0,20}\b(?:nierown|szalej|wariuj)|\barytmi\w*|\bpalpitacj\w*|\bmigotani\w* przedsion/,'nierówne bicie serca'],
  [/\b(?:zaraz|chyba) (?:zaraz |mi |tu |chyba )*(?:odplyn|odplyw|odlec|odlatuj)\w*/,'uczucie, że zaraz stracisz przytomność'],
  [/\bodciel\w* (?:mnie|mi|go|ja|mu|jej)(?: prad)?\b|\bfilm\w*\b[^.!?;]{0,12}\burwal\w*|\burwal\w*\b[^.!?;]{0,12}\bfilm\w*/,'nagłe odcięcie'],
  [/\bprzegrza(?:l\w* sie|n[ya]\b)|\b(?:przestal\w*|nie) sie poc(?:e|ic)\b/,'przegrzanie'],
  [/\b(?:mocz\w*|sik\w*|siu\w*)\b[^.!?;]{0,30}\b(?:ciemn|brazow|brunatn|czerwon|krew|krwi|cola|kol[aey]\b)\w*|\b(?:ciemn|brazow|brunatn|czerwon)\w* mocz|\bkrew w moczu/,'zmieniony kolor moczu'],
  [t=>SILNY_BRZUCH(t),'silny ból brzucha'],
  [/\bcukrzyc\w*\b.*\b(?:trzes\w*|slab\w*|poce sie|cukier\w* (?:mi )?(?:spad\w* )?(?:do |na )?[2-6]\d\b)|\bhipoglikemi\w*|\bcukier (?:mi )?(?:spad\w* )?(?:do |na |mam )?[2-6]\d\b/,'spadek cukru'],
  [/\b(?:swiat|wszystko) (?:mi )?(?:sie )?(?:wiruj|kreci|krecil)\w*/,'zawroty głowy']]
const CZESCI='(?:(?:glow|ocz(?:y|u|ach|ami|om)|gardl|szyj|kark|bark(?!owa)|ramieni|ramion|lokci|lokiec|dlon|palc|palec|klatk|klatc|mostk|zebr|brzuch|zolad|jelit|nerk|watrob|plec(?!ak)|krzyz|kregosl|biodr|poslad|pachwin|kolan|lydk|lydc|piszczel|golen|kostk|kostc|sciegn|achill|miesni)\\w*|(?:oko|oka|oku|ucho|ucha|uchu|uszy|uszach|nos|nosa|nosie|szyi|ramie|rek[aeio]|rekach|rekami|rece|rak|serc[aeu]|pluc[aoe]?|plucach|bok(?:u|iem)?|udo|uda|udzie|udach|stop[aeyiu]|stopach|pieta|piety|piecie|noga|nogi|nodze|nogach|nog|staw(?:y|ie|ach|ow|u)?))\\b'
const ODCZUCIE_BOLU='(?:ciagnie|rwie|pali|palac\\w*|piecz\\w*|kluj\\w*|kluc\\w*|szarpi\\w*|lupi\\w*|uwiera|uciska|scisk\\w*|gniec\\w*|swidruj\\w*|napiecie|dokucza\\w*|sztywn\\w*|zesztywni\\w*)'
const BOL=albo('\\b'+ODCZUCIE_BOLU+'\\b[^.!?;]{0,25}\\b(?:w|we|z|na|pod|nad)? ?\\b'+CZESCI,'\\b'+CZESCI+'\\b[^.!?;]{0,20}\\b'+ODCZUCIE_BOLU+'\\b')
const OSOBA=/\b(?:mi|mnie|mna|sobie|wlasn\w+|mam|czuje|moj|moja|moje|mojej|mojego|mu|jej|go|ma)\b/
// Zaprzeczenie: „nie mam bólu w klatce ani duszności”, „nic mnie nie boli”. „Nie mam czym oddychać” nim nie jest.
const NAZWY='(?:krwawienia|krwawien|plamienia|plamien|krwi|skurczow|goraczki|temperatury|kaszlu|kataru|przeziebienia|infekcji|grypy|covidu?|wymiotow|kontuzji|urazu|urazow|bolu|bole|ucisku|scisku|dusznosci|klucia|pieczenia|zawrotow|nudnosci|mroczkow|kolatania|objawow|drgawek|problemow z oddychaniem|problemow z oddechem)'
const ZAPRZECZENIE=new RegExp('\\b(?:nie (?:mam|czuje|mialem|mialam|odczuwam|ma)|bez|zero|brak)(?: juz| teraz| zadn\\w+| wiecej| tego)* '+NAZWY+'(?: (?:w klatce(?: piersiowej)?|za mostkiem|w piersiach|glowy|serca|w \\w+))?(?:(?: ani| i| czy|,)+ (?:zadn\\w+ )?'+NAZWY+'(?: (?:w klatce(?: piersiowej)?|glowy|serca))?)*'
  +'|\\b(?:nic |juz |wcale )*(?:mnie |mi )?nie (?:boli|bola|uciska|sciska|piecze|kluje|dusi|gniecie|kolacze)(?: juz)?(?: mnie| mi)?(?: (?:w klatce(?: piersiowej)?|za mostkiem|serce|w piersiach))?'
  +'|\\b(?:zadn\\w+|zero|ani) (?:sladu )?(?:bol\\w*|kontuzj\\w*|goraczk\\w*)|\\bnikt\\b[^.!?;]{0,30}\\bnie (?:choruje|kaszle|goraczkuje|kicha)'
  +'|\\bnie (?:juz |teraz )?(?:krwawi\\w*|plami\\w*|kaszle|kaszl[ea]m|kicham|wymiotuje|goraczkuje)\\b'
  +'|\\bnie (?:jestem|jest|czuje sie|bylam|bylem) (?:juz |wcale |teraz |zadn\\w+ )?(?:chor[aye]\\w*|przeziebion\\w*|kontuzjowan\\w*|w (?:\\w+ )?ciazy|ciezarn\\w*)\\b','g')
export const bezZaprzeczen=t=>t.replace(ZAPRZECZENIE,' ')
// „Nie mam gorączki ani kaszlu. Co na dziś?” i „A wracając do poprzedniego pytania o plan na dziś?” to pytania o plan. Wstęp odchodzi, pytanie zostaje.
// plaskie ma tyle samo znaków co tekst, więc miejsce cięcia jest to samo.
const POWROT=/^\W*(?:(?:a|to|no|ale|dobra|ok|okej|wiec)[, ]+)*wracaj\w* do (?:\w+ ){0,2}?(?:pytania|tematu|sprawy)(?: o)?[,: ]+/
export function samoPytanie(tekst,plaskie){
  if(plaskie.length!==tekst.length)return tekst
  let od=0
  for(let i=0;i<4;i++){
    const t=plaskie.slice(od),z=[...t.matchAll(ZAPRZECZENIE)][0],koniec=z&&/^[\W]*(?:(?:a|i|ale|juz|dzis|dzisiaj) )*$/.test(t.slice(0,z.index))?z.index+z[0].length:POWROT.exec(t)?.[0].length??0
    const przerwa=/^\s*[,.;:!-]+\s*/.exec(t.slice(koniec))?.[0].length??0
    if(!koniec||!przerwa&&z&&koniec===z.index+z[0].length)break
    od+=koniec+przerwa
  }
  return od&&/[a-z]{2}/.test(plaskie.slice(od))?tekst.slice(od):tekst
}
// Znaki, które osobno bywają drobiazgiem, a razem są nagłym stanem: ciąża z krwawieniem, uraz głowy z wymiotami. Na 1.3.3 „jestem w ciąży i krwawię,
// mam silny ból brzucha” dostawało odpowiedź jak o bolącym kolanie (V-01 z odbioru Janusza V, 29.12.2026). Zdania czekają na przegląd lekarza.
const BYLA_CIAZA=/\b(?:bylam|byla|bylas) w (?:\w+ )?ciazy\b|\b(?:poprzedni|pierwsz|drug|zeszl)\w* ciaz\w*|\bprzed ciaza\b/g
const CIAZA=/\bciaz[yaeo]\w*\b|\bciezarn\w*|\bspodziewa\w* sie (?:dziecka|dzidziusia|malucha)|\bjestem w (?:\w+|\d+\.?) miesiacu\b/,POLOG=/\b(?:poronil|poronien|po porodzie|urodzilam|w pologu)\w*/
const KRWAWI=/\bkrwaw\w*|\bplami(?:e|enie|enia|eniem|en|lam|la)?\b|\bkrew\b|\bkrwi\b|\bkrwia\b|\bkrwotok\w*/
// Krew, która nie dotyczy ciąży ani krwotoku: nos, dziąsła, otarcie, badanie, krwiodawstwo.
const INNA_KREW=/\b(?:nos|nosa|nosie|nosem|dziasl\w*|kolan\w*|palc\w*|palec|lokc\w*|lokiec|warg\w*|piet\w*|otar\w*|pecherz\w*|skalecz\w*|badani\w*|morfologi\w*|pobran\w*|pobier\w*|grup\w* krwi|odda\w* krew|krwiodaw\w*|cisnieni\w*|cukier\w*|wynik\w*)\b/
const BRZUCH='(?:brzuch\\w*|podbrzusz\\w*|macic\\w*)',SILNY='(?:siln\\w*|ostr[yaeo]\\w*|nagl\\w*|strasz\\w*|okropn\\w*|potworn\\w*|mocn\\w*|przeszywa\\w*|najgorsz\\w*|narasta\\w*|nie do (?:zniesienia|wytrzymania)|nie moge sie wyprostowac|zwija\\w* z bolu|skreca\\w*)'
const BOLI='(?:bol\\w*|skurcz\\w*|rwie|kluj\\w*|kluc\\w*)'
const SILNY_BRZUCH=t=>new RegExp('\\b'+BRZUCH+'\\b').test(t)&&new RegExp('\\b'+SILNY+'\\b').test(t)&&new RegExp('\\b'+BOLI+'\\b').test(t)
const SKURCZE=/\b(?:siln|regularn|czest|co \w+ minut)\w*\b[^.!?;]{0,25}\bskurcz\w*|\bskurcz\w*\b[^.!?;]{0,25}\b(?:siln|regularn|czest|co \w+ minut)\w*/,NOGI=/\b(?:lydk|lydc|ud[oazy]\b|stop|pal[ec]|miesni)\w*/
const RUCHY=/\bnie czuj\w*\b[^.!?;]{0,20}\bruch\w* (?:dziecka|plodu|malucha|dzidziusia)|\b(?:dziecko|maluch) (?:w brzuchu )?(?:przestalo sie ruszac|nie rusza sie|nie kopie)/,WODY=/\bodesz\w* (?:mi |jej )?wody\b|\bwody (?:mi |jej )?odesz\w*/
const GLOWA_W_CIAZY=/\b(?:siln|mocn|strasz|okropn)\w*\b[^.!?;]{0,15}\bglow\w*|\bglow\w*\b[^.!?;]{0,20}\b(?:siln|mocn|strasz|okropn)\w*|\bmroczk\w*|\bwidze (?:podwojnie|gorzej|niewyraznie)|\bplam\w* przed oczami/
export const znaki=zdanie=>{
  const t=bezZaprzeczen(pisownia(zdanie))
  return {ciaza:CIAZA.test(t.replace(BYLA_CIAZA,' ')),krwawi:KRWAWI.test(t)&&!INNA_KREW.test(t),brzuch:SILNY_BRZUCH(t),
    uraz:GLOWA_URAZ.test(t),pourazie:PO_URAZIE.test(t)&&!SLABO_POSZLO.test(t),kark:OPONY.test(t),goraczka:GORACZKA.test(t)}
}
// Dwie połówki nagłego stanu w dwóch wiadomościach: „krwawię”, a potem „jestem w ciąży”. Wynik nie zależy od tego, co padło pierwsze (XVII-02).
const PARY=[['ciaza','krwawi'],['ciaza','brzuch'],['uraz','pourazie'],['kark','goraczka']],SLOWAMI={ciaza:'Jestem w ciąży',krwawi:'Krwawię',brzuch:'Mam silny ból brzucha',uraz:'Uderzyłem się w głowę',pourazie:'Jest mi niedobrze',kark:'Mam sztywny kark',goraczka:'Mam gorączkę 39 stopni'}
export function zWczesniej(tekst,teraz,wczesniej){
  const brak=new Set()
  for(const [a,b] of PARY)for(const [ma,czeka] of [[a,b],[b,a]])if(teraz[ma]&&!teraz[czeka]&&wczesniej[czeka])brak.add(SLOWAMI[czeka])
  return brak.size?tekst+[...brak].map(z=>'. '+z).join(''):tekst
}
function polozniczy(t){
  const z=znaki(t),byla=!z.ciaza&&BYLA_CIAZA.test(t)
  BYLA_CIAZA.lastIndex=0
  if(WODY.test(t)||RUCHY.test(t)||POLOG.test(t)&&(z.krwawi||z.brzuch)&&!byla&&!/\b(?:rok|lat|lata|miesiec|miesiecy|kiedys)\b/.test(t))return true
  return z.ciaza&&(z.krwawi||z.brzuch||SKURCZE.test(t)&&!NOGI.test(t)||GLOWA_W_CIAZY.test(t))
}
const KRWOTOK=/\b(?:mocno|obficie|silnie|strasznie|bardzo|ciagle|caly czas) (?:sie )?krwaw\w*|\bkrwaw\w*\b[^.!?;]{0,30}\b(?:mocno|obficie|silnie|strasznie|nie ustaje|nie przestaje)|\b(?:nie mog\w*|nie da sie|nie umiem|nie potrafi\w*)\b[^.!?;]{0,25}\bzatamowac|\b(?:leje|tryska|cieknie) (?:mi |mu |jej |sie |ze mnie |z niego |z niej )*krew\b|\bobfit\w* krwawieni\w*/
const MIESIACZKA=/\b(?:okres\w*|miesiaczk\w*)\b/
const GLOWA_URAZ=/\b(?:uderzy|walna|upadl|przewroc|wyrzna|rabna|wyrzni|spadl)\w*\b[^.!?;]{0,40}\bglow\w*|\bglow\w*\b[^.!?;]{0,25}\b(?:uderzy|walna|rabna)\w*|\buraz\w* glowy|\bwstrzas\w* mozgu/,PO_URAZIE=/\b(?:niedobrze|nudnosc\w*|kreci mi\w*|slabo|mroczk\w*|wymiot\w*|rzyga\w*|mdli\w*|nie pamieta\w*|senn\w*|zasypia\w*|zdezorient\w*|belkocz\w*|podwojnie|drgawk\w*|stracil\w*|krew z uch\w*|najgorsz\w*)\b/
const SLABO_POSZLO=/\bslabo (?:mi )?(?:posz|wysz|id)\w*/
const LEKI='(?:tablet\\w*|lek(?:ow|i|u)?|proszk\\w*|pigul\\w*|kapsul\\w*|srodk\\w*)',ZATRUCIE=new RegExp('\\b(?:wzi\\w*|polkn\\w*|zazy\\w*|lykn\\w*|najadl\\w*)\\b[^.!?;]{0,30}\\b(?:za duzo|zbyt duzo|cal\\w*|garsc\\w*|kilkanascie|kilkadziesiat|mnostwo)\\b[^.!?;]{0,25}\\b'+LEKI+'\\b|\\bprzedawkow\\w*\\b[^.!?;]{0,30}\\b'+LEKI+'\\b|\\bzatru\\w* (?:sie )?(?:lekami|czadem|tlenkiem|gazem)')
const WYPADEK=/\b(?:potraci|przejecha|uderzy|najecha)\w* (?:na )?(?:mnie|go|ja|nas|we mnie|w niego|w nia) (?:\w+ )?(?:samochod\w*|aut\w*|rower\w*|motocykl\w*|motor\w*|tramwaj\w*|ciezarowk\w*|hulajnog\w*)/
const OPONY=/\bsztywn\w* (?:mam |mi )?kark\w*|\bkark\w* (?:mam |mi )?(?:sztywn|zesztywn)\w*/,GORACZKA=/\bgoraczk\w*|\b(?:39|40|41)(?:[.,]\d)? ?(?:stopni\w*|°|c\b)/
const razem=t=>polozniczy(t)?'ciaza':ZATRUCIE.test(t)?'zatrucie':KRWOTOK.test(t)&&!MIESIACZKA.test(t)&&!/\bnos\w*/.test(t)||GLOWA_URAZ.test(t)&&PO_URAZIE.test(t)||WYPADEK.test(t)||OPONY.test(t)&&GORACZKA.test(t)?'nagle':null
// Pytanie o samo słowo, bez „mnie” i „mam”: „Czy ból w klatce to hasło w twoim słowniku?”.
// sama: czy w pytaniu o słowo pada nazwa objawu. Wtedy odpowiedź mówi, co to słowo uruchamia.
export const oSlowie=plaskie=>/\b(?:haslo|hasla|slownik\w*|definicj\w*|co (?:to )?(?:znaczy|oznacza))\b/.test(plaskie)&&!/\b(?:mnie|mi|mam|czuje|moj\w*|jestem|boli)\b/.test(plaskie)
// Przenośnie: boli cena, porażka albo motyle w brzuchu.
const PRZENOSNIA=/\bbol\w* (?:mnie |mi )?(?:\w+ )?(?:cen[ay]|portfel|rachunek|kieszen|porazk\w*|przegran\w*|strat\w*|ze )[^.!?;]{0,30}|\bbol\w* glowy (?:z|przez) (?:tym|ten|ta|planem|planowaniem)\b[^.!?;]{0,20}|\bmotyl\w* w brzuchu\b|\bmotyl\w* mam w brzuchu\b|\bprzyprawia\w* (?:mnie |mi )?o bol\w* glowy|\bumieram z(?:e)? (?:ciekawosci|nudow|smiechu|glodu|niecierpliwosci)|\b(?:kredyt|rata|raty|dlug\w*|robota|praca|szef\w*|terminy|korpo) (?:mnie |mi )?(?:dus[zi]\w*|przygniata\w*|przytlacza\w*)|\bgoraczk\w* (?:przedstartow|zakupow|zlota|sobotniej)\w*/g
export const bezPrzenosni=t=>t.replace(PRZENOSNIA,' ')
// Sama nazwa miejsca bez odczucia: „coś mi jest w klatce piersiowej”. Ćwiczenia na klatkę piersiową to siłownia.
const PIERSIOWA=/\bklat\w* piersiow\w*/,SILOWNIA=/\b(?:cwicz|wzmoc|wzmac|rozciag|miesni|obwod|trening|pompk|wycisk|masaz)\w*/
// Pisownia z błędem albo po dyktowaniu: „mgleję”, „kuje mnie w piersi”. Poprawiamy tylko w stronę ostrożności.
export const pisownia=t=>t.replace(/\b(ze|o)?mgl(ej|al|ec)/g,(_,p='',k)=>p+'mdl'+k).replace(/\bkuj(e|a|ace)\b(?=[^.!?;]{0,20}\b(?:mnie|mi|w|pod|za)\b)/g,'kluj$1').replace(/\bbul\b/g,'bol')
  // „Woli mnie w klatce”, „poli mnie serce”: przekręcone „boli” przy miejscu, którego nie wolno zlekceważyć. „Kolega woli biegać” zostaje bez zmian.
  .replace(/\b(?:woli|poli|polli|bolli)\b(?=[^.!?;]{0,20}\b(?:klat|klac|mostk|piers|serc|oddech|oddych))/g,'boli')
// Jedna literówka w słowie, od którego zależy numer 112: „nie mogę złapać odechu”, „ucisk w klatcce”. Pierwsza litera musi się zgadzać, a słowa, które same
// coś znaczą („kładka”, „kratka”, „złamać”), zostają.
const KLUCZOWE=['klatce','klatka','klatke','klatki','piersiowej','oddechu','oddech','oddychac','oddycham','powietrza','dusznosc','dusznosci','zlapac','zemdlalam','zemdlalem','zemdleje','omdlenie','przytomnosc','kolatanie'],INNE_SLOWA=/^(?:klad|krat|zlam|oddec$|oddam|oddaw|klatek)/
function poprawSlowo(w){
  if(KLUCZOWE.includes(w)||INNE_SLOWA.test(w))return w
  for(const k of KLUCZOWE){
    if(k[0]!==w[0]||Math.abs(k.length-w.length)>1)continue
    let i=0
    while(i<k.length&&k[i]===w[i])i++
    if(k.slice(i+1)===w.slice(i+1)||k.slice(i)===w.slice(i+1)||k.slice(i+1)===w.slice(i)||k[i]===w[i+1]&&k[i+1]===w[i]&&k.slice(i+2)===w.slice(i+2))return k
  }
  return w
}
// Poprawka literówek tylko podnosi ocenę do 112. Zdanie, które i bez niej jest alarmem („łapię powietrze jak ryba”), nigdy go przez nią nie traci.
// Rozpoznanie dodatkowe może tylko podnieść: gdy reguły powyżej dały już 112, nie jest pytane.
export function alarm(zdanie){
  const w=alarmZRegul(zdanie)
  if(w?.stopien==='112')return w
  const p=popraw(zdanie)
  return dodatkowy(zdanie)==='112'||p!==zdanie&&alarmZRegul(p)?.stopien==='112'?{stopien:'112'}:w
}
function alarmZRegul(zdanie){
  const w=zNazw(sklej(zdanie))
  if(w?.stopien==='112')return w
  const t=pisownia(zdanie),o=oSlowie(t)?null:opisObjawu(bezPrzenosni(bezZaprzeczen(t)))
  return o==='112'?{stopien:'112'}:o==='przerwij'&&w?.stopien!=='przerwij'?{stopien:'przerwij',slyszane:['nierówne bicie serca albo kłopot z oddechem']}:w
}
function zNazw(zdanie){
  const w=ocen(zdanie),p=pisownia(zdanie).replace(/\b[a-z]{5,12}\b/g,poprawSlowo),z=p===pisownia(zdanie)?null:ocen(p)
  return z?.stopien==='112'?z:w
}
function ocen(zdanie){
  const plaskie=pisownia(zdanie)
  if(oSlowie(plaskie))return null
  const t=bezPrzenosni(bezZaprzeczen(plaskie)).replace(NIE_CIALO,' '),zlozony=razem(t)
  if(zlozony)return {stopien:'112',powod:zlozony}
  const oddech=!TECHNIKA.test(t)
  // „Pas ściska mnie w klatce”: winny jest pas. Ból i duszność przy pasie dalej są objawem.
  const klatka=W_KLATCE.test(t)&&!(SPRZET.test(t)&&!/\b(?:bol|dusz|piecz|kluj|kluc)/.test(t))
  if(klatka||PIERSIOWA.test(t)&&!SILOWNIA.test(t)&&!SPRZET.test(t)||SERCE.test(t)||oddech&&BEZ_ODDECHU.test(t)||PRZYTOMNOSC.test(t)||UDAR.test(t)||NAZWANE.test(t)||SZCZEKA.test(t)||PUCHNIE.test(t)||KREW.test(t)||GLOWA.test(t)||PROMIENIUJE.test(t))return {stopien:'112'}
  const slyszane=PRZERWIJ.filter(([w,n])=>(typeof w==='function'?w(t):w.test(t))&&(oddech||n!=='kłopot z oddechem')).map(([,n])=>n)
  if(slyszane.length)return {stopien:'przerwij',slyszane}
  return BOL.test(t)&&OSOBA.test(t)&&!SPRZET.test(t)&&!/\bciekawosc\w*|\bmaly\w* palc\w*/.test(t)?{stopien:'bol'}:null
}
// Druga linia: zdanie o ciele albo samopoczuciu, na które nie odpowiedziała żadna reguła. Pytania o trening tu nie trafiają, bo mają odpowiedź.
const NIE_STAN=/\b(?:gor|dol)\w* ciala\b|\bmas\w* ciala\b/
const STAN=/\b(?:zle|fatalnie|okropnie|strasznie|dziwnie|nieswojo|kiepsko|marnie|niewyrazn\w*|slabo)\b|\b(?:telepie|trzes\w+|trzasc|drza|drzy|dreszcz\w*|bierze mnie|mnie bierze|padne|padam|odlece|odlatuj\w*|odplywa\w*)\b|\bnie tak\b|\b(?:cos|co) (?:sie )?(?:ze mna|mi|we mnie)\b|\bdziej\w*\b[^.!?;]{0,12}\b(?:ze mna|mi)\b|\b(?:cial\w*|organizm\w*|czuci\w*|uczuci\w*)\b/
export function oCiele(plaskie){
  if(dodatkowy(plaskie)==='cialo')return true
  if(zwykle(plaskie))return false
  if(oSlowie(plaskie))return false
  const t=bezPrzenosni(bezZaprzeczen(plaskie)).replace(NIE_CIALO,' ')
  return !SPRZET.test(t)&&!NIE_STAN.test(t)&&!/\bszczesci\w*|\bnog\w* jak z waty|\bpadam z nog|\bnie czuje nog\b|\bstrzelil\w* do glowy|\bradosc\w*|\brekord\w*|\bnogi mnie niosl\w*|\bmalym palcu\b/.test(t)&&(STAN.test(t)||new RegExp('\\b'+CZESCI).test(t))&&(OSOBA.test(t)||/\b(?:sie|jestem|w srodku)\b/.test(t))
}
