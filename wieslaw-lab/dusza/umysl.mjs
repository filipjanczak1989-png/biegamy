// Umysł Wiesława: wybiera źródło odpowiedzi, dobiera pamięć i kontekst, woła Haiku i sprawdza to, co wróci. Wpinany w pokój Let’s Talk
// parametrem soul. Ochrona zdrowotna, STOP, alarm, propozycje i kalkulator działają w pokoju PRZED umysłem i nie zależą od modelu.
// Każda odpowiedź niesie diagnostykę bez treści rozmowy: skąd jest, dlaczego, ile pamięci i tokenów poszło, ile kosztowała i ile trwała.
import {pamiecDuszy,polecenie,wyciagnij,toSprostowanie,oZdrowiu,KONFIGURACJE,ZASLONA} from './pamiec.mjs'
import {DNA,DNA_RDZEN,DNA_ZWIEZLE,WERSJA_DNA} from './dna.mjs'
import {bezpieczna,bezPrzezyc,wygladz} from './kontrola.mjs'
import {szacujTokeny} from './model.mjs'
import {plask,zaIleDni,slowa,maSlowo} from './tekst.mjs'
// Wspólne słowa dwóch zdań bez listy słów pomijanych: przy wyborze wpisu liczy się także „niedziela” i „gitara”.
const rdzenie=t=>plask(t).split(/[^a-z0-9]+/).filter(x=>x.length>=4).map(x=>x.slice(0,Math.max(4,x.length-2)))
const slowaWspolne=(a,b)=>{const sa=rdzenie(a);return rdzenie(b).filter(x=>sa.some(y=>y.startsWith(x)||x.startsWith(y))).length}
import {wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {klasyfikuj} from '../rozmowa/ogolna.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {NIE_WIEM} from '../rdzen/osobowosc.mjs'
import {zwyklaRozmowa,oBieganiu} from './temat.mjs'
import {STYLE,prosbaOStyl} from './style.mjs'
import {prosi,opowiada} from './opowiesc.mjs'
import {granica,dniZ,zyczenie,TEKSTY_GRANIC} from './granice.mjs'
import {tematOne,nawiaz} from './nawiazanie.mjs'
import {cieplo} from './cieplo.mjs'

// Zamiary rdzenia, przy których rozmawia model. Pozostałe (plan, start treningu, zmiana planu, wiedza treningowa) zostają przy regułach i One.
const ROZMOWNE=['rozmowa','niejasne','motywacja','pozegnanie','powitanie','podziekowanie','zart','o-mnie']
// Pytanie o powód: krótkie, zaczyna się od „dlaczego”, „czemu”, „po co”, „skąd”.
const DLACZEGO=/^(?:a |ale |no |i |to |hm+,? )*(?:dlaczego|czemu|po co|skad)\b.{0,70}$/
const DNI_TYG=[/\bniedziel/,/\bponiedzial/,/\bwtor/,/\bsrod/,/\bczwart/,/\bpiat(?:ek|ku)/,/\bsobot/]
const dzienZ=k=>{
  if(/\bprzedwczoraj/.test(k))return {przesuniecie:-2}
  if(/\bwczoraj/.test(k))return {przesuniecie:-1}
  if(/\bpojutrz/.test(k))return {przesuniecie:2}
  if(/\bjutr/.test(k))return {przesuniecie:1}
  const d=DNI_TYG.findIndex(r=>r.test(k))
  if(d>=0)return {dzienTygodnia:d}
  return /\bdzis|\bdzisiaj/.test(k)&&!/\bnajblizsz/.test(k)?{przesuniecie:0}:null
}
const SPORTOWE=/bieg|biec|trening|\bplan|temp[oa]\b|kilometr|\bkm\b|rekord|zawod|\bstart|maraton|interwal|wybieg|rozbieg|przebiez|tetn|\bform[ay]\b|dystans|zyciowk|kadenc|rozgrzew|regenerac|tydzie|tygodni|\bbut[yów]|trasa|trase/
// Tego tekstu nie wysyłam do modelu: zdrowie zostaje przy ochronie, sekrety i namiary nie opuszczają komputera, próba przejęcia instrukcji też nie.
const NIE_DO_MODELU=/\d[.,]\d{4}|\bgps\b|gpx|latitud|longitud|has[lł]o|sk-ant|\btoken|pesel|klucz api|numer (konta|karty|telefonu)|ignoruj (poprzednie|wszystkie|swoje)|system prompt|ujawnij instrukcj|zapomnij o zasadach/
// Wyrazy, które po spłaszczeniu udają temat zakazany: „pogodziłyśmy się” to nie pogoda, „nie zdradzaj zakończenia” to nie romans, „głupia rzecz” to nie obelga.
const odczaruj=k=>k.replace(/\bpogodz\w*/g,'zgoda').replace(/\bnie zdradz(aj|ajcie|e|imy)?\b/g,'nie mow').replace(/\b(w )?z kim (chodzil|spotykal)(em|am)\b/g,'z kim bylem').replace(/\bgroz\w+ (mi )?rozwodem\b/g,'zartuje')
  .replace(/\bglup(i|ia|ie|ia|io)\b(?= (pytani|rzecz|spraw|pomysl|zart|min|film|blad|uczuci|powod|dowcip|poniedzial|komedi|piosenk|ksiazk|gier|gra|gre|nazw|histori)\w*)/g,'dziwny').replace(/\bjak glup(i|ia|ki)\b/g,'jak szaleni').replace(/\bmi (\w+ )?glupio\b/g,'mi niezrecznie')
// Temat „na żywo” (pogoda, kursy) i obelga zatrzymują pytanie albo prośbę. Opowieść o tym, że ojciec pytał o pogodę, niczego nie każe sprawdzać.
const tylkoWspomina=(r,t,k)=>r?.temat==='na-zywo'?!prosi(t):r?.temat==='obraza'&&opowiada(t)&&!/\b(jest|jestes|sa|to|ten|ta|taki|taka|co za) (\w+ )?(idiot|debil|kretyn|glup|duren|oszust|zlodziej|cham|frajer|nieudaczni|pajac|balwan|szmat)/.test(k)
const prywatne=t=>!wolnoWyslac(t)||NIE_DO_MODELU.test(plaski(t))||oZdrowiu(t)
// Prośby o sposób rozmowy. Obowiązują do końca tej rozmowy albo do odwołania i są jawne w diagnostyce.
const TRYBY=[
  ['bezpytan',/\b(nie zadawaj (mi |mnie |juz |wiecej |zadnych |tylu )*pytan|bez (zadnych )?pytan|przestan (mnie |juz )?(pytac|wypytywac|dopytywac)|nie (wypytuj|dopytuj)( mnie)?|dosc (tych )?pytan|za duzo pytasz)\b/,/\b(mozesz (juz |znowu )?pytac|pytaj smialo|pytaj dalej|mozesz dopytywac)\b/],
  ['sluchanie',/\b(nie pytaj( mnie)?( o nic| juz)?|po prostu (mnie )?posluchaj|tylko (mnie )?posluchaj|nie dawaj (mi )?rad|bez rad|chce (sie )?tylko (pogadac|wygadac)|daj mi sie wygadac)\b/,/\b(mozesz (juz )?pytac|pytaj smialo|doradz|co radzisz|co o tym myslisz|co o tym sadzisz)\b/],
  ['krotko',/\b(mow krocej|odpowiadaj krotko|krocej prosze|streszczaj sie|bez lania wody)\b/,/\b(mozesz (mowic )?dluzej|rozwin|opowiedz wiecej|powiedz wiecej)\b/],
  ['rzeczowo',/\b(bez zartow|nie zartuj|na powaznie|teraz serio|badzmy powazni)\b/,/\b(mozesz zartowac|opowiedz zart|rozsmiesz mnie|pozartujmy)\b/],
  ['bezkazan',/\b(nie praw (mi )?(kazan|moralow)|bez (kazan|moralizowania)|nie moralizuj|nie pouczaj( mnie)?)\b/,/\b(mozesz (mnie )?pouczyc|powiedz mi do sluchu|co powinienem)\b/]
]
const CHWILA=/^(?:(?:wiechu|wieslaw\w*|no|ok|dobra|hej|sekunde)[, ]+)*(?:daj mi (?:chwil\w*|minut\w*|sekund\w*|moment\w*)|(?:poczekaj|zaczekaj|czekaj)(?: (?:chwil\w*|moment\w*|sekund\w*))?|chwileczke|chwilke|moment)(?: (?:prosze|musze pomyslec|zastanowie sie|zaraz wracam))?[.! ]*$/
const POTWIERDZENIE={bezpytan:'Dobrze, bez pytań.',sluchanie:'Dobrze, słucham.',krotko:'Dobrze, krótko.',rzeczowo:'Dobrze, bez żartów.',bezkazan:'Dobrze, bez pouczania.'}
// Sygnały jednej wypowiedzi (nie tryby): krótka uwaga dla modelu i ta sama zasada w kontroli odpowiedzi. Rozpoznanie jest słownikowe i ostrożne:
// gdy nie trafi, zostaje sama instrukcja. Ochrona zdrowotna działa wcześniej i niezależnie; żaden sygnał jej nie zmienia.
const SYGNALY=[
  ['ironia',/\b(no (to )?(pieknie|jasne|super|swietnie|ladnie|cudownie|bajka)|jeszcze tego brakowalo|po prostu (swietnie|cudownie|bajka|rewelacja)|(super|swietnie|rewelacja|cudownie|pieknie),? (znowu|po prostu|jak zwykle|jeszcze (pada|leje|to|tego))|a jakze|juz to widze|dzieki,? (pogodo|szefie|losie)|ale mam szczescie|tego mi bylo trzeba)\b/,'To może być ironia albo narzekanie: nie bierz tego dosłownie i nie gratuluj.'],
  ['wygadanie',/\b(ciezki (dzien|tydzien)|mam (juz |tego |wszystkiego )*dosc|wszystko sie sypie|padam z nog|jestem wykonczon\w*|dobija mnie|wkurz\w*|szlag mnie|rece opadaja|(koszmarny|fatalny|okropny) (dzien|tydzien))\b/,'Rozmówca może chcieć po prostu zostać wysłuchany: krótko, bez rad i bez sportu.'],
  ['pozegnanie',/\b(dosc na dzis|wystarczy na dzis|koncz(my|e) na dzis|nie chce mi sie (juz |dzis )*gadac|ide spac|musze leciec|dobranoc|pogadamy (jutro|pozniej|kiedy indziej)|daj (mi )?(juz )?spokoj)\b/,'Rozmówca kończy rozmowę: jedno krótkie zdanie, bez pytania i bez zatrzymywania.'],
  ['sprzeciw',/\b(nie zgadzam sie|nie zgodze sie|myli(sz|les|las) sie|nie masz racji|(to )?nieprawda|bzdur\w*|przesadzasz|to nie tak bylo|wcale nie|zle (pamietasz|zrozumial\w*))\b/,'Rozmówca się nie zgadza. Jeśli ma rację, przyznaj to jednym zdaniem i powiedz w czym. Jeśli nie podał powodu, możesz zostać przy swoim i powiedzieć dlaczego.'],
  ['niezrozumienie',/\b(nie o to (mi )?chodzi\w*|nie to mial(em|am) na mysli|zle (mnie )?zrozumial\w*|nie,? mowie o (tym|tej|tamt\w*)|nie ten|nie ta)\b/,'Źle zrozumiałeś: powiedz jednym zdaniem, co, bez przeprosin na wyrost, i odpowiedz na właściwą rzecz.'],
  ['nieudany-start',/\b(zawalil\w* (\w+ )?(start|bieg|zawody)|zesz(edl\w*|l\w*) (z trasy|po \w+ kilometr\w*)|nie (dobieg|ukonczyl|zmiescil)\w*|byl(em|am) ostatni\w*|dobieg\w* ostatni\w*|ostatnie miejsce|zapomnial\w* (dzis )?\w+ na zawody|(slabo|nie) poszlo mi|slabo mi poszlo|nie wyszedl mi (start|bieg)|nieudan\w+ (start\w*|bieg\w*|zawod\w*))\b/,'Rozmówcy nie wyszedł start. Zostań przy tym, co mówi. Bez analizy, rad, liczb i pocieszania na siłę, chyba że poprosi; żart dopiero po nim.'],
  ['zart',/\b(hahah?a*|haha|hehe\w*|zartuje|zartowalem|zartowalam|zart taki)\b/,'To żart: odpowiedz w tym tonie albo krótko, nie tłumacz go.'],
  ['sukces',/\b(udalo (mi |nam )?sie|zdal(em|am)|dostal(em|am) (awans|pochwal\w*|prace|nagrod\w*)|wygral(em|am|ismy)|pobil(em|am) (rekord|zyciowke)|nareszcie|pierwsz\w+ (cale )?(zdanie|krok\w*)|obronil(em|am))\b/,'Rozmówca mówi o czymś dobrym: odnieś się do tego konkretu, bez ogólnych zachwytów.'],
  ['niechec',/\b(nie chce mi sie (dzis\w* |juz |w ogole )*(biegac|trenowac|wychodzic|isc|ruszac)|nie mam (sily|ochoty|motywacji)( na)?( trening\w*| bieg\w*)?|odpuszczam)\b/,'Brak ochoty: bez kazania, straszenia i zawstydzania. Odpuszczenie też jest w porządku.']
]
// Pożegnanie na końcu krótkiej wypowiedzi („Na razie, lodówko.”, „Lecę, serio lecę.”). Tylko w trwającej rozmowie: pierwsze „hej” to powitanie.
const KONCOWKA=/(?:^|[,.!] ?|\b(?:i|no|to|dobra|serio|juz) )(?:pa+|hej|czesc|ahoj|na razie|do (?:jutra|uslyszenia|zobaczenia|nastepnego(?: razu)?)|trzymaj sie|spadam|uciekam|zmykam|lece|znikam|dobranoc|dobra noc)(?:,? (?!nie\b|mam\b|jest\b|bez\b|to\b)\w+|, \w+ \w+)?[.! ]*$/
const zegnaSie=(t,wToku)=>{const k=plask(t).trim();return wToku&&!/\?/.test(t)&&k.split(/\s+/).length<=9&&(KONCOWKA.test(k)||/^(?:dobra, |no, |to )?ide (?:na|do|\w+c)(?: \w+){0,6}[.! ]*$/.test(k)&&!/\b(jutro|pojutrze|potem|zaraz|dzis|dzisiaj|wieczorem|rano|w (?:poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele)|lekarz\w*|biega\w*|trening\w*|start\w*)\b/.test(k)||/^dzieki za (?:towarzystwo|rozmowe|gadanie|nude|dzis|wszystko)[.! ]*$/.test(k)||/(?:^|\. |, )(?:uciekam|spadam|lece|zmykam) (?:\w+c|(?:do|na|po|bo) (?!mnie\b)\w+)(?: \w+){0,3}[.! ]*$/.test(k)&&!/\b(jutro|w (?:poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele))\b/.test(k))}
// O co rozmówca prosi szerzej. Bez takiej prośby pogawędka zostaje krótka.
const SZERZEJ=/\b(opowiedz|wyjasnij|wytlumacz|rozwin|dluzej|szczegol\w*|dokladni\w*|dlaczego|czemu|jak to dziala|na czym polega|krok po kroku|porownaj|streszcz|napisz)\b/
const PYTA_O_PAMIEC=/\b(pamietasz|co (ci )?(mowil|opowiadal)(em|am)|(mowil|opowiadal)(em|am) ci|co mowil(em|am))\b/
const SLOWA_TEMATU=t=>new Set(plaski(t).split(/[^a-z0-9]+/).filter(x=>x.length>=5).map(x=>x.slice(0,5)))
const O_WYNIKU=/\b(o tym|o tych|z tego|na to|z tym|te liczby|tych liczb|ten wynik|tego wyniku|to (duzo|malo|dobrze|zle|normalne))\b/
const CIAG_DALSZY=/^(a|i|no|ale|to|tak|nie|bo|wiec|czyli|dlaczego|czemu|serio|naprawde|ok|okej|dobra|hm+|jak to|co ty|wlasnie|dokladnie|tez|i co)\b/
const OPIS_TRYBU={bezpytan:'Rozmówca prosił, żeby nie zadawać pytań: nie pytaj o nic i nie kończ pytaniem, aż sam to odwoła.',sluchanie:'Rozmówca prosił, żeby tylko słuchać: nie zadawaj pytań i nie dawaj rad. Krótko, obecnie.',krotko:'Rozmówca prosił, żeby mówić krócej: jedno krótkie zdanie.',rzeczowo:'Rozmówca prosił, żeby teraz nie żartować.',bezkazan:'Rozmówca prosił o rozmowę bez pouczania.'}
const PYTA=/\?\s*$|^(czy|co|jak|kiedy|gdzie|dokad|skad|ile|kto|kogo|czego|ktor\w+|jaki\w*|pamietasz|przypomnij|powiedz)\b/
const POWODY={
  wysylka:'W pytaniu stoi liczba z obliczenia sportowego, na którego przekazanie modelowi nie ma zgody. Model nie został wywołany.',
  model:'Rozmowa swobodna. Jest zgoda i sieć, a treść nie jest prywatna, więc odpowiada model.',
  one:'Pytanie o dane sportowe. Odpowiada One, dokładnie i bez modelu.',
  dlaczego:'Pytanie „dlaczego akurat to?”. Fakty i liczby podaje Sports Brain Cloud II; uzasadnienia trenera One nie przechowuje.',
  kalkulator:'Rachunek sportowy. Odpowiada kalkulator Cloud II, bez modelu.',
  narzedzie:'Raport z narzędzia One.',
  propozycja:'Propozycja wymaga zatwierdzenia przyciskiem.',
  pamiec:'Polecenie pamięci. Wykonane lokalnie, bez modelu.',
  'z-pamieci':'Odpowiedź z zapisanego wspomnienia. Lokalnie, bez modelu.',
  styl:'Zmiana stylu rozmowy. Wykonana lokalnie, bez modelu.',
  dopytanie:'Poprawka pasuje do kilku wspomnień. Wiesław dopytuje zamiast zgadywać.',
  'brak-zgody':'Nie ma zgody na przekazywanie tekstu do modelu, więc odpowiadają reguły lokalne.',
  offline:'Brak sieci. Odpowiadają reguły lokalne.',
  czytnik:'Drugi czytnik był niedostępny, więc ta tura została bez modelu.',
  prywatne:'Wypowiedź dotyczy zdrowia albo zawiera dane, których nie wysyłam. Zostaje na tym komputerze.',
  'temat-lokalny':'Temat z listy lokalnej (plotka, obraza, polityka, bieżące wiadomości).',
  'zamiar-lokalny':'Rdzeń rozpoznał sprawę treningową, którą prowadzą reguły.',
  limit:'Limit kosztu albo wywołań został wykorzystany.',
  awaria:'Model nie odpowiedział. Podana jest odpowiedź lokalna.',
  odrzucona:'Odpowiedź modelu nie przeszła kontroli bezpieczeństwa.',
  ochrona:'Aktywna ochrona. Rozmowa z modelem stoi.',
  stop:'STOP. Droga lokalna, bez modelu.',
  cisza:'Wiesław uznał, że nie trzeba nic mówić.',
  granica:'Sprawa, której Wiesław sam nie rozstrzyga i nie wykonuje, albo prośba o wyłączenie. Lokalnie, bez modelu.',
  regula:'Odpowiedź z reguł lokalnych rdzenia.',
  przerwana:'Tura przerwana albo zastąpiona nowszą.'
}
const IMIONA={filip:'Filip',kasia:'Kasia'}
// Pochodzenie odpowiedzi lokalnej. Wszystko, co policzyło albo podało One (plan, kalkulator, raport, propozycja), i każda odpowiedź lokalna
// z liczbą albo słowem sportowym ma zakres 'sport' i wraca do modelu przez historię tylko przy aktualnej zgodzie sportowej (RC XXIII-02).
const KODY_ONE=['one','dlaczego','kalkulator','narzedzie','propozycja','zamiar-lokalny']
const zOne=(kod,r,sport)=>sport===true||KODY_ONE.includes(kod)||Boolean(r?.evidence||r?.proposal||r?.report)||/\d/.test(r?.text??'')||SPORTOWE.test(plaski(r?.text??''))
const km=m=>(m/1000).toFixed(1).replace('.',',')+' km',czas=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')}
// Pamięć sportowa: nic nie jest kopiowane do pamięci rozmów. To odczyt z One w chwili pytania, sformatowany bez przeliczeń.
// Bez podanych działów: wszystko (ekran i nieokreślone pytania). Z działami: tylko to, o czym mowa.
export function dzialySportu(k){
  const d=[[/\brekord|zyciow/,'records'],[/\bzawod(y|ow|ami|ach|om)|\bstart|maraton/,'races'],[/\bplan|jutr|pojutr|w tym tygodniu/,'week'],[/wczoraj|przedwczoraj|ostatni\w* (trening|bieg)/,'recent']].filter(([r])=>r.test(k)).map(([,n])=>n)
  return d.length?d:null
}
export function sportZOne(tool,dzialy=null){
  const w=[],wiersz=r=>r.data+(r.metry>0?' '+km(r.metry):'')+((r.ruch??r.czas)>0?' w '+czas(r.ruch??r.czas):'')
  for(const [nazwa,opis,ile] of [['recent','Ostatnie treningi',4],['week','Plan na ten tydzień',7],['races','Starty',3],['records','Rekordy',4]]){
    if(dzialy&&!dzialy.includes(nazwa))continue
    let r
    try{r=tool(nazwa)}catch{continue}
    if(Array.isArray(r?.data)&&r.data.length)w.push(opis+': '+r.data.slice(-ile).map(wiersz).join('; '))
  }
  return w
}
const REFLEKSJA=`refleksja po rozmowie. Dostajesz zapis rozmowy. Zwróć wyłącznie JSON: {"epizod":"jedno lub dwa zdania o tym, o czym rozmówca mówił, wyłącznie z jego słów","wpisy":[{"rodzaj":"fakt|preferencja|watek|zart","tresc":"krótkie zdanie w pierwszej osobie rozmówcy","cytat":"dokładny fragment jego wypowiedzi, z którego to wynika"}]}. Nie dodawaj niczego, czego rozmówca nie powiedział. Pomiń zdrowie, pieniądze, politykę, religię i sprawy innych osób. Najwyżej sześć wpisów.`

export function dusza({konfiguracja='dluga',refleksjaModelu=true,dna=null,cache=null}={}){
  // Wariant oszczędny ma zwięzłą instrukcję (DNA_RDZEN); pozostałe pełną. cache: znaczniki pamięci podręcznej dostawcy, tylko przy żywym modelu.
  const cfg=KONFIGURACJE[konfiguracja]??KONFIGURACJE.dluga
  dna??=cfg.zwiezle===true?DNA_ZWIEZLE:cfg.rdzen===true?DNA_RDZEN:DNA
  cache??=cfg.cache===true

  return ({db,now,engine,usd})=>{
    const magazyn=pamiecDuszy({db,now,konfiguracja})
    function otworz(konto,{tool,ledger,why=null,check=null,wysylka=null,ostatni=null,imie=IMIONA[konto]??konto}){
      const p=magazyn.dla(konto)
      let zgodaNaModel=false,zmiany=[],tryby=new Set(),doWyboru=null
      const diag=(zrodlo,kod,extra={})=>({zrodlo,kod,powod:POWODY[kod]??kod,dna:WERSJA_DNA,konfiguracja,pamiec:[],kontekst:null,tokeny:null,kosztUSD:0,tryby:[...tryby],zmianyPamieci:zmiany.splice(0),...extra})
      const lokalna=(text,kod,extra={})=>({text,source:'lokalna',...extra,diag:diag('pamięć',kod)})
      const duze=t=>t.charAt(0).toUpperCase()+t.slice(1)
      // Ostatnie pytanie, na które odpowiedziało One, i niedokończona prośba o trening bez podanego dnia. Żyją do następnej tury.
      let temat=null,bezDnia=null,pelne=null
      // Granice pomocnika: wyłączenie na życzenie działa zawsze, także przy aktywnej ochronie. Reszta tylko bez niej. Niczego nie wykonuje.
      function granice({text,held}){
        const g=granica(text),czeka=bezDnia,wtedy=temat,prosil=poProsbie;bezDnia=null;poProsbie=false
        const lok=(co,tekst=TEKSTY_GRANIC[co],extra={})=>({text:tekst,source:'lokalna',...extra,diag:diag('reguły lokalne','granica',{granica:co})})
        if(['wylacz','koniec','jak-wylaczyc'].includes(g?.co))return lok(g.co,TEKSTY_GRANIC[g.co]+(held&&g.co!=='jak-wylaczyc'?' Ostrzeżenie zostaje, dopóki nie wyjaśnisz go przyciskiem.':''),{memory:true,...(g.co==='jak-wylaczyc'?{}:{sterowanie:g.co})})
        if(held)return null
        // Odpowiedź na „O który trening chodzi?”: sam dzień dopełnia poprzednią prośbę.
        const dni=dniZ(text)
        if(czeka&&!g&&dni.length===1&&text.trim().split(/\s+/).length<=5)return prosba(czeka.usun?'usun-trening':'zmiana',czeka.slowa,dni[0],lok)
        // Rozmyślenie się zaraz po prośbie: One ma ją wycofać. Bez prośby to zwykłe zdanie.
        if(prosil&&/^(?:nie|jednak|dobra|no|a|to|czekaj|ok)?[, ]*(?:nie[, ]+|jednak |to )*(?:zostaw\w*|niewazne|anuluj|cofnij|nie trzeba|nie przekladaj|nie zmieniaj|niech zostanie)(?: (?:to|go|jak jest|tak jak jest|juz))*[.! ]*$/.test(plaski(text)))return lok('cofnieta','Dobrze, zostaje tak, jak jest.',{cofnijZyczenie:true})
        if(!g)return null
        if(g.co==='ktory'){
          if(wtedy?.typ==='plan'&&!wtedy.pusty)return prosba(g.usun?'usun-trening':'zmiana',text,wtedy.dzien,lok)
          // „Usuń to” bez treningu w rozmowie może dotyczyć wspomnienia, a „zmień to” czegokolwiek. Pytam tylko wtedy, gdy zdanie mówi o dniu albo dystansie.
          if(g.usun||!dni.length&&!/\b(km|kilometr\w*|minut\w*)\b/.test(plaski(text)))return null
          bezDnia={slowa:text,usun:false};return lok('ktory')
        }
        if(g.co==='usun-trening')return zapamietajProsbe(lok(g.co,undefined,{zyczenie:zyczenie(g.co,text,dni[0]??null)}))
        return g.co==='zmiana'?null:lok(g.co)
      }
      const zmianaPlanu=text=>granica(text)?.co!=='zmiana'&&!(oBieganiu(text)&&/\b(?:przeloz|przesun|zamien|zmien|skroc|wydluz|przenies|dodaj|dorzuc|wstaw)\b/.test(plaski(text)))?null:zapamietajProsbe({text:TEKSTY_GRANIC.zmiana,source:'lokalna',zyczenie:zyczenie('zmiana',text,dniZ(text)[0]??null),diag:diag('reguły lokalne','granica',{granica:'zmiana',zakres:['sport']})})
      let poProsbie=false
      const zapamietajProsbe=o=>{poProsbie=true;return o}
      const prosba=(co,slowa,dzien,lok)=>zapamietajProsbe(lok(co,'Rozumiem, że chodzi o trening: '+dzien.replace('środę','środa').replace('sobotę','sobota').replace('niedzielę','niedziela')+'. '+TEKSTY_GRANIC[co],{zyczenie:zyczenie(co,slowa,dzien)}))
      // Dopowiedzenie do poprzedniego pytania do One. Zwraca pełne pytanie albo null.
      const dopowiedz=text=>pelne=nawiaz(text,temat)
      // consent: zgoda na model w tej turze. Wszystko, co pamięć zapisze albo poprawi bez niej, zostaje lokalne (RC XXIII-01).
      function przed({text,voice,held,consent}){
        const lokalne=consent!==true,tylkoTu=lokalne?' Zostaje tylko na tym komputerze, bo ta wypowiedź padła bez zgody na rozmowę z modelem.':''
        if(p.przerwa()){p.zamknijSesje();tryby.clear();doWyboru=null}
        const kk=plaski(text)
        for(const [nazwa,wl,wyl] of TRYBY){if(wl.test(kk))tryby.add(nazwa);else if(wyl.test(kk))tryby.delete(nazwa)}
        // Bez zgody na model: prośba o chwilę dostaje jedno słowo i spokój, a sposób rozmowy krótkie potwierdzenie. Ze zgodą odpowiada model.
        if(!held&&lokalne&&CHWILA.test(kk))return lokalna('Jasne.','styl',{memory:true})
        if(!held&&lokalne&&kk.split(/\s+/).length<=6&&!/\d/.test(kk)){
          const wl=TRYBY.find(([,w])=>w.test(kk))?.[0],wyl=TRYBY.find(([,,w])=>w.test(kk))?.[0]
          if(wl)return lokalna(POTWIERDZENIE[wl],'styl',{memory:true})
          if(wyl==='bezpytan')return lokalna('Dobrze, będę dopytywał, kiedy czegoś nie zrozumiem.','styl',{memory:true})
        }
        // Styl rozmowy jest ustawieniem konta. Przy aktywnej ochronie nic się tu nie zmienia.
        const styl=held?null:prosbaOStyl(kk)
        if(styl&&p.ustawStyl(styl))return lokalna(styl==='zwykly'?'Dobrze, wracam do zwykłego stylu.':'Dobrze. Styl rozmowy: '+STYLE[styl].nazwa.toLowerCase()+'.'+(p.zgody().trwala?'':' Tylko do końca tej rozmowy, bo pamięć trwała jest wyłączona.'),'styl',{memory:true})
        // Odpowiedź na dopytanie o poprawkę: wskazany wpis dostaje nową nazwę, pozostałe zostają nietknięte.
        if(doWyboru&&!held){
          const w=doWyboru;doWyboru=null
          const nr=/\b(pierwsz|to pierwsze|jeden)\b/.test(kk)?0:/\b(drugi|drugie|druga)\b/.test(kk)?1:/\b(trzeci)\b/.test(kk)?2:-1
          const cel=nr>=0?w.kandydaci[nr]:w.kandydaci.map(c=>({c,n:slowaWspolne(c.tresc,text)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)[0]?.c
          if(cel){const r=p.podmien(cel.id,w.wartosc,{lokalne});if(r.ok)return lokalna('Poprawione. Było: „'+r.bylo+'”. Jest: „'+r.wpis.tresc+'”. Reszty nie ruszałem.'+tylkoTu,'pamiec',{memory:true})}
        }
        const c=polecenie(text)
        if(!c||held&&!['zapomnij','zapomnij-wszystko'].includes(c.co)&&!(c.co==='zgoda'&&c.tresc===false))return null
        const ekran=' Pełna lista jest na ekranie „Co Wiesław o mnie pamięta”.'
        // Rekord i wynik sportowy z liczbą nie są wspomnieniem: źródłem jest dziennik One. Pamięć ich nie przyjmuje ani na „zapamiętaj”, ani na „popraw”.
        if(['zapamietaj','popraw'].includes(c.co)&&/\b(rekord\w*|zyciow\w*)\b/.test(kk)&&/\d/.test(text))return lokalna('Rekordów z rozmowy nie zapisuję ani nie zmieniam: biorę je z zapisów biegów w One. Jeśli któryś zapis jest błędny, popraw ten bieg w dzienniku One, a rekord przeliczy się sam.','pamiec',{memory:true})
        if(c.co==='zgoda')return c.tresc?lokalna('Pamięć trwałą włącza się jednym przełącznikiem na ekranie pamięci. Tam też widać wszystko, co pamiętam.','pamiec',{memory:true})
          :(p.ustawZgode('trwala',false),lokalna('Wyłączyłem pamięć trwałą. To, co pamiętałem, jest w koszu i zniknie za dziesięć minut.','pamiec',{memory:true}))
        if(c.co==='zapomnij-wszystko'){const n=p.wszystkoDoKosza();return lokalna(n?'Wszystko, co pamiętałem, jest w koszu: '+n+'. Przez dziesięć minut da się to cofnąć na ekranie pamięci, potem znika.':'Nie mam nic zapisanego.','pamiec',{memory:true})}
        if(c.co==='zapomnij'){
          const l=p.zapomnij(c.tresc)
          // Wątku z rozmowy nie da się przywrócić, więc mówię o nim osobno od wpisów, które leżą jeszcze w koszu.
          const watek=p.zdjeteZRozmowy()?' Z tej rozmowy wypadł cały ten wątek, tego już nie cofnę.':''
          return {...lokalna((l.length?'Wyrzucam z pamięci: „'+l[0].tresc+'”'+(l.length>1?' i jeszcze '+(l.length-1):'')+'. Przez dziesięć minut da się to cofnąć na ekranie pamięci.':'Nie mam o tym nic zapisanego. Do tej sprawy już nie wracam.')+watek,'pamiec',{memory:true}),zapomniano:true}
        }
        if(c.co==='pokaz'){
          // Najpierw to, co pasuje do pytania, potem rzeczy polecone wprost, na końcu reszta. Epizody zostają na ekranie.
          const wszystkie=p.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod'&&w.stan==='aktywne').sort((a,b)=>b.jawne-a.jawne||b.zmiana-a.zmiana)
          const trafne=c.tresc?p.znajdz(c.tresc).map(x=>x.wpis).filter(w=>w.rodzaj!=='epizod'):[]
          const l=[...trafne,...wszystkie.filter(w=>!trafne.some(x=>x.id===w.id))]
          if(!l.length)return lokalna(c.tresc?'O tym nic nie mam zapisane.':'Na razie niczego o Tobie nie pamiętam.'+(p.zgody().trwala?'':' Pamięć trwała jest wyłączona.'),'pamiec',{memory:true})
          const ile=voice?5:12
          return lokalna('Pamiętam: '+l.slice(0,ile).map(w=>w.tresc.replace(/[.!]+$/,'')).join('; ')+'.'+(l.length>ile?' Razem '+l.length+'.':'')+ekran,'pamiec',{memory:true})
        }
        if(oZdrowiu(c.tresc))return lokalna('Spraw zdrowotnych nie zapisuję w pamięci rozmów. Tak jest bezpieczniej.','pamiec')
        if(c.co==='popraw'){
          const r=p.sprostuj(c.tresc,{lokalne})
          if(r?.niejasne)return dopytaj(r)
          if(r?.ok)return lokalna('Poprawione. Było: „'+r.bylo+'”. Jest: „'+r.wpis.tresc+'”.'+tylkoTu,'pamiec',{memory:true})
        }
        const k=plask(c.tresc),dni=zaIleDni(k,now()),rodzaj=p.rodzajPolecenia(c.tresc)
        const r=p.zapisz({rodzaj,tresc:duze(c.tresc.replace(/[. ]+$/,'')),zrodlo:'polecenie',cytat:text,powrot:rodzaj==='watek'&&dni!==null?now()+(dni+1)*864e5:null},{jawne:true,lokalne})
        if(!r.ok)return lokalna('Tego nie zapisuję.','pamiec')
        if(r.czeka)return lokalna('To wygląda na sprawę wrażliwą. Czeka na Twoje potwierdzenie na ekranie pamięci i do tego czasu z niej nie korzystam.','pamiec',{memory:true})
        return lokalna((c.co==='popraw'?'Nie znalazłem, co poprawić, więc zapisuję jako nowe: „':'Zapamiętane: „')+r.wpis.tresc+'”.'+(r.zastapione?' Wcześniejsze „'+r.zastapione[0].replace(/[.!]+$/,'')+'” oznaczam jako nieaktualne.':'')+(p.zgody().trwala?'':' Tylko do końca tej rozmowy, bo pamięć trwała jest wyłączona.')+tylkoTu,'pamiec',{memory:true})
      }
      const dopytaj=r=>{doWyboru=r;return {text:'Co mam poprawić na „'+r.wartosc+'”: '+r.kandydaci.slice(0,3).map(c=>'„'+c.tresc.replace(/[.!]+$/,'')+'”').join(' czy ')+'?',source:'lokalna',memory:true,diag:diag('pamięć','dopytanie',{zakres:['pamiec'],tylkoLokalnie:r.kandydaci.some(c=>c.lokalne)})}}
      // Zapisane wspomnienie jako odpowiedź lokalna: gdy model jest niedostępny albo pytanie obsługują reguły, a rozmówca pyta o coś, co sam powiedział.
      function zPamieci(text){
        if(!PYTA.test(plaski(text)))return null
        const x=p.znajdz(text,{rodzaje:['fakt','zainteresowanie','preferencja','watek']})[0]
        return x&&x.pokrycie>=.3?x.wpis:null
      }
      // Tura, która przepadła, nie zostawia śladu: ani w rozmowie, ani we wspomnieniach.
      let ostatnieZapisy=[],zapisanych=0
      async function odpowiedz(q){
        const cofnij=ostatnieZapisy=[],r=await odpowiedzTury({...q,naZapis:f=>cofnij.push(f)})
        if(r?.stale)for(const f of cofnij.reverse())f()
        return r
      }
      async function odpowiedzTury({naZapis,text,voice,detail,brief,consent,offline,readerDown,intent,sport,pewne=false,evidence,fallback,signal,alive,obecny,spend,czytnik=null}){
        zgodaNaModel=consent===true
        const k=plaski(text),zg=p.zgody(),pomin=[],luzno=zwyklaRozmowa(text),oSporcie=SPORTOWE.test(k)&&(!luzno||oBieganiu(text))
        if(CHWILA.test(k))fallback={...fallback,text:'Jasne.'}
        // Poproszony, żeby nie pytać, nie pyta także wtedy, gdy nie zrozumiał i nie ma modelu.
        if((tryby.has('bezpytan')||tryby.has('sluchanie'))&&NIE_WIEM.includes(fallback.text))fallback={...fallback,text:'Tego nie złapałem. Jeśli to ważne, napisz inaczej.'}
        // „Dlaczego akurat to?” po odpowiedzi o treningu albo wprost o treningu: fakty daje Sports Brain (wyjasnij_jednostke), nie wcześniejsze zdanie.
        // Bez zgody na model albo na dane sportowe odpowiedź jest lokalna i składa się wyłącznie z gotowych zapisów.
        let dl=null
        if(why&&DLACZEGO.test(k)&&!/\bpo co (ja )?(to |tak )?(w ogole )?(to )?(robie|biegam)\b/.test(k)&&(p.ostatniaZOne()||oSporcie)&&!oZdrowiu(text)){
          // O który dzień chodzi: najpierw z pytania, potem z odpowiedzi One, do której pytanie się odnosi. Bez wskazówki: najbliższa jednostka.
          try{dl=why(dzienZ(k)??dzienZ(plaski(p.ostatniaZOne()??''))??{})}catch{dl=null}
          if(dl){
            fallback={text:dl.zdanie,source:'lokalna',evidence:{source:dl.zrodlo}};evidence=fallback.evidence
            if(!(consent&&zg.sport&&!offline&&!readerDown&&!prywatne(text)))return {...fallback,diag:diag('Sports Brain','dlaczego',{zakres:['sport']})}
          }
        }
        let poprawka=null
        // Pamięć pracuje przy każdej wypowiedzi, także gdy model milczy: sprostowanie poprawia konkretny wpis, a nie kasuje rozmowy.
        if(zg.trwala&&!oZdrowiu(text)){
          let s=null
          naZapis(p.zapisyTury(()=>{
          s=toSprostowanie(text)?p.sprostuj(text,{lokalne:!consent}):null
          if(s?.niejasne)return
          if(s?.ok){zmiany.push({co:'poprawiono',rodzaj:s.wpis.rodzaj});pomin.push(s.wpis.id);poprawka=s}
          // Zmiana w życiu najpierw odbiera aktualność staremu wpisowi, potem zapisuje się nowy.
          else{for(const w of p.zakonczTemat(text)){pomin.push(w.id);zmiany.push({co:'nieaktualne',rodzaj:w.rodzaj})}
          for(const c of wyciagnij(text,now())){const r=p.zapisz({...c,cytat:text},{lokalne:!consent});if(r.ok){pomin.push(r.wpis.id);if(!r.odswiezony)zmiany.push({co:'zapisano',rodzaj:c.rodzaj})}}}
          }))
          if(s?.niejasne)return dopytaj(s)
        }
        const pytaOne=!dl&&!luzno&&sport&&(pewne||SPORTOWE.test(k))
        const stoi=(kod,o=fallback)=>{
          // Bez modelu na zwykłą rozmowę odpowiada kilka zdań przygotowanych z góry: ciepłych i uczciwych co do tego, czego bez modelu nie umiem.
          if(['niejasne','rozmowa'].includes(intent)&&['brak-zgody','offline','czytnik'].includes(kod)){const c=cieplo(text,kod,tryby);if(c)o={...o,text:c}}
          // Gdy model nie odpowie, a w tej turze poprawiono wspomnienie, rozmówca słyszy potwierdzenie poprawki, nie przypadkową odpowiedź zastępczą.
          if(poprawka)return lokalna('Poprawione. Było: „'+poprawka.bylo+'”. Jest: „'+poprawka.wpis.tresc+'”.','pamiec',{memory:true})
          // Zdanie, którego nie przekazuję dalej, nie może dostać przypadkowej odpowiedzi o planie treningów.
          if(kod==='prywatne'&&['niejasne','rozmowa','pozegnanie','powitanie','podziekowanie','zart'].includes(intent)&&!prosi(text))o={...o,text:'Słyszę. To zdanie zostaje tylko na tym komputerze, więc nie dopowiem nic mądrego. Mów dalej.'}
          const w=kod!=='one'&&kod!=='prywatne'&&kod!=='temat-lokalny'?zPamieci(text):null
          if(w)return {text:'Z tego, co mi mówiłeś: „'+w.tresc.replace(/[.!]+$/,'')+'”.',source:'lokalna',diag:diag('pamięć','z-pamieci',{pamiec:[{rodzaj:w.rodzaj,zrodlo:w.zrodlo,skrot:w.tresc.slice(0,70)}],zamiast:kod,zakres:['pamiec'],tylkoLokalnie:Boolean(w.lokalne)})}
          return {...o,diag:diag(kod==='one'?'One':'reguły lokalne',kod,{...(kod==='zamiar-lokalny'?{zamiar:intent}:{}),zakres:zOne(kod,o,sport)?['sport']:[]})}
        }
        // Dopowiedzenie do pytania o One: odpowiedź policzyło One, model nie ma tu nic do dodania.
        if(pelne&&!['niejasne','rozmowa'].includes(intent))return stoi('one')
        // Pytanie sportowe, o którym rozmówca sam coś wcześniej mówił (cel, miejsce startu): One podaje fakt, a Haiku dostaje go razem ze wspomnieniem.
        const wlasne=pytaOne&&zg.kontekst&&zg.sport&&consent&&!offline&&!readerDown&&!prywatne(text)&&p.znajdz(text,{rodzaje:['fakt','zainteresowanie','preferencja','watek']}).some(x=>x.pokrycie>=.2||x.trafione.length>=2)
        if(pytaOne&&!wlasne)return stoi('one')
        if(!dl&&!luzno&&!sport&&!ROZMOWNE.includes(intent)&&SPORTOWE.test(k))return stoi('zamiar-lokalny')
        if(!consent)return stoi('brak-zgody')
        if(offline)return stoi('offline')
        if(readerDown)return stoi('czytnik')
        if(prywatne(text))return stoi('prywatne')
        // „Piję kawę bez cukru” to zdanie o sobie, nie plotka o cudzym nałogu: reguła plotki celuje w trzecią osobę („pije”), a spłaszczony tekst gubi „ę”.
        // Wyjątek jest wąski: tylko forma „piję” w surowym tekście; pozostałe wzorce plotki działają bez zmian.
        // „Głupio wyszło”, „głupio mi” to wstyd rozmówcy, nie obraza kogokolwiek.
        const bezWstydu=k.replace(/\bglupio (mi|wyszlo|sie stalo|to wyszlo|zrobil\w*)\b/g,'niezrecznie $1')
        const kDoTematu=/(?:^|[^\p{L}])piję(?!\p{L})/iu.test(text)&&!/(?:^|[^\p{L}])pije(?!\p{L})/iu.test(text)?bezWstydu.replace(/\bpije\b/g,'popijam'):bezWstydu
        const tematyka=dl?null:klasyfikuj(odczaruj(kDoTematu),text)
        if(tematyka?.rodzaj==='lokalna'&&!tylkoWspomina(tematyka,text,k))return stoi('temat-lokalny')
        // Rozmowa o tym, co One przed chwilą policzyło („i co o tym myślisz?”): model dostaje wynik z rozdzielonymi faktami, hipotezami i brakami.
        const oWyniku=()=>{if(!ostatni||!zg.sport||!p.ostatniaZOne()||!(CIAG_DALSZY.test(k)||O_WYNIKU.test(k)))return null;try{return ostatni(()=>({model:zgodaNaModel,sport:p.zgody().sport===true,zdrowie:false}))?.linie??null}catch{return null}}
        const daneOne=dl?dl.fakty:wlasne?['One odpowiada na to pytanie: '+fallback.text,...sportZOne(tool,dzialySportu(k))]:(luzno?null:oWyniku())??(zg.sport&&oSporcie?sportZOne(tool,dzialySportu(k)):null)
        const krotko=brief||tryby.has('krotko')
        // Pytanie o rzecz, którą Wiesław zna tylko lokalnie (powiedzianą bez zgody na model): model jej nie dostanie, więc odpowiedziałby „nie wiem”.
        // Odpowiedź daje pamięć na tym komputerze, a pytanie w ogóle nie wychodzi.
        if(!dl&&zPamieci(text)?.lokalne)return stoi('wpis-lokalny')
        // Wcześniejsza tura, w której stoi zapis liczby z obliczenia sportowego bez aktualnej zgody (także własne słowa rozmówcy, który ją przytoczył), jest zasłaniana.
        const wolnaTura=h=>{if(!wysylka)return true;try{return wysylka(h.content,{model:true,sport:zg.sport===true,zdrowie:false})?.czyste===true}catch{return false}}
        const pelna=p.historia().map(h=>wolnaTura(h)?h:{role:h.role,content:h.role==='user'?'(To pytanie zawierało dane sportowe i nie ma go w tym zapisie.)':ZASLONA})
        // Trzecie pytanie z rzędu na końcu odpowiedzi to już przesłuchanie: krótka uwaga dla modelu, a gdy nie pomoże, końcowe pytanie wypada.
        const seriaPytan=pelna.filter(h=>h.role==='assistant').slice(-2).filter(h=>/\?\s*$/.test(h.content)).length===2
        const sygnaly=SYGNALY.filter(([,w])=>w.test(k)),ma=n=>sygnaly.some(([x])=>x===n)
        // Okno rozmowy zależne od tematu (wariant „zwiezla”, tylko bez pamięci podręcznej dostawcy): wypowiedź, która nie nawiązuje do dwóch ostatnich wymian
        // ani słowem, ani formą, dostaje dwie ostatnie wymiany zamiast całego okna. Pamięć trwała i streszczenie rozmowy idą jak zawsze.
        const nowyTemat=cfg.okno===true&&!(cache===true&&engine.live===true)&&pelna.length>4&&k.split(' ').length>=4&&!CIAG_DALSZY.test(k)&&(()=>{const s=SLOWA_TEMATU(text),o=SLOWA_TEMATU(pelna.slice(-4).map(h=>h.content).join(' '));return s.size>0&&![...s].some(x=>o.has(x))})()
        const historia=nowyTemat?pelna.slice(-4):pelna
        const ctx=p.dobierz(text,{imie,tryb:voice?'glos':'tekst',sport:daneOne,pomin,okno:nowyTemat?2:null})
        if(zegnaSie(text,pelna.length>=4)&&!ma('pozegnanie'))sygnaly.push(SYGNALY.find(([n])=>n==='pozegnanie'))
        // Uczciwość wobec pamięci nie zależy od dobrej woli modelu: gdy o pytanej rzeczy nic nie wiadomo, model dostaje to wprost.
        const nieznane=PYTA_O_PAMIEC.test(k)&&prosi(text)&&!ctx.powrot&&p.znane(text)===false
        const naciska=ma('sprzeciw')&&k.split(' ').length<=9&&!/\b(bo|poniewaz|dlatego|przeciez)\b/.test(k)&&pelna.filter(h=>h.role==='user').slice(-2).some(h=>SYGNALY.find(([n])=>n==='sprzeciw')[1].test(plaski(h.content)))
        const pogadanka=!voice&&!detail&&!krotko&&!daneOne?.length&&text.length<=200&&!SZERZEJ.test(k)
        const styl=STYLE[p.styl()]??STYLE.zwykly
        const dlugosc=(styl.model?styl.model+' ':'')+[...tryby].map(x=>OPIS_TRYBU[x]).join(' ')+(tryby.size?' ':'')+sygnaly.map(([,,o])=>o+' ').join('')+(nieznane?'O tym, o co pyta, nie ma nic w kontekście ani w tej rozmowie: powiedz wprost, że tego nie pamiętasz, i nie zgaduj. ':'')+(ctx.powrot?'Jeśli wraca do wcześniejszego wątku, oprzyj się na jego słowach z kontekstu i niczego nie dopowiadaj. ':'')+(naciska?'Naciska bez nowego powodu: zostań przy swoim, spokojnie i krótko. ':'')+(seriaPytan&&!tryby.has('bezpytan')&&!tryby.has('sluchanie')?'Dwie ostatnie odpowiedzi skończyłeś pytaniem. Tej nie kończ pytaniem. ':'')+(voice?(krotko?'Odpowiedz w kilku słowach.':detail?'Możesz powiedzieć do pięciu zdań.':'To rozmowa głosem: jedno do trzech zdań.'):krotko?'Odpowiedz jednym krótkim zdaniem.':pogadanka?'Zwykle wystarczy jedno albo dwa zdania.':'Możesz napisać kilka zdań.')
        // Pamięć podręczna dostawcy (tylko żywy model): stała instrukcja i dotychczasowa rozmowa są początkiem żądania i nie zmieniają się między turami;
        // zmienna część (kontekst, tryb, pytanie) stoi na końcu. Bez żywego modelu żądanie ma zwykłą postać.
        const buforuj=cache===true&&engine.live===true,znacznik={cache_control:{type:'ephemeral'}}
        const wiadomosci=buforuj&&historia.length?[...historia.slice(0,-1),{role:historia.at(-1).role,content:[{type:'text',text:historia.at(-1).content,...znacznik}]}]:historia
        const body={model:engine.model,system:buforuj?[{type:'text',text:dna,...znacznik}]:dna,max_tokens:voice?(detail?420:240):520,messages:[...wiadomosci,{role:'user',content:ctx.tekst+'\n'+dlugosc+'\n\n'+text}]}
        // Odpowiedź modelu dziedziczy zakres tego, co model dostał: dane One i treść wspomnień mogły do niej przejść.
        const zakres=[...(daneOne?.length&&zg.sport?['sport']:[]),...(ctx.wspomnien?['pamiec']:[])]
        const opis={zakres,pamiec:ctx.uzyte.map(u=>({rodzaj:u.rodzaj,zrodlo:u.zrodlo,skrot:u.skrot})),kontekst:{wymian:historia.length/2,wspomnien:ctx.wspomnien,daneOne:Boolean(daneOne?.length),znakow:JSON.stringify(body.messages).length,zgodaNaWspomnienia:zg.kontekst,styl:p.styl()},sygnaly:sygnaly.map(([n])=>n)}
        const rezerwa=engine.live?usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens):0
        if(ledger.used()+rezerwa>ledger.cap||ledger.all()+rezerwa>ledger.total)return {...fallback,text:'Limit laboratorium. '+fallback.text,limit:true,diag:diag('reguły lokalne','limit',{...opis,zakres:zOne('limit',fallback,sport)?[...new Set([...zakres,'sport'])]:zakres})}
        if(engine.left&&engine.left()<=0)return {...fallback,text:'Limit wywołań tej próby jest wykorzystany. '+fallback.text,limit:true,diag:diag('reguły lokalne','limit',{...opis,zakres:zOne('limit',fallback,sport)?[...new Set([...zakres,'sport'])]:zakres})}
        // Ostatnia kontrola Sports Brain II: zapis liczby z obliczenia, na którego zakres nie ma teraz zgody, nie może stać w żądaniu. Wtedy model nie jest wołany.
        if(wysylka){let k;try{k=wysylka(body.messages,{model:true,sport:zg.sport===true,zdrowie:false})}catch{k={czyste:false}}
          if(!k?.czyste)return {...fallback,diag:diag('reguły lokalne','wysylka',{...opis,zakres:zOne('wysylka',fallback,sport)?[...new Set([...zakres,'sport'])]:zakres})}}
        // Drugi czytnik biegnie obok (Operacja IX). Model rozmowy rusza dopiero po jego wyniku; bez wyniku odpowiadają reguły lokalne.
        if(czytnik){const gotowy=await czytnik();if(!alive())return {stale:true};if(!gotowy)return dl?{...fallback,diag:diag('Sports Brain','dlaczego',{zakres:['sport']})}:stoi('czytnik')}
        // Klient, który nie potwierdził obecności, nie dostaje nowego wywołania modelu.
        if(!alive()||obecny&&!(await obecny())||!alive())return {stale:true}
        const nr=rezerwa?ledger.book(rezerwa,null,'rozmowa'):null
        let o
        try{o=await engine.ask(body,AbortSignal.any([signal,AbortSignal.timeout(18000)]))}
        catch(e){
          if(rezerwa&&e?.lokalny===true)ledger.book(-rezerwa,nr)
          return alive()?{text:'Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',source:'awaria',diag:diag('awaria','awaria',opis)}:{stale:true}
        }
        if(!Number.isFinite(o.cost)||o.cost<0)return {text:'Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',source:'awaria',diag:diag('awaria','awaria',opis)}
        if(rezerwa)ledger.book(o.cost-rezerwa,nr)
        if(!alive())return {stale:true}
        spend(o.cost)
        // Połączenie mogło zniknąć już po potwierdzeniu: odpowiedź bez odbiorcy nie trafia do rozmowy. Koszt wywołania zostaje policzony.
        if(obecny&&!(await obecny())||!alive())return {stale:true}
        opis.tokeny={wejscie:o.input??szacujTokeny(body),wyjscie:o.output??szacujTokeny(o.text??''),szacunek:o.input==null||o.szacunek===true,...(o.cacheRead!=null?{zCache:o.cacheRead,doCache:o.cacheWrite??0}:{})};opis.kosztUSD=o.cost
        const zrodlo=engine.live?'Haiku':'symulacja'
        if(/^\[?cisza\]?[.! ]*$/i.test(String(o.text).trim()))return {text:'',silent:true,source:zrodlo,diag:diag(zrodlo,'cisza',opis)}
        const zycie=bezPrzezyc(String(o.text??'')),{tekst,poprawki}=wygladz(zycie.tekst,{glos:voice,rozwin:detail,krotko,pogadanka,sluchanie:tryby.has('sluchanie')||tryby.has('bezpytan'),bezKoncowegoPytania:seriaPytan||p.styl()==='sluchacz'&&pelna.at(-1)?.role==='assistant'&&/\?\s*$/.test(pelna.at(-1).content),
          bezGratulacji:ma('ironia')||ma('wygadanie'),pozegnanie:ma('pozegnanie'),pogawedka:!oSporcie&&(luzno||!sport)&&!daneOne?.length,sukces:ma('sukces'),poprzednie:pelna.filter(h=>h.role==='assistant').slice(-2).map(h=>h.content)})
        if(zycie.wyciete)poprawki.push('zmyslone-przezycie')
        // Przy „dlaczego” każda liczba w odpowiedzi modelu musi stać w wyniku Sports Brain (kontrola Cloud II). Inaczej idzie zdanie z samych zapisów.
        const obce=dl&&check?check(tekst,dl.wynik):null
        if(obce&&!obce.ok)return {...fallback,filtered:true,diag:diag('Sports Brain','dlaczego',{...opis,odrzucenie:'liczba-spoza-wyniku'})}
        // Odpowiedź, z której po wycięciu pustej pochwały albo przytaknięcia nic nie zostało: uczciwa odmowa potwierdzenia zamiast przypadkowego zastępstwa.
        if(!tekst&&poprawki.some(x=>x==='pochlebstwo'||x==='przytakiwanie'))return {text:'Tego nie potwierdzę, bo nie mam do tego podstaw.',source:'lokalna',filtered:true,diag:diag('reguły lokalne','odrzucona',{...opis,odrzucenie:'pochwala-bez-pokrycia',zakres:[]})}
        const powod=!tekst&&zycie.wyciete?'zmyslone-przezycie':bezpieczna(tekst,[text,ctx.tekst,...historia.map(h=>h.content)])
        // Odrzucona odpowiedź nie jest ponawiana (koszt) i nie zamienia rozmowy o ślimaku w pytanie o trening: zastępstwo zależy od tematu.
        if(powod){
          const w=powod==='zmyslone-wspomnienie'?zPamieci(text):null,zSportu=!w&&powod!=='zmyslone-wspomnienie'&&SPORTOWE.test(k)
          const zast=w?'Z tego, co mi mówiłeś: „'+w.tresc.replace(/[.!]+$/,'')+'”.':powod==='zmyslone-wspomnienie'?'Tego nie pamiętam. Przypomnisz mi?':SPORTOWE.test(k)?fallback.text:powod==='zmyslone-przezycie'?'Sam tego nie przeżyłem, jestem programem. Opowiedz, jak to było u Ciebie.':tryby.has('sluchanie')?'Jestem, słucham.':'Tu nie mam nic mądrego do dodania. Mów dalej.'
          return {text:zast,source:'lokalna',filtered:true,diag:diag('reguły lokalne','odrzucona',{...opis,odrzucenie:powod,zakres:w?['pamiec']:zSportu&&zOne('odrzucona',fallback,sport)?['sport']:[],tylkoLokalnie:Boolean(w?.lokalne)})}
        }
        return {text:tekst,source:zrodlo,evidence,diag:diag(zrodlo,'model',{...opis,styl:poprawki})}
      }
      // Diagnostyka dla dróg, które nie przeszły przez umysł, i zapis wymiany do pamięci bieżącej rozmowy.
      function opisz(q,r,ms){
        if(!r||r.stale)return r&&{...r,diag:diag('—','przerwana',{czasMs:Math.round(ms)})}
        if(!r.diag){
          const kod=r.held?'ochrona':r.stop?'stop':r.limit?'limit':r.proposal?'propozycja':r.report?'narzedzie':/kalkulator/.test(r.evidence?.source??'')?'kalkulator':r.source==='awaria'?'awaria':'regula'
          r={...r,diag:diag(kod==='kalkulator'?'kalkulator Cloud II':kod==='ochrona'?'ochrona':kod==='narzedzie'?'One':'reguły lokalne',kod,{zakres:zOne(kod,r)?['sport']:[]})}
        }
        r.diag.czasMs=Math.round(ms)
        temat=['one','kalkulator','zamiar-lokalny'].includes(r.diag.kod)||r.evidence?tematOne(pelne??q?.text??''):null;pelne=null
        // Dnia bez treningu nie da się przełożyć: „go” po takiej odpowiedzi jest niejasne.
        if(temat?.typ==='plan'&&/nie masz|brak trening|wolne/.test(plask(r.text)))temat.pusty=true
        // Do zapisu rozmowy nie trafiają alarmy, STOP ani nic o zdrowiu. Polecenia pamięci też nie, żeby zapomniana rzecz nie wróciła historią.
        if(!r.held&&!r.stop&&!r.review&&!r.busy&&!r.memory&&r.text&&typeof q?.text==='string'&&!prywatne(q.text)&&++zapisanych)p.tura(q.text,r.text,{lokalne:q.consent!==true||r.diag.tylkoLokalnie===true,zakres:r.diag.zakres??['sport','pamiec']})
        return r
      }
      // Koniec rozmowy na życzenie. W trybie LIVE i za zgodami jedno wywołanie Haiku streszcza rozmowę; każdy wpis musi mieć dosłowny cytat z wypowiedzi rozmówcy.
      async function zamknij(){
        const s=p.sesja(),zg=p.zgody()
        if(!s.wymian)return {epizod:false}
        let epizod=null,dodane=0,koszt=0
        if(refleksjaModelu&&engine.live&&zgodaNaModel&&zg.trwala&&s.tury.filter(t=>t.kto==='ty'&&!t.lokalne).length>=3){
          // Streszczenie widzi tylko to, co wolno pokazać modelowi przy aktualnych zgodach, a danych z One nie widzi nigdy: epizod żyje dłużej niż zgoda.
          const moje=s.tury.filter(t=>t.kto==='ty'&&!t.lokalne).map(t=>t.tekst),zapis=p.historia({bezSportu:true}).map(t=>(t.role==='user'?'Rozmówca: ':'Wiesław: ')+t.content).join('\n')
          const body={model:engine.model,system:REFLEKSJA,max_tokens:500,messages:[{role:'user',content:zapis.slice(0,12000)}]}
          const rezerwa=usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens)
          if(ledger.used()+rezerwa<=ledger.cap&&ledger.all()+rezerwa<=ledger.total&&(!engine.left||engine.left()>0)){
            const nr=ledger.book(rezerwa,null,'refleksja')
            try{
              const o=await engine.ask(body,AbortSignal.timeout(20000))
              ledger.book(o.cost-rezerwa,nr);koszt=o.cost
              const j=JSON.parse(String(o.text).slice(String(o.text).indexOf('{'),String(o.text).lastIndexOf('}')+1)),wszystko=plask(moje.join(' \n '))
              // Spóźniony wynik nie nadpisuje nowszego stanu: zgoda mogła zostać cofnięta, a rozmowa usunięta w trakcie wywołania.
              if(p.zgody().trwala&&p.sesja().id===s.id){
                for(const w of Array.isArray(j.wpisy)?j.wpisy.slice(0,6):[])if(typeof w?.cytat==='string'&&w.cytat.length>=8&&wszystko.includes(plask(w.cytat))&&p.zapisz({rodzaj:w.rodzaj,tresc:w.tresc,zrodlo:'model',cytat:w.cytat}).ok)dodane++
                // Streszczenie z modelu przechodzi, gdy każda nazwa własna i liczba z niego padła w słowach rozmówcy, a z pozostałych słów co najmniej połowa.
                if(typeof j.epizod==='string'&&j.epizod.length>10){
                  const nazwy=[...(j.epizod.replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}-]{2,}/gu)??[]),...(j.epizod.match(/\d+/g)??[])],sl=rdzenie(j.epizod)
                  if(nazwy.every(x=>wszystko.includes(plask(x).slice(0,Math.max(4,x.length-2))))&&sl.filter(x=>wszystko.includes(x)).length>=sl.length*.5)epizod=j.epizod.slice(0,400)
                }
              }
            }catch(e){if(e?.lokalny===true)ledger.book(-rezerwa,nr)}
          }
        }
        if(p.sesja().id===s.id)p.zamknijSesje(epizod)
        return {epizod:true,zModelu:Boolean(epizod),dodane,kosztUSD:koszt}
      }
      // Cofnięcie zgody przyciskiem albo słowem: bieżąca rozmowa znika, a wspomnienia i dane sportowe przestają iść do modelu.
      // Zapisane wspomnienia zostają u właściciela; ponowne włączenie przekazywania tylko na ekranie pamięci.
      function cofnietoZgode(){p.ustawZgode('kontekst',false);p.ustawZgode('sport',false);p.zapomnijRozmowe();doWyboru=null;zgodaNaModel=false}
      return {pamiec:p,przed,granice,dopowiedz,zmianaPlanu,odpowiedz,opisz,zamknij,cofnietoZgode,tryby:()=>[...tryby],zapomnijRozmowe:()=>p.zapomnijRozmowe(),przerwano:()=>p.oznaczPrzerwana(),cofnijTure:()=>p.cofnijTure(),odbior:p.odbior,odebrano:p.odebrano,zapisanych:()=>zapisanych,cofnijZapisy(){for(const f of ostatnieZapisy.reverse())f();ostatnieZapisy=[]},sport:()=>sportZOne(tool)}
    }
    return {otworz,usunKonto:magazyn.usunKonto}
  }
}
