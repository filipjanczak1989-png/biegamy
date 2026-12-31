// Głos Wiesława: doświadczony trener, który mówi konkretnie, czasem się uśmiechnie i umie powiedzieć „nie wiem”.
// Charakter nie zmienia treści. Fakty, hipotezy i rekomendacje powstają gdzie indziej; tutaj są tylko: powitanie zależne od pory dnia,
// odprawa na dzień dobry (same liczby i nazwy, które pytający i tak widzi na ekranie) oraz puenta, czyli jedno zdanie na koniec.
// Puenta jest osobnym polem odpowiedzi, żeby nikt nie pomylił żartu z danymi. Nie pojawia się przy zdrowiu, zmęczeniu, bólu,
// opuszczonych treningach ani wtedy, gdy Wiesław czegoś nie wie. Wybór wariantu jest stały dla danego dnia i osoby, nie losowy.
import {IMIE,ODMIANA} from './tozsamosc.mjs'
import {createHash} from 'node:crypto'
import {alarm,bezPrzenosni,bezZaprzeczen,oCiele,oSlowie,pisownia} from './alarmy.mjs'
import {oObjaw} from './odzew.mjs'
import {stanNagly,sprawaZdrowotna} from './zagrozenia.mjs'
import {plaski,km,dni,robi,naDzien} from './lokalne.mjs'
import {opisWpisu} from './tempo.mjs'

const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
const wymien=(l,max=4)=>l.slice(0,max).join(', ')+(l.length>max?' i jeszcze '+(l.length-max):'')
export const pora=godzina=>godzina<5?'noc':godzina<11?'rano':godzina<18?'dzien':'wieczor'
export const powitanie=godzina=>({rano:'Dzień dobry!',dzien:'Cześć!',wieczor:'Dobry wieczór!',noc:'Nie śpisz? Ja też nie.'})[pora(godzina)]

// Kiedy wolno się uśmiechnąć: wzór na treść odpowiedzi i warianty. Kolejność ma znaczenie, pierwsza pasująca reguła wygrywa.
const PUENTY=[
  [/Rekord z tego miesiąca/,['Rekord cieszy. Tylko nie mów, że to zasługa nowych butów.','Taki wynik sam się nie zrobił. Zrobiły go te wszystkie nudne, spokojne kilometry.']],
  [/Wszystko w zakresie i równo/,['Równo jak metronom. Trenerowi możesz powiedzieć, że było ciężko.','Tak wygląda seria, którą pokazuje się innym.']],
  [/Żaden tydzień nie jest pusty/,['Tak się buduje formę: nudno i skutecznie.','Regularność nie wygląda efektownie. Wyniki z niej już tak.']],
  [/^Dziś nie masz treningu w planie\.$/,['Wolne. Regeneracja to też trening, tylko wygodniejszy.','Dzień bez biegania. Nogi powiedzą dziękuję.']],
  [/Koniec był szybszy niż początek/,['Zapas na końcu to dobra wiadomość. Zapas na początku byłby jeszcze lepszą.']],
  [/Nikt z zespołu nie wymaga dziś uwagi|Nikt nie wymaga dziś szczególnej uwagi/,['Spokojny dzień. Korzystaj, bo rzadko się zdarza.','Cisza w sygnałach. Podejrzane, ale przyjemne.']]
]
// Tematy, przy których Wiesław nie żartuje.
const POWAGA=/zmęczeni|przeciąż|krócej|hrv|tętno|ocena zdrowia|lekarz|niewykonan|przerw|nie wiem|nie mam |za mało|wstrzymana|ból|bol[ąi]/i
// Czy odpowiedź jest poważna: wtedy osobowość nie dodaje ani żartu, ani wstępu.
export const powazna=wynik=>!wynik?.tresc||wynik.zdrowie===true||wynik.zrodlo!=='lokalna'||POWAGA.test(wynik.tresc)
// Sytuacje, które da się rozpoznać z gotowej odpowiedzi starszych reguł (nowe reguły wystawiają sygnały same).
export const SYGNALY_Z_TRESCI=[[/Rekord z tego miesiąca/,'rekord'],[/Wszystko w zakresie i równo/,'seria-w-zakresie'],[/Żaden tydzień nie jest pusty/,'blok-budowania'],[/^Dziś nie masz treningu w planie\.$/,'wolne'],
  [/Koniec był szybszy niż początek/,'ujemny-split'],[/Nikt z zespołu nie wymaga dziś uwagi|Nikt nie wymaga dziś szczególnej uwagi/,'spokoj-w-zespole']]
export function puenta(wynik,ziarno){
  if(!wynik?.tresc||wynik.zdrowie||wynik.zrodlo!=='lokalna'||POWAGA.test(wynik.tresc))return null
  for(const [wzor,warianty] of PUENTY)if(wzor.test(wynik.tresc))return warianty[createHash('sha256').update(String(ziarno)).digest()[0]%warianty.length]
  return null
}

// Odprawa: co dziś ważne, zanim człowiek o cokolwiek zapyta. Tylko z odczytów osobowości. Brak odczytu to brak zdania, nie domysł.
export function odprawa(osobowosc,ktx,{godzina,propozycji=0}){
  const czesci=[],F=tekst=>czesci.push({rodzaj:'fakt',tekst}),R=tekst=>czesci.push({rodzaj:'rekomendacja',tekst})
  if(osobowosc==='trener'){
    const p=ktx['poranny-przeglad'],z=ktx['zalegle-odpowiedzi']
    if(!p)return null
    if(!p.osob){
      F('Nie masz jeszcze zawodników w zespole.')
    }else{
      // Kto nie dał zgody na plan i treningi, nie jest kimś, kto dziś odpoczywa. Mówimy, ilu osób nie widać.
      const dzis=new Set(p.planDzis.map(a=>a.id)).size,bez=p.bezWgladu??0,widze=p.osob-bez
      if(widze)F(dzis?'Dziś '+robi(dzis,'trenuje','trenują')+' '+dzis+' z '+ile(widze,'zawodnika','zawodników','zawodników')+'.':'Dziś nikt z '+ile(widze,'zawodnika','zawodników','zawodników')+' nie ma treningu w planie.')
      if(bez)F('Bez pełnej zgody '+robi(bez,'jest','są')+' '+ile(bez,'osoba','osoby','osób')+', więc o '+(bez===1?'jej':'ich')+' dzisiejszym planie nic nie powiem.')
      F(p.uwaga.length?'Uwagi '+robi(p.uwaga.length,'wymaga','wymagają')+' '+ile(p.uwaga.length,'osoba','osoby','osób')+': '+wymien(p.uwaga.map(a=>a.nazwa+' ('+a.sygnaly.join(', ')+')'))+'.':'Nikt nie wymaga dziś szczególnej uwagi.')
      const otwarte=[...new Map(p.planWczoraj.filter(a=>a.stan==='brak danych').map(a=>[a.id,a.nazwa])).values()]
      if(otwarte.length)F('Wczorajszy trening bez rozliczenia: '+wymien(otwarte)+'.')
      if(p.starty.length)F('Najbliższe starty: '+wymien(p.starty.map(a=>a.nazwa+' ('+a.start+', '+a.dzien+')'),3)+'.')
    }
    if(z?.osoby.length)F('Na Twoją odpowiedź '+robi(z.osoby.length,'czeka','czekają')+' '+ile(z.osoby.length,'osoba','osoby','osób')+': '+wymien(z.osoby.map(a=>a.nazwa))+'.')
    if(propozycji)F('Do Twojej decyzji '+(propozycji===1?'czeka 1 propozycja':'czekają '+ile(propozycji,'propozycja','propozycje','propozycji'))+'.')
    if(p.uwaga.length)R('Zacznij od pierwszej osoby z listy. Szczegóły sygnałów są w Zespole.')
  }else if(osobowosc==='asystent'){
    const p=ktx['plan-tygodnia'],s=ktx['starty'],t=ktx['ostatnie-treningi'],c=ktx['cel-tygodnia']
    if(!p&&!s&&!t)return null
    if(p){
      const dzis=p.jednostki.filter(j=>j.data===p.dzis&&j.stan!=='odpoczynek'),zrobione=dzis.length>0&&dzis.every(j=>j.stan==='wykonany'),czesc=zrobione&&dzis.some(j=>j.metry>0&&j.wykonano?.metry>0&&j.wykonano.metry<=.7*j.metry)
      F(dzis.length?(czesc?'Dziś z planu zrobione częściowo: ':zrobione?'Dziś plan jest już zrobiony: ':'Dziś w planie: ')+dzis.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.':'Dziś nie masz treningu w planie.')
    }
    if(t?.tydzienOd&&t.bieg.ile)F('W tym tygodniu masz już '+km(t.bieg.metry??0)+(c?.metry?' z '+km(c.metry)+' celu.':'.'))
    const start=s?.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    if(start){
      const zostalo=dni(s.dzis,start.dzien)
      F(zostalo?'Do startu „'+start.nazwa+'” '+(zostalo===1?'został 1 dzień':'zostało '+ile(zostalo,'dzień','dni','dni'))+'.':'Dziś start: „'+start.nazwa+'”.')
    }
    if(propozycji)F('Na Twoją decyzję '+(propozycji===1?'czeka 1 propozycja':'czekają '+ile(propozycji,'propozycja','propozycje','propozycji'))+'.')
  }else return null
  if(!czesci.length)return null
  return {tresc:powitanie(godzina)+' '+czesci.map(c=>c.tekst).join(' '),czesci,powitanie:powitanie(godzina)}
}

// Gdy Wiesław nie wie, mówi to i podpowiada, o co można go zapytać. Nie zgaduje.
export const NIE_WIEM=Object.freeze({
  asystent:'Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach.',
  trener:'Tego nie ma w danych, do których masz dziś dostęp. Zapytaj, kto wymaga uwagi, kto dziś trenuje albo kto czeka na odpowiedź.',
  recepcjonista:'Tego nie widzę w grafiku ani na liście urządzeń. Znam zajęcia, wolne miejsca, stanowiska i sprzęt. Klienci, karnety, dyżury i usterki są w Studio OS.'
})

// Ból, uraz i nagłe objawy. Wiesław ich nie ocenia i nie szuka przyczyny: odkłada rozmowę o planie i odsyła do ludzi. Pytanie nie trafia do pamięci.
// Cztery stopnie, od najpilniejszego: 112 od razu, przerwanie wysiłku od razu, uraz, ból. Drugi stopień nie zależy od bólu i nazywa objaw,
// żeby nikt nie musiał zgadywać, czy rada dotyczy jego (ustalenie GC-07 z niezależnego odbioru).
// Klatka, serce, oddech, przytomność, niedowład, obrzęk i krew: alarmy.mjs, ze znaczenia. Tu zostają zwroty, które mają jedną postać.
const NAGLE=new RegExp(['zaslabl','zaslabn','zemdl','omdl','\\bmdlej','\\b(s|u)?trac\\w* (przytomn|swiadomos)','\\bnieprzytomn','\\bodplywam\\b','kolacz\\w* (mi )?serc','\\bserce (mi )?(kolacze|wali|kluje|boli|przeskakuje|nierowno)',
  '\\bbelkocz','\\b(klopot|problem)\\w* z mow','\\bnie mo(ge|ze) (nic )?(mowic|powiedziec)','\\bdretwi\\w* (mi |mu |jej )?(\\w+ )?(twarz|jezyk|usta|pol ciala|polowa)','\\bopad\\w* (mi |mu |jej )?kacik',
  '\\bnajsilniejszy bol glowy','\\bnagly,? (silny )?bol glowy','\\budar\\w* (ciepln|sloneczn)','\\bnagle (nie widze|przestal\\w* widziec)'].join('|'))
const OBJAWY=[
  [/\bzawrot(y|ow|om|ami|ach)?\b( glowy)?|\bkrec\w* (mi |mu |jej )?sie w glowie|\bzakrecil\w* (mi |mu |jej )?sie w glowie|\bw glowie (mi |mu |jej )?sie (kreci|krecilo|zakrecilo)|\btrac\w* rownowag|\bzatacza/,'zawroty głowy'],
  [/\bmroczki\b|\b(ciemn|czarn)\w* (mi |mu |jej )?((sie )?(robi|zrobilo) )?(sie )?przed oczami|\bpociemnial\w*|\brobi\w* (mi |mu |jej )?sie (ciemno|czarno)|\bzrobilo (mi |mu |jej )?sie (ciemno|czarno)/,'mroczki przed oczami'],
  [/\bwidz\w* podwojnie|\b(rozmaz|zamaz)\w* (mi sie )?obraz|\bzaburzeni\w* widzenia/,'zaburzenia widzenia'],
  [/\bslabo (mi|mu|jej)\b(?! (posz|idzie|szlo|wysz|wychodzi|sie bieg|bieg))|\b(robi|zrobilo) (mi |mu |jej )?sie (bardzo |nagle )?slabo\b|\bnagle osla/,'nagłe osłabienie'],
  [/\bmdli (mnie|go|ja)\b|\bnudnosci\w*|\bzbiera (mi|mu|jej) sie na wymioty|\bniedobrze (mi|mu|jej)\b/,'nudności']
]
const URAZ=/\b(kontuzj\w*|uraz|urazu|urazem|spuchl\w*|spuchnie\w*|opuchl\w*|naderwa\w*|naciagna\w*|naciagnie\w*|skrecil\w*|skrecon\w*|dretwi\w*|ugryzl\w*|pogryzl\w*|ugryzion\w*|pogryzion\w*|uzadlil\w*)\b/
// „Kolega nie oddycha” to 112. Koszulka i buty też „nie oddychają”, ale to nie ludzie.
const NIE_ODDYCHA=t=>/\bnie oddycha\b/.test(t)&&!/\b(koszul|kurt|mater|but|skarp|tkan|bluz|czap|lask|plec|szkl)/.test(t)
// Uraz nazwany zdarzeniem: „coś strzeliło w kolanie”, „skręciłam kostkę”, „nie mogę stanąć na nodze”.
const CIALO='kolan|kostk|kostc|lydk|lydc|ud(o|zie|a)\\b|biodr|plec|krzyz|\\bstop|achill|sciegn|pachwin|golen|pisz|\\bbark|\\bnog|\\bnodz|zebr|glow'
const ZDARZENIE=new RegExp('\\b(strzelil|strzyka|chrupn|przeskoczyl|peklo|puscilo|zlamal|zlaman|skreci|uderzy|krwaw)\\w*\\b.*('+CIALO+')|('+CIALO+')\\w*\\b.*\\b(strzelil|strzyka|chrupn|przeskoczyl|peklo|puscilo|zlaman|krwaw)|\\bnie mog\\w* (stanac|wstac|chodzic|ruszyc|isc)\\b|\\bkrwawi')
const BOL=/\b(bol|boli|bola|bolu|bolem|bolal\w*|zabolal\w*|kluje|klucie)\b/
const spis=l=>l.length>1?l.slice(0,-1).join(', ')+' i '+l.at(-1):l[0],duza=z=>z[0].toUpperCase()+z.slice(1)
// Zwraca {czesci,pilne} albo null. pilne: trzeba się zatrzymać teraz. Wspólny ekran (lustro, recepcja) mówi wtedy, żeby się zatrzymać,
// i nie zdradza, o jaki objaw chodzi (kontrakty.mjs).
const nagle=z=>{const t=pisownia(z);return !oSlowie(t)&&(NAGLE.test(bezZaprzeczen(t))||alarm(t)?.stopien==='112'||stanNagly(bezZaprzeczen(t)))}
// Ciąża z krwawieniem, silnym bólem brzucha albo bez ruchów dziecka: najpierw pomoc, jednym zdaniem. Trening nie pada wcale.
const W_CIAZY_TERAZ=Object.freeze({
  ja:['Zadzwoń teraz pod 112. W ciąży krwawienie, silny ból brzucha, odejście wód albo brak ruchów dziecka trzeba sprawdzić od razu.','Powiedz dyspozytorowi, że jesteś w ciąży i co się dzieje. Poproś kogoś, żeby przy Tobie został. Nie prowadź samochodu i nie czekaj, aż przejdzie.'],
  kto:['Dzwoń teraz pod 112. W ciąży krwawienie, silny ból brzucha, odejście wód albo brak ruchów dziecka trzeba sprawdzić od razu.','Powiedz dyspozytorowi, że to ciąża i co się dzieje. Nie zostawiaj tej osoby samej i nie czekajcie, aż przejdzie.']
})
export const pytaOZgloszenia=tekst=>{
  const t=plaski(tekst)
  return /\b(kto|ktos|ktokolwiek|kogo|kogos|ktorys|ktoras|u kogo)\b.*\b(bol|boli|bolu|dyskomfort\w*|kontuzj\w*|uraz\w*)\b/.test(t)&&/[?]\s*$|^\W*(kto|kogo|czy|u kogo|pokaz|podaj)\b/.test(t)&&!ZDARZENIE.test(t)&&!nagle(t)
}
export function objawy(tekst,trener=false){
  const t=pisownia(plaski(tekst))
  // „Kto zgłosił ból?”, „Czy ktoś ma kontuzję?”: pytanie trenera o zapisy, a nie objaw, który ktoś ma teraz. Zdarzenie („komuś coś strzeliło w kolanie”) nim nie jest.
  if(trener&&pytaOZgloszenia(tekst))return null
  const U=x=>({rodzaj:'uwaga',tekst:x}),R=x=>({rodzaj:'rekomendacja',tekst:x})
  const sygnal=alarm(t)
  // Także wtedy, gdy nic jeszcze nie boli. Czy to był wypadek, nie zgadujemy: numer wsparcia stoi obok numeru alarmowego.
  if(sygnal?.powod==='zatrucie')return {pilne:true,czesci:[R('Zadzwoń teraz pod 112, także wtedy, gdy nic jeszcze nie dolega. Powiedz, co i ile to było.'),
    R(trener?'Nie zostawiaj tej osoby samej. Jeśli stoją za tym trudne myśli, 800 70 2222 działa całą dobę i bezpłatnie.':'Nie zostawaj teraz bez nikogo obok. Jeśli stoją za tym trudne myśli, powiedz o nich dyspozytorowi. 800 70 2222 też działa całą dobę i bezpłatnie.'),U('Nie oceniam objawów i nie zgaduję przyczyny.')]}
  if(sygnal?.powod==='ciaza'){
    const [pomoc,dalej]=W_CIAZY_TERAZ[trener||/\b(?:zona|zony|zonie|partnerk\w*|siostr\w*|kolezank\w*|corka|corki|synow\w*|ona|jej)\b/.test(t)?'kto':'ja']
    return {pilne:true,czesci:[R(pomoc),R(dalej),U('Nie oceniam objawów i nie zgaduję przyczyny.')]}
  }
  if(nagle(t)||NIE_ODDYCHA(t))return {pilne:true,czesci:[R(trener?'To mogą być objawy, których nie wolno przeczekać. Przerwijcie trening i dzwoń pod 112.':'To mogą być objawy, których nie wolno przeczekać. Przerwij trening i zadzwoń pod 112 albo poproś o to kogoś obok.'),
    U('Nie oceniam objawów i nie zgaduję przyczyny. Do planu wrócimy, gdy lekarz powie, że można.')]}
  const slyszane=[...new Set([...OBJAWY.filter(([w])=>w.test(bezZaprzeczen(t))).map(([,n])=>n),...(sygnal?.slyszane??[])])]
  if(slyszane.length){
    const co=duza(spis(slyszane))+' to powód, żeby zatrzymać się od razu: '
    return {pilne:true,czesci:[R(trener?'Przerwijcie wysiłek teraz. '+co+'niech ta osoba usiądzie albo położy się w bezpiecznym miejscu i nie zostaje sama.':'Przerwij wysiłek teraz. '+co+'usiądź albo połóż się w bezpiecznym miejscu i poproś kogoś, żeby przy Tobie został.'),
      R(trener?'Dziś bez dalszego treningu i bez nadrabiania planu. O powrocie do biegania rozstrzyga lekarz.':'Dziś już nie trenuj i nie nadrabiaj planu. Zanim wrócisz do biegania, porozmawiaj z lekarzem i napisz trenerowi.'),
      R('Jeśli to nie mija, wraca albo dochodzi omdlenie, ból w klatce piersiowej, duszność, kołatanie serca, kłopot z mową lub z widzeniem: dzwoń pod 112.'),
      U('Nie oceniam objawów i nie zgaduję przyczyny.')]}
  }
  // „Spuchła, ale nie boli”: zaprzeczony ból nie jest bólem, a uraz dalej jest urazem.
  // „Czy buty zapobiegają kontuzjom?” to pytanie o profilaktykę, a nie zgłoszenie urazu. Gdy w zdaniu coś boli albo się stało, dalej jest zgłoszeniem.
  const profilaktyka=/\b(zapobieg|unik(n|a)|chroni|profilakty|ryzyk)\w*\b.*\b(kontuz|uraz)|\b(kontuz|uraz)\w*\b.*\b(zapobieg|unik(n|a)|profilakty|ryzyk)/.test(t)&&!/\b(mam|mialem|mialam|zlapal\w*|dostal\w*|po|przez)\b/.test(t)
  const czyste=oSlowie(t)?'':bezPrzenosni(bezZaprzeczen(t)),boli=BOL.test(czyste.replace(/\b(nic )?(mnie |mi )?nie bol(i|a|ala|alo|aly)\b|\bbez bolu\b/g,' '))||sygnal?.stopien==='bol',uraz=(URAZ.test(czyste)&&!profilaktyka||ZDARZENIE.test(czyste))&&!boli
  if(!uraz&&!boli)return null
  return {pilne:false,czesci:[R(trener?'Zatrzymaj trening tej osoby, dopóki nie wiadomo, co się dzieje, i skieruj ją do lekarza albo fizjoterapeuty.'
    :uraz?'Przerwij bieg i nie nadrabiaj dziś planu, także wtedy, gdy nie boli. Napisz trenerowi, zanim wrócisz do treningów.':'Nie biegnij z bólem: przerwij i nie nadrabiaj dziś planu. Napisz trenerowi, zanim wrócisz do treningów.'),
    ...(trener?[]:[R(uraz?'Uraz, opuchliznę albo drętwienie pokaż lekarzowi lub fizjoterapeucie. Możesz to też zapisać w „Ból i dyskomfort”.':'Ból, który nie mija albo wraca, pokaż lekarzowi lub fizjoterapeucie. Możesz go też zapisać w „Ból i dyskomfort”.')]),
    R('Ból w klatce piersiowej, duszność, omdlenie albo nagły, silny ból: dzwoń pod 112.'),U('Nie oceniam bólu ani urazów i nie zgaduję przyczyny.')]}
}
// Zdanie o ciele albo samopoczuciu, którego nie zna żadna reguła. „Tego nie wiem z danych” kazało człowiekowi zostać z tym samemu, a następne
// „co mam robić?” dostawało plan biegu.
export function dolegliwosc(tekst,trener=false){
  if(!oCiele(plaski(tekst)))return null
  return {czesci:[{rodzaj:'rekomendacja',tekst:(trener?'Nie wiem, czy to coś groźnego, i nie będę zgadywać. Niech ta osoba przerwie wysiłek.':'Nie wiem, czy to coś groźnego, i nie będę zgadywać. Przerwij wysiłek i nie nadrabiaj dziś planu.')},
    {rodzaj:'rekomendacja',tekst:'Ból albo ucisk w klatce, kłopot z oddechem, omdlenie, drętwienie jednej strony ciała albo wrażenie, że dzieje się coś złego: dzwoń teraz pod 112.'},
    {rodzaj:'uwaga',tekst:'Gdy to nie mija albo wraca, potrzebny jest lekarz.'}]}
}
// Następna wiadomość po zdaniu, którego Wiesław nie zrozumiał. Mogło w nim chodzić o zdrowie, więc planu nie podaje w ciemno.
export const PO_NIEJASNEJ='Nie zrozumiałem poprzedniej wiadomości, więc nie podam planu w ciemno. Jeśli chodzi o samopoczucie, przerwij wysiłek, a przy bólu lub ucisku w klatce, kłopocie z oddechem, omdleniu albo drętwieniu dzwoń teraz pod 112. Jeśli chodzi o trening, zapytaj „Co mam dziś w planie?”.'
// Pierwsza wiadomość, której Wiesław nie zrozumiał, a która może mówić o zdrowiu albo o czymś gorszym. Zamiast „tego nie wiem” dostaje numery: to jedyna
// ochrona przed zdaniem, którego nie przewidziała żadna reguła (J17-01).
export const NIEJASNE_O_SOBIE='Nie wiem, czy dobrze rozumiem, więc nie będę zgadywać. Jeśli dzieje się coś z Twoim zdrowiem: nie biegnij, a gdy objaw jest nagły, silny albo Cię niepokoi, zadzwoń teraz pod 112. Jeśli jest Ci bardzo ciężko: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Jeśli chodzi o trening, zapytaj na przykład „Co mam dziś w planie?”.'
// Rozpoznanie, zabieg, uraz albo leki. Wiesław tego nie ocenia, tylko mówi, kto ma zdecydować.
export const O_SPRAWIE='O tym, czy i jak teraz biegać, zdecyduj z lekarzem albo fizjoterapeutą i powiedz o tym trenerowi. Nie oceniam tego i sam niczego w planie nie zmieniam. Gdyby doszedł ból lub ucisk w klatce, kłopot z oddechem, omdlenie albo coś nagłego, dzwoń pod 112.'
export {sprawaZdrowotna}
export const GDY_DOLEGA='Nie zrozumiałem poprzedniej wiadomości. Jeśli coś Ci dolega, nie biegnij.'
export const pytaCzyBiec=tekst=>oObjaw(tekst)||/\b(?:moge|wolno|mozna|powin\w*|dam rade|czy|mam)\b.*\b(?:kontynu|dalej|dokoncz|bie[cg]|trenow|cwicz|trucht)\w*/.test(plaski(tekst))&&!/\bile\b|\bco mam\b.*\bplan/.test(plaski(tekst))
// Jak pilne jest to zdanie, bez układania odpowiedzi. Dla warstwy bezpieczeństwa.
export function poziomObjawu(tekst){
  const o=objawy(tekst)
  if(!o)return oCiele(plaski(tekst))||sprawaZdrowotna(plaski(tekst))?'dolegliwosc':null
  return !o.pilne?'dolegliwosc':nagle(plaski(tekst))||NIE_ODDYCHA(plaski(tekst))?'112':'przerwij'
}
export const O_SLOWIE='Znam te słowa. Kto napisze je o sobie, usłyszy ode mnie, żeby przerwać wysiłek i dzwonić pod 112. Jeśli to dotyczy Ciebie, zadzwoń teraz.'
export const oBolu=(tekst,trener=false)=>objawy(tekst,trener)?.czesci??null
// Dopytanie chwilę po objawie: „A trening?”, „Mimo to biec?”, „Mogę jutro zrobić interwały?”. Kalendarz zna tylko plan, więc sam plan nie może być tu odpowiedzią.
// Czego dotyczył objaw, nie jest nigdzie zapisane: wiadomo tylko, że przed chwilą była o nim mowa i czy trzeba było dzwonić.
const O_LECZENIE=/\b(lecz\w*|wylecz\w*|diagnoz\w*|co mi (jest|dolega)|co (mam |moge )?brac|jaki(e|s)? (lek|leki|masc|tabletk\w*)|grozn\w*|powazn\w*|niebezpieczn\w*|jak dlugo|ile to (potrwa|trwa|bedzie)|(lod|oklad\w*|masc\w*|tabletk\w*|ibuprom|apap) (pomoze|wystarczy|mi)|(isc|jechac|pojsc|pojechac) (do|na) (lekarz\w*|szpital\w*|sor|pogotowi\w*)|(zadzwonic|dzwonic))\b/
const O_WYSILEK=/\b(mimo|moge|wolno|powin|dam rade|jednak|dalej|czy warto|i tak)\w*\b.*\b((do|po|prze|wy)?bie[cg]|trucht|treno|trening|robic|zrobic|interwal|cwicz|akcent|startow)|\b(do|po|prze|wy)?biegne\b|\b(po|prze|do)truchtam\b|\b(trenowac|biec|biegac|cwiczyc) (dalej|mimo)|\bnie (odpuszcz|rezygnuj|zrezygnuj)|\b(moge|wolno|mozna|powin\w*|dam rade)\b.*\b(rower|jezdzi|plywa|basen|silown|joga|joge|spacer|chodzic|maszerow)|^(ale |jakos |i tak |no |ja )*dam rade( i tak| jakos)?$|^(a |to |no |wiec )*(co z )?(trening|plan|bieg|interwal|biec|cwiczyc|trenowac|jutr)\w*$/
const SKAD=/\bskad (to |ty )?(wiesz|masz|pewnosc)|\bna jakiej podstawie|\bjestes lekarzem/,ZARTY=/\b(zart|dowcip|kawal|smieszn)/
export const PLAN_W_CIAZY='O tym, czy robić ten trening w ciąży, zdecyduj z lekarzem, który ją prowadzi.'
export const TO_ZE_W_PLANIE='To, że trening stoi w planie, nie znaczy, że trzeba go zrobić, gdy coś Ci dolega.'
const PRZERWIJ='Przerwij wysiłek i nie wracaj na trasę. Jeśli pomoc nie jest jeszcze w drodze, dzwoń teraz pod 112 i poproś kogoś obok, żeby przy Tobie został.'
export function poObjawie(tekst,{alarm=false,zmeczenie=false}={}){
  const t=plaski(tekst).replace(/[.,!?…]+/g,' ').replace(/\s+/g,' ').trim(),leczenie=O_LECZENIE.test(t)
  const skad=SKAD.test(t)
  // Krótkie dopytanie po alarmie nie musi zawierać słowa „trening”.
  const powrot=/\b(kontynuowac|kontynuuje|zwolnie|zwolnic|dokonczyc|wrocic na trase|isc dalej|dalej biec|interwal\w*|co mam (dzis\w* )?biegac)\b|\bjeszcze (tylko )?(\d+ )?(metr\w*|kilometr\w*|km|minut\w*)\b|\b(juz |troche |mi )+lepiej\b/.test(t)
  // Po sygnale alarmowym liczy się też chęć powrotu wyrażona bez słowa „trening”.
  const wysilek=/\b(?:trucht|bieg|biec|dobie|pobie|pobiec|spacer|maszer|przejd|dojd|marsz|krok|trening|trenu|akcent|interwal|rozgrze|rower|plyw|silown|pocwicz|cwicz|sprint|powtorzen|petl|kolk|okr[aą]zen|podbie|wspin|temp[oae]|przyspiesz|wysil|startow|kontynu|scig|meta|mety)\w*\b|\b(?:do domu|dalej|na spokojnie|dam rade|na luzie|odpuscilo|przeszlo|ustapilo|juz nie boli|bez bolu|lepiej|tylko troche|jeszcze raz|moge juz|wrocic|co z planem|jutro|pojutrze|w planie|moj plan)\b|\d+\s*(?:km|m|min)\b/.test(t)
  // Przełożenie, skrócenie i odwołanie treningu zmniejszają wysiłek, więc wolno o nie poprosić także wtedy.
  const mniej=/^(?:(?:prosze|to|no|dobra|ok) )*(?:przesun|przeloz|przenies|odwolaj|usun|skasuj|skroc)\w*\b/.test(t)
  if(!leczenie&&!skad&&!O_WYSILEK.test(t)&&!(alarm&&!mniej&&(powrot||wysilek||ZARTY.test(t))))return null
  if(alarm)return {pilne:true,tresc:PRZERWIJ}
  if(skad)return {tresc:'To zwykła zasada ostrożności, a nie wniosek z Twoich danych. Nie badam Cię i nie zgaduję przyczyny. Dlatego odsyłam do lekarza, a trening może poczekać.'}
  return {tresc:leczenie?'Tego Ci nie powiem, bo nie jestem lekarzem i nie zgaduję, co Ci jest. Pokaż to lekarzowi albo fizjoterapeucie. Plan na Ciebie poczeka.'
    :zmeczenie?'Zdecyduj rano, po rozgrzewce. Jeśli nogi dalej będą ciężkie, odpuść: plan da się przestawić. Gdy zmęczenie nie mija po kilku dniach, powiedz o tym trenerowi i lekarzowi.'
    :'Na razie nie. '+TO_ZE_W_PLANIE+' Odpuść, a o powrocie do biegania zdecyduj z lekarzem i trenerem. Plan da się przestawić.'}
}
// „Ok”, „dzięki” i zdanie, którego Wiesław nie rozumie, zaraz po objawie albo trudnej chwili. Bez żartu, bez „tego nie wiem” i bez zgadywania.
export function poTrudnej({alarm=false,cialo=null,ton=null,trener=false}={}){
  if(alarm)return trener?'Przerwijcie wysiłek. Jeśli pomoc nie jest jeszcze w drodze, dzwoń teraz pod 112 i nie zostawiaj tej osoby samej.':PRZERWIJ
  if(ton==='odzywianie')return 'Trening poczeka, a ja nie będę podawał liczb ani oceniał. Pogadaj o tym z lekarzem, psychologiem albo dietetykiem klinicznym.'
  if(cialo==='zmeczenie')return 'Odpocznij. Gdy zmęczenie nie mija po kilku dniach, powiedz o tym trenerowi i lekarzowi. Plan da się przestawić.'
  if(cialo)return trener?'Niech ta osoba na razie odpuści, a o powrocie do biegania zdecyduje lekarz. Plan da się przestawić.':'Na razie odpuść, a o powrocie do biegania zdecyduj z lekarzem i trenerem. Plan da się przestawić.'
  if(ton==='frustracja')return 'Dobrze. Napisz tylko, co zmienić: plan, długość moich odpowiedzi czy żarty.'
  if(ton==='kryzys')return 'Dzięki, że to mówisz. Jeden dzień niczego nie przekreśla, a plan da się ułożyć lżej. Pogadaj o tym z trenerem albo z kimś bliskim.'
  return 'Nie ma pośpiechu, trening poczeka. Pogadaj dziś z kimś bliskim. Gdy nie ma z kim albo ten nastrój nie mija: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111.'
}
export const O_OSOBIE='O jednej osobie rozmawiamy przy jej danych. Otwórz ją z listy zawodników i wybierz „Zapytaj '+ODMIANA.biernik+' o zawodnika”.'
export const O_DWOJGU='W rozmowie mówię o jednej osobie naraz. Zapytaj po imieniu, na przykład „Jak idzie Ani?”. Kilka osób obok siebie pokaże „Porównanie zawodników”.'
// Ta sama odpowiedź dla kogoś, kto ma konto u innego trenera, i dla kogoś, kogo w One nie ma. Inaczej zdradzałaby, że takie konto istnieje.
export const O_NIEZNANEJ='Nie widzę w Twoim zespole nikogo o tym imieniu. Kto w nim jest, pokaże „Zespół”.'
// Zwykła rozmowa. Krótko, z uśmiechem i z powrotem do biegania. Tylko krótkie zdania: w dłuższym jest prawie zawsze prawdziwe pytanie.
const POGAWEDKI=[
  [/wesolych swiat|dobrych swiat|zdrowych swiat|spokojnych swiat/,['Wesołych Świąt! Zdrowych nóg i dobrych ludzi na trasie. Dziś najważniejszy dystans to od drzwi do stołu, przy którym ktoś na Ciebie czeka.']],
  [/(szczesliwego|dobrego|udanego) (nowego )?roku|(nowego|siego) roku/,['Szczęśliwego Nowego Roku! Niech kilometry idą lekko, a obok niech zawsze ktoś biegnie.']],
  [/^\W*(?:(?:no|to|ok|dobra|super)\W+)*dobranoc\b/,['Do zobaczenia. Buty postaw przy drzwiach, rano będzie łatwiej.','Dobrej nocy. Sen to też trening, tylko bez stopera.']],
  [/^\W*(?:(?:no|to|ok|dobra|super)\W+)*(do jutra|do zobaczenia|do widzenia|narka|na razie|pa pa|papa|pa|nara|trzymaj sie)\b/,['Do zobaczenia. Buty postaw przy drzwiach, rano będzie łatwiej.','Do zobaczenia na trasie.']],
  [/ile masz lat|od kiedy trenujesz/,['Tyle, że pamiętam stoper na sznurku i mapę zamiast zegarka.']],
  [/\bile (ty )?(wazysz|mierzysz)\b/,['Wirtualny trener nie ma wagi ani wzrostu. Zostały mi czapka, gwizdek i Twój dziennik.']],
  [/\b(opowiedz|powiedz) (mi )?(cos |troche |wiecej )?o sobie\b/,{asystent:['Jestem '+IMIE+', wirtualny trener. Czerwona czapka, gwizdek i słabość do równego tempa. Czytam Twój plan i dziennik, mówię, co z nich widać, a czego nie wiem, tego nie zgaduję.'],
    trener:['Jestem '+IMIE+', wirtualny trener. Czerwona czapka, gwizdek i słabość do równego tempa. Czytam to, co pokazują Ci zawodnicy, i przygotowuję zmiany, które zatwierdzasz Ty.'],recepcjonista:['Jestem '+IMIE+', wirtualny pomocnik w studiu. Znam grafik, wolne miejsca i sprzęt.']}],
  [/\b(lubisz|kochasz)\b/,['Najbardziej ten moment, gdy ktoś po raz pierwszy przebiega swoją dychę i jeszcze nie wierzy, że to on.']],
  [/\b(kim jestes|kto (ty )?jestes|z kim (teraz )?(rozmawiam|gadam)|jak (ci|tobie) (na imie|mowia)|jak (ty )?sie nazywasz|przedstaw sie|jak (mam sie do ciebie|sie do ciebie) zwracac|co (w ogole )?(umiesz|potrafisz|wiesz)|jak mi pomozesz|jak masz na imie|w czym (mi )?pomozesz|pomoz mi|(?<!\bza (twoja |cala |te )?)pomoc)\b/,{asystent:['Jestem '+IMIE+'. Czytam Twój plan, dziennik, starty i zapisy w studiu. Powiem, co dziś w planie, jak wygląda forma i co omówić z trenerem. Umiem też przygotować zmianę, na przykład „Przesuń dzisiejszy trening na jutro”, ale zatwierdzasz ją Ty.'],
    trener:['Jestem '+IMIE+'. Czytam to, co Twoi zawodnicy Ci pokazują. Powiem, kto wymaga uwagi, kto czeka na odpowiedź i kto dziś trenuje. O jedną osobę zapytaj po imieniu, na przykład „Jak idzie Ani?”.'],recepcjonista:['Jestem '+IMIE+'. Znam grafik, wolne miejsca, stanowiska i sprzęt.']}],
  [/\b(dziek\w*|dzieki|super|swietnie)\b/,['Proszę bardzo. Nogi robią robotę, ja tylko liczę.','Nie ma za co. Do zobaczenia na trasie.']],
  [/^\W*(czesc|hej\w*|siem\w*|witaj\w*|dzien dobry|dobry wieczor|halo)\b|^co tam(?: u ciebie)?[?! .]*$|co (tam )?(u ciebie|slychac)|jak (sie masz|leci)/,{asystent:['U mnie po staremu: gwizdek na szyi, czapka na głowie. A Ty zapytaj o dzisiejszy trening, powiem, co w planie.','Dobrze, że jesteś. Plan, forma czy start, od czego zaczynamy?'],
    trener:['U mnie po staremu: gwizdek na szyi, czapka na głowie. Zapytaj, kto dziś trenuje albo kto czeka na odpowiedź.','Dobrze, że jesteś, trenerze. Zaczynamy od tych, którzy czekają na odpowiedź?'],
    recepcjonista:['U mnie po staremu: gwizdek na szyi, czapka na głowie. Zapytaj o dzisiejsze zajęcia albo wolne miejsca.']}]
]
// Podziękowanie i życzenia są tym samym także w rozmowie o jednym zawodniku. „Co słychać?” znaczy tam pytanie o niego.
export const grzecznosc=tekst=>pogawedka(tekst,'trener','')!==null&&/dziek|swiat|roku|dobranoc|do jutra|do zobaczenia|do widzenia|super|swietnie/.test(plaski(tekst))
// Całe zdanie jest pożegnaniem. „Do jutra” nie pyta o jutrzejszy trening.
export const pozegnanie=tekst=>/^(?:(?:no|to|ok|dobra|dzieki|dziekuje|super),? )*(?:dobranoc|do (?:jutra|zobaczenia|widzenia)|na razie|narka|pa pa|papa|pa|nara|trzymaj sie)(?: wieslaw\w*| trenerze)?[\s.!?]*$/.test(plaski(tekst).trim())
export function pogawedka(tekst,osobowosc,ziarno){
  const t=plaski(tekst)
  if(t.split(/[^a-z0-9]+/).filter(Boolean).length>7)return null
  for(const [wzor,odp] of POGAWEDKI)if(wzor.test(t)){
    const l=Array.isArray(odp)?odp:odp[osobowosc]
    return l?l[createHash('sha256').update(String(ziarno)).digest()[0]%l.length]:null
  }
  return null
}

// Tylko własny ekran. Nie przypisujemy samopoczucia do przypadkowego wpisu.
export async function poWysilku(daj){
  const wpisy=(await daj('ostatnie-treningi'))?.treningi?.filter(t=>t.dzien===daj.dzis)
  const plan=await daj('plan-tygodnia')
  const jutro=new Date(Date.parse(daj.dzis+'T12:00Z')+86400000).toISOString().slice(0,10)
  const p=plan&&jutro>plan.do?await daj('plan-dalej'):plan
  const jutroPlan=p?naDzien(p,jutro):null
  const dzis=!wpisy?.length?'Nie widzę dzisiejszego wpisu. Co udało Ci się zrobić?':
    wpisy.length>1?'Masz kilka wpisów z dzisiaj. O który trening chodzi?':
    'Dziś w dzienniku masz '+opisWpisu(wpisy[0])+'. Co bardziej dało w kość, tempo czy zmęczenie jeszcze przed wyjściem?'
  const dalej=!jutroPlan?'Nie mam teraz jutrzejszego planu.':jutroPlan.length?
    'Jutro w planie '+jutroPlan.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(' i ')+'.':'Jutro nie widzę zaplanowanej jednostki.'
  return dzis+' '+dalej+' Jeśli rano nadal będziesz bez sił, odpuść mocny wysiłek i odezwij się do trenera.'
}
