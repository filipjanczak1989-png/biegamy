// Rozumienie języka (Wiesław Next, etap 7). Warstwa przed regułami: zamienia zdanie człowieka na zdanie, które reguły znają.
// Nie odpowiada i niczego nie czyta. Robi pięć rzeczy:
//   1. sprowadza tekst do postaci bez polskich znaków i wielkich liter (reguły i tak tak czytają),
//   2. zamienia język biegaczy i trenerów na słowa kanoniczne: tysiączki → interwały, życiówka → rekord, BC2 → bieg ciągły, 10k → 10 km,
//   3. poprawia literówki w słowach z dziedziny (jedna pomyłka w słowie od 5 liter, dwie od 9), nigdy w nazwach własnych,
//   4. odczytuje, o który dzień chodzi („wczorajsze”, „w sobotę”, „przedwczoraj”),
//   5. dzieli wiadomość z kilkoma pytaniami i rozpoznaje temat, gdy zdanie jest niepełne albo dwuznaczne.
// Wszystko jest deterministyczne i lokalne. Lista zamian jest jawna: nowe słowo to nowy wpis, nie nowa reguła odpowiedzi.
import {plaski} from './lokalne.mjs'

const przesun=(dzien,n)=>new Date(Date.parse(dzien+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)

// „24.12” i „24.12.2026” → „24 grudnia”, bo tak datę czytają reguły. Bez tego „Co mam 24.12?” dostawało plan na dziś.
// Bez roku miesiąc ma dwie cyfry: „9.5” w zdaniu o treningu to dystans. Po „o”, „w” i „do”, po słowie o wyniku i przed jednostką
// to godzina, czas, dystans albo tempo, więc liczba zostaje liczbą.
const MIESIACE=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','wrzesnia','pazdziernika','listopada','grudnia']
const Z_KROPKA=/(?<![\d.,:])(\d{1,2})\.(?:(\d{2})|(\d{1,2})\.(20\d{2}))(?![\d:]|[.,]\d| ?(?:km|k|m|kilomet\w*|min\w*|sek\w*|s|h|godz\w*|kg|zl)\b| ?[%\/])/g
const NIE_DATA=/\b(o|w|od|do|po|pod|nad|ponad|przed|ponizej|powyzej|kolo|okolo|to|godz|godzin\w*|czas\w*|wynik\w*|rekord\w*|zyciow\w*|zlam\w*)[.:]? $/,DO_DNIA=/\b(dni|tygodni\w*|zostal\w*|czasu) do $/
// Skróty dni: „w pt”, „na sob.”. Sam „pt” zostaje skrótem, bo bywa też „pod tytułem”.
const SKROTY={pon:'poniedzialek',wt:'wtorek',sr:'srode',czw:'czwartek',pt:'piatek',sob:'sobote',nd:'niedziele',niedz:'niedziele'},SKROT_DNIA=/\b(w|we|na|z|ze|od|do) (pon|wt|sr|czw|pt|sob|nd|niedz)\b\.?/g
const GODZINA_NA=/\b(zarezerw|rezerw|zapisz mnie|umow|zajec)/,INNY_DZIEN=/\bdzis|\bjutr|\bpojutrz|\bponiedzial|\bwtor|\bsrod|\bczwart|\bpiat(?=ek|ku|ki|kow)|\bsobot|\bniedziel|\b\d{1,2} (stycz|lut|mar|kwiet|maj|czerw|lip|sierp|wrzes|pazdz|listop|grud)/
const datySlownie=t=>t.replace(Z_KROPKA,(liczba,d,mm,m,rok,gdzie)=>{
  const przed=t.slice(0,gdzie),nr=Number(mm??m)
  if(NIE_DATA.test(przed)&&!DO_DNIA.test(przed)||/\btemp\w*:? $/.test(przed)&&d<13||/\bna $/.test(przed)&&GODZINA_NA.test(t)&&(INNY_DZIEN.test(t)||/\d\.\d/.test(przed)))return liczba
  return nr>=1&&nr<=12&&new Date(Date.UTC(rok??2028,nr-1,d)).getUTCDate()===Number(d)?Number(d)+' '+MIESIACE[nr-1]+(rok?' '+rok:''):liczba
})

// „Osiem kilometrów”, „dwadzieścia jeden km” i samo „osiem” po pytaniu o dystans. Tylko w prośbie o zmianę i w odpowiedzi, która jest samą liczbą:
// „ostatnie dwa kilometry były ciężkie” zostaje opisem biegu.
const JEDNOSCI=['jeden','dwa','trzy','cztery','piec','szesc','siedem','osiem','dziewiec'],NASCIE=['dziesiec','jedenascie','dwanascie','trzynascie','czternascie','pietnascie','szesnascie','siedemnascie','osiemnascie','dziewietnascie'],DZIESIATKI=['dwadziescia','trzydziesci','czterdziesci','piecdziesiat','szescdziesiat','siedemdziesiat','osiemdziesiat','dziewiecdziesiat']
const LICZBA='(?:(?:'+DZIESIATKI.join('|')+')(?: (?:'+JEDNOSCI.join('|')+'))?|'+[...NASCIE,...JEDNOSCI].join('|')+')',SAMA_LICZBA=new RegExp('^((?:(?:a|to|no|nie|jednak|moze|lepiej|niech|bedzie|do|na|o),? )*)('+LICZBA+')((?: (?:km|kilometr\\w*))?[.!?]*)$'),ILE_KM=new RegExp('\\b('+LICZBA+')(?= (?:km|kilometr\\w*)\\b)','g')
const PROSBA_O_KM=/\b(?:dodaj|dopisz|wpisz|zaplanuj|zlec|skroc|wydluz|zmien|zamien|ustaw|zmniejsz|zwieksz)\w*\b/
const wartosc=s=>String(s.split(' ').reduce((a,x)=>a+(JEDNOSCI.indexOf(x)+1||(NASCIE.includes(x)?NASCIE.indexOf(x)+10:(DZIESIATKI.indexOf(x)+2)*10)),0))
const liczbySlownie=t=>PROSBA_O_KM.test(t)?t.replace(ILE_KM,(_,s)=>wartosc(s)):t.replace(SAMA_LICZBA,(_,przed,s,po)=>przed+wartosc(s)+po)

// Język biegaczy i trenerów → słowa, które znają reguły. Kolejność ma znaczenie: dłuższe wyrażenia przed krótszymi.
export const ZAMIANY=Object.freeze([
  // Odczyty planu i objętości. Bez wprowadzania czasowników zapisu.
  [/\b(?:dzi s|dis|dzsi|dzisja|dzisaj)\b(?= (?:w planie|bieg|trening)|[.?!]*$)/g,'dzis'],
  [/\bco (?:teraz )?mam pobiec\b/g,'co mam w planie dzis'],
  [/\bklep(?:iemy|iesz|ie|ac|iesz dzisiaj)\b/g,'biegamy'],
  [/\b(?:ile (?:juz )?(?:mam )?w nogach|co (?:mi |nam )?wpadlo)\b(?=.*\b(?:tygodni|miesiac|sezon))/g,'ile kilometrow przebieglem'],
  [/\bile minut\b(?=.*\b(?:ostatn|poprzedn))/g,'ile czasu'],

  [/\b(\d{1,3}) ?k\b/g,'$1 km'],[/\b(\d{1,3}) ?(kilosow|kilosy|kilasow|kilasy|kilometrow|kilometry|kilometr|kaemow|kaemy)\b/g,'$1 km'],[/\bkilos\w*|\bkilas\w*|\bkaem\w*/g,'kilometry'],
  [/\btysiaczk\w*|\btysiace\b|\bkilometrowk\w*|\bdwusetk\w*|\bczterysetk\w*|\bpieciosetk\w*|\bosiemsetk\w*|\bsetk[ia]\b|\bpowtorki\b|\bpowtorek\b/g,'interwaly'],
  // Krótkie słowa z przestawioną albo zgubioną literą i skróty z klawiatury telefonu. Dłuższe poprawia słownik niżej.
  [/\bjtro\b|\bjuto\b|\bjutor\b|\bjurto\b/g,'jutro'],[/\bdzisj\b|\bdizs\b|\bdzsi\b/g,'dzis'],[/\btyg\b/g,'tygodniu'],[/\bmies\b/g,'miesiacu'],[/\btren\b/g,'trening'],
  // Żartobliwe nazwy treningu: „co tam dzisiaj za męczarnie”.
  [/\bmeczarni\w*|\bkatorg\w*|\btortur\w*|\bwycisk\w*/g,'trening'],
  [/\bakcent\w*|\bmocn\w+ jednostk\w+|\bjakosciow\w*/g,'interwaly'],
  [/\bzyciowk\w*|\bpersonal best\b|\bpb\b|\bpr\b|\bzyciowy wynik\b/g,'rekord'],
  [/\bpolowk\w*|\bpolmarat\b/g,'polmaraton'],[/\bmarat\b/g,'maraton'],[/\bdyszk\w*/g,'dycha'],
  [/\bpuls\w*|\bhr\b|\btetn[auo]m?\b/g,'tetno'],
  // „Trucht” jako nazwa treningu, nie jako przerwa w serii („200 m truchtu”) ani opis w notatce.
  [/\bowb ?1?\b|\bbc ?1\b|\brozbiegank\w*|\bluzik\w*|\bluzn\w+ bieg\w*|\btrucht\b|\btruchcik\b|\bspokojniak\w*|\beasy\b/g,'spokojny bieg'],
  [/\b(?:jaka (?:jest |to )?data|(?:podasz|podaj|powiedz|znasz|przypomnij|pokaz)(?: mi)? date) (?:(?:moj\w*|moich|moim|najblizsz\w*|nastepn\w*|kolejn\w*) )*(?:startu|startow|zawodow|wyscigu)\b/g,'kiedy mam start'],
  [/\bbc ?2\b|\bwb ?2\b|\btempowk\w*|\bprogow\w*|\btempo run\b/g,'bieg ciagly'],[/\bwb ?3\b/g,'interwaly'],[/\bprzebiezk\w*|\bstrides\b/g,'rytmy'],
  [/\bsila biegowa\b|\bgorki\b/g,'podbiegi'],[/\bbnp\b|\bnarastajac\w*/g,'progresja'],[/\blong ?run\b|\blongiem?\b|\bdlugie wybieganie\b|\bwybieganko\b/g,'dlugi bieg'],
  [/\bwyscig\w*/g,'start'],[/\bcoach\w*/g,'trener'],[/\bdyspozycj\w*/g,'forma'],
  [/\bile (natluklem|natluklam|nabilem|nabilam|wybiegalem|wybiegalam|nakrecilem|nakrecilam|wykrecilem|wykrecilam|przebieglem|przebieglam|zrobilem|zrobilam)\b/g,'ile kilometrow'],
  [/\bspani[ea]\b|\bwyspan\w*|\bspalo mi sie\b/g,'sen'],[/\bzarci[ea]\b|\bmicha\b|\bszam\w*/g,'jedzenie'],
  [/\bprzygotuj (mi )?pytania (do|dla) trener\w*/g,'co omowic z trenerem'],[/\b(co )?pokazal zegarek w nocy\b/g,'jak spalem'],[/\bpamietasz moje buty\b/g,'jakie mam buty'],
  [/\bsylwestr\w*|\bostatni\w* dzien\w* roku\b/g,'31 grudnia'],[/\bw nowy rok\b/g,'1 stycznia'],[/\b(w )?(swieto )?trzech kroli\b/g,'6 stycznia'],[/\bpierwsz\w* dzien swiat\b/g,'25 grudnia'],[/\bdrugi\w* dzien swiat\b/g,'26 grudnia'],[/\bdzien po jutrzejszym( treningu| biegu)?\b/g,'pojutrze'],
  [/\btrzy kwadranse\b/g,'45 min'],[/\bpol godziny\b/g,'30 min'],[/\bpiec km\b|\bpiec kilometrow\b/g,'5 km'],[/\bdziesiec km\b|\bdziesiec kilometrow\b/g,'10 km'],
  [/\bscigank\w*/g,'start'],[/\brekort\w*/g,'rekord'],[/\btesb\b|\btbs\b/g,'tsb'],[/\bstartow(ki|ek|kach|kami)\b/g,'buty'],[/\brozkladzie\b/g,'planie'],[/\broznic\w* miedzy planem a\b.*|\bplan kontra wykonanie\b|\bile (\w+ )?(trening\w*|jednost\w*|bieg\w*) z planu\b.*|\bjak (mi |nam |jej |jemu |mu )?(idzie|leci) (ten |moj |nasz )?plan\b(?! na)/g,'realizacja planu w tym tygodniu'],
  [/(?<!\bpo )\bile (?:kilometrow |km )?(?:(?:dzis|dzisiaj) )?(?:mam|musze|trzeba|powinienem|powinnam) (?:(?:dzis|dzisiaj) )?(?:przebiec|pobiec|biec|zrobic|nabiegac)\b(?: (?:dzis|dzisiaj)\b)?(?! (?:jutr|pojutrz|w |we |na |za |zeby|do ))/g,'co mam w planie dzis'],[/\bkto (?:zalegl|zalega|ma zaleglosci)\b/g,'kto opuscil trening'],[/\bco (?:powinienem|powinnam|mam|warto) (?:dzis )?sprawdzic (?:najpierw|jako pierwsze)\b/g,'kto wymaga uwagi'],
  [/\bile (?:mi )?(?:zajmie|zajalby|zajmuje)(?: mi)? (?=\d|polmaraton|maraton|dych)/g,'jaki czas na '],
  [/\bobjetosc\w*/g,'kilometraz'],[/\bprzetrenow\w*/g,'za duzo']
])

// Słowa z dziedziny, do których poprawiamy literówki. Tylko pełne słowa, które reguły rozpoznają po rdzeniu.
// Na liście są rzeczowniki sportowe, dni i kilka czasowników próśb. Zwykłych czasowników tu nie ma: „opowiedz” to nie literówka w „odpowiedz”.
const SLOWNIK=['trening','treningi','treningu','bieg','biegu','interwaly','rytmy','podbiegi','rozbieganie','wybieganie','progresja','fartlek','regeneracja','tempo','tetno','kadencja',
  'forma','rekord','rekordy','start','starty','zawody','maraton','polmaraton','plan','planie','tydzien','tygodniu','miesiac','miesiacu','kilometry','kilometrow','kilometraz','dzisiaj','jutro',
  'wczoraj','pojutrze','przedwczoraj','poniedzialek','wtorek','sroda','czwartek','piatek','sobota','niedziela','poprzedni','poprzednimi','ostatni','ostatnie','nastepny','przyszly','dlaczego',
  'postepy','porownaj','porownaniu','odcinki','powtorzenia','serie','raport','podsumowanie','podcast','scenariusz','zawodnik','zawodnicy','zawodnikow','zajecia',
  'stanowiska','dodaj','przesun','ustaw','zapisz','notatke','regularnosc','najlepiej','najdluzszy','spokojny','dlugi','ciagly','zmeczony','przygotowanie','prognoza','jedzenie','kalorie',
  'trener','trenerem','realizacja','wykonanie','grafik','sprzet','urzadzenia','formie','rekordzie','starcie',
  'omowic','tygodnia','miesiaca','planu','startu','ostatnio','najblizszy','najblizsze','sezon','historia','cel','celu']
const RDZENIE=['trening','bieg','interwal','rytm','podbieg','rozbiegan','wybiegan','progresj','fartlek','regenerac','temp','tetn','kadenc','form','rekord','start','zawod','maraton','plan',
  'tydzien','tygodn','miesiac','kilomet','dzis','jutr','wczoraj','poniedzial','wtor','srod','czwart','piat','sobot','niedziel','poprzedni','ostatni','nastepn','przyszl','dlaczego','postep',
  'porown','odcin','powtorz','seri','raport','podsumow','podcast','scenariusz','zawodni','uwag','odpowied','zajec','miejsc','stanowisk','dodaj','przesun','ustaw','zapisz','notatk','regularn',
  'spokojn','dlug','ciagl','zmecz','przygotow','prognoz','jedzen','kalori','trener','realizac','wykona','zmien','czeka','wymaga','trenuj','grafik','sprzet','urzadzen','omow','sezon','histori']
const ZNANE=new Set(SLOWNIK)
// Zwykłe słowa, które od słowa z dziedziny różni brak albo nadmiar jednej litery. Ich nie ruszamy.
const ZWYKLE=new Set(['stary','stara','stare','starym','starego','serio','forum','karta','kolej','sroda','jutra','plany','celem','zapis','zapisy','trend','trendy','forsa','portal','formy'])
// Do tych słów nie poprawiamy: polecenia i czasowniki. Pomyłka w poleceniu ma skończyć się pytaniem, a nie zgadniętym zapisem.
const NIE_CEL=new Set(['dodaj','przesun','ustaw','zapisz','notatke','omowic','wykonanie','ostatnio','najlepiej'])

// Rodzaj pomyłki między słowem a wzorcem. Rozpoznajemy tylko to, co robi palec na klawiaturze:
// przestawione sąsiednie litery („satrt”), brak litery („ostani”), litera za dużo („treening”), a w długim słowie dwa przestawienia
// albo jedna podmieniona litera. W krótkim słowie podmiana litery to zwykle inne słowo („drugi” i „długi”, „firma” i „forma”,
// „robota” i „sobota”), więc jej nie poprawiamy.
export function pomylka(slowo,wzor){
  if(slowo===wzor)return null
  if(slowo.length===wzor.length){
    const rozne=[...slowo].flatMap((z,i)=>z===wzor[i]?[]:[i])
    const para=(a,b)=>b===a+1&&slowo[a]===wzor[b]&&slowo[b]===wzor[a]
    if(rozne.length===2&&para(rozne[0],rozne[1]))return 'przestawienie'
    if(rozne.length===4&&slowo.length>=9&&para(rozne[0],rozne[1])&&para(rozne[2],rozne[3]))return 'dwa-przestawienia'
    if(rozne.length===1&&slowo.length>=9)return 'podmiana'
    return null
  }
  const [dl,kr]=slowo.length>wzor.length?[slowo,wzor]:[wzor,slowo]
  if(dl.length-kr.length!==1)return null
  for(let i=0;i<dl.length;i++)if(dl.slice(0,i)+dl.slice(i+1)===kr)return dl===wzor?'brak-litery':'litera-za-duzo'
  return null
}
// Poprawka literówki: tylko słowo, które nie zawiera żadnego znanego rdzenia, i tylko wtedy, gdy pasuje jedno słowo ze słownika.
function popraw(slowo){
  if(slowo.length<5||ZNANE.has(slowo)||ZWYKLE.has(slowo)||/\d/.test(slowo)||RDZENIE.some(r=>slowo.includes(r)))return slowo
  const pasuja=SLOWNIK.filter(s=>s.length>=5&&!NIE_CEL.has(s)&&pomylka(slowo,s))
  return pasuja.length===1?pasuja[0]:slowo
}

// Zdanie człowieka → zdanie kanoniczne. Nazwy własne (słowo pisane wielką literą w środku zdania) zostają nietknięte.
export function normalizuj(tekst){
  const oryginal=String(tekst).trim(),wlasne=new Set()
  oryginal.split(/\s+/).forEach((s,i,l)=>{if(i>0&&/^\p{Lu}\p{Ll}/u.test(s)&&!/[.?!]$/.test(l[i-1]))wlasne.add(plaski(s).replace(/[^a-z0-9]/g,''))})
  // Wigilia bywa pisana wielką literą, a nie jest niczyim imieniem.
  let t=liczbySlownie(datySlownie(plaski(oryginal).replace(/\bwigili\w*/g,'24 grudnia').replace(/[„”"]/g,' ').replace(/\s+/g,' '))).replace(SKROT_DNIA,(_,przed,dzien)=>przed+' '+SKROTY[dzien])
  const poprawki=[]
  t=t.split(' ').map(s=>{
    const [,przed,srodek,po]=s.match(/^([^a-z0-9]*)(.*?)([^a-z0-9]*)$/)
    if(!srodek||wlasne.has(srodek))return s
    const p=popraw(srodek)
    if(p!==srodek)poprawki.push({z:srodek,na:p})
    return przed+p+po
  }).join(' ')
  for(const [wzor,na] of ZAMIANY)t=t.replace(wzor,(...m)=>{
    const wynik=na.replace(/\$(\d)/g,(_,n)=>m[Number(n)]??'')
    if(wlasne.has(m[0]))return m[0]
    if(wynik!==m[0])poprawki.push({z:m[0],na:wynik})
    return wynik
  })
  return {oryginal,kanon:t.replace(/\bkilometrow kilometr\w*/g,'kilometrow').replace(/\s+/g,' ').trim(),poprawki}
}

// To samo zdanie znaczy co innego u trenera i na recepcji. „Ile osób dziś trenuje?” mówiło trenerowi o jego zajęciach w klubie.
const WEDLUG_ROLI={
  trener:[[/\bile osob (?:dzis |dzisiaj )?trenuje\b/,'kto dzis trenuje'],[/\b(kto|ktos|ktorzy)\b(.*)\bprzemecz/,'$1$2zmecz']],
  recepcjonista:[[/^\W*co (?:tam |mamy |sie dzieje )?(?:dzis|dzisiaj)\b(?=\W*$)/,'podsumuj dzien'],[/\bczy wszystko (?:dziala|gra)\b/,'urzadzenia online'],[/\bco (?:sie )?(?:zepsul\w*|jest zepsute)\b/,'jakie sa usterki']]
}
export const poRoli=(kanon,rola)=>(WEDLUG_ROLI[rola]??[]).reduce((t,[wzor,na])=>t.replace(wzor,na),kanon)

// Wstęp i dopisek nie są treścią: „Hejka, tak na szybko, kiedy są moje zawody?”, „kiedy mam start, krótko proszę”. Odcinamy tylko całe człony z tej
// listy i tylko wtedy, gdy zostaje zdanie. „Krótko, bez lania wody” to dalej prośba o styl. Prośba o krótką odpowiedź zostaje jako znacznik.
const KROTKO='(?:(?:tylko |ale |i )?(?:krotko(?: i na temat| i konkretnie)?|konkretnie|zwiezle|w skrocie|najkrocej|jednym zdaniem|bez lania wody)(?: prosze)?|prosze krotko|odpowiedz krotko)'
const NIC='(?:(?:no )?(?:hej\\w*|czesc|siem\\w*|elo|ej|witaj|yo|dzien dobry|dobry wieczor)(?: (?:trenerze|stary|szefie|wies\\w+|wiech\\w+))?|trenerze|szefie|stary|sluchaj(?: no)?|(?:a )?wiesz co|powiedz(?: mi)?|(?:no )?dobra|ok|okej|no|no to|no to lecimy|(?:mam )?(?:chwilke|(?:jedno |szybkie |male )?pytanie)|(?:tak )?na szybko|szybko|bo (?:sie gubie|nie pamietam|zapomnial[ae]m)|zanim (?:wyjde|pobiegne|zaczne)|zerknij(?: dla mnie)?|(?:tak )?jak dla (?:laika|poczatkujac\\w+)|(?:powiedz )?wprost|(?:tak )?po ludzku|prosze)'
const CZLON=new RegExp('^(?:'+KROTKO+'|'+NIC+')$'),O_SKROT=new RegExp('^'+KROTKO+'$')
export function bezWstepu(tekst){
  const czlony=String(tekst).trim().split(/,\s+/),czysty=c=>plaski(c).replace(/[.!?…\s]+$/,'').trim()
  let od=0,koniec=czlony.length
  while(od<koniec&&CZLON.test(czysty(czlony[od])))od++
  while(koniec>od&&CZLON.test(czysty(czlony[koniec-1])))koniec--
  const reszta=czlony.slice(od,koniec).join(', ')
  if(czysty(reszta).split(' ').length<2)return {tekst:String(tekst),krotko:false}
  const odciete=[...czlony.slice(0,od),...czlony.slice(koniec)]
  return {tekst:odciete.length?reszta+(/\?\s*$/.test(tekst)&&!/\?\s*$/.test(reszta)?'?':''):String(tekst),krotko:odciete.some(c=>O_SKROT.test(czysty(c)))}
}

// „Co mam jutro? Tylko niczego nie zmieniaj.”: zastrzeżenie nie jest tematem pytania, a zmiana i tak czeka na człowieka. Odpowiadamy na pytanie.
// Przy prośbie o zmianę zdanie zostaje całe i czytają je reguły propozycji.
const ZASTRZEZENIE=/[,;.\s]*\b(?:(?:ale|tylko|i|a|proszę|na razie),? )*(?:nic |niczego )?nie (?:zmieniaj|ruszaj|zapisuj|przestawiaj|przesuwaj)(?: mi)?(?: teraz| jeszcze| na razie)?(?: nic| niczego| planu| tego)?\b[,;.\s]*(?:(?:tylko|ale|a) )?/i
export function bezZastrzezenia(tekst){
  const reszta=String(tekst).replace(ZASTRZEZENIE,' ').trim(),t=plaski(reszta)
  return reszta!==String(tekst).trim()&&/\b(co|ile|kiedy|jak\w*|czy|ktor\w*|pokaz|powiedz|podaj|podsumuj|sprawdz)\b/.test(t)&&!/\b(przesu|przenies|zamien|skroc|wydluz|dodaj|usun|ustaw|zmien)/.test(t)?reszta:tekst
}

// O który dzień chodzi. Tylko dni minione i dzisiejszy: o przyszłość pytają reguły planu, które mają własne daty.
const DNI=[['niedziel',0],['poniedzial',1],['wtor',2],['wtork',2],['srod',3],['czwart',4],['piat(?=ek|ku|ki|kow)',5],['sobot',6]]
const MINIONE=/\b(byl|mial|robil|zrobil|pobieg|biegal|biegl|wykonal|trenowal|poszl|poszedl|wygladal|wypadl|minion|ubiegl|zeszl|ostatni)\w*/
export function dzienZTekstu(kanon,dzis){
  if(/\bprzedwczoraj/.test(kanon))return {dzien:przesun(dzis,-2),slowo:'przedwczoraj'}
  if(/\bwczoraj/.test(kanon))return {dzien:przesun(dzis,-1),slowo:'wczoraj'}
  if(/\bdzis\b|\bdzisiaj\b|\bdzisiejsz/.test(kanon))return {dzien:dzis,slowo:'dziś'}
  const d=DNI.find(([r])=>new RegExp('\\b'+r).test(kanon))
  // Przymiotnik („sobotnie interwały”, „wtorkowy bieg”) albo czas przeszły wskazują dzień miniony. „W sobotę” bez tego to pytanie o plan.
  if(d&&(MINIONE.test(kanon)||new RegExp('\\b'+d[0]+'(ni|kow|ow)\\w*').test(kanon))){
    const teraz=new Date(dzis+'T12:00:00Z').getUTCDay()
    return {dzien:przesun(dzis,-((teraz-d[1]+7)%7||7)),slowo:'ostatni taki dzień'}
  }
  return null
}

// Kilka pytań w jednej wiadomości. Dzielimy tylko na znakach zapytania i na spójnikach, po których stoi słowo pytające. Najwyżej trzy.
// Kropka nie dzieli: zdania oznajmujące to jeden wywód, który ma trafić do reguł albo do modelu w całości.
const PYTAJNE='jak|jaka|jaki|jakie|jakim|co|kiedy|ile|czy|ktore|ktory|ktora|dlaczego|czemu|gdzie|kto|ilu'
export function podziel(kanon){
  // „Co poszło dobrze, a co źle?” to jedno pytanie o jeden trening.
  const czesci=kanon.split(/\?+/).flatMap(c=>c.split(new RegExp('\\s+(?:i|oraz|a takze|a tez|no i|a)\\s+(?=(?:'+PYTAJNE+')\\b)(?!co (?:zle|slab|gorzej|nie\\b|do poprawy))'))).map(c=>c.trim().replace(/^[,\s]+|[,\s]+$/g,'')).filter(c=>c.length>1&&/[a-z]{2}/.test(c)&&!/^(no|a|to|ok|okej|dobra|dobrze|i|ale|hej|no to|no dobra)$/.test(c))
  return czesci.length>1?czesci.slice(0,3):[czesci[0]??(kanon.replace(/\?+\s*$/,'').trim()||kanon)]
}

// Tematy: o czym człowiek może mówić. slowa: rdzenie z wagą. pytanie: zdanie, na które reguły odpowiadają na pewno.
// nazwa: jak Wiesław nazywa temat, gdy dopytuje. Kolejność nie ma znaczenia, liczy się suma wag.
export const TEMATY=Object.freeze({
  'interwaly':{nazwa:'interwały',pytanie:'ktore interwaly wykonalem najlepiej',slowa:{interwal:3,odcink:2,powtorz:2,seri:1,rytm:2}},
  'ostatni-trening':{nazwa:'ostatni trening',pytanie:'jak wygladal ostatni trening',slowa:{poszlo:3,poszedl:3,poszla:3,wypadl:2,ostatni:1,trening:1,bieg:1,wygladal:2,poszl:2,wypadl:2,wyszl:1}},
  'plan-dnia':{nazwa:'plan na dziś',pytanie:'co mam dzis w planie',slowa:{plan:2,'co mam':2,dzis:1,jutro:1,zrobic:1,trening:1}},
  'forma':{nazwa:'forma',pytanie:'jak wyglada moja forma',slowa:{form:3,ctl:3,tsb:3,atl:3,gotow:2,prognoz:2,szans:2}},
  'postepy':{nazwa:'postępy',pytanie:'czy robie postepy w porownaniu z poprzednim miesiacem',slowa:{postep:3,lepiej:1,poprawi:2,rozwijam:2,progres:2}},
  'kilometraz':{nazwa:'kilometraż',pytanie:'czy zwiekszam kilometraz zbyt szybko',slowa:{kilometraz:3,'za duzo':2,'za szybko':2,przyrost:2,zwieksz:2}},
  'kilometry':{nazwa:'kilometry z tygodnia',pytanie:'ile kilometrow w tym tygodniu',slowa:{'ile kilometrow':3,kilometry:2,km:1,tygodni:1,tydzien:1}},
  'start':{nazwa:'najbliższy start',pytanie:'kiedy mam start',slowa:{start:3,zawod:2,maraton:2,dych:2,polmaraton:2}},
  'rekordy':{nazwa:'rekordy',pytanie:'jakie mam rekordy',slowa:{rekord:3,najszybci:2,najlepszy:1}},
  'regeneracja':{nazwa:'sen i regeneracja',pytanie:'jak spalem',slowa:{sen:3,snu:3,spalem:3,spalam:3,hrv:3,regenerac:3,wypocz:2}},
  'zywienie':{nazwa:'jedzenie',pytanie:'co dzis jadlem',slowa:{jedzen:3,jadl:3,kalori:3,kcal:3,posil:2}},
  'realizacja':{nazwa:'realizacja planu',pytanie:'jak wyglada realizacja planu w tym tygodniu',slowa:{realizac:3,wykonani:2,'ile z planu':3,opusci:2}},
  'regularnosc':{nazwa:'regularność',pytanie:'jak z moja regularnoscia',slowa:{regularn:3,systematy:3,'jak czesto':3}},
  'tempo':{nazwa:'tempo',pytanie:'jakie mam tempo',slowa:{tempo:3,kadenc:3,moc:1}},
  'trener':{nazwa:'rozmowa z trenerem',pytanie:'co powinienem omowic z trenerem',slowa:{omowi:3,'z trenerem':3,trenerowi:2}},
  'cel':{nazwa:'cel tygodnia',pytanie:'jaki mam cel tygodnia',slowa:{cel:3,celu:3,cele:2}}
})
// Krótkie słowa (do trzech liter) liczą się tylko jako całe: „sen” to nie „sens”, „cel” to nie „celnik”.
// Punkty tematów dla zdania. Zwraca listę od najmocniejszego: [{temat,punkty}].
export function tematy(kanon){
  return Object.entries(TEMATY).map(([temat,t])=>({temat,punkty:Object.entries(t.slowa).reduce((a,[s,w])=>a+(new RegExp('\\b'+s+(s.length<=3?'\\b':'')).test(kanon)?w:0),0)})).filter(x=>x.punkty>0).sort((a,b)=>b.punkty-a.punkty)
}
// Zdanie niepełne: krótkie i bez własnego tematu albo zaczynające się od „a”, „to”, „no a”, „i”. Takie zdanie dziedziczy temat rozmowy.
export const niepelne=kanon=>{
  const slowa=kanon.split(' ').filter(Boolean)
  return slowa.length<=6&&(/^(a|to|no a|no to|i|ale|oraz)\b/.test(kanon)||!tematy(kanon).some(x=>x.punkty>=2))
}
