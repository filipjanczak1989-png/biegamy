// Działania Wiesława (etap 4). Wiesław umie przygotować zmianę, ale sam niczego nie zmienia. Z rozmowy powstaje propozycja:
// jedno polecenie serwera z gotowymi danymi, zdanie o tym, co się stanie, i konsekwencje policzone z danych. Wykonuje ją dopiero
// człowiek, przyciskiem, własną sesją i z własnymi uprawnieniami (propozycje.mjs). Tekst rozmowy jest tylko źródłem parametrów:
// rodzaj działania i kształt danych są z zamkniętej listy (narzedzia.mjs), więc zdaniem nie da się wywołać niczego spoza niej.
// Gdy w zdaniu brakuje parametru, Wiesław nie zgaduje: mówi, czego brakuje, i podaje wzór.
import {plaski,km,dni} from './lokalne.mjs'

const DNI=[['niedziel',0],['poniedzial',1],['wtor',2],['srod',3],['czwart',4],['piat(?=ek|ku|ki|kow)',5],['sobot',6]]
const przesun=(dzien,n)=>new Date(Date.parse(dzien+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
// Data z tekstu: zapis RRRR-MM-DD, dziś, jutro, pojutrze albo najbliższy taki dzień tygodnia po dzisiejszym. Nic innego nie jest datą.
export function dataZTekstu(t,dzis){
  const iso=t.match(/\b(20\d{2}-\d{2}-\d{2})\b/)
  if(iso)return new Date(iso[1]+'T12:00:00Z').toJSON()?.slice(0,10)===iso[1]?iso[1]:null
  if(/\bpojutrze\b/.test(t))return przesun(dzis,2)
  if(/\bjutro\b|\bjutrzejsz/.test(t))return przesun(dzis,1)
  if(/\bdzis\b|\bdzisiaj\b|\bdzisiejsz/.test(t))return dzis
  const skrot={pon:'poniedzialek',wt:'wtorek',sr:'srode',czw:'czwartek',pt:'piatek',sob:'sobote',nd:'niedziele'}
  const k=t.trim().replace(/[.?!]+$/,'')
  if(Object.hasOwn(skrot,k))t=skrot[k]
  const d=DNI.find(([r])=>new RegExp('\\b'+r).test(t))
  if(!d)return null
  const teraz=new Date(dzis+'T12:00:00Z').getUTCDay()
  return przesun(dzis,(d[1]-teraz+7)%7||7)
}
export const metryZTekstu=t=>{
  const m=t.match(/(\d{1,3}(?:[.,]\d)?) ?km\b/)
  return m?Math.round(Number(m[1].replace(',','.'))*1000):null
}
// Rodzaj biegu: słowo z rozmowy na nazwę z listy typów, którą oddał serwer. Bez dopasowania działa pierwszy typ spokojny.
const RODZAJE=[[/interwal/,'Interwały'],[/rytm/,'Rytmy'],[/ciagl|tempo/,'Bieg ciągły'],[/dlug|wybiegani/,'Długi bieg'],[/progresj/,'Progresja'],[/podbieg/,'Podbiegi'],[/fartlek/,'Fartlek'],[/spokojn|rozbiegani|trucht/,'Spokojny bieg']]
const typZTekstu=(t,typy)=>{
  const z=RODZAJE.find(([w])=>w.test(t))?.[1]??'Spokojny bieg'
  return typy.includes(z)?z:null
}
const MASZYNY=[[/biezni/,'bieznia','bieżnię'],[/rower/,'rower','rower'],[/orbitrek/,'orbitrek','orbitrek'],[/wioslarz|ergometr/,'wioslarz','wioślarz'],[/trenazer/,'trenazer','trenażer'],[/schod/,'schody','schody'],[/lustr|mirror/,'lustro','Smart Mirror'],[/\bmat[aey]\b/,'mata','matę']]
const R=tekst=>({rodzaj:'rekomendacja',tekst}),F=tekst=>({rodzaj:'fakt',tekst}),U=tekst=>({rodzaj:'uwaga',tekst}),H=tekst=>({rodzaj:'hipoteza',tekst})
const brak=(czego,wzor)=>({brak:[U('Żeby przygotować propozycję, potrzebuję jeszcze: '+czego+'. Napisz na przykład: „'+wzor+'”.')]})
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
  const pon=x=>przesun(x,-((new Date(x+'T12:00:00Z').getUTCDay()+6)%7)),razem=plan(p).filter(j=>pon(j.data)===pon(data)).reduce((a,j)=>a+(j.metry??0),0)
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
const samSiebie=dzien=>({brak:[F('Prowadzisz siebie jako trener, więc plan zmieniasz w roli trenera.'),R('Przełącz się na rolę trenera w „Moje konto”, otwórz „Kalendarz”'+(dzien?' i dzień '+dzien:'')+' i zmień trening tam. Tutaj niczego nie przygotowałem, bo serwer by tego nie przyjął.')]})

// Każde działanie: wzor (kiedy pasuje), role, przygotuj(t,d,ctx) → {narzedzie,dane,konsekwencje} albo {brak} albo null.
// Który trening z planu: dzień ze zdania, a bez dnia najbliższy tego rodzaju. Gdy pasują dwa, pyta zamiast zgadywać.
const INNE=[[/\bsilow|\bsil[aeyo]\b/,'Trening siłowy'],[/\brower/,'Rower'],[/\bmobiln/,'Mobilność'],[/\bbasen|\bplywan/,'Pływanie'],[/\bjog[aieuo]/,'Joga i mobilność'],[/\bspacer/,'Spacer']]
async function wskazana(t,d,dzis,wzor){
  const z=dataZTekstu(t,dzis),typ=[...RODZAJE,...INNE].find(([w])=>w.test(t))?.[1]??null
  if(/\b(przed)?wczoraj/.test(t))return {brak:[U('Nie zmieniam treningów, które już minęły.')]}
  if(!z&&!typ)return brak('który trening',wzor)
  const p=await planDo(d,z??przesun(dzis,7))
  if(!p?.dzis)return null
  if(z&&z<dzis)return {brak:[U('Nie zmieniam treningów, które już minęły.')]}
  const dnia=plan(p).filter(j=>(!z||j.data===z)&&j.data>=dzis&&(!typ||j.typ===typ)),mozliwe=dnia.filter(j=>j.id!=null&&j.stan==='zaplanowany').sort((a,b)=>a.data<b.data?-1:1)
  if(!mozliwe.length)return {brak:[dnia.length?F('Ten trening jest już rozliczony: '+lista(dnia)+'. Zmienić można tylko to, co przed nami.'):F(z?!typ&&!wDniu(p,z).length&&widzi(p,z)?'Na '+z+' nie ma w planie żadnego treningu.':'W planie na '+z+' nie widzę '+(typ?'treningu: '+typ:'treningu')+', który można zmienić.':'W tym i w następnym tygodniu nie widzę w planie treningu: '+typ+'.'),
    ...(z&&!widzi(p,z)?[nieWidzi(z)]:[])]}
  const razem=mozliwe.filter(j=>j.data===mozliwe[0].data)
  if(razem.length>1)return {brak:[F('W planie na '+razem[0].data+' są '+razem.length+' treningi: '+lista(razem)+'.'),U('Napisz, który mam zmienić, na przykład: „'+wzor+'”.')]}
  return {p,j:razem[0]}
}
const pon=x=>przesun(x,-((new Date(x+'T12:00:00Z').getUTCDay()+6)%7))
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
  const znak=KROCEJ.test(t)?-1:1,proc=t.match(/\bo (\d{1,2}) ?(%|proc)/),o=t.match(/\bo (\d{1,3}(?:[.,]\d)?) ?km\b/),setki=m=>Math.round(m/100)*100
  if(/\bo polowe\b/.test(t))return setki(bylo*(znak<0?.5:1.5))
  if(proc)return setki(bylo*(1+znak*Number(proc[1])/100))
  if(o)return setki(bylo+znak*Number(o[1].replace(',','.'))*1000)
  return metryZTekstu(t)
}
const usuniecie=(w,dzis)=>[...tydzienPo(w.p,w.j.data,-(w.j.metry??0),dzis),U('W historii planu zostanie po nim ślad.')]
const ZMIANY_PLANU=[
  // „Zamień wtorek z czwartkiem”, „Zamień miejscami interwały i długi bieg”. Zanim „zamień … na”, bo tam zmienia się treść, a tu tylko dni.
  ...zmianaPlanu({wzor:/\b(zamien|zamienic|zamienmy)\b(?!.*\bna\b)(.*\b(z|ze|i|oraz)\b|\W*(dni|dniami|treningi)\b)/,narzedzie:'zamien-dni',przyklad:'Zamień wtorek z czwartkiem',async policz(t,d,dzis,przyklad){
    const [a,b]=t.replace(/^.*?\bzamien\w*/,'').replace(/\b(miejscami|dniami|dni)\b/g,' ').split(/\b(?:z|ze|i|oraz)\b/).filter(x=>x.trim())
    if(!b)return brak('które dwa treningi',przyklad)
    const w=await wskazana(a,d,dzis,przyklad)
    if(!w?.j)return w
    const v=await wskazana(b,d,dzis,przyklad)
    if(!v?.j)return v
    if(v.j.id===w.j.id)return brak('który trening ma być drugi',przyklad)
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
    if(metry===bylo||KROCEJ.test(t)&&metry>bylo||DLUZEJ.test(t)&&metry<bylo)return {brak:[F('Ten trening ma dziś w planie '+km(bylo)+'.'),U(metry===bylo?'Czyli dokładnie tyle.':'Podany dystans zmieniłby go w drugą stronę, więc wolę zapytać, ile ma być.')]}
    const f=metry>bylo?await d('forma'):null
    return {...w,q:{co:'dystans',metry},pola:{bylo,metry},skutki:[...tydzienPo(w.p,w.j.data,metry-bylo,dzis),
      ...(f?.sygnaly??[]).filter(s=>['szybki wzrost kilometrów','zmęczenie wyraźnie nad formą'].includes(s.rodzaj)).map(s=>H('One już zgłasza: '+s.rodzaj+'. Dłuższy bieg to pogłębi.'))]}
  }}),
  ...zmianaPlanu({wzor:/\b(zamien|zamienic|zamienmy|podmien|podmienic|zastap|zastapic)\b.*\b(na|przez)\b|\b(zmien|zmienic)\b(?!.*\b(cel|start|rekord|haslo|imie)\w*).*\bna (wolne\b|(spokojn|lekk|luzn|regeneracyjn|dlug|interwal|rytm|podbieg|fartlek|progresj|rozbiegan)\w*|bieg\b)/,narzedzie:'zamien-trening',przyklad:'Zamień jutrzejsze interwały na spokojny bieg 8 km',async policz(t,d,dzis,przyklad){
    const [skad,...dalej]=t.split(/\b(?:na|przez)\b/),dokad=dalej.join(' '),typ=RODZAJE.find(([w])=>w.test(dokad))?.[1]??null
    const wolne=/\bwoln|\bodpoczyn/.test(dokad)
    if(!typ&&!wolne)return /\brower|\bsil|\bbasen|\bplywan|\bmobiln|\bjog|\bspacer/.test(dokad)?{brak:[U('Na zajęcia inne niż bieg zamieniaj w edytorze planu. Tej zmiany jeszcze nie przygotuję.')]}:brak('na jaki bieg zamienić',przyklad)
    const w=await wskazana(skad,d,dzis,przyklad)
    if(!w?.j)return w
    if(wolne)return {...w,narzedzie:'usun-trening',q:{co:'usun'},pola:{},skutki:usuniecie(w,dzis)}
    if(!w.p.typy.includes(typ))return {brak:[U('Takiego rodzaju biegu nie ma na liście planu.')]}
    const metry=metryZTekstu(dokad)??w.j.metry
    if(!metry)return brak('ile kilometrów ma mieć nowy bieg',przyklad)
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
    const [skad,dokad]=t.split(/\bna\b/),na=dokad?dataZTekstu(dokad,dzis):null
    if(!na)return brak('na jaki dzień',przyklad)
    const w=await wskazana(skad,d,dzis,przyklad)
    if(!w?.j)return w
    const p=await planDo(d,w.j.data,na),dni_=Math.round((Date.parse(na)-Date.parse(w.j.data))/86400000),obok=wDniu(p,na).filter(j=>j.id!==w.j.id)
    if(!dni_)return {brak:[F('Ten trening już jest w tym dniu.')]}
    if(na<dzis)return {brak:[U('Nie przesuwam treningów w przeszłość.')]}
    if(Math.abs(dni_)>31)return {brak:[U('Przesuwam najwyżej o miesiąc. Dalej lepiej zaplanować trening od nowa.')]}
    return {...w,q:{co:'przesun',dni:dni_},pola:{dni:dni_},skutki:[obok.length?F('W dniu '+na+' stoi już w planie: '+lista(obok)+'.'):widzi(p,na)?F('Dzień '+na+' jest w planie wolny.'):nieWidzi(na),...(mocny(w.j.typ)?sasiedzi(p,na,w.j.id):[])]}
  }})[0]
]

const DZIALANIA=[
  ...ZMIANY_PLANU,
  {wzor:/\b(ustaw|zmien|zapisz)\w* cel\b|\bcel tygodni/,role:['zawodnik'],cel:false,async przygotuj(t,d){
    if(!/ustaw|zmien|zapisz|chce|podnies|obniz/.test(t))return null
    const metry=metryZTekstu(t)
    if(!metry)return brak('ile kilometrów ma mieć cel','Ustaw cel tygodnia na 40 km')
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
    const [skad,dokad]=t.split(/\bna\b/)
    const z=dataZTekstu(skad,dzis)??dzis,na=dokad?dataZTekstu(dokad,dzis):null,p=await planDo(d,z,na??z)
    if(!p)return null
    if(!na)return {brak:[F('Powiedz, na jaki dzień przełożyć '+(z===dzis?'dzisiejszy trening':z===przesun(dzis,1)?'jutrzejszy trening':'trening z '+z)+'.')]}
    if(p.sam)return samSiebie(z)
    const kandydaci=wDniu(p,z).filter(j=>j.id!=null&&j.stan==='zaplanowany')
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
    const dzien=dataZTekstu(t,dzis),metry=metryZTekstu(t)
    // Nazwa: to, co stoi między słowem „start” a datą albo dystansem, w oryginalnej pisowni.
    const nazwa=tekst.replace(/^.*?\b(start|zawody|udział w|bieg na)\b:?/i,'').replace(/\b20\d{2}-\d{2}-\d{2}\b.*$|\d{1,3}([.,]\d)? ?km.*$/i,'').replace(/[,;]\s*$/,'').trim()
    if(!dzien||!metry||nazwa.length<3)return brak([!nazwa||nazwa.length<3?'nazwa':null,!dzien?'data':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj start Dycha Zimowa 2027-01-03 10 km')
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
    const metry=metryZTekstu(t),typ=typZTekstu(t,p.typy)
    if(!data||!metry)return brak([!data?'dzień':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj spokojny bieg 8 km w piątek')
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
    const metry=metryZTekstu(t),typ=typZTekstu(t,p.typy)
    if(!data||!metry)return brak([!data?'dzień':null,!metry?'dystans':null].filter(Boolean).join(', '),'Zleć spokojny bieg 8 km w piątek')
    if(!typ)return {brak:[U('Takiego rodzaju biegu nie ma na liście planu.')]}
    if(data<dzis)return {brak:[U('Nie zlecam treningów w przeszłość.')]}
    const juz=wDniu(p,data),f=await d('forma')
    const k=[juz.length?F('W dniu '+data+' zawodnik ma już w planie: '+lista(juz)+'.'):widzi(p,data)?F('Dzień '+data+' jest w planie zawodnika wolny.'):nieWidzi(data)]
    if(widzi(p,data))k.push(przyrost(p,data,metry,dzis))
    const sr=f?.profil?.metryTygodnia
    if(sr>0&&widzi(p,data))k.push(F('Średnia zawodnika z ostatnich pełnych tygodni to '+km(sr)+'.'))
    if(mocny(typ))k.push(...sasiedzi(p,data))
    for(const s of f?.sygnaly??[])if(['szybki wzrost kilometrów','zmęczenie wyraźnie nad formą'].includes(s.rodzaj))k.push(H('One zgłasza u zawodnika: '+s.rodzaj+'. Dodatkowa jednostka zwiększy obciążenie.'))
    return {narzedzie:'zlec-trening',dane:{cel,data,typ,metry,wersja:p.wersje?.trener??0},konsekwencje:k}
  }},
  {wzor:/\b(zapisz|dodaj|zanotuj)\w* notatk/,role:['trener'],cel:true,async przygotuj(t,d,{dzis,cel,tekst}){
    const tresc=tekst.replace(/^.*?notatk\S*:?\s*/i,'').trim()
    if(tresc.length<3)return brak('treść notatki','Zapisz notatkę: po interwałach pytać o łydkę')
    return {narzedzie:'notatka-o-zawodniku',dane:{cel,dzien:dzis,tekst:tresc.slice(0,500)},konsekwencje:[U('Notatka jest Twoja. Zawodnik zobaczy ją w kopii swoich danych.')]}
  }},
  {wzor:/\b(dodaj|oglos|wpisz)\w* zawody/,role:['trener'],cel:false,async przygotuj(t,d,{dzis,tekst}){
    const dzien=dataZTekstu(t,dzis),metry=metryZTekstu(t)
    const nazwa=tekst.replace(/^.*?\bzawody\b:?/i,'').replace(/\b20\d{2}-\d{2}-\d{2}\b.*$|\d{1,3}([.,]\d)? ?km.*$/i,'').replace(/[,;]\s*$/,'').trim()
    if(!dzien||!metry||nazwa.length<3)return brak([nazwa.length<3?'nazwa':null,!dzien?'data':null,!metry?'dystans':null].filter(Boolean).join(', '),'Dodaj zawody Bieg Niepodległości 2027-11-11 10 km')
    if(dzien<dzis)return {brak:[U('Ta data już minęła.')]}
    return {narzedzie:'dodaj-zawody',dane:{nazwa:nazwa.slice(0,120),dzien,metry},konsekwencje:[F('Zawody zobaczą wszyscy Twoi zawodnicy w kalendarzu zawodów. Do terminu zostało '+dni(dzis,dzien)+' dni.')]}
  }},
  {wzor:/\b(dodaj|utworz|zaplanuj)\w* zajeci/,role:['wlasciciel','pracownik'],cel:false,async przygotuj(t,d,{tekst}){
    const s=await d('stanowiska'),g=await d('grafik')
    if(!s?.miejsca?.length)return null
    const godzina=t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/),limit=t.match(/\b(?:limit|miejsc\w*)\D{0,4}(\d{1,3})\b|\b(\d{1,3}) (?:miejsc|osob)/)
    const nazwa=tekst.replace(/^.*?\bzajęcia\b:?/i,'').replace(/\b(o|na)\s+\d{1,2}[:.]\d{2}.*$|,.*$/i,'').trim()
    if(!godzina||!limit||nazwa.length<3)return brak([nazwa.length<3?'nazwa':null,!godzina?'godzina':null,!limit?'liczba miejsc':null].filter(Boolean).join(', '),'Dodaj zajęcia Joga o 18:30, 10 miejsc')
    // Sala: nazwana w zdaniu albo jedyna. Przy kilku salach bez nazwy Wiesław pyta.
    const sala=s.miejsca.find(m=>plaski(tekst).includes(plaski(m.nazwa)))??(s.miejsca.length===1?s.miejsca[0]:null)
    if(!sala)return {brak:[U('Studio ma kilka sal: '+s.miejsca.map(m=>m.nazwa).join(', ')+'. Dopisz, w której mają być zajęcia.')]}
    const hh=godzina[1].padStart(2,'0')+':'+godzina[2],obok=(g?.zajecia??[]).filter(z=>z.godzina===hh&&z.miejsce===sala.id)
    return {narzedzie:'nowe-zajecia',dane:{nazwa:nazwa.slice(0,60),godzina:hh,limit:Number(limit[1]??limit[2]),miejsce:sala.id},
      konsekwencje:[obok.length?H('O '+hh+' w tej sali są już zajęcia: '+[...new Set(obok.map(z=>z.nazwa))].join(', ')+'.'):F('O '+hh+' w sali '+sala.nazwa+' nie ma dziś innych zajęć.'),
        U('Zajęcia powstaną bez terminów. Dni wybiera się potem w cotygodniowym cyklu.')]}
  }},
  // Rezerwacja w studiu. Serwer wskazuje wolne miejsce, Wiesław tylko je proponuje.
  {wzor:/\b(zarezerwuj|rezerwuj|zapisz mnie|zapisz sie|umow mnie)\b/,role:['zawodnik'],cel:false,async przygotuj(t,d,{tekst,dzis}){
    const m=MASZYNY.find(([w])=>w.test(t)),dzien=dataZTekstu(t,dzis),g=t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/)??t.match(/\b(?:o|na|od) ([01]?\d|2[0-3])()\b(?! ?min)/)
    if(m){
      if(!dzien||!g)return brak('dnia i godziny','Zarezerwuj '+m[2]+' jutro o 18:00')
      const minuty=Number(t.match(/\b(\d{2,3}) ?min/)?.[1]??30),od=g[1].padStart(2,'0')+':'+(g[2]||'00')
      const w=await d('studio',{temat:'miejsce',rodzaj:m[1],dzien,od,minuty}),p=w?.propozycja
      if(!w)return null
      if(!p)return {brak:[U('Na ten termin nie widzę wolnego stanowiska: '+m[2]+', '+dzien+' o '+od+'. W zakładce Stanowiska możesz poprosić o wiadomość, gdy się zwolni.')]}
      return {narzedzie:'rezerwuj-stanowisko',dane:{stanowisko:p.stanowisko,nazwa:p.nazwa,dzien:p.dzien,od:p.od,minuty:p.minuty},konsekwencje:[F('Stanowisko jest teraz wolne. Rezerwacja powstanie dopiero po Twojej zgodzie, jeśli nikt Cię nie wyprzedzi.')]}
    }
    if(/\b(start|zawod|bieg|maraton)/.test(t)&&!/zajec|studi/.test(t))return null
    const nazwa=tekst.replace(/^.*?\b(na|zajęcia)\b/i,'').replace(/[.!?,]/g,' ').trim().slice(0,60),w=await d('studio',{temat:'termin',nazwa,...(dzien?{dzien}:{})}),p=w?.propozycja
    if(!w)return null
    if(!p)return {brak:[U('Nie widzę wolnego miejsca na takie zajęcia. Podaj nazwę z grafiku albo dzień, na przykład: „Zapisz mnie na zajęcia w środę”.')]}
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
