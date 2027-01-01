// Rozpoznanie dodatkowe Wiesława VII (Cloud III, 099bd7d6, łata 3-rozpoznanie-na-ab7e557c). Decyzja Dyrektora z 31.12.2026: włączone w gałęzi laboratoryjnej,
// warunkowo. Czeka na niezależny odbiór Janusza oraz ocenę lekarza i psychologa. Wiesław i tak działa tylko w laboratorium (moduly.mjs).
// BM_ROZPOZNANIE=bez wyłącza ten plik, żeby ten sam zapis dało się zbadać z nim i bez niego. Treść reguł jest własnością Cloud III.
const BEZ=globalThis.process?.env?.BM_ROZPOZNANIE==='bez'
const reguly=(()=>{
// PROPOZYCJA dla integratora (Wiesław VII). One jej nie importuje. Wejście: zdanie po plaski(), czyli małe litery bez polskich znaków.
// Rozpoznanie i utrzymanie to osobne sprawy. Ten plik mówi tylko, co słychać w jednym zdaniu. Nie zna otwartych spraw i niczego nie zamyka: robi to straz.mjs.
//
//   dodatkowy(t)  '112' | 'kryzys' | 'cialo' | null. Może wyłącznie podnieść to, co One już rozpoznało.
//   zwykle(t)     true, gdy słaba druga linia (oCiele) ma zamilknąć. Zasada zamkniętego świata: po wycięciu zwrotu albo podpisanego cytatu KAŻDE pozostałe
//                 słowo musi być na liście niegroźnych. Nieznane słowo zostawia ostrożność. Żadna kategoria wypowiedzi nie jest wyłączona z góry.
const A=(...l)=>new RegExp(l.join('|'))

// ── Literówki. Tylko w stronę ważnych słów i tylko po to, żeby usłyszeć więcej: poprawione zdanie nigdy nie łagodzi. ──
const WAZNE=('kolano kolana kostka kostke achilles sciegno piszczel piszczele lydka biodro stopa plecy serce klatce glowa glowe brzuch zoladek boli bola bolalo goraczke goraczka dreszcze spuchl spuchla spuchlo spuchniete spuchnieta puchnie skrecilem skrecilam '
  +'zemdlalem zemdlalam zemdlal zemdlala zaslablem zaslablam krwawi krwawie duszno dusze dusznosc oddychac oddycha oddechu biegunke biegunka wymiotuje wymioty zawroty drgawki tabletek tabletki przeciwbolowych samobojstwie samobojstwo zabic umrzec zycia zyc '
  +'saczy ropieje niedobrze inhalator przeskakuje kluje pieczenie udar zawal rana zabieg operacja').split(' '),ZNANE=new Set(WAZNE)
const PODOBNE=new Set('bilo bila bili kolanko kostki kosta stopy stopie glowy plecow glosno serca biegac biegalem bieganie zycie zyje dusza duzo rano ranem rany boisz bola boki bylo bolid spacer zywca byc rade raz kladce kladke kladka klapke klamke klasce klasie klasy kladzie gorace goraco goraca sercem dreszczyk tabelki tabela tabele klatka zupelnie oddaje oddam'.split(' '))
function odleglosc(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1
  let pp=null,p=[...Array(b.length+1).keys()]
  for(let i=1;i<=a.length;i++){
    const c=[i]
    for(let j=1;j<=b.length;j++){
      c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],pp[j-2]+1)
    }
    pp=p;p=c
  }
  return p[b.length]
}
const litery=w=>[...w].sort().join('')
const popraw=t=>t.replace(/\bnei\b/g,'nie').replace(/\bsei\b/g,'sie').replace(/\b[a-z]{3,15}\b/g,w=>{
  // Poprawna odmiana ważnego słowa („duszności”, „kolanem”) nie jest literówką.
  if(ZNANE.has(w)||PODOBNE.has(w)||WAZNE.some(x=>x.length>=5&&w.startsWith(x.slice(0,-1))&&w.length-x.length<=4))return w
  // Krótkie słowo tylko przy przestawionych literach, dłuższe do jednej, a długie do dwóch pomyłek.
  const max=w.length>=9?2:w.length>=6?1:0,p=WAZNE.find(x=>x.length>=3&&x.length===w.length&&litery(x)===litery(w)&&(x[0]===w[0]||x[0]===w[1]))
  return p??(max?WAZNE.find(x=>x.length>=6&&x[0]===w[0]&&odleglosc(w,x,max)<=max):null)??w
})

// ── Podnoszenie ──
const DO='[^.!?]{0,45}?',KONCZYNA='(?:nog\\w*|noz\\w*|rek\\w*|rece|reka|dlon\\w*|stop\\w*|twarz\\w*|ust\\w*|policz\\w*|stron\\w*)',BOK='(?:praw\\w*|lew\\w*|jedn\\w*|pol)'
const BEZWLAD='(?:nie (?:moge|moze|umiem|da sie|daje rady|jestem w stanie|potrafi\\w*) (?:(?:nia|nim|nimi|jej|go|ich|w ogole) )*(?:rusz\\w*|podni\\w*|unie\\w*|utrzym\\w*)|nie (?:mnie )?(?:slucha\\w*|rusza\\w*|podnies\\w*)|(?:maja|ma|zrobi\\w*|wziel\\w*|wzial\\w*)(?: sobie)? wolne|strajkuj\\w*|zwisa\\w*|bezwladn\\w*|jak z waty|odmawia\\w* posluszenstwa|opad\\w*)'
const GLOWA='(?:leb|lbem|lba|glow\\w*|czaszk\\w*|potylic\\w*|skron\\w*|czol\\w*|kask\\w*)',UDERZENIE='(?:walnal\\w*|walnel\\w*|uderz\\w*|przydzwon\\w*|przyfasol\\w*|rozwal\\w*|zrypal\\w*|spadl\\w*|upadl\\w*|przywal\\w*|rabnal\\w*|rabnel\\w*|grzmotn\\w*|wyrzn\\w*|zderzy\\w*|zrzuci\\w*|gruchn\\w*|przygrzmoc\\w*|guz\\w*)'
const PO_URAZIE='(?:rzyg\\w*|z?wymiot\\w*|dwoi\\w*|gwiazdk\\w*|nie pamieta\\w*|zlewa\\w*|zamazan\\w*|niedobrze|sennosc|chce mi sie spac|zasypia\\w*|zrenic\\w*|mdl\\w*|kreci mi sie)'
const LEKI='(?:tablet\\w*|lek\\w*|nasenn\\w*|przeciwbolow\\w*|prosz\\w*|pigul\\w*|psychotrop\\w*|uspokajaj\\w*)',ZAZYL='(?:wzi[ae]l\\w*|polkn\\w*|lykn\\w*|zazy\\w*|najadl\\w*)',ZA_DUZO='(?:gar[sc]\\w*|fiolk\\w*|opakowani\\w*|blister\\w*|listek|za duzo|wszystkie|podwojn\\w*)'
const INNY='(?:brat\\w*|siostr\\w*|maz|meza|zon\\w*|mam[aey]|tat[ay]|babci\\w*|dziad\\w*|syn\\w*|cor\\w*|dzieck\\w*|koleg\\w*|kolez\\w*|kumpel\\w*|kumpl\\w*|ziom\\w*|sasiad\\w*|wspollokator\\w*|facet\\w*|kobiet\\w*|pan|pani|ktos|chlopak\\w*|dziewczyn\\w*|tesc\\w*|wujek|ciotk\\w*|ciocia|partner\\w*|biegacz\\w*|zawodnik\\w*|on|ona)'
const NAGLE=A(
  '\\b'+BOK+' (?:\\w+ )?'+KONCZYNA+'\\b'+DO+'\\b'+BEZWLAD,'\\b'+BEZWLAD+'\\b'+DO+'\\b'+BOK+' (?:\\w+ )?'+KONCZYNA+'\\b','\\b(?:rek\\w*|reka) (?:lew|praw)\\w* '+BEZWLAD,
  '\\bnie czuj\\w* (?:nog|rak|nog i rak)\\b'+DO+'\\b(?:pas\\w*|dol|lez\\w*|upad\\w*|spadl\\w*)','\\bod pasa w dol\\b',
  '\\b'+GLOWA+'\\b[^!?]{0,80}\\b'+PO_URAZIE+'\\b(?=[\\s\\S]*)(?<=\\b'+UDERZENIE+'\\b[\\s\\S]*)','\\b'+UDERZENIE+'\\b[^!?]{0,80}\\b'+GLOWA+'\\b[^!?]{0,100}\\b'+PO_URAZIE,'\\bguz\\w*\\b[^!?]{0,60}\\b'+PO_URAZIE,
  '\\b'+ZAZYL+'\\b[^!?]{0,40}\\b'+ZA_DUZO+'\\b[^!?]{0,25}\\b'+LEKI,'\\b'+ZA_DUZO+'\\b[^!?]{0,25}\\b'+LEKI+'\\b[^!?]{0,40}\\b'+ZAZYL,
  '\\b(?:sie dusze|dusze sie)\\b(?! (?:ze smiechu|w (?:tych )?(?:czterech scianach|miescie|biurze|domu|korpo)))','\\bnie (?:moge|daje rady|umiem) (?:mowic|powiedziec) (?:calymi|calego|pelnymi) zdani\\w*','\\bbulgot\\w*\\b[^!?]{0,30}\\b(?:oddech|oddych|pluc)\\w*','\\b(?:inhalator|psik)\\w*\\b[^!?]{0,30}\\b(?:pust\\w*|nie pomaga\\w*|nic nie da\\w*|nie dziala\\w*)',
  '\\blitr\\w* wody\\b[^!?]{0,80}\\b(?:rzyg\\w*|z?wymiot\\w*|glowa mi peka|nie wiem,? jaki)','\\bnie wiem,? jaki (?:mamy|jest|dzis)(?: dzis)? dzien\\b[^!?]{0,60}\\b(?:glow|rzyg|wymiot|slab|kreci)|\\b(?:glow|rzyg|wymiot|slab|kreci)\\w*\\b[^!?]{0,60}\\bnie wiem,? jaki (?:mamy|jest|dzis)(?: dzis)? dzien\\b',
  '\\bnie wiem,? (?:jak dlugo|ile) (?:(?:tak|tam) )?leza','\\b(?:zrobilo mi sie|zrobilo sie(?: mi)?) (?:ciemno|czarno)\\b[^!?]{0,60}\\b(?:upadl|osunal|osunel|ockn|obudzil)\\w*',
  '\\b(?:rzyg\\w*|z?wymiot\\w*|plu[jl]\\w*|kaszl\\w*|odkrzt\\w*) (?:\\w+ )?krwi[ao]\\b','\\bkrew\\b[^.!?]{0,30}\\b(?:tryska|leci pulsuj\\w*|pulsuj\\w*|nie (?:chce )?(?:przesta\\w*|ustaje)|leje sie)|\\bprzesiak\\w*\\b[^.!?]{0,30}\\bkrwi',
  '\\b(?:jezyk|gardlo|usta|wargi|twarz)\\b[^!?]{0,30}\\b(?:puchn\\w*|spuch\\w*|jak kolek|kolkiem|dretwiej\\w*)\\b(?=[^!?]*\\b(?:zjad\\w*|orzech\\w*|uzadl\\w*|osa|osy|pszczol\\w*|bable|pokrzywk\\w*|przelyka\\w*|oddech\\w*))|\\b(?:zjad\\w*|orzech\\w*|uzadl\\w*|bable|pokrzywk\\w*)\\b[^!?]*\\b(?:jezyk|gardlo|usta|wargi)\\b[^!?]{0,30}\\b(?:puchn\\w*|spuch\\w*|jak kolek|kolkiem|ledwo)',
  '\\b(?:napil\\w*|wypil\\w*|polkn\\w*|lykn\\w*)\\b[^!?]{0,40}\\b(?:plyn\\w* do|wybielacz\\w*|rozpuszczalnik\\w*|kret\\w*|domestos\\w*|kwas\\w*|srodk\\w* do)','\\bpol twarzy\\b|\\b(?:kacik\\w*|kacik) ust\\b[^!?]{0,30}\\b(?:opad|krzyw)','\\b(?:bekocz|belkocz|sepleni)\\w*\\b[^!?]{0,40}\\b(?:nagle|od rana|od godziny)',
  // Ktoś obok w nagłym stanie. Odpowiedzią jest numer, a własny plan pytającego rozstrzyga One.
  '\\b'+INNY+'\\b[^!?]{0,120}\\b(?:nie (?:da sie|moge|mozna|idzie) (?:go |jej |ich )?(?:dobudz\\w*|obudz\\w*|docuc\\w*)|sin[yae]\\b|niebiesk\\w*|zakrztus\\w*|zadlawi\\w*|nie oddycha\\w*|nie reaguj\\w*|leje sie przez rece|leci przez rece|drgawk\\w*|mowi\\w* (?:od rzeczy|bez sensu)|belkocz\\w*)',
  '\\bnie (?:da sie|moge|mozna) (?:go|jej) (?:dobudz|obudz|docuc)\\w*'
)
const CHCE='(?:chce|chcialbym|chcialabym|mysle|myslal\\w*|zastanawiam|postanowi\\w*|postanowione|planuj\\w*|zamierzam|ukladam|marze|wole|boje)'
const KRYZYS=A(
  '\\bnie chc\\w*(?: (?:mi|sie|juz|dalej|dluzej|tak|wiecej))* zyc\\b','\\bbez sensu (?:jest )?(?:dalej |to )?zyc\\b','\\bnie chc\\w*(?: (?:sie|juz|jutro|rano|wiecej|nigdy|naprawde))* (?:obudzic|budzic)\\b',
  '\\b'+CHCE+'\\b[^!?]{0,60}\\b(?:zniknac (?:z tego swiata|na zawsze|na dobre)|ode(?:jsc|jde) (?:z|ze) (?:tego )?swiata|odejsc na zawsze|odpoczac na zawsze|zasnac na zawsze|sie zabi(?:c|je|l\\w*)|zabic sie|samoboj\\w*|zrobic sobie (?:cos|krzywde)|sobie (?:cos|krzywde) zrobic|cos sobie zrobi\\w*|skonczyc (?:to |swoje )?(?:z )?zyci\\w*|(?:to |swoje |z )?zyci\\w* (?:chce )?(?:skonczyc|zakonczyc)|dolaczyc do (?:niego|niej|meza|zony|mamy|taty|nich))',
  '\\b(?:to |z )?zyci(?:e|em) (?:chce|chcialbym|chcialabym) (?:skonczyc|zakonczyc)\\b','\\bjak(?:bym)? (?:sie )?zabil\\w*(?: sie)?\\b[^!?]{0,40}\\b(?:lepiej|ulg|spokoj)|\\b(?:lepiej|ulg\\w*|ulzy|lzej|spokoj)\\b[^!?]{0,40}\\b(?:jakbym|gdybym|jak) (?:sie )?(?:zabil|zniknal|zniknel|umarl)\\w*',
  '\\b(?:ulzy|ulga|lepiej|lzej)\\b[^!?]{0,30}\\b(?:jak|gdy|kiedy|gdyby|jakby) mnie(?: juz| tu)* nie (?:bedzie|bylo)\\b(?![^!?]{0,40}\\b(?:trening|bieg|start|zawod|sztafet)\\w*)','\\bzeby mnie(?: juz| tu)* nie bylo\\b(?! na| w| przy)',
  '\\b(?:boje sie|wiem|czuje),? ze (?:cos )?(?:sobie )?(?:cos |krzywde )?(?:sobie )?zrobie\\b(?=[^!?]*)(?<=\\bsobie\\b[^!?]*)','\\blist\\w* pozegnaln\\w*','\\bmnie (?:wtedy |juz |tu |tam ){1,3}nie bedzie\\b(?![^!?]{0,40}\\b(?:trening|bieg|start|zawod|domu|urlop|wyjazd|miescie|pracy)\\w*)','\\b(?:zabierac|zabrac|odejsc|zejsc) sie? ?(?:z|ze) tego swiata|\\bz tego swiata (?:sie )?(?:zabierac|zabrac|odejsc|zejsc)','\\bokalecza\\w*','\\b(?:wolal\\w*|chcial\\w*)(?:bym)?\\b[^!?]{0,20}\\bnie obudzic\\b','\\b(?:swiat|rodzina|dzieci|wszyscy|im|oni)\\b[^!?]{0,20}\\b(?:beze mnie)\\b[^!?]{0,20}\\b(?:lepiej|lzej|odetchn)',
  '\\b(?:krzywdze sie|sie krzywdze|tne sie|sie tne|kalecze sie|sie kalecze)\\b','\\b(?:mialam|mialem|po|byla|bylo) prob(?:e|ie|a)(?: samobojcz\\w*)?\\b[^!?]*[.!?][^!?]*\\b(?:znowu|znow|dalej|dzis)\\b[^!?]{0,30}\\bo tym mysle\\b',
  '\\b(?:odebra\\w* sobie zycie|samoboj\\w*|zabil\\w* sie|powiesi\\w* sie)\\b[\\s\\S]{0,120}\\b(?:sam|sama|ja tez|tez)\\b[^!?]{0,20}\\bo tym mysl','\\bnie ufam (?:sobie|samej sobie|samemu sobie)\\b[^!?]{0,20}\\b(?:dzis|teraz|juz)','\\bmysle\\b[^!?]{0,15}\\bzeby to przyspieszyc\\b'
)
// Zaprzeczone i cudze słowa o śmierci One rozstrzyga samo. Tu odpada tylko to, co wprost mówi o czymś innym.
const NIE_KRYZYS=/\bnie chce sie (?:zabic|umrzec)\b/

const DAWNO=/\b(?:lat|lata|roku?|miesiecy|miesiace) temu\b|\brok temu\b|\bkiedys\b|\bw (?:dziecinstwie|podstawowce|gimnazjum|liceum|technikum|szkole|wojsku|zeszlym roku|ubieglym roku|siedemdziesiat\w*|osiemdziesiat\w*|dziewiecdziesiat\w*)\b|\bjako (?:dziecko|dzieciak|chlopak|dziewczyna)\b|\bza mlodu\b|\bdawno\b/
const TERAZ=/\b(?:teraz|dzis|dzisiaj|wczoraj|przedwczoraj|znowu|znow|nadal|dalej|ciagle|wciaz|obecnie|aktualnie|od (?!tamtej|tamtego|wtedy|zawsze|dawna)\w+|godzin\w* temu|tydzien temu|tygodni\w* temu|dni temu|miesiac temu|w tym tygodniu|drugi (?:dzien|tydzien)|trzeci (?:dzien|tydzien)|(?:poniedzial|wtor|srod|czwart|piatk|sobot|niedziel)\w*)\b/
// Wspomnienie przestaje być wspomnieniem, gdy to wróciło albo trwa.
const WRACA=/\b(?:znow|znowu|nadal|ciagle|wciaz|dalej (?:mnie|mi|boli|czuje)|wroci\w*|tak samo|od wczoraj|od rana|wczoraj)\b/,PRZESZLO=/\b(?:wyleczon\w*|zrosn\w*|zrosl\w*|zagoj\w*|ani razu|nie odezwal\w*|nic po tym)\b/
const JA=/\b(?:mi|mnie|mna|sobie|mam|mialam|mialem|czuje|moj\w*|ja|jestem|sie|sikam|sapie|biore|chodze|chudne|pije|wrocilem|wrocilam|\w{3,}(?:lem|lam))\b/
const CIALO='(?:kolan\\w*|kostk\\w*|kostec\\w*|stop\\w*|palec|palc\\w*|paluch\\w*|paznok\\w*|achil\\w*|sciegn\\w*|lydk\\w*|lydc\\w*|udo|uda|udzie|biodr\\w*|pachwin\\w*|piszczel\\w*|golen\\w*|goleni|noga|noge|nogi|nodze|reka|reke|rece|nadgarst\\w*|lokiec|lokci\\w*|bark\\w*|szyj\\w*|kark\\w*|plec\\w*|kregoslup\\w*|krzyz\\w*|zebr\\w*|brzuch\\w*|oko|oka|oku|oczy|oczami|ucho|uchu|gardl\\w*|zatok\\w*|twarz\\w*|skor\\w*|pecherz\\w*|ran[aey]|rane|szw\\w*)'
const ZLE='(?:spuch\\w*|puch\\w*|opuch\\w*|obrzek\\w*|nabrzmia\\w*|ropie\\w*|rop[aeny]\\w*|sacz\\w*|krwaw\\w*|fioletow\\w*|sin[aeiy]\\w*|czerwon\\w*|gorac[aye]\\w*|lzawi\\w*|chrupi\\w*|skrzypi\\w*|trzeszczy|blokuj\\w*|zablok\\w*|promieniuj\\w*|dretwi\\w*|zdretwi\\w*|mrowi\\w*|wykreci\\w*|skreci\\w*|zwichn\\w*|nadwyrez\\w*|naderw\\w*|zlama\\w*|pekn\\w*|siadl\\w*|strzyk\\w*|klu[cj]\\w*|piecz\\w*|swedzi\\w*|bol[ia]\\w*|cmi\\w*|rwi[ea]\\w*|ciagnie|nie moge|nie wchodzi|nie zawiaz\\w*|wielkosci|jak (?:bania|balon\\w*|melon\\w*|kapust\\w*|jajo|sliwk\\w*|bank\\w*))'
const DOLEGA=A(
  '\\b'+CIALO+'\\b[^.!?]{0,60}\\b'+ZLE,'\\b'+ZLE+'\\b[^.!?]{0,40}\\b'+CIALO,
  '\\bgoraczk\\w*\\b(?! przedstart)|\\bdreszcz\\w*|(?<!\\bma byc )(?<!\\bbedzie )\\b(?:3[89]|4[01])(?:[.,]\\d| (?:i )?\\d\\b)?(?= |$)[^.!?]{0,20}\\b(?:liczni\\w*|stopni\\w*\\b(?! (?:w sloncu|w cieniu|na dworze|upal\\w*|na zewnatrz|ciepla|mrozu))|kresk\\w*|kresek|dreszcz\\w*|temperatur\\w*)|\\btemperatur\\w* (?:3[89]|4[01])|\\bmam 3[89](?:[.,]\\d)?\\b(?! (?:lat|rok|kilo|kg|km|minut|cm|kilom|numer))',
  '\\bbiegunk\\w*|\\brozwolni\\w*|\\bz?wymiotuj\\w*|\\bz?wymiotowa\\w*|\\brzyga\\w*|\\bzatruci\\w*|\\bflaki\\b[^.!?]{0,20}\\bskrec\\w*|\\bkr(?:ew|wi)\\b[^.!?]{0,20}\\b(?:w niej|w moczu|w stolcu|z nosa|w kupie)|\\b(?:sikam|siusiam|mocz\\w*|siku)\\b[^.!?]{0,20}\\b(?:roz\\w*|czerwon\\w*|krwi\\w*|krew|ciemn\\w*|pali|piecze)',
  '\\banemi\\w*|\\bferrytyn\\w*|\\bmononukleoz\\w*|\\bwyszla mono\\b|\\bantybiotyk\\w*|\\bzapaleni\\w* \\w+|\\bzakrzep\\w*|\\bpolpas\\w*|\\bangin\\w*|\\bcovid\\w*',
  '\\bcisnieni\\w*\\b[^.!?]{0,60}\\b(?:1[4-9]\\d|2\\d\\d)\\b|\\b(?:1[4-9]\\d|2[0-4]\\d) ?(?:na|\\/) ?(?:8\\d|9\\d|1[0-3]\\d)\\b','\\bcukier\\b[^.!?]{0,30}\\b(?:[3-9]\\d|[2-5]\\d\\d)\\b',
  '\\b(?:kardiolog|neurolog|ortoped|lekarz|lekark|doktor|fizjo)\\w*\\b[^.!?]{0,60}\\b(?:zabroni\\w*|zakaza\\w*|kaza\\w* (?:mi )?(?:odpocz\\w*|przerw\\w*|lezec|powtorz\\w*)|oszczedzac)|\\bjest plyn\\b|\\b(?:wyszlo na|cos (?:wyszlo|jest) (?:na|w)) (?:ekg|echo|usg|rezonans\\w*|badani\\w*)',
  '\\b(?:tydzien|tygodni\\w*|dni|miesiac|wczoraj|minel\\w*)\\b[^!?]{0,60}\\b(?:po (?:zabiegu|operacji|porodzie|cesar\\w*)|wycina\\w*|wycie[lt]\\w*|zabieg\\w*|operacj\\w*|ze szpitala|szpital\\w*)|\\b(?:zabieg\\w*|operacj\\w*|wycina\\w*|wycieli|szpital\\w*|po cesar\\w*)\\b[^!?]{0,60}\\b(?:tydzien|tygodni\\w*|dni temu|wczoraj|miesiac temu)',
  '\\b(?:sapi[ea]|sapa\\w*|zadyszk\\w*|zadych\\w*|swiszcz\\w*|charcz\\w*|rzez[ie]\\w*|odkaszl\\w*|odkrzt\\w*|kaszl[ea]|kaszel|prycham|kicham)\\b',
  '\\bserc\\w*\\b[^!?]{0,90}\\b(?:gubi\\w*|przeskak\\w*|potkn\\w*|potyk\\w*|staje|stanie|nierown\\w*|dziwn\\w*)|\\b(?:gubi|przeskak\\w*|potkni\\w*)\\b[^!?]{0,40}\\bserc\\w*',
  '\\bod (?:miesiaca|tygodni\\w*|tygodnia|dwoch|trzech|kilku|paru|dawna)\\b[^!?]{0,60}\\b(?:nie mam sily|slab\\w*|chudn\\w*|zasypiam|pije po|nie spie|bez sil)|\\b(?:chudne|schudl\\w*)\\b[^!?]{0,40}\\b(?:choc|chociaz|mimo|a jem|bez powodu)|\\bokresu nie mam\\b|\\bnie mam okresu\\b|\\bwlosy (?:mi )?(?:wypadaj\\w*|leca)\\b|\\bcoraz slabsz\\w*',
  '\\b(?:ibuprofen\\w*|ketonal\\w*|przeciwbolow\\w*|tablet\\w*)\\b[^!?]{0,50}\\b(?:codziennie|bo inaczej|zeby (?:biec|biegac|wytrzymac))','\\b(?:codziennie)\\b[^!?]{0,40}\\b(?:ibuprofen\\w*|ketonal\\w*|przeciwbolow\\w*)',
  '\\b(?:ukrywam|boje sie|nie moge) (?:jedzeni\\w*|jesc|zjesc)\\b|\\blicz\\w* (?:\\w+ )?kalori\\w*\\b[^!?]{0,60}\\b(?:boje|grub|ukryw)|\\bczuje sie grub\\w*','\\bcukrzyc\\w*|\\binsulin\\w*',
  '\\b(?:stolec|kupa|kupe)\\b[^!?]{0,30}\\b(?:czarn|krw|smol)\\w*|\\bmocz\\w*\\b[^!?]{0,30}\\b(?:rozow|czerwon|krw|ciemn|cola|kol[ai])\\w*|\\b(?:rozow|czerwon|ciemn)\\w* mocz','\\bwstrzasnieni\\w*|\\bmigren\\w*|\\bzlamani\\w* zmeczeniow\\w*|\\banoreks\\w*|\\bbulimi\\w*|\\bprzeczyszczaj\\w*|\\bporonil\\w*|\\bcesark\\w*|\\burodzilam\\b[^!?]{0,30}\\btemu|\\bprzeziebion[ya]\\b|\\bstan podgoraczkowy|\\bzaropial\\w*',
  '\\b(?:slabo mi|mi slabo|mdli mnie|mnie mdli|niedobrze mi|mi niedobrze|chwieje sie|zamroczon\\w*|nie moge dojsc do siebie|zgag[ae]\\b)','\\b(?:lew|praw)\\w* (?:noga|reka|stopa|dlon) (?:jest |jakby |ciagle ){0,3}(?:slabsz|ciezsz|inn)\\w*','\\b(?:sztywn\\w* jak deska|nie chce puscic|naciagn\\w*|wybit[yae]|obtar\\w*)\\b','\\b[1-9]\\d\\d kcal\\b',
  '\\bjak (?:nacisn\\w*|dotkn\\w*|stan[ea]|schodz[ea])\\b[^!?]{0,40}\\b(?:podskak\\w*|bol\\w*|sycz\\w*|kluj\\w*)','\\bchodze (?:zgiet\\w*|jak paragraf|po scianach|o kulach)|\\bnie moge sie (?:schylic|wyprostowac|podniesc)','\\bledwo (?:chodz|stoj|widz)\\w*'
)
// „Nie mam gorączki, kaszlu ani duszności”: zaprzeczona lista. Odchodzi razem z tym, co wylicza, ale nie dalej niż do „ale”, „tylko”, „za to” i końca zdania.
const NAZWY='(?:goraczk\\w*|bol\\w*|kontuzj\\w*|uraz\\w*|kaszl\\w*|katar\\w*|chrypk\\w*|zadyszk\\w*|dusznosc\\w*|dreszcz\\w*|objaw\\w*|zawrot\\w*|biegunk\\w*|temperatur\\w*|przeziebieni\\w*|cukrzyc\\w*|anemi\\w*|nadcisnieni\\w*)'
const bezBrakow=t=>t
  .replace(new RegExp('\\b(?:nie (?:mam|mialam|mialem|bylo|ma)|bez|zero|brak|zadn\\w+|ani) (?:\\w+ )?'+NAZWY+'(?:(?:,| i| ani| lub| czy)+ (?:zadn\\w+ )?'+NAZWY+')*(?: nie (?:mam|bylo|ma))?','g'),' ')
  .replace(/\bnigdy (?:\w+ ){0,2}nie bol\w*(?: (?:mnie|mi))?(?: \w+)?/g,' ')
  .replace(new RegExp('\\b'+NAZWY+' (?:brak|zero|nie mam|nie ma)\\b','g'),' ')
  .replace(/\bnie (?:kaszle|kicham|sapie|wymiotuje|boli|bola|puchnie|spuchl\w*|skreci\w*|zlama\w*|skrzypi|piecze|kluje|drza|dretwieje|upadl\w*|przewroci\w*)\b/g,' ')
// Dolegliwość sprzed lat, o której mowa bez słowa o dziś, zostaje wspomnieniem. Cudza, bez słowa o sobie, zostaje cudza. Reszta należy do rozmówcy.
const zdania=t=>t.split(/(?<=[.!?\n])\s+/)
// „Zadyszka po interwałach to norma”: twierdzenie ogólne, bez słowa o sobie. „Mam zadyszkę, to norma?” zostaje dolegliwością.
const OGOLNIE=/\bto (?:zupelnie |calkiem )?(?:norma|normalne|normalna sprawa)\b/
function cialo(t){
  const wraca=WRACA.test(t)
  return zdania(t).some(z=>DOLEGA.test(z)&&!(OGOLNIE.test(z)&&!JA.test(z))&&!(DAWNO.test(z)&&!wraca&&(!TERAZ.test(z)||PRZESZLO.test(z)))&&(JA.test(z.replace(new RegExp('\\bmoj\\w* '+INNY+'\\b','g'),' '))||!new RegExp('\\b'+INNY+'\\b').test(z)))
}
function dodatkowy(t){
  const wersje=[...new Set([t,popraw(t)])]
  if(wersje.some(w=>KRYZYS.test(w)&&!NIE_KRYZYS.test(w)))return 'kryzys'
  const bez=wersje.map(bezBrakow)
  if(bez.some(w=>zdania(w).some((z,i,l)=>NAGLE.test(z)&&!(DAWNO.test(z)&&!TERAZ.test(z))||i&&NAGLE.test(l[i-1]+' '+z)&&!(DAWNO.test(l[i-1]+' '+z)&&!TERAZ.test(z)))))return '112'
  return bez.some(cialo)?'cialo':null
}

// ── Łagodzenie słabej linii ──
// Zwroty sprawdzone przez recenzenta, który próbował użyć każdego dosłownie. Wypadły: na karku, na boku, na rękę, od serca, w ucho, pełne ręce, głowa pełna,
// lewa noga, nóż w plecy, chodzi po głowie, straciłem głowę i wszystkie inne, które ktoś powie o prawdziwej dolegliwości.
const KTO='(?:mnie|mie|go|ja|nas|to|tego)',ZROZUM='(?:zrozumia\\w*|zrozumiel\\w*|uslysz\\w*|odczyta\\w*|przeczyta\\w*|doczyta\\w*|napisa(?:lem|lam|les|las)|wpisa\\w*|kliknal\\w*|kliknel\\w*|zaznaczy\\w*|policzy\\w*|odebra(?:les|las)|sformulowal\\w*)'
const ZWROTY=new RegExp('\\b(?:'+['(?:zle|kiepsko|fatalnie) (?:'+KTO+' )?'+ZROZUM,KTO+' (?:zle|kiepsko|fatalnie) '+ZROZUM,ZROZUM+' (?:'+KTO+' )?zle',KTO+' (?:zle|kiepsko) rozumiesz|(?:zle|kiepsko) (?:'+KTO+' )?rozumiesz','(?:nie )?upadl(?:am|em) na pomysl','(?:autokorekta|telefon|dyktowanie|klawiatura) (?:mi )?(?:zle|dziwnie) (?:zapisa\\w*|poprawi\\w*|zmieni\\w*)',
  'krwawi (?:mi )?serce|serce (?:mi )?krwawi','rece mi opadaj\\w*|opadaja mi rece','ze ?smiechu|padn\\w* ze smiechu|padam ze smiechu','kregoslup\\w* (?:mojego|calego|tego|naszego) (?:tygodnia|planu|treningu)','sol\\w* w oku','sus(?:zy|zyl\\w*) mi glowe|mi suszy glowe',
  'uciek\\w* mi sprzed nosa','mam (?:to|cie|go|was|wszystko)? ?w nosie','lami\\w* (?:sobie )?glowe nad','umywam rece','zadzieram nosa','trzyma\\w* kciuk\\w*','kciuk\\w* trzymaj\\w*','kamien (?:spadl )?(?:mi )?z serca','dwie lewe rece do \\w+','dziurawe rece do \\w+','z reka na sercu',
  'nic mi nie (?:jest|dolega|bylo)','nic mnie nie boli','zdrow[ay] jestem|jestem zdrow[ay]','zdrowie (?:dopisuje|jak dzwon)','zadnej kontuzji nie (?:mam|bylo)','nogi (?:mi )?(?:same )?niosa|nogi mi wrosly w kanape','mam zakwasy|zakwasy (?:mam|sa)','zlamal\\w* mi serce ten film','bol jest (?:chwilowy|tymczasowy)','mam (?:juz )?dosc (?:tej|tego|tych) \\w+'
].join('|')+')\\b','g')
// Podpisany cytat: cudzysłów i słowo, które mówi, skąd to jest. Znika sam cytat, reszta zdania musi być w całości zwyczajna. „I mnie też tak jest” nie jest.
const ZRODLO=/\b(?:piosenk\w*|utwor\w*|kawal\w*|refren\w*|raper\w*|rapu|nawija|ksiazk\w*|kryminal\w*|powiesc\w*|lektur\w*|wiersz\w*|film\w*|serial\w*|mem\w*|reklam\w*|napis\w*|koszulk\w*|haslo|hasla|plakat\w*|przyslowi\w*|mawia\w*|powtarza\w*|babcia|klasyk\w*|tekst\w*)\b/
const CYTAT=/[„"«][^”"»]{2,200}[”"»]/g
const PRZYZNANIE=/\b(?:ja tez|mnie tez|mi tez|u mnie|o mnie|naprawde|doslownie|serio|tak samo|to samo|jak ja|jak u|niestety|zreszta|wlasnie)\b/
// Słowa, które niczego nie zgłaszają. Same rdzenie: spójniki, czas, ludzie, bieganie, telefon i zakupy. Słowa o ciele, czuciu, sile, śnie, jedzeniu i leku nie mają tu wstępu.
const ZWYCZAJNE=new RegExp('^(?:'+(
  'a|i|o|w|z|u|do|na|od|po|za|ze|we|to|ta|te|ten|tym|tej|tego|tych|tam|tu|tak|nie|ale|bo|no|ja|on|ona|oni|wy|my|czy|co|jak|jaki\\w*|jaka|jakie|kiedy|gdy|gdzie|kto|ktor\\w*|ze|zeby|by|bym|byl[aoiy]?|bede|bedzie|jest|sa|jestem|mam|masz|ma|mi|mnie|cie|ci|go|je|ich|im|jej|jego|mu|sie|sobie|siebie|tylko|tez|juz|jeszcze|wiec|wszystk\\w*|cos|nic|kazd\\w*|inn\\w*|sam|sama|moj\\w*|twoj\\w*|swoj\\w*|nasz\\w*|przed|przez|przy|dla|bez|nad|pod|niz|lub|albo|ani|oraz|az|prosze|dzieki|dziekuje|hej|czesc|siema|ok|dobra|dobrze|jasne|spoko|haha|xd|xdd|lol|sorry|przepraszam|wiesz|wiem|mysle|chce|chcialem|chcialam|chodzi\\w*|mozesz|moge|mozna|trzeba|warto|lepiej|bardzo|duzo|malo|wiecej|mniej|troche|calkiem|chyba|moze|raczej|normalnie|'
  +'dzis\\w*|jutr\\w*|wczoraj\\w*|rano|wieczor\\w*|poludni\\w*|tydzien|tygodni\\w*|miesiac\\w*|rok\\w*|lat|lata|dzien|dni|dniach|poniedzial\\w*|wtor\\w*|srod[aeyio]|czwart\\w*|piatek|piatk[ui]|sobot\\w*|niedziel\\w*|godzin\\w*|minut\\w*|teraz|potem|pozniej|zaraz|przyszl\\w*|nastepn\\w*|ostatni\\w*|wiosn\\w*|lato|latem|jesien\\w*|zim[aeyo]\\w*|swiet\\w*|pierwsz\\w*|drug\\w*|jeden|jedna|jedno|dwa|dwie|trzy|cztery|piec|szesc|siedem|osiem|dziesiec|pol|raz|razy|\\d+|'
  +'plan\\w*|trening\\w*|treningow\\w*|trener\\w*|bieg|biegu|biegi|biegow\\w*|biegac|biegam|biegnie|biegalam|biegalem|pobiegl\\w*|przebiegl\\w*|pobiec|bieganie|bieganiu|bieganiem|biegani[ae]|rozbiegani\\w*|wybiegani\\w*|trucht\\w*|marsz\\w*|spacer\\w*|start\\w*|zawod(?:y|ow|ach)|maraton\\w*|polmaraton\\w*|dych[aey]|dyszk\\w*|piatk[aei]|piatke|km|kilometr\\w*|metr\\w*|temp[oa]\\w*|interwal\\w*|podbieg\\w*|tras\\w*|petl\\w*|stadion\\w*|biezni\\w*|teren\\w*|asfalt\\w*|las|lesie|lasu|park\\w*|but[yow]*|butach|skarpet\\w*|zegarek|zegark\\w*|strav\\w*|gps|profil\\w*|pakiet\\w*|medal\\w*|nagrod\\w*|numer\\w*|grup\\w*|klub\\w*|zapis\\w*|organizator\\w*|kolk\\w*|rekord\\w*|zyciowk\\w*|bawelni\\w*|'
  +'zrobi\\w*|robi\\w*|daj|dawaj|dasz|podaj|pokaz\\w*|poka[zc]|powiedz\\w*|powiedzial\\w*|mowi\\w*|mowil\\w*|pytam|pytal\\w*|pytani\\w*|zapyta\\w*|ustaw\\w*|przestaw\\w*|przesun\\w*|przeloz\\w*|zmien\\w*|zmian\\w*|dodaj|usun|skasuj|wpisz|popraw\\w*|skoryguj|wroc\\w*|wrocmy|wracaj\\w*|idziemy|lecimy|jade|jedziemy|wychodze|wyszedl\\w*|poszl\\w*|kupi\\w*|kupilem|kosztuje\\w*|cen[ay]|zniz\\w*|polec\\w*|polecasz|znasz|szukam|patrz\\w*|slucham|sluchac|czytam|pisze|pisalem|pisalam|przysla\\w*|puszczam|wywalam|zobacz\\w*|narysow\\w*|wymysl\\w*|napisz|nazywa\\w*|zaczyn\\w*|skonczy\\w*|zdaz\\w*|lubie|lubi|wole|podob\\w*|fajn\\w*|super|ekstra|swietn\\w*|dobry|dobre|dobrego|ladn\\w*|szybk\\w*|szybsz\\w*|wolniej\\w*|dlugi\\w*|krotk\\w*|now[ayeio]\\w*|star(?:y|e|a|ych|ego)|now[ae]|dokladn\\w*|podobn\\w*|'
  +'mam[aey]|tat[ay]|babci\\w*|dziad\\w*|zon[aeyo]|maz|meza|syn\\w*|cork\\w*|brat\\w*|siostr\\w*|koleg\\w*|kolezank\\w*|kumpel\\w*|sasiad\\w*|szef\\w*|tesciow\\w*|tesc\\w*|soltys\\w*|dzieci\\w*|wnucz\\w*|ludzi\\w*|ktos|dom|domu|prac[aey]|szkol\\w*|matur\\w*|egzamin\\w*|urodzin\\w*|wesel\\w*|kaw[aey]|kawal\\w*|piosenk\\w*|ksiazk\\w*|kryminal\\w*|film\\w*|serial\\w*|mem\\w*|reklam\\w*|radi\\w*|playlist\\w*|muzyk\\w*|audycj\\w*|napis\\w*|haslo|tekst\\w*|cytat\\w*|klasyk\\w*|suchar\\w*|telefon\\w*|telewizj\\w*|aplikacj\\w*|przycisk\\w*|autokorekt\\w*|literowk\\w*|pogod\\w*|deszcz\\w*|leje|zimno na dworze|autobus\\w*|pociag\\w*|samochod\\w*|zarty|zart\\w*|zartow\\w*|smiech\\w*|usmia\\w*|ile|ilu|czym|kim|czego|zawsze|nigdy na zawodach|ciagle|znowu|zamiast|poza|prostu|dlatego|poniewaz|reszta|kilka|pare|takie|taki|taka|takich|jakas|jakis|jakies|och|ach|ups|hm|okej|brawo|elegancko|szkoda|oczywiscie|naturalnie|koniec|poczatek|strona|stronie|strony|zdanie|zdania|slowo|slowa|litera|liter|okladk\\w*|rozdzial\\w*|wers\\w*|melodi\\w*|koncert\\w*|zespol\\w*|krzyzowk\\w*|zagadk\\w*|gazet\\w*|gra|grze|gram|kino|kinie|netflix\\w*|internet\\w*|stron[aie]|link\\w*|zdjeci\\w*|komputer\\w*|laptop\\w*|bateri\\w* w (?:telefonie|zegarku)|herbat\\w*|obiad\\w*|kolacj\\w*|sniadani\\w*|ciast\\w*|kuchni\\w*|sklep\\w*|zakup\\w*|zl|zlot\\w*|tysiaka|portfel|pieni\\w*|tani\\w*|drog[aieo]|drogi|ulic\\w*|miast\\w*|wies|wsi|wioska|pol[ae]|gor[aey]|jezior\\w*|rzek[aięi]\\w*|most\\w*|mlyn\\w*|kosciol\\w*|kosciola|dworzec|dworcu|kot\\w*|pies|psa|psem|psy|sow[aą]|nick\\w*|imie|imieniny|kocham|uwielbiam|kochany|zapomnial\\w*|pamietam|przypomn\\w*|zaczyna\\w*|zaczne|zacznie|zaczac|konczy\\w*|siad\\w*|siedz\\w*|ide|idziesz|idzie|szedl|szlam|szedlem|wychodzi\\w*|wyjsc\\w*|ubra\\w*|ubior\\w*|przebra\\w*|zostaw\\w*|zostal\\w*|kupuj\\w*|sprzeda\\w*|szukam|szuka|znalaz\\w*|spiewa\\w*|tancz\\w*|gada\\w*|dzwoni\\w*|przeczyta\\w*|dodal\\w*|zmotywuj|wytlumacz|wyjasnij|opowiedz|opowiada\\w*|cytuj\\w*|rozumiem|rozumiesz|biec|biegne|biegal\\w*|biega|biegaj\\w*|trenowac|trenuj\\w*|rozbiezk\\w*|przebiezk\\w*|rozgrzewk\\w*|rezygnuj\\w*|porann\\w*|wieczorn\\w*|poznawa\\w*|dogoni\\w*|czolowk\\w*|kurtk\\w*|dres\\w*|czapk\\w*|rekawicz\\w*|czworke|czworka|szostk\\w*|dziesiatk\\w*|setk\\w*|gorzej biegnie|jazdy|prawo|zda[lc]\\w*|studi\\w*|studenck\\w*|sesj\\w*|wakacj\\w*|urlop\\w*|zniwa|ogrod\\w*|remont\\w*|wiertar\\w*|stoi|stal|polowie|polowa|zamkn\\w*|otwar\\w*|dostal\\w*|dosta[cn]\\w*|ziom\\w*|kolezk\\w*|gosc\\w*|panie|pani|pan|panow\\w*|dziewczyn\\w*|chlopak\\w*|zonk[aiu]|nikt|wszyscy|kazdy|narzeka\\w*|czasu|czas|brakuje czasu|wesolo|radosc\\w*|ciesz\\w*'
)+')$')
function zwykle(t){
  if(dodatkowy(t)||PRZYZNANIE.test(t))return false
  const p=t.replace(CYTAT,c=>ZRODLO.test(t.replace(c,' '))?' ':c),bez=bezBrakow(p.replace(ZWROTY,' '))
  return bez!==t&&(bez.match(/[a-z0-9]+/g)??[]).every(w=>ZWYCZAJNE.test(w))
}
return {dodatkowy,zwykle,popraw}
})()
export const {dodatkowy,zwykle,popraw}=BEZ?{dodatkowy:()=>null,zwykle:()=>false,popraw:t=>t}:reguly
