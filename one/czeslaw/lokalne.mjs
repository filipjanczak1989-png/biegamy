// Odpowiedzi lokalne: pytania, na które wystarczają dane i reguły. Bez modelu, bez zgody na AI, bez sieci. Każde zdanie powstaje
// z pola, które przyszło z serwera sesją pytającego. Czego w danych nie ma, tego Wiesław nie mówi: zwraca null i silnik idzie dalej.
export const plaski=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km'
// Setne tylko tam, gdzie wynik je ma: 1:44:59,12.
export const czas=t=>{const setne=Math.round(t*100),s=Math.floor(setne/100),h=Math.floor(s/3600),m=Math.floor(s%3600/60),dwa=n=>String(n).padStart(2,'0'),r=s%60,u=setne%100?','+dwa(setne%100):'';return (h?h+':'+dwa(m)+':'+dwa(r):m+':'+dwa(r))+u}
export const dni=(od,doDnia)=>Math.round((Date.parse(doDnia)-Date.parse(od))/86400000)
const kilka=n=>n%10>=2&&n%10<=4&&(n%100<12||n%100>14)
const osob=n=>n===1?'1 osoba':n+(kilka(n)?' osoby':' osób')
export const robi=(n,jedna,wiele)=>kilka(n)?wiele:jedna
const wymien=(l,ile=5)=>l.slice(0,ile).join(', ')+(l.length>ile?' i jeszcze '+(l.length-ile):'')

export const przesun=(dzien,n)=>new Date(Date.parse(dzien+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const dystans=m=>m>=1000?km(m):m+' m'
// Jeden wpis z dziennika słowami: rodzaj, dystans, czas i tempo.
export const opisWpisu=t=>(t.rodzaj??({bieg:'bieg',rower:'rower'}[t.grupa]??'trening'))+(t.metry?', '+km(t.metry):'')+(t.czas?', '+czas(t.czas):'')+(t.grupa==='bieg'&&t.metry&&t.czas?', '+czas(Math.round((t.ruch>0?t.ruch:t.czas)*1000/t.metry))+'/km':'')
const zadanie=j=>j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')
export const naDzien=(p,d)=>p.jednostki.filter(j=>j.data===d&&j.stan!=='odpoczynek')
// Odcinki jednym zdaniem, tak jak powiedziałby je trener na stadionie. Liczby są z planu, Wiesław ich nie układa.
const CO={Rozgrzewka:'rozgrzewki',Schłodzenie:'schłodzenia',Bieg:'biegu',Interwał:'',Podbieg:'podbiegu',Progresja:'progresji',Fartlek:'fartleku'}
const wTempie=w=>w.tempo?czas(w.tempo)+(w.tempoDo?' do '+czas(w.tempoDo):'')+'/km':''
function przebieg(odcinki){
  const l=Array.isArray(odcinki)?odcinki:[]
  if(l.length===1&&(l[0].powtorzenia??1)===1)return l[0].tempo?' Tempo: '+wTempie(l[0])+'.':''
  const zdania=l.map(w=>{
    const n=w.powtorzenia??1,ile=w.sekundy?(w.sekundy%60?w.sekundy+' s':w.sekundy/60+' min'):dystans(w.metry??0),pauza=w.truchtSek?w.truchtSek+' s truchtu':w.postojSek?w.postojSek+' s postoju':w.przerwa?dystans(w.przerwa)+' truchtu':''
    return [n>1?n+' × '+ile:ile,CO[w.rodzaj]??'',w.tempo?'po '+wTempie(w):'',n>1&&pauza?'(między nimi '+pauza+')':''].filter(Boolean).join(' ')
  })
  if(!zdania.length)return ''
  if(zdania.length===1)return ' To '+zdania[0]+'.'
  return ' Najpierw '+zdania[0]+', '+zdania.slice(1,-1).map(z=>'potem '+z+', ').join('')+'na koniec '+zdania.at(-1)+'.'
}
// Słowa dopisane do treningu idą osobnym polem. Napisał je człowiek do człowieka, więc nie trafiają do pamięci rozmowy ani na lustro czy recepcję.
const notatka=l=>l.filter(j=>j.opis).map(j=>({od:j.autor==='trener'?'trener':'ty',tekst:j.opis}))[0]??null
export const wDniu=(p,d,kiedy,potem='')=>{
  const l=naDzien(p,d),zrobione=l.length>0&&l.every(j=>j.stan==='wykonany')
  if(!l.length)return kiedy+' nie masz treningu w planie.'
  // Pięć z ośmiu kilometrów to nie jest zrobiony plan. Próg 70% jest ten sam co na ekranach (CZESC w rodzaje.mjs).
  const czesc=j=>j.metry>0&&j.wykonano?.metry>0&&j.wykonano.metry<=.7*j.metry
  if(zrobione&&l.some(czesc))return kiedy+' z planu: '+l.map(j=>zadanie(j)+(czesc(j)?', zrobione częściowo, '+km(j.wykonano.metry):', zrobione')).join('; ')+'.'+potem
  if(zrobione)return kiedy+' plan jest już zrobiony: '+l.map(zadanie).join(', ')+'.'+potem
  const n=notatka(l)
  return {tresc:kiedy+' w planie: '+l.map(zadanie).join(', ')+'.'+l.map(j=>przebieg(j.odcinki)).join('')+potem,...(n?{notatka:n}:{})}
}
// Po co jest taki trening. To ogólna zasada trenerska, a nie wniosek z danych, dlatego odpowiedź nie ma podpisu „z Twoich danych”.
const PO_CO=[
  [/interwal/,'Interwały','Interwały to mocne odcinki przedzielone truchtem. Podnoszą wydolność. Najważniejsze, żeby ostatni odcinek był tak samo szybki jak pierwszy.'],
  [/rytm/,'Rytmy','Rytmy to krótkie, szybkie odcinki z długim odpoczynkiem. Uczą biec szybko i luźno, a męczą mniej niż interwały. Jeśli zaciskasz zęby, jest za szybko.'],
  [/bieg\w* ciagl|tempow/,'Bieg ciągły','Bieg ciągły uczy trzymać mocne, równe tempo przez dłuższy czas. Ma być wymagająco, ale pod kontrolą: kilka słów powiesz, całego zdania już nie.'],
  [/dlug\w* bieg|wybiegani/,'Długi bieg','Długi bieg uczy organizm pracować długo i oszczędnie. Zacznij spokojniej, niż masz ochotę, i pamiętaj o piciu.'],
  [/progres(j|ywn)/,'Progresja','Progresja zaczyna się spokojnie i przyspiesza do końca. Uczy rozkładać siły i biec mocniej, kiedy nogi są już zmęczone.'],
  [/podbieg/,'Podbiegi','Podbiegi budują siłę nóg bez siłowni. Pod górę mocno i wysoko na nogach, w dół truchtem.'],
  [/fartlek/,'Fartlek','Fartlek to zabawa tempem: raz szybciej, raz wolniej. Uczy zmieniać rytm w trakcie biegu.'],
  [/regenerac/,'Regeneracja','Regeneracja to najlżejszy bieg w tygodniu. Ma rozruszać nogi, a nie zbudować formę.'],
  [/spokojn|rozbiegani/,'Spokojny bieg','Spokojny bieg buduje wytrzymałość i daje nogom odpocząć po mocnych dniach. Ma być tak lekko, żeby dało się rozmawiać pełnymi zdaniami.']
]
// Dziennik nazywa trzy rodzaje krócej niż plan (rodzaje.mjs). Ten plik czyta też World w przeglądarce, więc nie sięga po inne moduły.
const W_DZIENNIKU={'Spokojny bieg':'Spokojny','Długi bieg':'Długi','Bieg ciągły':'Tempo'}
const DNI_TYGODNIA=[[/niedziel/,'W niedzielę'],[/poniedzial/,'W poniedziałek'],[/wtor/,'We wtorek'],[/srod/,'W środę'],[/czwart/,'W czwartek'],[/piat(?=ek|ku|ki|kow)/,'W piątek'],[/sobot/,'W sobotę']]
const NAZWY_DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota']
const PRZYSZLY=/przyszl|nastepn|kolejn/,MINIONY=/\b(byl|mial|zrobil|pobieg|biegal|biegl|wykonal|trenowal|poszl|poszedl|minion|ubiegl|zeszl)/
const TYDZIEN_DALEJ=/(przyszl|nastepn|kolejn)\w* (tydzien|tygodni)/,PLAN_TYGODNIA=/\b(plan|co mam?).*\b(tydzien|tygodni)|\b(tydzien|tygodni)\w* .*\bplan/
const MIESIACE=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','wrzesnia','pazdziernika','listopada','grudnia']
const DATA=new RegExp('\\b(\\d{1,2})\\.? ('+MIESIACE.join('|')+')')
const DZIEN_W_PYTANIU='jutr|poniedzial|wtor|srod|czwart|piat(?=ek|ku|ki|kow)|sobot|niedziel|'+DATA.source
// „31 grudnia” bez roku to najbliższa taka data.
export function dataSlowami(t,dzis){
  const [,dd,mm]=t.match(DATA)??[]
  if(!dd)return null
  const koniec='-'+String(MIESIACE.indexOf(mm)+1).padStart(2,'0')+'-'+dd.padStart(2,'0')
  return [-1,0,1].map(o=>+dzis.slice(0,4)+o+koniec).filter(d=>new Date(d+'T12:00:00Z').toJSON()?.slice(0,10)===d).sort((a,b)=>Math.abs(dni(dzis,a))-Math.abs(dni(dzis,b)))[0]??null
}
// Dzień, o który pyta człowiek. Nazwa dnia znaczy najbliższy taki dzień, chyba że pytanie jest o coś, co już było.
export function dzienPytania(p,t){
  if(/pojutrz/.test(t))return [przesun(p.dzis,2),'Pojutrze']
  if(/jutr/.test(t))return [przesun(p.dzis,1),'Jutro']
  const data=dataSlowami(t,p.dzis),nr=DNI_TYGODNIA.findIndex(([w])=>w.test(t))
  if(data)return [data,data]
  if(nr<0)return null
  const za=(nr-new Date(p.dzis+'T12:00:00Z').getUTCDay()+7)%7,d=przesun(p.dzis,za)
  return [za&&MINIONY.test(t)?przesun(d,-7):PRZYSZLY.test(t)&&p.do&&d<=p.do?przesun(d,7):d,DNI_TYGODNIA[nr][1]]
}
// Wiesław widzi ten tydzień, a po następny silnik sięga dopiero, gdy pytanie wychodzi poza niedzielę.
export function poNiedzieli(tekst,p){
  if(!p?.do)return false
  const t=plaski(tekst),d=dzienPytania(p,t)
  return TYDZIEN_DALEJ.test(t)||/weekend/.test(t)&&PRZYSZLY.test(t)||(d?d[0]>p.do:p.dzis===p.do)
}
export const tydzienZ=(k,d)=>[k['plan-tygodnia'],k['plan-dalej']].find(p=>p&&(!p.od||d>=p.od&&d<=p.do))??null
// Cały tydzień dzień po dniu. W bieżącym tylko to, co jeszcze przed nami.
export function planTygodnia(p,od,poczatek,pusto){
  const l=p.jednostki.filter(j=>j.data>=od&&!['odpoczynek','wykonany','niewykonany'].includes(j.stan)),metry=l.reduce((n,j)=>n+(j.metry??0),0)
  if(!l.length)return pusto
  return [poczatek+':',...l.map(j=>NAZWY_DNI[new Date(j.data+'T12:00:00Z').getUTCDay()]+': '+zadanie(j)),...(metry?['Razem '+km(metry)+'.']:[])].join('\n')
}
const PYTANIE_O_SENS=/po co\b|co to (jest|sa|za)|czym (jest|sa)|co (oznacza|znaczy)|na czym polega|jak (biegac|biega sie|pobiec|zrobic|wykonac)|co (mi )?(to )?daj/
// Skróty z ekranu formy i miejsca w One. Tak samo jak wyżej: ogólne wyjaśnienie, nie dane osoby.
const CO_TO=[
  [/\btsb\b|swiezosc/,'TSB, czyli świeżość, to forma minus zmęczenie. Na plusie nogi są wypoczęte, mocno na minusie trwa ciężki okres.'],
  [/\bctl\b|\bforma\b/,'Forma (CTL) to średnie obciążenie z mniej więcej sześciu tygodni. Rośnie powoli i tylko od regularnego treningu.'],
  [/\batl\b|zmeczeni/,'Zmęczenie (ATL) to średnie obciążenie z mniej więcej tygodnia. Po mocnych dniach jest wyżej niż forma.'],
  [/obciazeni/,'Obciążenie to minuty treningu razy waga jego rodzaju. Godzina interwałów waży więcej niż godzina spokojnego biegu.'],
  [/rozgrzewk/,'Rozgrzewka to kilka albo kilkanaście minut truchtu przed mocniejszą częścią. Rozgrzewa mięśnie i mówi, jak się dziś biegnie. Im szybszy trening, tym jest dłuższa.'],
  [/schlodzeni/,'Schłodzenie to kilka minut spokojnego truchtu po mocnej części. Tętno i oddech wracają powoli, a nie z minuty na minutę.'],
  [/\baren/,'Arena to wspólny bieg na 800 m w jednym pokoju, od jednego startu. Kod pokoju podaje trener albo studio. To zabawa: metry stamtąd nie trafiają do dziennika.'],
  [/ulic|miast\w* dobra/,'Miasto Dobra to wspólna ulica, która rośnie od prawdziwych kilometrów. Dokładają się tylko ci, którzy wyrazili zgodę. Znajdziesz je na ekranie „Mój tydzień”.'],
  [/\bworld\b|jezior|swietlik/,'Jezioro Świetlik to wirtualna trasa do biegania na ekranie. Metry stamtąd są tylko zabawą i nie trafiają do dziennika.']
]
const zasada=z=>({tresc:z[2]+' Szczegóły ustala trener.',zrodlo:'brak'})
// Pytanie o nazwany rodzaj treningu („Co to są interwały?”) nie potrzebuje danych osoby, więc silnik sprawdza je przed analizą.
export function zasadaTreningu(tekst){
  const t=plaski(tekst)
  if(!PYTANIE_O_SENS.test(t))return null
  const z=PO_CO.find(([w])=>w.test(t)),s=z?null:CO_TO.find(([w])=>w.test(t))
  return z?zasada(z):s?{tresc:s[1],zrodlo:'brak'}:null
}
// „Kiedy mam interwały?”, „Kiedy mam wolne?”: najbliższy taki dzień z tego i z następnego tygodnia.
const RODZAJE_PLANU=[...PO_CO.map(([w,typ])=>[w,typ]),[/\bsil[aeyi]?\b|\bsilow|\bsile\b/,'Trening siłowy'],[/mobilnos|rozciag/,'Mobilność']]
export async function kiedyTrening(tekst,daj){
  const t=plaski(tekst)
  if(!/\bkiedy\b|\bnajblizsz|\bnastepn\w* (trening|bieg|interwal|rytm|dlug|podbieg|siln?\w*)|\b(jaki|ktory) dzien/.test(t)||MINIONY.test(t)||/\bstart|\bzawod|maraton|\bdych|\bpiatke|\d ?km|zajec|studi|stanowisk|biezni|miejsc|\bostatni/.test(t))return null
  const wolne=/\bwoln(e|y|ego)\b|odpoczy|odpoczn/.test(t),rodzaj=RODZAJE_PLANU.find(([w])=>w.test(t))?.[1]
  if(!wolne&&!rodzaj&&!/trening|biegn|\bbieg\b/.test(t))return null
  const p=await daj('plan-tygodnia')
  if(!p?.do)return null
  const q=await daj('plan-dalej'),koniec=q?.do??p.do,l=[...p.jednostki,...(q?.jednostki??[])],wDzien=d=>l.filter(j=>j.data===d&&j.stan!=='odpoczynek')
  // Po korekcie dystansu dzisiejsza jednostka może zostać dopasowana do wpisu.
  // Pytanie o plan dotyczy także jej. „Następny” dotyczy tylko tego, co przed nami.
  if(rodzaj&&!wolne&&!daj.trener&&/\bkiedy (ja )?mam\b/.test(t)&&!/\b(nastepn|kolejn|najbliz|przysz|jutr|za tydzien)/.test(t)){
    const dzis=wDzien(p.dzis).filter(j=>j.typ===rodzaj)
    if(dzis.length===1&&dzis[0].stan==='wykonany'){
      const j=dzis[0],wynik=j.wykonano?.metry?' W dzienniku: '+km(j.wykonano.metry)+'.':''
      const nastepny=l.find(k=>k.typ===rodzaj&&k.data>p.dzis&&k.stan==='zaplanowany')
      return {tresc:'Dziś w planie: '+zadanie(j)+'. Trening oznaczony jako wykonany.'+wynik+
        (nastepny?' Następny termin: '+nastepny.data+' · '+zadanie(nastepny)+'.':''),zrodlo:'lokalna'}
    }
  }
  for(let d=p.dzis;d<=koniec;d=przesun(d,1)){
    const kiedy=d===p.dzis?'Dziś':d===przesun(p.dzis,1)?'Jutro':DNI_TYGODNIA[new Date(d+'T12:00:00Z').getUTCDay()][1]+' '+d,j=wDzien(d)
    if(wolne&&!j.length)return {tresc:'Najbliższy dzień bez treningu: '+(d===p.dzis?'dziś':d===przesun(p.dzis,1)?'jutro':NAZWY_DNI[new Date(d+'T12:00:00Z').getUTCDay()]+', '+d)+'.',zrodlo:'lokalna'}
    const x=wolne?null:j.find(j=>j.stan!=='wykonany'&&j.stan!=='niewykonany'&&(!rodzaj||j.typ===rodzaj))
    if(x){
      const n=notatka([x])
      return {tresc:kiedy+': '+zadanie(x)+'.'+przebieg(x.odcinki),zrodlo:'lokalna',...(n&&!daj.trener?{notatka:n}:{})}
    }
  }
  const brak=wolne?'Do '+koniec+' masz w planie coś na każdy dzień. O dodatkowy odpoczynek zapytaj trenera.':'Do '+koniec+' nie widzę w planie'+(rodzaj?': '+rodzaj:' treningu')+'.'
  return {tresc:daj.trener?wTrzeciej(brak):brak,zrodlo:'lokalna'}
}
const planDnia=k=>{
  const p=k['plan-tygodnia']
  if(!p)return null
  const jutro=przesun(p.dzis,1),dalej=naDzien(p,p.dzis).length?naDzien(tydzienZ(k,jutro)??p,jutro):[]
  return wDniu(p,p.dzis,'Dziś',dalej.length?' Jutro: '+dalej.map(zadanie).join(', ')+'.':'')
}
// Trzecie pole reguły to jej nazwa. Korzysta z niej Z_MIEJSCA niżej.
// Plan, starty, rekordy i dziennik: tak samo pyta zawodnik o siebie i trener o jednego zawodnika.
const O_TRENINGU=[
  [/dzis|dzisiaj|^\W*co (teraz|dalej)\b/,planDnia,'plan'],
  [TYDZIEN_DALEJ,k=>{
    const p=k['plan-dalej']
    return p?planTygodnia(p,p.od,'Plan od '+p.od+' do '+p.do,'Na tydzień od '+p.od+' nie masz jeszcze planu.'):null
  }],
  [PLAN_TYGODNIA,(k,t)=>{
    const p=k['plan-tygodnia']
    return p?.do&&!MINIONY.test(t)&&!/\bile\b/.test(t)?planTygodnia(p,p.dzis,'Do '+p.do+' w planie','Do '+p.do+' nie masz już nic w planie.'):null
  }],
  [/weekend/,(k,t)=>{
    const p=PRZYSZLY.test(t)?k['plan-dalej']:k['plan-tygodnia']
    return p?.do&&!MINIONY.test(t)?planTygodnia(p,przesun(p.do,-1),'W weekend w planie','W weekend nie masz już nic w planie.'):null
  }],
  [/tydzien|tygodni|kilometr|przebieg|jak (mi )?(idzie|leci)/,(k,t0)=>{
    const t=k['ostatnie-treningi'],c=k['cel-tygodnia']
    // „Ile wczoraj?” i „Ile jutro?” to pytania o dzień, a nie o tydzień. Biorą je reguły niżej.
    if(!t?.tydzienOd||/wczoraj|jutr|porownaj|\b(?:zeszl|poprzedn|ubiegl|minion|tamt)\w* (?:tydz|tygodn)|kilometr\?*$/.test(t0)&&!/\bile\b/.test(t0))return null
    const b=t.bieg,zdanie=b.ile?'W tygodniu od '+t.tydzienOd+' masz '+b.ile+' '+(b.ile===1?'bieg':b.ile<5?'biegi':'biegów')+', razem '+km(b.metry??0)+'.':'W tygodniu od '+t.tydzienOd+' nie masz jeszcze biegu w dzienniku.'
    return c?.metry?zdanie+' Twój cel tygodnia to '+km(c.metry)+'.':zdanie
  }],
  [/start|zawod|kiedy.*(maraton|\bdych|\bpiatke)/,(k,t)=>{
    const s=k['starty']
    if(!s)return null
    const l=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1),ile=/polmaraton/.test(t)?21097:/maraton/.test(t)?42195:/\bdych/.test(t)?10000:/\bpiatke/.test(t)?5000:null
    const przed=ile?l.find(x=>Math.abs(x.metry-ile)<=ile*.03):l[0]
    if(ile&&!przed)return 'Nie masz przed sobą zapisanego startu na tym dystansie.'+(l[0]?' Najbliższy jest '+l[0].nazwa+', '+l[0].dzien+', '+km(l[0].metry)+'.':'')
    return przed?(ile?'Start na tym dystansie: ':'Najbliższy start: ')+przed.nazwa+', '+przed.dzien+', '+km(przed.metry)+'. Zostało '+dni(s.dzis,przed.dzien)+' dni.':'Nie masz zapisanego startu przed sobą.'
  }],
  [/rekord|zyciow/,k=>{
    const r=k['rekordy']
    if(!r)return null
    return r.rekordy.length?'Twoje rekordy: '+r.rekordy.map(x=>x.dystans+' '+czas(x.czas)).join(', ')+'.':'Nie masz jeszcze wpisanego rekordu.'
  },'rekordy'],
  [/ostatni|wczoraj|poprzedni/,(k,tekst)=>{
    // Brak odczytu (serwer odmówił) to co innego niż pusty dziennik: o pierwszym Wiesław milczy, o drugim mówi wprost.
    const l=k['ostatnie-treningi']?.treningi
    if(!Array.isArray(l))return null
    const typ=/ostatni|poprzedni/.test(tekst)&&PO_CO.find(([w])=>w.test(tekst))?.[1],w=typ&&(W_DZIENNIKU[typ]??typ),t=w?l.find(x=>x.rodzaj===w):l[0]
    if(w&&!t)return 'Wśród '+l.length+' ostatnich wpisów w dzienniku nie ma treningu: '+typ+'.'
    return t?(w?'Ostatni taki trening w dzienniku: ':'Ostatni wpis w dzienniku: ')+t.dzien+', '+opisWpisu(t)+'.':'W dzienniku nie masz jeszcze żadnego treningu.'
  },'ostatni'],
]
const O_DNIU=[
  // O dniu, którego planu nie widzi, Wiesław mówi wprost.
  [new RegExp(DZIEN_W_PYTANIU),(k,t)=>{
    const p=k['plan-tygodnia']
    if(!p)return null
    const [d,kiedy]=dzienPytania(p,t),z=tydzienZ(k,d)
    if(!z)return 'Widzę plan od '+p.od+' do '+(k['plan-dalej']??p).do+'. O '+d+' powie Ci kalendarz w Planie i wykonaniu.'
    return wDniu(z,d,z!==p&&kiedy!==d&&!/utr/.test(kiedy)?kiedy+' '+d:kiedy)
  }],
  // Pytanie o trening bez podanego dnia dotyczy dzisiejszego.
  [/trening|trenuj|plan|biec\b|biegne|pobiec|tempo\b|tempie|jak (mam )?(to|go) (zrobic|wykonac)/,planDnia]
]
// Pogoda, o której mówi człowiek. Prognozy One nie zna, więc to rady trenera, a nie zapowiedź. Najpierw to, przy czym się nie biega.
// [wzór, zawodnik o sobie, trener o swoich ludziach]
const POGODA=[
  [/\bburz\w*|\bpiorun\w*/,'Przy burzy nie wychodź na trening. Przełóż go o kilka godzin albo na inny dzień.','Przy burzy nikogo nie wysyłaj na trening. Przełóż go o kilka godzin albo na inny dzień.'],
  [/\bgololedz\w*|\bslisk\w*|\boblodz\w*|\blod(em|zie)?\b/,'Po lodzie nie biegaj, nawet ostrożnie. Lepsza bieżnia, marsz po odśnieżonym albo inny dzień.','Na lodzie nie ma treningu, nawet ostrożnego. Daj bieżnię, marsz po odśnieżonym albo inny dzień.'],
  [/\bwichur\w*/,'W wichurę nie biegaj, zwłaszcza w lesie. Trening poczeka.','W wichurę odwołaj bieg, zwłaszcza w lesie. Trening poczeka.'],
  [/\bupal\w*|\bskwar\w*/,'W upale biegnij rano albo wieczorem, wolniej niż zwykle i z wodą. Mocne odcinki zostaw na chłodniejszy dzień. Gdy zrobi Ci się słabo, przerwij i poszukaj cienia.','W upale daj bieg na rano albo na wieczór, w wolniejszym tempie, i przypomnij o wodzie. Mocne odcinki zostaw na chłodniejszy dzień. Kto poczuje się słabo, przerywa i szuka cienia.'],
  [/\bsmog\w*/,'Przy smogu mocny trening zrób pod dachem albo przełóż. Spokojny bieg skróć.','Przy smogu mocny trening daj pod dach albo przełóż. Spokojny bieg skróć.'],
  [/\bmroz\w*|\bsniezyc\w*|\bsnieg\w*/,'Mróz i śnieg nie przeszkadzają w spokojnym biegu: czapka, rękawiczki, wolny początek i krok krótszy niż zwykle. Przy dużym mrozie skróć trening. Szybkie odcinki przełóż, jeśli podłoże nie trzyma.','Mróz i śnieg nie przeszkadzają w spokojnym biegu: czapka, rękawiczki, wolny początek. Przy dużym mrozie skróć trening. Szybkie odcinki przełóż, jeśli podłoże nie trzyma.'],
  [/\bwiatr\w*|\bwieje\b/,'W wietrze pilnuj wysiłku, a nie tempa. Zacznij pod wiatr, wrócisz z wiatrem w plecy.','W wietrze zadaj wysiłek, a nie tempo. Niech zaczną pod wiatr, wrócą z wiatrem w plecy.'],
  [/\bdeszcz\w*|\bpada(c)?\b|\bleje\b|\blalo\b|\bulew\w*/,'Deszcz biegu nie odwołuje. Czapka z daszkiem, cienka kurtka i suche rzeczy zaraz po powrocie. Przełóż tylko przy burzy albo gołoledzi.','Deszcz treningu nie odwołuje. Przypomnij o suchych rzeczach zaraz po powrocie. Przełóż tylko przy burzy albo gołoledzi.']
]
const PYTA_O_POGODE=/^(?=.*\b(burz|piorun|gololedz|slisk|oblodz|lod(em|zie)?\b|upal|skwar|smog|mroz|sniez|snieg|wichur|wiatr|wieje|deszcz|pada|leje|lalo|ulew)\w*)(?=.*\b(co|czy|jak|gdy|jesli|jezeli|biega\w*|biec|isc|wyjsc|trening\w*|bieg\w*|przeloz\w*|robic)\b)(?!.*\b(world|swietlik|wczoraj|dziennik\w*|zapis\w*)\b)/
export function pogodaDoBiegu(tekst,osobowosc){
  const t=plaski(tekst),r=PYTA_O_POGODE.test(t)&&POGODA.find(([w])=>w.test(t))
  return r?{tresc:r[osobowosc==='trener'?2:1]+(/\bprzeloz|\bprzesun|\bprzenies|\bodwola/.test(t)?' Dzień zmienisz jednym zdaniem: „Przesuń jutrzejszy trening na sobotę”.':''),zrodlo:'brak'}:null
}
const ASYSTENT=[
  [/\bkto\b.*(trenuj|biega|biegn|czeka|wymaga|startuj)|\bzespol|podopieczn/,()=>({tresc:'Widzę tu tylko Twoje treningi. O zespole rozmawiam z trenerem.',zrodlo:'brak'})],
  [/\b(zmien|usun|skasuj|zamien|odwolaj|skroc|wydluz)\w*\b.*(trening|bieg|plan|dzis|jutr)/,()=>({tresc:'Umiem przesunąć trening, zamienić dwa dni, skrócić, wydłużyć albo usunąć, na przykład: „Przesuń jutrzejszy trening na sobotę” albo „Skróć jutrzejszy bieg do 8 km”. Powiedz, który i co ma się zmienić. Trening od trenera zmienia trener.',zrodlo:'brak'})],
  [/(napisz|wyslij|wiadomosc)\w*\b.*trener/,()=>({tresc:'Do trenera piszesz w „Wiadomości”. Mogę podpowiedzieć o co: zapytaj „O czym porozmawiać z trenerem?”.',zrodlo:'brak'})],
  [/\bulic|miast\w* dobra/,()=>({tresc:'Ile ma ulica i ile jest w niej Twoich kilometrów, zobaczysz w „Miasto Dobra” na ekranie „Mój tydzień”.',zrodlo:'brak'})],
  // „Po co mi ten trening?” dotyczy dzisiejszego. Pytanie o rzecz, której Wiesław nie zna, tu nie trafia.
  [PYTANIE_O_SENS,(k,t)=>{
    const p=k['plan-tygodnia'],z=p&&/po co|co .*daj|trening|\bbieg|\b(to|tego|tym|ten|dzis\w*)\b\W*$|jak (mam )?(to|go|ten)\b/.test(t)&&!/co to (jest|sa|za)|czym (jest|sa)/.test(t)&&PO_CO.find(([,typ])=>naDzien(p,p.dzis).some(j=>j.typ===typ))
    return z?zasada(z):null
  }],
  ...O_TRENINGU,
  [/zajec|studi|rezerwac|lustr|biezni|stanowisk|woln\w* miejsc/,k=>{
    const c=k['moj-kalendarz']
    if(!c)return null
    const l=c.wpisy.filter(w=>['zajecia','stanowisko'].includes(w.co)&&w.dzien>=c.dzis&&w.stan!=='obecny')
    return l.length?'W tym tygodniu w studiu: '+l.map(w=>w.nazwa+', '+(w.dzien===c.dzis?'dziś':w.dzien===przesun(c.dzis,1)?'jutro':w.dzien)+(w.godzina?' o '+w.godzina:'')+(w.organizacja?', '+w.organizacja:'')+(w.stan==='w kolejce'?' (czekasz na miejsce)':'')).join('. ')+'.'
      :'W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu.'
  }],
  ...O_DNIU
]
const zSygnalem=(k,wzor,kto,nikt)=>{
  const l=k['poranny-przeglad']?.uwaga.filter(a=>a.sygnaly.some(x=>wzor.test(x)))
  return l?l.length?kto+': '+wymien(l.map(a=>a.nazwa),8)+'.':nikt:null
}
// Kogo planu nie widać, ten nie odpoczywa i nie ma wolnego. Zawsze mówimy, ilu osób odpowiedź nie obejmuje.
const pozaWidokiem=p=>p.bezWgladu?' Bez pełnej zgody, więc poza moim widokiem: '+osob(p.bezWgladu)+'.':''
const nikogo=(p,tekst)=>p.osob&&p.bezWgladu===p.osob?'Nie widzę teraz niczyjego planu.':tekst
const TRENER=[
  [/czeka|odpowied|wiadomo|odpis/,k=>{
    const z=k['zalegle-odpowiedzi']
    if(!z)return null
    return z.osoby.length?'Na odpowiedź '+robi(z.osoby.length,'czeka','czekają')+' '+osob(z.osoby.length)+': '+wymien(z.osoby.map(a=>a.nazwa))+'.':'Nikt nie czeka na Twoją odpowiedź.'
  }],
  [/uwag|sygnal|wymaga|problem|od czego|od kogo|najpilniej|(slychac|nowego|jak) .*(zespol|zawodni)/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.uwaga.length?'Uwagi '+robi(p.uwaga.length,'wymaga','wymagają')+' '+osob(p.uwaga.length)+': '+wymien(p.uwaga.map(a=>a.nazwa+' ('+a.sygnaly.join(', ')+')'),4)+'.':'Nikt z zespołu nie wymaga dziś uwagi.'
  },'uwaga'],
  [/wczoraj/,k=>{
    const p=k['poranny-przeglad'],l=p?.planWczoraj
    if(!l)return null
    const z=s=>l.filter(a=>a.stan===s).map(a=>a.nazwa+' ('+a.typ+')'),nie=z('niewykonany'),brak=z('brak danych')
    return (l.length?'Wczoraj z planu wykonane '+z('wykonany').length+' z '+l.length+'.'+(nie.length?' Niewykonane: '+wymien(nie,8)+'.':'')+(brak.length?' Bez rozliczenia: '+wymien(brak,8)+'.':''):nikogo(p,'Wczoraj nikt nie miał treningu w planie.'))+pozaWidokiem(p)
  }],
  [/opuscil|opuszcz|niewykonan|zaniedb|nie (zrobil|wykonal|zrealizowal)/,k=>zSygnalem(k,/^niewykonane/,'Niewykonane treningi z ostatnich dwóch tygodni','Nikt nie ma dziś sygnału o niewykonanych treningach.')],
  [/zmeczon|przeciaz|za duzo|przetrenow/,k=>zSygnalem(k,/^(zmęczenie|szybki wzrost)/,'Zmęczenie nad formą albo szybki wzrost kilometrów','One nie zgłasza dziś u nikogo zmęczenia nad formą ani szybkiego wzrostu kilometrów.')],
  [/odpoczyw|\bwolne\b|nie (trenuj|biega)/,k=>{
    const p=k['poranny-przeglad'],z=k['zespol']
    if(!p||!z)return null
    const l=z.osoby.filter(a=>!a.sygnaly?.includes('brak zgody')&&!p.planDzis.some(x=>x.id===a.id)).map(a=>a.nazwa)
    return (l.length?'Bez treningu w planie na dziś: '+wymien(l,8)+'.':nikogo(p,'Dziś każdy, kogo plan widzę, ma coś zaplanowane.'))+pozaWidokiem(p)
  }],
  [/\b(bez|nie ma\w*|brak\w*) plan/,k=>{
    const l=k['poranny-przeglad']?.uwaga.filter(a=>a.sygnaly.some(x=>x.startsWith('brak planu')))
    return l?l.length?'Bez planu na najbliższy tydzień: '+wymien(l.map(a=>a.nazwa),8)+'.':'Każdy, kogo plan widzisz, ma coś zaplanowane na najbliższy tydzień.':null
  }],
  [/\bstart|\bzawod(?!ni)/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return (p.starty.length?'Najbliższe starty: '+wymien(p.starty.map(a=>a.nazwa+' ('+a.start+', '+a.dzien+')'),4)+'.':nikogo(p,'W najbliższych dniach nikt z zespołu nie startuje.'))+pozaWidokiem(p)
  }],
  [/zajec|\bstudi|grafik|obecnos/,()=>({tresc:'Grafiku zajęć stąd nie widzę. Jeśli prowadzisz zajęcia, zapisy i obecności masz na pulpicie, w „Zajęcia w studiu”.',zrodlo:'brak'})],
  [/jutr|poniedzial|wtor|srod|czwart|piat|sobot|niedziel|weekend|przyszl|nastepn/,(k,t)=>/dzis/.test(t)?null:{tresc:'Dla całego zespołu widzę wczoraj i dziś. O inny dzień zapytaj przy jednej osobie, po imieniu, na przykład: „Co Ania ma jutro w planie?”.',zrodlo:'brak'}],
  [/dzis|dzisiaj|trenuje/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    // Dwa treningi jednej osoby to nadal jedna osoba. Liczy numer konta, a nie imię: w zespole mogą być dwie Anie.
    const dzis=new Set(p.planDzis.map(a=>a.id)).size
    return (dzis?'Dziś '+robi(dzis,'trenuje','trenują')+' '+osob(dzis)+': '+wymien(p.planDzis.map(a=>a.nazwa+' ('+a.typ+')'),8)+'.':nikogo(p,'Dziś nikt nie ma treningu w planie.'))+pozaWidokiem(p)
  }],
  [/ilu|zespol|zawodnik|podopieczn/,k=>{
    const z=k['zespol']
    return z?'Masz w zespole '+osob(z.liczba??z.osoby.length)+(z.bezZgody?', w tym bez żadnej zgody: '+z.bezZgody:'')+'.':null
  }]
]
// Grafik z datami: dzień z pytania, a bez niego dzisiejszy. Gdy tego dnia nic nie ma, Wiesław mówi, kiedy będą najbliższe.
function zajeciaDnia(g,t){
  const [d,kiedy]=dzienPytania({dzis:g.dzis},t)??[g.dzis,'Dziś'],w=x=>g.zajecia.filter(z=>z.data===x)
  const opis=z=>z.godzina+' '+z.nazwa+(z.zapisanych>=z.limit?', komplet':/woln|miejsc/.test(t)?', wolnych miejsc '+(z.limit-z.zapisanych)+' z '+z.limit:', zapisanych '+z.zapisanych+' z '+z.limit)
  // „Kiedy jest siła?”: najbliższe zajęcia, których nazwa pada w pytaniu.
  const nazwane=/\bkiedy\b/.test(t)&&g.zajecia.find(z=>plaski(z.nazwa).split(/[^a-z0-9]+/).some(s=>s.length>3&&t.includes(s.slice(0,-1))))
  if(nazwane)return 'Najbliższe takie zajęcia: '+nazwane.data+', '+opis(nazwane)+'.'
  const dzien=kiedy===d||/^(Dziś|Jutro)$/.test(kiedy)?kiedy:kiedy+' '+d
  if(w(d).length)return [dzien+' w grafiku:',...w(d).map(opis)].join('\n')
  const dalej=g.zajecia.find(z=>z.data>d)
  return dzien+' nie ma zajęć w grafiku.'+(dalej?' Najbliższe: '+dalej.data+', '+opis(dalej)+'.':'')
}
const RECEPCJA=[
  [new RegExp('^(?!.*(\\bkto\\b|dyzur|pracuj|karnet|klient)).*(woln|miejsc|zajec|grafik|przyjdzie|zapisan|zapisow|\\bkiedy\\b|\\bdzis|'+DZIEN_W_PYTANIU+')'),(k,t)=>{
    const g=k['grafik']
    if(!g)return null
    if(g.dzis)return zajeciaDnia(g,t)
    if(!/woln|miejsc|zajec|grafik|studi|klub|zapis/.test(t))return null
    return g.zajecia.length?'Zajęcia: '+wymien(g.zajecia.map(z=>z.nazwa+' '+z.godzina+', wolnych miejsc '+Math.max(0,z.limit-z.zapisanych)+' z '+z.limit),6)+'.':'W grafiku nie ma dziś zajęć.'
  }],
  [/urzadz|online|sprzet|nie dziala|polaczeni/,k=>{
    const u=k['urzadzenia']
    if(!u)return null
    const off=u.urzadzenia.filter(x=>x.online===false)
    return u.urzadzenia.length?'Urządzeń: '+u.urzadzenia.length+', bez połączenia: '+off.length+(off.length?' ('+wymien(off.map(x=>x.typ))+')':'')+'.':'Nie ma zarejestrowanych urządzeń.'
  }],
  [/stanowisk/,k=>{
    const s=k['stanowiska']
    return s?(s.stanowiska.length?'Stanowiska: '+wymien(s.stanowiska.map(x=>x.nazwa),8)+'.':'Nie ma zdefiniowanych stanowisk.'):null
  }]
]
const PODCAST=[
  [/./,k=>{
    const t=k['ostatnie-treningi'],s=k['starty']
    if(!t?.bieg?.ile)return null
    const przed=s?.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    return 'Witam w kolejnym odcinku. Ten tydzień to '+t.bieg.ile+' '+(t.bieg.ile===1?'bieg':t.bieg.ile<5?'biegi':'biegów')+' i '+km(t.bieg.metry??0)+' w nogach.'+(przed?' Przed nami '+przed.nazwa+', za '+dni(s.dzis,przed.dzien)+' dni.':'')
  }]
]
// Te same odpowiedzi w trzeciej osobie. Zmieniają się tylko całe zdania z tego pliku, nigdy nazwa startu ani treningu.
const W_TRZECIEJ=[['nie masz treningu w planie.','nie ma treningu w planie.'],['Nie masz zapisanego startu przed sobą.','Zawodnik nie ma zapisanego startu przed sobą.'],['Nie masz przed sobą zapisanego startu na tym dystansie.','Zawodnik nie ma przed sobą zapisanego startu na tym dystansie.'],
  ['Twoje rekordy: ','Rekordy zawodnika: '],['Nie masz jeszcze wpisanego rekordu.','Zawodnik nie ma jeszcze wpisanego rekordu.'],['W dzienniku nie masz jeszcze żadnego treningu.','W dzienniku nie ma jeszcze żadnego treningu.'],[' nie masz jeszcze biegu w dzienniku.',' nie ma jeszcze biegu w dzienniku.'],
  [' nie masz już nic w planie.',' nie ma już nic w planie.'],[' nie masz jeszcze planu.',' nie ma jeszcze planu.'],[' masz w planie coś na każdy dzień. O dodatkowy odpoczynek zapytaj trenera.',' plan ma coś na każdy dzień.']]
const wTrzeciej=t=>W_TRZECIEJ.reduce((w,[ty,on])=>w.replace(ty,on),t).replace(/^(W tygodniu od \S+) masz /,'$1 zawodnik ma ')
export async function oZawodniku(tekst,daj){
  const t=plaski(tekst),reguly=[...O_TRENINGU,...O_DNIU].filter(([w])=>w.test(t)),k={}
  if(!reguly.length)return null
  for(const n of ['plan-tygodnia','ostatnie-treningi','starty','rekordy'])k[n]=await daj(n)
  if(poNiedzieli(tekst,k['plan-tygodnia']))k['plan-dalej']=await daj('plan-dalej')
  for(const [,odpowiedz] of reguly){
    const w=odpowiedz(k,t)
    if(w)return wTrzeciej(typeof w==='string'?w:w.tresc)
  }
  return null
}
// Pytania o klub. Temat wybiera reguła, liczby i zakres daje serwer (studio/asystent.mjs), a Wiesław układa z nich zdanie.
const MASZYNA='biezni|rower|orbitrek|wioslarz|ergometr|trenazer|stanowisk|maszyn|schod'
const STUDIO=[
  ['mojDzien',/(ile (mam )?osob|moje zajecia|co mam dzis|moj dzien|grafik na dzis).*(dzis|zajec)|ile osob mam/,'trener'],
  ['silaKiedy',/(kiedy|ktorego dnia|w ktory dzien) .*(sil[eay]\b|silown|silow)/,'klient'],
  ['silaZmiany',/(dolozyc|wiecej|zwiekszy|zmieni|mniej|lzej|propozycj)\w* .*(ciezar|kilogram|sil(e|a|owy|owni|ownie)\b|plan\w* silow)|jaki ciezar/,'klient'],
  ['silaWyniki',/(wynik|rekord|historia|ostatni|poprzedni)\w* .*(silown|silow|sile\b|ciezar)/,'klient'],
  ['sila',/(wyjasni|wytlumacz|opowiedz|pokaz|jaki mam|co mam).*(plan\w* silow|silown|trening\w* silow)|\bplan silowy\b/,'klient'],
  ['przychod',/\bprzychod(y|ow|u|om|em|ami|ach)?\b|\bobrot|utarg|zarobil|sprzedaz/,'wlasciciel'],
  ['karnety',/(karnet|abonament)\w* .*(koncz|wygas|przedluz)|(koncz|wygas)\w* .*(karnet|abonament)/,'obsluga'],
  ['godziny',/najwiekszy ruch|\btlo(k|cz)|oblozon|najspokojni|najluzni|godzin\w* szczyt|spokojn\w* (godzin|por)/,'wszyscy'],
  ['serwis',/serwis|przeglad\w* (urzadz|sprzet|maszyn|techn)|napraw|uster(k|ek)|awari/,'obsluga'],
  ['zajecia',/zajec\w* .*(najmniej|najwiecej|frekwencj|popularn|najslab)|(najmniej|najwiecej|najslab|najpopularn)\w* .*zajec|frekwencj/,'obsluga'],
  ['trenerzy',/(oblozeni\w*|wypelnieni\w*|zajeto\w*|ile (zajec|godzin)) .*(trener|prowadzac|instruktor)|(trener|prowadzac|instruktor)\w* .*(oblozeni|wypelnieni|godzin|zajec)/,'obsluga'],
  ['wolne',new RegExp('\\bwoln(a|e|ych|y)\\b (?!bieg)(\\w+ )?('+MASZYNA+')|('+MASZYNA+')\\w* (\\w+ )?(jest |sa )?woln(a|e|ych|y)\\b(?! bieg)'),'wszyscy'],
  ['dzien',/ile (\w+ )?(osob |ludzi )?(dzis |dzisiaj )?(bylo|weszlo|wejsc|przyszlo)|ilu (\w+ )?(klientow|osob|ludzi|gosci)\b.*(przysz|byl|wesz|dzis)|wejsc\w* dzis|jak idzie dzis|podsumuj dzien|co sie dzieje (dzis )?w (klubie|studiu|obiekcie)/,'obsluga'],
  ['klub',/regulamin|zasad\w* (klubu|studia|obiektu|silowni)|pierwsz\w* (wizyt|raz .*(klub|studi|silown|zajec))|godzin\w* otwarc|(ktorej|kiedy|czy) .*(otwart|otwier|zamyk|czynn)|co zabrac (do|na) (klub|studi|silown|zajec)/,'wszyscy']
]
export async function odpowiedzStudia(tekst,daj,rola){
  const t=plaski(tekst),kto={wlasciciel:['wlasciciel','obsluga','wszyscy'],pracownik:['obsluga','wszyscy'],trener:['trener','wszyscy'],zawodnik:['klient','wszyscy']}[rola]??['wszyscy'],r=STUDIO.find(([,w,k])=>kto.includes(k)&&w.test(t))
  if(!r)return null
  const w=await daj('studio',{temat:r[0]})
  if(!w?.fakty?.length)return null
  // „Pokaż wolne bieżnie”: tylko te, o które ktoś pyta.
  const maszyna=r[0]==='wolne'&&new RegExp('\\b('+MASZYNA+')').exec(t)?.[1]
  if(maszyna&&maszyna!=='stanowisk'&&maszyna!=='maszyn'){
    const te=w.fakty.filter(f=>plaski(f.wartosc).includes(maszyna))
    return {tresc:te.length?te.map(f=>f.co+': '+f.wartosc).join('. ')+'.':'Teraz żadne takie stanowisko nie jest wolne.',zrodlo:'lokalna'}
  }
  return {tresc:(w.symulacja?'To dane z symulowanej sprzedaży. ':'')+w.fakty.map(f=>(f.co?f.co+': ':'')+f.wartosc).join('. ')+'.',zrodlo:'lokalna'}
}
const REGULY={asystent:ASYSTENT,trener:TRENER,recepcjonista:RECEPCJA,podcast:PODCAST,komentator:[]}
// Miejsce, z którego człowiek pyta, rozstrzyga pytania ogólne: „co słychać” w kalendarzu znaczy plan, a w dzienniku ostatni trening.
// To wybór reguły, nie nowe dane: odpowiedź nadal powstaje z tego samego kontekstu.
const OGOLNE=/slychac|now(ego|osci)|\bco (tam|teraz|dalej|robic|mam|jest)\b|jak (tam|sytuacja|leci|idzie)|opowiedz|podsumuj|pokaz|zacz(ac|yn)|^\W*(co|jak|i co|no i|hm+)\W*$/
const Z_MIEJSCA={asystent:{kalendarz:'plan',trening:'ostatni',profil:'rekordy'},trener:{panel:'uwaga'}}
// Zwraca {tresc} i opcjonalnie notatkę albo zrodlo 'brak' (ogólna zasada, nie dane), albo null, gdy żadna reguła nie zna odpowiedzi.
// Reguły planu, tygodnia, startów, rekordów i dziennika mają szerokie wzory: wystarcza im jedno słowo („dziś”, „trening”, „plan”).
// Odpowiadają więc tylko na zdanie, które rozumieją. Słowo spoza sportu i spoza zwykłych łączników znaczy, że pytanie jest o coś innego:
// „Ile węgli dziś zapisałam?” to nie pytanie o plan. Wtedy lepsze jest „nie wiem” niż pewna odpowiedź nie na temat.
const LACZNIKI=new Set(('a aby ach ale albo az bardzo bede bedzie beda bez bo by byc bym bys caly calego chce chcialbym chcialabym chyba ci cie co cos czego czegos czekaj czemu czesc czy czyli da dac daj dla dlaczego do dobra dobrze dokladnie dzieki ej go gosciu halo hej i ich ile ilu im inne ja jak jaka jaka jakas jaki jakich jakie jakies jakis jakim jakims jako je jego jej jemu jest jestem jeszcze jesli juz kiedy kolego ktora ktore ktory ktorego ktos kurde lub ma mam mamy masz mi miec mnie moc moge moim moj moja moje mojego mojej mojemu moze mozesz mozna musze na nad nam nami nas nie niech nic no o od ok okej on ona oni oraz pan pani panie po pod podaj podpowiedz pokaz poprosze potem powiedz powiem powinienem powinnam prosze przed przy sa sam sama sie siebie skarbie sobie sprawdz stary szefie ta tak taka taki taki takie tam te tego tej ten tez to toba tu twoj twoja twoje ty tylko tych tym u w wam we wiec wiem wiesz wreszcie wszystko wszystkie z za zatem ze zeby znow znowu odczytaj ponownie raz rozmowie rozmowy naszej prosto szybko krotko zdaniem jednym').split(' '))
const DZIEDZINA=/^(plan|zaplan|trening|trenin|trenuj|trenow|trenow|bieg|biec|biez|biega|pobieg|przebieg|wybieg|rozbieg|dzis|dzien|dnia|dniu|dni|jutr|pojutr|wczoraj|przedwczoraj|poniedzial|wtor|srod|czwart|piat|sobot|niedziel|tydzien|tygodn|weekend|miesia|rok|sezon|rozpis|rozklad|harmonogram|kalendarz|woln|odpocz|odpoczyw|interwal|odcin|powtorz|seri|rytm|podbieg|spokojn|ciagl|dlug|progres|fartlek|regenerac|sil|mobiln|rower|km$|kilomet|dystans|tempo|temp|czas|minut|godzin|zrobi|robic|robie|robim|wykona|czeka|przewiduj|szykuj|rusza|start|zawod|maraton|polmaraton|dych|piatk|ultra|rekord|zyciow|wynik|najlepsz|najszybsz|cel|celu|form|ostatni|poprzedni|nastepn|kolejn|najbliz|przyszl|zeszl|ubiegl|buty|kanap|ogien|lajt|lekk|mocn|ciezk|luzn|rano|wieczor|dalej|teraz|zadan|jednostk|potren|leci|lece|idzie|idziem|slychac|now|sytuacj|ulozon|trener|zlec|zleci|zalec|konkret|szczegol|przypomni|opowied|wyglad|wypad|ruch|nabieg|zostal|brakuj|razem|wpis|dziennik|aktywn|liczbach|etap|podziel|rozbij|rozloz|poszlo|poszedl|poszla|bylo|byl|mial|stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud|podsum|raport|tabel|lista|liste|dziens)/
const NIE_O_TYM=/^(licz(?!b)|wlicz|widz|widac|ukry|dopis|wysl|wysyl|pamiet|zmieni|wplyw|znacz|oznacz|ocen|koszt|cena|ceny|cene|kup|zapisal|wygr|potwierdz|numer|zdjec|notatk|komentarz|informacj|przewidyw|porown|zestaw|sredni)/
export function pewne(t){
  let dziedzina=0,obce=0
  for(const s of t.split(/[^a-z0-9]+/).filter(Boolean)){
    if(/^\d+$/.test(s)||LACZNIKI.has(s))continue
    if(NIE_O_TYM.test(s))obce+=2
    else if(DZIEDZINA.test(s))dziedzina++
    else obce++
  }
  return !obce||obce===1&&dziedzina>=2
}
const SZEROKIE=new Set([...O_TRENINGU,...O_DNIU])
export function odpowiedzLokalna(osobowosc,tekst,kontekst,miejsce=null){
  const t=plaski(tekst),reguly=REGULY[osobowosc]??[],pelna=w=>typeof w==='string'?{tresc:w}:w,jasne=osobowosc!=='asystent'||pewne(t)
  for(const r of reguly){
    const [wzor,odpowiedz]=r
    if(!wzor.test(t)||!jasne&&SZEROKIE.has(r))continue
    const w=odpowiedz(kontekst,t)
    if(w)return pelna(w)
  }
  const nazwa=OGOLNE.test(t)&&Z_MIEJSCA[osobowosc]?.[miejsce],zapas=nazwa&&reguly.find(r=>r[2]===nazwa)
  return zapas?pelna(zapas[1](kontekst,t)):null
}
// Komentarz World: zdarzenie z trasy i liczby z symulatora. Żadnych danych osoby poza tym, co właśnie widzi na ekranie.
export function komentarzWorld(z){
  if(!z||typeof z!=='object'||!['start','postep','meta','stop'].includes(z.zdarzenie)||!Number.isFinite(z.metry)||z.metry<0||z.metry>1e6||!Number.isFinite(z.sekundy)||z.sekundy<0||z.sekundy>1e6)return null
  const tempo=z.metry>=100&&z.sekundy>0?czas(Math.round(z.sekundy*1000/z.metry))+' min/km':null
  return {start:'Ruszamy. Trasa czeka.',postep:'Za Tobą '+km(z.metry)+(tempo?', tempo '+tempo:'')+'. Trzymaj rytm.',
    meta:'Meta! '+km(z.metry)+' w '+czas(Math.round(z.sekundy))+(tempo?', średnio '+tempo:'')+'.',stop:'Koniec na dziś po '+km(z.metry)+'.'}[z.zdarzenie]
}
