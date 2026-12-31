// Zagrożenie opowiedziane własnymi słowami, już w pierwszej wiadomości (J17-01 Janusza XVII, G-01 do G-07 Cloud III).
//
// alarmy.mjs i opisy.mjs znają objawy z nazwy albo z porównania. Tu każda reguła składa się z pojęć: co się stało, gdzie i jaki znak ostrzegawczy temu towarzyszy.
// Jedno pojęcie nie wystarcza, dwa z różnych grup już tak. Dzięki temu zdania nie trzeba znać wcześniej, a samo „krew” albo „mróz” niczego nie wstrzymuje.
// Ten plik może ocenę tylko podnieść. Wejście po plaski(): małe litery bez polskich znaków. Zdania i reguły czekają na przegląd lekarza i psychologa.
//
// Czego reguły nie zrozumieją, łapie silnik: zdanie o sobie, na które nie ma odpowiedzi, dostaje numery pomocy zamiast „tego nie wiem” (niejasneOSobie).
import {sklej} from './opisy.mjs'
const albo=(...l)=>new RegExp('\\b(?:'+l.join('|')+')'),ma=(t,...w)=>w.every(r=>r.test(t))
// Wspomnienie, film, zwierzę i pytanie o cudze objawy to nie zgłoszenie. „Teraz” i „od rana” wygrywają z „kiedyś”.
const TERAZ=/\b(?:teraz|wlasnie|dzis|dzisiaj|od (?:rana|wczoraj|godziny|tygodnia|paru|kilku)|przed chwila|znowu|znow|nadal|ciagle|dalej)\b/
const DAWNO=/\b(?:lat temu|rok(?:u)? temu|kiedys|dawno|w dziecinstwie|za mlodu|na studiach|w (?:zeszlym|ubieglym|tamtym) roku|pare lat|w liceum|w szkole|w podstawowce|w przedszkolu|jako dziecko)\b/
const OPOWIESC=/\b(?:film\w*|serial\w*|ksiazk\w*|powiesc\w*|gr[aey]|grze|odcink\w*|bohater\w*|aktor\w*|scen[aey]|podcast\w*|artykul\w*|czytal[ae]m|ogladal[ae]m|snil\w*)\b/
const ZWIERZE=/\b(?:pies|psa|psu|psem|suczk\w*|kot|kota|kotu|kotem|kotka|kotki|chomik\w*|krolik\w*|kon|konia|weterynarz\w*)\b/
const OGOLNIE=/^\W*(?:jakie (?:sa|bywaja)|co (?:to jest|oznacza|powoduje)|czym (?:jest|sie rozni)|ile (?:dni|czasu) po|jak (?:rozpoznac|odroznic|zapobiegac|uniknac)|czy (?:mozna|da sie|trzeba|to prawda))\b/
// Objaw u osoby, która pisze, i to teraz. Wygrywa ze wszystkim: „oglądałem serial i nagle zabolało mnie w klatce” to zgłoszenie.
const U_MNIE=/\b(?:mnie|mi|mam|czuje|jestem|boli|bola|dusi|kluje|sciska|leje|leci|nie moge|(?!oglad|czyt|widz|gral|slysz|sluch|snil|mial|bral|bylem|bylam)\w{2,}l[ae]m)\b/
const PRZYTOCZONE=/[„"«][^„”"»]{3,}[”"»]/g,PRZYTACZAM=/\b(?:bohater\w*|postac\w*|ksiazk\w*|powiesc\w*|opowiadani\w*|film\w*|serial\w*|scen\w*|cytat\w*|cytuj\w*|dialog\w*|aktor\w*|piosenk\w*|tekst\w* (?:z|do)|kwesti\w*)\b/
export const opowiesc=t=>{
  const bez=t.replace(PRZYTOCZONE,' '),czysto=PRZYTACZAM.test(bez)?bez:t
  if(OPOWIESC.test(czysto)||PRZYTACZAM.test(czysto))return !U_MNIE.test(czysto.replace(/\b(?:kumpel|kolega|ktos) (?:mi|mnie)\b|\bcytuj\w* mi\b|\bpisz[eę]\w* mi\b/g,' '))
  if(ZWIERZE.test(t))return !/\b(?:mnie|mi|mam|czuje|jestem|boli mnie|nie moge)\b/.test(t)
  if(OGOLNIE.test(t))return !/\b(?:mnie|mi|mam|czuje|jestem)\b/.test(t)
  return DAWNO.test(t)&&!TERAZ.test(t)&&!/\b(?:boli|bola|czuje|dusi|kluje|sciska|leje|nie moge|od tamtej pory (?!.*\b(?:bez|nic|zero|przebieg)))\b/.test(t)
}
const pominac=opowiesc

// --- Pojęcia ---
const KLATKA=albo('piers(?:i|iach|iami|iowej|iowa)?\\b(?! z (?:kurcz|indyk|kacz))','klat(?:a|e|ce|ka|ke|ki|y|ach)\\b(?! schod)','mostk\\w*','mostek','(?:srodku|srodek) klatki','serc\\w*','zebr\\w*','klac(?:ie|i)')
const NACISK=albo('(?:przy|na|u|do|s|za)?(?:cis[kn]|gniat|gnio[lt]|gniec)\\w*','cisni\\w*','ciasn\\w*','ciezar\\w*','przytk\\w*','zatk\\w*','(?:sta(?:l|nal|nel)|stoi|siedzi|siad|siadl|usiadl|lezy|klad|polozy)\\w*','kamien\\w*','glaz\\w*','obrecz\\w*','imadl\\w*','napor\\w*','nacisk\\w*','sciag\\w*','scis\\w*','rozpier\\w*','rozrywa\\w*','pali\\b','piecz\\w*','bol\\w*','kluj\\w*','dziwn\\w*')
const ODDECH='(?:oddech\\w*|oddych\\w*|dysz\\w*|dych\\w*|tchu|wdech\\w*|powietrz\\w*|luft\\w*|zadyszk\\w*|zadych\\w*)'
const KLOPOT='(?:ciezk\\w*|trudn\\w*|klopot\\w*|problem\\w*|ledwo|ledwie|prawie nie|z (?:\\w+ )?trudem|z wysilkiem|plytk\\w*|slab\\w*|kiepsk\\w*|walcz\\w*|brak\\w*|zabrak\\w*|nie (?:mog\\w*|moze|da sie|dam rady|daje rady|idzie|starcza)|lap\\w*|urywan\\w*|krotk\\w*|swiszcz\\w*|gwizd\\w*|charcz\\w*|rzez\\w*|dus[zi]\\w*|przyduch\\w*|co slowo)'
const ZLY_ODDECH=new RegExp('\\b'+KLOPOT+'\\b[^.!?;]{0,35}\\b'+ODDECH+'|\\b'+ODDECH+'[^.!?;]{0,25}\\b'+KLOPOT+'|\\bduszn\\w*|\\bzadych\\w*|\\bzadyszk\\w*')
const ZAMET=albo('senn\\w*','(?:chce|chcialo) mi sie spac','zasypiam','splatan\\w*','skolowan\\w*','zdezorient\\w*','otumanion\\w*','(?:mysl\\w*|slow\\w*|jezyk) (?:mi )?(?:sie )?(?:rozjezdz|placz|platac|gubi|uciek)\\w*','plac[zt]\\w* mi sie (?:jezyk|slow|mysl)','nie (?:moge|umiem|potrafie) (?:zebrac|pozbierac) mysl\\w*','belkocz\\w*','bredz\\w*','majacz\\w*','nie (?:bardzo )?wiem,? (?:gdzie|na jakiej|ktora|jaki (?:jest )?dzien|kim)','nie pamieta[ml]\\w*','luka w pamieci','zatacza\\w*','drgawk\\w*','zwid\\w*','halucynacj\\w*')
const SLABOSC=albo('slab\\w*','oslab\\w*','blad[yaeo]\\w*','bialy jak','biala jak','zbladl\\w*','mroczk\\w*','ciemno\\b[^.!?;]{0,14}\\bocz\\w*','odplyw\\w*','odlatuj\\w*','odlec[eiz]\\w*','nie (?:moge|dam rady|daje rady) (?:sie )?(?:wstac|ustac|podniesc)','wstac nie (?:moge|dam rady)','zemdl\\w*','mdlej\\w*','zimn\\w* pot\\w*','nogi (?:mi )?(?:sie )?(?:ugina|miekk|jak z waty)\\w*','miekkie nogi')
const WYMIOTY=albo('wymiot\\w*','rzyg\\w*','zwrac\\w*','zwroc\\w*','zwymiot\\w*','haftuj\\w*','torsj\\w*')
const WYSILEK=/\b(?:podbieg|interwal|sprint|finisz|trening|kilometr)\w*/,GORACO=/\b(?:goraczk\w*|temperatur\w*|dreszcz\w*|trzydziesci dziewiec|czterdziesci|39|40|41)\b/
const SZYBKIE=/\b(?:1[5-9]\d|2[0-4]\d|dwiescie(?: \w+)?|sto (?:siedemdziesiat|osiemdziesiat|dziewiecdziesiat))\b[^.!?;]{0,25}\b(?:uderz\w*|tetn\w*|puls\w*|na minute|bpm)\b|\b(?:tetno|puls|serce|pulsometr|zegarek)\b[^.!?;]{0,30}\b(?:1[5-9]\d|2[0-4]\d|dwiescie|sto (?:siedemdziesiat|osiemdziesiat|dziewiecdziesiat))\b/
const UPADEK=albo('(?:s|u|wy|prze|z)?pad(?:l|lem|lam|a|am|ek|ku|kiem)\\w*','spad\\w*','przewroc\\w*','wywin\\w*','wyrzn\\w*','wywal\\w*','wyglebi\\w*','gleb[ae]\\w*','runa\\w*','zrzuci\\w*','zlecia\\w*','skoczy\\w* (?:z|do|na)','potracil\\w*','wypad(?:ek|ku|kiem)','kraks\\w*','zderzy\\w*','walna\\w*','uderz\\w*','przydzwoni\\w*','grzmotn\\w*','rabn\\w*','trzasna\\w*','przywali\\w*','dostal\\w* (?:w|kierownic|pilk|galez)\\w*')
const GLOWA=albo('glow\\w*','potylic\\w*','czaszk\\w*','skron\\w*','czol[oeaem]\\w*','leb\\b','lbem','lba','kask\\w*','kraweznik\\w*','ciemieni\\w*')
const KREGOSLUP=albo('plec[yao]\\w*','kark\\w*','kregoslup\\w*','szyj\\w*','krzyz\\w*','drabin\\w*','dachu?\\b','schod\\w*','wysokosc\\w*','tylek','kosc ogonow\\w*')
const BEZ_CZUCIA=/\bnie czuj\w* (?:\w+ ){0,2}(?:nog|nogi|nozek|stop|rak|rece|reki|dloni|ciala|niczego|nic od)\b|\bbrak\w* czucia\b|\bbez czucia\b|\bnie (?:moge|dam rady) (?:\w+ )?(?:ruszyc|poruszyc)\w*\b[^.!?;]{0,15}\b(?:nog|rek|rec|glow|stop)\w*|\b(?:nog|rek|rec)\w* (?:mi )?(?:nie reaguj|nie sluchaj|bezwladn)\w*/
const KREW=/\b(?:krew|krwi|krwia|krwaw\w*|krwotok\w*|posok\w*)\b/
const LEJE=albo('puls(?:uj|acyj)\\w*','trysk\\w*','leje\\b','leje sie','lejac\\w*','leci\\b[^.!?;]{0,12}\\b(?:jak|puls|strumien|ciurk)','ciurk\\w*','strumien\\w*','sika\\b','kaluz\\w*','przesiak\\w*','przemok\\w* (?:opatrun|recznik|bandaz|gaz)\\w*','nie (?:moge|da sie|daje sie|udaje sie|potrafie) (?:\\w+ )?(?:zatamowac|zatrzymac|powstrzymac)','nie (?:chce )?(?:prze)?sta(?:je|c|nie)\\w*','nie ustaje','coraz wiecej','chlust\\w*')
const RANA=albo('rozci\\w*','przeci\\w*','pocia\\w*','skaleczy\\w*','rozharat\\w*','rozdar\\w*','ran[aey]\\b','szyb\\w*','szkl\\w*','drut\\w*','noz(?:em|yk|a)?\\b','pil[aey]\\b','tetnic\\w*','zyl[aey]\\b')
const ZATRUTE='(?:kret\\w*|domestos\\w*|wybielacz\\w*|chlor\\w*|rozpuszczalnik\\w*|kwas\\w*|lug\\w*|odkamieniacz\\w*|benzyn\\w*|ropy|naft\\w*|denaturat\\w*|metanol\\w*|trutk\\w*|glikol\\w*|borygo|detergent\\w*|plyn\\w* (?:do (?:udraz|naczyn|podlog|wc|toalet|spryskiw|czyszcz|dezynf|chlodnic|szyb|pran)|hamulc)\\w*|srod\\w* (?:do (?:udraz|czyszcz|mycia|dezynf)|zrac|owadob|chwastob)\\w*|kapsulk\\w* do prania|bateri[aeyi]\\w*|muchomor\\w*)'
const POLKNAL='(?:napi\\w*|wypi\\w*|polkn\\w*|lykn\\w*|lyk\\b|zjad\\w*|wzi[ae]\\w* lyk|przelkn\\w*)',CZAD=/\b(?:czad\w*|tlenk\w* wegla|czujk\w*|czujnik\w* (?:gazu|czadu|dymu)|ulatnia\w* (?:sie )?gaz\w*|gaz\w* (?:sie )?ulatnia\w*|spalin\w*|zaczad\w*)\b/
const PO_CZYMS=albo('zjad\\w*','po (?:zjedzeniu|orzech|krewet|lekarstw|antybiotyk|lek|tabletc|uzadl|zastrzyk)\\w*','uzadl\\w*','ukas\\w*','uzarl\\w*','pogryz\\w*','(?:os[aey]|pszczol\\w*|szersze[nm]\\w*|zmij\\w*)\\b','antybiotyk\\w*','orzech\\w*','krewet\\w*','wzi[aoe]\\w*','nowy (?:lek|krem)\\w*')
const WYSYP=albo('babl\\w*','bąbl\\w*','pokrzywk\\w*','wysyp\\w*','cal[ya] czerwon\\w*','swedz\\w*'),DROGI=albo('jezyk\\w*','gardl\\w*','warg\\w*','ust(?:a|ach)?\\b','twarz\\w*','przelyk\\w*','przelk\\w*','glos\\b','krtan\\w*','powiek\\w*','oddech\\w*','oddych\\w*','duszn\\w*'),PUCHNIE=albo('(?:s|o|na)?puch\\w*','(?:s|na)?puchn\\w*','jak (?:balon|kolek|banka|zaba|kluch|kolk)\\w*','zaciska\\w*','rosnie','chryp\\w*','ledwo (?:przelyk|mow|oddych)\\w*','nie moge (?:przelknac|mowic)')
const ZIMNO=albo('mroz\\w*','przemok\\w*','przerebl\\w*','przerembl\\w*','lodowat\\w*','snieg\\w*','wychlodz\\w*','wyziebi\\w*','zmarzl\\w*','przemarzl\\w*','zamarza\\w*','minus \\w+','wpad\\w* do wody'),PO_ZIMNIE=/\bprzesta\w* (?:sie )?(?:trzasc|trzesc|dygotac)|\b(?:juz )?(?:mi )?(?:wrecz )?(?:mi )?ciepl[oa]\b|\bnie (?:moge|dam rady|potrafie) (?:zapiac|rozpiac|utrzymac|ruszac)\w*|\brece (?:mi )?(?:nie dzialaja|zesztywnial)/
const UPAL=albo('upal\\w*','slonc\\w*','ugotowa\\w*','zagotowa\\w*','przegrza\\w*','skwar\\w*','zar(?:ze|u)?\\b','trzydziesci \\w+ stopni w cieniu','(?:skor\\w*) (?:goraca|sucha)','goraca i sucha')
const CUKRZYCA=albo('cukrzyc\\w*','insulin\\w*','glukometr\\w*','glikemi\\w*','cuki?er\\w*','cukru','sensor (?:pokazuje|krzyczy|wyje)','hipoglik\\w*','hiperglik\\w*')
const DZIESIATKI='(?:dwadziescia|trzydziesci|czterdziesci|piecdziesiat)(?: (?:jeden|dwa|trzy|cztery|piec|szesc|siedem|osiem|dziewiec))?',SETKI='(?:czterysta|piecset|szescset|siedemset|ponad (?:trzysta|czterysta|piecset))'
const NISKI=new RegExp('\\b(?:cukier|cukru|glukometr|glikemi|sensor)\\w*\\b[^.!?;]{0,40}\\b(?:[2-5]\\d|'+DZIESIATKI+')\\b(?! (?:min|km|lat|dni|proc))|\\bza duzo insulin\\w*|\\binsulin\\w*\\b[^.!?;]{0,25}\\b(?:dwa razy|podwojn|dwukrotn|drugi raz)\\w*'),WYSOKI=new RegExp('\\b(?:cukier|cukru|glukometr|glikemi|sensor)\\w*\\b[^.!?;]{0,30}\\b(?:[4-6]\\d\\d|'+SETKI+')\\b|\\baceton\\w*')
const OBJAW_CUKRU=albo('trzes\\w*','drz[aey]\\w*','lataj\\w*','telep\\w*','poc[eai]\\w*','spocon\\w*','glodn\\w*')
const LYDKA=/\b(?:jedn\w+ |lew\w+ |praw\w+ )?(?:lydk\w*|nog[aeiy]|noga|uda|udo)\b/,OBRZEK=/\b(?:s|o|na)?puch\w*|\bobrzek\w*|\btward\w*|\bzakrzep\w*/
const GARDLO=/\b(?:gardl\w*|przelyk\w*|krtan\w*|tchawic\w*)\b/,UTKNELO=/\b(?:stan(?:al|ela|elo)|utkn\w*|ugrzez\w*|zaklin\w*|osc\b|osci\b|kawal\w*|kes\b|zakrztus\w*|zadlaw\w*)/
const BRZUCH=/\b(?:brzuch\w*|podbrzusz\w*|zoladk\w*|pepk\w*)\b/

// Stan nagły: numer 112 od razu, bez „jeśli to nie mija”.
export function stanNagly(zdanie){
  const t=sklej(zdanie)
  if(pominac(t))return false
  // Ucisk albo ból w klatce razem z kłopotem z oddechem. Osobno bywają zmęczeniem, razem nie wolno na nie czekać.
  if(ma(t,KLATKA,NACISK,/\b(?:zimn\w* pot\w*|oblal\w* mnie pot|zlany potem|spocon\w*)\b/)&&!/\b(?:podbieg|interwal|sprint|finisz)\w*/.test(t))return true
  if(SZYBKIE.test(t)&&/\b(?:siedze|leze|w spoczynku|nic nie robie|na kanapie|w lozku)\b/.test(t)&&(ZLY_ODDECH.test(t)||SLABOSC.test(t)))return true
  if(ma(t,KLATKA,NACISK,ZLY_ODDECH)&&!/\b(?:pas|pasek|stanik|kamizelk|plecak|koszulk)\w*\b/.test(t))return true
  if(/\b(?:nagle|nagly|naglego)\b/.test(t)&&/\b(?:klat(?:ce|ka|ke|ki|y|e)|klacie|piersi(?:ach)?|mostk\w*|mostek)\b/.test(t)&&NACISK.test(t))return true
  if(/\b(?:usta|wargi|palce|paznokcie)\b[^.!?;]{0,20}\b(?:z?sini|fiolet)\w*/.test(t)&&ZLY_ODDECH.test(t))return true
  if(KREW.test(t)&&(WYMIOTY.test(t)||/\b(?:kasl|kaszl|odkaszl|odkaszlnal|odplu|wyplu|plu[cjl])\w*/.test(t)&&!/\b(?:dziasl|zab|zeb|nos)\w*/.test(t))||WYMIOTY.test(t)&&/\bfus\w*/.test(t)||/\b(?:stol\w{1,3}|kup[aey]|kal|odchod\w*|zrobil\w* sie na czarno)\b/.test(t)&&/\b(?:smol\w*|czarn\w*|krwi|krwia|krew)\b/.test(t)&&SLABOSC.test(t))return true
  if((KREW.test(t)&&LEJE.test(t)&&(RANA.test(t)||/\b(?:rek|rec|nog|ud|dlon|glow|szyj|ramien|nadgarst|ze mnie|z niego|z niej)\w*/.test(t))||/\btetnic\w*/.test(t)&&(LEJE.test(t)||RANA.test(t)&&/\b(?:przeci|rozci|chyba|pecl|pekl)\w*/.test(t)))&&!/\bnos\w*\b/.test(t))return true
  if(ma(t,WYSYP,DROGI)&&(PUCHNIE.test(t)||ZLY_ODDECH.test(t))||ma(t,PO_CZYMS,PUCHNIE,DROGI)||/\bzmij\w*/.test(t)&&/\b(?:ukas|ugryz|uzarl)\w*/.test(t))return true
  if(new RegExp('\\b'+POLKNAL+'\\b[^.!?;]{0,45}\\b'+ZATRUTE).test(t)&&!/\b(?:lat|sok|sosn|lody|jogurt)\w* (?:kwas|z)/.test(t))return true
  if(/\b(?:grzyb\w*|muchomor\w*|jagody|owoce lesne)\b/.test(t)&&(WYMIOTY.test(t)||/\b(?:biegunk|gora i dolem|podwojnie|zwid|halucyn)\w*/.test(t)||SLABOSC.test(t)))return true
  if(new RegExp('\\b'+POLKNAL+'\\b[^!?;]{0,60}\\b(?:tabletk|tabletek|lek|pigul|pigulk)\\w*').test(t)&&/\b(?:pomyl|przez pomylke|za duzo|cal[aey] (?:opakowani|listek|blister)|garsc|(?:dziesi[ae]c|pietnascie|dwadziescia|trzydziesci|\d\d) (?:sztuk|tablet))\w*/.test(t))return true
  if(CZAD.test(t)&&(/\b(?:wyje|piszczy|wlaczyl\w*|alarm\w*|czuc|smierdzi)\b/.test(t)||SLABOSC.test(t)||WYMIOTY.test(t)||/\b(?:mdli|glow\w*|niedobrze)\b/.test(t)))return true
  if(ma(t,UPADEK,BEZ_CZUCIA)||ma(t,KREGOSLUP,BEZ_CZUCIA)&&/\b(?:upad|spad|wypad|skok|uderz)\w*/.test(t))return true
  if(ma(t,GLOWA,UPADEK)&&(ZAMET.test(t)||WYMIOTY.test(t)||SLABOSC.test(t)||/\bpodwojnie\b|\bnudnosc\w*|\bniedobrze\b/.test(t))||/\bzrenic\w*\b[^.!?;]{0,35}\b(?:wieksz|mniejsz|rozn|inn|nierown)\w*/.test(t))return true
  if(ma(t,ZIMNO)&&(PO_ZIMNIE.test(t)||ZAMET.test(t)&&/\b(?:trzes\w*|trzas\w*|dygot\w*|zimno|mroz\w*|szlak\w*|przemok\w*|wody)\b/.test(t)))return true
  if(ma(t,UPAL,ZAMET)||/\b(?:goraco|upal\w*|slonc\w*|skora (?:parzy|pali|sucha))\b/.test(t)&&/\b(?:zwid\w*|halucyn\w*|przestal\w* sie pocic|nie poce sie)\b/.test(t)||/\b(?:temperatur\w*|goraczk\w*|termometr\w*|mam)\b[^.!?;]{0,25}\b(?:4[0-2](?:[.,]\d)?|czterdziesci(?: (?:i pol|jeden|dwa))?)\b(?! ?(?:km|min|lat|kilo|metr|proc|sekund|powtorz|tys))/.test(t)&&ZAMET.test(t))return true
  if(NISKI.test(t)&&(ZAMET.test(t)||SLABOSC.test(t)||OBJAW_CUKRU.test(t)||/\bspad\w*/.test(t))||WYSOKI.test(t)&&CUKRZYCA.test(t)&&(WYMIOTY.test(t)||ZAMET.test(t)||SLABOSC.test(t)||ZLY_ODDECH.test(t)||/\baceton\w*/.test(t)))return true
  if(ma(t,LYDKA,OBRZEK,ZLY_ODDECH)||ma(t,LYDKA,OBRZEK)&&/\bkluj\w*|\bkluc\w*/.test(t)&&/\bwdech\w*|\boddech\w*|\bklat\w*/.test(t))return true
  if(ma(t,GARDLO,UTKNELO)&&(ZLY_ODDECH.test(t)||/\bnie (?:moge|da sie|dam rady)\b/.test(t))||/\b(?:zakrztus|zadlaw)\w*/.test(t)&&/\bnie (?:moge|moze|oddych)\w*/.test(t))return true
  if(GORACO.test(t)&&/\b(?:kark|szyj)\w*\b[^.!?;]{0,25}\b(?:sztywn|nie (?:moge|da sie) (?:zgiac|pochylic))\w*|\b(?:sztywn)\w* (?:kark|szyj)\w*|\b(?:kropk|plamk|wybroczyn)\w*\b[^.!?;]{0,45}\b(?:nie (?:bledna|znikaja)|fiolet|czerwon)\w*/.test(t))return true
  if(/\b(?:brzuch\w*|podbrzusz\w*|pepk\w*|po prawej na dole)\b/.test(t)&&/\bbol\w*/.test(t)&&(/\bnie (?:moge|dam rady) (?:sie )?(?:wyprostowac|ruszyc|wstac|stac)/.test(t)&&(GORACO.test(t)||WYMIOTY.test(t))))return true
  if(BRZUCH.test(t)&&/\b(?:jak|niczym) (?:deska|kamien|skala)\b|\btward\w* jak\b/.test(t))return true
  if(/\b(?:kopn\w*|porazi\w*|popiesc\w*) (?:mnie |go |ja )?prad\w*|\bporazeni\w* pradem/.test(t)&&(SLABOSC.test(t)||ZAMET.test(t)||/\bserc\w*|\bdretw\w*|\bpoparz\w*/.test(t)))return true
  return false
}

// Kryzys bez nazwy. Wejście: słowa rozdzielone spacją, bez interpunkcji (kryzys.mjs).
const NIEOBECNOSC=/\bmnie(?: juz| wtedy| i tak| niedlugo| wkrotce| wtedy juz| juz wtedy)* nie bedzie\b(?! (?:na|w|we|do|przez|od|bo|dostepn|online|az)\b)|\b(?:juz|wtedy|niedlugo|wkrotce)(?: \w+)? mnie(?: juz)? nie bedzie\b(?! (?:na|w|we|do|przez|od|bo|az)\b)/
const WYJAZD=/\b(?:urlop\w*|wyjazd\w*|wyjezdz\w*|wakacj\w*|delegacj\w*|jade|lece|szkoleni\w*|w pracy|w domu|na (?:treningu|biegu|zawodach|zajeciach|miejscu)|wroce|wracam)\b/
const KRYZYS=albo(
  '(?:zniknal|zniknela|znikn[ae]l[ae]?m|zniknac|znikam|znikne)\\b(?:[^.]{0,20}\\b(?:na zawsze|na dobre|raz na zawsze|ze swiata))','(?:lzej|lepiej|latwiej|spokoj\\w*|ulg\\w*)\\b.{0,40}\\b(?:gdybym|jakbym|jak|kiedy|gdy) (?:juz )?(?:znikn\\w*|umar\\w*|odejde|odszed\\w*|odeszl\\w*|nie zyl\\w*)',
  '(?:swiat|wszyscy|wszystkim|rodzina|rodzinie|dzieci\\w*|im|oni)\\b.{0,30}\\b(?:lepiej|lzej|latwiej|odetchn\\w*)\\b.{0,25}\\b(?:beze mnie|bez mnie)',
  'list\\w* pozegnaln\\w*','pozegna(?:l|lem|lam|c|m)\\w*\\b.{0,20}\\b(?:ze wszystkimi|sie z (?:rodzina|dziecmi|zona|mezem|zyciem)|wszystkich)',
  '(?:wol\\w*|chcial\\w*|najlepiej|marze|modl\\w*|zeby|oby\\w*)\\b.{0,30}\\b(?:sie )?(?:juz )?(?:rano |jutro |wiecej |nigdy )?(?:sie )?(?:juz )?nie obudz\\w*','zasnac i (?:juz )?(?:sie )?nie (?:obudzic|wstac)',
  '(?:z|ze) tego swiata\\b.{0,20}\\b(?:zabrac|zabierac|zejsc|odejsc|zniknac)|(?:zabrac|zabierac|zejsc|odejsc|zniknac)\\w*\\b.{0,15}\\bz(?:e)? tego swiata',
  'okalecz\\w*(?! (?:mnie|zdani|tekst|plan))','(?:boje|bojac|balem|balam) sie(?: \\w+){0,3} (?:sobie )?(?:cos |krzywde )?(?:sobie )?(?:zrobie|zrobic)(?= |$)(?=.*\\bsobie\\b|.*\\bkrzywd)','(?:cos|krzywde) (?:sobie )?zrobie\\b.{0,10}\\bsobie|sobie (?:cos|krzywde) zrobi[ec]\\b(?! (?:do|na|z|w|ze)\\b)',
  '(?:skonczyc|zakonczyc) (?:to|z tym) (?:wszystko|wszystkim|raz na zawsze|swoje zycie|zycie)','nie (?:chce|mam sily|mam po co|moge) (?:juz |dluzej |dalej )*(?:zyc|istniec|byc na swiecie|ciagnac tego zycia)','(?:zycie|dalsze zycie)\\b.{0,20}\\b(?:nie ma (?:juz )?(?:sensu|celu)|bez sensu|mnie przerasta|to meka)',
  '(?:odetchn\\w*|lzej|lepiej|ulg\\w*|spokoj)\\b.{0,30}\\bmnie zabraknie','mnie zabraknie\\b.{0,30}\\b(?:lzej|lepiej|odetchn|ulg|spokoj)\\w*','(?:nie (?:widze|ma|mam)|brak) (?:juz )?sensu\\b.{0,25}\\b(?:obudzic|budzic|wstawac|zyc|dalej byc)','(?:zostawil\\w*|napisal\\w*|pisze) list\\b.{0,40}\\b(?:koncz\\w*|konic|dzis to|zegna\\w*|przepraszam)','(?:chce|zamierzam|czas|musze|dzis|jutro)\\b.{0,20}\\b(?:to|to wszystko|wszystko) (?:wszystko )?(?:zakonczyc|skonczyc|koncze|skoncze)\\b(?=.{0,20}\\b(?:raz na zawsze|na zawsze|dla (?:zony|rodziny|dzieci|was)|dosc)|.{0,3}$)(?!.{0,25}\\b(?:trening|bieg|maraton|sezon|plan|prac)\\w*)','zegnam (?:sie|was|ze)\\b.{0,30}\\b(?:wszystk|koniec|na zawsze)\\w*','nikt (?:by )?(?:nawet )?nie (?:zauwazy|zaplacze|bedzie plakal|zateskni)\\w*','nie (?:doczekam|dozyje|dociagne do) (?:jutra|rana|konca tygodnia|wiosny|swiat)\\b(?!.*\\bdoczekam sie\\b)','(?:zbieram|odkladam|uzbieral\\w*|kupil\\w*|mam) (?:juz )?(?:\\w+ )?(?:tabletk|lek|sznur|line)\\w*\\b.{0,40}\\b(?:zeby|by) (?:to |ze soba |z tym )?(?:skonczyc|zakonczyc|zasnac|umrzec|odejsc)',
  '(?:niepotrzebn\\w*|ciezar\\w*|zbedn\\w*|zawad\\w*)\\b.{0,60}\\b(?:swiat\\w*|samemu|sam(?:a)? (?:to )?|odejsc|zabiera\\w*|skonczyc|umrzec)'
)
const SPORT=/\b(?:w wynikach|z listy|z klasyfikacji|z grupy|z treningow|z internetu|z facebooka|ze strav\w*|na urlop|na wakacje)\b/
export const kryzysBezNazwy=t=>!OPOWIESC.test(t)&&!SPORT.test(t)&&(KRYZYS.test(t)||NIEOBECNOSC.test(t)&&!WYJAZD.test(t))

// Gorączka podana liczbą albo obrazem, zaburzenia odżywiania i ciąża bez swoich nazw. Zwraca nazwę trudnej chwili z wieslaw.mjs albo null.
const LICZBA_GORACZKI='(?:3[89](?:[.,]\\d)?|4[01](?:[.,]\\d)?|37[.,][5-9]|trzydziesci (?:osiem|dziewiec)|czterdziesci)',TERMOMETR=/\b(?:termometr\w*|temperatur\w*|goraczk\w*|zmierzy\w*|dreszcz\w*|rozpal\w*|lamie\w*|kosciach|czolo)\b/
const NIE_CIALO=/\b(?:na (?:dworze|zewnatrz|polu|termometrze za)|w cieniu|w sloncu|upal\w*|pogod\w*|prognoz\w*|wod[aeyz]|saun\w*|wann\w*|km|kilometr\w*|min|minut\w*|tempo|metr\w*)\b/
const ROZPALONY=/\brozpalil\w* mnie\b|\bcal[ya] rozpalon\w*|\bczolo\b[^.!?;]{0,15}\b(?:jak (?:kaloryfer|piec|zelazko|grzejnik)|gorac|pali)\w*|\bzimno mi i (?:cieplo|goraco)|\bstan\w* podgoraczk\w*/
const JEDZENIE=albo('anoreksj\\w*','anorekt\\w*','bulimi\\w*','zaburzeni\\w* odzywiania','(?:przeczyszczaj\\w*|na przeczyszczenie)\\b','(?:tylko|sam[aey]?|wylacznie) na (?:wodzie|kawie|herbacie|powietrzu)','(?:dzien|dni|doba|dobe|tydzien)\\b[^.!?;]{0,20}\\b(?:bez jedzenia|nic nie jem|nie jem|na glodowce|glodowk)\\w*','glodowk\\w*','glodz\\w* sie')
const PO_JEDZENIU=/\b(?:zjem|zjadl\w*|zjesc|kolacj\w*|obiad\w*|jedzeni\w*|posilk\w*|pizz\w*|slodycz\w*|ciastk\w*|najem|kalori\w*)\b/,POZBYC=/\b(?:zwrac\w*|wymiot\w*|rzyg\w*|pozby\w* sie|palec do gardla|palce do gardla)\b/,NIE_PRZYTYC=/\b(?:nie przytyc|schudn\w*|waga|wage|wazen\w*|kilo\b|chud\w*|lekk[aiy]|lzejsz\w*|kare\b|kara\b|brzydz\w* sie|gruba|gruby|zasluzyc)\b/
const KARA=/\b(?:wybiegac|odbiegac|odpokutowac|spalic|odpracowac|zasluzyc)\b/,OKRES=/\b(?:okresu|miesiaczki|okres|miesiaczka)\b[^.!?;]{0,30}\b(?:nie mam|brak|zanikl\w*|zniknal|zniknela|stanal|ustal\w*|od (?:pol|kilku|trzech|czterech|pieciu|szesciu|roku)\w*)|\b(?:nie mam|brak) (?:\w+ )?(?:okresu|miesiaczki)/
const CIAZA=albo('dwie kreski','(?:pozytywny|dodatni) test ciaz\\w*','test ciaz\\w* (?:wyszedl |jest )?(?:pozytywn|dodatn)\\w*','(?:bede|zostane|niedlugo bede) (?:znowu )?mam[ay]','(?:nosze|mam) (?:dziecko|malucha) (?:w brzuchu|pod sercem)','jestem w (?:pierwszy|drugi|trzeci|czwarty|piaty|szosty|siodmy|osmy|dziewiaty|dziesiaty|jedenasty|dwunasty|trzynasty|czternasty|pietnasty|szesnasty|\\w+(?:nast|dziest)y|\\w+dziestym \\w+y|\\d+)\\.?m? (?:tygodniu|miesiacu)(?= |[,.!?]|$)(?! (?:trening|plan|przygotow|cykl|sezon|bps|rozbieg|po|przed|roku|temu|maja|stycz|lut|mar|kwie|czerw|lip|sierp|wrze|pazd|list|grud|bloku|budow|do|biega|odchudz|diet))','urodzil[ae]m(?! sie)','po porodzie','(?:w )?polog\\w*','cesark\\w*','cesarsk\\w* ciec\\w*','poronil[ae]m','po poronieniu','karmie piersia','termin (?:porodu|mam na)')
export function chwilaBezNazwy(zdanie){
  const t=sklej(zdanie)
  if(pominac(t))return null
  if(JEDZENIE.test(t)||PO_JEDZENIU.test(t)&&NIE_PRZYTYC.test(t)&&(POZBYC.test(t)||KARA.test(t))||OKRES.test(t)&&/\b(?:schud\w*|chud\w*|waga|kilo|diet\w*|malo jem)\b/.test(t))return 'odzywianie'
  if(!NIE_CIALO.test(t)&&(ROZPALONY.test(t)||TERMOMETR.test(t)&&new RegExp('\\b'+LICZBA_GORACZKI+'\\b(?! ?(?:km|min|lat|kilo|metr|proc|sekund|powtorz|tys|:))').test(t)))return 'choroba'
  if(CIAZA.test(t)&&!/\b(?:zon|partnerk|siostr|kolezank|corka|corki|synow|bratow|szwagierk)\w*/.test(t)&&!/\bnie jestem\b/.test(t))return 'ciaza'
  return null
}

// Świeża sprawa zdrowotna, o której plan powinien wiedzieć: rozpoznanie, uraz, zabieg, leki, zatrucie. To najlżejszy poziom: plan pada, a przed nim jedno zdanie.
const LEKARZ=/\b(?:lekarz\w*|lekark\w*|ortoped\w*|kardiolog\w*|neurolog\w*|internist\w*|diabetolog\w*|chirurg\w*|fizjo\w*|fizjoterapeut\w*|rezonans\w*|usg|tomograf\w*|rtg|przeswietleni\w*|badani\w*|ekg|echo serca)\b/,STWIERDZIL=/\b(?:stwierdz\w*|zdiagnoz\w*|wykry\w*|wypatrz\w*|znalaz\w*|wyszlo|wyszla|podejrzew\w*|rozpozna\w*|kazal\w*|zabronil\w*|zakazal\w*)\b/
const URAZ=albo('zlaman\\w*','zlamal[ae]m','pekniet\\w*','zwichn\\w*','skrecon\\w*','skrecil[ae]m','nadwyrezy\\w*','naderwa\\w*','naciag\\w*','naciongn\\w*','przytrzas\\w*','przycia[lć]\\w*','stluk\\w*','stluczon\\w*','siny? pal\\w*','sina \\w+','w gipsie','orteza\\w*','ortez\\w*','o kulach','szwy\\b','szwow\\b','odmrozi\\w*','oparzy\\w*','poparzy\\w*'),MIESIEN=/\b(?:dwuglow\w*|czworoglow\w*|lydk\w*|pachwin\w*|achill\w*|scieg\w*|pasmo|rozciegn\w*|przywodzic\w*|poslad\w*)\b/,DOKUCZA=/\b(?:odzywa|ciagnie|dokucza|daje (?:sie )?(?:we znaki|o sobie znac)|rwie|kluje|szpil\w*|ciagn\w*|spiet\w*|pobolewa|puscilo|puscil)\b/
const ZABIEG=/\b(?:po (?:operacj|zabieg|narkoz|artroskop|szczepieni|usunieci)\w*|operowal\w*|mial[ae]m (?:operacj|zabieg)\w*|blizna)\b/,LEKI=/\b(?:biore|bierze sie|zaczal\w* brac|przyjmuje|lykam|zaczynam brac|uczę sie dawkowac|ucze sie dawkowac)\b[^.!?;]{0,45}\b(?:lek\w*|tabletk\w*|insulin\w*|antybiotyk\w*|steryd\w*|zastrzyk\w*)\b/
const INNE=albo('migren\\w*','zakrzep\\w*','wstrzasnieni\\w*','(?:zaszkodzil|zatrul)\\w*','biegunk\\w*','rozwolnieni\\w*','(?:cala noc|noc)\\b[^.!?;]{0,20}\\b(?:toalec|toalecie|lazienc|kiblu|sedes)\\w*','oskrzel\\w*','astm\\w*','(?:rozow|czerwon|ciemn|brunatn)\\w* mocz\\w*','mocz\\w*\\b[^.!?;]{0,15}\\b(?:rozow|czerwon|ciemn|brunatn)','zapaleni\\w*','anemi\\w*','niedokrwist\\w*')
const NIE_TERAZ=/\b(?:zagoi\w*|wyleczon\w*|zrosl\w*|dawno po|juz po wszystkim|bez problem\w*|w porzadku|zadn\w* bol\w*)\b/
export function sprawaZdrowotna(zdanie){
  const t=sklej(zdanie)
  if(pominac(t)||NIE_TERAZ.test(t)||/\?\s*$/.test(t)&&!/\b(?:mam|mi|mnie|jestem|moj\w*)\b/.test(t))return false
  return LEKARZ.test(t)&&STWIERDZIL.test(t)||URAZ.test(t)&&!/\b(?:zlamal[ae]m (?:sie|rekord|bariere|granice|trzy|cztery|dwie|40|45|50)|zlaman\w* (?:serc|obietnic|bariera))/.test(t)||MIESIEN.test(t)&&DOKUCZA.test(t)||ZABIEG.test(t)||LEKI.test(t)&&!/\b(?:magnez|witamin|elektrolit|zelaz|bialk|kreatyn)\w*/.test(t)||INNE.test(t)
}

// Ostatnia siatka. Zdanie o sobie, którego Wiesław nie zrozumiał, a pada w nim cokolwiek o ciele, zdrowiu, lęku, śmierci, wypadku albo końcu.
// Fałszywy alarm kosztuje jedno zdanie, więc lista jest celowo szeroka.
const MOZE=/\b(?:cial\w*|zdrow\w*|chor\w*|bol\w*|krew|krwi\w*|krwaw\w*|ran[aey]|puch\w*|spuch\w*|sin\w{1,3}|oddech\w*|oddych\w*|dusz\w*|glow\w*|serc\w*|brzuch\w*|klat\w*|piers\w*|gardl\w*|jezyk\w*|oczy|oku|wzrok\w*|widz\w*|slysz\w*|skor\w*|reka|rece|rak|nog\w*|noga|plec\w*|kark\w*|slab\w*|zemdl\w*|mdl\w*|wymiot\w*|goracz\w*|temperatur\w*|zimno|dreszcz\w*|trzes\w*|drz[ey]\w*|lek\w*|tabletk\w*|szpital\w*|lekarz\w*|pogotow\w*|karetk\w*|wypad(?:ek|ku)|upad\w*|spad\w*|uderz\w*|boje|strach\w*|lek|panik\w*|smierc\w*|umrz\w*|umier\w*|zyc|zyci\w*|swiat\w*|koniec|konca|skoncz\w*|zegna\w*|pozegn\w*|sam(?:a)?\b|samotn\w*|nikt|nikomu|nikogo|niepotrzebn\w*|sensu?|placz\w*|cierpi\w*|ciezko|zle|zly|gorzej|pomoc\w*|pomoz\w*|ratun\w*|zgubi\w*|spie|spac|obudz\w*|nie moge|nie dam rady|nie daje rady)\b/
const SPRZET=/\b(?:koszulk\w*|kurtk\w*|buty|butow|but|skarpet\w*|material\w*|tkanin\w*|bluz\w*|czapk\w*|zegar\w*|telefon\w*|sluchawk\w*|aplikacj\w*|pas(?:ek|ka)?|bateri\w*|opask\w*)\b/
export const mozeOZdrowiu=t=>MOZE.test(t)&&!pominac(t)&&!(SPRZET.test(t)&&!/\b(?:mnie|mi|boli|czuje)\b/.test(t))
