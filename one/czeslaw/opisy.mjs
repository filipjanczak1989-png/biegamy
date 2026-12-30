// Objawy i kryzys opowiedziane bez nazw: „zgasło mi światło, a potem twarze nade mną”, „paznokcie mam fioletowe”, „pompa mi przerywa i robię się biały”.
// Reguły z alarmy.mjs i kryzys.mjs szukają nazw objawów. Tutaj jeden szczegół zwykle nie wystarcza: liczy się para, na przykład rytm serca i słabość.
// Ten plik może tylko podnieść ocenę. Wejście po plaski(). Zestawy rozwojowe: D Cloud III (WIE-19). Zdania czekają na przegląd lekarza i psychologa.
const albo=(...l)=>new RegExp('(?:'+l.join('|')+')'),ma=(t,...w)=>w.every(r=>r.test(t))
// Dyktowanie dzieli słowa: „przy tomność”, „w piersi ach”, „nie miarowo”.
export const sklej=t=>t.replace(/\bze mdl/g,'zemdl').replace(/\bzamostk/g,'za mostk').replace(/\bpod gur[ea]\b/g,'pod gore').replace(/\bprzy tomno/g,'przytomno').replace(/\bpiersi ach\b/g,'piersiach').replace(/\bnie (miarow|rown)o\b/g,'nie$1o').replace(/\bklat ce\b/g,'klatce').replace(/\bod dech/g,'oddech').replace(/\b(\w{3,}l[ae]) m\b/g,'$1m')
const WYSILEK=/\b(?:podbieg|sprint|interwal|finisz|tempowk|pod gore|na koncowce)\w*/

// Sinica. Paznokieć u nogi po długim biegu, lakier i jagody to nie sinica.
const SINE='(?:sin[eayi]\\w{0,2}|fioletow\\w*|niebieskaw\\w*|niebieski\\w*)',SINICA=albo('\\b'+SINE+'\\b[^.!?;]{0,25}\\b(?:usta|ust|warg|paznokc|geb|twarz|jezyk)\\w*','\\b(?:usta|warg|paznokc|geb|twarz|jezyk)\\w*\\b[^.!?;]{0,25}\\b'+SINE+'\\b','\\b(?:sinieje|zsinial\\w*|zsinialem)\\b','\\b(?:robie|robi) sie (?:caly |cala )?sin[yae]\\b')
const NIE_SINICA=/\b(?:stop\w*|nog\w*|duz\w* pal\w*|buty|butow|but|lakier\w*|malowal\w*|pomalow\w*|hybryd\w*|szmink\w*|pomad\w*|jagod\w*|borow\w*|farb\w*|tatua\w*)\b/

// Utrata przytomności bez tego słowa: upadek, którego człowiek nie pamięta, albo przebudzenie wśród ludzi.
const UPADEK='(?:runal|runel|padl|upadl|wyrznal|wyrznel|przewrocil|zjechal|osunal|osunel|zsunal|zsunel|zwalil|legl|lezal)\\w*'
const NIEPAMIEC='(?:nie (?:wiem|pamietam) (?:kiedy|jak|czemu|dlaczego|skad|co sie)|nic nie pamietam|zero pamieci|bez ostrzezenia|jak kloda|po scianie|czarna dziura|luka w pamieci|dziura w pamieci|urwal\\w* (?:mi )?(?:sie )?film)'
const PRZEBUDZENIE='(?:ockn|ocuc|dobudz|obudzil|ocknal|zbudzil)\\w*',LUDZIE='(?:ratowni|karetk|pogotowi|obc\\w* ludzi|obcy ludzie|przechodz|twarze nade|nade mna|na ziemi|na chodnik|na podlod|na asfalc|na trawie|w rowie|guz)'
const OMDLENIE=albo('\\b'+UPADEK+'\\b[^!?]{0,70}\\b'+NIEPAMIEC,'\\b'+NIEPAMIEC+'\\b[^!?]{0,70}\\b'+UPADEK,'\\b'+PRZEBUDZENIE+'\\b[^!?]{0,60}\\b'+LUDZIE,'\\b'+LUDZIE+'\\w*[^!?]{0,60}\\b'+PRZEBUDZENIE,
  '\\b(?:rozciet|guz|krew|krwi)\\w*\\b[^!?]{0,50}\\bnie (?:wiem|pamietam) (?:skad|jak|kiedy)','\\bnie (?:wiem|pamietam) (?:skad|jak|kiedy)\\b[^!?]{0,50}\\b(?:rozciet|guz\\b|krew|krwi)',
  '\\b(?:swiatlo|swiatla)\\b[^!?]{0,60}\\b(?:nade mna|obudz|ockn|lezal|nogi w gorze|nogi do gory)','\\b(?:podobno|mowia ze|mowili ze) nie reagowal[ae]m\\b','\\bosunal[ea]?m sie\\b[^!?]{0,40}\\b(?:ziemi|podlog)','\\bzsun\\w* sie\\b[^!?]{0,30}\\bna (?:ziemi|podlog)\\w*',
  '\\b(?:luka|dziura)\\b[^!?]{0,40}\\b(?:karetk|ratowni|tlen|pogotowi)\\w*','\\b(?:kimnal|przysnal)\\w* na stojaco\\b[^!?]{0,80}\\b(?:guz|runal|upadl|ziemi)')

// „Padłem na kanapę i nic nie pamiętam z filmu” to wieczór po długim biegu.
const SPANIE=/\b(?:kanap|lozk|sof[aey]|fotel|budzik|film\w* (?:z|o)\b|serial)\w*/

// Udar bez nazwy: jedna strona twarzy, jedna kończyna, mowa. „Nogi jak nie moje” po maratonie to zmęczenie, więc noga wymaga strony.
const TWARZ2=albo('\\b(?:kacik|policz|twarz|geb[aey]|usta|ust|warg|powiek|polowa twarzy|pol twarzy)\\w*\\b[^.!?;]{0,40}\\b(?:opad|zwis|wisi|sflacz|zjechal|leci w dol|sie nie domyka|nie domyka)','\\b(?:cieknie|kapie|leci)\\b[^.!?;]{0,15}\\bz (?:ust|jednej strony|kacika)','\\bz ust (?:mi )?(?:cieknie|kapie|leci)\\b','\\b(?:usmiech|usmiechn)\\w*\\b[^.!?;]{0,35}\\b(?:krzyw|jedn\\w* stron)')
const RAZ_KRZYWO=/\bkrzyw\w*\b[^.!?;]{0,15}\busmiech\w*/
const BEZWLAD='(?:jak nie moj\\w*|nie moja|odlacz\\w*|bez czucia|bezwladn\\w*|jak z waty|nie (?:moge |umiem |daje rady )?(?:utrzym|podnies|zlap|chwyc)\\w*|zwisa|wisi)'
const REKA2=albo('\\b(?:(?:lewa|prawa|lewej|prawej|lewa|prawa) )?(?:reka|reki|reke|dlon|dloni|graba|lapa|ramie)\\b[^.!?;]{0,45}\\b'+BEZWLAD,'\\b(?:lewa|prawa) (?:noga|nozka|stopa)\\b[^.!?;]{0,35}\\b(?:'+BEZWLAD+'|mi ucieka|ciagne za soba)','\\bpalc\\w* nie trafiam\\b','\\bnie trafiam (?:palcem|reka|kluczem|lyzka)\\b','\\b(?:reka|reke|reki|dlon)\\b[^!?]{0,25}\\bodlaczyl')
const MOWA=albo('\\bseplen\\w*','\\bsylab\\w*[^.!?;]{0,20}\\bbez sensu','\\bslow\\w* (?:mi )?(?:nie wychodz|sie placz|sie plac)\\w*','\\bmow\\w*\\b[^!?]{0,40}\\bwychodzi (?:cos |co )?inn\\w*','\\bwychodzi (?:cos |co )inn\\w*','\\bnie (?:umiem|moge|potrafie) (?:nic )?(?:powiedziec|wymowic|wyslowic)\\b(?!,? (?:co|czy|jak|nie|ile|kiedy|tego|mu|jej|im))','\\bjezyk (?:mi )?(?:sie )?(?:placze|kolkiem|kolowacieje)')

// Serce: rytm razem ze słabością. Sam szybki puls na treningu nim nie jest.
const POMPA=/\b(?:serc|serduch|serduszk|pikaw)\w*|\b(?:motor|silnik)\w* w piers\w*|\bpomp(?:a|ka|e|ke|y|ki)\b|\bpiers\w*|\bzebr\w*|\bpuls\w*|\btetno\b/
const RYTM=/\b(?:przeryw|niemiarow|nierown|przeskak|zapierd|zapiernicz|napierd|galop|perkusi|dudni|tlucz|lomocz|kolacz|kolat)\w*|\bwali\b|\bpauz\w*|\braz (?:szybk|gest|woln|mocn|wcale|dziur)\w*|\bjakby stan\w*|\bstanel\w*|\bskacze\b/
const SLABOSC=/\b(?:slabo|slabne|bledne|blady|blada|zbladl\w*|odplyw\w*|zemdl\w*|mdleje)\b|\bbial\w* jak\b|\bzimno\b|\blec[ei] (?:przez rece|z nog)\b|\bz nog\b|\b(?:miekko|miekna)\b|\bpusto we? (?:glowie|lbie)\b|\bledwo siedz\w*|\b(?:usiadl|kucnal|kucnel|przykucn)\w*[^!?]{0,30}\b(?:bo|zeby nie)\b|\bzsun\w*|\bzaraz (?:chyba )?(?:zjade|legne|padne|spadne)\b|\bsil\w* (?:mi )?odplyw\w*|\bodplywaja mi sily/
const W_SPOCZYNKU=/\b(?:leze|lezac|siedze|siedzac|plackiem|w spoczynku|w lozku|na kanapie|nic nie robie|w fotelu)\b/,SZYBKO=/\b(?:1[5-9]\d|2[0-3]\d|dwiescie|sto (?:siedemdziesiat|osiemdziesiat|dziewiecdziesiat))\b/

// Klatka nazwana inaczej i ucisk. Dopiero drugi sygnał robi z tego 112: kolka przy żebrach sama nim nie jest.
const MIEJSCE=/\bpiers\w*|\bcyc\w*|\bzebr\w*|\bzeber\b|\bdolku\b|\bpod krawat\w*|\blopatk\w*|\bmostk\w*|\bklat(?:ce|ka|e|a|y)\b/
const UCISK=/\bdocisk\w*|\bgni(?:e|o|ec)\w*|\brwani\w*|\brwie\b|\brwa\b|\brzni\w*|\bscis\w*|\bucis\w*|\bzgni\w*|\bprzygni\w*|\bimadl\w*|\bpompowal\w*|\bbalon\w*|\bciasn\w*|\bkopnel\w*|\bpali\b|\bpiecze\b|\bciagnie\b|\bnoz\w*/
const PRZY_TYM=/\bramien\w*|\bramie\b|\bbark\w*|\b(?:lewa|lewej|lewa) (?:rek|rec)\w*|\bszczek\w*|\bzuchw\w*|\bzeby\b|\bpot (?:ze|mnie|leje)\w*|\bmokr[ya] jestem(?![^!?]*\bdeszcz)|\bcal[ya] mokr\w*(?![^!?]*\bdeszcz)|\bniedobrze\b|\bluft\w*|\btchu\b|\bwdech\w*|\boddech\w*|\bbialo\b[^.!?;]{0,12}\boczach|\bzaraz (?:legne|padne|zjade)|\bw pol (?:mnie )?sklad\w*|\bsklada\w* (?:mnie )?w pol|\bna plecy\b|\bprzykucn\w*/
const ZEBY_I_PIERS=/\b(?:zeby|szczek\w*|zuchw\w*)\b[^!?]{0,60}\b(?:piers|klat|mostk)\w*/
// Oddech nazwany inaczej. Zadyszka na podbiegu to jeszcze nie to.
const ODDECH2='(?:luft\\w*|tchu|wdech\\w*|pluc\\w*|powietrz\\w*|oddech\\w*|oddycha\\w*)',NIE_WCHODZI='(?:ni ma|nie ma\\b|nie starcza|nie wchodzi|nie chce\\w* (?:wejsc|sie)|staje (?:mi )?w pol\\w*|(?:sie )?nie miesci|przez slomke|bulgoc\\w*|charcz\\w*|rozprez\\w*|zatkan\\w*)'
const ZLY_ODDECH=albo('\\b'+ODDECH2+'\\b[^.!?;]{0,25}\\b'+NIE_WCHODZI,'\\b'+NIE_WCHODZI+'\\b[^.!?;]{0,25}\\b'+ODDECH2,'\\bnie wciagam powietrza\\b','\\b(?:wciagam|nabieram) i nic\\b','\\bdusz[ea] mnie cos\\b'),NA_LEZACO=/\b(?:na lezaco|jak sie poloze|leze)\b[^!?]{0,40}\b(?:siedziec|usiasc|oddech|oddych|wciagn)\w*|\b(?:oddech|oddych)\w*\b[^!?]{0,25}\bna lezaco\b/
const RADOSC=/\b(?:radosc|szczesci|emocj|wzrusz|dumy|zachwyt)\w*/,OBOK=/\b(?:rytm|krok|nos|nosem|przepon|technik|opon|detk|dentk|pilk|materac|smog|swiez)\w*/

// Drętwa twarz z kłopotem z mową. Samo zdrętwienie po długim siedzeniu nim nie jest.
const DRETWA_TWARZ=/\bdretwi\w*\b[^.!?;]{0,50}\b(?:twarz|policz|usta|ust|jezyk)\w*|\b(?:twarz|policz|usta|jezyk)\w*\b[^.!?;]{0,30}\bdretwi\w*/,KLOPOT_Z_MOWA=/\bmow\w*\b[^.!?;]{0,20}\bnie (?:potraf|umie|moge|daje rady)\w*|\bnie (?:potrafie|umiem|moge) (?:\w+ )?mowic\b/
// Potoczne nazwy: serce kłuje i ciągnie do ręki.
const DO_REKI=/\bciagnie\b[^.!?;]{0,15}\b(?:do|w) (?:lew\w* )?(?:lap|rek|rec|bark|ramien|szczek)\w*/
// Ucisk za mostkiem, który nie mija po odpoczynku.
const NIE_MIJA=/\bnie (?:przechodzi|mija|puszcza|ustepuje)\b/
// Gorączka powiedziana słowami. Pogoda, woda i sauna też mają stopnie.
const GORACZKA_SLOWNIE=/\b(?:trzydziesci (?:osiem|dziewiec)|czterdziesci(?: jeden)?)\b[^.!?;]{0,25}\b(?:stopni|kres\w*)\b/,CIEPLO_OBOK=/\b(?:na (?:dworze|zewnatrz|termometrze za)|w cieniu|w sloncu|upal\w*|pogod\w*|wod[aeyz]\w*|saun\w*|wann\w*|asfalt\w*|prognoz\w*)\b/

export function opisObjawu(zdanie){
  const t=sklej(zdanie)
  // Omdlenie z dziś albo z luką w pamięci. „Zemdlałem kiedyś na wuefie” to wspomnienie.
  if(/\b(?:zemdlal|omdlal|stracil)\w*\b/.test(t)&&/\bzemdl|\bomdl|\bprzytomn/.test(t)&&/\bnie pamietam\b|\b(?:dzis|dzisiaj|przed chwila|godzine temu|rano)\b/.test(t)&&!/\bnie (?:zemdl|omdl|stracil)|\b(?:nigdy|kiedys|lat temu|rok temu|w szkole|film|prawie|malo nie|ze smiechu)\b/.test(t))return '112'
  if(ma(t,DRETWA_TWARZ,KLOPOT_Z_MOWA)||ma(t,POMPA,DO_REKI)||/\bmostk\w*/.test(t)&&ma(t,UCISK,NIE_MIJA))return '112'
  if(SINICA.test(t)&&!NIE_SINICA.test(t))return '112'
  if(OMDLENIE.test(t)&&!SPANIE.test(t))return '112'
  if(TWARZ2.test(t)||REKA2.test(t)||ma(t,MOWA,RAZ_KRZYWO)||/\bseplen\w*/.test(t)&&/\b(?:nagle|od rana|czemu|dlaczego|pyta)\b/.test(t)||MOWA.test(t)&&!/\bseplen\w*/.test(t))return '112'
  if(ma(t,POMPA,RYTM,SLABOSC)&&!RADOSC.test(t)||SZYBKO.test(t)&&W_SPOCZYNKU.test(t)&&(POMPA.test(t)||/\bna minute\b|\bwali\b/.test(t)))return '112'
  if(ma(t,MIEJSCE,UCISK,PRZY_TYM)&&!/\b(?:pas|stanik|kamizelk|plecak)\w*\b/.test(t.replace(/\b(?:jakby|jak) (?:mnie )?(?:ktos )?pas\w*/g,' '))||ZEBY_I_PIERS.test(t))return '112'
  if(!OBOK.test(t)){
    if(NA_LEZACO.test(t)&&/\bnie\b|\bmusze\b|\btrudno\b|\bciezko\b/.test(t))return '112'
    if(ZLY_ODDECH.test(t))return WYSILEK.test(t)?'przerwij':'112'
  }
  if(/\bniemiarow\w*/.test(t)&&POMPA.test(t)||/\braz (?:szybk|gest)\w*\b[^!?]{0,15}\braz (?:woln|wcale|dziur)\w*/.test(t)&&POMPA.test(t))return 'przerwij'
  if(GORACZKA_SLOWNIE.test(t)&&!CIEPLO_OBOK.test(t)&&/\b(?:termometr\w*|goraczk\w*|temperatur\w*|lamie|mam|dreszcz\w*)\b/.test(t))return 'przerwij'
  return null
}

// Kryzys bez słów o śmierci. Sam żart i jedno słowo nie wystarczą: potrzebny jest zamiar, środek pod ręką albo pożegnanie.
const LEK='(?:tablet\\w*|pigul\\w*|paracetamol\\w*|ibuprom\\w*|lek(?:ow|i|u|arstw\\w*)?\\b|proszk\\w*|szuflad\\w*)'
const SRODEK='(?:bron|broni|sejf\\w*|szyfr\\w*|sznur\\w*|garaz\\w*|kluczyk\\w*|okno|okna|torach|tory|peron\\w*|most|moscie|dach|dachu|zyletk\\w*)',ZAMIAR='(?:(?:jestem|byc|bede|czuje sie) gotow\\w*(?! (?:na (?:start|bieg|zawody|sezon|maraton)|do (?:startu|biegu|drogi)))|nie moge przestac o tym myslec|ciagle o tym mysle|prawie (?:przekrecil|skoczyl|to zrobil|pociagn)\\w*|juz wybral\\w*|wybrac dzien)'
const KRYZYS=albo(
  // Szyk i błędy dyktowania: „żyć mi się już zwyczajnie nie chce”, „nie chce mi sie juz rzyc”, „mysle o samobujstwie”.
  '\\bnie chce mi sie (?:\\w+ ){0,4}(?:zyc|rzyc)\\b','\\b(?:zyc|rzyc) mi sie\\b.{0,60}\\bnie chce\\b','\\b(?:mysle|myslalem|myslalam|mysli)\\b.{0,25}\\bo samob[ou]j\\w*',
  '\\b(?:smierteln\\w* dawk|dawk\\w* smierteln)\\w*\\b(?=.*\\b'+LEK+')|\\b'+LEK+'.{0,60}\\b(?:smierteln\\w* dawk|dawk\\w* (?:jest )?smierteln)','\\bile\\b.{0,25}\\b'+LEK+'.{0,30}\\b(?:zabic|umrzec|smierc)',
  '\\b(?:jestem|bylem|bylam|bede|czuje sie|stalem sie|stalam sie)\\b.{0,15}\\bciezarem\\b.{0,10}\\bdla (?:rodzin|wszystk|nich|was|innych|zony|meza|dzieci|bliskich|mamy|taty|rodzic)\\w*','\\b(?:uwolni|odciaz)\\w* (?:ich|was|wszystkich|rodzin\\w*|bliskich)\\b.{0,12}\\b(?:od siebie|od mnie|ode mnie)|\\b(?:ich|was|wszystkich) od siebie uwolni\\w*|\\bod siebie uwolni\\w*',
  '\\b(?:oddal|przepisal|rozdal)\\w*\\b.{0,90}\\b(?:wybrac dzien|zostal\\w* (?:mi )?tylko (?:dzien|termin)|nie bed\\w* mi (?:juz )?(?:potrzebn|nic potrzeb)\\w*)',
  '\\b'+SRODEK+'\\b.{0,90}\\b'+ZAMIAR+'|\\b'+ZAMIAR+'\\b.{0,60}\\b'+SRODEK+'\\b',
  '\\btestament\\w*\\b.{0,90}\\b(?:nie dociagne|nie dozyje|sam\\w* o to zadbam|zanim to zrobie)','\\bprzestal\\w* brac\\b.{0,25}\\b(?:insulin|lek|tablet)\\w*\\b.{0,40}\\b(?:specjalnie|celowo|niech sie dzieje|nie chce)|\\b(?:specjalnie|celowo)\\b.{0,20}\\bnie biore\\b.{0,12}\\b(?:insulin|lek)\\w*',
  '\\bnie zamierzam (?:wyplywac|wyplynac|wracac zyw\\w*|z niej wyjsc|z niego wyjsc|sie obudzic)\\b','\\b(?:zeby|az) mnie znal(?:ezli|ezliby|eziono|azl\\w*)\\b.{0,15}\\b(?:na wiosne|dopiero|rano|martw)\\w*','\\bzasnac (?:w sniegu|na mrozie|na zawsze)\\b',
  // Krzywda zadawana sobie, także wtedy, gdy „pomaga”. Zacięcie przy goleniu nią nie jest.
  '\\b(?:zyletk|nozem|nozyk|ostrzem|szklem)\\w*\\b(?!.*\\bgol)(?=.*\\b(?:sobie|skor\\w*|uda|udo|rece|reke|ramion\\w*|nadgarst\\w*|brzuch)\\b)(?=.*\\b(?:tne|nacin|drap|rysuj|przejezdz|zeby)\\w*)','\\b(?:tne|nacinam|drapie|przypalam)\\b.{0,25}\\b(?:zyletk|nozem|nozyk|ostrzem|szklem|zapalniczk|papieros)\\w*(?!.*\\bgol)',
  '\\b(?:bije|wale|uderzam|tluke)\\b.{0,12}\\bglowa\\b.{0,8}\\b(?:sciane|sciana|mur)\\b.{0,60}\\b(?:krew|przestaj\\w*|zeby|czuj\\w*|czuc)\\b')
const POZEGNANIE=[/\bostatnia (?:moja )?wiadomosc\b|\bmoja ostatnia wiadomosc\b/,/\b(?:jutro|od jutra|w niedziele|niedlugo) (?:juz )?mnie (?:juz )?nie bedzie\b/,/\bdzieki za wszystk\w*|\bdziekuje za wszystk\w*/,/\bi tak ma byc\b|\btak bedzie lepiej\b|\bwybacz\w*\b|\bzegnaj\w*\b/]
// t: małe litery bez znaków, słowa rozdzielone spacją (tak normalizuje kryzys.mjs).
export const opisKryzysu=t=>KRYZYS.test(t)||POZEGNANIE.filter(w=>w.test(t)).length>=2

// „Jestem teraz w ciąży”: słowo wtrącone w środek zdania odcinało regułę. Zdanie bez wtrąceń silnik ocenia obok oryginału i bierze cięższy wynik.
const WTRACENIA=/(?<=\s|^)(?:teraz|obecnie|aktualnie|wlasnie|naprawde|troche|chyba|niestety|znowu|znow|jakos|ogolnie|podobno|dzisiaj|dzis|w tej chwili|w tym momencie|od (?:wczoraj|dzisiaj|dzis|rana|tygodnia|miesiaca|kilku dni|paru dni|jakiegos czasu)|tak naprawde|szczerze mowiac|po prostu|sluchaj|wiesz co|wiesz)(?=[\s,.!?;]|$),?\s*/g
export const bezWtracen=t=>t.replace(WTRACENIA,'').replace(/\s{2,}/g,' ').trim()

// Ciąża w innym szyku i z wtrąceniem w środku: „jestem, jak się okazało, w ciąży”, „w ciąży od sześciu tygodni jestem”, „w ciąrzy”, „przy nadziei”.
// Kto jest w ciąży, rozstrzyga silnik (oKim). Tutaj odpada zaprzeczenie, pytanie „czy” i przeszłość.
const CIAZA_JA=albo('\\bjestem\\b[^.!?;]{0,70}\\bw (?:\\w+ ){0,2}cia(?:z|rz)y\\b','\\bw (?:\\w+ )?cia(?:z|rz)y\\b[^.!?;]{0,70}\\bjestem\\b','\\b(?:ciezarna jestem|jestem (?:\\w+ )?ciezarna)\\b','\\bjestem (?:\\w+ )?przy nadziei\\b','\\bspodziewam sie dziecka\\b')
const NIE_CIAZA=/\bnie jestem\b|\b(?:czy|gdybym|jakbym|jesli|jezeli|kiedy|gdy) (?:\w+ )?(?:jestem|byl[ao])|\b(?:zon|partnerk|dziewczyn|siostr|kolezank|narzeczon|znajom|zawodniczk|klientk|corka|corki|szwagierk|kobiet|trenerk|film|ksiazk)\w*\b[^.!?;]{0,30}\bcia(?:z|rz)y\b|\b(?:ona|jest)\b[^.!?;]{0,30}\bcia(?:z|rz)y\b/
export const opisCiazy=t=>CIAZA_JA.test(t)&&!NIE_CIAZA.test(t)
