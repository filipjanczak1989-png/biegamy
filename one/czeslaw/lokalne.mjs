// Odpowiedzi lokalne: pytania, na które wystarczają dane i reguły. Bez modelu, bez zgody na AI, bez sieci. Każde zdanie powstaje
// z pola, które przyszło z serwera sesją pytającego. Czego w danych nie ma, tego Czesław nie mówi: zwraca null i silnik idzie dalej.
export const plaski=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km'
export const czas=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60,dwa=n=>String(n).padStart(2,'0');return h?h+':'+dwa(m)+':'+dwa(r):m+':'+dwa(r)}
export const dni=(od,doDnia)=>Math.round((Date.parse(doDnia)-Date.parse(od))/86400000)
const osob=n=>n===1?'1 osoba':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?n+' osoby':n+' osób'
const wymien=(l,ile=5)=>l.slice(0,ile).join(', ')+(l.length>ile?' i jeszcze '+(l.length-ile):'')

const przesun=(dzien,n)=>new Date(Date.parse(dzien+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const dystans=m=>m>=1000?km(m):m+' m'
const zadanie=j=>j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')
const naDzien=(p,d)=>p.jednostki.filter(j=>j.data===d&&j.stan!=='odpoczynek')
// Odcinki jednym zdaniem, tak jak powiedziałby je trener na stadionie. Liczby są z planu, Czesław ich nie układa.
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
const wDniu=(p,d,kiedy,potem='')=>{
  const l=naDzien(p,d),zrobione=l.length>0&&l.every(j=>j.stan==='wykonany')
  if(!l.length)return kiedy+' nie masz treningu w planie.'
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
  [/progresj/,'Progresja','Progresja zaczyna się spokojnie i przyspiesza do końca. Uczy rozkładać siły i biec mocniej, kiedy nogi są już zmęczone.'],
  [/podbieg/,'Podbiegi','Podbiegi budują siłę nóg bez siłowni. Pod górę mocno i wysoko na nogach, w dół truchtem.'],
  [/fartlek/,'Fartlek','Fartlek to zabawa tempem: raz szybciej, raz wolniej. Uczy zmieniać rytm w trakcie biegu.'],
  [/regenerac/,'Regeneracja','Regeneracja to najlżejszy bieg w tygodniu. Ma rozruszać nogi, a nie zbudować formę.'],
  [/spokojn|rozbiegani/,'Spokojny bieg','Spokojny bieg buduje wytrzymałość i daje nogom odpocząć po mocnych dniach. Ma być tak lekko, żeby dało się rozmawiać pełnymi zdaniami.']
]
const DNI_TYGODNIA=[[/niedziel/,'W niedzielę'],[/poniedzial/,'W poniedziałek'],[/wtor/,'We wtorek'],[/srod/,'W środę'],[/czwart/,'W czwartek'],[/piat/,'W piątek'],[/sobot/,'W sobotę']]
const PYTANIE_O_SENS=/po co\b|co to (jest|sa|za)|czym (jest|sa)|na czym polega|jak (biegac|biega sie|pobiec|zrobic|wykonac)|co daj/
const zasada=z=>({tresc:z[2]+' Szczegóły ustala trener.',zrodlo:'brak'})
// Pytanie o nazwany rodzaj treningu („Co to są interwały?”) nie potrzebuje danych osoby, więc silnik sprawdza je przed analizą.
export function zasadaTreningu(tekst){
  const t=plaski(tekst),z=PYTANIE_O_SENS.test(t)&&PO_CO.find(([w])=>w.test(t))
  return z?zasada(z):null
}
const planDnia=k=>{
  const p=k['plan-tygodnia']
  if(!p)return null
  const dalej=naDzien(p,p.dzis).length?naDzien(p,przesun(p.dzis,1)):[]
  return wDniu(p,p.dzis,'Dziś',dalej.length?' Jutro: '+dalej.map(zadanie).join(', ')+'.':'')
}
// Trzecie pole reguły to jej nazwa. Korzysta z niej Z_MIEJSCA niżej.
const ASYSTENT=[
  [PYTANIE_O_SENS,k=>{
    const p=k['plan-tygodnia'],z=p&&PO_CO.find(([,typ])=>naDzien(p,p.dzis).some(j=>j.typ===typ))
    return z?zasada(z):null
  }],
  [/dzis|dzisiaj/,planDnia,'plan'],
  [/tydzien|tygodni|kilometr|przebieg/,k=>{
    const t=k['ostatnie-treningi'],c=k['cel-tygodnia']
    if(!t?.tydzienOd)return null
    const b=t.bieg,zdanie=b.ile?'W tygodniu od '+t.tydzienOd+' masz '+b.ile+' '+(b.ile===1?'bieg':b.ile<5?'biegi':'biegów')+', razem '+km(b.metry??0)+'.':'W tygodniu od '+t.tydzienOd+' nie masz jeszcze biegu w dzienniku.'
    return c?.metry?zdanie+' Twój cel tygodnia to '+km(c.metry)+'.':zdanie
  }],
  [/start|zawod/,k=>{
    const s=k['starty']
    if(!s)return null
    const przed=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    return przed?'Najbliższy start: '+przed.nazwa+', '+przed.dzien+', '+km(przed.metry)+'. Zostało '+dni(s.dzis,przed.dzien)+' dni.':'Nie masz zapisanego startu przed sobą.'
  }],
  [/rekord|zyciow/,k=>{
    const r=k['rekordy']
    if(!r)return null
    return r.rekordy.length?'Twoje rekordy: '+r.rekordy.map(x=>x.dystans+' '+czas(x.czas)).join(', ')+'.':'Nie masz jeszcze wpisanego rekordu.'
  },'rekordy'],
  [/ostatni|wczoraj|poprzedni/,k=>{
    // Brak odczytu (serwer odmówił) to co innego niż pusty dziennik: o pierwszym Czesław milczy, o drugim mówi wprost.
    const l=k['ostatnie-treningi']?.treningi
    if(!Array.isArray(l))return null
    const t=l[0]
    return t?'Ostatni wpis w dzienniku: '+t.dzien+', '+(t.rodzaj??(t.grupa==='bieg'?'bieg':'trening'))+(t.metry?', '+km(t.metry):'')+(t.czas?', '+czas(t.czas):'')+(t.grupa==='bieg'&&t.metry&&t.czas?', '+czas(Math.round(t.czas*1000/t.metry))+'/km':'')+'.':'W dzienniku nie masz jeszcze żadnego treningu.'
  },'ostatni'],
  [/zajec|studi|rezerwac|lustr|biezni/,k=>{
    const c=k['moj-kalendarz']
    if(!c)return null
    const l=c.wpisy.filter(w=>['zajecia','stanowisko'].includes(w.co)&&w.dzien>=c.dzis&&w.stan!=='obecny')
    return l.length?'W tym tygodniu w studiu: '+l.map(w=>w.nazwa+', '+(w.dzien===c.dzis?'dziś':w.dzien===przesun(c.dzis,1)?'jutro':w.dzien)+(w.godzina?' o '+w.godzina:'')+(w.organizacja?', '+w.organizacja:'')+(w.stan==='w kolejce'?' (czekasz na miejsce)':'')).join('. ')+'.'
      :'W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu.'
  }],
  // Plan, który widzi Czesław, to jeden tydzień. O dniu spoza niego mówi wprost.
  [/jutr|poniedzial|wtor|srod|czwart|piat|sobot|niedziel/,(k,t)=>{
    const p=k['plan-tygodnia']
    if(!p)return null
    const pojutrze=/pojutrz/.test(t),jutro=/jutr/.test(t),nr=DNI_TYGODNIA.findIndex(([w])=>w.test(t)),dzis=new Date(p.dzis+'T12:00:00Z').getUTCDay()
    const d=pojutrze?przesun(p.dzis,2):jutro?przesun(p.dzis,1):przesun(p.dzis,((nr-dzis+7)%7)-(p.do&&przesun(p.dzis,(nr-dzis+7)%7)>p.do&&!/przyszl|nastepn/.test(t)?7:0))
    if(p.od&&(d<p.od||d>p.do))return 'Widzę plan od '+p.od+' do '+p.do+'. O '+d+' powie Ci kalendarz w Planie i wykonaniu.'
    return wDniu(p,d,pojutrze?'Pojutrze':jutro?'Jutro':DNI_TYGODNIA[nr][1])
  }],
  // Pytanie o trening bez podanego dnia dotyczy dzisiejszego.
  [/trening|trenuj|plan|biec\b|biegne|pobiec|tempo\b|tempie/,planDnia]
]
const TRENER=[
  [/czeka|odpowied|wiadomo/,k=>{
    const z=k['zalegle-odpowiedzi']
    if(!z)return null
    return z.osoby.length?'Na odpowiedź czeka '+osob(z.osoby.length)+': '+wymien(z.osoby.map(a=>a.nazwa))+'.':'Nikt nie czeka na Twoją odpowiedź.'
  }],
  [/uwag|sygnal|wymaga|problem/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.uwaga.length?'Uwagi wymaga '+osob(p.uwaga.length)+': '+wymien(p.uwaga.map(a=>a.nazwa+' ('+a.sygnaly.join(', ')+')'),4)+'.':'Nikt z zespołu nie wymaga dziś uwagi.'
  },'uwaga'],
  [/dzis|dzisiaj|trenuje/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.planDzis.length?'Dziś trenuje '+osob(p.planDzis.length)+': '+wymien(p.planDzis.map(a=>a.nazwa+' ('+a.typ+')'))+'.':'Dziś nikt nie ma treningu w planie.'
  }],
  [/start|zawod/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.starty.length?'Najbliższe starty: '+wymien(p.starty.map(a=>a.nazwa+', '+a.start+', '+a.dzien),4)+'.':'W najbliższych dniach nikt z zespołu nie startuje.'
  }],
  [/ilu|zespol|zawodnik|podopieczn/,k=>{
    const z=k['zespol']
    return z?'Masz w zespole '+osob(z.liczba??z.osoby.length)+(z.bezZgody?', w tym bez żadnej zgody: '+z.bezZgody:'')+'.':null
  }]
]
const RECEPCJA=[
  [/woln|miejsc|zajec|grafik/,k=>{
    const g=k['grafik']
    if(!g)return null
    return g.zajecia.length?'Zajęcia: '+wymien(g.zajecia.map(z=>z.nazwa+' '+z.godzina+', wolnych miejsc '+Math.max(0,z.limit-z.zapisanych)+' z '+z.limit),6)+'.':'W grafiku nie ma dziś zajęć.'
  }],
  [/urzadz|online|sprzet/,k=>{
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
const REGULY={asystent:ASYSTENT,trener:TRENER,recepcjonista:RECEPCJA,podcast:PODCAST,komentator:[]}
// Miejsce, z którego człowiek pyta, rozstrzyga pytania ogólne: „co słychać” w kalendarzu znaczy plan, a w dzienniku ostatni trening.
// To wybór reguły, nie nowe dane: odpowiedź nadal powstaje z tego samego kontekstu.
const Z_MIEJSCA={asystent:{kalendarz:'plan',trening:'ostatni',profil:'rekordy'},trener:{panel:'uwaga'}}
// Zwraca {tresc} i opcjonalnie notatkę albo zrodlo 'brak' (ogólna zasada, nie dane), albo null, gdy żadna reguła nie zna odpowiedzi.
export function odpowiedzLokalna(osobowosc,tekst,kontekst,miejsce=null){
  const t=plaski(tekst),reguly=REGULY[osobowosc]??[],pelna=w=>typeof w==='string'?{tresc:w}:w
  for(const [wzor,odpowiedz] of reguly)if(wzor.test(t)){
    const w=odpowiedz(kontekst,t)
    if(w)return pelna(w)
  }
  const nazwa=Z_MIEJSCA[osobowosc]?.[miejsce],zapas=nazwa&&reguly.find(r=>r[2]===nazwa)
  return zapas?pelna(zapas[1](kontekst,t)):null
}
// Komentarz World: zdarzenie z trasy i liczby z symulatora. Żadnych danych osoby poza tym, co właśnie widzi na ekranie.
export function komentarzWorld(z){
  if(!z||typeof z!=='object'||!['start','postep','meta','stop'].includes(z.zdarzenie)||!Number.isFinite(z.metry)||z.metry<0||z.metry>1e6||!Number.isFinite(z.sekundy)||z.sekundy<0||z.sekundy>1e6)return null
  const tempo=z.metry>=100&&z.sekundy>0?czas(Math.round(z.sekundy*1000/z.metry))+' min/km':null
  return {start:'Ruszamy. Trasa czeka.',postep:'Za Tobą '+km(z.metry)+(tempo?', tempo '+tempo:'')+'. Trzymaj rytm.',
    meta:'Meta! '+km(z.metry)+' w '+czas(Math.round(z.sekundy))+(tempo?', średnio '+tempo:'')+'.',stop:'Koniec na dziś po '+km(z.metry)+'.'}[z.zdarzenie]
}
