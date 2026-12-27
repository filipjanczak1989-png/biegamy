// Pamięć bieżącej rozmowy (Wiesław Next, etap 7). Trzyma tylko to, co pozwala nie powtarzać kontekstu: o czym rozmawiamy,
// o którym dniu i czy Wiesław właśnie o coś dopytał. Żadnych treści odpowiedzi, żadnych liczb, żadnych danych o zdrowiu.
// Wyjątek: prośba o zmianę, której czegoś brakuje albo z której przed chwilą powstała propozycja, czeka na jedną następną wiadomość
// (dokoncz i popraw w dzialania.mjs).
// Żyje w pamięci procesu, wygasa po 30 minutach ciszy i nie trafia do bazy: to nie jest historia rozmów (pamiec.mjs).
// Rozmowa trenera o jednym zawodniku ma osobny stan, który znika razem z sesją rozmowy.
import {TEMATY,tematy,niepelne,dzienZTekstu} from './jezyk.mjs'
import {plaski} from './lokalne.mjs'

export const CISZA=30*60000,LIMIT_STANOW=5000
export function stanyRozmow({zegar=Date.now}={}){
  const m=new Map()
  return {
    wez(klucz){
      const s=m.get(klucz)
      if(!s||zegar()-s.czas>CISZA){m.delete(klucz);return null}
      return s
    },
    zapisz(klucz,stan){
      // Ograniczenie rozmiaru: najstarszy stan ustępuje. Mapa trzyma kolejność wstawiania.
      m.delete(klucz)
      if(m.size>=LIMIT_STANOW)m.delete(m.keys().next().value)
      m.set(klucz,{...stan,czas:zegar()})
    },
    usun(prefiks){for(const k of [...m.keys()])if(k.startsWith(prefiks))m.delete(k)},
    ile:()=>m.size
  }
}

// O co Wiesław pyta, gdy dopytanie przychodzi bez wcześniejszej rozmowy.
const DO_WYBORU={porownanie:['ostatni-trening','interwaly','postepy'],tetno:['interwaly','regeneracja'],zmiana:['interwaly','kilometraz','forma'],dlaczego:['ostatni-trening','interwaly']}
const PYTANIE_O={porownanie:'Co mam porównać:',tetno:'Tętno z czego:',zmiana:'W czym szukamy zmiany:',dlaczego:'O który trening pytasz:'}
// Prośba o działanie nigdy nie jest dopytaniem: ma własne reguły i własne pytania o brakujące dane.
const AKCJA=/^(dodaj|przesun|przeloz|przenies|ustaw|zmien cel|zapisz|zaplanuj|wpisz|dopisz|zlec|usun|pokaz|przygotuj|oglos|utworz)\b/
const TRYBY=[['zmiana',/\bco (bys|byscie|by pan|by pani|byl?bys)?\s*(tu |w tym |teraz )?(zmieni|poprawi|zrobi)|\bco (radzisz|doradzasz|proponujesz|sugerujesz|dalej|teraz|z tym)\b|\bjak to poprawic|\bco zmienic/],['porownanie',/\bporown|\bpoprzedni|\bwczesniej|\bniz ostatnio|\bwobec\b|\bna tle\b/],
  ['tetno',/\btetn(o|a|em|ie)\b/],['dlaczego',/\bdlaczego|\bczemu|\bskad to\b/]]
// Pytanie w trybie: jak dopytanie brzmi jako pełne zdanie dla reguł.
const pelne=(temat,tryb)=>tryb==='dlaczego'?'dlaczego '+(temat==='interwaly'?'interwaly poszly gorzej':'ostatni trening poszedl gorzej'):TEMATY[temat].pytanie

// Zdanie eliptyczne: po odjęciu łączników, słów dopytania i dnia nie zostaje żadne słowo z treścią. „A tętno?” i „To co byś zmienił?” tak,
// „Dlaczego dzisiejszy trening poszedł gorzej?” nie: to pełne pytanie, które ma własne reguły.
const PUSTE=new Set(['a','to','no','i','ale','oraz','czyli','w','we','z','ze','na','o','co','bys','byscie','sie','mi','ten','ta','te','tym','tych','tu','jak','czy','u','po','do','od','teraz','by','niz','tam','tego','z','cos','jeszcze','wtedy','porownaniu','porownaj','porownanie','poprzednimi','poprzednim','poprzednia','poprzednie','wczesniej','wczesniejszymi','tetno','tetna','tetnem','tetnie','zmienil','zmienila','zmienic','poprawil','poprawic','radzisz','doradzasz','proponujesz','sugerujesz','dalej','dlaczego','czemu','zrobil','zrobic','ostatnio','wobec','tle'])
export const eliptyczne=(kanon,dzis)=>kanon.replace(/[?!.,]/g,' ').split(/\s+/).filter(Boolean).every(s=>PUSTE.has(s)||/^(dzis|dzisiaj|jutro|pojutrze|wczoraj|przedwczoraj)/.test(s)||/^(poniedzial|wtor|srod|czwart|piat|sobot|niedziel)/.test(s))
// Zdanie + stan rozmowy → zdanie pełne, temat, dzień i tryb dopytania. Niczego nie czyta i nie odpowiada.
const O_TAMTYM=/^(?:(?:a|to|no|dobra|ok|prosze|nie \w+ tylko),? )*(skroc|wydluz|przesun|przenies|przeloz|usun|skasuj)(?: go| ja| to| ten trening| ten bieg)?(?: ((?:o|do|na) [^,]+))?[.!]*$/
export function dopelnij(kanon,stan,dzis){
  // 1. Odpowiedź na pytanie doprecyzowujące: numer, „pierwsze/drugie” albo słowo z nazwy opcji.
  if(stan?.wybor){
    const t=kanon.trim(),nr=/^(1|pierwsz\w*|to pierwsze)\b/.test(t)?0:/^(2|drug\w*|to drugie)\b/.test(t)?1:/^(3|trzeci\w*|to trzecie)\b/.test(t)?2:-1
    // Wybór słowem jest krótki. Dłuższe zdanie i „nie ten bieg” to już co innego niż odpowiedź na pytanie Wiesława.
    const poSlowie=t.split(' ').length>4||/^nie\b/.test(t)?-1:stan.wybor.findIndex(o=>tematy(t)[0]?.temat===o||plaski(TEMATY[o].nazwa).split(' ').some(s=>s.length>3&&new RegExp('\\b'+s.slice(0,-1)).test(t)))
    const i=nr>=0&&nr<stan.wybor.length?nr:poSlowie
    if(i>=0)return {kanon:pelne(stan.wybor[i],stan.tryb??null),temat:stan.wybor[i],kiedy:stan.kiedy??null,tryb:stan.tryb??null,zKontekstu:true}
  }
  // „A mogę to zrobić jutro?” po rozmowie o planie dnia to prośba o przesunięcie dzisiejszego treningu. Powstanie z niej propozycja
  // do zatwierdzenia, nie zmiana.
  // O którym dniu była mowa, wie wątek: po „Co mam w czwartek?” to czwartkowy trening, a nie dzisiejszy.
  const oDniu=stan?.watek?.co==='plan'?stan.watek.dzien:null,przeloz=stan?.temat==='plan-dnia'||oDniu?/^(a |to |no to |ale )?(czy )?(moge|mozna|da sie|dam rade) (to |go |ja |ten trening )?(zrobic|przelozyc|przesunac|pobiec|przebiec|odrobic)\b.*?\b(jutro|pojutrze|(?:w|we|na) (poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele)|\d{1,2} (?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|wrzesnia|pazdziernika|listopada|grudnia)(?: 20\d{2})?)\b/.exec(kanon):null
  if(przeloz)return {kanon:'przesun '+(oDniu&&oDniu!==dzis?'trening z '+oDniu:'dzisiejszy trening')+' na '+(przeloz[7]??przeloz[6]),temat:'plan-dnia',kiedy:null,tryb:null,zKontekstu:true}
  // „Skróć go do 5 km”, „Usuń ten trening”, „Przesuń na sobotę” po rozmowie o konkretnym dniu: chodzi o tamten trening. Bez niej Wiesław pyta, o który.
  const go=O_TAMTYM.exec(kanon.trim())
  if(go&&(oDniu||!go[2]))return {kanon:go[1]+' '+(!oDniu?'trening':oDniu===dzis?'dzisiejszy trening':'trening z '+oDniu)+(go[2]?' '+go[2]:''),temat:'plan-dnia',kiedy:null,tryb:null,zKontekstu:Boolean(oDniu)}
  const kiedy=dzienZTekstu(kanon,dzis),tryb=TRYBY.find(([,w])=>w.test(kanon))?.[0]??null,wlasny=tematy(kanon)[0]
  // 2. Dopytanie: zdanie niepełne dziedziczy temat rozmowy. Własny, mocny temat w zdaniu zawsze wygrywa z odziedziczonym.
  // Sam dzień jest dopytaniem z łącznikiem („a wczoraj?”, „a w sobotę?”) albo jako jedno, dwa słowa („wczoraj?”). „Co miałam w poniedziałek?” to pełne pytanie.
  // Dopytaniem jest zdanie, które samo nie niesie tematu, a ma jedno z trzech: słowo dopytania („a porównanie?”, „co byś zmienił?”),
  // sam dzień („a wczoraj?”) albo ten sam temat w kilku słowach („a interwały?”). „Hm” ani nowe pytanie o coś innego dopytaniem nie są.
  const slow=kanon.split(' ').filter(Boolean).length,zLacznikiem=/^(a|to|no a|no to|i|ale|oraz|czyli)\b/.test(kanon),bezTematu=!wlasny||wlasny.punkty<2
  const przyszly=/\bjutro|\bpojutrze|\bponiedzial|\bwtor|\bsrod|\bczwart|\bpiat(?=ek|ku|ki|kow)|\bsobot|\bniedziel/.test(kanon)
  if(stan?.temat&&niepelne(kanon)&&!AKCJA.test(kanon)){
    const temat=stan.temat
    // „A jutro?”, „A w sobotę?” przy planie dnia: zostawiamy słowa człowieka, dodajemy tylko to, czego brakuje.
    if(temat==='plan-dnia'&&!tryb&&zLacznikiem&&(kiedy||przyszly)&&tematy(kanon).every(x=>x.temat==='plan-dnia'))
      return {kanon:/plan|co mam/.test(kanon)?kanon:kanon.replace(/^(no )?(a|to|i|ale)\s+/,'')+' co mam w planie',temat,kiedy:null,tryb:null,zKontekstu:true}
    if(tryb&&bezTematu&&eliptyczne(kanon)||kiedy&&(zLacznikiem?slow<=4:slow<=2)&&eliptyczne(kanon)||wlasny?.temat===temat&&slow<=4&&zLacznikiem)return {kanon:pelne(temat,tryb),temat,kiedy:kiedy??stan.kiedy??null,tryb,zKontekstu:true}
  }
  // 3. Dopytanie bez rozmowy: „A w porównaniu z poprzednimi?” jako pierwsze zdanie. Wiesław nie zgaduje, czego dotyczy, tylko pyta.
  if(tryb&&bezTematu&&!stan?.temat&&eliptyczne(kanon)&&!AKCJA.test(kanon)){
    const wybor=DO_WYBORU[tryb]
    return {kanon,temat:null,kiedy,tryb,zKontekstu:false,dopytaj:{wybor,tryb,tresc:PYTANIE_O[tryb]+' '+wybor.map((o,i)=>(i+1)+') '+TEMATY[o].nazwa).join(', ')+'?'}}
  }
  // 4. Zwykłe zdanie: temat z własnych słów.
  return {kanon,temat:wlasny?.punkty>=2?wlasny.temat:null,kiedy,tryb:null,zKontekstu:false}
}

// Krótkie pytanie doprecyzowujące, gdy zdanie pasuje jednakowo do dwóch tematów. Zwraca null, gdy wątpliwości nie ma.
export function watpliwosc(kanon){
  const t=tematy(kanon)
  if(t.length<2||t[0].punkty!==t[1].punkty||t[0].punkty<2)return null
  const [a,b]=[t[0].temat,t[1].temat]
  return {wybor:[a,b],tresc:'Pytasz o '+TEMATY[a].nazwa+' czy o '+TEMATY[b].nazwa+'?'}
}
