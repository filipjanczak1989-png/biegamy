// Pytania o to, co było w jakimś czasie. Trzy osobne decyzje: jaki to okres (od, do), o jaką miarę chodzi i skąd wziąć dane. Źródło jest zawsze jedno:
// raport dziennika dla dokładnie tych dni. Wcześniej okres zgadywała każda reguła z osobna i „ostatnie 7 dni” bywało tygodniem, miesiącem albo ostatnim
// biegiem (Reality Check VI, 29.12.2026). Tutaj nie ma zdań na pamięć: nowy sposób nazwania okresu dopisuje się w jednym miejscu.
import {plaski,km,czas,dni,przesun} from './lokalne.mjs'
import {podstawaTempa,bezPodstawy,O_TEMPO,O_POSTOJE,zdanieOTempieOkresu,zdanieOPostojachOkresu} from './tempo.mjs'

const MIESIACE=['stycz','lut','mar[cz]','kwie[ct]','maj','czerw','lip[ci]','sierp','wrzes','pazdz','listop','grud'],MSC='('+MIESIACE.map(m=>m+'[a-z]*').join('|')+')'
const DOPELNIACZ=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
const MIANOWNIK=['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień']
const W_DNIU=['w niedzielę','w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę'],TYG=[/^niedziel/,/^poniedzial/,/^wtor/,/^srod/,/^czwart/,/^piat/,/^sobot/]
const SLOWEM={jeden:1,jedna:1,dwa:2,dwie:2,dwoch:2,trzy:3,trzech:3,cztery:4,czterech:4,piec:5,pieciu:5,szesc:6,szesciu:6,siedem:7,siedmiu:7,osiem:8,osmiu:8,dziewiec:9,dziesiec:10,dziesieciu:10,dwanascie:12,czternascie:14,czternastu:14,pietnascie:15,dwadziescia:20,trzydziesci:30,trzydziestu:30}
const LICZBA='(\\d{1,3}|'+Object.keys(SLOWEM).join('|')+')',ILE_SLOWNIE={2:'dwa',3:'trzy',5:'pięć',7:'siedem',10:'dziesięć',14:'czternaście',30:'trzydzieści'}
const DAWNY='(?:zeszl|ubiegl|poprzedni|minion)',iso=(r,m,d)=>r+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')
const jest=d=>Number.isFinite(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d
const dzienTyg=d=>new Date(d+'T12:00:00Z').getUTCDay(),poniedzialek=d=>przesun(d,-(dzienTyg(d)+6)%7)
const miesiac=(r,m)=>{const x=new Date(Date.UTC(r,m-1,1)),od=x.toISOString().slice(0,10);return {od,do:new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).toISOString().slice(0,10)}}
const DATA='(\\d{1,2})(?:\\.(\\d{1,2})(?!\\d)|\\.?(?:-?go)?\\s*'+MSC+')?\\.?(?:\\s*(20\\d\\d))?',LACZNIK='\\s*(?:-|–|—|do|a|i)\\s*'
const nrMiesiaca=s=>MIESIACE.findIndex(m=>new RegExp('^'+m).test(s))+1
const liczba=s=>Number(s)||SLOWEM[s]||0
// Data bez roku to ostatnia taka, która już była.
function dzien(d,m,rok,dzis){
  for(const r of rok?[+rok]:[+dzis.slice(0,4),+dzis.slice(0,4)-1]){const x=iso(r,m,d);if(jest(x)&&(rok||x<=dzis))return x}
  return null
}
const wDzien=(od,doDnia)=>'od '+(od.slice(0,7)===doDnia.slice(0,7)?+od.slice(8):dataSlownie(od,od.slice(0,4)!==doDnia.slice(0,4)))+' do '+dataSlownie(doDnia)
const dataSlownie=(d,rok=false)=>+d.slice(8)+' '+DOPELNIACZ[d.slice(5,7)-1]+(rok?' '+d.slice(0,4):'')

// Okres z tekstu bez polskich znaków. null: nie ma w nim żadnego minionego okresu.
export function znajdzOkres(t,dzis){
  const o=(od,doDnia,typ,wiecej={})=>od&&doDnia&&od<=doDnia&&od<=dzis?{od,do:doDnia>dzis?dzis:doDnia,typ,trwa:doDnia>=dzis&&typ!=='dni',...wiecej}:null
  let m
  // 1. Od daty do daty, w każdym zwykłym zapisie. Miesiąc wystarczy raz.
  if(m=/\b(20\d\d-\d\d-\d\d)\b.*?\b(20\d\d-\d\d-\d\d)\b/.exec(t))return jest(m[1])&&jest(m[2])?o(m[1],m[2],'zakres'):null
  if(m=new RegExp('\\b'+DATA+LACZNIK+DATA).exec(t)){
    const mb=m[6]?+m[6]:m[7]?nrMiesiaca(m[7]):0,ma=m[2]?+m[2]:m[3]?nrMiesiaca(m[3]):mb&&+m[1]>+m[5]?(mb+10)%12+1:mb
    // Dwie liczby bez miesiąca to nie są daty: „od 5 do 10 km”.
    if(mb){const b=dzien(m[5],mb,m[8],dzis)??dzien(m[5],mb,dzis.slice(0,4),dzis);return o(b&&dzien(m[1],ma,m[4],b),b,'zakres')}
  }
  // 2. Od jakiejś chwili do dziś.
  if(m=/\bod poczatku (tygodnia|miesiaca|roku)\b/.exec(t))return o(m[1]==='tygodnia'?poniedzialek(dzis):m[1]==='miesiaca'?dzis.slice(0,8)+'01':dzis.slice(0,4)+'-01-01',dzis,'zakres',{otwarty:true})
  if(m=new RegExp('\\bod (\\d{1,2})\\.?\\s*'+MSC+'(?:\\s*(20\\d\\d))?').exec(t))return o(dzien(m[1],nrMiesiaca(m[2]),m[3],dzis),dzis,'zakres',{otwarty:true})
  if(m=/\bod (niedziel\w*|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piatk\w*|sobot\w*)/.exec(t)){const n=TYG.findIndex(w=>w.test(m[1]));return o(przesun(dzis,-((dzienTyg(dzis)-n+7)%7)),dzis,'zakres',{otwarty:true})}
  // 3. Ostatnie N dni, tygodni albo miesięcy. Kończą się dzisiaj, chyba że ktoś dzień dzisiejszy wyłączył.
  const koniec=/\b(bez|nie licz\w*|pomij\w*) (dzis|dnia dzisiejszego)/.test(t)?przesun(dzis,-1):dzis
  if(m=new RegExp('\\b(?:ostatni\\w*|przez|w ciagu|z)\\s+(?:ostatni\\w*\\s+)?'+LICZBA+'\\s+(dni|dzien|tyg\\w*|mies\\w*)').exec(t)??new RegExp('\\b'+LICZBA+'\\s+ostatni\\w*\\s+(dni|tyg\\w*|mies\\w*)').exec(t)){
    const n=liczba(m[1]),ile=/^dni|^dzien/.test(m[2])?n:/^tyg/.test(m[2])?n*7:null
    if(!n||n>366)return null
    if(ile===null){const x=new Date(koniec+'T12:00:00Z');x.setUTCMonth(x.getUTCMonth()-n);return o(przesun(x.toISOString().slice(0,10),1),koniec,'dni')}
    return ile<=1100?o(przesun(koniec,1-ile),koniec,'dni',{dni:ile}):null
  }
  if(/\bostatni\w* miesiac|\bostatnim miesiacu|\bostatniego miesiaca/.test(t))return o(przesun(koniec,-29),koniec,'dni',{dni:30})
  // 4. Tygodnie kalendarzowe, od poniedziałku.
  const pon=poniedzialek(dzis),tydzien=n=>o(przesun(pon,-7*n),przesun(pon,6-7*n),'tydzien',{ile:n})
  if(/\bprzedostatni\w* tyg|\b(dwa|2) tygodnie temu/.test(t))return tydzien(2)
  if(new RegExp('\\b(?:'+DAWNY+'\\w*|ostatni(?!(?:e|ch) )\\w*) (?:pelny\\w* |caly\\w* |zamkniet\\w* )?(?:tydzien|tygodni(?:u|a|em|owi)?)\\b|\\btydzien temu\\b').test(t))return tydzien(1)
  if(/\b(ten|tego|tym|biezac\w*|obecn\w*|aktualn\w*) (?:tydzien|tygodni\w*)\b/.test(t))return tydzien(0)
  if(/\b(minal|uplynal|zlecial)\w*\b.*\btydzien\b|\btydzien\b.*\b(minal|uplynal|zlecial)\w*\b/.test(t))return tydzien(dzienTyg(dzis)===0?0:1)
  // 5. Miesiące: względne i z nazwy, z rokiem albo bez.
  const [r,mm]=[+dzis.slice(0,4),+dzis.slice(5,7)],mies=(rok,n)=>{const x=miesiac(rok,n);return o(x.od,x.do,'miesiac')}
  if(new RegExp('\\b'+DAWNY+'\\w* miesiac|\\bmiesiac temu').test(t))return mies(r,mm-1)
  if(/\b(ten|tego|tym|biezac\w*|obecn\w*) miesiac/.test(t))return mies(r,mm)
  if(!new RegExp('\\d\\.?\\s*'+MSC).test(t)&&(m=new RegExp('\\b'+MSC+'\\b(?:\\s*(20\\d\\d))?').exec(t))&&nrMiesiaca(m[1])&&!/^(maja|maja\w+|mart\w*|lipa|lipn\w*)$/.test(m[1])){const n=nrMiesiaca(m[1]);return mies(m[2]?+m[2]:new RegExp(DAWNY+'\\w* rok').test(t)?r-1:n>mm?r-1:r,n)}
  // 6. Lata.
  if(new RegExp('\\b'+DAWNY+'\\w* rok|\\brok temu').test(t))return o(r-1+'-01-01',r-1+'-12-31','rok')
  if(/\b(ten|tym|biezac\w*|obecn\w*) rok/.test(t))return o(r+'-01-01',r+'-12-31','rok')
  if(m=/\b(?:w |rok(?:u)? )(20\d\d)\b|\b(20\d\d) rok/.exec(t))return o((m[1]??m[2])+'-01-01',(m[1]??m[2])+'-12-31','rok')
  // 7. Weekend i pojedyncze dni.
  if(/\bweekend/.test(t)&&!/przyszl|nastepn|najblizsz/.test(t)){const s=przesun(dzis,-((dzienTyg(dzis)+1)%7));return o(s,przesun(s,1),'zakres')}
  if(m=new RegExp('\\b(\\d{1,2})\\.?\\s*'+MSC+'(?:\\s*(20\\d\\d))?').exec(t)){const d=dzien(m[1],nrMiesiaca(m[2]),m[3],dzis);return o(d,d,'dzien')}
  if(/\bprzedwczoraj/.test(t))return o(przesun(dzis,-2),przesun(dzis,-2),'dzien')
  if(/\bwczoraj/.test(t))return o(przesun(dzis,-1),przesun(dzis,-1),'dzien')
  return null
}

const MIARY=[
  ['najdluzszy',/najdluzsz/],
  ['tempo',/\bsredni\w* temp|\btemp\w* sredni|\bjaki\w* (mialem |mialam |bylo )?(srednie )?temp/],
  ['czas',/\b(ile|jak dlugo)\b.*\b(godzin\w*|minut\w*|czasu)\b|\bjak dlugo (bieg|trenow)/],
  ['liczba',/\b(ile|jak czesto)\b.*\b(razy|bieg(?:ow|i)?|trening\w*|jednostek|wyjsc)\b|\bliczb\w* (bieg|trening)/],
  ['km',/\bile\b.*\b(km|kilometr\w*|przebieg\w*|wybieg\w*|pobieg\w*|nabieg\w*|bieg(?:al|l)\w*|zrobil\w*|wyszlo|bylo|mam|metr\w*)\b|\bile (km|kilometr)|\bkilometraz|\bdystans\w*\b|\b(?:na|prze|po|wy)?bieg(?:al|l)\w*|\b(suma|sume|lacznie|razem)\b.*\b(km|kilometr)|\bkilometr\w*|\bkm\b/],
  ['calosc',/\bpodsum|\braport|\bjak\b.*\b(poszl\w*|poszedl|minal|wypadl\w*|wyglad\w*|bylo|idzie|szlo|leci|uplynal|zlecial|tam)\b|\bopowiedz|\bco (zrobil|pobieg|wybieg|udalo)\w*|\bpokaz\b/]
]
const PRZYSZLE=/\bplan|\bzaplan|\bmam (do|na|w planie)|\bczeka|\bbede|\bbedzie|\bprzyszl|\bnastepn|\bpowinn|\bzamierz|\bchce|\bzostalo|\bjeszcze|\bdo (celu|startu|zawodow)|\bcel\w*\b|\bbrakuj|\bdo \d+ ?(?:km|kilometr)/
const INNE=/\bsen\b|\bsnu\b|\bspal|\bjedz|\bjadl|\bzjadl|kalori|\bwag[aei]\b|silown|\bsil(a|y|e|owy\w*|owe\w*)\b|\bserii?\b|punkt|tetn|hrv|kadenc|\bmoc\b|\bform[aeyi]\b|\btsb|\bctl|zmecz|regenerac|zajec|karnet|wizyt|zespol|grup|zawodni|trener|dlaczego|czemu|interwal|odcink|podbieg|\bbol|rower|plywa|world|akcj|ulic|fabian|zawod|\bstart|rekord|najlepsz|najszybsz|medal|odznak|\bzl\b|\bbut|odczuc|obciazen|na (dzien|tydzien|miesiac)\b|tygodniowo|dziennie|\btrend|postep|prognoz|gotow|\bnie\b|za (duzo|malo|szybko)|\bkto\b|znajom|szybk|woln|spokojn/
const POROWNAJ=/\bporown|\bwiecej\b|\bmniej\b|\bniz\b|\bwobec\b|\bw stosunku/
const SAM_OKRES=new RegExp('^(?:(?:a|no|to|w|we|z|ze|za|od|do|i|ten|tego|tym|ostatni\\w*|'+DAWNY+'\\w*|przez|ciagu|dni|dzien|tydzien|tygodni\\w*|miesiac\\w*|rok\\w*|dzis\\w*|teraz|weekend\\w*|caly|pelny|poczatku|\\d+|'+Object.keys(SLOWEM).join('|')+'|'+MSC+') ?)+$')
export const miara=t=>MIARY.find(([,w])=>w.test(t))?.[0]??null
// Bieżący tydzień, miesiąc, rok, jeden dzień i „od poniedziałku” mają od dawna własne, sprawdzone odpowiedzi z celem i planem. Zostają przy nich, a stąd
// rozmowa bierze sam okres, żeby „a tydzień wcześniej?” wiedziało, o czym mowa.
const MAJA_REGULE=(o,co)=>o.typ==='dzien'||(o.typ==='miesiac'||o.typ==='rok'&&o.trwa||o.typ==='tydzien'&&o.ile===0||o.otwarty)&&['km','liczba','calosc'].includes(co)
const ZAMKNIETE=/^(?:\w+ )?czy\b|\bprzekroczy|\bjuz\b|\b\d+ ?(?:km|kilometr)/
// Pytanie o okres: pełne albo dopytanie do poprzedniego. przed: {od,do,typ,miara} z tej samej rozmowy.
// miara 'tempo' niesie podstawę w nazwie: 'tempo-ruch', 'tempo-calosc' albo samo 'tempo', gdy pytanie jej nie nazywa. Dzięki temu „a z poprzedniego?”
// pamięta, o które tempo chodziło. Słowa o postojach schodzą ze zdania przed rozpoznaniem okresu, bo „nie licząc postojów” to nie przeczenie,
// a „od startu do mety” to nie pytanie o start (RC8-01).
const JAKIE_TEMPO=/\bsredni\w* temp|\btemp\w* sredni|\b(?:w jakim|jakim|jakie|jaki|podaj|powiedz|ile)\b/
// Sprostowanie i powrót do tematu: „chodziło mi o zeszły tydzień”, „wróćmy do biegania, a w zeszłym tygodniu?”. Liczy się to, co stoi po nich.
const SPROSTOWANIE=/^(?:(?:nie|a|ale|no|sorry|przepraszam) )*(?:(?:chodzilo|chodzi) mi o|(?:mialem|mialam) na mysli|pytam o|pytalem o|pytalam o|(?:wracamy|wrocmy|wracajac) do biegania) (?=\S)/
export function pytanieOOkres(tekst,dzis,przed=null){
  const t1=plaski(tekst).replace(/[?!,;]/g,' ').replace(/\s+/g,' ').trim(),t0=przed?t1.replace(SPROSTOWANIE,'a '):t1,pod=podstawaTempa(t0),oTempo=O_TEMPO.test(t0),postoje=O_POSTOJE.test(t0)&&!oTempo,byloTempo=/^tempo|^postoje$/.test(przed?.miara??'')
  if(!oTempo&&!postoje&&!(byloTempo&&(pod||/\bsredni/.test(t0))))return okresZPytania(t0,dzis,przed)
  const t=bezPodstawy(t0),slow=t0.split(' ').length,ile=postoje?'postoje':'tempo'+(pod?'-'+pod:'')
  if(PRZYSZLE.test(t)||INNE.test(t)||ZAMKNIETE.test(t)||POROWNAJ.test(t)||/\bbieg\w* temp|\btempow/.test(t))return null
  const okres=znajdzOkres(t,dzis)
  if(okres&&okres.typ!=='dzien'&&(postoje||oTempo&&(pod||JAKIE_TEMPO.test(t0))))return {...okres,miara:ile}
  // „Tempo ostatniego biegu” to pytanie o jeden wpis, także zaraz po rozmowie o tygodniu.
  if(!byloTempo||okres?.typ==='dzien'||slow>8||/\bostatni\w* (?:\w+ )?(?:bieg|trening|wpis)|\b(?:bieg|trening)\w* ostatni|\bostatnio\b|\bwczoraj|\bdzis\w*/.test(t))return null
  // Dopytanie do odpowiedzi o tempo okresu: „a bez postojów?”, „a całkowite?”, „jak wygląda średnia z całego tygodnia?”.
  const ten=okres??(/\btydzien|\btygodni/.test(t)&&!/\b(?:tydzien|tygodni\w*) (?:temu|wczesniej)/.test(t)?znajdzOkres('ten tydzien',dzis):{od:przed.od,do:przed.do,typ:przed.typ,trwa:przed.trwa,ile:przed.ile,dni:przed.dni})
  return ten?{...ten,miara:postoje?'postoje':pod?'tempo-'+pod:przed.miara==='postoje'?'tempo':przed.miara,zRozmowy:true}:null
}
function okresZPytania(t,dzis,przed){
  const slow=t.split(' ').length
  if(PRZYSZLE.test(t)||INNE.test(t)||ZAMKNIETE.test(t)&&!POROWNAJ.test(t))return null
  if(POROWNAJ.test(t)){
    const c=t.split(/ (?:z|ze|niz|wobec|do) (?=\S)/),a=znajdzOkres(c[0],dzis)??(przed&&/^(?:a )?porownaj(?: (?:to|go|je))?$/.test(c[0])?{od:przed.od,do:przed.do,typ:przed.typ,trwa:przed.trwa,ile:przed.ile}:null)
    if(!a||c.length<2)return null
    const reszta=c.slice(1).join(' '),b=znajdzOkres(reszta,dzis)??(new RegExp('^'+DAWNY+'\\w*$').test(reszta)?wczesniejszy(a):zaimek(reszta,a.typ,dzis))
    return b?{...a,miara:'porownanie',drugi:b,...(przed&&!znajdzOkres(c[0],dzis)?{zRozmowy:true}:{})}:null
  }
  if(/\b(ile|kilometr\w*|km|kilometraz)\b/.test(t)&&/\btygodniowo\b|\bsrednio (?:w|na) (?:tydzien|tygodni\w*)/.test(t)){const p=poniedzialek(dzis);return {od:przesun(p,-28),do:przesun(p,-1),typ:'zakres',trwa:false,miara:'srednia',zReguly:/\b(?:biegam|robie)\b/.test(t)?undefined:true}}
  // Sam okres („ostatnie siedem dni”) to prośba o podsumowanie.
  const okres=znajdzOkres(t,dzis),co=miara(t)??(okres&&okres.typ!=='dzien'&&!przed&&slow<=6&&SAM_OKRES.test(t)?'calosc':null)
  if(okres&&co&&(okres.typ!=='dzien'||['km','czas','liczba'].includes(co)))return {...okres,miara:co,...(MAJA_REGULE(okres,co)?{zReguly:true}:{})}
  if(!przed||slow>7||okres?.typ==='dzien'||/\b(tygodniow|miesieczn|dzienn|roczn)/.test(t)||!okres&&/\b(?:miesiac|rok|dzien|weekend)\b|\b(?:jutr|pojutrz|dzis|poniedzial|wtor|srod|czwart|piat|sobot|niedziel)|\bpo nim\b/.test(t))return null
  const lacznik=/^(a|no|to|i|ale|oraz|ok|dobra)\b/.test(t)
  if(okres&&(lacznik||SAM_OKRES.test(t))&&okres.typ!=='dzien')return {...okres,miara:przed.miara,zRozmowy:true}
  const ten=!co&&zaimek(t.replace(/^(?:(?:a|no|to|i|ale) )+/,''),przed.typ,dzis)
  if(ten)return {...ten,miara:przed.miara,zRozmowy:true}
  if(!lacznik&&slow>3)return null
  if(new RegExp('\\b(wczesniej|przedtem|przed tym|'+DAWNY+'\\w*)\\b').test(t)&&!co){const x=wczesniejszy(przed);return {...x,miara:przed.miara,zRozmowy:true}}
  return co&&co!=='calosc'&&(lacznik||slow<=3)?{od:przed.od,do:przed.do,typ:przed.typ,trwa:przed.trwa,ile:przed.ile,dni:przed.dni,miara:co,zRozmowy:true}:null
}
// „W zeszłym”, „w tym”: rzeczownik padł wcześniej, więc dokładamy ten sam rodzaj okresu.
function zaimek(t,typ,dzis){
  const m=new RegExp('^(?:w |ze? )?('+DAWNY+'\\w*|ostatni\\w*|ten|tym|biezac\\w*)$').exec(t),rzecz={tydzien:'tydzien',miesiac:'miesiac',rok:'rok'}[typ]
  return m&&rzecz?znajdzOkres(m[1]+' '+rzecz,dzis):null
}
// Taki sam okres tuż przed podanym.
export function wczesniejszy(x){
  if(x.typ==='miesiac'){const m=miesiac(+x.od.slice(0,4),+x.od.slice(5,7)-1);return {...m,typ:'miesiac',trwa:false}}
  if(x.typ==='rok'){const r=+x.od.slice(0,4)-1;return {od:r+'-01-01',do:r+'-12-31',typ:'rok',trwa:false}}
  if(x.typ==='tydzien')return {od:przesun(x.od,-7),do:przesun(x.od,-1),typ:'tydzien',trwa:false,ile:(x.ile??0)+1}
  const n=dni(x.od,x.do)+1
  return {od:przesun(x.od,-n),do:przesun(x.od,-1),typ:'zakres',trwa:false}
}
const odmiana=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c),biegow=n=>odmiana(n,'bieg','biegi','biegów')
const dokladnie=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
function nazwa(x,dzis){
  if(x.typ==='dzien')return dataSlownie(x.od)
  if(x.typ==='tydzien')return (x.ile===0?'Ten tydzień':x.ile===1?'Zeszły tydzień':x.ile===2?'Dwa tygodnie temu':'Tydzień')+', '+wDzien(x.od,x.do)
  if(x.typ==='miesiac')return MIANOWNIK[x.od.slice(5,7)-1]+(x.od.slice(0,4)!==dzis.slice(0,4)?' '+x.od.slice(0,4):'')+(x.trwa?' do dziś':'')
  if(x.typ==='rok')return 'Rok '+x.od.slice(0,4)+(x.trwa?' do dziś':'')
  if(x.typ==='dni'&&x.dni)return 'Ostatnie '+(x.dni%7===0&&x.dni>7?odmiana(x.dni/7,'tydzień','tygodnie','tygodni').replace(/^2 /,'dwa ').replace(/^3 /,'trzy ').replace(/^4 /,'cztery '):(ILE_SLOWNIE[x.dni]??x.dni)+' dni')+', '+wDzien(x.od,x.do)
  const z=wDzien(x.od,x.do)
  return z[0].toUpperCase()+z.slice(1)
}
// d: odczyty Wiesława. Odpowiedź zaczyna się od tego, o co człowiek pytał.
export async function odpowiedzOOkresie(d,p){
  const czytaj=async x=>(await d('zakres',x.od+'/'+x.do)),r=await czytaj(p)
  if(!r?.okres)return null
  const o=r.okres,b=o.bieg??{},n=b.ile??0,m=b.metry??0,s=b.czas??0,ty=!d.trener,gdzie=nazwa(p,d.dzis)
  if(p.miara==='porownanie'){
    const drugi=(await czytaj(p.drugi))?.okres
    if(!drugi)return null
    const m2=drugi.bieg?.metry??0,x=m-m2
    return gdzie+': '+dokladnie(m)+' ('+biegow(n)+'). '+nazwa(p.drugi,d.dzis)+': '+dokladnie(m2)+' ('+biegow(drugi.bieg?.ile??0)+'). '+(!n?'Na razie nie ma czego porównać.':Math.abs(x)<100?'Wyszło tyle samo.':'To '+dokladnie(Math.abs(x))+(x>0?' więcej':' mniej')+'.')+(p.trwa&&!p.drugi.trwa?' Ten pierwszy okres jeszcze trwa.':'')
  }
  if(!n)return gdzie+': '+(ty?'nie masz':'zawodnik nie ma')+(p.trwa?' jeszcze':'')+' biegów w dzienniku.'
  if(p.miara==='srednia')return 'Średnio '+dokladnie(Math.round(m/4))+' tygodniowo. Liczę cztery ostatnie pełne tygodnie, '+wDzien(p.od,p.do)+': '+biegow(n)+', '+dokladnie(m)+'.'
  const naj=o.najdluzszy?dokladnie(o.najdluzszy.metry)+(dni(p.od,p.do)<7?' '+W_DNIU[dzienTyg(o.najdluzszy.dzien)]:', '+dataSlownie(o.najdluzszy.dzien)):null
  if(p.miara==='najdluzszy')return gdzie+': najdłuższy bieg to '+naj+'.'
  if(p.miara==='postoje')return zdanieOPostojachOkresu(o,gdzie)
  if(/^tempo/.test(p.miara))return zdanieOTempieOkresu(o,gdzie,p.miara.split('-')[1]??null)
  if(p.miara==='czas')return s?gdzie+': '+czas(s)+' biegania, '+biegow(n)+' i '+dokladnie(m)+'.':null
  if(p.miara==='liczba')return gdzie+': '+biegow(n)+', razem '+dokladnie(m)+'.'
  if(p.miara==='km')return gdzie+': '+dokladnie(m)+', '+biegow(n)+'.'
  const w=(p.typ==='miesiac'&&!p.trwa?(await czytaj(wczesniejszy(p)))?.okres:r.poprzedni)?.bieg?.metry??0,x=m-w,obok=p.typ==='tydzien'?'tydzień wcześniej':p.typ==='miesiac'?'miesiąc wcześniej':null,plan=o.plan
  return gdzie+': '+biegow(n)+', razem '+dokladnie(m)+(s?' w '+czas(s):'')+'.'+(n>1&&naj?' Najdłuższy: '+naj+'.':'')+(plan?.jednostek&&!p.trwa?' Z planu wykonane '+plan.wykonane+' z '+plan.jednostek+'.':'')+
    (obok&&!p.trwa&&w?Math.abs(x)<500?' Tyle samo co '+obok+'.':' To o '+km(Math.abs(x))+(x>0?' więcej':' mniej')+' niż '+obok+'.':'')+(ty&&p.typ==='tydzien'&&p.ile===1?' Mogę też pokazać, co zostało na ten tydzień.':'')
}
