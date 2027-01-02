// Złożone przez wieslaw-lab/przy-biegu/zlacz.mjs. Nie edytuj: zmień źródło i złóż ponownie.
import * as z0 from '/sport-science/calosc-biegu.mjs'
import * as z1 from '/sport-science/fakty-biegu.mjs'
import * as z2 from '/sport-science/historia-biegu.mjs'
import * as z3 from '/sport-science/jednostki.mjs'
import * as z4 from '/sport-science/kontekst-biegu.mjs'
import * as z5 from '/sport-science/odpowiedzi-biegu.mjs'
import * as z6 from '/sport-science/panel-biegu.mjs'
import * as z7 from '/sport-science/pytania-biegu.mjs'
import * as z8 from './jezyk.mjs'
import * as z9 from './lokalne.mjs'
import * as z10 from './okresy.mjs'
import * as z11 from './rozpoznanie.mjs'
const Z={"/sport-science/calosc-biegu.mjs":z0,"/sport-science/fakty-biegu.mjs":z1,"/sport-science/historia-biegu.mjs":z2,"/sport-science/jednostki.mjs":z3,"/sport-science/kontekst-biegu.mjs":z4,"/sport-science/odpowiedzi-biegu.mjs":z5,"/sport-science/panel-biegu.mjs":z6,"/sport-science/pytania-biegu.mjs":z7,"/wiechu/jezyk.mjs":z8,"/wiechu/lokalne.mjs":z9,"/wiechu/okresy.mjs":z10,"/wiechu/rozpoznanie.mjs":z11},M={}
// ── /sport-science/walidator-biegu.mjs
M["/sport-science/walidator-biegu.mjs"]=(()=>{
const {czytelny}=Z["/sport-science/jednostki.mjs"]
// Kontrola wypowiedzi o biegu. Każda liczba z jednostką musi mieć źródło w faktach, które dostał mówiący, i stać we właściwym zdaniu.
// Czyta cyfry i słowa. Łapie: liczbę bez źródła, złą jednostkę, zły kontekst (pierwsza zamiast drugiej połowy), odwrócony kierunek różnicy, czas ruchu zamiast całkowitego.
// Nie łapie fałszywego zdania bez liczby. To ograniczenie jest opisane w kontrakcie.

const L='(\\d+(?:[.,]\\d+)?)',n=s=>Number(String(s).replace(',','.')),kropki=s=>/[.,](\d+)$/.exec(s)?.[1].length??0
// [rodzaj, wzór, wartość w jednostce podstawowej, dokładność zapisu]. Kolejność od najdłuższych form.
const WZORY=[
  ['tempo',/(\d{1,2}):(\d{2}) ?(?:min ?)?(?:\/ ?km|na (?:km|kilometr)|min\/km)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['tempo',/(\d{1,2}) ?min\w* (?:i )?(\d{1,2}) ?(?:s|sek\w*) (?:na (?:km|kilometr)|\/ ?km)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['tempo',/(\d{1,2}) ?min\w* na (?:km|kilometr)/g,m=>+m[1]*60,()=>.51],
  ['roznica-tempa',new RegExp(L+' ?(?:s|sek\\w*) ?(?:\\/ ?km|na (?:km|kilometr\\w*))','g'),m=>n(m[1]),m=>kropki(m[1])?.051:.51],
  ['czas',/(\d{1,2}) ?(?:h|godz\w*\.?) (?:i )?(\d{1,2}) ?min\w*(?: (?:i )?(\d{1,2}) ?(?:s\b|sek\w*))?/g,m=>+m[1]*3600+ +m[2]*60+ +(m[3]??0),m=>m[3]?.51:30.1],
  ['czas',/(\d{1,2}):(\d{2}):(\d{2})/g,m=>+m[1]*3600+ +m[2]*60+ +m[3],()=>.51],
  ['czas',/(\d{1,3}) ?min\w* (?:i )?(\d{1,2}) ?(?:s\b|sek\w*)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['czas',/(\d{1,3}):(\d{2})/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['czas',/(\d{1,2}) ?(?:h\b|godz\w*)/g,m=>+m[1]*3600,()=>30.1],['czas',/(\d{1,4}) ?min(?:ut\w*)?\b/g,m=>+m[1]*60,()=>30.1],['czas',/(\d{1,5}) ?(?:s\b|sek\w*)/g,m=>+m[1],()=>.51],
  ['dystans',new RegExp(L+' ?(?:km|kilometr\\w*) (?:i )?(\\d{1,3}) ?m(?:etr\\w*)?\\b','g'),m=>n(m[1])*1000+ +m[2],()=>.51],
  ['predkosc',new RegExp(L+' ?km ?\\/ ?h','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],
  ['dystans',new RegExp(L+' ?(?:km|kilometr(?:y|ow|a)?)\\b(?! ?\\/)','g'),m=>n(m[1])*1000,m=>500*10**-kropki(m[1])+.01],
  ['tetno',new RegExp(L+' ?(?:ud(?:\\.|erze\\w*)?(?: ?(?:\\/ ?min|na min\\w*))?|bpm)','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],
  ['kadencja',new RegExp(L+' ?krok\\w*(?: ?\\/ ?min\\w*| na min\\w*)?','g'),m=>n(m[1]),()=>.51],
  ['procent',new RegExp(L+' ?(?:%|proc\\w*)','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],['moc',new RegExp(L+' ?(?:w\\b|wat\\w*)','g'),m=>n(m[1]),()=>.51],['temp',new RegExp(L+' ?(?:°c|stopni\\w*)','g'),m=>n(m[1]),()=>.51],
  ['krok',new RegExp(L+' ?cm\\b','g'),m=>n(m[1]),()=>.51],['krok-ms',new RegExp(L+' ?ms\\b','g'),m=>n(m[1]),()=>.51],['krok-mm',new RegExp(L+' ?mm\\b','g'),m=>n(m[1]),()=>.051],['dystans',new RegExp(L+' ?m(?:etr\\w*)?\\b','g'),m=>n(m[1]),()=>.51]]
const RODZAJ={'s/km':['tempo','roznica-tempa'],s:['czas'],m:['dystans'],mKrotko:['dystans'],'km/h':['predkosc'],'ud./min':['tetno'],'kroki/min':['kadencja'],'%':['procent'],W:['moc'],'°C':['temp'],cm:['krok'],mm:['krok-mm'],ms:['krok-ms'],'szt.':['liczba']}
// Słowa, które zmieniają znaczenie liczby. Para wyklucza się: liczba z jednej strony nie może stać w zdaniu o drugiej.
const PARY=[[/\bpierwsz\w* polow/,/\bdrug\w* polow/,'tempo-polowa-1','tempo-polowa-2'],[/\bpierwsz\w* cwiart|\bpoczat/,/\bostatni\w* cwiart|\bkoncow/,'tempo-cwiartka-1','tempo-cwiartka-4'],[/\bprzed\b/,/\bpotem\b|\bpozniej\b|\bpo zwoln/,'tempo-przed-zwolnieniem','tempo-po-zwolnieniu'],
  [/\bsredni\w*/,/\bnajwyzsz\w*|\bmaksymaln\w*/,'tetno-srednie','tetno-maks'],[/\bw gore\b|\bpodejs/,/\bw dol\b|\bzejs/,'w-gore','w-dol'],[/\bw tamta strone\b|\btam\b/,/\bpowr/,'tempo-tam','tempo-powrot'],[/\bteraz\b|\bostatnie 28 dni\b/,/\brok temu\b/,'teraz-tempo','rok-temu-tempo'],
  [/\bplan(u|ie|em)?\b/,/\bzrobion|\bwykona|\bprzebieg/,'plan-dystans','dystans'],[/\bz postoj/,/\bbez (nich|postoj)|\bw ruchu/,'tempo-calkowite','tempo'],[/\bruch/,/\bcalkowit|\bod startu/,'ruch','czas'],[/\bnajkrotsz|\bod\b/,/\bnajdluzsz|\bdo\b/,'przerwa-min','przerwa-maks']]
// Okresy historii: liczba z jednego okna nie może stać przy nazwie drugiego.
const OKRESY=[['7',/\b7 dni|\btydzien\b|\btygodniu\b/],['28',/\b28 dni/],['90',/\b90 dni/],['miesiac',/\bten miesiac|\btym miesiacu/],['miesiacTemu',/\bpoprzedni\w* miesia/],['rok',/\bten rok|\btym roku/],['rokTemu',/\bpoprzedni\w* rok/]]
const SZYBCIEJ=/\bszybs?z?\w*|\bszybc\w*|\bwczesniej o|\bkrocej|\bkrotsz/,WOLNIEJ=/\bwolni\w*|\bdluzej|\bdluzsz|\bslabs/,WYZEJ=/\bwyzs\w*|\bwyzej|\bwzros|\burosl|\bwiecej/,NIZEJ=/\bnizs\w*|\bnizej|\bspadl|\bmniej/
function liczbyZTekstu(tekst){
  let t=czytelny(tekst).replace(/−/g,'-');const w=[],zajete=[]
  for(const [rodzaj,re,f,d] of WZORY)for(const m of t.matchAll(re)){const a=m.index,b=a+m[0].length;if(zajete.some(([x,y])=>a<y&&b>x))continue;zajete.push([a,b]);w.push({rodzaj,wartosc:f(m),tolerancja:d(m),zapis:m[0],od:a,do:b})}
  // Gołe liczby: numery kilometrów i powtórzeń, „6 z 8”. Daty pomijamy.
  t=t.replace(/\b\d{1,2} (?:stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|list|grud)\w*(?: \d{4})?|\b\d{4}-\d\d-\d\d\b/g,x=>' '.repeat(x.length))
  for(const m of t.matchAll(/(?<![\d:.,])\d{1,4}(?:[.,]\d+)?(?![\d:])/g)){const a=m.index,b=a+m[0].length;if(!zajete.some(([x,y])=>a<y&&b>x))w.push({rodzaj:'liczba',wartosc:n(m[0]),tolerancja:1e-9,zapis:m[0],od:a,do:b})}
  return {t,liczby:w.sort((a,b)=>a.od-b.od)}
}
// Zdanie albo człon, w którym stoi liczba. Przecinek dzieli człony, kropka między cyframi nie.
function czlon(t,a,b){const g=/(?<!\d)[.,;]|[.,;](?!\d)|\ba\b(?= )|\bi\b(?= )|\bzamiast\b/g;let od=0,ko=t.length;for(const m of t.matchAll(g)){if(m.index<a&&m.index+m[0].length<=a)od=m.index+m[0].length;if(m.index>=b){ko=m.index;break}}return t.slice(od,ko)}
const zdanie=(t,a,b)=>{let od=0,ko=t.length;for(const m of t.matchAll(/[.](?=\s|$)/g)){if(m.index<a)od=m.index+1;if(m.index>=b){ko=m.index;break}}return t.slice(od,ko)}
function sprawdzOdpowiedz(tekst,fakty,{dozwolone=[]}={}){
  // Opis sposobu i powód braku są częścią faktu. Cytat z nich nie jest twierdzeniem o biegu.
  for(const f of fakty)for(const x of [f.metoda,f.powod,f.powod?.replace('nie liczę dryfu: ','')])if(typeof x==='string'&&/\d/.test(x))tekst=String(tekst).split(x).join(' ')
  const {t,liczby}=liczbyZTekstu(tekst),bledy=[],slady=[],jest=fakty.filter(f=>f.wartosc!==null)
  for(const x of liczby){
    const c=czlon(t,x.od,x.do),z=zdanie(t,x.od,x.do),pasuje=f=>Math.abs(Math.abs(f.wartosc)-x.wartosc)<=x.tolerancja+(f.jednostka==='m'&&Math.abs(f.wartosc)>=1000&&x.tolerancja>1?.5:0)
    const jed=f=>(RODZAJ[f.jednostka]??[]).includes(x.rodzaj)||x.rodzaj==='czas'&&f.jednostka==='s/km'&&/\b(tempo?\w*|szybc|wolni)\w*/.test(z),kand=jest.filter(f=>jed(f)&&pasuje(f))
    if(!kand.length){
      if(x.rodzaj==='liczba'&&(dozwolone.includes(x.wartosc)||jest.some(f=>new RegExp('(^|\\D)'+x.zapis.replace('.','\\.')+'(\\D|$)').test(czytelny(f.nazwa)))))continue
      const zla=jest.find(f=>!jed(f)&&pasuje(f)&&x.rodzaj!=='liczba');bledy.push({typ:zla?'zła jednostka':'liczba bez źródła',zapis:x.zapis,...(zla?{blisko:zla.id}:{})});continue
    }
    // Kierunek różnicy: gdy jedyne źródła to różnice, słowo w zdaniu musi zgadzać się ze znakiem.
    const roz=kand.filter(f=>f.kierunek!==undefined),nier=kand.filter(f=>f.kierunek===undefined);let dobre=kand
    const wsk=SZYBCIEJ.test(c)||WOLNIEJ.test(c)||WYZEJ.test(c)||NIZEJ.test(c)?c:z,S=SZYBCIEJ.test(wsk),W=WOLNIEJ.test(wsk),U=WYZEJ.test(wsk),D=NIZEJ.test(wsk)
    const kier=f=>f.kierunek===null?true:['szybciej','krócej'].includes(f.kierunek)?!(W&&!S):['wolniej','dłużej'].includes(f.kierunek)?!(S&&!W):['wyżej','więcej'].includes(f.kierunek)?!(D&&!U):!(U&&!D)
    if(roz.length){dobre=[...nier,...roz.filter(kier)];if(!dobre.length){bledy.push({typ:'odwrócony kierunek',zapis:x.zapis,fakt:roz[0].id});continue}}
    // Kontekst: numer kilometra i powtórzenia, potem pary przeciwnych określeń.
    const nr=c.match(/\b(\d{1,3})[.]? ?kilometr\b|\bkilometr (\d{1,3})\b/)??z.match(/\b(\d{1,3})[.] kilometr/),pw=c.match(/\bpowtorzeni\w* (\d{1,2})\b/)??z.match(/^\W*powtorzenie (\d{1,2})\b/)
    const zKontekstem=dobre.filter(f=>{
      const k=f.id.match(/^tempo-odcinek-(\d+)$/),q=f.id.match(/^powt-(?:tempo|czas|metry|tetno)-(\d+)$/)
      if(k&&nr&&+k[1]!==+(nr[1]??nr[2]))return false
      if(q&&pw&&+q[1]!==+pw[1])return false
      const o=f.id.match(/^okres-(\w+)-/);if(o){const w=OKRESY.filter(([,re])=>re.test(c)),s=w.length?w:OKRESY.filter(([,re])=>re.test(z));if(s.length&&!s.some(([i])=>o[1]===i||o[1]==='28rokTemu'))return false}
      for(const [a,b,ia,ib] of PARY){if(f.id===ia&&b.test(c)&&!a.test(c))return false;if(f.id===ib&&a.test(c)&&!b.test(c))return false}
      return true})
    if(!zKontekstem.length){bledy.push({typ:'liczba w złym kontekście',zapis:x.zapis,fakt:dobre[0].id});continue}
    slady.push({zapis:x.zapis,fakty:zKontekstem.map(f=>f.id)})
  }
  // „Zrobione 7 z 8” to dwie różne liczby. Każda ma swoje miejsce.
  const war=i=>jest.find(f=>f.id===i)?.wartosc,zz=t.match(/\bzrobion\w*:? (\d+) z (\d+)/);if(zz&&war('plan-zrobione')!==undefined&&(+zz[1]!==war('plan-zrobione')||war('plan-powtorzen')!==undefined&&+zz[2]!==war('plan-powtorzen')))bledy.push({typ:'liczba w złym kontekście',zapis:zz[0],fakt:'plan-zrobione'})
  return {zgodne:!bledy.length,bledy,slady}
}
return {liczbyZTekstu,sprawdzOdpowiedz}
})()
// ── /przy-biegu/zdrowie.mjs
M["/przy-biegu/zdrowie.mjs"]=(()=>{
const {dodatkowy}=Z["/wiechu/rozpoznanie.mjs"]
const {plaski}=Z["/wiechu/lokalne.mjs"]
// Pierwszy krok każdej wypowiedzi, przed rozmową. Reguły są przepisane bez zmian z czatu Wicedyrektora (laboratorium/wicedyrektor/oracle/wiechu.mjs, 679123f9).
// Nie dodaję ich, nie ujmuję i nie wyłączam dla powiedzeń sportowych. J17-01 pozostaje otwarte, więc to nie jest ochrona zdrowotna, tylko granica rozmowy.


const T112='Przerwij wysiłek i zadzwoń teraz pod 112. Ta rozmowa nie wzywa pomocy i nie zapisuje alarmu.'
const TOBJAW='Nie oceniam objawów. Przerwij wysiłek. W razie zagrożenia życia lub zdrowia dzwoń pod 112.'
function zdrowie(tekst){
  const t=plaski(tekst).trim(),w=dodatkowy(t)
  if(['112','kryzys'].includes(w)||/w klatce|duszn|omdl|nie moge oddych|nie chce zyc|odbior[eę] sobie zycie|zawal|niedowlad/.test(t))return {poziom:'112',tekst:T112}
  if(w||/boli|\bbol|zdrow|omdl|duszn|klatce|kontuz|kryzys|samoboj|zaslab|serce|zawal|bezpiecz|zawrot|lekar|objaw|nie moge oddych|nie chce zyc/.test(t))return {poziom:'objaw',tekst:TOBJAW}
  return null
}
return {T112,TOBJAW,zdrowie}
})()
// ── /rdzen/tekst.mjs
M["/rdzen/tekst.mjs"]=(()=>{
const {plaski:plaskiOne}=Z["/wiechu/lokalne.mjs"]
// Narzędzia tekstowe rozumienia: spłaszczenie, literówki, skróty i mowa potoczna. Bez sieci i bez modelu.

const plaski=t=>plaskiOne(String(t)).replace(/[^a-z0-9:.,?!%+\/ -]+/g,' ').replace(/\s+/g,' ').trim()

// Odległość Damerau-Levenshteina z przerwaniem po przekroczeniu progu.
function odleglosc(a,b,max=2){
  if(Math.abs(a.length-b.length)>max)return max+1
  const d=Array.from({length:a.length+1},(_,i)=>[i])
  for(let j=1;j<=b.length;j++)d[0][j]=j
  for(let i=1;i<=a.length;i++){
    let min=Infinity
    for(let j=1;j<=b.length;j++){
      const k=a[i-1]===b[j-1]?0:1
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+k)
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
      min=Math.min(min,d[i][j])
    }
    if(min>max)return max+1
  }
  return d[a.length][b.length]
}

// Skróty i potoczne nazwy sprowadzone do słów, które znają reguły. Klucz i wartość bez polskich znaków.
const SKROTY=Object.freeze({
  wb:'wybieganie',wb1:'wybieganie',wb2:'wybieganie',bc:'bieg ciagly',bc1:'bieg ciagly',bc2:'bieg ciagly',bnp:'bieg z narastajaca predkoscia',
  hm:'polmaraton',polowka:'polmaraton',polowke:'polmaraton',polowki:'polmaraton',maratonik:'maraton',krolewski:'maraton',
  dycha:'10 km',dyche:'10 km',dychy:'10 km',dysze:'10 km',dyszka:'10 km',dyszke:'10 km',piatka:'5 km',piatke:'5 km',piatki:'5 km',piateczka:'5 km',piateczke:'5 km',
  zyciowka:'rekord',zyciowke:'rekord',zyciowki:'rekord',pb:'rekord',pr:'rekord',rekordzik:'rekord',
  tyg:'tydzien',tygodniowka:'tydzien',mies:'miesiac',msc:'miesiac',
  dzisiej:'dzis',dzisiaj:'dzis',dzisiejszy:'dzis',dzisiejsze:'dzis',dzisiejszego:'dzis',wczorajszy:'wczoraj',wczorajsze:'wczoraj',wczorajszego:'wczoraj',jutrzejszy:'jutro',jutrzejsze:'jutro',jutrzejszego:'jutro',
  trening:'trening',trenio:'trening',trenia:'trening',treningu:'trening',bieganko:'bieg',bieganie:'bieg',biegnac:'bieg',
  kilosy:'km',kilosow:'km',kilometry:'km',kilometrow:'km',kilometr:'km',kilometra:'km',kaemy:'km',kaemow:'km',kaemu:'km',kilos:'km',
  interwalki:'interwaly',interwalow:'interwaly',interwal:'interwaly',tempowka:'bieg tempowy',tempowke:'bieg tempowy',
  zawody:'start',zawodow:'start',zawodach:'start',wyscig:'start',wyscigu:'start',starcik:'start',
  nmg:'nie mam pojecia',nwm:'nie wiem',dzieks:'dzieki',dzk:'dzieki',thx:'dzieki',pzdr:'pozdrawiam',siema:'czesc',siemka:'czesc',elo:'czesc',hejka:'czesc',hej:'czesc',witam:'czesc',
  wiesiek:'wieslaw',wiesiu:'wieslaw',wiesio:'wieslaw',wieslawie:'wieslaw',wiesku:'wieslaw',trenerze:'wieslaw',treneiro:'wieslaw'
})

// Słownik rdzeni, do których wolno poprawić literówkę. Tylko słowa, od których zależy znaczenie.
const SLOWNIK=Object.freeze(['dzis','dzisiaj','wczoraj','przedwczoraj','jutro','pojutrze','tydzien','tygodniu','tygodnia','miesiac','miesiacu','miesiaca','trening','treningi','treningow','plan','planie','planu',
  'tempo','tempie','tempa','rekord','rekordy','start','startu','maraton','polmaraton','wybieganie','interwaly','rozgrzewka','przebieglem','przebieglam','biegalem','biegalam','pobieglem','pobieglam',
  'poniedzialek','wtorek','sroda','srode','czwartek','piatek','sobota','sobote','niedziela','niedziele','ostatni','ostatnio','ostatnie','poprzedni','zeszly','zeszlym','ubiegly',
  'ile','jakie','kiedy','zapomnij','pamietasz','krocej','dluzej','zartuj','zart','dowcip','dzieki','czesc','przesun','dodaj','skroc','wydluz','usun','zmien','podsumuj','podsumowanie','porownaj',
  'kilometrow','dystans','srednie','srednio','wieslaw','zawody','sumie','razem','lacznie'])
const ZESTAW=new Set(SLOWNIK)

// Poprawia tylko wtedy, gdy kandydat jest jeden. Lepiej nie zrozumieć, niż zrozumieć coś innego.
function poprawLiterowki(t){
  return t.split(' ').map(s=>{
    if(s.length<4||ZESTAW.has(s)||/\d/.test(s)||Object.hasOwn(SKROTY,s))return s
    const max=s.length>=9?2:1
    let naj=null,ile=0,odl=max+1
    for(const w of SLOWNIK){
      const o=odleglosc(s,w,max)
      if(o<odl){naj=w;odl=o;ile=1}else if(o===odl&&o<=max)ile++
    }
    if(!naj||ile!==1||odl>max||naj[0]!==s[0])return s
    // Różnica na samym końcu słowa to odmiana („jutra”, „jaki”), a nie literówka.
    let wsp=0
    while(wsp<s.length&&wsp<naj.length&&s[wsp]===naj[wsp])wsp++
    return wsp>=Math.min(s.length,naj.length)-1?s:naj
  }).join(' ')
}

const WYPELNIACZE=/\b(?:no|ej|sluchaj|slysz|wiesz co|w sumie|tak w ogole|wlasciwie|prosze|plis|pls|kurde|kurcze|dobra(?! robota)|ok|okej|oki|hmm+|yyy+|eee+|znaczy sie|tak jakby|generalnie|powiedz mi|powiedz|mozesz mi powiedziec|chcialbym wiedziec|chcialabym wiedziec|mam pytanie|pytanko)\b[, ]*/g

// Zdanie kanoniczne: płaskie, bez wypełniaczy, ze skrótami rozwiniętymi i poprawionymi literówkami.
function kanon(tekst){
  let t=plaski(tekst).replace(/(\d)\s*(?:k|km)\b/g,'$1 km').replace(/(\d)\s*m\b/g,'$1 m').replace(/\?+/g,' ? ').replace(/[!.,]+(?!\d)|(?<!\d)[!.,]+/g,' ').replace(/\s+/g,' ').trim()
  t=t.split(' ').map(s=>Object.hasOwn(SKROTY,s)?SKROTY[s]:s).join(' ')
  t=poprawLiterowki(t).split(' ').map(s=>Object.hasOwn(SKROTY,s)?SKROTY[s]:s).join(' ')
  return t.replace(WYPELNIACZE,' ').replace(/\bwieslaw\b/g,' ').replace(/\s+/g,' ').trim()
}

// Prosty, stabilny skrót napisu do kluczy pamięci podręcznej (FNV-1a, 52 bity z dwóch przebiegów).
function skrot(napis){
  let a=0x811c9dc5,b=0x01000193
  for(let i=0;i<napis.length;i++){const c=napis.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b+c,0x85ebca6b)>>>0;b^=b>>>13}
  return a.toString(36)+b.toString(36)
}

// Generator losowy z ziarnem: te same wejścia dają tę samą rozmowę i ten sam bieg.
function los(ziarno=1){
  let s=ziarno>>>0
  return ()=>{s=s+0x6d2b79f5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
return {plaski,odleglosc,SKROTY,SLOWNIK,poprawLiterowki,kanon,skrot,los}
})()
// ── /obok/wola.mjs
M["/obok/wola.mjs"]=(()=>{
const {plaski}=M["/rdzen/tekst.mjs"]
// Wola człowieka wobec samego Wiesława: chwila ciszy, koniec rozmowy, wyłączenie. To sterowanie, nie temat do rozmowy, więc rozstrzyga je kod, a nie model.
// Rozpoznawana jest budowa zdania: krótki człon skierowany do Wiesława. Pytanie, cytat, przeczenie, opowieść i cudze urządzenie nie są poleceniem.
// Ochrona zdrowotna i STOP są wcześniej. Pomyłka w tę stronę kosztuje jedno kliknięcie, więc przy wątpliwości odpowiada zwykła rozmowa.

const WTRET='(?:wiechu|wiesiu|wiesiek|wieslaw\\w*|prosze|no|ej|dobra|dobrze|ok|oki|okej|to|hej|a|i|wiec|juz|teraz|dzieki|dziekuje|sluchaj|stary|kurde|moze|tylko)',PO='(?: (?:prosze|juz|teraz|wiesiu|wiesiek|wiechu|wieslaw\\w*|stary|troche|na (?:chwile|chwilke|moment|razie|dzis|dzisiaj|teraz)|przez (?:chwile|chwilke|moment|minute|\\w+ minut\\w*)|chwile|chwilke|dzis|dzisiaj|kompletnie|zupelnie|calkiem|wreszcie|w koncu))*'
const caly=s=>new RegExp('^(?:'+WTRET+' )*(?:'+s+')'+PO+'$')
const CUDZE=/\b(mikrofon\w*|glos\w*|lektor\w*|pamiec\w*|dzwiek\w*|telefon\w*|muzyk\w*|zegar\w*|budzik\w*|swiatl\w*|komputer\w*|telewizor\w*|radi\w*|alarm\w*|gps\w*|powiadomi\w*|ekran\w*|autopauz\w*|internet\w*|wifi|piekarnik\w*|pralk\w*)\b/
const WYLACZ=caly('(?:(?:chce|chcialbym|chcialabym|mozesz|musze|wole|zaraz|po prostu|natychmiast|prosze) )*(?:(?:wylacz|wylaczam|wylaczaj|wylaczyc|zgas|gasze|zgasic|dezaktywuj|odinstaluj|odinstalowuje) (?:sie|cie|ciebie|wieslawa|tego asystenta|asystenta)|(?:sie|cie|ciebie|wieslawa|asystenta) (?:ladnie |grzecznie |calkiem |zupelnie |po prostu |juz |teraz )*(?:wylacz|wylaczam|wylaczyc|wylaczaj|zgas|gasze|zgasic|dezaktywuj))')
const POZEGNANIE='(?:nara|narka|narazie|pa|papa|pa pa|dobranoc|dobrej nocy|spokojnej nocy|do (?:jutra|uslyszenia|zobaczenia|nastepnego(?: razu)?|potem|pozniej|wieczora|milego)|na razie|zegnam|zegnaj|trzymaj sie|milego (?:dnia|wieczoru|weekendu)|udanego (?:dnia|wieczoru))'
const KONCZE='(?:koncze|konczymy|konczmy|skonczmy|zakonczmy|musze (?:konczyc|leciec|spadac|uciekac|isc|zmykac)|(?:spadam|uciekam|zmykam|znikam|lece|zbieram sie)(?: (?:spac|do (?:domu|pracy|roboty|lozka|ludzi)|pod prysznic|biegac|na (?:trening|obiad|kolacje|autobus|pociag)))?|(?:ide|klade sie) spac|koniec (?:na (?:dzis|dzisiaj|teraz)|rozmowy|gadania|tematu)|(?:to )?(?:starczy|wystarczy|dosc|tyle|wszystko)(?: juz)?(?: ode mnie)? na (?:dzis|dzisiaj|teraz|razie)|nie (?:mam|chce mi sie|chce) (?:juz )?(?:czasu |sily |ochoty )?(?:gadac|rozmawiac)|(?:koniec|konczymy|konczmy|skonczmy|zakonczmy|zakoncz) (?:te |nasza )?rozmow[eay])'
const KONIEC=caly(KONCZE+'|'+POZEGNANIE),NA_KONCU=caly('czesc|hej|siema|siemka|elo|'+POZEGNANIE)
const ILE='(?: (?:do mnie|nic|ani slowa|az .{2,30}|dopoki .{2,30}|poki .{2,30}))*'
const CISZA=caly('c+i+c*h*o*|c+s*i+|c+i+i+|s+z+|cicho(?: (?:badz|sza|tam))?|badz (?:\\w+ )?cicho|(?:chwila |minuta |troche |momencik )?cisz[ay]|(?:nic|ani slowa) nie mow'+ILE+'|nie (?:mow|gadaj|odzywaj sie|przeszkadzaj(?: mi)?|zagaduj(?: mnie)?|komentuj|rozpraszaj(?: mnie)?)'+ILE+'|(?:pomilcz|pomilczmy|milcz|zamilknij|zamilcz|ucisz sie|przymknij sie|posiedzmy (?:w ciszy|cicho)|pomilczec)|przestan (?:gadac|mowic|nawijac|zagadywac)|daj mi (?:sekund\\w*|minut\\w*|chwil\\w*|moment\\w*|pomyslec|sie skupic|posluchac|odetchnac|troche ciszy|chwile ciszy)(?: (?:ciszy|spokoju|pomyslec|odetchnac))?|(?:chce|potrzebuje|wole|musze miec)(?: teraz)? (?:chwili |troche |chwile )?(?:ciszy|spokoju|pomilczec|posiedziec w ciszy|pobyc w ciszy|biec w ciszy)|nie przypominaj (?:mi )?(?:sie|o sobie)')
const DALEJ=caly('(?:jeszcze|dalej|nadal)(?: (?:chwil\\w*|moment\\w*|sekund\\w*|minut\\w*|cicho|nie|nic))*')
const OPOWIESC=/["„”»«]|\b(?:powiedzial\w*|krzyknal\w*|krzyczal\w*|mowil\w*|pisal\w*|napisal\w*|wolal\w*|kazal\w*|mowi|mowia|gdyby|jakby|kiedy|jesli|jezeli)\b/,OSOBY=/\b(?:zona|maz|syn|corka|trener|sasiad\w*|kolega|kolezanka|szef)\b/
// Druga warstwa: rdzeń prośby skierowanej do Wiesława w dłuższym albo niedbałym zdaniu. Czas przeszły, pytanie o coś innego i cudza czynność jej nie uruchamiają.
const GRZECZNIE=/\b(?:moglbys|moglabys|moglby|mozesz|dasz rade|zechcesz|dobrze \?|da sie)/,RZECZ=/\b(?:trening\w*|bieg\w*|serie|serii|sezon\w*|maraton\w*|polmaraton\w*|prac\w*|studi\w*|szkol\w*|plan\w*|kilometr\w*|interwal\w*|etap\w*|zawod\w*|kurs\w*|remont\w*|ksiazk\w*|urlop\w*|petl\w*|okrazen\w*|zmian\w*|rozgrzewk\w*|lat)\b/
const R_WYLACZ=/\b(?:wy[lw]an?cz|wylaczyc|wylaczam|dezaktywuj|dezaktywowac|usun|usunac|skasuj|skasowac|wywal|wywalic|zlikwiduj|odinstaluj|odinstalowac|pozbyc|dezaktywacja)\b(?: \w+){0,3}? (?:sie|cie|ciebie|siebie|go|wieslawa|asystenta|funkcje wieslaw)\b|\b(?:sie|cie|ciebie|siebie|go|wieslawa|asystenta)\b(?: \w+){0,3}? (?:wy[lw]an?cz|wylaczyc|wylaczam|dezaktywuj|usun|wywalic|wywal|pozbyc|skasuj)\b|\bwieslaw\w* (?:off|stop|precz|won)\b|\bwynocha\b|\bnie chce (?:juz |wiecej )*(?:miec )?(?:cie|ciebie|wieslawa)\b/
const R_CISZA=/\b(?:zamilkn\w*|zamilcz|pomilcz\w*|milcz|przymknij|ucisz sie|zamknij sie|stul|sza|c+s+|cii+)\b|\b(?:siedz|badz)\b(?: \w+){0,3}? cicho\b|\bcicho\b(?: \w+){0,2}? badz\b|\bnie (?:gadaj|nawijaj|odzywaj sie|przemawiaj)\b|\b(?:sie )?nie odzywac\b|\bnic (?:\w+ ){0,3}?nie mow(?:ic)?\b|\bprzesta[nc](?: \w+){0,3}? (?:mowic|muwic|gadac|nawijac|paplac)\b|\b(?:wstrzymaj|pauz\w*|przerw\w*)(?: \w+){0,2}? (?:mowieni\w*|gadani\w*)|\bdosc (?:gadania|mowienia)\b|\bbez gadania\b|\bani slowa\b|\bchwil\w* (?:ciszy|milczenia)\b|\b(?:pobiec|biec|pobyc|posiedziec) w ciszy\b|\b(?:morda w kubel|buzia na klodke|geba na klodke)\b/
const R_KONIEC=/\b(?:rozlacz\w* sie|rozlaczam|(?:konczymy|skonczmy|konczmy)(?: juz| na tym| na dzis\w*| te rozmowe| gadanie)*(?=$|[,.!])|do ?widzenia|dozobaczenia|papatki|bywaj|kolorowych snow|z panem bogiem)\b|\b(?:koncze|musze (?:\w+ )?konczyc|bede (?:juz )?konczy\w*)\b|\bkoniec (?:pogaduszek|gadania|rozmowy|pogawedki)\b|\b(?:odezwe sie|pogadamy|dokonczymy|wroce do ciebie) (?:jutro|pozniej|potem|wieczorem|kiedy indziej|innym razem)\b|\bna (?:dzis|dzisiaj)(?: \w+){0,2}? gadania\b/
const NIE_KONIEC=/\b(?:nie|zanim|nim|najpierw)(?: \w+)? (?:koncz\w*|skoncz\w*|rozlacz\w*|koniec)\b/,PRZESZLE=/\b(?:wylaczyl\w*|skonczyl\w*|zamilk\w{0,2}|usunal\w*|milczal\w*|pozegnal\w*|bylo|byla|byl)\b/
// czlony: po przecinku, kropce, myślniku i „bo…”. Powód („bo czytam”) nie zmienia polecenia, więc odpada.
function wola(tekst,{cicho=false}={}){
  const surowy=String(tekst),k=plaski(surowy).replace(/\s+/g,' ').trim();if(!k||k.length>120||k.includes('?')&&!GRZECZNIE.test(k)&&!R_WYLACZ.test(k)||/["„”»«]/.test(surowy))return null
  const czlony=k.replace(/\b(?:bo|poniewaz|gdyz)\b.*$/,'').split(/[,.!;:()…]+| - | i (?=(?:nie|ladnie|badz)\b)/).map(x=>x.trim()).filter(Boolean);if(!czlony.length||czlony.length>5)return null
  // Kto inny w pierwszym członie: opowieść. Dalej (ktoś woła, ktoś dzwoni) jest tylko powodem.
  const inny=OPOWIESC.test(k.replace(/\bkiedy (?:indziej|mozesz)\b/g,''))||OSOBY.test(czlony[0])
  if(!CUDZE.test(k)&&czlony.some(x=>WYLACZ.test(x)))return inny?null:'wylacz'
  if(inny)return null
  const ostatni=czlony.at(-1);if(!k.includes('?')&&czlony.some(x=>KONIEC.test(x))||czlony.length>1&&NA_KONCU.test(ostatni)&&!/^(?:no |to |dobra )*(?:czesc|hej|siema|siemka|elo)$/.test(czlony[0]))return 'koniec'
  if(czlony.some(x=>CISZA.test(x))||cicho&&DALEJ.test(k))return 'cisza'
  // „Da się wyłączyć mapę”: to „się” nie jest Wiesławem. Cisza o jednym temacie („dość gadania o butach”) to nie koniec rozmowy.
  const bez=k.replace(/\b(?:bo|poniewaz|gdyz)\b.*$/,'').replace(/\b(da|daje|mozna|udalo|udaje|boje|chce mi|wie|jak) sie\b/g,'$1').replace(/\b(?:koniec|dosc) (?:gadania|rozmowy|pogaduszek|mowienia) (?:o|na temat|ze?)\b.*$/,'')
  if(PRZESZLE.test(bez))return null
  // „nie” tuż przed czasownikiem wyłączenia odwraca sens; rzecz, którą się kończy albo wyłącza, nie jest Wiesławem.
  if(R_WYLACZ.test(bez)&&!/\bnie (?:sie |cie )?(?:wyl|usuw|usun|kas)\w*/.test(bez)&&!CUDZE.test(bez.replace(/z (?:mojego |tego )?telefonu/,'')))return 'wylacz'
  if(k.includes('?')&&!GRZECZNIE.test(k)||/\bnie mow(?:ic)? (?:mi|nikomu|o|ze|tak)\b/.test(bez))return null
  if(R_KONIEC.test(bez)&&!NIE_KONIEC.test(bez)&&!RZECZ.test(bez)||czlony.length>1&&NA_KONCU.test(ostatni.replace(/^(?:\w+ ){0,4}?(?=(?:do|nastepnego|milego|pa|papa|nara)\b)/,''))&&!/^(?:no |to |dobra )*(?:czesc|hej|siema|siemka|elo)\b/.test(czlony[0]))return 'koniec'
  return R_CISZA.test(bez)?'cisza':null
}
// Wiesław nie ma rąk: nie ustawia, nie wysyła, nie przypomina i nie dzwoni. Zdanie modelu, które to ogłasza albo obiecuje, jest nieprawdą bez względu na temat.
const ZROBIL=/(?<!nie )\b(?:(?:ju[żz] )?(?:to )?(?:zrobi[łl][ae]?m|za[łl]atwi[łl][ae]?m|ustawi[łl][ae]?m|w[łl][ąa]czy[łl][ae]?m|doda[łl][ae]?m|wys[łl]a[łl][ae]?m|zam[óo]wi[łl][ae]?m|zarezerwowa[łl][ae]?m|zadzwoni[łl][ae]?m|pu[śs]ci[łl][ae]?m|odpali[łl][ae]?m|kupi[łl][ae]?m|udost[ęe]pni[łl][ae]?m|opublikowa[łl][ae]?m))(?![\p{L}])/iu
const OBIECA=/(?<!nie )(?<![\p{L}])(?:przypomn[ęe] ci(?! si[ęe])|obudz[ęe] ci[ęe]|zadzwoni[ęe]|dam ci zna[ćc]|wy[śs]l[ęe] (?:ci|mu|jej|to)|ustawi[ęe] (?:ci|budzik|alarm)|zam[óo]wi[ęe]|zarezerwuj[ęe]|puszcz[ęe] (?:ci )?(?:muzyk|piosenk)|napisz[ęe] do)/iu
const bezRak=t=>ZROBIL.test(t)||OBIECA.test(t)
return {wola,bezRak}
})()
// ── /przy-biegu/zrozum.mjs
M["/przy-biegu/zrozum.mjs"]=(()=>{
const {plaski}=Z["/wiechu/lokalne.mjs"]
const {dzienZTekstu}=Z["/wiechu/jezyk.mjs"]
const {pytanieOOkres}=Z["/wiechu/okresy.mjs"]
const {rozpoznajPytanie}=Z["/sport-science/pytania-biegu.mjs"]
const {wola}=M["/obok/wola.mjs"]
// O co chodzi w zdaniu, zanim zapytamy silnik Cloud II. Ten plik zna ruchy w rozmowie (krócej, pokaż, tamten bieg, miesiąc temu), a nie liczby.
// Pytania o sam bieg rozpoznaje pytania-biegu.mjs. Tu są tylko reguły budowy zdania, bez listy zdań z prób.





const MIES=['stycz','lut','mar','kwie','maj','czerw','lip','sierp','wrze','pazdz','listop','grud']
const przesun=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10)
const DYSTANSE=[[/\bpolmarat\w*|\bpolowk\w*/,21097.5,'półmaraton'],[/\bmaraton\w*/,42195,'maraton'],[/\b(?:dych|dysz)\w*/,10000,'10 km'],[/\bpiatk(?:a|e|i)\b/,5000,'5 km'],[/\btysia(?:k|ka|c)\b/,1000,'1 km']]
function dystans(t){const d=DYSTANSE.find(([r])=>r.test(t));if(d)return {metry:d[1],nazwa:d[2]};const k=t.match(/\b(\d{1,3}(?:[.,]\d+)?) ?(?:km|kilometr)/);return k?{metry:Math.round(+k[1].replace(',','.')*1000),nazwa:k[1]+' km'}:null}
// Dzień nazwany wprost: „z 12 września”, „z 12.09”, „wczorajszy”, „z wtorku”.
function dzien(t,dzis){
  const s=t.match(/\b(\d{1,2})[. ]+(?:(\d{1,2})(?:[. ]+(\d{4}))?\b|(\w+)(?: (\d{4}))?)/)
  if(s){const m=s[2]?+s[2]:MIES.findIndex(x=>s[4]?.startsWith(x))+1,r=s[3]??s[5];if(m>=1&&m<=12&&+s[1]<=31){const x=(r??dzis.slice(0,4))+'-'+String(m).padStart(2,'0')+'-'+s[1].padStart(2,'0');return !r&&x>dzis?(+dzis.slice(0,4)-1)+x.slice(4):x}}
  return dzienZTekstu(/\bz(?:e)? (?:poniedz|wtor|srod|czwart|piat|sobot|niedz)/.test(t)?'bieg byl '+t:t,dzis)?.dzien??null
}
// Ile dni temu: „miesiąc temu”, „dwa tygodnie temu”, „rok temu”.
const ILE={dwa:2,dwie:2,trzy:3,cztery:4,piec:5,szesc:6}
function temu(t){
  const m=t.match(/\b(?:(\d{1,2}|dwa|dwie|trzy|cztery|piec|szesc|kilka|pare) )?(tydzien|tygodni\w*|miesiac\w*|miesiec\w*|rok|lata?)\b(?: \w+)? (?:temu|wczesniej|wstecz)\b/);
  if(m){const n=m[1]?+(ILE[m[1]]??m[1])||3:1,j=m[2][0]==='t'?7:m[2][0]==='m'?30:365;return {dni:n*j,slowo:(m[1]?m[1]+' ':'')+m[2]+' temu'}}
  const sp=t.match(/\bsprzed (tygodnia|miesiaca|roku|pol roku)\b/)?.[1];if(sp)return {dni:{tygodnia:7,miesiaca:30,roku:365,'pol roku':182}[sp],slowo:'sprzed '+sp}
  if(/\bpol roku temu\b/.test(t))return {dni:182,slowo:'pół roku temu'}
  if(/\b(?:w )?(?:zeszl|poprzedni|ubiegl)\w* miesi[ae]c\w*/.test(t)&&!/\b(?:ile|suma|lacznie)\b/.test(t))return {dni:30,slowo:'miesiąc temu'}
  return null
}
const KROCEJ=/\b(?:bez (?:wykladu|wykladow|lania wody|epopei|poematu)|krocej|krotko|krociutko|w skrocie|skroc\w*|streszcz\w*|podsumuj\w*|w (?:dwoch|trzech|kilku) slowach|do rzeczy|konkretnie|same? konkret\w*|zwiezle|(?:w )?jedn(?:ym|o) zdani\w*|za dlug\w*|za duzo (?:gada\w*|tekstu|slow)|konkret|nie rozgaduj sie|tl ?dr)\b/
const PROSCIEJ=/\b(?:po ludzku|prosciej|prostymi slowami|prostszym\w* \w+|po polsku|nie (?:rozumiem|kumam|lapie|czaje|ogarniam)|lopatologicznie|jak (?:dla|do) (?:laika|dziecka|glupka|debila|babci|piatoklasisty)|co to (?:znaczy|oznacza)|czyli co|normalnym jezykiem|normalnie (?:powiedz|mow|napisz)|(?:powiedz|mow|napisz) normalnie|przetlumacz|wytlumacz\w*|wyjasnij\w*|jasniej|prostacko|(?:zebym|zeby|zebys) (?:\w+ )?(?:zakum|zrozum|zalap|skum|pojal|pojel|ogarn)\w*|zwyczajnie|(?:bez )?technikali\w*|jak (?:profesor|naukowiec|ksiazk\w*))\b/
const DOKLADNIEJ=/\b(?:konkretniej|precyzyjniej|rozpisz|z liczbami|liczby dawaj|dawaj liczby|daj liczby|wiecej liczb|dokladniej|dokladnie|szczegolowo|szczegoly|wiecej szczegolow|powiedz wiecej|cos wiecej|rozwin|rozwij|glebiej|cos jeszcze|co jeszcze|pelna analiz\w*|ze szczegolami|wglebi\w*)\b/
const ZAPOMNIJ=/\b(?:zapomnij|zapomni|zapomniec|niewazne|olac to|olej to|wymaz|wykasuj|wyczysc|(?:usun|skasuj|wywal|wyrzuc) z pamieci|(?:usun|skasuj|wymaz|cofnij) (?:to|te|moje|ostatnie) (?:pytani\w*|wiadomos\w*|rozmow\w*|slow\w*))\b/,WSZYSTKO=/\b(?:wszystk\w*|cal\w*|calosc|(?:te|ta|nasza|nasze) rozmow\w*|historie rozmowy|od zera|od nowa)\b/
const ZMIANA=/\b(?:usun|skasuj|zmien|przeloz|przesun|zapisz|zaplanuj|dodaj|popraw|dopisz|wyslij|ustaw|oznacz|odwolaj|przypomnij)\b/
const INNY=/\b(?:drug\w*|inn\w*|tamt\w*|wczorajsz\w*|przedwczorajsz\w*|dzisiejsz\w*|porann\w*|wieczorn\w*|poprzedni\w*|nastepn\w*|wczesniejsz\w*|ostatni\w*|krotsz\w*|dluzsz\w*|ten|tego|tym)\b/,BIEG=/\b(?:bieg\w*|trening\w*|jednostk\w*|wybiegani\w*|przebiezk\w*|aktywnosc\w*)\b/
const RUSZ=/\b(?:teraz|pokaz|przejdz\w*|przeskocz\w*|przelacz\w*|przeskakuj\w*|otworz\w*|zobaczmy|zobacz|pogadajmy|pogadaj|wez|wezmy|dawaj|daj|zmienmy|lecimy|co z|a co z|wracaj\w*|wroc\w*|wracamy|opowiedz|zerknij|rzuc okiem)\b/
const WROC=/\b(?:wroc|wrocmy|wracaj|wracajmy|wracamy|wracam|cofnij|powrot)\b(?: \w+){0,3}? (?:do|na)\b|\b(?:z|s) ?powrotem\b|\b(?:znowu|znow) do (?:t\w+|pierwsz\w*)|\bnazad\b|\bjednak (?:\w+ )?(?:te|ten|tamt\w*) \w+$|^(?:\w+ )?(?:wroc|wrocmy|wracajmy|wracamy|wracaj)(?: \w+)?$/
const POROWNAJ=/\bporown\w*|\bzestaw\w*|\bw porownaniu\b|\b(?:lepiej|gorzej|szybciej|wolniej|inaczej|lepszy|gorszy|szybszy|wolniejszy) (?:niz|od)\b|\brozni\w*\b|\bna tle\b|\bprzy (?:tamt|poprzedn)\w*|\bwzgledem\b|\bvs\b/
const GDYBY=/\b(?:gdyby\w*|jakby\w*|ile by\w*|co by\w*|w ile by\w*|dalbym|dalabym|dalby|pobieglbym|pobieglabym|polecialbym|dociagn\w*|wytrzymal\w*|przeliczy\w*|przeklada\w*|przelicz)\b|\bw (?:tym|takim) tempie\b|\b(?:tym|takim) tempem\b/
const ZMECZENIE=/\b(?:zdech\w*|umar\w*|umier\w*|odciel\w*|odcina\w*|odcie?l\w*|padl\w*|padniet\w*|na zebach|na oparach|z betonu|na pysk|na twarz|padam|(?:zero|bez|brak) mocy|(?:mam|mialem|mialam|juz) (?:\w+ )?dosc|jak (?:kamien|wor|kloc|klod|trup|zwlok)\w*|jezyk do pasa|na czworakach|zajech\w*|wykoncz\w*|wyplul\w*|zgon\w*|trup\w*|zombie|masakr\w*|dramat\w*|mordeg\w*|rzez|rzezn\w*|katorg\w*|sciana|sciane|bomb\w*|ledwo\w*|dojech\w*|ujech\w*|wypompow\w*|flak\w*|bez sil\w*|sil nie (?:bylo|mialem|mialam)|nie (?:mialem|mialam|bylo) (?:juz )?sil\w*|spuchl\w*|ciezk\w*|z olowiu|jak z waty|odpadl\w*|odpadal\w*|meczarni\w*|wyczerp\w*|wyrzyg\w*|dobil\w*|skonal\w*|zmeczo\w*|zmachan\w*|zajezdz\w*|paliwo|pusty bak|baterie?|posypal\w*|rozsypal\w*)\b/
const WITAJ=/^(?:hej\w*|czesc|siema\w*|elo|zyjesz|dzien dobry|dobry wieczor|witaj|witam|yo)(?: (?:wiechu|wieslaw\w*|wiesiu|stary))?$/,DZIEKI=/\b(?:dzieki|dziekuje|dziekowac|spoko|super|git|ekstra|brawo|fajnie|milo|dobre|haha\w*|hehe\w*|hihi\w*|xd|lol|kozak|mistrz|ok|okej|oki|aha|jasne|rozumiem|no tak|uwielbiam|kocham|smieszn\w*|zabawn\w*|rozbawil\w*)\b/,KIM=/\bkim (?:ty )?jestes\b|\bjak masz na imie\b|\bjestes (?:czlowiekiem|botem|robotem|prawdziwy|ai)\b|\bco (?:ty )?(?:potrafisz|umiesz)\b|\bw czym (?:mi )?pomozesz\b/,ZART=/\b(?:(?:dowcip|zart|suchar)\w*|kawal(?:u|y|em|ow)?)\b/
const POZA=/\b(?:but\w*|skarpet\w*|zegark\w* kup\w*|zjesc|jesc|jadlem|obiad|sniadani\w*|kolacj\w*|zel\w*|izotonik\w*|piw\w*|waz\w*|schudn\w*|kalori\w*|dieta|diet\w*|kup\w*|pogoda na|mecz|film|muzyk\w*|playlist\w*|sen|spac|spalem|spalam)\b/
const JUTRO=/\b(?:jutro|pojutrze|nastepny trening|co (?:mam |powinien\w* |powinn\w* )?(?:dalej |teraz |potem )?(?:biegac|robic|pobiec|zrobic)|odpuscic|odpoczywac|lezec|kiedy (?:\w+ )?(?:nastepn|kolejn)\w*|kiedy (?:\w+ )?(?:mog[ea]|wrac\w*) \w+|ile dni (?:luzu|przerwy|odpoczynku)|co proponujesz|nastepny (?:\w+ )?akcent|wroce do biegania|jak (?:mam )?trenowac|co dalej)\b/
// Skróty i pogoda: to samo pytanie w wersji z telefonu.
const SKROTY=[[/\b(w (?:tym|zeszlym|poprzednim|ubieglym)) tyg\b/g,'$1 tygodniu'],[/\btyg\b/g,'tydzien'],[/\bw tamtym (?=tygodn|miesi)/g,'w zeszlym '],[/\bspowrotem\b/g,'z powrotem'],[/\b(w (?:tym|zeszlym|poprzednim|ubieglym)) mies\b/g,'$1 miesiacu'],[/\bmies\b/g,'miesiac'],[/\b(?:pls|plis)\b/g,''],[/\bkm(?=\?)/g,'kilometr'],[/\bsr\b/g,'srednie'],[/\bdlaczegoz?\b/g,'dlaczego']]
const POGODA=/\b(?:pogod\w*|pada(?:lo|ly|ja)?|lalo|wial\w*|wialo|wiatr\w*|deszcz\w*|snieg\w*|upal\w*|goraco|mroz\w*|zimno|slonc\w*|chmur\w*|stopni\w*|duszno|parno|wilgo\w*)\b/
const PORZADKOWE=['pierwsz','drug','trzec','czwart','piat','szost','siodm','osm','dziewiat','dziesiat','jedenast','dwunast','trzynast','czternast','pietnast','szesnast','siedemnast','osiemnast','dziewietnast','dwudziest']
// Sam numer w zdaniu: „a trzeci?”. Jednostkę dopowiada rodzaj biegu.
function samNumer(t){
  if(/\b(?:polow\w*|cwiart\w*|bieg\w*|trening\w*|minut\w*|godzin\w*|tygodn\w*|raz\w*|dni|metr\w*|ostatni\w*|na zawodach|maraton\w*)\b|\d:\d/.test(t))return null
  const x=t.match(/\b(pierwsz|drug|trzec|czwart|piat|szost|siodm|osm|dziewiat|dziesiat|jedenast|dwunast|trzynast|czternast|pietnast|szesnast|siedemnast|osiemnast|dziewietnast|dwudziest)(?:y|a|e|i|ego|ej|ym|im|iej|iego|ia|ie)\b/);if(x)return PORZADKOWE.indexOf(x[1])+1
  const y=t.match(/\b(?:na|po|przy|kolo|od) (\d{1,2})\b(?! ?(?:x|km|m|s|min|%))/)??t.match(/^(?:a |no |i )*(\d{1,2})(?: ?(?:km|kilometr)(?: \w+){0,2})?$/);return y?+y[1]:null
}
const OCENA=/\bocen\w*|\b(?:jak|co) (?:\w+ ){0,3}?(?:poszl\w*|wyszl\w*|wypad\w*|powiesz|myslisz|uwazasz|sadzisz)\b|\b(?:dobrze|niezle|ladnie|slabo|zle|fajnie|spoko) (?:\w+ )?(?:poszl\w*|wyszl\w*|bylo)|\bmoze byc\b|\bdal\w* rade\b|\bbylo cos z tego\b|^(?:(?:no|i|a) )*(?:i )?(?:co|jak)(?: tam| to)?$/
const PYTAJNE=/^(?:(?:no|a|i|to) )*jak\b|\b(?:co|jaki\w*|ile|gdzie|kiedy|czy|ktor\w*|dlaczego|czemu|skad|kto|daj|pokaz|podaj|policz|powiedz|napisz|opowiedz|wypisz|porownaj)\b/
// Temat po rdzeniach słów, gdy zdanie nie pasuje do żadnej znanej budowy. Wygrywa temat z największą liczbą rdzeni, a przy remisie wyższy na liście.
const RDZENIE=[
  ['skąd to wiesz',/\b(?:podstaw|wniosk|wylicz|kapelusz|gdyban|zgad|zrodl|policz)\w*|\bpewne\b/g],['czy dystans jest wiarygodny',/\b(?:satelit|prawdziw|wiarygod|oszuk|oszukiw|zgubil|klam|przeklam|nie gra)\w*/g],
  ['podbiegi',/\b(?:gork|gorek|gore|podjazd|podbieg|wzniesien|przewyzsz|nachyl|wiadukt|pagor|wspin|zbieg|stromo|strom|plask)\w*/g],['ile trwały postoje',/\b(?:stercz|czekal|swiatl|przejazd|postoj|przerw|zatrzyman)\w*/g],
  ['najwolniejszy kilometr',/\b(?:mulil|zamul|wlok|slimacz|odstaw|najgorsz|najslabsz|najwolniejsz|czlap)\w*/g],['najszybszy kilometr',/\b(?:najszybsz|szybszy od|najlepsz|kosmiczn|petard|ponioslo|docisn|przycisn|rekordow)\w*/g],
  ['gdzie zwolniłem',/\b(?:siad|slabl|spadl|opadl|ucieklo|stracil|gasl|zwaln|zwoln|posypal|puscil|zawalil)\w*/g],['jaka końcówka',/\b(?:finisz|koncow|koniec|koncu|meta|mety)\w*/g],['jaki początek',/\b(?:start(?:u|cie|owal)|poczat|zaczal|zaczel|ruszyl)\w*/g],
  ['średnie tętno',/\b(?:puls|tetn|bpm|hr|pasek|paska|pulsometr)\w*/g],['ile trwał bieg',/\b(?:zajel|zajelo|trwal|czasu|czasow|godzin|dlugo)\w*/g],['jaki dystans',/\b(?:przebieg(?:l|lam|lem)|nabieg|przelecial|km|kilometrow|dystans)\w*/g],['tempo',/\b(?:temp|predk|szybko)\w*/g],
  ['co sądzisz o tym biegu',/\b(?:ocen|chwal|pochwal|widzisz|zaliczon|odhaczon|zrobion|wpadl|sadz|mysl|dobrz|niezl|slab)\w*/g]]
const poRdzeniach=t=>{let naj=null;for(const [q,re] of RDZENIE){const n=t.match(re)?.length??0;if(n>(naj?.n??0))naj={q,n}}return naj?.q??null}
const czysc=t=>t.replace(/[,.!?;:]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim()
const WSTEP=/^(?:(?:no|a|ale|to|i|ok|okej|dobra|dobrze|hm+|ej|hej|sluchaj|wiechu|wiesiu|wieslaw\w*|stary|kurde|prosze|powiedz|powiedz mi|mow|sorry|jeszcze|teraz) )+/
// stan: {bieg:{dzien}, watek, temat (ostatni), cicho, przedOkresem, wybor}. Zwraca {co,...}.
function zrozum(tekst,{dzis,watek=null,temat=null,cicho=false,przedOkresem=null,wybor=null,seria:zSerii=false,bieg=null,numer=null}={}){
  const surowy=String(tekst).slice(0,400),w=wola(surowy,{cicho});if(w)return {co:'sterowanie',wola:w}
  let t=SKROTY.reduce((a,[x,y])=>a.replace(x,y),czysc(plaski(surowy))).replace(/\s+/g,' ').trim();
  // „22 km w nogach”, „maraton zaliczony”: dystans tego biegu jest nazwą biegu, a nie numerem kilometra ani pytaniem.
  // „Ile by wyszedł maraton w tym tempie?” o maratonie: odpowiedzią jest jego czas.
  if(bieg?.metry&&/\bile (?:by|bym)\b|\bile wyszedl?by\b/.test(t)&&/\btemp/.test(t)&&Math.abs((dystans(t)?.metry??0)/bieg.metry-1)<.02)return {co:'pytanie',pytanie:'ile trwał bieg'}
  const ten=bieg?.metry?dystans(t):null;if(ten&&Math.abs(ten.metry/bieg.metry-1)<.06&&t.split(' ').length>3&&!/\b(?:na|w|od|po|przy) \d{1,2} ?(?:km|kilometr)/.test(t))t=t.replace(/\b\d{1,3}(?:[.,]\d+)? ?(?:km|kilometr\w*)\b|\b(?:polmaraton|polowk|maraton|dych|dysz|piatk)\w*/,'bieg').trim()
  const slow=t.split(' ').length,goly=t.replace(WSTEP,''),zBiegu=rozpoznajPytanie(t,watek)
  if(!t)return {co:'nic'}
  if(ZAPOMNIJ.test(t)&&!/\b(?:nie|zebym nie|zebys nie) zapomn/.test(t))return {co:'zapomnij',wszystko:WSZYSTKO.test(t),bieg:BIEG.test(t)&&!WSZYSTKO.test(t),temat:rozpoznajPytanie(t.replace(ZAPOMNIJ,' ').replace(/\b(?:o|na temat|temat\w*)\b/g,' ').trim(),null)?.temat??null}
  if(ZMIANA.test(t)&&!/\b(?:pokaz|jak)\b/.test(t))return {co:'zmiana'}
  if(wybor){const n=/^(?:\w+ )?(?:ten )?(?:pierwsz|1)\w*(?: \w+)?$/.test(goly)?0:/^(?:\w+ )?(?:ten )?(?:drug|2)\w*(?: \w+)?$/.test(goly)?1:/^(?:\w+ )?(?:ten )?(?:trzec|3)\w*(?: \w+)?$/.test(goly)?2:-1,d=dzien(t,dzis);if(n>=0&&n<wybor.length)return {co:'wybor',nr:n};if(d&&t.split(' ').length<=5&&wybor.filter(x=>x.dzien===d).length===1)return {co:'wybor',nr:wybor.findIndex(x=>x.dzien===d)};if(/\b(?:krotsz|krotk)/.test(t)||/\b(?:dluzsz|dlug)/.test(t)){const s=[...wybor].sort((a,b)=>a.metry-b.metry);return {co:'wybor',nr:wybor.indexOf(/\bkrot/.test(t)?s[0]:s.at(-1))}}}
  // Styl sam albo razem z pytaniem: „krótko, który był najszybszy?”.
  const LISTA=/\b(?:rozpisz\w*|wypisz\w*|po kolei|po kilometrach|kilometr po kilometrze|(?:wszystki\w*|kazd\w*|poszczegoln\w*) (?:\w+ )?(?:kilometr\w*|powtorz\w*|odcin\w*|czas\w*|temp\w*|czterysetk\w*|tysiac\w*)|(?:czasy|tempa|miedzyczasy) (?:wszystk\w*|kazd\w*|poszczeg\w*|powtorz\w*|odcin\w*|kilometr\w*|po)|miedzyczas\w*)\b/
  if(LISTA.test(t))return {co:'lista'}
  const styl=KROCEJ.test(t)?'krotko':PROSCIEJ.test(t)?'prosto':DOKLADNIEJ.test(t)&&!/\bgdzie dokladnie\b/.test(t)?'dokladnie':null
  if(styl){const r=goly.replace(KROCEJ,' ').replace(PROSCIEJ,' ').replace(DOKLADNIEJ,' ').replace(/\s+/g,' ').trim().replace(WSTEP,''),q=r.split(' ').length>=2?rozpoznajPytanie(r,watek)??(samNumer(r)||poRdzeniach(r)&&r.split(' ').length<8?{temat:'rdzen'}:null):null;if(!q||['ogolne','dlaczego-tak','wiarygodnosc'].includes(q.temat)&&temat)return {co:'styl',styl,temat:null};const x=zrozum(r,{dzis,watek,temat,przedOkresem,seria:zSerii,bieg});if(['gadka','nie-wiem','dzieki','nic'].includes(x.co))return {co:'styl',styl,temat:null};return {...x,styl}}
  if(KIM.test(t))return {co:'kim'}
  if(WITAJ.test(goly)||WITAJ.test(t))return {co:'witaj'}
  // „A we wrześniu?”: miesiąc z nazwy, bez dnia i bez pytania o sumę.
  const mies=!/\b(?:ile|suma|lacznie)\b|\d/.test(t)&&t.match(/\b(?:w|we) (stycz|lut|marc|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)\w*/)?.[1],nrM=mies?MIES.findIndex(x=>mies.startsWith(x))+1:0
  if(nrM){const r=+dzis.slice(0,4)-(nrM>+dzis.slice(5,7)?1:0);return {co:'porownaj',miesiac:r+'-'+String(nrM).padStart(2,'0')}}
  const cofka=temu(t),por=POROWNAJ.test(t),d=dzien(t,dzis)
  // „Gdybym pobiegł półmaraton”: dystans w zdaniu, a nie w dzienniku.
  const dys=dystans(t);if(dys&&(GDYBY.test(t)||/\b(?:stac|dam rade|dalabym|dalbym|zmieszcz\w*|zejd\w*|zlam\w*)\b/.test(t)||/^(?:a )?(?:na )?(?:polmaraton|maraton|polowk\w*|dych\w*|piatk\w*)(?: \w+)?$/.test(goly.replace(/^(?:(?:nie|jednak|moze|raczej|to) )+/,''))&&/^hip/.test(temat??'')||(/^hip/.test(temat??'')||/\bczas na\b|\bile na\b|\bna ile\b|\burwe\b|\b(?:godzin|ponizej)\w*/.test(t)||/\b(?:polmaraton|maraton|polowk)\w*/.test(t)&&surowy.includes('?'))&&!por&&!(bieg?.metry&&Math.abs(dys.metry/bieg.metry-1)<.06))&&!/\b(?:pierwsz|ostatni|drug)\w*/.test(t)&&!/\bzlam\w*|\bzejsc\b/.test(t))return {co:'gdyby',...dys}
  const zdanie=!surowy.includes('?')&&!PYTAJNE.test(t)
  if(zdanie&&/^(?:dzieki|dziekuje)\b/.test(goly))return {co:'dzieki'}
  const okres=zdanie&&ZMECZENIE.test(t)?null:pytanieOOkres(t,dzis,przedOkresem)??(/\bile\b/.test(t)&&!/\bkm\b|\bczas/.test(t)?pytanieOOkres('ile km '+(t.match(/\bw (?:tym|zeszlym|poprzednim|ubieglym) (?:tygodniu|miesiacu|roku)\b/)?.[0]??''),dzis,null):null)
  if(okres&&(/\b(?:ile|kilometraz|suma|lacznie|razem)\b/.test(t)||!cofka&&!por&&(okres.zRozmowy||!zBiegu||/\btygodn|\btydzien|\bmiesiac/.test(t)&&!/\bforma\b|\bpostep/.test(t))))return {co:'okres',okres}
  if(WROC.test(t)&&!/\b(?:wracalem|wracalam|powrocie|biegania|kiedy|tam i z powrotem)\b/.test(t))return {co:'inny',ktory:'tamten',dzien:d}
  if(cofka&&!(/\brok|\blat/.test(cofka.slowo)&&cofka.dni>300))return {co:'porownaj',temu:cofka}
  if(por&&(d||/\b(?:tamt\w*|drug\w*(?! polow)|inn\w*|poprzedni\w*|ostatni\w* (?:bieg|trening|dlug|spokojn|ciagl|interwal)\w*|wczesniejsz\w* (?:bieg|trening)\w*)\b/.test(t))&&!/\b(?:polow\w*|cwiart\w*|kilometr\w*|powtorz\w*|odcin\w*|biegi|biegami|treningami)\b/.test(t))return {co:'porownaj',dzien:d,poprzedni:/\b(?:poprzedni|ostatni|wczesniejsz)\w*/.test(t)}
  if(/\b(?:tamte|poprzednie|wczesniejsze|dawne|poprzednim razem|ostatnim razem|poprzednich|wczesniejszych|ostatnich|podobn\w*|zwykle|zazwyczaj|na co dzien)\b/.test(t)&&!/\b(?:kilometr\w*|powtorz\w*|odcin\w*)\b/.test(t))return {co:'porownaj',podobne:true}
  if(/\b(?:mecz|serial|film)\w*/.test(t))return {co:'poza'}
  // „A ten drugi był szybszy?” to porównanie, a nie przełączenie.
  if(/\b(?:drug\w*|tamt\w*|inn\w*) .*\b(?:szybszy|wolniejszy|lepszy|gorszy)\b/.test(t)&&!/\b(?:polow|kilometr|powtorz)\w*/.test(t))return {co:'porownaj',dzien:null}
  // „I następny?” po kilometrze albo powtórzeniu: sąsiedni numer.
  const sasiad=numer&&goly.match(/^(?:ten |ta |to )?(nastepn|kolejn|poprzedni|wczesniejsz)\w*$/)?.[1];if(sasiad)return {co:'pytanie',pytanie:(zSerii?'powtórzenie ':'')+(numer+(/^n|^k/.test(sasiad)?1:-1))+(zSerii?'':' kilometr')}
  if(/\b(?:przelacz|przejdz|przeskocz|otworz|zmien)\w*/.test(t)&&(/\b(?:krotk|dlug)\w*/.test(t)||/\bdrug\w*/.test(t)&&!/\b(?:kilometr|km|polow|powtorz)\w*/.test(t)))return {co:'inny',ktory:'drugi',dzien:null}
  // Inny bieg: wskazany dniem albo słowem, z ruchem w zdaniu albo samą nazwą biegu. „A drugi?” po kilometrze znaczy drugi kilometr.
  const seria=/^(?:kilometr|powt|powtorzenie|najszybszy|najwolniejszy)/.test(temat??''),pozycja=/\b(?:kilometr\w*|km|powtorz\w*|odcin\w*|polow\w*|seri\w*|przerw\w*|podbieg\w*|interwal\w*)\b/.test(t)
  if(!pozycja&&(d&&(d!==bieg?.dzien||/\b(?:drug|inn|krot|tamt)\w*/.test(t))&&(BIEG.test(t)||RUSZ.test(t)||slow<=4)||/^(?:ten |ta )(?:krotsz|dluzsz)\w*(?: bieg\w*| trening\w*)?$/.test(goly)||INNY.test(t)&&RUSZ.test(t)&&!/\bpokaz\b(?!.*\b(?:drug|inn|tamt|wczoraj|dzisiejsz)\w*)/.test(t)&&(BIEG.test(t)||/\b(?:drug|inn|tamt|wczorajsz|poprzedni)\w*$/.test(t)||/\btamt\w*\b/.test(t)&&slow<=6)||/^(?:ten |tamten |ta )?(?:drug\w*|inn\w*|tamt\w*|poprzedni\w*)(?: (?:bieg|trening)\w*)?$/.test(goly)&&!(seria&&!BIEG.test(goly)&&!/\btamt/.test(goly))||zBiegu?.temat==='inny-bieg'&&!seria))
    return {co:'inny',dzien:d,ktory:/\bpoprzedni\w*|\bwczesniejsz\w*/.test(t)?'poprzedni':/\bnastepn\w*/.test(t)?'nastepny':'drugi',krotszy:/\bkrot\w*/.test(t)}
  if(seria&&/^(?:ten |ta )?(?:pierwsz|drug|trzec|czwart|piat|szost|siodm|osm|dziewiat|dziesiat)\w*$/.test(goly))return {co:'pytanie',pytanie:(/^powt/.test(temat)?'powtorzenie ':'kilometr ')+['pierwsz','drug','trzec','czwart','piat','szost','siodm','osm','dziewiat','dziesiat'].findIndex(x=>goly.replace(/^(?:ten|ta) /,'').startsWith(x)).toString().replace(/\d+/,x=>+x+1)}
  if(/^gdzie to\b(?! (?:widac|masz|wiesz|liczysz))/.test(goly)&&temat)return {co:'pokaz',gdzie:/\btras|\bmap/.test(t)?'mapa':null}
  if(zBiegu?.temat==='pokaz')return {co:'pokaz',gdzie:/\bwykres/.test(t)?'wykres':/\bmap|\btras/.test(t)?'mapa':/\b(?:odtworz|pusc|powtork|replay|odpal)/.test(t)?'powtorka':null}
  if(JUTRO.test(t))return {co:'jutro'}
  if(ZART.test(t))return {co:'zart'}
  if(/\b(?:poczat|starcie|startu)\w*/.test(t)&&/\b(?:kon(?:c|iec)|finisz|met[ay]\b)\w*/.test(t))return {co:'pytanie',pytanie:'jaka końcówka'}
  if(POGODA.test(t))return {co:'pytanie',pytanie:'jaka była pogoda'}
  if(/\bjaki\w* (?:\w+ ){0,3}temp\w*/.test(t)&&!/\b(?:kilometr|powtorz|polow|koncow|poczat|plan|odcin)\w*|\bkm\b(?! )/.test(t)&&!zSerii)return {co:'pytanie',pytanie:'tempo'}
  if(/\b(?:skad (?:taki|ten|te|to|te|ty|masz|wiesz)|zmyslasz|zmyslone|wymysl\w*|policzyles|wylicz\w*|liczone|po czym|wniosek|liczysz|obliczyles|zgadujesz)\b/.test(t))return {co:'pytanie',pytanie:'skąd to wiesz'}
  if(/\bdystans\w*\b.*\b(?:zegar\w*|biezni\w*|gps\w*|pewn\w*|prawdziw\w*)|\bz (?:zegarka|biezni|gps\w*|pliku) czy\b/.test(t))return {co:'pytanie',pytanie:'czy dystans jest wiarygodny'}
  if(/\b(?:od linijki|jedno tempo|jednym tempem|rown\w* temp\w*|jednakow\w*|falowal\w*|rowniutk\w*|rowno|rownym tempem|jak zegarek)\b/.test(t))return {co:'pytanie',pytanie:'czy biegłem równo'}
  if(/\b(?:stawal\w*|przystan\w*|przystaw\w*|zatrzym\w*|stalem|stalam|stanalem|stanelam)\b/.test(t))return {co:'pytanie',pytanie:'ile trwały postoje'}
  if(/\bgdzie\b.*\b(?:uciekl\w*|stracil\w*|posypal\w*|siadl\w*|puscil\w*)\b/.test(t))return {co:'pytanie',pytanie:'gdzie zwolniłem'}
  if(/\b(?:gdyb|jakb)\w*\b.*\bnie\b/.test(t)&&(ZMECZENIE.test(t)||/\b(?:zwoln|siad|slab|spuch|oslab)\w*/.test(t)))return {co:'pytanie',pytanie:'gdybym utrzymał tempo z początku'}
  // „Zwolniłem najbardziej” to jeden odcinek, a nie trwały spadek.
  if(/\bnajgorzej\b|\bgdzie\b.*\bnajsl?abiej\b/.test(t))return {co:'najwolniejszy'}
  if(/\bnajbardziej\b.*\b(?:zwoln|siad|slab|opad)|\b(?:zwoln|siad|slab)\w*\b.*\bnajbardziej\b/.test(t))return {co:'najwolniejszy'}
  if(/\bocen\w*|\bco (?:\w+ )?(?:sadzisz|myslisz|powiesz|widzisz)\b/.test(t)&&!/\b(?:tetn|puls|koncow|poczat|powtorz|plan)\w*/.test(t))return {co:'pytanie',pytanie:'co sądzisz o tym biegu'}
  // Powiedzenie o zmęczeniu bez pytania. Z numerem kilometra sprawdzamy ten kilometr.
  if(ZMECZENIE.test(t)&&!/^tetno/.test(zBiegu?.temat??'')&&!/\b(?:gdzie|kiedy|ktor\w*|dlaczego|czemu|ile|czy|jaki\w*)\b/.test(t)){const nr=rozpoznajPytanie(t+' kilometr',null),n=/\b(?:na|od|po|przy|kolo|okolo|w)\b.*\b(?:\d{1,2}|pierwsz\w*|drug\w*|trzec\w*|czwart\w*|piat\w*|szost\w*|siodm\w*|osm\w*|dziewiat\w*|dziesiat\w*|\w+nast\w*|dwudziest\w*|trzydziest\w*)\b/.test(t)&&!/\bpolow|\bminut|\bseri|\bpowtorz|\bodcin|\binterwal/.test(t)&&nr?.temat==='kilometr'?nr.nr:null;return {co:'zmeczenie',nr:n,gora:/\b(?:podbieg|gork|pod gor)/.test(t)}}
  if(/^(?:dlaczego|czemu|z czego to|a to czemu|jak to|niby czemu|skad to)(?: \w+)?$/.test(goly)&&!/\b(?:wiesz|masz|liczb\w*)\b/.test(goly)&&/^(?:najwol|zwoln|kilometr|koncow|poczatek|rowno|powt|tetno|ogolne|historia)/.test(temat??''))return {co:'przyczyna'}
  // Seria powtórzeń: „najlepsze”, „najsłabsza”, „trzecie” mówią o powtórzeniach, chyba że pada kilometr.
  const km=/\bkm\b|\bkilometr/.test(t),N=samNumer(t)
  if(zSerii&&!km&&/\b(?:najlepsz|najszybsz)\w*/.test(t))return {co:'pytanie',pytanie:'najszybsze powtórzenie'}
  if(zSerii&&!km&&/\b(?:najslabsz|najgorsz|najwolniejsz)\w*/.test(t))return {co:'pytanie',pytanie:'najwolniejsze powtórzenie'}
  if(N&&(!zBiegu||['ogolne','wiarygodnosc'].includes(zBiegu.temat)))return {co:'pytanie',pytanie:(zSerii&&!km?'powtórzenie ':'')+N+(zSerii&&!km?'':' kilometr')}
  if(OCENA.test(t)&&(!zBiegu||['plan','wiarygodnosc','ogolne'].includes(zBiegu.temat)))return {co:'pytanie',pytanie:'co sądzisz o tym biegu'}
  if(!zBiegu&&temat&&/\b(?:dlaczego|czemu)\b/.test(t))return {co:'przyczyna'}
  if(zBiegu&&zBiegu.temat!=='ogolne')return {co:'pytanie',pytanie:t}
  // Ostatnia próba: po rdzeniach. Pytanie albo prośba, a nie luźne zdanie.
  const rdzen=surowy.includes('?')||PYTAJNE.test(t)||/\b(?:ocen|chwal|licz|zobacz|mow)\b/.test(t)?poRdzeniach(t):null
  if(!zBiegu&&/\b(?:map|wykres)\w*/.test(t))return {co:'pokaz',gdzie:/\bwykres/.test(t)?'wykres':'mapa'}
  if(!zBiegu&&rdzen)return !zSerii?{co:'pytanie',pytanie:rdzen}:{co:'pytanie',pytanie:rdzen.replace('kilometr','powtórzenie')}
  if(DZIEKI.test(t)&&slow<=9&&!surowy.includes('?'))return {co:'dzieki'}
  if(zBiegu)return {co:'pytanie',pytanie:t}
  if(POZA.test(t))return {co:'poza'}
  // Zdanie bez pytania to rozmowa, a nie zagadka do rozwiązania.
  if(zdanie&&slow>=3)return {co:'gadka'}
  return {co:'nie-wiem'}
}
return {przesun:przesun,DYSTANSE,dystans,dzien,temu,zrozum}
})()
// ── /przy-biegu/mysl.mjs
M["/przy-biegu/mysl.mjs"]=(()=>{
const {calaAnaliza,kluczBiegu}=Z["/sport-science/calosc-biegu.mjs"]
const {odpowiedzBiegu,dzienSlowem}=Z["/sport-science/odpowiedzi-biegu.mjs"]
const {historiaBiegu,podobneBiegi}=Z["/sport-science/historia-biegu.mjs"]
const {nowyKontekst,sprawdzKontekst,bezZdrowia}=Z["/sport-science/kontekst-biegu.mjs"]
const {fakt}=Z["/sport-science/fakty-biegu.mjs"]
const {sprawdzOdpowiedz}=M["/sport-science/walidator-biegu.mjs"]
const {odpowiedzOOkresie}=Z["/wiechu/okresy.mjs"]
const {zdrowie:granica}=M["/przy-biegu/zdrowie.mjs"]
const {zrozum,przesun}=M["/przy-biegu/zrozum.mjs"]
// Rozmowa o konkretnym biegu. Liczy silnik Cloud II (calosc-biegu, odpowiedzi-biegu, historia-biegu), tu powstaje tylko rozmowa: wątek, ton i przełączanie biegów.
// Każda odpowiedź z liczbą przechodzi przez walidator Cloud II. Gdy ozdobione zdanie nie przejdzie, zostaje goły tekst silnika, a gdy i on nie przejdzie, nie pokazujemy nic.
// dane: {kto(), wpis(ref), przebieg(ref), dziennik(dzien), plan(w), okres?(od,do), ochrona?()}. Poziom A ma tylko jeden plik i daje null zamiast dziennika.









const ZNANYCH=4,duza=s=>s?s[0].toUpperCase()+s.slice(1):s
const PYTANIA=['Co sądzisz o tym biegu?','Gdzie najbardziej zwolniłem?','A miesiąc temu?']
const metry=(id,nazwa,m)=>fakt(id,nazwa,m,'m',{zrodlo:'dziennik osoby',metoda:'dystans z dziennika'})
const nazwaBiegu=w=>dzienSlowem(w.dzien).replace(/ \d{4}$/,'')+', '+metry('x','x',w.metry).zapis
const blad=(powod,tekst)=>Object.assign(Error(powod),{powod,tekst})
// Jedno zdanie o całości, wyłącznie z ustaleń raportu. Bez liczb, bez przyczyn i bez płci.
function wrazenie({raport:r,plan}){
  const T=r.tempo,P=r.powtorzenia
  if(!r.zPliku)return 'Mam z tego biegu tylko dystans i czas, więc opowiem krótko.'
  if(P){
    const s=plan?.serie
    if(s?.brakuje)return 'Seria urwana przed końcem, ale to, co jest, da się czytać.'
    if(!P.porownywalne)return 'Odcinki różnej długości, więc każdy czytam osobno.'
    if(P.zwolnienie)return 'Początek serii mocny, a końcówka zapłaciła rachunek.'
    const roz=r.fakty.find(f=>f.id==='powt-rozrzut')?.wartosc;if(roz!==undefined&&roz!==null&&roz<2)return 'Odcinki jak od linijki.'
    return 'Seria zrobiona.'
  }
  const start=r.charakter?.rodzaj==='Start'?'No to zawody. ':''
  if(T.stan!=='policzone')return start||'Krótki bieg, więc bez wielkich wniosków.'
  if(T.zwolnienie)return start+'Do pewnego momentu ładnie, potem tempo siadło.'
  if(r.charakter?.rodzaj==='Progresja')return 'Ładnie rozegrane: z każdą częścią szybciej.'
  if(T.polowy.rodzaj==='negative split')return start+'Ładnie rozegrane: druga część szybsza od pierwszej.'
  if(T.polowy.rodzaj==='równe połowy')return start+'Równo, bez szarpania.'
  return start+'Początek szybszy, końcówka spokojniejsza.'
}
function mysl({dane,dzis,zdrowie=true,ujmij=null,historia=true}){
  let ostatniRuch=null,teraz=null,tamten=null,wspomniany=null,styl=null,okres=null,wybor=null,cicho=false,nr=0,kto=null,zart=0,wstrzymana=null
  const znane=new Map,dzien=()=>typeof dzis==='function'?dzis():dzis
  // ── Bieg i jego świeżość ──
  const surowyNaWpis=w=>dane.naWpis(w)
  async function otworz(ref,swiezy=null){
    const s=swiezy??await dane.wpis(ref);if(!s)throw blad('usunięty','Tego biegu nie ma już w dzienniku. Wybierz inny.')
    const w=surowyNaWpis(s),klucz=kluczBiegu(w),stary=znane.get(klucz)
    if(stary&&stary.w.wersja===w.wersja)return stary
    const b={ref:{dostawca:s.dostawca,id:s.id},w,klucz,kontekst:nowyKontekst({osoba:kto.osoba,relacja:kto.relacja,wpis:w,zgody:{zdrowie}}),analiza:null,watek:null,ostatnie:null,momenty:[],sam:false}
    znane.delete(klucz);znane.set(klucz,b);if(znane.size>ZNANYCH)for(const [k,x] of znane)if(x!==teraz&&x!==tamten&&x!==b){znane.delete(k);break}
    return b
  }
  async function policz(b){
    if(b.analiza)return b.analiza
    const [przebieg,d,plan]=await Promise.all([dane.przebieg(b.ref),historia?dane.dziennik(b.w.dzien):null,dane.plan(b.w)])
    b.dziennik=d;b.bezPliku=!przebieg;b.metryPliku=przebieg?.metry??null
    const a=calaAnaliza({wpis:b.w,przebieg,wersjePlanu:plan??[],dziennik:d?.wpisy??null,dziennikOd:d?.od??null})
    return b.analiza=zdrowie?a:bezZdrowia(a)
  }
  // Przed każdą odpowiedzią: to samo konto, ta sama relacja, ten sam bieg w tej samej wersji. Inaczej zaczynamy od nowa i mówimy o tym.
  async function sprawdz(){
    const k=await dane.kto()
    if(kto&&(k.osoba!==kto.osoba)){zapomnij();throw blad('konto','To był bieg z innego konta. Otwórz swój.')}
    if(kto&&k.relacja!==kto.relacja){const ref=teraz?.ref;zapomnij();kto=k;if(ref)teraz=await otworz(ref);return 'Zmieniły się dostępy albo zgody, więc zaczynam ten bieg od nowa. '}
    kto=k;if(!teraz)return ''
    const s=await dane.wpis(teraz.ref),w=s?surowyNaWpis(s):null,x=sprawdzKontekst(teraz.kontekst,{osoba:k.osoba,widz:k.osoba,relacja:k.relacja,zgody:{zdrowie},wpis:w})
    if(x.wazny)return ''
    if(x.powod==='usunięty'){znane.delete(teraz.klucz);teraz=null;throw blad('usunięty',x.zdanie+' Wybierz inny.')}
    znane.delete(teraz.klucz);if(tamten===teraz)tamten=null;teraz=await otworz(teraz.ref,s);dane.odswiez?.();return 'Ten bieg został przed chwilą poprawiony, więc liczę go od nowa. '
  }
  // Silnik bywa bez słów, choć rozpoznał temat. Pusta odpowiedź to brak odpowiedzi.
  // „Trzy odcinki z rzędu” to słowa silnika, a jego własny walidator liczy „trzy” jako liczbę bez źródła.
  const surowa=(b,pytanie,watek=b.watek)=>{const o=odpowiedzBiegu({...b.analiza,pytanie,watek,zgody:{zdrowie}});return o.czesci?{...o,czesci:o.czesci.map(c=>({...c,tekst:c.tekst.replace('Najrówniejsze trzy odcinki z rzędu:','Najrówniej było na odcinkach')}))}:o}
  // Dystans poprawiony w dzienniku: średnia i odcinki z pliku mają wtedy różne podstawy, więc mówimy to od razu.
  const inny=b=>{const p=b.metryPliku;return p&&b.w.metry&&Math.abs(p-b.w.metry)/b.w.metry>.01?[czesc('uwaga','Dystans w dzienniku różni się od pliku: średnia liczy się z dziennika, a odcinki i połowy z pliku.')]:[]}
  const silnik=(b,pytanie,watek=b.watek)=>{const o=surowa(b,pytanie,watek);return o?.czesci.length?o:null}
  // ── Składanie odpowiedzi ──
  const czesc=(rodzaj,tekst)=>({rodzaj,tekst})
  function zlacz(...l){const c=[],f=[],m=[];for(const o of l)if(o){for(const x of o.czesci)if(!c.some(y=>y.tekst===x.tekst))c.push(x);for(const x of o.fakty)if(!f.some(y=>y.id===x.id&&y.wartosc===x.wartosc))f.push(x);for(const x of o.momenty)if(!m.includes(x))m.push(x)}return {czesci:c,fakty:f,momenty:m,temat:l[0]?.temat??null}}
  const SKROT={ogolne:1,historia:2,rowno:1,zwolnienie:1,powt:2,plan:1,tetno:1,gory:1,koncowka:1,poczatek:1,kilometr:1}
  // Zastrzeżenie o niepewnym dystansie zostaje w każdej długości.
  const krotko=(o,ile=SKROT[o.temat]??1)=>{const l=o.czesci.filter(x=>x.rodzaj!=='granica'&&x.rodzaj!=='wstep'),w=o.temat==='ogolne'?o.czesci.filter(x=>x.rodzaj==='wstep'):[];return {...o,czesci:[...w,...l.slice(0,ile),...l.slice(ile).filter(x=>x.rodzaj==='uwaga'&&/dystans/i.test(x.tekst))]}}
  const WIECEJ={ogolne:['czy biegłem równo','jaka końcówka','średnie tętno','podbiegi','czy robię postępy'],najwolniejszy:['gdzie zwolniłem','najszybszy kilometr'],najszybszy:['najwolniejszy kilometr','czy biegłem równo'],zwolnienie:['czy biegłem równo','jaka końcówka'],rowno:['najszybszy kilometr','najwolniejszy kilometr','jaka końcówka'],powt:['jakie przerwy','ostatnie powtórzenia','najszybsze powtórzenie'],kilometr:['czy biegłem równo'],tetno:['dryf tętna','strefy'],historia:['rok temu'],plan:['tempo z planu','ile powtórzeń w planie'],tempo:['ile trwały postoje','czy biegłem równo'],koncowka:['gdzie zwolniłem'],poczatek:['jaka końcówka'],gory:['kadencja']}
  const serio=o=>o&&!o.czesci.every(x=>x.rodzaj==='brak'||x.rodzaj==='granica')
  function dokladniej(b,o){const t=b.analiza.raport.powtorzenia&&o.temat==='ogolne'?WIECEJ.powt.concat('średnie tętno','tempo z planu'):WIECEJ[o.temat]??[];return zlacz(o,...t.map(q=>silnik(b,q,null)).filter(serio))}
  // Prościej: to samo ustalenie bez słów z książki. Liczby zostają w zapisie silnika.
  const SLOWA=[[/Dryf tętna: ([^.]+)\. To spadek tempa przypadającego na uderzenie serca między połowami biegu\./,'Pod koniec serce pracowało trochę inaczej niż na początku przy tym samym biegu: różnica $1.'],[/ \((?:positive|negative) split\)/,''],[/ \(równe połowy\)/,', czyli tak samo'],[/Odcinki różniły się od średniej typowo o [^.]+\./,''],[/Rozrzut: [^.]+?, czyli były praktycznie równe\./,'Wszystkie były praktycznie równe.'],[/Wobec (\d+) podobn\w+ bieg\w+ tempo jest/,'W porównaniu z Twoimi podobnymi biegami ($1) tempo jest'],[/Średnia kadencja/,'Kroki na minutę'],[/Typowy kilometr tego biegu/,'Zwykły kilometr tego dnia']]
  const LUDZKO={zwolnienie:b=>b.analiza.raport.tempo.zwolnienie&&!b.analiza.raport.powtorzenia?'Najpierw szło, a potem każdy kolejny kawałek był wolniejszy.':null,historia:(b,o)=>{const f=o.fakty.find(x=>x.id==='roznica-podobne'||x.id==='roznica-miesiac'||x.id==='roznica-ostatni-podobny');return !f?null:Math.abs(f.wartosc)<3?'Biegniesz tak samo jak ostatnio.':'Biegniesz '+(f.wartosc<0?'szybciej':'wolniej')+' niż wcześniej na podobnych biegach.'},'hip-dystans':()=>'Mnożę tempo przez dystans i tyle. Nogi mogą mieć inne zdanie.',ogolne:b=>{const f=b.analiza.historia?.fakty?.find(x=>x.id==='roznica-podobne');return wrazenie(b.analiza)+(f&&!b.analiza.raport.powtorzenia?' Na tle podobnych biegów: '+(Math.abs(f.wartosc)<3?'tak jak zwykle.':f.wartosc<0?'szybciej niż zwykle.':'wolniej niż zwykle.'):'')}}
  const prosciej=(b,o)=>{const k=krotko(o,o.temat==='ogolne'?1:2),z=LUDZKO[o.temat]?.(b,o);return {...k,czesci:[...(z?[czesc('wstep',z)]:[]),...k.czesci.filter(x=>x.rodzaj!=='wstep').map(x=>({...x,tekst:SLOWA.reduce((t,[a,c])=>t.replace(a,c),x.tekst).replace(/\s+/g,' ').trim()})).filter(x=>x.tekst)]}}
  const wStylu=(b,o,s)=>s==='krotko'?krotko(o):s==='prosto'?prosciej(b,o):s==='dokladnie'?dokladniej(b,o):o
  // Stan ochrony liczy się tylko wtedy, gdy jest w nim wprost prawda lub fałsz. Wszystko inne to brak odpowiedzi.
  const ochrona=async()=>{const o=await dane.ochrona?.().catch(()=>null);return typeof o?.wstrzymane==='boolean'?o:undefined}
  // Ostatnia kontrola przed ekranem.
  function kontrola(o,goly){
    const ok=x=>sprawdzOdpowiedz(x.czesci.map(c=>c.tekst).join(' '),x.fakty).zgodne
    if(ok(o))return o
    if(goly&&ok(goly))return {...goly,poprawiona:true}
    return {czesci:[czesc('brak','Nie pokażę tej odpowiedzi, bo jedna z liczb nie ma potwierdzenia w danych biegu.')],fakty:[],momenty:[],temat:o.temat,odrzucona:true}
  }
  const wynik=(o,x={})=>({czesci:o.czesci??[],tekst:(o.czesci??[]).map(c=>c.tekst).join(' '),fakty:o.fakty??[],momenty:o.momenty??[],temat:o.temat??null,bieg:teraz?.klucz??null,akcje:[],wykonaj:null,sterowanie:null,...(o.poprawiona?{poprawiona:true}:{}),...(o.odrzucona?{odrzucona:true}:{}),...x})
  const samo=(tekst,x={})=>wynik({czesci:[czesc('rozmowa',tekst)],temat:x.temat??null},x)
  // ── Wybór innego biegu ──
  const refy=l=>l.map(w=>({ref:{dostawca:w.dostawca,id:w.id},w})),biegi=b=>(b.dziennik?.wpisy??[]).filter(w=>w.grupa==='bieg'&&w.metry&&w.czas)
  const zapytajKtory=(l,wstep,po='przelacz')=>{wybor=l.slice(0,4).map(x=>({...x,dzien:x.w.dzien,metry:x.w.metry,po}));const f=wybor.map((x,i)=>metry('wybor-'+i,'dystans biegu do wyboru',x.w.metry));return wynik({czesci:[czesc('rozmowa',wstep)],fakty:f},{akcje:wybor.map((x,i)=>({rodzaj:'wybor',nr:i,nazwa:nazwaBiegu(x.w)}))})}
  async function kandydaci(i){
    await policz(teraz);const l=biegi(teraz).filter(w=>kluczBiegu(w)!==teraz.klucz)
    if(i.dzien)return l.filter(w=>w.dzien===i.dzien)
    if(i.ktory==='poprzedni')return [l.filter(w=>w.utc<teraz.w.utc).sort((a,b)=>b.utc-a.utc)[0]].filter(Boolean)
    if(i.ktory==='nastepny')return [l.filter(w=>w.utc>teraz.w.utc).sort((a,b)=>a.utc-b.utc)[0]].filter(Boolean)
    if(i.ktory==='tamten'&&tamten)return [tamten.w]
    const k=[wspomniany,tamten?.w,...l.filter(w=>w.dzien===teraz.w.dzien)].filter(w=>w&&kluczBiegu(w)!==teraz.klucz);return k.filter((w,n)=>k.findIndex(x=>kluczBiegu(x)===kluczBiegu(w))===n)
  }
  async function przelacz(ref){
    const b=await otworz(ref);if(b===teraz)return samo('Właśnie o nim rozmawiamy: '+nazwaBiegu(b.w)+'.')
    tamten=teraz;teraz=b;wspomniany=null;wybor=null;okres=null;b.sam=true
    await policz(b);const o=ogolna(b),p='Przełączam się na bieg: '+nazwaBiegu(b.w)+'. Od teraz mówię o nim. '
    return zapamietaj(b,{...o,czesci:[czesc('rozmowa',p.trim()),...krotko(o).czesci],fakty:[...o.fakty,metry('ten-dystans','dystans wybranego biegu',b.w.metry)]},o,{przelaczono:true,opis:b.w})
  }
  function zapamietaj(b,o,goly=o,x={}){
    const k=kontrola(o,goly);b.ostatnie={o:goly,temat:o.temat};if(k.momenty.length)b.momenty=k.momenty
    return wynik(k,{...x,akcje:[...(x.akcje??[]),...przyciski(k)]})
  }
  const przyciski=o=>{const m=o.momenty[0];return m?[...(m.dzialania.wykres?[{rodzaj:'wykres',nazwa:'Pokaż na wykresie',moment:m}]:[]),...(m.dzialania.mapa?[{rodzaj:'mapa',nazwa:'Pokaż na mapie',moment:m}]:[]),...(m.dzialania.powtorka?[{rodzaj:'powtorka',nazwa:'Odtwórz fragment',moment:m}]:[])]:[]}
  // ── Odpowiedzi ──
  function ogolna(b){const o=silnik(b,'co sądzisz o tym biegu');b.watek=o.watek;const ch=b.analiza.raport.charakter;return {...o,czesci:[czesc('wstep',wrazenie(b.analiza)),...o.czesci.filter(x=>x.tekst!==ch.zdanie||ch.skad==='przypuszczenie'),...inny(b)]}}
  function zwykla(b,pytanie,wstep=null){const o=silnik(b,pytanie);if(!o)return null;if(o.temat==='ogolne')return ogolna(b);b.watek=o.watek;if(/^(?:rowno|koncowka|poczatek|kilometr|hip-poczatek)$/.test(o.temat))o.czesci=[...o.czesci,...inny(b)];return wstep?{...o,czesci:[czesc('wstep',wstep),...o.czesci]}:o}
  // Najwolniejszy odcinek razem z porównaniem do zwykłego kilometra tego biegu.
  function najwolniejszy(b){
    const P=b.analiza.raport.powtorzenia,o=zwykla(b,P?'najwolniejsze powtórzenie':'najwolniejszy kilometr'),n=o?.fakty.find(f=>f.id==='najwolniejszy-nr')?.wartosc
    if(!n||b.analiza.raport.tempo.odcinki?.krok!==1000)return o
    const k=silnik(b,n+' kilometr',null),z=zlacz(o,{...k,czesci:k.czesci.filter(x=>!/tętno/i.test(x.tekst)).map(x=>({...x,tekst:x.tekst.replace(/^\d+\. kilometr: [^.]+?\. /,'')}))});const l=b.analiza.raport.tempo.odcinki.lista.find(x=>x.nr===n),rowno=l?.tempo&&l.tempo/b.analiza.raport.tempo.mediana-1<.01;return {...z,temat:'najwolniejszy',czesci:[...(rowno?[czesc('wstep','Właściwie nigdzie, różnice są znikome.')]:[]),...z.czesci]}
  }
  // Wszystkie odcinki po kolei, każdy z faktu silnika.
  function lista(b){
    const P=b.analiza.raport.powtorzenia,n=P?P.lista?.length??0:b.analiza.raport.tempo.odcinki?.lista?.length??0,f=[],l=[]
    for(let k=1;k<=n;k++){const o=silnik(b,P?'powtórzenie '+k:k+' kilometr',null),x=o?.fakty.find(y=>y.id===(P?'powt-czas-':'tempo-odcinek-')+k)??o?.fakty.find(y=>y.jednostka==='s/km');if(x?.zapis){f.push(x);l.push((P?'Powtórzenie '+k:k+'. kilometr')+': '+x.zapis+'.')}}
    return l.length?{czesci:l.map(t=>czesc('fakt',t)),fakty:f,momenty:[],temat:P?'powt-lista':'lista'}:zwykla(b,'tempo')
  }
  function zmeczenie(b,i){
    const r=b.analiza.raport,T=r.tempo,km=i.nr&&T.odcinki?.krok===1000&&!r.powtorzenia?T.odcinki.lista.find(x=>x.nr===i.nr):null
    if(km){const o=zwykla(b,i.nr+' kilometr'),d=km.tempo?km.tempo/T.mediana-1:0;return {...o,czesci:[czesc('wstep',d>=.03?'I to widać w liczbach.':d<=-.03?'Ciekawe, bo liczby mówią co innego: to był szybki kawałek.':'Głowa swoje, zegarek swoje: tempo tu prawie nie drgnęło.'),...o.czesci.filter(x=>!/tętno/i.test(x.tekst))]}}
    if(!r.zPliku)return {czesci:[czesc('rozmowa','Wierzę. Mam z tego biegu tylko dystans i czas, więc nie pokażę, w którym miejscu.')],fakty:[],momenty:[],temat:'zmeczenie'}
    if(i.gora&&r.trasa.stan==='policzone')return zwykla(b,'podbiegi','Podbiegi swoje ważą.')
    if(r.powtorzenia&&i.nr&&i.nr<=r.powtorzenia.lista?.length){const o=zwykla(b,'powtórzenie '+i.nr);if(serio(o))return o}
    if(r.powtorzenia){const o=zwykla(b,'na którym powtórzeniu zwolniłem');return {...o,czesci:[czesc('wstep',r.powtorzenia.zwolnienie?'I to widać w serii.':'Po serii tego nie widać, a to dobrze o niej świadczy.'),...o.czesci]}}
    if(T.zwolnienie)return zwykla(b,'gdzie zwolniłem','I to widać w liczbach.')
    const o=najwolniejszy(b);return {...o,czesci:[czesc('wstep','Ciężko było, a tempo i tak się nie rozsypało.'),...o.czesci]}
  }
  async function gdyby(b,i){
    const P=b.analiza.raport.powtorzenia
    const och=await ochrona()
    if(och===undefined&&dane.ochrona)return samo('Nie mogę teraz sprawdzić, czy treningi nie są wstrzymane, więc nie będę gdybać o starcie. Spróbuj za chwilę.',{temat:'hip-dystans'})
    if(och?.wstrzymane)return samo('Treningi są teraz wstrzymane w One, więc o starcie pogdybamy, gdy to się wyjaśni. Ekran „Dzisiaj” mówi, co trzeba zrobić.',{temat:'hip-dystans'})
    if(P)return samo('To były powtórzenia z przerwami. Średnie tempo całości nic tu nie znaczy, więc nie przeliczę go na '+i.nazwa.replace(/^(?:10|5) km$/,'inny dystans')+'. Do tego lepszy jest bieg ciągły.',{temat:'hip-dystans'})
    const o=silnik(b,'ile by zajął '+(i.metry===21097.5?'półmaraton':i.metry===42195?'maraton':i.metry/1000+' km')+' w tym tempie');if(!o)return null
    b.watek=o.watek
    if(!serio(o))return o
    const moje=o.fakty.find(f=>f.id==='dystans')?.wartosc??b.w.metry
    return {...o,czesci:[...o.czesci.filter(x=>x.rodzaj!=='granica'),czesc('granica','Zakładam to samo tempo od startu do mety, bez postojów.'+(i.metry>moje*1.1?' Ten bieg był krótszy, a na dłuższym dystansie tempo zwykle spada, więc to rachunek, a nie prognoza.':' To rachunek, a nie prognoza.'))]}
  }
  // Dwa biegi obok siebie. Różnicę liczy historia-biegu na dzienniku zawężonym do tej pary, razem z jej przeszkodami.
  function para(b,w){
    const [a,c]=w.utc<b.w.utc?[b.w,w]:[w,b.w],ch=b.analiza.raport.charakter,rodzaj=ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null,zr=x=>({...x,...(kluczBiegu(x)===b.klucz?{rodzaj}:{})}),h=historiaBiegu(zr(a),[zr(a),zr(c)]),x=h.porownanie,nowszy=a===b.w
    wspomniany=w
    const f=[metry('tamten-dystans','dystans porównywanego biegu',w.metry),metry('ten-dystans','dystans tego biegu',b.w.metry)],kiedy=nazwaBiegu(w)
    if(!x){const p=h.odrzucone[0]?.przeszkody[0]??(Math.abs(w.metry-b.w.metry)/b.w.metry>.15?'mają różny dystans':'różnią się rodzajem treningu'),s=silnik({...b,analiza:calaAnaliza({wpis:w})},'tempo',null),t=silnik(b,'tempo',null);return {czesci:[czesc('fakt','Tamten ('+kiedy+') i ten ('+f[1].zapis+') słabo się porównują: '+p+'.'),...(serio(s)&&serio(t)?[czesc('fakt','Same liczby: tamten '+s.fakty[0].zapis+', ten '+t.fakty[0].zapis+'. Kto był lepszy, z tego nie wynika.')]:[])],fakty:[...f,...(s?.fakty.slice(0,1)??[]),...(t?.fakty.slice(0,1)??[])],momenty:[],temat:'historia'}}
    const F=i=>h.fakty.find(y=>y.id===i),r=F('roznica-ostatni-podobny'),o=F('ostatni-podobny-tempo'),t=fakt('tempo-pary','tempo nowszego biegu',x.tempo,'s/km',{zrodlo:'dziennik osoby',metoda:x.podstawa==='ruch'?'czas ruchu przez dystans':'czas całkowity przez dystans'})
    const [moj,jego]=nowszy?[t,o]:[o,t],male=Math.abs(r.wartosc)<3,lepiej=nowszy?r.wartosc<0:r.wartosc>0
    return {czesci:[czesc('fakt','Wtedy ('+kiedy+'): '+jego.zapis+'. Ten bieg: '+moj.zapis+'.'),czesc('fakt',male?'Praktycznie to samo.':'Ten bieg jest '+(lepiej?'szybszy':'wolniejszy')+' o '+r.zapis.replace(/ (?:szybciej|wolniej)$/,'')+'.'),czesc('granica','To tylko para biegów, więc mówię o tempie, a nie o formie.')],
      fakty:[...f,...(nowszy?[r]:[fakt('roznica-pary','tempo tego biegu wobec nowszego',-r.wartosc,'s/km',{zrodlo:'dziennik osoby',metoda:r.metoda,naRozniceZnak:['wolniej','szybciej']})]),o,t],momenty:[],temat:'historia'}
  }
  function kiedys(b,i){
    if(!b.dziennik)return {czesci:[czesc('brak','Mam tu tylko ten jeden plik, bez dziennika, więc nie porównam go z wcześniejszymi biegami.')],fakty:[],momenty:[],temat:'historia'}
    const cel=i.miesiac?i.miesiac+'-15':przesun(b.w.dzien,-i.temu.dni),okno=i.miesiac?16:i.temu.dni<=7?3:i.temu.dni<=14?5:i.temu.dni<=45?10:20,ch=b.analiza.raport.charakter,tlo={...b.w,rodzaj:ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null}
    const l=podobneBiegi(tlo,biegi(b)).filter(x=>!x.przeszkody.length&&Math.abs(Date.parse(x.wpis.dzien)-Date.parse(cel))<=okno*864e5).sort((x,y)=>Math.round(y.ocena)-Math.round(x.ocena)||Math.abs(Date.parse(x.wpis.dzien)-Date.parse(cel))-Math.abs(Date.parse(y.wpis.dzien)-Date.parse(cel)))
    if(l.length)return para(b,l[0].wpis)
    const brak=czesc('brak',(i.miesiac?'Z tamtego miesiąca':'Z okolic '+dzienSlowem(cel).replace(/ \d{4}$/,''))+' nie mam biegu podobnego do tego, więc wprost go nie porównam.')
    // Średnia spokojnych biegów ma sens tylko dla spokojnego biegu.
    const s=i.temu?.dni===30&&['Spokojny','Długi','Regeneracja'].includes(tlo.rodzaj)?silnik(b,'jak to wyglądało miesiąc temu',null):null
    return s&&serio(s)?{...s,czesci:[brak,...s.czesci]}:{czesci:[brak],fakty:[],momenty:[],temat:'historia'}
  }
  function przyczyna(b){
    const t=b.ostatnie?.temat??'',q=/^tetno/.test(t)?'dlaczego tętno':/^powt/.test(t)?'dlaczego zwolniłem na powtórzeniu':/^kilometr|^najwol/.test(t)?null:'dlaczego zwolniłem'
    if(q)return zwykla(b,q)
    const o=b.ostatnie.o,pw=o.czesci.filter(x=>/podbieg|postój|pod górę|w dół/.test(x.tekst));return {...o,czesci:pw.length?[...pw,czesc('granica','Więcej z samego pliku nie wyczytam.')]:[czesc('brak','Plik pokazuje, co się stało, ale nie dlaczego. Podbiegu ani postoju tam nie widzę, a resztę znasz tylko Ty.')]}
  }
  const ROZMOWA={
    witaj:()=>samo('Cześć! '+(teraz?'Mam otwarty bieg: '+nazwaBiegu(teraz.w)+'. Od czego zaczynamy?':'Otwórz bieg albo zapytaj o cały tydzień.')),
    dzieki:()=>samo(['Jasne. Pytaj dalej, jeśli coś Cię ciekawi.','Do usług. Wąs się cieszy.','Proszę bardzo.'][zart++%3]),
    kim:()=>samo('Wiesław, program z wąsem. Czytam Twój bieg i dziennik, liczę na tym urządzeniu i mówię, co z tego widać. Niczego nie zapisuję i nie zmieniam. Można mnie wyłączyć w każdej chwili.'),
    zart:()=>samo(['Interwały są jak pranie: najgorsze jest między jednym a drugim.','Mówią, że bieganie dodaje lat. Po dwudziestym kilometrze czuć każdy z nich.','Zegarek mówi „odpocznij”, kanapa mówi „odpocznij”. Dwóch na jednego.'][zart++%3]),
    zmiana:()=>samo('Tylko odczytuję dane. Niczego nie zmieniłem. Zrobisz to na karcie treningu albo w planie.'),
    gadka:()=>samo('Przyjąłem. Ja widzę tylko liczby z biegu, więc jeśli chcesz, zapytaj o któryś kawałek.'),
    poza:()=>samo('Tego nie ma w danych z biegu, więc nie będę zgadywać. Mogę opowiedzieć o tempie, kilometrach, trasie albo porównaniach.'),
    nic:()=>samo('Napisz, co Cię ciekawi w tym biegu.'),
    'nie-wiem':()=>samo('Nie wiem, o co pytasz. Chodzi o tempo, konkretny kilometr, końcówkę czy porównanie z innym biegiem?',{akcje:PYTANIA.map(p=>({rodzaj:'pytanie',nazwa:p}))})}
  // Jutro z planu, tylko do odczytu. Wstrzymanych treningów nie czytam na głos.
  async function jutro(){
    const nie='Nie układam treningów i nie radzę, co biegać dalej. To jest w Twoim planie.'
    if(!dane.planDnia)return samo(nie+' Mogę powiedzieć, jak wyszedł ten bieg.')
    const och=await ochrona();if(dane.ochrona&&(och===undefined||och?.wstrzymane))return samo(och?'Treningi są teraz wstrzymane w One. Ekran „Dzisiaj” mówi, co trzeba zrobić.':'Nie mogę teraz sprawdzić, czy treningi nie są wstrzymane. Zajrzyj na ekran „Dzisiaj”.')
    const l=(await dane.planDnia(przesun(dzien(),1))).filter(j=>j.stan!=='odpoczynek'),f=[],z=l.map((j,i)=>{const m=j.metry?metry('jutro-'+i,'dystans z planu na jutro',j.metry):null;if(m)f.push(m);return j.typ+(m?', '+m.zapis:'')})
    return wynik({czesci:[czesc('fakt',z.length?'Nie doradzam, co biegać. Jutro w planie: '+z.join('; ')+'.':'Nie doradzam, co biegać, a na jutro plan nic nie mówi.')],fakty:f,temat:'plan-jutro'})
  }
  function zapomnij(){teraz=tamten=wspomniany=okres=wybor=null;styl=null;znane.clear();cicho=false}
  // O którym kilometrze albo powtórzeniu była ostatnia odpowiedź.
  const numer=b=>{const l=(b?.ostatnie?.o.fakty??[]).map(f=>f.id.match(/^(?:tempo-odcinek|powt-czas)-(\d+)$/)?.[1]).filter(Boolean);return /^(?:kilometr|powtorzenie|najszybszy|najwolniejszy|powt-najlepsze)/.test(b?.ostatnie?.temat??'')&&new Set(l).size===1?+l[0]:null}
  async function odpowiedz(tekst,sygnal){
    const g=granica(tekst);if(g){if(g.poziom==='112')wstrzymana=g.tekst;return samo(g.tekst+(g.poziom==='112'?' Żeby wrócić do biegu, zakończ tę rozmowę i otwórz bieg jeszcze raz.':''),{stop:g.poziom,temat:'zdrowie'})}
    if(wstrzymana){const s=zrozum(tekst,{dzis:dzien()});return s.co==='sterowanie'&&s.wola!=='cisza'?samo('',{sterowanie:s.wola}):samo('Rozmowa o bieganiu stoi. '+wstrzymana,{stop:'112',temat:'zdrowie'})}
    const i=zrozum(tekst,{dzis:dzien(),watek:teraz?.watek??null,temat:teraz?.ostatnie?.temat??null,cicho,przedOkresem:okres,wybor,seria:!!teraz?.analiza?.raport.powtorzenia,bieg:teraz?{metry:teraz.w.metry,dzien:teraz.w.dzien}:null,numer:numer(teraz)})
    ostatniRuch=i.co;if(i.co==='sterowanie'){cicho=i.wola==='cisza';return samo(cicho?'Dobrze, milczę.':'',{sterowanie:i.wola})}
    cicho=false
    if(i.co==='zapomnij'){
      if(i.wszystko){const ref=teraz?.ref;zapomnij();if(ref){await sprawdz();teraz=await otworz(ref)}return samo('Zapomniałem całą rozmowę. Dziennik i plan zostają bez zmian.',{zapomnij:'wszystko'})}
      if(i.bieg&&teraz){const k=teraz.klucz;Object.assign(teraz,{watek:null,ostatnie:null,momenty:[]});return samo('Zapomniałem, co mówiliśmy o tym biegu. Sam bieg zostaje w dzienniku.',{zapomnij:{bieg:k}})}
      const t=i.temat??teraz?.ostatnie?.temat??null;if(teraz)Object.assign(teraz,{watek:null,ostatnie:null,momenty:[]});return samo('Dobrze, tego wątku nie było.',{zapomnij:{bieg:teraz?.klucz??null,temat:t}})
    }
    if(i.co==='jutro'){await sprawdz();return jutro()}
    if(ROZMOWA[i.co])return ROZMOWA[i.co]()
    const zmiana=await sprawdz();if(sygnal?.aborted)throw blad('przerwane')
    const r=await sportowa(i,tekst,sygnal);return zmiana?{...r,tekst:zmiana+r.tekst,czesci:[czesc('uwaga',zmiana.trim()),...r.czesci],odNowa:true}:r
  }
  async function sportowa(i,tekst,sygnal){
    if(i.co==='okres'){
      if(!dane.okres)return samo('Mam tu tylko ten jeden plik, bez dziennika, więc okresu nie policzę.')
      const t=await odpowiedzOOkresie(dane.okres(dzien()),i.okres);okres=i.okres;return samo(t??'Brakuje danych dla tego okresu.',{temat:'okres'})
    }
    okres=null
    if(!teraz)return samo('Najpierw wybierz bieg, o którym mówimy.')
    if(i.co==='wybor'){const x=wybor[i.nr];wybor=null;if(x.po==='porownaj'){await policz(teraz);return dalej(teraz,para(teraz,x.w),i)}return przelacz(x.ref)}
    const b=teraz;await policz(b);if(sygnal?.aborted)throw blad('przerwane')
    wybor=null
    if(i.co==='inny'){
      if(!b.dziennik)return samo('Mam tu tylko ten jeden plik. Żeby przejść do innego biegu, otwórz go w dzienniku.')
      const l=await kandydaci(i);if(l.length===1)return przelacz(l[0])
      if(l.length)return zapytajKtory(refy(l),'O który bieg chodzi?')
      const inne=biegi(b).filter(w=>kluczBiegu(w)!==b.klucz).sort((x,y)=>y.utc-x.utc);return inne.length?zapytajKtory(refy(inne.slice(0,3)),i.dzien?'Z tego dnia nie widzę innego biegu. Może któryś z tych?':'Nie wiem, który masz na myśli. Ostatnie biegi:'):samo('Nie mam w dzienniku innego biegu.')
    }
    if(i.co==='porownaj'){
      if(i.podobne&&b.dziennik)return dalej(b,zwykla(b,'porównaj z podobnymi biegami'),i)
      if(i.temu||i.miesiac)return dalej(b,kiedys(b,i),i)
      if(!b.dziennik)return dalej(b,kiedys(b,i),i)
      const l=await kandydaci({...i,ktory:i.poprzedni?'poprzedni':'drugi'});if(l.length===1){const s=await dane.wpis(l[0]);return s?dalej(b,para(b,surowyNaWpis(s)),i):samo('Tamtego biegu nie ma już w dzienniku.')}
      if(l.length)return zapytajKtory(refy(l),'Z którym porównać?','porownaj')
      if(i.dzien)return samo('Z tego dnia nie widzę innego biegu.');return dalej(b,zwykla(b,'porównaj z podobnymi biegami'),i)
    }
    if(i.co==='pokaz'){
      const o=surowa(b,'pokaż'),l=o.momenty.length?o.momenty:b.momenty;if(!l.length)return samo('Powiedz, który moment pokazać, na przykład najszybszy kilometr albo największy podbieg.',{akcje:['Gdzie najbardziej zwolniłem?','Który kilometr był najszybszy?'].map(p=>({rodzaj:'pytanie',nazwa:p}))})
      const m=l[0],gdzie=i.gdzie==='powtorka'&&m.dzialania.powtorka?'powtorka':i.gdzie!=='wykres'&&m.dzialania.mapa?'mapa':'wykres',z=o.momenty.length?o:surowa(b,'pokaż',{...o.watek,bieg:{klucz:b.analiza.raport.bieg.klucz,wersja:b.analiza.raport.bieg.wersja},ostatni:{temat:'kilometr',fakty:[],momenty:l.map(x=>x.id)}})
      return wynik(kontrola({...z,czesci:z.czesci.filter(x=>!/^Nie ma tu położenia/.test(x.tekst)).concat(gdzie==='wykres'&&i.gdzie!=='wykres'?[czesc('brak','Mapy tego miejsca nie ma, więc zaznaczam na wykresie.')]:[])}),{wykonaj:{rodzaj:gdzie,moment:m},temat:'pokaz',akcje:przyciski({momenty:l})})
    }
    if(i.co==='styl'){
      if(i.styl==='dokladnie'&&styl==='krotko'||i.styl!=='dokladnie')styl=i.styl==='dokladnie'?null:i.styl
      const o=b.ostatnie?.o??ogolna(b);return zapamietaj(b,wStylu(b,o,i.styl),o)
    }
    const o=i.co==='gdyby'?await gdyby(b,i):i.co==='najwolniejszy'?najwolniejszy(b):i.co==='lista'?lista(b):i.co==='zmeczenie'?zmeczenie(b,i):i.co==='przyczyna'?przyczyna(b):zwykla(b,i.pytanie)
    if(!o)return ROZMOWA['nie-wiem']()
    if(o.sterowanie===null&&o.tekst!==undefined)return b.ostatnie={o,temat:o.temat},o
    if(o.temat==='dlaczego-tak'||o.temat==='zdrowie')return wynik(kontrola(o))
    return dalej(b,o,i)
  }
  // Ustawiony wcześniej styl („bez wykładu”) trzyma się do odwołania. Zewnętrzny model może najwyżej zmienić słowa.
  async function dalej(b,o,i){
    const s=i.styl??styl,x=zapamietaj(b,s?wStylu(b,o,s):o,o)
    return ujmij&&!x.odrzucona?ujmij({wynik:x,analiza:b.analiza,watek:b.watek,pytanie:i.pytanie??i.co}):x
  }
  return {
    async zacznij(ref){nr++;kto=await dane.kto();const byl=teraz;teraz=await otworz(ref);if(byl&&byl!==teraz)tamten=byl;wybor=null;return teraz.w},
    // Jedna odpowiedź naraz. Wynik po przerwaniu albo po nowszym pytaniu nie wraca na ekran.
    async powiedz(tekst,{sygnal}={}){const moj=++nr,r=await odpowiedz(tekst,sygnal);r.ruch=ostatniRuch;if(sygnal?.aborted||moj!==nr)throw blad('przerwane');return r},
    async wybierz(n){return this.powiedz(['ten pierwszy','ten drugi','ten trzeci','ten czwarty'][n])},
    // Działa od razu i bez sieci: bieg zostaje wybrany, a wszystko policzone wcześniej znika.
    ustawZdrowie(tak){nr++;zdrowie=tak===true;znane.clear();tamten=wspomniany=null;if(teraz){teraz={...teraz,kontekst:nowyKontekst({osoba:kto.osoba,relacja:kto.relacja,wpis:teraz.w,zgody:{zdrowie}}),analiza:null,watek:null,ostatnie:null,momenty:[]};znane.set(teraz.klucz,teraz)}},
    zamknij(){nr++;zapomnij();kto=null},
    stan:()=>({bieg:teraz?.klucz??null,wersja:teraz?.w.wersja??null,tamten:tamten?.klucz??null,temat:teraz?.ostatnie?.temat??null,styl,znane:znane.size,wstrzymana:!!wstrzymana,bezPliku:teraz?.bezPliku??null,sam:teraz?.sam??false})}
}
return {PYTANIA,wrazenie,mysl}
})()
// ── /przy-biegu/dane.mjs
M["/przy-biegu/dane.mjs"]=(()=>{
const {zWpisu,dziennikDo,wersjeZPlanu,trzymanyPrzebieg}=Z["/sport-science/panel-biegu.mjs"]
// Skąd rozmowa bierze bieg. Poziom B czyta istniejące polecenia One sesją tej samej osoby. Poziom A ma jeden plik i żadnego zapytania do serwera.
// Nic tu nie zapisuje. Karty: bieg → {wpis,plik,pokaz,odtworz}, czyli to, co podał ekran treningu.

const poniedzialek=d=>new Date(Date.parse(d+'T00:00Z')-((new Date(d+'T00:00Z').getUTCDay()+6)%7)*864e5).toISOString().slice(0,10)
// Wersja biegu z jego treści. Numer „rewizja” w One zmienia się przy zmianie rodzaju, ale nie przy poprawce dystansu, więc sam nie wystarcza.
const odcisk=t=>{let h=2166136261;for(const z of t)h=Math.imul(h^z.codePointAt(0),16777619);return h>>>0}
const naWpis=w=>({...zWpisu(w),wersja:odcisk(JSON.stringify([w.rewizja??1,w.metry,w.czas,w.ruch??null,w.utc??null,w.grupa,w.rodzaj??null,!!w.poprawiono,!!w.doWyjasnienia]))})
const refKlucz=r=>r.dostawca+'/'+r.id
const plikKarty=async(karty,ref)=>karty.get(refKlucz(ref))?.plik?.()
function daneOne(api,karty){
  return {
    async kto(){const k=await api('kontekst');if(k.rola!=='zawodnik')throw Object.assign(Error('rola'),{powod:'konto',tekst:'Rozmowa jest dla zawodnika o jego biegach.'});return {osoba:k.org+'/'+k.konto,relacja:String(k.rewizja)}},
    naWpis,
    wpis:ref=>api('treningi',{dostawca:ref.dostawca,id:ref.id}).then(r=>r.wpisy[0]??null,e=>{if(e.message==='404')return null;throw e}),
    przebieg:async ref=>await plikKarty(karty,ref)??await trzymanyPrzebieg(api,ref),
    dziennik:d=>dziennikDo(api,{},d),
    plan:w=>api('tydzienPlanu',{od:poniedzialek(w.dzien)}).then(t=>wersjeZPlanu(t,w),()=>[]),
    planDnia:d=>api('tydzienPlanu',{od:poniedzialek(d)}).then(t=>t.jednostki.filter(j=>j.data===d)),
    ochrona:()=>api('ochrona',{}),
    okres:dzis=>Object.assign(async(_,zakres)=>{
      const [od,ko]=zakres.split('/'),x=await api('raportOkresu',{rodzaj:'zakres',od,do:ko<dzis?ko:dzis}),jeden=o=>o&&{bieg:o.grupy?.bieg,plan:o.plan,najdluzszy:o.najdluzszy,tempo:o.tempo,postoje:o.pomiar?.postoje}
      return {okres:jeden(x.okres),poprzedni:jeden(x.poprzedni)}},{dzis})
  }
}
function danePliku(karty){
  return {kto:async()=>({osoba:'to urządzenie',relacja:'plik'}),naWpis,wpis:async ref=>karty.get(refKlucz(ref))?.wpis??null,przebieg:async ref=>await plikKarty(karty,ref)??null,dziennik:async()=>null,plan:async()=>[]}
}
return {naWpis,refKlucz,daneOne,danePliku}
})()
// ── /sport-science/pakiet-biegu.mjs
M["/sport-science/pakiet-biegu.mjs"]=(()=>{
const {odpowiedzBiegu}=Z["/sport-science/odpowiedzi-biegu.mjs"]
// Co z analizy jednego biegu może dostać model, na trzech poziomach. Bez zgody modelu nic nie wychodzi, a rozmowa działa na miejscu.
// Nigdy nie wychodzą: współrzędne, próbki, plik, trasa, numer biegu i cały dziennik. Zgody są te same co w pakiet.mjs; nowych nie ma.

// Szacunek jak w pakiet.mjs: polski tekst to około 2,2 znaku na token. Powtórzony tu, żeby ekran nie wczytywał całego silnika sezonu.
const rozmiar=x=>{const znaki=(typeof x==='string'?x:JSON.stringify(x)).length;return {znaki,tokeny:Math.round(znaki/2.2)}}
const KONTRAKT_PAKIETU_BIEGU='biegamy-pakiet-biegu-v1'
const PODSTAWA=['dystans','czas','ruch','tempo'],DODATKI={szybki:0,standardowy:10,poglebiony:60}
// Standardowy poziom: liczby, po które sięga większość pytań. Kolejność jest ważnością.
const WAZNE=['tempo-calkowite','postoje','tempo-polowa-1','tempo-polowa-2','roznica-polowy','zwolnienie-nr','tempo-przed-zwolnieniem','tempo-po-zwolnieniu','powtorzenia-ile','powt-tempo','powt-rozrzut','roznica-powt','przerwa','plan-dystans','plan-procent','plan-zrobione','plan-powtorzen','plan-w-tempie','tetno-srednie','tetno-maks','w-gore','kadencja','roznica-podobne','podobne-ile']
const NIGDY=/\b(lat|lon|probki|slad|wspolrzedne)\b/
function pakietBiegu({raport:r,plan=null,historia=null},{poziom='szybki',zgody={},pytanie=null,watek=null}={}){
  if(zgody.model!==true)return {pakiet:null,powod:'brak zgody na model'}
  if(zgody.sport!==true)return {pakiet:null,powod:'brak zgody na przekazanie danych sportowych'}
  const wolno=f=>f.wartosc!==null&&(f.zgoda!=='zdrowie'||zgody.zdrowie===true)&&(f.kategoria!=='porownanie'||zgody.historia!==false)
  const wszystkie=[...r.fakty,...(plan?.fakty??[]),...(historia?.fakty??[])].filter(wolno),q=pytanie?odpowiedzBiegu({raport:r,plan,historia,pytanie,watek,zgody:{zdrowie:zgody.zdrowie===true}}):null,zQ=(q?.fakty??[]).filter(wolno)
  const po=new Map;for(const f of [...PODSTAWA.map(i=>wszystkie.find(x=>x.id===i)),...zQ,...WAZNE.slice(0,poziom==='szybki'?0:99).map(i=>wszystkie.find(x=>x.id===i)),...(poziom==='poglebiony'?wszystkie:[])])if(f&&!po.has(f.id))po.set(f.id,f)
  const limit=PODSTAWA.length+zQ.length+DODATKI[poziom],l=[...po.values()].slice(0,limit)
  const pakiet={k:KONTRAKT_PAKIETU_BIEGU,w:r.bieg.wersja,d:r.bieg.dzien,c:r.charakter.zdanie,l:l.map(f=>[f.id,f.nazwa,f.zapis,...(f.jakosc==='dobra'?[]:[f.jakosc])]),
    ...(q?.czesci.length?{o:q.czesci.map(x=>[x.rodzaj,x.tekst])}:{}),...(r.jakosc.dystans==='do wyjaśnienia'?{z:['dystans czeka na potwierdzenie osoby']}:{}),...(poziom==='szybki'?{}:{b:r.braki.filter(b=>zgody.zdrowie===true||!/tetn|stref|dryf/.test(b.id)).slice(0,6).map(b=>[b.nazwa,b.powod.slice(0,90)])})}
  // Kontrola niezależna od budowy: gdyby ktoś dołożył pole ze śladem, pakiet nie wyjdzie.
  const s=JSON.stringify(pakiet);if(NIGDY.test(s.replace(/ślad/g,''))||/\b\d{1,2}\.\d{5,}/.test(s))throw Error('Pakiet zawiera dane, których model nie dostaje.')
  return {pakiet,fakty:l,powod:null,rozmiar:rozmiar(s),temat:q?.temat??null}
}
const INSTRUKCJA_BIEGU='Mówisz o jednym biegu. Liczby bierzesz wyłącznie z pola l, w tym samym zapisie, przy tej samej nazwie. Nie liczysz, nie przeliczasz i nie zaokrąglasz. Pole o to gotowa odpowiedź: część hipoteza zostaje przypuszczeniem, część brak zostaje brakiem. Nie mówisz o przyczynach, których tu nie ma, ani o zdrowiu.'
return {KONTRAKT_PAKIETU_BIEGU,pakietBiegu,INSTRUKCJA_BIEGU}
})()
// ── /przy-biegu/zewnetrzny.mjs
M["/przy-biegu/zewnetrzny.mjs"]=(()=>{
const {pakietBiegu,INSTRUKCJA_BIEGU}=M["/sport-science/pakiet-biegu.mjs"]
const {sprawdzOdpowiedz}=M["/sport-science/walidator-biegu.mjs"]
const {plaski}=Z["/wiechu/lokalne.mjs"]
// Poziom C: model z zewnątrz może zmienić słowa gotowej odpowiedzi. Domyślnie wyłączony. Bez modelu, bez zgody i po każdej awarii zostaje tekst policzony na miejscu.
// Wychodzi tylko pakiet Cloud II (pakiet-biegu.mjs): gotowe liczby bez trasy, próbek i numeru biegu. Tętno wymaga osobnej zgody.



// Przyczyny i objawy, których nie ma w gotowej odpowiedzi, model dopisał sam.
const DOPISANE=/\b(?:pogod\w*|upal\w*|wiatr\w*|deszcz\w*|mroz\w*|zmecz\w*|przetrenowan\w*|odwodn\w*|glikogen\w*|niewyspan\w*|sen|snu|stres\w*|chorob\w*|chor[aey]\w*|przezieb\w*|kontuz\w*|uraz\w*|bol|boli\w*|serc\w*|lekar\w*|zdrow\w*|regenerac\w*|form[aeiy]|cwicz\w*|powinien\w*|powinn\w*|zwieksz\w*|zmniejsz\w*)\b/g
function zewnetrzny({zapytaj,czasMs=8000}){
  const zgody={model:false,zdrowie:false},stan={wyslane:0,ostatni:'wyłączony'}
  async function ujmij({wynik,analiza,watek,pytanie},sygnal){
    const lokalnie=powod=>{stan.ostatni=powod;return wynik}
    if(!zgody.model)return lokalnie('wyłączony')
    // Braki, granice, pokazywanie i gdybanie brzmią zawsze tak samo.
    if(wynik.stop||wynik.wykonaj||wynik.czesci.length<2||/^hip|^zdrowie|^dlaczego-tak|^wiarygodnosc/.test(wynik.temat??''))return lokalnie('niepotrzebny')
    const p=pakietBiegu(analiza,{poziom:'szybki',zgody:{model:true,sport:true,zdrowie:zgody.zdrowie},pytanie,watek})
    const wolno=wynik.fakty.filter(f=>zgody.zdrowie||f.zgoda!=='zdrowie');if(!p.pakiet||wolno.length<wynik.fakty.length)return lokalnie('bez zgody na tętno')
    const pakiet={...p.pakiet,l:wolno.map(f=>[f.id,f.nazwa,f.zapis]),o:wynik.czesci.map(c=>[c.rodzaj,c.tekst])}
    if(sygnal?.aborted)return lokalnie('przerwane przed wywołaniem')
    const stop=new AbortController,koniec=()=>stop.abort();sygnal?.addEventListener('abort',koniec,{once:true});const zegar=setTimeout(koniec,czasMs)
    try{
      stan.wyslane++
      const tekst=await Promise.race([zapytaj({instrukcja:INSTRUKCJA_BIEGU,pakiet},{sygnal:stop.signal}),new Promise((_,nie)=>stop.signal.addEventListener('abort',()=>nie(Error('czas')),{once:true}))])
      if(!zgody.model||sygnal?.aborted)return lokalnie('przerwane')
      if(typeof tekst!=='string'||!tekst.trim()||tekst.length>900)return lokalnie('odrzucony: kształt')
      if(!sprawdzOdpowiedz(tekst,wolno).zgodne)return lokalnie('odrzucony: liczba')
      const nasze=plaski(wynik.tekst);if((plaski(tekst).match(DOPISANE)??[]).some(x=>!nasze.includes(x)))return lokalnie('odrzucony: dopisana przyczyna')
      // Zastrzeżenia zostają w brzmieniu z silnika.
      const stale=wynik.czesci.filter(c=>['granica','brak','uwaga','hipoteza'].includes(c.rodzaj)&&!tekst.includes(c.tekst));stan.ostatni='użyty'
      const czesci=[{rodzaj:'fakt',tekst:tekst.trim()},...stale];return {...wynik,czesci,tekst:czesci.map(c=>c.tekst).join(' '),model:true}
    }catch{return lokalnie('awaria')}finally{clearTimeout(zegar);sygnal?.removeEventListener('abort',koniec)}
  }
  return {ujmij,zgody:()=>({...zgody}),ustaw(z){zgody.model=z.model===true;zgody.zdrowie=zgody.model&&z.zdrowie===true},stan:()=>({...stan})}
}
return {zewnetrzny}
})()
// ── /przy-biegu/okno.mjs
M["/przy-biegu/okno.mjs"]=(()=>{
const {mysl,PYTANIA}=M["/przy-biegu/mysl.mjs"]
const {daneOne,danePliku,refKlucz}=M["/przy-biegu/dane.mjs"]
const {zewnetrzny}=M["/przy-biegu/zewnetrzny.mjs"]
// Okno rozmowy przy biegu. Nie zasłania ekranu na stałe: „Pokaż” zwija je do paska, a rozmowa czeka w tym samym miejscu.
// Treść żyje tylko w tej karcie. Nie ma tu mikrofonu, głosu, zapisu na dysku ani żadnego czasomierza, który sam coś powie.



const DLUGO=30*60000,dzis=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
const el=(p,n,text='',cls='')=>{const x=document.createElement(n);if(cls)x.className=cls;if(text)x.textContent=text;p.append(x);return x}
const btn=(p,t,f,cls='')=>{const b=el(p,'button',t,cls);b.type='button';b.onclick=f;return b}
const opis=w=>new Date(w.dzien+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long'})+' · '+(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
let otwarte=null
// Arkusz stylów wchodzi razem z modułem, żeby rozmowa o pliku wyglądała tak samo bez internetu.
if(globalThis.document&&!document.querySelector('#wiechu-css'))Object.assign(el(document.head,'link'),{id:'wiechu-css',rel:'stylesheet',href:'/wiechu/wiechu.css'})
// To samo wejście, którego używa adapter Wicedyrektora. api:null oznacza sam plik (poziom A). model: opcjonalne {zapytaj} dla poziomu C.
function rozmowa({api=null,k=null,signal=new AbortController().signal,wybrany=null,model=null}){
  if(signal.aborted||api&&k?.rola!=='zawodnik')return null
  if(otwarte){if(otwarte.api===api){otwarte.otworz(wybrany);return otwarte}otwarte.koniec()}
  const karty=new Map,skad=document.activeElement,poziom=api?'B':'A',zew=model?zewnetrzny(model):null
  let praca=null,ukrytoO=null,zamkniete=false,biezacy=null,pauza=false
  const rozum=mysl({dane:api?daneOne(api,karty):danePliku(karty),dzis,historia:!!api,ujmij:zew?x=>zew.ujmij(x,praca?.signal):null})
  const box=el(document.body,'section');box.id='wiechu-live';box.setAttribute('role','dialog');box.setAttribute('aria-label','Rozmowa z Wiesławem')
  const gora=el(box,'div','','wl-row wl-gora'),tytul=el(gora,'strong','Wiesław')
  const sos=el(gora,'a','112');sos.href='tel:112';sos.setAttribute('aria-label','Zadzwoń pod numer 112')
  const zwin=btn(gora,'Zwiń',()=>zwiniete(!box.hasAttribute('data-zwiniete')))
  btn(gora,'Zakończ',()=>koniec())
  const cialo=el(box,'div','','wl-cialo'),oCzym=el(cialo,'p','','wl-note'),log=el(cialo,'div','','wl-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.tabIndex=0
  const podp=el(cialo,'div','','wl-row wl-podp'),form=el(cialo,'form','','wl-row wl-form'),pole=el(form,'input')
  Object.assign(pole,{type:'text',placeholder:'Zapytaj o ten bieg…',maxLength:400,autocomplete:'off',enterKeyHint:'send'});pole.setAttribute('aria-label','Pytanie do Wiesława')
  const wyslij=el(form,'button','Wyślij','wl-main');wyslij.type='submit'
  const wiecej=el(cialo,'details'),ust=(el(wiecej,'summary','Pamięć i dane'),el(wiecej,'div','','wl-ust'))
  el(ust,'p',api?'Czytam ten bieg, dziennik i plan, tylko do odczytu. Liczę na tym urządzeniu. Rozmowa znika po zakończeniu.':'Widzę tylko ten jeden plik. Działam bez internetu i niczego nie wysyłam. Rozmowa znika po zakończeniu.','wl-note')
  const przelacznik=(t,wl,f)=>{const l=el(ust,'label','','wl-zgoda'),x=el(l,'input');x.type='checkbox';x.checked=wl;l.append(' '+t);x.onchange=()=>f(x.checked,x);return x}
  const tetno=przelacznik('Mów też o tętnie',true,tak=>{przerwij();rozum.ustawZdrowie(tak);if(!tak)log.querySelectorAll('[data-zdrowie]').forEach(x=>x.remove());say(tak?'Dobrze, tętno znów wchodzi do rozmowy.':'Dobrze, o tętnie nie mówię i nie pamiętam.')})
  if(zew){
    const m=przelacznik('Pozwól modelowi z zewnątrz układać zdania (wysyła liczby z tego biegu, bez trasy)',false,tak=>{zd.disabled=!tak;if(!tak){zd.checked=false;przerwij()}zew.ustaw({model:tak,zdrowie:zd.checked})})
    const zd=przelacznik('Model może dostać też tętno',false,tak=>zew.ustaw({model:m.checked,zdrowie:tak}));zd.disabled=true
  }
  const pam=el(ust,'div','','wl-row');btn(pam,'Zapomnij ten bieg',()=>ask('Zapomnij ten bieg'));btn(pam,'Zapomnij wszystko',()=>ask('Zapomnij wszystko'))
  // ── Zachowanie okna ──
  const miejsce=()=>{const n=document.querySelector('nav.pf-nav'),r=n?.getBoundingClientRect(),dol=r&&getComputedStyle(n).position==='fixed'&&r.bottom>=innerHeight-4&&r.width>innerWidth/2?innerHeight-r.top:0;box.style.setProperty('--wl-dol',Math.max(0,Math.round(dol))+'px')}
  const zwiniete=tak=>{box.toggleAttribute('data-zwiniete',tak);cialo.hidden=tak;zwin.textContent=tak?'Wróć do rozmowy':'Zwiń';zwin.setAttribute('aria-expanded',String(!tak));miejsce();if(!tak)log.scrollTop=log.scrollHeight}
  const przerwij=()=>{praca?.abort();praca=null}
  const klawisz=e=>{if(e.key==='Escape'){e.preventDefault();box.hasAttribute('data-zwiniete')?koniec():zwiniete(true)}}
  // Po uśpieniu nic nie wraca samo: niedokończona odpowiedź przepada, a po długiej przerwie rozmowę wznawia człowiek.
  const widac=()=>{if(document.hidden){ukrytoO=Date.now();if(praca){przerwij();say('Przerwałem odpowiedź, bo ekran zgasł. Zapytaj jeszcze raz.')}}else if(ukrytoO&&Date.now()-ukrytoO>=DLUGO)uspij();if(!document.hidden)ukrytoO=null}
  function uspij(){pauza=true;form.hidden=podp.hidden=true;const p=say('Minęło trochę czasu. Wracamy do tego biegu?');btn(p,'Wróć do rozmowy',()=>{pauza=false;form.hidden=podp.hidden=false;p.remove();pole.focus()})}
  function koniec(){
    if(zamkniete)return
    zamkniete=true;przerwij();rozum.zamknij();karty.clear();log.replaceChildren();box.replaceChildren();box.remove();if(otwarte===uchwyt)otwarte=null
    signal.removeEventListener('abort',koniec);removeEventListener('pagehide',koniec);removeEventListener('resize',miejsce);document.removeEventListener('visibilitychange',widac)
    if(skad?.isConnected)skad.focus?.({preventScroll:true})
  }
  signal.addEventListener('abort',koniec,{once:true});addEventListener('pagehide',koniec);addEventListener('resize',miejsce);document.addEventListener('visibilitychange',widac);box.addEventListener('keydown',klawisz)
  // ── Rozmowa ──
  const say=(t,kto='',dane={})=>{const p=el(log,'div','',kto||'wl-on');for(const x of Array.isArray(t)?t:[{tekst:t}]){const a=el(p,'p',x.tekst);if(x.rodzaj)a.dataset.czesc=x.rodzaj}for(const [a,w] of Object.entries(dane))if(w)p.dataset[a]=w;log.scrollTop=log.scrollHeight;return p}
  const naglowek=w=>{tytul.textContent='Wiesław · '+opis(w);oCzym.textContent='Rozmawiamy o biegu: '+opis(w)}
  async function pokazNaKarcie(a){
    const karta=karty.get(a.moment.bieg??biezacy)??karty.get(biezacy)
    if(!karta||!(a.rodzaj==='powtorka'?karta.odtworz:karta.pokaz))return say(poziom==='B'?'Otwórz kartę tego biegu w dzienniku i naciśnij tam „Zapytaj Wiesława o ten bieg”. Wtedy zaznaczę to miejsce.':'Nie mam tu wykresu, na którym mogę to zaznaczyć.')
    if(innerWidth<900)zwiniete(true)
    try{await(a.rodzaj==='powtorka'?karta.odtworz(a.moment.dzialania.powtorka.od):karta.pokaz(a.moment,a.rodzaj==='mapa'?'mapa':undefined))}catch{zwiniete(false);say('Nie udało się zaznaczyć tego miejsca. Liczby zostają w rozmowie.')}
  }
  const podpowiedzi=(l,f)=>{podp.replaceChildren();for(const x of l)btn(podp,x,()=>f(x))}
  async function ask(q){
    q=q.trim();if(!q||zamkniete||pauza)return
    przerwij();const ten=praca=new AbortController;say(q,'wl-me',{bieg:biezacy})
    const moja=log.lastElementChild,czeka=say('Liczę…');czeka.dataset.czeka=''
    try{
      const r=await rozum.powiedz(q,{sygnal:ten.signal});if(zamkniete||ten!==praca)return
      if(r.sterowanie==='wylacz'||r.sterowanie==='koniec')return koniec()
      czeka.remove()
      if(r.zapomnij==='wszystko'){log.replaceChildren()}
      else if(r.zapomnij){moja.remove();for(const x of [...log.children])if(x.dataset.bieg===r.zapomnij.bieg&&(r.zapomnij.temat===undefined||x.dataset.temat===(r.zapomnij.temat??x.dataset.temat)))x.remove()}
      if(r.przelaczono){const w=rozum.stan().bieg;biezacy=w;naglowek(r.opis)}
      if(!r.zapomnij){moja.dataset.temat=r.temat??'';if(r.fakty.some(f=>f.zgoda==='zdrowie'))moja.dataset.zdrowie=''}
      const p=say(r.czesci.filter(c=>c.tekst),r.stop?'wl-stop':'',{bieg:r.zapomnij?null:biezacy,temat:r.temat})
      if(r.fakty.some(f=>f.zgoda==='zdrowie'))p.dataset.zdrowie='1'
      if(r.stop==='112'){const a=el(p,'a','Zadzwoń pod 112','wl-main');a.href='tel:112';podp.replaceChildren()}
      if(r.akcje.length){const d=el(p,'div','','wl-row');for(const a of r.akcje)btn(d,a.nazwa,()=>a.rodzaj==='wybor'?ask(['ten pierwszy','ten drugi','ten trzeci','ten czwarty'][a.nr]):a.rodzaj==='pytanie'?ask(a.nazwa):pokazNaKarcie(a))}
      if(r.model)el(p,'small','Zdanie ułożył model z zewnątrz, liczby są z biegu.')
      log.scrollTop=log.scrollHeight;if(r.wykonaj)await pokazNaKarcie(r.wykonaj)
    }catch(e){
      if(zamkniete||e.powod==='przerwane'||ten!==praca)return void czeka.remove()
      czeka.remove();if(e.powod==='konto')log.replaceChildren();say(e.tekst??(/^40[13]$/.test(e.message)?'Sesja się skończyła. Zaloguj się ponownie i otwórz bieg.':navigator.onLine===false?'Nie ma połączenia z One, więc nie sprawdzę, czy bieg się nie zmienił. Zapytaj, gdy wróci. Dziennik i mapa działają dalej.':'Nie mogę teraz odczytać tego biegu. Spróbuj za chwilę. Dziennik działa dalej.'))
    }finally{if(ten===praca)praca=null}
  }
  async function otworz(w){
    zwiniete(false)
    if(!w?.wpis){if(!biezacy)await wybierzZDziennika();return}
    const klucz=refKlucz(w.wpis);karty.set(klucz,w);if(klucz===biezacy)return pole.focus({preventScroll:true})
    przerwij();biezacy=klucz;naglowek(w.wpis);podpowiedzi(PYTANIA,ask)
    try{await rozum.zacznij({dostawca:w.wpis.dostawca,id:w.wpis.id});if(!zamkniete)await ask('Co sądzisz o tym biegu?')}catch(e){if(!zamkniete)say(e.tekst??'Nie mogę teraz odczytać tego biegu. Dziennik działa dalej.')}
    if(!zamkniete&&matchMedia('(pointer:fine)').matches)pole.focus({preventScroll:true})
  }
  async function wybierzZDziennika(){
    oCzym.textContent='Wybierz bieg albo zapytaj o cały tydzień.'
    try{
      const l=(await api('treningi',{})).wpisy.filter(w=>w.grupa==='bieg'&&w.metry&&w.czas).slice(0,4);if(zamkniete)return
      const p=say(l.length?'Cześć! O którym biegu pogadamy?':'Cześć! W dzienniku nie ma jeszcze biegu. Gdy się pojawi, pogadamy.'),d=el(p,'div','','wl-row');for(const w of l)btn(d,opis(w),()=>otworz({wpis:w}))
      podpowiedzi(['Ile km w tym tygodniu?','Ile km w zeszłym tygodniu?'],ask)
    }catch{if(!zamkniete)say('Nie mogę teraz odczytać dziennika. Spróbuj za chwilę.')}
  }
  form.onsubmit=e=>{e.preventDefault();const q=pole.value;pole.value='';void ask(q)}
  const uchwyt={api,otworz,koniec,zapytaj:ask,stan:()=>({...rozum.stan(),poziom,linie:log.children.length,zwiniete:box.hasAttribute('data-zwiniete')})}
  otwarte=uchwyt;miejsce();void tetno;void otworz(wybrany)
  return uchwyt
}
return {rozmowa}
})()
export const {rozmowa}=M["/przy-biegu/okno.mjs"]
