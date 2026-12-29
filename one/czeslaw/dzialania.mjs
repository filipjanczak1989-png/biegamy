// Działania Wiesława (etap 4). Wiesław umie przygotować zmianę, ale sam niczego nie zmienia. Z rozmowy powstaje propozycja:
// jedno polecenie serwera z gotowymi danymi, zdanie o tym, co się stanie, i konsekwencje policzone z danych. Wykonuje ją dopiero
// człowiek, przyciskiem, własną sesją i z własnymi uprawnieniami (propozycje.mjs). Tekst rozmowy jest tylko źródłem parametrów:
// rodzaj działania i kształt danych są z zamkniętej listy (narzedzia.mjs), więc zdaniem nie da się wywołać niczego spoza niej.
// Gdy w zdaniu brakuje parametru, Wiesław nie zgaduje: mówi, czego brakuje, i podaje wzór.
import {plaski,km,dni,dataSlowami} from './lokalne.mjs'

const DNI=[['niedziel',0],['poniedzial',1],['wtor',2],['srod(?=[aey]|zie|ow)',3],['czwart(?=ek|k)',4],['piat(?=ek|ku|ki|kow)',5],['sobot',6]]
const przesun=(dzien,n)=>new Date(Date.parse(dzien+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const pon=x=>przesun(x,-((new Date(x+'T12:00:00Z').getUTCDay()+6)%7)),nrDnia=x=>new Date(x+'T12:00:00Z').getUTCDay()
const ILE={dwa:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7,dziesiec:10,czternascie:14},ZA=/\bza (?:(tydzien)|(\d{1,2}|dwa|trzy|cztery|piec|szesc|siedem|dziesiec|czternascie) (dni|tygodni\w*))\b/
const TYDZIEN='(tydzien|tygodn|weekend|poniedzial|wtor|srod|czwart|piat(?=ek|ku|ki|kow)|sobot|niedziel)',W_PRZYSZLYM=new RegExp('\\b(przyszl|nastepn|kolejn)\\w* '+TYDZIEN),W_TYM=new RegExp('\\b(t[ae]|ten|tego|tym|tej|biezac\\w*) '+TYDZIEN)
// Daty podane wprost: RRRR-MM-DD, „3 stycznia” (i „3.01”, bo tak je zapisuje jezyk.mjs), „za trzy dni”, pojutrze, jutro, dziś. Zła data to null.
// Mowa o planach, więc data bez roku, która minęła ponad miesiąc temu, znaczy przyszły rok: szukamy najbliższej wokół dnia za 152 dni. Z rokiem: wokół jego środka.
function daty(t,dzis){
  const rok=t.match(new RegExp('\\d\\.? '+MIESIAC+' (20\\d{2})\\b'))?.[1],slowami=dataSlowami(t,rok?rok+'-07-02':przesun(dzis,152)),za=t.match(ZA)
  return [...[...t.matchAll(/\b20\d{2}-\d{2}-\d{2}\b/g)].map(([d])=>new Date(d+'T12:00:00Z').toJSON()?.slice(0,10)===d?d:null),...(slowami?[slowami]:[]),...(za?.[3]==='dni'?[przesun(dzis,ILE[za[2]]??Number(za[2]))]:[]),
    ...(/\bpojutrz/.test(t)?[przesun(dzis,2)]:[]),...(/\bjutr(?:o|a)\b|\bjutrzejsz/.test(t)?[przesun(dzis,1)]:[]),...(/\bdzis\b|\bdzisiaj\b|\bdzisiejsz/.test(t)?[dzis]:[])]
}
// Dzień z tekstu: data wprost albo dzień tygodnia, najbliższy po dzisiejszym. „W przyszły piątek” i „w piątek w przyszłym tygodniu” liczą się od poniedziałku.
// Nic innego nie jest dniem. Gdy zdanie mówi o dniu, a tu go nie widać, pyta oDzien().
export function dataZTekstu(t,dzis){
  // „Zamień wt z czw”: skrót, który jest całym wskazaniem dnia (codex/astra-product-first).
  const skrot={pon:'poniedzialek',wt:'wtorek',sr:'srode',czw:'czwartek',pt:'piatek',sob:'sobote',nd:'niedziele'},sam=t.trim().replace(/[.?!]+$/,'')
  if(Object.hasOwn(skrot,sam))t=skrot[sam]
  const [data]=daty(t,dzis),za=t.match(ZA),tygodni=!za||za[3]==='dni'?0:za[1]?1:ILE[za[2]]??Number(za[2]),d=DNI.find(([r])=>new RegExp('\\b'+r).test(t))
  if(data!==undefined)return data
  if(!d)return tygodni?przesun(dzis,7*tygodni):null
  if(W_PRZYSZLYM.test(t)||W_TYM.test(t))return przesun(pon(dzis),(W_PRZYSZLYM.test(t)?7:0)+(d[1]+6)%7)
  return przesun(dzis,((d[1]-nrDnia(dzis)+7)%7||7)+7*tygodni)
}
// Kilka dni naraz, gdy zdanie nie wskazuje jednego: „w tym tygodniu”, „w przyszłym tygodniu”, „w weekend”.
function zakres(t,dzis){
  const od=przesun(pon(dzis),W_PRZYSZLYM.test(t)?7:0)
  return /\bweekend/.test(t)?[przesun(od,5),przesun(od,6)]:/\b(tydzien|tygodn)/.test(t)&&(W_PRZYSZLYM.test(t)||W_TYM.test(t))?[od,przesun(od,6)]:null
}
// Zdanie mówi o dniu, ale nie da się powiedzieć o jakim: „31 lutego”, „w styczniu”, „w sobotę 3 stycznia” (to niedziela), „we wtorek i w czwartek”.
// Wtedy Wiesław pyta. Wcześniej pomijał takie słowa bez śladu i brał najbliższy trening tego rodzaju.
const NAZWY=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],DZIEN_TYGODNIA=/\b(?:(niedziel\w+)|(poniedzial\w+)|(wtor\w+)|(srod(?:[aey]|zie|ow\w+))|(czwart(?:ek|k\w+))|(piat(?:ek|ku|kiem|ki|kow\w*))|(sob(?:ot\w+|ocie)))\b/g
const MIESIAC='(?:stycz(?:nia|niu|en)|lut(?:ego|ym|y)|mar(?:ca|cu|zec)|kwie(?:tnia|tniu|cien)|maj(?:a|u)?|czerw(?:ca|cu|iec)|lip(?:ca|cu|iec)|sierp(?:nia|niu|ien)|wrze(?:snia|sniu|sien)|pazdziernik\\w*|listopad\\w*|grud(?:nia|niu|zien))\\b'
const SLAD=new RegExp('\\b(?:\\d{1,2}\\.?|we?|na|z|od|do|po|przed) '+MIESIAC+'|\\bmiesiac|\\b\\d{1,2} ?-? ?(?:go|ego|tego)\\b|\\b(?:pierwsz|drug|trzeci|czwart|piat|szost|siodm|osm|dziewiat|dziesiat|\\w+nast|dwudziest|trzydziest)(?:i?ego)\\b|\\b(?:w|po|przed) swi(?:eta|etach|etami)\\b|\\bwielkanoc|\\bmajowk|\\bza (?:\\S+ )?(?:dni|tygodni\\w*)\\b|\\b(?:poczatk|srodk|polow|konc|koniec)\\w* (?:\\w+ )?tygodnia\\b|(?<![\\d.,:]|\\b(?:o|w|od|do|po|na|przed|godz\\.?|godzinie|tempo|tempem) )\\d{1,2}\\.\\d{1,2}(?![\\d:]|[.,]\\d| ?(?:km|min\\w*|sek\\w*|h|godz\\w*)\\b| ?[%\\/])')
const KILKA=new RegExp('(?<![\\d.,:]|\\b(?:o|na|od) )\\d{1,2}\\.?(?: '+MIESIAC+')? ?(?:-|–|,|\\bi\\b|\\boraz\\b|\\bdo\\b) ?\\d{1,2}\\.? '+MIESIAC+'|\\b(?:kazd\\w+|codzien\\w*|co (?:tydzien|drugi|dwa|trzy|niedziel|poniedzial|wtor|srod|czwart|piat|sobot)\\w*|wszystki\\w+|tygodniach|oba|obu|obie|(?:dwa|trzy|cztery|piec) (?:\\w+ )?(?:trening|bieg|interwal))')
const pytam=tekst=>({brak:[U(tekst)],pytanie:true})
export function oDzien(t,dzis){
  const nazwane=[...new Set([...t.matchAll(DZIEN_TYGODNIA)].map(m=>m.slice(1).findIndex(Boolean)))],l=daty(t,dzis)
  if(new Set(l).size>1||nazwane.length>1||KILKA.test(t))return pytam('Przygotowuję jedną zmianę naraz. Napisz jeden dzień, na przykład „w sobotę” albo „3 stycznia”.')
  if(l[0]&&nazwane.length&&nazwane[0]!==nrDnia(l[0])){
    // Pomyłka o dzień albo o dwa: ten drugi dzień leży najbliżej podanej daty.
    const inny=przesun(l[0],(nazwane[0]-nrDnia(l[0])+10)%7-3)
    return {...pytam('Dzień '+l[0]+' to '+NAZWY[nrDnia(l[0])]+', a '+NAZWY[nazwane[0]]+' wypada '+inny+'. O który dzień chodzi?'),dwaDni:[l[0],inny]}
  }
  return l[0]===null||!l.length&&dataZTekstu(t,dzis)===null&&SLAD.test(t)?pytam('Nie wiem, o który dzień chodzi. Napisz dzień tygodnia albo datę, na przykład „w sobotę” albo „3 stycznia”.'):null
}
// Nazwa startu albo zawodów: słowa człowieka bez daty i dystansu, w jego pisowni. „3 Maja” wielką literą należy do nazwy, „3 maja” to dzień.
const DZIEN_W_NAZWIE=/(?<![\p{L}\d])(?:20\d{2}-\d{2}-\d{2}|(?:\d{1,2} ?[-–] ?)?\d{1,2}\.? (?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?: 20\d{2})?|(?:\d{1,2} ?[-–] ?)?\d{1,2}\.(?:\d{1,2}\.20\d{2}|\d{2})(?! ?km)|we? (?:poniedziałek|wtorek|środę|czwartek|piątek|sobotę|niedzielę)|dziś|dzisiaj|jutro|pojutrze|za tydzień)(?![\p{L}\d])/gu
const nazwaZTekstu=t=>t.replace(DZIEN_W_NAZWIE,' ').replace(/(?:(?<!\p{L})(?:na|do) )?(?<![\d.,])\d{1,3}([.,]\d+)? ?k(m|ilo\S*)?(?![\p{L}\d]).*$/iu,'').replace(/\s+/g,' ').replace(/^[\s,;:]+|[\s,;]+$/g,'')
// Dzień startu bez słów z jego nazwy: „Niedzielna Dycha” nie jest niedzielą. Data w nazwie („Bieg 3 Maja”) liczy się, gdy innej nie ma.
function dzienStartu(t,nazwa,dzis){
  const slowa=plaski(nazwa).replace(/[„”"]/g,' ').replace(/\s+/g,' ').trim(),bez=slowa.length<3?t:t.replace(slowa,' '),dzien=dataZTekstu(bez,dzis)??daty(t,dzis)[0]??null
  return {dzien,pytanie:oDzien(bez,dzis)}
}
// Dystans: „do 15 km” i „na 15 km” przed innymi, bo „z 18 km do 15 km” mówi najpierw, ile było. „5 x 1 km” i „po 1 km” to odcinki, a nie cały trening.
const ILE_KM='(?<![\\d.,x×*]|[x×*] |\\bpo |\\brazy )(\\d{1,3}(?:[.,]\\d+)?) ?km\\b',metry=m=>m?Math.round(Number(m[1].replace(',','.'))*1000):null
export const metryZTekstu=t=>metry(['\\bdo ','\\bna ',''].map(p=>t.match(new RegExp(p+ILE_KM))).find(Boolean))
// Rodzaj biegu: słowo z rozmowy na nazwę z listy typów, którą oddał serwer. Bez dopasowania działa pierwszy typ spokojny.
const RODZAJE=[[/interwal/,'Interwały'],[/rytm/,'Rytmy'],[/ciagl|tempo/,'Bieg ciągły'],[/dlug|wybiegani/,'Długi bieg'],[/progresj/,'Progresja'],[/podbieg/,'Podbiegi'],[/fartlek/,'Fartlek'],[/spokojn|rozbiegani|trucht/,'Spokojny bieg']]
const typZTekstu=(t,typy)=>{
  const z=RODZAJE.find(([w])=>w.test(t))?.[1]??'Spokojny bieg'
  return typy.includes(z)?z:null
}
const MASZYNY=[[/biezni/,'bieznia','bieżnię'],[/rower/,'rower','rower'],[/orbitrek/,'orbitrek','orbitrek'],[/wioslarz|ergometr/,'wioslarz','wioślarz'],[/trenazer/,'trenazer','trenażer'],[/schod/,'schody','schody'],[/lustr|mirror/,'lustro','Smart Mirror'],[/\bmat[aey]\b/,'mata','matę']]
const R=tekst=>({rodzaj:'rekomendacja',tekst}),F=tekst=>({rodzaj:'fakt',tekst}),U=tekst=>({rodzaj:'uwaga',tekst}),H=tekst=>({rodzaj:'hipoteza',tekst})
// pytanie: czego brakuje, można dopowiedzieć w następnej wiadomości (dokoncz). Odmowa, na przykład „To trening od trenera”, tego pola nie ma.
const brak=(czego,wzor)=>({brak:[U('Żeby przygotować propozycję, potrzebuję jeszcze: '+czego+'. Napisz na przykład: „'+wzor+'”.')],pytanie:true})
// Granice z narzedzia.mjs. Bez tego „dodaj bieg 800 km” kończyło się błędem w oknie rozmowy, a nie zdaniem.
const GRANICE={trening:[500,200000,'Jeden trening w planie ma od 500 m do 200 km.'],cel:[1000,500000,'Cel tygodnia ma od 1 km do 500 km.'],start:[100,1000000,'Start ma od 100 m do 1000 km.']}
const pozaGranica=(metry,co)=>metry<GRANICE[co][0]||metry>GRANICE[co][1]?pytam(GRANICE[co][2]+' Napisz inny dystans.'):null
const plan=p=>p.jednostki.filter(j=>j.stan!=='odpoczynek')
const wDniu=(p,data)=>plan(p).filter(j=>j.data===data)
// Plan do podanych dni. Gdy zmiana sięga niedzieli albo dalej, dochodzi następny tydzień. od i do mówią, co Wiesław naprawdę widzi.
async function planDo(d,...dni){
  const p=await d('plan-tygodnia'),q=p?.do&&dni.some(x=>x>=p.do)?await d('plan-dalej'):null
  return q?{...p,do:q.do,jednostki:[...p.jednostki,...q.jednostki]}:p
}
const widzi=(p,data)=>data>=p.od&&data<=p.do
const nieWidzi=data=>U('Dzień '+data+' jest poza tygodniem, który widzę, więc nie wiem, co tam jest w planie.')
// Tydzień, w którym leży dzień, i to, o ile urośnie po dodaniu biegu.
function przyrost(p,data,metry,dzis){
  const razem=plan(p).filter(j=>pon(j.data)===pon(data)).reduce((a,j)=>a+(j.metry??0),0)
  return F('Plan '+(pon(data)===pon(dzis)?'tego':'następnego')+' tygodnia urośnie z '+km(razem)+' do '+km(razem+metry)+'.')
}
const lista=l=>l.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')
const mocny=typ=>/Interwał|Rytmy|ciągły|Progresja|Podbiegi|Fartlek|Długi/.test(typ)
// Co zmiana oznacza dla tygodnia: sam rachunek z planu, który Wiesław widzi. Bez oceny zdrowia.
function sasiedzi(p,data,pomin=null){
  const obok=[przesun(data,-1),przesun(data,1)].flatMap(d=>wDniu(p,d).filter(j=>j.id!==pomin&&mocny(j.typ)).map(j=>j.typ+' ('+j.data+')'))
  return obok.length?[H('Dzień obok jest mocna jednostka: '+obok.join(', ')+'. Dwa wymagające dni z rzędu to większe obciążenie.')]:[]
}

// Kto prowadzi siebie, układa plan w roli trenera, a serwer odmówiłby tej samej zmiany z roli zawodnika. Lepiej powiedzieć to od razu niż po „Zatwierdź”.
const samSiebie=dzien=>({brak:[F('Prowadzisz siebie jako trener, więc plan zmieniasz w roli trenera.'),R('Nie zmieniam Twojej roli ani planu. Jeśli chcesz edytować jako trener, wybierz tę rolę w „Moje konto” i otwórz „Kalendarz”'+(dzien?' i dzień '+dzien:'')+'.')]})

// Każde działanie: wzor (kiedy pasuje), role, przygotuj(t,d,ctx) → {narzedzie,dane,konsekwencje} albo {brak} albo null.
// Który trening z planu: dzień ze zdania, a bez dnia najbliższy tego rodzaju. Gdy pasują dwa, pyta zamiast zgadywać.
const INNE=[[/\bsilow|\bsil[aeyo]\b/,'Trening siłowy'],[/\brower/,'Rower'],[/\bmobiln/,'Mobilność'],[/\bbasen|\bplywan/,'Pływanie'],[/\bjog[aieuo]/,'Joga i mobilność'],[/\bspacer/,'Spacer']]
const rodzajZ=t=>[...RODZAJE,...INNE].find(([w])=>w.test(t))?.[1]??null
// „Przesuń bieg na bieżni z 3 na 4 stycznia”: dokąd mówi ostatnie „na” z dniem, a „z 3” to trzeci tego samego miesiąca.
function skadDokad(t,dzis){
  const l=t.replace(new RegExp('\\bz (\\d{1,2})\\.? na (\\d{1,2}\\.? ('+MIESIAC+'))'),'z $1 $3 na $2').split(/\bna\b/)
  let i=l.length-1
  while(i>1&&!dataZTekstu(l[i],dzis))i--
  return i<1?[t]:[l.slice(0,i).join(' '),l[i]]
}
async function wskazana(t,d,dzis,wzor){
  const pytanie=oDzien(t,dzis),z=dataZTekstu(t,dzis),typ=rodzajZ(t),wsrod=z?null:zakres(t,dzis)
  if(pytanie)return pytanie
  // „Interwały i długi bieg” to dwie zmiany, a „drugi długi bieg” i „ostatnie interwały” to nie najbliższy taki trening.
  if(new Set(t.split(/\b(?:i|oraz)\b|,/).map(rodzajZ).filter(Boolean)).size>1)return pytam('Przygotowuję jedną zmianę naraz. Napisz, który trening ma być pierwszy.')
  if(!z&&/\b(?:drug|trzeci|ostatni|przedostatni)\w*\b(?! zakres)/.test(t))return pytam('Nie wiem, o który dzień chodzi. Napisz dzień tygodnia albo datę, na przykład „w sobotę” albo „3 stycznia”.')
  if(/\b(przed)?wczoraj/.test(t))return {brak:[U('Nie zmieniam treningów, które już minęły.')]}
  if(!z&&!typ)return brak('który trening',wzor)
  const p=await planDo(d,z??przesun(dzis,7))
  if(!p?.dzis)return null
  if(z&&z<dzis)return {brak:[U('Nie zmieniam treningów, które już minęły.')]}
  const dnia=plan(p).filter(j=>(!z||j.data===z)&&(!wsrod||j.data>=wsrod[0]&&j.data<=wsrod[1])&&j.data>=dzis&&(!typ||j.typ===typ)),mozliwe=dnia.filter(j=>j.id!=null&&j.stan==='zaplanowany').sort((a,b)=>a.data<b.data?-1:1)
  if(!mozliwe.length)return {brak:[dnia.length?F('Ten trening jest już rozliczony: '+lista(dnia)+'. Zmienić można tylko to, co przed nami.'):F(z?!typ&&!wDniu(p,z).length&&widzi(p,z)?'Na '+z+' nie ma w planie żadnego treningu.':'W planie na '+z+' nie widzę '+(typ?'treningu: '+typ:'treningu')+', który można zmienić.':(wsrod?'Od '+wsrod[0]+' do '+wsrod[1]:'W tym i w następnym tygodniu')+' nie widzę w planie treningu: '+typ+'.'),
    ...(z&&!widzi(p,z)?[nieWidzi(z)]:[])]}
  const razem=mozliwe.filter(j=>j.data===mozliwe[0].data)
  if(razem.length>1)return {brak:[F('W planie na '+razem[0].data+' są '+razem.length+' treningi: '+lista(razem)+'.'),U('Napisz, który mam zmienić, na przykład: „'+wzor+'”.')]}
  return {p,j:razem[0]}
}
const suma=(p,data)=>plan(p).filter(j=>pon(j.data)===pon(data)).reduce((a,j)=>a+(j.metry??0),0)
const tydzienPo=(p,data,roznica,dzis)=>roznica?[F(suma(p,data)+roznica<=0?'W planie '+(pon(data)===pon(dzis)?'tego':'następnego')+' tygodnia nie zostanie już żaden bieg.':'Plan '+(pon(data)===pon(dzis)?'tego':'następnego')+' tygodnia '+(roznica>0?'urośnie':'zmaleje')+' z '+km(suma(p,data))+' do '+km(suma(p,data)+roznica)+'.')]:[]
const POWODY={'dzień minął':'Ten dzień już minął.','już rozliczony':'Ten trening jest już rozliczony.','zajęty dzień':'Tego dnia stoi dzień wolny. Najpierw go usuń w planie.','ma strukturę':'Ten trening ma rozpisane odcinki. Samego dystansu nie skrócę, bo nie wiem, z czego ująć: zmień odcinki w edytorze planu albo zamień cały trening na inny.',
  'liczony czasem':'Ten trening jest zadany w minutach, a nie w kilometrach. Zmień go w edytorze planu.','dzień wolny':'To dzień wolny, a nie trening.','bez zmian':'Ten trening już tak wygląda.'}
// Wspólna droga czterech zmian. Trening od trenera zmienia trener: zawodnik dostaje drogę, która mu została, zamiast odmowy bez wyjścia.
function zmianaPlanu({wzor,narzedzie,przyklad,policz}){
  const przygotuj=async(t,d,{dzis,cel=null})=>{
    const w=await policz(t,d,dzis,przyklad)
    if(!w||w.brak)return w
    const {p,j,pola,q,skutki,drugi=null}=w,id=drugi?[j.id,drugi.id]:[j.id]
    if(cel===null&&p.sam)return samSiebie(j.data)
    if(cel===null&&[j,drugi].some(x=>x?.autor==='trener'))return {brak:[F('To trening od trenera: '+lista([j])+', '+j.data+'. Zmienić go może tylko trener.'),
      R('Mogę go przesunąć na inny dzień. O resztę zapytaj w „Wiadomości”. Gdy na trasie zabraknie sił, po prostu skończ wcześniej: zapisany bieg pokaże, ile wyszło.')]}
    const wlasny=cel===null?null:[j,drugi].find(x=>x?.autor&&x.autor!=='trener')
    if(wlasny)return {brak:[F('To własny trening zawodnika: '+lista([wlasny])+', '+wlasny.data+'. Zmienić go może tylko on.'),R('Napisz do niego w „Rozmowy” albo dołóż swój trening, na przykład: „Dodaj spokojny bieg 6 km w środę”.')]}
    const wersja=(cel===null?p.wersje?.wlasny:p.wersje?.trener)??0,proba=await d('proba-zmiany',{wersja,id,...q})
    if(!proba)return {brak:[U('Nie udało mi się sprawdzić tej zmiany w planie. Odśwież widok i spróbuj jeszcze raz.')]}
    if(!proba.ile)return {brak:[F(lista([j])+', '+j.data+'.'),U(POWODY[proba.powod]??'Tej zmiany plan nie przyjmie.')]}
    return {narzedzie:w.narzedzie??narzedzie,dane:{cel:cel??'',id:j.id,wersja,podpis:proba.podpis,nazwa:j.typ,z:j.data,...pola},
      konsekwencje:[...skutki,...(cel===null?[]:[U('Zawodnik zobaczy zmianę, gdy otworzy plan.')])]}
  }
  return [{wzor,role:['trener'],cel:true,przygotuj},{wzor,role:['zawodnik'],cel:false,przygotuj}]
}
// Tylko prośby. „Czy zwiększam kilometraż za szybko?” i „Zrób analizę biegu” to pytania, a nie polecenia zmiany planu.
const KROCEJ=/\b(skroc|skrocic|skrocmy|zmniejsz|zmniejszyc|obetnij|przytnij|ujmij)\b/,DLUZEJ=/\b(wydluz|wydluzyc|zwieksz|zwiekszyc|przedluz|przedluzyc)\b/
// Nowy dystans ze słów: „do 10 km”, „o 2 km”, „o 20%”, „o połowę”.
function nowyDystans(t,bylo){
  const znak=KROCEJ.test(t)?-1:1,proc=t.match(/\bo (\d{1,2}) ?(%|proc)/),o=metry(t.match(new RegExp('\\bo '+ILE_KM))),setki=m=>Math.round(m/100)*100
  if(/\bo polowe\b/.test(t))return setki(bylo*(znak<0?.5:1.5))
  if(proc)return setki(bylo*(1+znak*Number(proc[1])/100))
  if(o)return setki(bylo+znak*o)
  return metryZTekstu(t)
}
const usuniecie=(w,dzis)=>[...tydzienPo(w.p,w.j.data,-(w.j.metry??0),dzis),U('W historii planu zostanie po nim ślad.')]
const ZMIANY_PLANU=[
  // „Zamień wtorek z czwartkiem”, „Zamień miejscami interwały i długi bieg”. Zanim „zamień … na”, bo tam zmienia się treść, a tu tylko dni.
  ...zmianaPlanu({wzor:/\b(zamien|zamienic|zamienmy)\b(?!.*\bna\b)(.*\b(z|ze|i|oraz)\b|\W*(dni|dniami|treningi)\b|.*\b(jutr|dzis|niedziel|poniedzial|wtor|srod|czwart|piat|sobot|interwal|rytm|podbieg|dlug|spokojn|ciagl|wybiegani))/,narzedzie:'zamien-dni',przyklad:'Zamień wtorek z czwartkiem',async policz(t,d,dzis,przyklad){
    // „Długi bieg z 3 stycznia z interwałami z wtorku”: „z 3 stycznia” i „z wtorku” mówią, który to trening, a nie z czym go zamienić.
    const czesci=t.replace(/^.*?\bzamien\w*/,'').replace(/\b(miejscami|dniami|dni|dwa (treningi|biegi))\b/g,' ').split(/\b(?:z|ze|i|oraz)\b/).filter(x=>x.trim())
    const [a,b,wiecej]=czesci.reduce((l,x)=>l.length&&(rodzajZ(l.at(-1))||/\b(trening|bieg)/.test(l.at(-1)))&&!dataZTekstu(l.at(-1),dzis)&&!rodzajZ(x)&&dataZTekstu(x,dzis)&&(czesci.length>2||/\b(poniedzialku|wtorku|srody|czwartku|piatku|soboty|niedzieli)\b/.test(x))?[...l.slice(0,-1),l.at(-1)+' z '+x]:[...l,x],[])
    if(!b||wiecej)return brak('które dwa treningi',przyklad)
    const w=await wskazana(a,d,dzis,przyklad)
    if(!w?.j)return w
    const v=await wskazana(b,d,dzis,przyklad)
    if(!v?.j)return v
    // „Zamień długi bieg z 3 stycznia”, gdy 3 stycznia też stoi długi bieg: nie wiadomo, czy to drugi trening, czy ten sam.
    if(v.j.id===w.j.id||v.j.typ===w.j.typ&&!dataZTekstu(a,dzis))return brak('który trening ma być drugi',przyklad)
    const p=v.p.do>w.p.do?v.p:w.p
    return {...w,p,drugi:v.j,q:{co:'miejscami'},pola:{id2:v.j.id,nazwa2:v.j.typ,na:v.j.data},skutki:[...(mocny(w.j.typ)?sasiedzi({...p,jednostki:p.jednostki.filter(x=>x.id!==v.j.id)},v.j.data,w.j.id):[]),...(mocny(v.j.typ)?sasiedzi({...p,jednostki:p.jednostki.filter(x=>x.id!==w.j.id)},w.j.data,v.j.id):[])]}
  }}),
  ...zmianaPlanu({wzor:/\b(skroc|skrocic|skrocmy|zmniejsz|zmniejszyc|obetnij|przytnij|ujmij|wydluz|wydluzyc|zwieksz|zwiekszyc|przedluz|przedluzyc)\b(?!.*\bcel\b)|\b(zmien|zmienic)\b.*\b(dystans|kilometr\w*|dlugosc)\b(?!.*\bcel\b)|\b(zmien|zmienic|ustaw)\b(?!.*\b(cel|start|rekord)\w*)[^,;]*\bna \d+([.,]\d+)? ?(km|kilometr\w*)\W*$/,narzedzie:'zmien-dystans',przyklad:'Skróć jutrzejszy bieg do 10 km',async policz(t,d,dzis,przyklad){
    const w=await wskazana(t,d,dzis,przyklad)
    if(!w?.j)return w
    if(!w.j.metry)return {brak:[F(lista([w.j])+', '+w.j.data+'.'),U(POWODY['liczony czasem'])]}
    const metry=nowyDystans(t,w.j.metry),bylo=w.j.metry
    if(!metry)return brak('ile kilometrów ma mieć ten trening',przyklad)
    if(metry<500)return {brak:[U('Z tego treningu nie zostałoby nawet 500 metrów. Lepiej go usunąć albo zamienić.')]}
    if(pozaGranica(metry,'trening'))return pozaGranica(metry,'trening')
    if(metry===bylo||KROCEJ.test(t)&&metry>bylo||DLUZEJ.test(t)&&metry<bylo)return {brak:[F('Ten trening ma dziś w planie '+km(bylo)+'.'),U(metry===bylo?'Czyli dokładnie tyle.':'Podany dystans zmieniłby go w drugą stronę, więc wolę zapytać, ile ma być.')]}
    const f=metry>bylo?await d('forma'):null
    return {...w,q:{co:'dystans',metry},pola:{bylo,metry},skutki:[...tydzienPo(w.p,w.j.data,metry-bylo,dzis),
      ...(f?.sygnaly??[]).filter(s=>['szybki wzrost kilometrów','zmęczenie wyraźnie nad formą'].includes(s.rodzaj)).map(s=>H('One już zgłasza: '+s.rodzaj+'. Dłuższy bieg to pogłębi.'))]}
  }}),
  ...zmianaPlanu({wzor:/\b(zamien|zamienic|zamienmy|podmien|podmienic|zastap|zastapic)\b.*\b(na|przez)\b|\b(zmien|zmienic)\b(?!.*\b(cel|start|rekord|haslo|imie)\w*).*\bna (wolne\b|(spokojn|lekk|luzn|regeneracyjn|dlug|interwal|rytm|podbieg|fartlek|progresj|rozbiegan)\w*|bieg\b)/,narzedzie:'zamien-trening',przyklad:'Zamień jutrzejsze interwały na spokojny bieg 8 km',async policz(t,d,dzis,przyklad){
    const [skad,...dalej]=t.split(/\b(?:na|przez)\b/),dokad=dalej.join(' '),typ=RODZAJE.find(([w])=>w.test(dokad))?.[1]??null
    const wolne=/\bwoln|\bodpoczyn/.test(dokad)
    if(!typ&&!wolne)return /\brower|\bsil|\bbasen|\bplywan|\bmobiln|\bjog|\bspacer/.test(dokad)?{brak:[U('Na zajęcia inne niż bieg zamieniaj w edytorze planu. Tej zmiany jeszcze nie przygotuję.')]}:brak('na jaki bieg zamienić',przyklad)
    // „Zamień trening na spokojny bieg 8 km w niedzielę”: dzień stoi na końcu, a należy do treningu z planu.
    const dzien=dataZTekstu(dokad,dzis),pytanie=oDzien(dokad,dzis)
    if(pytanie)return pytanie
    const w=await wskazana(dzien?skad+' '+dzien:skad,d,dzis,przyklad)
    if(!w?.j)return w
    if(wolne)return {...w,narzedzie:'usun-trening',q:{co:'usun'},pola:{},skutki:usuniecie(w,dzis)}
    if(!w.p.typy.includes(typ))return {brak:[U('Takiego rodzaju biegu nie ma na liście planu.')]}
    const metry=metryZTekstu(dokad)??w.j.metry
    if(!metry)return brak('ile kilometrów ma mieć nowy bieg',przyklad)
    if(pozaGranica(metry,'trening'))return pozaGranica(metry,'trening')
    const mocneZnika=mocny(w.j.typ)&&!mocny(typ)
    return {...w,q:{co:'podmien',typ,metry},pola:{typ,metry},skutki:[...tydzienPo(w.p,w.j.data,metry-(w.j.metry??0),dzis),...(mocneZnika?[F('Z planu wypada mocniejsza jednostka: '+w.j.typ+'.')]:[]),
      ...(mocny(typ)?sasiedzi(w.p,w.j.data,w.j.id):[]),...(w.j.opis?[U('Dotychczasowy opis treningu zniknie razem z nim.')]:[])]}
  }}),
  ...zmianaPlanu({wzor:/\b(daj|zrob)\b.*\bwolne\b|\b(odwolaj|odwolac|usun|usunac|skasuj|wykresl|zdejmij|wyrzuc)\b(?!.*\b(wpis|dziennik|histori|rozmow|rezerwac|zapis|zajec|stanowisk|wizyt|studi)).*\b(trening\w*|bieg\w*|interwal\w*|rytm\w*|wybiegani\w*|rozbiegani\w*|podbieg\w*|progresj\w*|fartlek\w*)\b/,narzedzie:'usun-trening',przyklad:'Usuń jutrzejszy trening',async policz(t,d,dzis,przyklad){
    const w=await wskazana(t,d,dzis,przyklad)
    if(!w?.j)return w
    return {...w,q:{co:'usun'},pola:{},skutki:usuniecie(w,dzis)}
  }}),
  // Zawodnik ma własną regułę przesuwania (obejmuje też treningi od trenera), więc tu tylko droga trenera.
  zmianaPlanu({wzor:/\b(przesun|przeloz|przenies)\w*/,narzedzie:'zmien-dzien',przyklad:'Przesuń jutrzejszy trening na poniedziałek',async policz(t,d,dzis,przyklad){
    const [skad,dokad]=skadDokad(t,dzis),na=dokad?dataZTekstu(dokad,dzis):null,pytanie=dokad?oDzien(dokad,dzis):null
    if(pytanie)return pytanie
    if(!na)return brak('na jaki dzień',przyklad)
    const w=await wskazana(skad,d,dzis,przyklad)
    if(!w?.j)return w&&{...w,skad:true}
    const p=await planDo(d,w.j.data,na),dni_=Math.round((Date.parse(na)-Date.parse(w.j.data))/86400000),obok=wDniu(p,na).filter(j=>j.id!==w.j.id)
    if(!dni_)return {brak:[F('Ten trening już jest w tym dniu.')]}
    if(na<dzis)return {brak:[U('Nie przesuwam treningów w przeszłość.')]}
    if(Math.abs(dni_)>31)return {brak:[U('Przesuwam najwyżej o miesiąc. Dalej lepiej zaplanować trening od nowa.')]}
    return {...w,q:{co:'przesun',dni:dni_},pola:{dni:dni_},skutki:[obok.length?F('W dniu '+na+' stoi już w planie: '+lista(obok)+'.'):widzi(p,na)?F('Dzień '+na+' jest w planie wolny.'):nieWidzi(na),...(mocny(w.j.typ)?sasiedzi(p,na,w.j.id):[])]}
  }})[0]
]

// Słowa z prośby o zapis, które nie są nazwą zajęć: dzień, godzina, miejsce.
const POZA_NAZWA=/(?<![\p{L}\d])(?:zaję\p{L}*|studi\p{L}*|klub\p{L}*|we?|o|od|do|na|za|godz\p{L}*|min\p{L}*|poniedzia\p{L}*|wtor\p{L}*|środ\p{L}*|czwart\p{L}*|piąt\p{L}*|sobo\p{L}*|niedziel\p{L}*|dziś|dzisiaj|jutro|pojutrze|przyszł\p{L}*|następn\p{L}*|tydzień|tygodni\p{L}*|stycz\p{L}*|lut\p{L}*|mar(?:ca|zec)|kwie(?:tnia|cień)|maja?|czerw(?:ca|iec)|lip(?:ca|iec)|sierp\p{L}*|wrze\p{L}*|październik\p{L}*|listopad\p{L}*|grud\p{L}*|\d[\d.:-]*)(?![\p{L}\d])/giu
const DZIALANIA=[
  ...ZMIANY_PLANU,
  {wzor:/\b(ustaw|zmien|zapisz)\w* cel\b|\bcel tygodni/,role:['zawodnik'],cel:false,async przygotuj(t,d){
    if(!/ustaw|zmien|zapisz|chce|podnies|obniz/.test(t))return null
    const metry=metryZTekstu(t)
    if(!metry)return brak('ile kilometrów ma mieć cel','Ustaw cel tygodnia na 40 km')
    if(pozaGranica(metry,'cel'))return pozaGranica(metry,'cel')
    const c=await d('cel-tygodnia'),f=await d('forma')
    if(!c)return null
    const k=[c.metry?F('Obecny cel tygodnia: '+km(c.metry)+'.'):F('Nie masz dziś ustawionego celu tygodnia.')]
    const sr=f?.profil?.metryTygodnia
    if(sr>0)k.push(F('Średnia z ostatnich pełnych tygodni to '+km(sr)+'. Nowy cel to '+(metry>=sr?'+':'')+Math.round((metry-sr)/sr*100)+'% wobec tej średniej.'))
    else k.push(U('Nie mam średniej z ostatnich tygodni, więc nie powiem, jak ten cel ma się do Twojego biegania.'))
    for(const s of f?.sygnaly??[])if(s.rodzaj==='szybki wzrost kilometrów'&&metry>(sr??0))k.push(H('One już zgłasza szybki wzrost kilometrów. Wyższy cel go pogłębi.'))
    return {narzedzie:'cel-tygodnia',dane:{metry,wersja:c.wersja??0},konsekwencje:k}
  }},
  {wzor:/\bprzesun|\bprzeloz|\bprzenies/,role:['zawodnik'],cel:false,async przygotuj(t,d,{dzis}){
    // „Przesuń jutrzejszy trening na sobotę”: pierwsza data to trening, druga to nowy dzień. Bez słowa „na” nie wiadomo, dokąd.
    const [skad,dokad]=skadDokad(t,dzis),wzorek='Przesuń jutrzejszy trening na sobotę',na=dokad?dataZTekstu(dokad,dzis):null,typ=rodzajZ(skad),zle=oDzien(skad,dzis),pytanie=zle?{...zle,skad:true}:dokad?oDzien(dokad,dzis):null
    // „Przesuń interwały na piątek”: bez dnia chodzi o najbliższe interwały, a nie o to, co akurat stoi dziś.
    const w=pytanie||!na||!typ&&!zakres(skad,dzis)||dataZTekstu(skad,dzis)?null:await wskazana(skad,d,dzis,wzorek),z=dataZTekstu(skad,dzis)??w?.j?.data??dzis,p=await planDo(d,z,na??z)
    if(!p)return null
    if(pytanie)return pytanie
    if(!na)return {brak:[U('Powiedz, na jaki dzień przełożyć '+(typ||zakres(skad,dzis)?'ten trening':z===dzis?'dzisiejszy trening':z===przesun(dzis,1)?'jutrzejszy trening':'trening z '+z)+'.')],pytanie:true}
    if(p.sam)return samSiebie(z)
    if(w?.brak)return {...w,skad:true}
    const kandydaci=wDniu(p,z).filter(j=>j.id!=null&&j.stan==='zaplanowany'&&(!typ||j.typ===typ))
    if(!kandydaci.length)return {brak:[F('W planie na '+z+' nie widzę treningu, który można przesunąć.')]}
    if(kandydaci.length>1)return {brak:[F('W planie na '+z+' są '+kandydaci.length+' jednostki: '+lista(kandydaci)+'.'),U('Przesuń je w planie pojedynczo. Nie zgaduję, o którą chodzi.')]}
    if(na===z)return {brak:[F('Ten trening już jest w tym dniu.')]}
    if(na<dzis)return {brak:[U('Nie przesuwam treningów w przeszłość.')]}
    const j=kandydaci[0],cel=wDniu(p,na)
    const k=[cel.length?F('W dniu '+na+' masz już w planie: '+lista(cel)+'.'):widzi(p,na)?F('Dzień '+na+' jest w planie wolny.'):nieWidzi(na),
      ...sasiedzi(p,na,j.id)]
    if(j.autor==='trener')k.push(U('To jednostka od trenera. Zobaczy zmianę w planie.'))
    return {narzedzie:'przesun-trening',dane:{id:j.id,wersja:j.wersja??0,data:na,nazwa:j.typ,z},konsekwencje:k}
  }},
  {wzor:/\b(dodaj|zaplanuj|wpisz|dopisz)\w* (mi )?(start|zawod|bieg na|udzial)/,role:['zawodnik'],cel:false,async przygotuj(t,d,{dzis,tekst}){
    const nazwa=nazwaZTekstu(tekst.replace(/^.*?\b(start|zawody|udział w|bieg na)\b:?/i,'')),metry=metryZTekstu(t),{dzien,pytanie}=dzienStartu(t,nazwa,dzis)
    if(pytanie)return pytanie
    if(!dzien||!metry||nazwa.length<3)return brak([!nazwa||nazwa.length<3?'nazwa':null,!dzien?'data':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj start Dycha Zimowa 2027-01-03 10 km')
    if(pozaGranica(metry,'start'))return pozaGranica(metry,'start')
    if(dzien<dzis)return {brak:[U('Ta data już minęła. Wynik z przeszłości wpisuje się w Startach, nie przez propozycję.')]}
    const s=await d('starty'),k=[F('Do startu zostało '+dni(dzis,dzien)+' dni.')]
    const blisko=(s?.starty??[]).filter(x=>Math.abs(dni(x.dzien,dzien))<=14&&x.dzien>=dzis)
    if(blisko.length)k.push(H('W odstępie dwóch tygodni masz już: '+blisko.map(x=>x.nazwa+' ('+x.dzien+')').join(', ')+'. Dwa starty tak blisko to mało czasu na odpoczynek między nimi.'))
    return {narzedzie:'dodaj-start',dane:{nazwa:nazwa.slice(0,80),dzien,metry},konsekwencje:k}
  }},
  {wzor:/\b(dodaj|zaplanuj|wpisz|dopisz)\w*\b.{0,30}?\b(trening|bieg|rozbiegani|wybiegani|interwal|rytm|fartlek|podbieg|progresj)/,role:['zawodnik'],cel:false,async przygotuj(t,d,{dzis}){
    const data=dataZTekstu(t,dzis),p=await planDo(d,data??'')
    if(!p)return null
    if(p.sam)return samSiebie(data)
    const metry=metryZTekstu(t),typ=typZTekstu(t,p.typy),pytanie=oDzien(t,dzis)
    if(pytanie)return pytanie
    if(!data||!metry)return brak([!data?'dzień':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj spokojny bieg 8 km w piątek')
    if(pozaGranica(metry,'trening'))return pozaGranica(metry,'trening')
    if(!typ)return {brak:[U('Takiego rodzaju biegu nie ma na liście planu.')]}
    if(data<dzis)return {brak:[U('Nie planuję treningów w przeszłości. Wykonany bieg zapisz w dzienniku.')]}
    const juz=wDniu(p,data)
    const k=[juz.length?F('W dniu '+data+' masz już w planie: '+lista(juz)+'.'):widzi(p,data)?F('Dzień '+data+' jest w planie wolny.'):nieWidzi(data)]
    if(widzi(p,data))k.push(przyrost(p,data,metry,dzis))
    if(mocny(typ))k.push(...sasiedzi(p,data))
    if(p.jednostki.some(j=>j.autor==='trener'))k.push(U('Masz plan od trenera. Własny trening zobaczy obok swoich jednostek.'))
    return {narzedzie:'dodaj-trening',dane:{data,typ,metry,wersja:p.wersje?.wlasny??0},konsekwencje:k}
  }},
  // Trener, w rozmowie o jednym zawodniku.
  {wzor:/\b(zlec|dodaj|zaplanuj|wpisz|dopisz)\w*\b.{0,30}?\b(trening|bieg|rozbiegani|wybiegani|interwal|rytm|fartlek|podbieg|progresj)/,role:['trener'],cel:true,async przygotuj(t,d,{dzis,cel}){
    const data=dataZTekstu(t,dzis),p=await planDo(d,data??'')
    if(!p)return null
    const metry=metryZTekstu(t),typ=typZTekstu(t,p.typy),pytanie=oDzien(t,dzis)
    if(pytanie)return pytanie
    if(!data||!metry)return brak([!data?'dzień':null,!metry?'dystans':null].filter(Boolean).join(', '),'Zleć spokojny bieg 8 km w piątek')
    if(pozaGranica(metry,'trening'))return pozaGranica(metry,'trening')
    if(!typ)return {brak:[U('Takiego rodzaju biegu nie ma na liście planu.')]}
    if(data<dzis)return {brak:[U('Nie zlecam treningów w przeszłość.')]}
    const juz=wDniu(p,data),f=await d('forma')
    const k=[juz.length?F('W dniu '+data+' zawodnik ma już w planie: '+lista(juz)+'.'):widzi(p,data)?F('Dzień '+data+' jest w planie zawodnika wolny.'):nieWidzi(data)]
    if(widzi(p,data))k.push(przyrost(p,data,metry,dzis))
    const sr=f?.profil?.metryTygodnia
    if(sr>0&&widzi(p,data))k.push(F('Średnia zawodnika z ostatnich pełnych tygodni to '+km(sr)+'.'))
    if(mocny(typ))k.push(...sasiedzi(p,data))
    for(const s of f?.sygnaly??[])if(['szybki wzrost kilometrów','zmęczenie wyraźnie nad formą'].includes(s.rodzaj))k.push(H('W danych zawodnika widać: '+s.rodzaj+'. Dodatkowa jednostka zwiększy obciążenie.'))
    return {narzedzie:'zlec-trening',dane:{cel,data,typ,metry,wersja:p.wersje?.trener??0},konsekwencje:k}
  }},
  {wzor:/\b(zapisz|dodaj|zanotuj)\w* notatk/,role:['trener'],cel:true,async przygotuj(t,d,{dzis,cel,tekst}){
    const tresc=tekst.replace(/^.*?notatk\S*:?\s*/i,'').trim()
    if(tresc.length<3)return brak('treść notatki','Zapisz notatkę: po interwałach pytać o łydkę')
    return {narzedzie:'notatka-o-zawodniku',dane:{cel,dzien:dzis,tekst:tresc.slice(0,500)},konsekwencje:[U('Notatka jest Twoja. Zawodnik zobaczy ją w kopii swoich danych.')]}
  }},
  {wzor:/\b(dodaj|oglos|wpisz)\w* zawody/,role:['trener'],cel:false,async przygotuj(t,d,{dzis,tekst}){
    const nazwa=nazwaZTekstu(tekst.replace(/^.*?\bzawody\b:?/i,'')),metry=metryZTekstu(t),{dzien,pytanie}=dzienStartu(t,nazwa,dzis)
    if(pytanie)return pytanie
    if(!dzien||!metry||nazwa.length<3)return brak([nazwa.length<3?'nazwa':null,!dzien?'data':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj zawody Bieg Niepodległości 2027-11-11 10 km')
    if(pozaGranica(metry,'start'))return pozaGranica(metry,'start')
    if(dzien<dzis)return {brak:[U('Ta data już minęła.')]}
    return {narzedzie:'dodaj-zawody',dane:{nazwa:nazwa.slice(0,120),dzien,metry},konsekwencje:[F('Zawody zobaczą wszyscy Twoi zawodnicy w kalendarzu zawodów. Do terminu zostało '+dni(dzis,dzien)+' dni.')]}
  }},
  {wzor:/\b(dodaj|utworz|zaplanuj)\w* zajeci/,role:['wlasciciel','pracownik'],cel:false,async przygotuj(t,d,{tekst}){
    const s=await d('stanowiska'),g=await d('grafik')
    if(!s?.miejsca?.length)return null
    const godzina=t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/)??t.match(/\bo ([01]?\d|2[0-3])()\b/),limit=t.match(/\b(?:limit|miejsc\w*)\D{0,4}(\d{1,3})\b|\b(\d{1,3}) (?:miejsc|osob)/)
    const nazwa=tekst.replace(/^.*?\bzajęcia\b:?/i,'').replace(/\bo\s+\d{1,2}\b.*$|\bna\s+\d{1,2}[:.]\d{2}.*$|,.*$/i,'').trim()
    if(!godzina||!limit||nazwa.length<3)return brak([nazwa.length<3?'nazwa':null,!godzina?'godzina':null,!limit?'liczba miejsc':null].filter(Boolean).join(', '),'Dodaj zajęcia Joga o 18:30, 10 miejsc')
    // Sala: nazwana w zdaniu albo jedyna. Przy kilku salach bez nazwy Wiesław pyta.
    const sala=s.miejsca.find(m=>plaski(tekst).includes(plaski(m.nazwa)))??(s.miejsca.length===1?s.miejsca[0]:null)
    if(!sala)return {brak:[U('Studio ma kilka sal: '+s.miejsca.map(m=>m.nazwa).join(', ')+'. Dopisz, w której mają być zajęcia.')]}
    const hh=godzina[1].padStart(2,'0')+':'+(godzina[2]||'00'),obok=(g?.zajecia??[]).filter(z=>z.godzina===hh&&z.miejsce===sala.id)
    return {narzedzie:'nowe-zajecia',dane:{nazwa:nazwa.slice(0,60),godzina:hh,limit:Number(limit[1]??limit[2]),miejsce:sala.id},
      konsekwencje:[obok.length?H('O '+hh+' w tej sali są już zajęcia: '+[...new Set(obok.map(z=>z.nazwa))].join(', ')+'.'):F('O '+hh+' w sali '+sala.nazwa+' nie ma dziś innych zajęć.'),
        U('Zajęcia powstaną bez terminów. Dni wybiera się potem w cotygodniowym cyklu.')]}
  }},
  // Rezerwacja w studiu. Serwer wskazuje wolne miejsce, Wiesław tylko je proponuje.
  {wzor:/\b(zarezerwuj|rezerwuj|zapisz mnie|zapisz sie|umow mnie)\b/,role:['zawodnik'],cel:false,async przygotuj(t,d,{tekst,dzis}){
    // Godziny szukamy w zdaniu bez dat: „5 stycznia” to nie piąta. „Od 17 do 18” i „na godzinę” mówią, na jak długo.
    const m=MASZYNY.find(([w])=>w.test(t)),dzien=dataZTekstu(t,dzis),pytanie=oDzien(t,dzis),bez=t.replace(new RegExp('\\b20\\d{2}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}\\.? '+MIESIAC+'(?: 20\\d{2})?','g'),' ')
    const g=bez.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/)??bez.match(/\b(?:o|na|od) (?:godz\w*\.? )?([01]?\d|2[0-3])()\b(?! ?(?:min|godz|tyg|dni))/),koniec=bez.match(/\bdo (?:godz\w*\.? )?([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\b/),na=bez.match(/\b(?:na|przez) (?:(\d|jedna|dwie|trzy|poltorej) )?godzin[aey]?\b(?! ?\d)/)
    if(pytanie)return pytanie
    if(m){
      if(!dzien||!g)return brak('dnia i godziny','Zarezerwuj '+m[2]+' jutro o 18:00')
      const doKonca=koniec?Number(koniec[1])*60+Number(koniec[2]??0)-Number(g[1])*60-Number(g[2]||0):0,od=g[1].padStart(2,'0')+':'+(g[2]||'00')
      const minuty=Number(t.match(/\b(\d{2,3}) ?min/)?.[1]??(na?60*({jedna:1,dwie:2,trzy:3,poltorej:1.5}[na[1]]??Number(na[1]??1)):doKonca>0?doKonca:30))
      const w=await d('studio',{temat:'miejsce',rodzaj:m[1],dzien,od,minuty}),p=w?.propozycja
      if(!w)return null
      if(!p)return {brak:[U('Na ten termin nie widzę wolnego stanowiska: '+m[2]+', '+dzien+' o '+od+'. W zakładce Stanowiska możesz poprosić o wiadomość, gdy się zwolni.')]}
      return {narzedzie:'rezerwuj-stanowisko',dane:{stanowisko:p.stanowisko,nazwa:p.nazwa,dzien:p.dzien,od:p.od,minuty:p.minuty},konsekwencje:[F('Stanowisko jest teraz wolne. Rezerwacja powstanie dopiero po Twojej zgodzie, jeśli nikt Cię nie wyprzedzi.')]}
    }
    if(/\b(start|zawod|bieg|maraton)/.test(t)&&!/zajec|studi/.test(t))return null
    const nazwa=tekst.replace(/^.*?\b(na|zajęcia)\b/i,'').replace(POZA_NAZWA,' ').replace(/[.!?,]/g,' ').replace(/\s+/g,' ').trim().slice(0,60),w=await d('studio',{temat:'termin',nazwa,...(dzien?{dzien}:{}),...(g?{od:g[1].padStart(2,'0')+':'+(g[2]||'00')}:{})}),p=w?.propozycja,obok=(w?.fakty??[]).find(f=>f.co==='Tego dnia')?.wartosc
    if(!w)return null
    if(!p)return {brak:[...(obok?[F('Tego dnia w grafiku są: '+obok+'.')]:[]),U('Nie widzę wolnego miejsca na takie zajęcia. Podaj nazwę z grafiku albo dzień, na przykład: „Zapisz mnie na zajęcia w środę”.')]}
    return {narzedzie:'zapisz-na-zajecia',dane:{zajecia:p.zajecia,cykl:p.cykl,nazwa:p.nazwa,dzien:p.dzien,od:p.od},konsekwencje:[F('Wolnych miejsc: '+p.wolne+'. Wejście potwierdzisz w recepcji.')]}
  }}
]

// Zwraca null (to nie prośba o działanie), {brak:[części]} (prośba, ale nie da się jej przygotować) albo {narzedzie,dane,konsekwencje}.
// kanon: zdanie po normalizacji języka (skróty, literówki). Nazwy własne bierzemy zawsze z oryginału.
export async function rozpoznajDzialanie(tekst,daj,{rola,cel=null,dzis,kanon=null}){
  const t=kanon??plaski(tekst)
  for(const a of DZIALANIA)if(a.role.includes(rola)&&a.cel===(cel!==null)&&a.wzor.test(t)){
    const w=await a.przygotuj(t,daj,{dzis,cel,tekst})
    if(w)return w
  }
  return null
}

// Odpowiedź na pytanie Wiesława dokańcza jego poprzednią prośbę: „Dodaj spokojny bieg 5 km”, „potrzebuję jeszcze: dzień”, „w piątek”.
// Dokańcza tylko krótkie zdanie, które niesie dzień, godzinę, liczbę albo rodzaj treningu. Nowe pytanie i nowa prośba znaczą to, co mówią.
// „A na piątek?” też jest odpowiedzią: propozycja mówi od razu, co w piątek stoi w planie.
const NOWE=/^(?:(?:a|to|no|dobra|ok) )*(?:dodaj|dopisz|wpisz|zaplanuj|zlec|przesun|przeloz|przenies|skroc|wydluz|usun|skasuj|odwolaj|zamien|zmien|ustaw|zapisz|zarezerwuj|anuluj|cofnij|nie|niewazne|zostaw|pokaz|powiedz|podsumuj|przypomnij)\b|\b(?:co|kiedy|ile|jak\w*|czy|ktor\w+|gdzie|kto|dlaczego|czemu)\b/
const NIESIE=new RegExp('\\d|\\b(?:jutr|pojutrz|dzis|weekend|tydzien|tygodn|polowe|poltorej|godzin|niedziel|poniedzial|wtor|srod|czwart|piat|sobot|sobocie)|'+MIESIAC)
// „Nie na piątek, na sobotę”: liczy się dzień po przecinku.
const bezSprzeciwu=t=>t.trim().replace(/^(?:nie|no nie),? (?:na|w|we) [^\s,]+,? (?:a |ale |tylko |lepiej )*(?=(?:na|w|we) )/,'')
export const dokancza=t=>{const k=bezSprzeciwu(t);return k.split(' ').length<=8&&!NOWE.test(k)&&(NIESIE.test(k)||rodzajZ(k)!==null)}
const BEZ_RODZAJU=/\b(?:interwal\w*|rytm\w*|(?:dlug|spokojn|ciagl)\w*(?: bieg\w*)?|bieg\w* ciagl\w*|wybiegani\w*|rozbiegani\w*|progresj\w*|podbieg\w*|fartlek\w*|trucht\w*|silow\w*|rower\w*|mobiln\w*|i|oraz)\b/g
const bezDnia=t=>t.replace(new RegExp('\\b(?:(?:w|we|z|ze|od|do) )?(?:20\\d{2}-\\d{2}-\\d{2}|\\d{1,2}\\.? '+MIESIAC+'(?: 20\\d{2})?|\\d{1,2}\\.\\d{1,2}(?![\\d.]| ?km)|'+MIESIAC+'|pojutrz\\w*|jutr\\w*|dzis\\w*|niedziel\\w*|poniedzial\\w*|wtor\\w*|srod(?:[aey]|zie|ow\\w*)\\b|czwart(?:ek|k\\w+)|piat(?:ek|ku|kiem|ki|kow\\w*)\\b|sob(?:ot\\w+|ocie))','g'),' ')
const DYSTANS=/(?:\b(?:do|na|o) )?(?<![\d.,])\d{1,3}(?:[.,]\d+)? ?km\b/g
// prosba: {kanon, oryginal, tekst pytania, skad: pytanie dotyczyło dnia, z którego przenosimy, dwaDni}. sprawdz: rozpoznajDzialanie na gotowym zdaniu. Zwraca zdanie, z którego powstaje propozycja albo następne pytanie, a gdy nic nie pasuje, null.
export async function dokoncz(prosba,t,slowa,dzis,sprawdz){
  t=bezSprzeciwu(t)
  if(!dokancza(t))return null
  // „10” po pytaniu o kilometry to 10 km, a „w sobotę” po pytaniu, na jaki dzień, to „na sobotę”.
  // Gdy Wiesław pytał, czy chodzi o niedzielę, czy o sobotę, nazwa dnia znaczy jeden z tych dwóch dni.
  const wybrany=prosba.dwaDni&&!daty(t,dzis).length?prosba.dwaDni.find(d=>nrDnia(d)===DNI.find(([r])=>new RegExp('\\b'+r).test(t))?.[1]):null
  const liczba=wybrany??(/^(?:(?:do|na|o) )?\d{1,3}(?:[.,]\d+)?$/.test(t.trim())?t.trim()+' km':t),dzien=wybrany??t.trim().replace(/^(?:(?:a|to|no|dobra|ok) )*(?:na|w|we|z|ze) /,''),jest=dataZTekstu(liczba,dzis)!==null
  const [skad,dokad]=/\b(?:przesun|przeloz|przenies)/.test(prosba.kanon)?skadDokad(prosba.kanon,dzis):[]
  // „800 km” poza granicą zastępuje następna liczba, a nie staje obok.
  const l=skad===undefined?[prosba.kanon+' '+liczba,...(metryZTekstu(liczba)?[prosba.kanon.replace(DYSTANS,' ')+' '+liczba]:[]),...(jest?[bezDnia(prosba.kanon)+' '+liczba]:rodzajZ(t)?[prosba.kanon.replace(BEZ_RODZAJU,' ')+' '+t]:[])]:prosba.skad&&dokad!==undefined?[bezDnia(skad)+(jest?' z ':' ')+dzien+' na '+dokad]:[skad+' na '+dzien]
  let pyta=null
  for(const kanon of l.map(x=>x.replace(/\s+/g,' ').trim())){
    const zdanie={kanon,oryginal:prosba.oryginal+' '+slowa},w=await sprawdz(zdanie)
    if(w?.narzedzie||w?.brak&&!w.pytanie)return zdanie
    if(w?.pytanie&&w.brak[0].tekst!==prosba.tekst)pyta??=zdanie
  }
  return pyta
}

// Zmiana zdania po gotowej propozycji: „a jednak 10 km”, „lepiej w sobotę”, „jednak interwały”. Ta sama prośba z innym dystansem, dniem, rodzajem
// albo godziną rezerwacji. Zdanie składa się tylko z tego: „w sobotę mam wolne” to co innego, a „a w sobotę?” zostaje pytaniem o plan.
// „To samo w niedzielę” i „a w niedzielę 12 km” niczego nie poprawiają: to drugi trening obok pierwszego.
const WPROST=/\b(?:jednak|lepiej|raczej|moze|wole|wolalbym|wolalabym|zmien|zmienmy|niech|bedzie|wlasciwie|albo)\b/g
const JESZCZE=/\b(?:tez|takze|jeszcze|drugi|kolejny|to samo|taki sam|do tego|plus|dodaj|dopisz|dorzuc)\b/g
const OBOK=/\b(?:a|i|oraz|jeden|to|no|nie|dobra|ok|okej|zrob|zrobmy|daj|przesun|przeloz|przenies|go|ja|ten|ta|te|tej|tym|na|w|we|do|o|z|ze|godz\w*|przyszl\w*|nastepn\w*|najblizsz\w*|rano|wieczorem|po poludniu|prosze|tylko)\b|[^a-z0-9]+/g
const O_GODZINIE=/\b(?:o|na|od) (?:godz\w*\.? )?((?:[01]?\d|2[0-3])(?:[:.][0-5]\d)?)\b(?! ?km)(?: do (?:godz\w*\.? )?\d{1,2}(?:[:.]\d{2})?\b(?! ?km))?/
function zmianaZdania(kanon,t){
  const rezerwacja=/\b(?:zarezerwuj|rezerwuj|zapisz (?:mnie|sie)|umow mnie)\b/.test(kanon),wprost=new RegExp(WPROST.source).test(t),nowy=/\b(?:dodaj|dopisz|wpisz|zaplanuj|zlec)/.test(kanon)&&!wprost,jeszcze=nowy&&(new RegExp(JESZCZE.source).test(t)||/^(?:i|oraz) /.test(t)),bez=(jeszcze?t.replace(JESZCZE,' '):t).replace(WPROST,' ').replace(/\s+/g,' ').trim()
  // „Nie w sobotę” to sprzeciw, a „nie, w sobotę” to poprawka. „Przesuń długi bieg na poniedziałek” to nowa prośba, a „jutrzejszy” wskazuje trening, który już jest.
  const nowa=/\b(?:przesun|przeloz|przenies)/.test(t)&&rodzajZ(t)!==null||(t.match(BEZ_RODZAJU)??[]).filter(x=>rodzajZ(x)).length>1||/\b(?:jutrzejsz|dzisiejsz|sobotni|niedzieln|piatkow|czwartkow|srodow|wtorkow|poniedzialkow)/.test(t)&&!/\b(?:usun|skasuj|odwolaj|skroc|wydluz|zmniejsz|zwieksz)/.test(kanon)
  if(nowa||t.split(' ').length>8||/\bnie (?:w|we|na|do|o|z|\d)/.test(t))return null
  const godzina=rezerwacja?bez.match(O_GODZINIE)?.[1]??null:null,bezGodziny=godzina?bez.replace(O_GODZINIE,' '):bez,liczba=!rezerwacja&&/^(?:[a-z,]+ )*\d{1,3}(?:[.,]\d+)?$/.test(bezGodziny)&&!metryZTekstu(bezGodziny)&&!new RegExp('\\d{1,2}\\.\\d{2}$').test(bezGodziny)
  const z=liczba?bezGodziny+' km':bezGodziny,dystans=rezerwacja?null:z.match(DYSTANS)?.[0].trim()??null,typ=rezerwacja?null:rodzajZ(z)&&z.match(BEZ_RODZAJU)?.find(x=>rodzajZ(x))||null
  const reszta=(typ?z.replace(BEZ_RODZAJU,' '):z).replace(DYSTANS,' ').replace(ZA,' '),dzien=bezDnia(' '+reszta+' ')!==' '+reszta+' '||ZA.test(z)
  if(!dystans&&!typ&&!dzien&&!godzina||bezDnia(' '+reszta+' ').replace(OBOK,' ').trim())return null
  // „A w sobotę” bez znaku zapytania to dalej pytanie, a „a w niedzielę 12 km” to drugi trening.
  if(!wprost&&!jeszcze&&/^a (?!na )/.test(t)&&dzien&&!dystans&&!typ&&!godzina)return null
  return {dystans,typ,dzien:dzien?z:null,godzina,obok:jeszcze||nowy&&/^a /.test(t)&&dzien&&Boolean(dystans||typ)}
}
export const poprawia=(prosba,t)=>Boolean(prosba?.kanon)&&zmianaZdania(prosba.kanon,bezSprzeciwu(t))!==null
export async function popraw(prosba,t,slowa,dzis,sprawdz){
  t=bezSprzeciwu(t)
  const z=prosba.kanon?zmianaZdania(prosba.kanon,t):null,przesuwa=/\b(?:przesun|przeloz|przenies)/.test(prosba.kanon??'')
  // „W sobotę?” pyta o plan, a „10 km?” proponuje inny dystans.
  if(!z||/\?/.test(slowa)&&!z.dystans&&!z.typ&&!z.godzina&&!new RegExp(WPROST.source).test(t)&&!(przesuwa&&/^(?:(?:a|to|no) )*na /.test(t.trim())))return null
  if(z.dzien&&(oDzien(z.dzien,dzis)||/\bcel\b/.test(prosba.kanon)))return null
  const dzien=z.dzien?dataZTekstu(z.dzien,dzis):null
  let kanon=prosba.kanon
  if(z.dzien&&!dzien)return null
  if(przesuwa){
    if(!dzien||z.dystans||z.typ)return null
    kanon=skadDokad(kanon,dzis)[0]+' na '+dzien
  }else if(/\bza(?:mien|stap)|\bpodmien/.test(kanon)){
    // „Zamień interwały na spokojny bieg 8 km” i „10 km”: zmienia się tylko dystans. Dwóch rodzajów i dwóch dni nie zgadujemy.
    if(!z.dystans||z.typ||dzien)return null
    kanon=kanon.replace(DYSTANS,' ')+' '+z.dystans
  }else{
    if(z.dystans)kanon=kanon.replace(DYSTANS,' ')+' '+(/^(?:do|na|o) /.test(z.dystans)||!/\b(?:skroc|wydluz|zmniejsz|zwieksz)/.test(kanon)?'':'do ')+z.dystans
    if(z.typ){let raz=true;kanon=kanon.replace(BEZ_RODZAJU,()=>raz?(raz=false,z.typ):' ')}
    if(dzien)kanon=bezDnia(kanon.replace(ZA,' '))+' '+dzien
    if(z.godzina)kanon=kanon.replace(new RegExp(O_GODZINIE.source,'g'),' ')+' o '+z.godzina
  }
  const zdanie={kanon:kanon.replace(/\s+/g,' ').trim(),oryginal:prosba.oryginal},w=await sprawdz(zdanie)
  return w?.narzedzie||w?.brak?{...zdanie,obok:z.obok}:null
}
