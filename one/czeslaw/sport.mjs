// Inteligencja sportowa Wiesława (etap 2). Odpowiada na pytania o sytuację zawodnika z liczb, które One już policzył: forma (CTL, ATL,
// TSB), obciążenie tygodni, sygnały, prognozy, porównanie okresów, realizacja planu, odcinki z pliku. Wiesław niczego z tego nie przelicza.
// Zmianę między okresami, tempo na tle podobnych biegów i rozrzut serii liczy wspólna analityka (nauka.mjs), ta sama co na ekranach.
// Sam tylko zestawia te liczby obok siebie. Progi, od których mówi o hipotezie, są jawne (PROGI) i dotyczą wyłącznie sposobu mówienia, nie oceny zdrowia.
//
// Każda odpowiedź składa się z części czterech rodzajów:
//   fakt          liczba albo stan prosto z danych, z datą albo okresem
//   hipoteza      możliwe wyjaśnienie; zawsze wskazuje liczbę, z której wynika, i jest tak nazwane
//   rekomendacja  co zrobić dalej; nigdy leczenie, nigdy zmiana planu bez trenera
//   uwaga         czego w danych brakuje i co z tego wynika dla odpowiedzi
// Czego nie ma w danych, tego w odpowiedzi nie ma. Reguła, której serwer odmówił danych, mówi to wprost albo oddaje pytanie dalej (null).
import {tempoBiegu} from '../rodzaje.mjs'
import {plaski,km,czas,dni,przesun,oZawodniku} from './lokalne.mjs'
import {regulyPro} from './sport-pro.mjs'
import {regulyTreningu} from './trening.mjs'
import {miedzyczasy,PRIORYTETY,STRATEGIE,odliczanie} from '../wyscig.mjs'
import {objetosc,rekordy as rekordySily} from '../silownia.mjs'
import {zmianaProcent as proc,wobecPodobnych,seria as miarySerii} from '../nauka.mjs'

// sen: minuty różnicy średnich; hrv: ułamek spadku; tetno: uderzenia wzrostu; mocny: waga rodzaju treningu z One; rowne i spadek: rozrzut tempa;
// zmiana: od jakiej różnicy między okresami mówimy „więcej” albo „mniej”; start: ile dni przed startem to temat do rozmowy z trenerem.
export const PROGI=Object.freeze({sen:30,hrv:.1,tetno:5,mocny:3.5,rowne:.03,spadek:.03,zmiana:.1,start:21})
// Etap 9 dodał dwa rodzaje: brak (czego w danych nie ma) i granica (czego z danych nie wolno wnioskować). Używają ich analizy Pro.
export const ETYKIETY=Object.freeze({fakt:'Fakty',hipoteza:'Hipoteza',brak:'Czego brakuje',rekomendacja:'Rekomendacja',uwaga:'Uwaga',granica:'Granice interpretacji'})
const DYSTANSE={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
const NIE_MEDYCZNE='To obserwacje z danych treningowych, a nie ocena zdrowia. Ból, zawroty głowy albo duszność to sprawa dla lekarza, nie dla mnie.'

const tempo=s=>czas(Math.round(s))+'/km'
const godz=x=>{const min=Math.round(x);return Math.floor(min/60)+':'+String(min%60).padStart(2,'0')}
const zmiana=p=>p===null?'brak punktu odniesienia':p===0?'bez zmiany':(p>0?'+':'')+p+'%'
const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
const lp=n=>String(n).replace('.',',')
const srednia=l=>l.reduce((a,b)=>a+b,0)/l.length
export const formaOpis=(f,trener=false)=>({
  'brak wpisów':'One nie liczy jeszcze formy: w dzienniku nie ma wpisów.',
  'za krótko':'One policzy formę'+(f.pelnaOd?' od '+f.pelnaOd:'')+': potrzebuje 42 dni ciągłego treningu.',
  'cisza':'Forma jest wstrzymana: ostatni wpis w dzienniku jest z '+(f.ostatni??'dawna')+', ponad 14 dni temu.',
  'braki':'Forma jest wstrzymana, bo '+ile(f.brakow??0,'wpis nie ma','wpisy nie mają','wpisów nie ma')+' rodzaju, czasu albo rozliczenia w planie.'+(trener?'':' Uzupełnij je w dzienniku.')
})[f.stan]??null
const opisSygnalu=s=>({
  'szybki wzrost kilometrów':'ostatnie 7 dni to '+km(s.metry??0)+' przy średniej '+km(s.srednia??0)+' z czterech wcześniejszych tygodni',
  'nagła przerwa':'ostatni wpis w dzienniku jest z '+s.ostatni,
  'zmęczenie wyraźnie nad formą':'TSB '+lp(s.tsb)+' przy progu '+lp(s.prog),
  'mało zróżnicowany tydzień':'monotonia '+lp(s.monotonia)
})[s.rodzaj]??null

// trener: odpowiedź dla trenera o jego zawodniku. Fakty i hipotezy są te same, w trzeciej osobie. Rady dla zawodnika (R) znikają,
// bo decyzja należy do trenera; zostają rady dla trenera (RT). t(ty,on) wybiera formę zdania.
function wynik(trener=false){
  const czesci=[],sygnaly=[]
  let zdrowie=false
  const dodaj=rodzaj=>tekst=>{czesci.push({rodzaj,tekst});return true},nic=()=>true
  return {F:dodaj('fakt'),H:dodaj('hipoteza'),B:dodaj('brak'),G:dodaj('granica'),R:trener?nic:dodaj('rekomendacja'),RT:trener?dodaj('rekomendacja'):nic,U:dodaj('uwaga'),t:(ty,on)=>trener?on:ty,trener,zdrowie:()=>{zdrowie=true},maZdrowie:()=>zdrowie,
    // Sygnał dla osobowości: co się w danych wydarzyło (za szybki początek, równa seria). Nie jest częścią odpowiedzi.
    sygnal:(id,dane={})=>{sygnaly.push({id,dane})},ma:r=>czesci.some(c=>c.rodzaj===r),
    // Części wychodzą w stałej kolejności: fakty, hipotezy, rekomendacje, uwagi.
    koniec:()=>czesci.length?{czesci:Object.keys(ETYKIETY).flatMap(r=>czesci.filter(c=>c.rodzaj===r)),zdrowie,sygnaly}:null}
}
const biegi=t=>(t?.treningi??[]).filter(x=>x.grupa==='bieg'&&x.metry>0&&x.czas>0).sort((a,b)=>a.dzien<b.dzien?1:-1)
const dystansPytania=tekst=>/polmaraton/.test(tekst)?21097.5:/maraton/.test(tekst)?42195:/\b10 ?km|\bdych/.test(tekst)?10000:/\b5 ?km|\bpiatke/.test(tekst)?5000:null
// Wynik, o który pyta człowiek: „w 36 minut”, „poniżej 1:45”. Zapis z dwukropkiem znaczy minuty albo godziny, zależnie od dystansu.
const celCzasu=(tekst,p)=>{
  const [,a,b,c]=tekst.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/)??[],[,m]=tekst.match(/\b(\d{2,3}) ?min/)??tekst.match(/\b(?:w|ponizej|na|zlam\w*) (\d{2,3})\b(?! ?km)/)??[]
  const mozliwe=a===undefined?m===undefined?[]:[+m*60]:c===undefined?[+a*60+ +b,+a*3600+ +b*60]:[+a*3600+ +b*60+ +c]
  return mozliwe.filter(x=>x>p.od*.5&&x<p.do*2).sort((x,y)=>Math.abs(x-p.od)-Math.abs(y-p.od))[0]??null
}
const najblizszy=(s,tekst)=>{
  if(!s)return null
  const przed=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)
  const cel=dystansPytania(tekst)
  return (cel&&przed.find(x=>Math.abs(x.metry-cel)<=cel*.03))||przed[0]||null
}

// Dlaczego trening poszedł gorzej. Fakty: ostatni bieg i jego tempo na tle poprzednich tego samego rodzaju. Hipotezy tylko z tego,
// co w danych naprawdę jest: sygnały One, mocna jednostka dzień lub dwa wcześniej, sen i HRV (gdy osoba pozwoliła One je przyjmować).
async function dlaczego(d,tekst){
  const t=await d('ostatnie-treningi')
  if(!t)return null
  const w=wynik(d.trener),l=biegi(t),o=l[0]
  if(!o){
    w.F('W dzienniku nie ma biegu z dystansem i czasem, więc nie mam czego porównać.')
    w.R('Zapisz trening z dystansem i czasem. Wtedy porównam go z poprzednimi.')
    return w.koniec()
  }
  const to=tempoBiegu(o),chce={dwa:2,trzy:3,cztery:4,piec:5}[/\bostatnie (dwa|trzy|cztery|piec)\b/.exec(tekst)?.[1]]
  if(chce&&l.length<chce)w.F('W dzienniku widzę '+ile(l.length,'bieg','biegi','biegów')+' z dystansem i czasem, więc nie mam '+chce+' do porównania.')
  w.F('Ostatni bieg: '+o.dzien+', '+(o.rodzaj??'bez oznaczonego rodzaju')+', '+km(o.metry)+', tempo '+tempo(to)+'.')
  if(/dzis|dzisiaj|dzisiejsz/.test(tekst)&&o.dzien!==d.dzis)w.U('Dzisiejszego biegu nie ma jeszcze w dzienniku, więc mówię o ostatnim zapisanym.')
  const wobec=wobecPodobnych(o,l)
  let wolniej=null
  if(wobec.stan==='policzone'){
    const {srednie:sr,roznica:r}=wobec
    wolniej=r>0
    w.F('Poprzednie '+ile(wobec.biegow,'bieg','biegi','biegów')+' tego rodzaju: średnio '+tempo(sr)+'. Ten był '+(r===0?'w tym samym tempie.':'o '+Math.abs(r)+' s/km '+(r>0?'wolniejszy.':'szybszy.')))
  }else w.U('Za mało wcześniejszych biegów tego samego rodzaju, żeby porównać tempo (mam '+wobec.jest+', potrzebuję '+wobec.trzeba+').'+(o.rodzaj||w.trener?'':' Oznaczaj rodzaj biegu w dzienniku.'))
  if(wolniej===false)w.F('W tempie nie widać, żeby ten trening był słabszy. '+w.t('Jeśli był cięższy w odczuciu, liczby tego nie pokazują.','Jeśli zawodnik odebrał go jako cięższy, liczby tego nie pokazują.'))
  const f=await d('forma')
  if(f){
    for(const s of f.sygnaly){
      const opis=opisSygnalu(s)
      if(s.rodzaj==='zmęczenie wyraźnie nad formą')w.H('Zmęczenie jest wyraźnie nad formą ('+opis+'). To może tłumaczyć słabszy dzień.')
      else if(s.rodzaj==='szybki wzrost kilometrów')w.H('Kilometraż rośnie szybko: '+opis+'. Po takim skoku nogi często są cięższe.')
      else if(s.rodzaj==='mało zróżnicowany tydzień')w.H('Ostatni tydzień był mało zróżnicowany ('+opis+'), czyli bez wyraźnie lekkich dni.')
    }
    const mocny=(t.treningi??[]).filter(x=>x.dzien<o.dzien&&dni(x.dzien,o.dzien)<=2&&(f.wagi[x.rodzaj]??0)>=PROGI.mocny).sort((a,b)=>a.dzien<b.dzien?1:-1)[0]
    if(mocny)w.H('Dzień lub dwa wcześniej ('+mocny.dzien+') był mocny trening: '+mocny.rodzaj+'. '+'Bieg mógł wypaść na niepełnej świeżości.')
    if(f.forma.stan!=='policzona'&&formaOpis(f.forma,w.trener))w.U(formaOpis(f.forma,w.trener)+' Dlatego nie odniosę tego treningu do formy.')
  }
  // Sen, HRV i tętno spoczynkowe to sprawa zawodnika. W rozmowie trenera nie są nawet pytane.
  const r=w.trener?null:await d('regeneracja')
  if(r){
    const {sen,hrv,tetno:hr}=r.trendy
    if(sen.tydzien.srednia!=null&&sen.wczesniej.srednia!=null&&sen.wczesniej.srednia-sen.tydzien.srednia>=PROGI.sen){
      w.zdrowie()
      w.H('Śpisz ostatnio krócej: średnio '+godz(sen.tydzien.srednia)+' z ostatnich 7 dni wobec '+godz(sen.wczesniej.srednia)+' wcześniej.')
    }
    if(hrv.tydzien.srednia!=null&&hrv.wczesniej.srednia!=null&&hrv.tydzien.srednia<hrv.wczesniej.srednia*(1-PROGI.hrv)){
      w.zdrowie()
      w.H('HRV z ostatnich 7 dni (średnio '+hrv.tydzien.srednia+') jest niższe niż wcześniej ('+hrv.wczesniej.srednia+').')
    }
    if(hr.tydzien.srednia!=null&&hr.wczesniej.srednia!=null&&hr.tydzien.srednia-hr.wczesniej.srednia>=PROGI.tetno){
      w.zdrowie()
      w.H('Tętno spoczynkowe z ostatnich 7 dni (średnio '+hr.tydzien.srednia+') jest wyższe niż wcześniej ('+hr.wczesniej.srednia+').')
    }
  }
  if(!w.ma('hipoteza'))w.F('W danych, które mam, nie widzę przyczyny: sygnały One są ciche i nie było mocnej jednostki tuż przed tym biegiem.')
  w.R(w.ma('hipoteza')?'Jeśli kolejna jednostka też pójdzie ciężko, pokaż te liczby trenerowi i ustalcie lżejszy dzień.':'Jeden słabszy trening to jeszcze nie trend. Gdy się powtórzy, omów to z trenerem.')
  w.RT(w.ma('hipoteza')?'Rozważ lżejszy dzień przed kolejną mocną jednostką i zapytaj zawodnika, jak się czuł.':'Jeden słabszy trening to jeszcze nie trend. Warto zapytać zawodnika o odczucia.')
  w.U(w.t(NIE_MEDYCZNE,'To obserwacje z danych treningowych, a nie ocena zdrowia zawodnika.'))
  return w.koniec()
}

// Postępy miesiąc do miesiąca. One sam dobiera porównywalny okres: trwający miesiąc zestawia z tą samą liczbą dni poprzedniego.
async function postepy(d){
  const o=await d('okres','miesiac')
  if(!o)return null
  const w=wynik(d.trener),a=o.okres,b=o.poprzedni,opis=x=>ile(x.bieg.ile??0,'bieg','biegi','biegów')+', '+km(x.bieg.metry??0)+', obciążenie '+(x.obciazenie.punkty??0)+' pkt'
  if(!(a.bieg.ile||b.bieg.ile)){
    w.F('W tym miesiącu i w poprzednim nie ma biegów w dzienniku.')
    w.R('Zapisuj treningi w dzienniku. Po miesiącu będzie co porównywać.')
    return w.koniec()
  }
  const pm=proc(a.bieg.metry??0,b.bieg.metry??0),pp=proc(a.obciazenie.punkty??0,b.obciazenie.punkty??0)
  w.F('Ten miesiąc ('+a.od+' do '+a.do+'): '+opis(a)+'.')
  w.F('Poprzedni ('+b.od+' do '+b.do+'): '+opis(b)+'.')
  w.F('Zmiana kilometrów: '+zmiana(pm)+'. Zmiana obciążenia: '+zmiana(pp)+'.')
  if(a.najdluzszy||b.najdluzszy)w.F('Najdłuższy bieg: '+(a.najdluzszy?km(a.najdluzszy.metry)+' ('+a.najdluzszy.dzien+')':'brak')+', poprzednio '+(b.najdluzszy?km(b.najdluzszy.metry):'brak')+'.')
  if(a.ctl!=null&&b.ctl!=null)w.F('Forma (CTL) na koniec okresu: '+lp(a.ctl)+' wobec '+lp(b.ctl)+'.')
  if(a.plan.jednostek)w.F('Plan w tym miesiącu: '+a.plan.wykonane+' z '+a.plan.jednostek+' jednostek wykonanych, niewykonanych '+a.plan.niewykonane+'.')
  const r=await d('rekordy'),nowe=(r?.rekordy??[]).filter(x=>x.dzien&&x.dzien>=a.od&&x.dzien<=a.do)
  for(const x of nowe)w.F('Rekord z tego miesiąca: '+x.dystans+' '+czas(x.czas)+' ('+x.dzien+').')
  if(nowe.length)w.H('Rekord to najmocniejszy dowód postępu, jaki mam: wynik, a nie objętość.')
  const prog=PROGI.zmiana*100
  if(pm!==null&&pp!==null)w.H(pm>=prog&&pp>=prog?w.t('Trenujesz więcej niż miesiąc temu. To jeszcze nie znaczy, że biegasz szybciej: o tym powie start albo sprawdzian.','Zawodnik trenuje więcej niż miesiąc temu. O tym, czy biega szybciej, powie start albo sprawdzian.')
    :pm<=-prog&&pp<=-prog?w.t('Trenujesz mniej niż miesiąc temu. Jeśli to nie był plan, warto sprawdzić dlaczego.','Zawodnik trenuje mniej niż miesiąc temu. Jeśli to nie był plan, warto sprawdzić dlaczego.')
    // Rozjazd nazywamy dopiero wtedy, gdy miary różnią się o co najmniej dwa progi. Inaczej to szum wokół granicy.
    :Math.abs(pm-pp)<2*prog?'Objętość i obciążenie są zbliżone do poprzedniego miesiąca.'
    :'Kilometry ('+zmiana(pm)+') i obciążenie ('+zmiana(pp)+') zmieniły się różnie. Możliwe, że zmienił się udział mocnych jednostek albo że część wpisów w jednym z okresów nie ma oznaczonego rodzaju i nie liczy się do obciążenia.')
  if(o.trwa)w.U('Miesiąc trwa'+(o.poprzedniPelny?'.':', więc porównuję go z tą samą liczbą dni poprzedniego, a nie z całym.'))
  w.RT(nowe.length?'Nowy rekord to dobry moment na aktualizację stref tempa w planie.':'Sprawdzian na stałym dystansie pokaże, czy objętość przekłada się na tempo.')
  w.R(nowe.length?'Zapytaj trenera, jak wykorzystać ten wynik w planie na kolejne tygodnie.':'Jeśli chcesz wiedzieć, czy biegasz szybciej, ustal z trenerem sprawdzian na stałym dystansie.')
  return w.koniec()
}

// Ile kilometrów w miesiącu albo w poprzednim tygodniu. Jedno zdanie; porównanie okresów jest w „postępach”.
async function sumaOkresu(d,tekst){
  const w=wynik(d.trener)
  if(/tydzien|tygodni/.test(tekst)){
    const z=(await d('forma'))?.tygodnie.filter(t=>!t.trwa).at(-1)
    if(!z)return null
    w.F('W tygodniu od '+z.od+' do '+z.do+' '+w.t('masz','zawodnik ma')+' w dzienniku '+km(z.metry??0)+'.')
    return w.koniec()
  }
  const o=(await d('okres','miesiac'))?.okres
  if(!o)return null
  w.F('Od '+o.od+' do '+o.do+': '+ile(o.bieg.ile??0,'bieg','biegi','biegów')+', '+km(o.bieg.metry??0)+'.')
  return w.koniec()
}

// Jeden tydzień wprost. „Ostatni tydzień” to ostatni zamknięty, od poniedziałku do niedzieli, a „ostatnie 7 dni” kończy się dzisiaj. Reszta reguł
// czytała oba jako bieżący tydzień (uwaga Dyrektora z 29.12.2026). Odpowiadamy najpierw na pytanie, zdaniami, i proponujemy jedną rzecz dalej.
const MIEDZY='(ostatni|zeszl|ubiegl|poprzedni|minion)',W_TYM_DNIU=['w niedzielę','w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę']
const dzienMiesiaca=d=>+d.slice(8)+' '+['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'][d.slice(5,7)-1]
const KTORY_TYDZIEN=[
  [/\b(ostatni\w*|przez) (7|siedem) dni\b/,'dni'],
  [new RegExp('\\b'+MIEDZY+'(?!(e|ch) tygodni)\\w* (tydzien|tygodni(u|a|em|owi)?)\\b'),'zamkniety'],
  [/\b(minal|uplynal|zlecial|byl)\b.*\btydzien\b|\btydzien\b.*\b(minal|uplynal|zlecial)\b/,'minal']
]
const O_TYGODNIU=/podsum|raport|\bjak\b|\bile\b|kilometr|\bkm\b|opowiedz|pokaz|przebieg|\bco (zrobil|pobieg|wybieg|bylo)/
const NIE_O_TYM=/\b(dwa|trzy|cztery|kilka|pare|2|3|4|5|6|8) |\bsen\b|\bsnu\b|\bspal|jedz|jadl|kalori|\bwag[aei]\b|silown|\bsil[aey]\b|plan\w* na|porown|trener|punkt|tetn|\bform[aeyi]|hrv|\bniz\b|zajec|karnet|wizyt|wiecej|mniej|dlaczego|czemu|interwal|\btemp[oa]|\bten tydzien|\btym tygodni|miesia|zespol|grup|\brok/
export async function tydzienWprost(d,tekst){
  const t=plaski(tekst),ktory=KTORY_TYDZIEN.find(([w])=>w.test(t))?.[1]
  if(!ktory||!O_TYGODNIU.test(t)||NIE_O_TYM.test(t))return null
  const ty=!d.trener,niedziela=new Date(d.dzis+'T12:00:00Z').getUTCDay()===0
  const zakres=(od,doDnia)=>'od '+(od.slice(0,7)===doDnia.slice(0,7)?+od.slice(8):dzienMiesiaca(od))+' do '+dzienMiesiaca(doDnia)
  if(ktory==='dni'){
    const od=przesun(d.dzis,-6),l=(await d('ostatnie-treningi'))?.treningi
    if(!Array.isArray(l)||l.length>=10&&l.at(-1).dzien>=od)return null
    const b=l.filter(x=>x.grupa==='bieg'&&x.dzien>=od),naj=b.reduce((a,x)=>(x.metry??0)>(a?.metry??0)?x:a,null)
    if(!b.length)return 'W ostatnich siedmiu dniach, '+zakres(od,d.dzis)+', '+(ty?'nie masz':'zawodnik nie ma')+' biegów w dzienniku.'
    return 'Ostatnie siedem dni, '+zakres(od,d.dzis)+': '+ile(b.length,'bieg','biegi','biegów')+', razem '+km(b.reduce((a,x)=>a+(x.metry??0),0))+'.'+(b.length>1?' Najdłuższy: '+km(naj.metry)+' '+W_TYM_DNIU[new Date(naj.dzien+'T12:00:00Z').getUTCDay()]+'.':'')
  }
  const biezacy=ktory==='minal'&&niedziela,r=await d('okres','tydzien/'+(biezacy?d.dzis:przesun(d.dzis,-7)))
  if(!r?.okres)return null
  const o=r.okres,p=r.poprzedni,n=o.bieg?.ile??0,m=o.bieg?.metry??0,wczesniej=p?.bieg?.metry??0,zostalo=ty&&!biezacy?' Mogę też pokazać, co zostało na ten tydzień.':''
  const jaki=biezacy?'Ten tydzień':'Zeszły tydzień'
  if(!n)return jaki+', '+zakres(o.od,o.do)+': '+(ty?'nie masz':'zawodnik nie ma')+' biegów w dzienniku.'+zostalo
  const roznica=m-wczesniej,plan=o.plan
  return jaki+', '+zakres(o.od,o.do)+': '+ile(n,'bieg','biegi','biegów')+', razem '+km(m)+(o.bieg.czas?' w '+czas(o.bieg.czas):'')+'.'+
    (n>1&&o.najdluzszy?' Najdłuższy: '+km(o.najdluzszy.metry)+' '+W_TYM_DNIU[new Date(o.najdluzszy.dzien+'T12:00:00Z').getUTCDay()]+'.':'')+
    (plan?.jednostek?' Z planu wykonane '+plan.wykonane+' z '+plan.jednostek+'.':'')+
    (wczesniej?Math.abs(roznica)<500?' Tyle samo co tydzień wcześniej.':' To o '+km(Math.abs(roznica))+(roznica>0?' więcej':' mniej')+' niż tydzień wcześniej.':'')+zostalo
}

// „Ile w grudniu?”: bieżący miesiąc podaje suma, a dowolny inny ma swój raport w One.
const W_MIESIACU=['styczniu','lutym','marcu','kwietniu','maju','czerwcu','lipcu','sierpniu','wrzesniu','pazdzierniku','listopadzie','grudniu']
async function miesiacZNazwy(d,tekst){
  const t=plaski(tekst),nr=W_MIESIACU.findIndex(m=>new RegExp('\\b'+m+'\\b').test(t))
  if(nr+1===+d.dzis.slice(5,7))return sumaOkresu(d,'')
  const w=wynik(d.trener)
  w.U('Od ręki podaję tylko bieżący miesiąc. Każdy inny jest w „Historia”, w raporcie okresowym.')
  return w.koniec()
}
async function najdluzszy(d){
  const x=(await d('forma'))?.profil
  if(!x?.najdluzszy)return null
  const w=wynik(d.trener)
  w.F('Najdłuższy bieg z ostatnich '+ile(Math.round(x.tygodni),'pełnego tygodnia','pełnych tygodni','pełnych tygodni')+': '+km(x.najdluzszy.metry)+' ('+x.najdluzszy.dzien+').')
  return w.koniec()
}

// Forma przed startem. Stan formy, ostatnie tygodnie, najdłuższy bieg na tle dystansu startu i prognoza One, jeśli ją ma.
async function formaPrzedStartem(d,tekst){
  const f=await d('forma')
  if(!f)return null
  // Pytanie o konkretny dystans dotyczy tego dystansu, nawet gdy najbliższy zapisany start jest inny.
  const w=wynik(d.trener),s=await d('starty'),pytany=dystansPytania(tekst),blisko=najblizszy(s,tekst),start=pytany&&blisko&&Math.abs(blisko.metry-pytany)>pytany*.03?null:blisko
  if(start)w.F('Start: '+start.nazwa+', '+start.dzien+', '+km(start.metry)+', za '+ile(dni(s.dzis,start.dzien),'dzień','dni','dni')+'.')
  else if(s)w.U(pytany?w.t('Nie masz zapisanego startu na tym dystansie, więc mówię o formie i prognozie.','Zawodnik nie ma zapisanego startu na tym dystansie, więc mówię o formie i prognozie.')
    :w.t('Nie masz zapisanego startu przed sobą, więc mówię o formie ogólnie.','Zawodnik nie ma zapisanego startu, więc mówię o formie ogólnie.'))
  if(f.forma.stan==='policzona'&&f.forma.dzis){
    const x=f.forma.dzis,p=f.forma.dawniej[0]
    w.F('Forma dziś: CTL '+lp(x.ctl)+', ATL '+lp(x.atl)+', TSB '+lp(x.tsb)+'.'+(p?' Tydzień temu: CTL '+lp(p.ctl)+', TSB '+lp(p.tsb)+'.':''))
    if(!f.sygnaly.some(z=>z.rodzaj==='zmęczenie wyraźnie nad formą'))w.H(x.tsb>=0?'TSB nie jest ujemne, czyli bieżące zmęczenie nie przewyższa wypracowanej formy.'
      :'TSB jest ujemne ('+lp(x.tsb)+'): '+w.t('jesteś w trakcie obciążenia','zawodnik jest w trakcie obciążenia')+'. To normalne w środku przygotowań, mniej pożądane w tygodniu startu.')
  }else if(formaOpis(f.forma,w.trener))w.U(formaOpis(f.forma,w.trener))
  if(f.profil?.tygodni>=1){
    w.F('Ostatnie '+ile(Math.round(f.profil.tygodni),'pełny tydzień','pełne tygodnie','pełnych tygodni')+': średnio '+km(f.profil.metryTygodnia)+' w tygodniu, biegów w tygodniu: '+String(f.profil.biegiTygodnia).replace('.',',')+'.')
    if(f.profil.najdluzszy)w.F('Najdłuższy bieg w tym czasie: '+km(f.profil.najdluzszy.metry)+' ('+f.profil.najdluzszy.dzien+')'+(start?', czyli '+Math.round(f.profil.najdluzszy.metry/start.metry*100)+'% dystansu startu.':'.'))
  }else w.U('Nie mam jeszcze pełnego tygodnia w dzienniku, więc nie podam średniej objętości.')
  const dystans=pytany??start?.metry
  if(dystans){
    const nazwa=Object.keys(DYSTANSE).find(n=>Math.abs(DYSTANSE[n]-dystans)<=DYSTANSE[n]*.03),p=nazwa&&f.prognozy.find(x=>x.dystans===nazwa)
    const naj=nazwa&&(await d('rekordy'))?.rekordy.find(x=>x.dystans===nazwa),miara=p??(naj&&{od:naj.czas,do:naj.czas}),cel=miara&&celCzasu(tekst,miara)
    if(naj)w.F(w.t('Twój najlepszy wynik','Najlepszy wynik zawodnika')+' na '+nazwa+': '+czas(naj.czas)+(naj.dzien?' ('+naj.dzien+')':'')+'.')
    if(p)w.F('Prognoza One na '+nazwa+': '+czas(p.od)+' do '+czas(p.do)+', na podstawie wyniku '+p.zrodlo.dystans+' '+czas(p.zrodlo.czas)+' z '+p.zrodlo.dzien+'.')
    else w.U('One nie ma prognozy na ten dystans: brakuje świeżego wyniku na zbliżonym dystansie.')
    if(cel)w.H(cel<miara.od?czas(cel)+' to o '+czas(Math.round(miara.od-cel))+' szybciej niż '+(p?'najlepszy koniec prognozy':'ten wynik')+'. Dzisiejsze liczby tego nie potwierdzają.'
      :cel>miara.do?czas(cel)+' jest wolniej niż '+(p?'cała prognoza':'ten wynik')+', więc liczby mówią o zapasie.':czas(cel)+(p?' mieści się w prognozie.':' to dokładnie ten wynik.'))
  }
  for(const z of f.sygnaly)if(opisSygnalu(z))w.H('One zgłasza: '+z.rodzaj+' ('+opisSygnalu(z)+').')
  // Rada o ostatnich jednostkach ma sens dopiero blisko startu (ten sam próg co temat do rozmowy z trenerem).
  if(start&&dni(s.dzis,start.dzien)<=PROGI.start)w.RT('Do startu '+ile(dni(s.dzis,start.dzien),'dzień','dni','dni')+': czas ustalić ostatnie jednostki i tempo startowe.')
  w.R(start?'Ustal z trenerem, jak ma wyglądać ostatni tydzień przed startem. Prognoza to przedział, a nie obietnica.':'Zapisz start w One, a odniosę formę do konkretnej daty i dystansu.')
  return w.koniec()
}

// Interwały: ostatnia jednostka z planu, która ma zapisane odcinki. Tempo, kadencja i moc z pliku; tętno tylko za zgodą osoby.
// Jednostki z planu, które mają zapisaną serię powtórzeń, od najnowszej. Bieżący tydzień, a gdy trzeba, wcześniejsze (do czterech).
// dzien: tylko jednostki z tego dnia. przed: tylko starsze niż ta data. Odczytów jest najwyżej kilkanaście na pytanie.
async function sesjeZSeria(d,{dzien=null,przed=null,ile=1,tygodni=0}={}){
  const p=await d('plan-tygodnia')
  if(!p)return null
  const znalezione=[]
  let odczyty=0
  for(let t=0;t<=tygodni&&znalezione.length<ile;t++){
    const plan=t===0?p:await d('plan-wstecz',t)
    if(!plan)break
    const kandydaci=plan.jednostki.filter(j=>j.id!=null&&j.data<=p.dzis&&j.stan!=='odpoczynek'&&(!dzien||j.data===dzien)&&(!przed||j.data<przed)).sort((a,b)=>a.data<b.data?1:-1)
    for(const k of kandydaci){
      if(znalezione.length>=ile||odczyty>=12)break
      odczyty++
      const x=await d('odcinki',k.id)
      if(x?.serie.length)znalezione.push({j:k,o:x})
    }
    // Dzień sprzed bieżącego tygodnia: szukamy tylko w tygodniu, w którym leży.
    if(dzien&&dzien>=plan.od)break
  }
  return {dzis:p.dzis,sesje:znalezione}
}
const opisSerii=o=>{
  const seria=o.serie[0],pow=o.wpisy.filter(x=>x.etap===seria.etap&&x.tempo>0).sort((a,b)=>a.raz-b.raz)
  if(pow.length<2)return {seria,pow,rozrzut:null,trend:null,metry:pow[0]?.metry??null}
  const naj=pow.reduce((a,b)=>b.tempo<a.tempo?b:a),slab=pow.reduce((a,b)=>b.tempo>a.tempo?b:a),sr=srednia(pow.map(x=>x.tempo))
  return {seria,pow,naj,slab,sr,rozrzut:(slab.tempo-naj.tempo)/sr,trend:(pow.at(-1).tempo-pow[0].tempo)/pow[0].tempo,metry:Math.round(srednia(pow.map(x=>x.metry??0)))}
}
// „A w porównaniu z poprzednimi?”: ostatnia seria na tle wcześniejszych. Tempa porównujemy tylko przy odcinkach tej samej długości.
async function interwalyPorownanie(d){
  const s=await sesjeZSeria(d,{dzien:d.kiedy?.dzien??null,tygodni:d.kiedy?4:0})
  if(!s)return null
  const w=wynik(d.trener),teraz=s.sesje[0]
  if(!teraz){
    w.F('Nie widzę treningu z zapisaną serią powtórzeń'+(d.kiedy?' z dnia '+d.kiedy.dzien:' w tym tygodniu')+', więc nie mam czego porównać.')
    return w.koniec()
  }
  const a=opisSerii(teraz.o),wczesniej=(await sesjeZSeria(d,{przed:teraz.j.data,ile:3,tygodni:4})).sesje
  w.F('Ten trening: '+teraz.j.typ+' z '+teraz.j.data+', '+ile(a.seria.zapisano,'powtórzenie','powtórzenia','powtórzeń')+(a.metry?' po '+(a.metry>=1000?km(a.metry):a.metry+' m'):'')+', średnio '+tempo(a.seria.tempo)+'.')
  if(!wczesniej.length){
    w.U('W ostatnich czterech tygodniach nie ma wcześniejszej jednostki z zapisaną serią. Porównam, gdy będzie druga.')
    return w.koniec()
  }
  let porownywalne=0
  for(const x of wczesniej){
    const b=opisSerii(x.o),teSame=a.metry&&b.metry&&Math.abs(a.metry-b.metry)<=a.metry*.05
    w.F('Wcześniej: '+x.j.typ+' z '+x.j.data+', '+ile(b.seria.zapisano,'powtórzenie','powtórzenia','powtórzeń')+(b.metry?' po '+(b.metry>=1000?km(b.metry):b.metry+' m'):'')+', średnio '+tempo(b.seria.tempo)
      +(b.seria.wCelu!=null?', w zakresie '+b.seria.wCelu+' z '+b.seria.zTempem:'')+'.')
    if(teSame&&!porownywalne++){
      const r=Math.round(a.seria.tempo-b.seria.tempo)
      w.H(r===0?'Średnie tempo serii jest takie samo jak '+x.j.data+'.':'Średnie tempo serii było o '+Math.abs(r)+' s/km '+(r<0?'szybsze':'wolniejsze')+' niż '+x.j.data+', przy odcinkach tej samej długości.')
      if(a.rozrzut!=null&&b.rozrzut!=null)w.F('Rozrzut tempa między powtórzeniami: teraz '+lp((a.rozrzut*100).toFixed(1))+'%, wtedy '+lp((b.rozrzut*100).toFixed(1))+'%.')
    }
  }
  if(!porownywalne)w.U('Wcześniejsze serie miały odcinki innej długości, więc tempa nie zestawiam wprost.')
  w.U('Jedna seria szybsza albo wolniejsza to jeszcze nie trend. Pogoda, trasa i dzień tygodnia też mają tu głos.')
  return w.koniec()
}
// „A tętno?” w rozmowie o interwałach: samo tętno powtórzeń, jeśli One je ma. Trener nie dostaje go w tej rozmowie.
async function interwalyTetno(d){
  const w=wynik(d.trener)
  if(d.trener){
    w.U('Tętno zawodnika nie jest częścią tej rozmowy. Zobaczysz je na jego ekranie treningu, jeśli dał Ci taki zakres.')
    return w.koniec()
  }
  const s=await sesjeZSeria(d,{dzien:d.kiedy?.dzien??null,tygodni:d.kiedy?4:0}),teraz=s?.sesje[0]
  if(!s)return null
  if(!teraz){
    w.F('Nie widzę treningu z zapisaną serią powtórzeń'+(d.kiedy?' z dnia '+d.kiedy.dzien:' w tym tygodniu')+'.')
    return w.koniec()
  }
  const seria=teraz.o.serie[0],t=await d('odcinki-tetno',teraz.j.id),hr=(t?.wpisy??[]).filter(x=>x.etap===seria.etap&&x.tetno>0).sort((a,b)=>a.raz-b.raz)
  if(hr.length<2){
    w.U('Nie mam tętna z treningu '+teraz.j.typ+' z '+teraz.j.data+'. One przyjmuje tętno z pliku dopiero po Twojej osobnej zgodzie, a plik musi je nieść.')
    return w.koniec()
  }
  w.zdrowie()
  w.F('Tętno na powtórzeniach ('+teraz.j.typ+', '+teraz.j.data+'): '+hr.map(x=>x.tetno).join(', ')+'.')
  w.F('Najwyższe: '+Math.max(...hr.map(x=>x.tetno))+'. Różnica między pierwszym a ostatnim powtórzeniem: '+(hr.at(-1).tetno-hr[0].tetno)+' uderzeń.')
  w.H(hr.at(-1).tetno-hr[0].tetno>=PROGI.tetno?'Tętno rosło z powtórzenia na powtórzenie. Przy równym tempie tak zwykle wygląda narastające zmęczenie w serii.':'Tętno trzymało się na podobnym poziomie przez całą serię.')
  w.U('To odczyt z zegarka, nie badanie. Pasek, temperatura i kofeina potrafią go zmienić.')
  return w.koniec()
}
// „To co byś zmienił?”: propozycja do oceny, zbudowana z tego, co reguła tematu już ustaliła. Niczego nie zmienia i nie zapisuje.
async function coZmienic(d,tekst){
  const baza=d.temat==='ostatni-trening'?pro.analizaTreningu:d.temat==='interwaly'?interwaly:d.temat==='kilometraz'||d.temat==='kilometry'?kilometraz:d.temat==='forma'?formaPrzedStartem:d.temat==='postepy'?postepy:d.temat==='realizacja'?realizacja:d.temat==='regularnosc'?regularnosc:dlaczego
  const b=await baza(d,tekst)
  if(!b)return null
  const w=wynik(d.trener),hip=b.czesci.filter(c=>c.rodzaj==='hipoteza'),rek=b.czesci.filter(c=>c.rodzaj==='rekomendacja')
  if(!hip.length&&!rek.length){
    w.F('Z tych danych nie wynika żadna zmiana, którą umiałbym uzasadnić.')
    w.U('Jeśli coś Ci nie pasuje w odczuciu, powiedz co. Liczby tego nie pokażą.')
    return w.koniec()
  }
  for(const c of hip)w.F('Podstawa: '+c.tekst)
  if(d.temat==='interwaly'){
    const s=await sesjeZSeria(d,{dzien:d.kiedy?.dzien??null,tygodni:d.kiedy?4:0}),a=s?.sesje[0]?opisSerii(s.sesje[0].o):null
    if(a?.trend>=PROGI.spadek)(d.trener?w.RT:w.R)('Propozycja do oceny: zacząć kolejną taką serię w tempie średniej z tej, czyli około '+tempo(a.sr)+', zamiast '+tempo(a.pow[0].tempo)+' na pierwszym powtórzeniu.')
    else if(a?.trend<=-PROGI.spadek)(d.trener?w.RT:w.R)('Propozycja do oceny: pierwsze powtórzenie od razu w tempie średniej z tej serii, czyli około '+tempo(a.sr)+'.')
  }
  // Rada ogólna z reguły tematu zostaje tylko wtedy, gdy nie ma konkretnej, z liczbą.
  if(!w.ma('rekomendacja'))for(const c of rek)(d.trener?w.RT:w.R)('Propozycja do oceny: '+c.tekst)
  w.U(w.t('To propozycja do oceny, nie zmiana planu. Decyzja należy do Ciebie i trenera.','To propozycja do oceny, nie zmiana planu. Decyzja należy do Ciebie.'))
  // Propozycja powtarza tylko hipotezy i rady. Zdrowotna jest wtedy, gdy podstawą były sen, HRV albo tętno spoczynkowe.
  return {...w.koniec(),zdrowie:baza===dlaczego&&b.zdrowie===true}
}
async function interwaly(d,tekst=''){
  const s=await sesjeZSeria(d,{dzien:d.kiedy?.dzien??null,tygodni:d.kiedy?4:0})
  if(!s)return null
  const w=wynik(d.trener),j=s.sesje[0]?.j??null,o=s.sesje[0]?.o??null
  if(!o&&d.kiedy){
    w.F('Z dnia '+d.kiedy.dzien+' nie widzę jednostki z planu, która ma zapisaną serię powtórzeń.')
    w.R('Wczytaj plik z zegarka do jednostki z planu. Wtedy rozbiorę serię na powtórzenia.')
    return w.koniec()
  }
  if(!o){
    const calosc=await jeden.serieWCalosci(d,tekst)
    if(calosc)return calosc
    w.F('W tym tygodniu nie widzę jednostki z planu, która ma zapisaną serię powtórzeń.')
    w.R('Wczytaj plik z zegarka do jednostki z planu. Wtedy rozbiorę serię na powtórzenia.')
    return w.koniec()
  }
  const seria=o.serie[0],pow=o.wpisy.filter(x=>x.etap===seria.etap&&x.tempo>0).sort((a,b)=>a.raz-b.raz)
  w.F('Trening '+j.typ+' z '+j.data+': '+ile(seria.zapisano,'powtórzenie','powtórzenia','powtórzeń')+', średnie tempo serii '+tempo(seria.tempo)+'.')
  if(pow.length<2){
    w.U('Tempo ma tylko '+ile(pow.length,'powtórzenie','powtórzenia','powtórzeń')+', więc nie porównam ich między sobą.')
    return w.koniec()
  }
  const {najszybsze:naj,najwolniejsze:slab,pierwsze,ostatnie,rozrzut,trend}=miarySerii(pow)
  w.F('Najlepsze powtórzenie: nr '+naj.raz+', '+tempo(naj.tempo)+'. Najwolniejsze: nr '+slab.raz+', '+tempo(slab.tempo)+'. Pierwsze '+tempo(pierwsze.tempo)+', ostatnie '+tempo(ostatnie.tempo)+'.')
  if(seria.wCelu!=null)w.F('W zadanym zakresie tempa: '+seria.wCelu+' z '+seria.zTempem+'.')
  const kad=pow.filter(x=>x.kadencja>0),moc=pow.filter(x=>x.moc>0)
  if(kad.length)w.F('Kadencja na powtórzeniach: średnio '+Math.round(srednia(kad.map(x=>x.kadencja)))+'.')
  if(moc.length)w.F('Moc na powtórzeniach: średnio '+Math.round(srednia(moc.map(x=>x.moc)))+' W.')
  if(!kad.length&&!moc.length)w.U('Plik nie niesie kadencji ani mocy dla tych powtórzeń.')
  const t=w.trener?null:await d('odcinki-tetno',j.id),hr=(t?.wpisy??[]).filter(x=>x.etap===seria.etap&&x.tetno>0).sort((a,b)=>a.raz-b.raz)
  if(hr.length>=2){
    w.zdrowie()
    w.F('Tętno na powtórzeniach: od '+hr[0].tetno+' na pierwszym do '+hr.at(-1).tetno+' na ostatnim.')
  }
  if(rozrzut<PROGI.rowne)w.H('Tempo było równe: rozrzut między powtórzeniami to '+(rozrzut*100).toFixed(1).replace('.',',')+'%.')
  else if(trend>=PROGI.spadek)w.H('Tempo spadało w trakcie serii: ostatnie powtórzenie było o '+Math.round(ostatnie.tempo-pierwsze.tempo)+' s/km wolniejsze od pierwszego. Możliwe, że początek był za szybki.')
  else if(trend<=-PROGI.spadek)w.H('Koniec był szybszy niż początek: ostatnie powtórzenie o '+Math.round(pierwsze.tempo-ostatnie.tempo)+' s/km szybsze od pierwszego. Zapas na końcu sugeruje, że początek był ostrożny.')
  else w.H('Tempo falowało (rozrzut '+(rozrzut*100).toFixed(1).replace('.',',')+'%), ale bez wyraźnego spadku ani narastania.')
  w.RT(trend>=PROGI.spadek?'Warto ustawić pierwsze powtórzenie wolniej albo skrócić serię.':seria.wCelu!=null&&seria.wCelu===seria.zTempem&&rozrzut<PROGI.rowne?'Seria wykonana w całości i równo: zakres tempa można rozważyć do podniesienia.':'Rozkład powtórzeń jest materiałem do ustawienia kolejnej serii.')
  w.R(trend>=PROGI.spadek?'Na kolejnej takiej jednostce zacznij pierwsze powtórzenie w wolniejszej granicy zakresu.'
    :seria.wCelu!=null&&seria.wCelu===seria.zTempem&&rozrzut<PROGI.rowne?'Wszystko w zakresie i równo. Zapytaj trenera, czy zakres tempa nie jest już za łatwy.':'Pokaż trenerowi rozkład powtórzeń. To dobry materiał do ustawienia kolejnej serii.')
  return w.koniec()
}

// Czy kilometraż rośnie za szybko. Ocenę daje sygnał One (próg i warunki w forma.mjs). Wiesław pokazuje tygodnie i mówi, co sygnał widzi.
async function kilometraz(d){
  const f=await d('forma')
  if(!f)return null
  const w=wynik(d.trener),zamkniete=f.tygodnie.filter(t=>!t.trwa),ost=zamkniete.slice(-5),trwa=f.tygodnie.find(t=>t.trwa)
  if(!ost.some(t=>t.metry>0)&&!trwa?.metry){
    w.F('W ostatnich tygodniach nie ma w dzienniku biegów z dystansem.')
    return w.koniec()
  }
  w.F('Kilometry w ostatnich tygodniach: '+ost.map(t=>km(t.metry)).join(', ')+'.'+(trwa?' Bieżący tydzień: '+km(trwa.metry)+' (trwa).':''))
  const s=f.sygnaly.find(x=>x.rodzaj==='szybki wzrost kilometrów'),dwa=ost.slice(-2),p=dwa.length===2?proc(dwa[1].metry,dwa[0].metry):null
  if(p!==null)w.F('Ostatni zamknięty tydzień wobec poprzedniego: '+zmiana(p)+'.')
  if(s){
    w.F('One zgłasza szybki wzrost kilometrów: '+opisSygnalu(s)+'.')
    w.H('Taki skok objętości zwiększa ryzyko przeciążenia, zwłaszcza gdy dochodzą mocne jednostki.')
    w.R('Omów z trenerem lżejszy tydzień albo zatrzymanie objętości na obecnym poziomie.')
    w.RT('Rozważ lżejszy tydzień albo zatrzymanie objętości na obecnym poziomie.')
  }else{
    const pelne=zamkniete.slice(-4).filter(t=>t.metry>0).length
    if(pelne<4)w.U('Sygnał szybkiego wzrostu w One potrzebuje czterech kolejnych tygodni z biegami. '+w.t('Masz','Zawodnik ma')+' '+pelne+', więc na razie nie może zadziałać.')
    else w.H('Sygnał szybkiego wzrostu w One jest cichy, więc w tych danych nie widzę zbyt szybkiego przyrostu.')
    w.R('Trzymaj równy przyrost i oznaczaj rodzaj biegu, żeby obciążenie liczyło się w całości.')
  }
  const z=f.sygnaly.find(x=>x.rodzaj==='zmęczenie wyraźnie nad formą')
  if(z)w.H('Dodatkowo zmęczenie jest wyraźnie nad formą ('+opisSygnalu(z)+').')
  return w.koniec()
}

// Co omówić z trenerem: lista tematów, każdy z liczbą, z której wynika.
async function zTrenerem(d){
  const f=await d('forma'),o=await d('okres','tydzien'),s=await d('starty')
  if(!f&&!o&&!s)return null
  const w=wynik(d.trener)
  for(const z of f?.sygnaly??[])if(opisSygnalu(z))w.F('Sygnał One: '+z.rodzaj+' ('+opisSygnalu(z)+').')
  if(f&&['braki','cisza'].includes(f.forma.stan))w.F(formaOpis(f.forma,w.trener))
  if(o?.okres.plan.niewykonane>0)w.F('W tym tygodniu '+ile(o.okres.plan.niewykonane,'jednostka z planu jest niewykonana','jednostki z planu są niewykonane','jednostek z planu jest niewykonanych')+'.')
  if(o?.okres.plan.brakDanych>0)w.F(ile(o.okres.plan.brakDanych,'jednostka z planu czeka','jednostki z planu czekają','jednostek z planu czeka')+' na rozliczenie: wykonana czy nie.')
  const start=najblizszy(s,'')
  if(start&&dni(s.dzis,start.dzien)<=PROGI.start)w.F('Start '+start.nazwa+' za '+ile(dni(s.dzis,start.dzien),'dzień','dni','dni')+': warto ustalić ostatnie jednostki i tempo startowe.')
  if(!w.ma('fakt')){
    w.F('Nie widzę w danych niczego pilnego: sygnały One są ciche, a plan tygodnia jest rozliczony.')
    w.R('Na rozmowę z trenerem zostaje to, czego liczby nie pokażą: jak się czujesz na treningach i co Ci w planie nie pasuje.')
  }else w.R('Te punkty możesz przekazać trenerowi w Wiadomościach. Zacznij od pierwszego.')
  return w.koniec()
}

async function regularnosc(d){
  const f=await d('forma')
  if(!f)return null
  const w=wynik(d.trener),z=f.tygodnie.filter(t=>!t.trwa),aktywne=z.filter(t=>t.dni>0)
  w.F('Z ostatnich '+ile(z.length,'zamkniętego tygodnia','zamkniętych tygodni','zamkniętych tygodni')+' trening jest w '+aktywne.length+'.'+(aktywne.length?' W tych tygodniach średnio '+(srednia(aktywne.map(t=>t.dni))).toFixed(1).replace('.',',')+' dnia z treningiem.':''))
  const puste=z.filter(t=>!t.dni).map(t=>t.od)
  if(puste.length&&aktywne.length)w.F('Tygodnie bez żadnego wpisu zaczynały się: '+puste.slice(-4).join(', ')+'.')
  const przerwa=f.sygnaly.find(x=>x.rodzaj==='nagła przerwa')
  if(przerwa)w.H('One zgłasza nagłą przerwę ('+opisSygnalu(przerwa)+').')
  else if(aktywne.length===z.length&&z.length>=4)w.H('Żaden tydzień nie jest pusty. Regularność to zwykle najpewniejsza droga do postępu.')
  if(!aktywne.length)w.R('Zacznij od zapisania pierwszego treningu. Po kilku tygodniach pokażę rytm.')
  return w.koniec()
}

async function regeneracja(d){
  const r=await d('regeneracja'),w=wynik(d.trener)
  if(!r){
    w.U('Nie mam danych o śnie, HRV ani tętnie spoczynkowym. One przyjmuje je dopiero po Twojej osobnej zgodzie na ten rodzaj danych.')
    return w.koniec()
  }
  // Puste pomiary to nie dane o zdrowiu: odpowiedź „za mało pomiarów” może zostać w pamięci.
  if(Object.values(r.trendy).some(t=>t.tydzien.pomiarow>0||t.wczesniej.pomiarow>0))w.zdrowie()
  for(const [n,nazwa,f] of [['sen','Sen',godz],['hrv','HRV',String],['tetno','Tętno spoczynkowe',String]]){
    const t=r.trendy[n]
    if(t.tydzien.srednia==null)w.U(nazwa+': za mało pomiarów z ostatnich 7 dni (mam '+(t.tydzien.pomiarow??0)+', potrzebuję 4).')
    else w.F(nazwa+': średnio '+f(t.tydzien.srednia)+' z ostatnich 7 dni'+(t.wczesniej.srednia!=null?', wcześniej '+f(t.wczesniej.srednia)+'.':'. Wcześniejszych pomiarów jest za mało na porównanie.'))
  }
  w.U('To zestawienie Twoich pomiarów, a nie ocena zdrowia.')
  return w.koniec()
}

async function zywienie(d){
  const z=await d('zywienie'),w=wynik(d.trener)
  if(!z){
    w.U('Nie mam dostępu do Twojego dziennika żywieniowego. One przyjmuje te dane dopiero po Twojej osobnej zgodzie.')
    return w.koniec()
  }
  const dni=z.dni.filter(x=>x.kcal>0),dzis=z.dni.find(x=>x.data===z.dzis)
  if(!dni.length){
    w.F('W ostatnich 7 dniach nie ma w dzienniku żywieniowym posiłków z energią.')
    return w.koniec()
  }
  w.zdrowie()
  if(dzis?.kcal>0)w.F('Dziś zapisane: '+Math.round(dzis.kcal)+' kcal'+(dzis.cel?' przy celu '+Math.round(dzis.cel)+' kcal.':'. Nie masz ustawionego celu energii.'))
  else w.F('Dziś nie ma jeszcze zapisanych posiłków.')
  w.F('Dni z zapisami w ostatnim tygodniu: '+dni.length+' z '+z.dni.length+', średnio '+Math.round(srednia(dni.map(x=>x.kcal)))+' kcal w dniach z zapisem.')
  if(dni.length<z.dni.length)w.U('Dni bez zapisu nie liczę jako zera: po prostu ich nie znam.')
  w.U('Nie oceniam diety i nie układam jadłospisu. Od tego jest dietetyk.')
  return w.koniec()
}

async function realizacja(d,tekst){
  const o=await d('okres',/miesiac/.test(tekst)?'miesiac':'tydzien')
  if(!o)return null
  const w=wynik(d.trener),p=o.okres.plan,nazwa=o.rodzaj==='miesiac'?'miesiącu':'tygodniu'
  // Raport okresu kończy się na dzisiaj, bo porównuje go z poprzednim. O tym, co jeszcze czeka w tym tygodniu, wie dopiero plan.
  const dalej=nazwa==='tygodniu'?(await d('plan-tygodnia'))?.jednostki?.filter(j=>j.stan==='zaplanowany').length??0:0
  if(!p.jednostek&&!dalej){
    w.F('W tym '+nazwa+' ('+o.okres.od+' do '+o.okres.do+') '+w.t('nie masz jednostek w planie.','zawodnik nie ma jednostek w planie.'))
    return w.koniec()
  }
  w.F('Plan w tym '+nazwa+' ('+o.okres.od+' do '+o.okres.do+'): '+ile(p.jednostek,'jednostka','jednostki','jednostek')+', wykonane '+p.wykonane+', niewykonane '+p.niewykonane+(p.przedNami&&nazwa==='miesiącu'?', na dziś zostało '+p.przedNami:'')+'.')
  if(dalej)w.F(w.t('Przed Tobą','Do wykonania')+' do niedzieli: '+ile(dalej,'jednostka','jednostki','jednostek')+'.')
  if(p.brakDanych)w.U(ile(p.brakDanych,'jednostka nie jest rozliczona','jednostki nie są rozliczone','jednostek nie jest rozliczonych')+'. '+w.t('Dopóki tego nie zaznaczysz, nie wiem, czy zostały wykonane.','Nie wiadomo, czy zostały wykonane.'))
  w.F('Poza planem i z planem łącznie: '+ile(o.okres.bieg.ile??0,'bieg','biegi','biegów')+', '+km(o.okres.bieg.metry??0)+'.')
  if(p.niewykonane>0)w.R('Opuszczonych jednostek nie nadrabiaj na własną rękę. Zapytaj trenera, które są ważne.')
  return w.koniec()
}

async function rok(d){
  const r=await d('rok')
  if(!r||!r.rok)return null
  const w=wynik(d.trener)
  if(!r.teraz.biegow){
    w.F('W '+r.rok+' roku '+w.t('nie masz jeszcze biegów w dzienniku.','zawodnik nie ma jeszcze biegów w dzienniku.'))
    return w.koniec()
  }
  w.F('Rok '+r.rok+': '+ile(r.teraz.biegow,'bieg','biegi','biegów')+', '+km(r.teraz.metry??0)+'.'+(r.pierwszy?' Pierwszy bieg w dzienniku: '+r.pierwszy+'.':''))
  if(r.poprzednio?.biegow)w.F('Rok wcześniej do tego samego dnia: '+ile(r.poprzednio.biegow,'bieg','biegi','biegów')+', '+km(r.poprzednio.metry??0)+' (zmiana kilometrów: '+zmiana(proc(r.teraz.metry??0,r.poprzednio.metry??0))+').')
  else w.U('Nie mam biegów z poprzedniego roku, więc nie porównam lat.')
  return w.koniec()
}

async function tempoSpokojne(d){
  const f=await d('forma'),t=await d('ostatnie-treningi')
  if(!f&&!t)return null
  const w=wynik(d.trener),o=biegi(t)[0]
  if(f?.profil?.tempoSpokojne)w.F(w.t('Twoje tempo spokojne','Tempo spokojne zawodnika')+' z ostatnich tygodni: '+tempo(f.profil.tempoSpokojne.tempo)+' ('+ile(f.profil.tempoSpokojne.biegow,'bieg','biegi','biegów')+').')
  else w.U('Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach.')
  if(o)w.F('Ostatni bieg: '+o.dzien+', '+(o.rodzaj??'bez oznaczonego rodzaju')+', '+km(o.metry)+', tempo '+tempo(tempoBiegu(o))+'.')
  w.U('Kadencję, moc i tempo powtórzeń czytam z pliku jednostki z planu. Zapytaj o interwały.')
  return w.koniec()
}

// Składanie kilku reguł w jedną odpowiedź: każde zdanie raz, części w stałej kolejności.
async function zloz(d,tekst,reguly){
  const czesci=[]
  for(const r of reguly){
    const w=await r(d,tekst)
    for(const c of w?.czesci??[])if(!czesci.some(x=>x.tekst===c.tekst))czesci.push(c)
  }
  return czesci.length?{czesci:uloz(czesci),zdrowie:false}:null
}
// Raport: nic nie zapisuje i niczego nie wysyła. To gotowe zestawienie do przeczytania albo skopiowania.
const raport=(d,tekst)=>/tydzien|tygodni/.test(tekst)?zloz(d,tekst,[realizacja,kilometraz]):zloz(d,tekst.includes('miesiac')?tekst:tekst+' miesiac',[postepy,realizacja,formaPrzedStartem])
// Szkic odcinka podcastu z liczb tygodnia. Segmenty to fakty z dziennika; reszta należy do człowieka, który nagrywa.
async function scenariuszPodcastu(d){
  const t=await d('ostatnie-treningi'),s=await d('starty'),f=await d('forma')
  if(!t)return null
  const w=wynik(d.trener),start=najblizszy(s,''),o=biegi(t)[0]
  if(!t.bieg?.ile&&!o){
    w.U('Na odcinek nie ma jeszcze materiału: w dzienniku nie ma biegów z tego tygodnia.')
    return w.koniec()
  }
  w.F('Wstęp: tydzień od '+t.tydzienOd+', '+ile(t.bieg.ile??0,'bieg','biegi','biegów')+' i '+km(t.bieg.metry??0)+' w nogach.')
  if(o)w.F('Trening tygodnia: '+o.dzien+', '+(o.rodzaj??'bieg')+', '+km(o.metry)+' w tempie '+tempo(tempoBiegu(o))+'.')
  if(f?.forma.stan==='policzona'&&f.forma.dzis)w.F('Forma: CTL '+lp(f.forma.dzis.ctl)+', TSB '+lp(f.forma.dzis.tsb)+'.')
  if(start)w.F('Przed nami: '+start.nazwa+', '+start.dzien+', za '+ile(dni(s.dzis,start.dzien),'dzień','dni','dni')+'.')
  w.F('Zakończenie: pytanie do słuchaczy o ich tydzień.')
  w.R('To szkic z liczb. Opowieść, anegdota i głos są Twoje.')
  w.RT('To szkic z liczb zawodnika. Przed nagraniem zapytaj go o zgodę na użycie.')
  return w.koniec()
}
// Trening w World: propozycja dystansu i tempa z planu na dziś i z tempa spokojnego. Niczego nie uruchamia: start należy do człowieka w World.
async function treningWWorld(d){
  const p=await d('plan-tygodnia'),f=await d('forma')
  if(!p&&!f)return null
  const w=wynik(d.trener),dzis=(p?.jednostki??[]).find(j=>j.data===p.dzis&&j.stan!=='odpoczynek'&&j.metry>0),ts=f?.profil?.tempoSpokojne?.tempo??null
  const metry=dzis?.metry??5000
  w.F(dzis?'Na dziś w planie: '+dzis.typ+' '+km(dzis.metry)+'. Tyle proponuję przebiec w World.':'Na dziś nie ma biegu w planie, więc proponuję krótkie '+km(metry)+' w World.')
  if(ts)w.F(w.t('Twoje tempo spokojne','Tempo spokojne zawodnika')+' z ostatnich tygodni to '+tempo(ts)+'. Takie ustawiam jako tempo odniesienia.')
  else w.U('Nie mam tempa spokojnego z dziennika, więc World wystartuje bez tempa odniesienia.')
  w.U('Metry z World są wirtualne. Do dziennika trafi tylko to, co naprawdę przebiegniesz.')
  w.R('Trening zaczyna się dopiero po Twoim „Rozpocznij” w World. Ja tylko podaję ustawienia.')
  const k=w.koniec()
  return {...k,world:{metry,tempo:ts,zrodlo:dzis?'plan':'domyslny'}}
}
// Czy dzisiejszy trening nie jest za ciężki. Wiesław pokazuje plan i formę, którą policzyło One. O tym, jak są nogi, wie tylko człowiek.
async function ciezar(d,tekst=''){
  const p=await d('plan-tygodnia'),f=await d('forma')
  if(!p&&!f)return null
  const w=wynik(d.trener),dzis=(p?.jednostki??[]).filter(j=>j.data===p.dzis&&j.stan!=='odpoczynek'),x=f?.forma?.dzis
  if(p)w.F(dzis.length?'Dziś w planie: '+dzis.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.':'Dziś nie ma treningu w planie.')
  if(x){
    w.F('Świeżość (TSB) to dziś '+(x.tsb>0?'+':'')+lp(x.tsb)+', czyli forma '+lp(x.ctl)+' minus zmęczenie '+lp(x.atl)+'.')
    w.H(x.tsb>=5?'Liczby mówią o wypoczęciu, więc ten trening nie powinien wejść ciężej niż zwykle.':x.tsb>-15?'Liczby mówią o zwykłym obciążeniu, bez alarmu.':'Zmęczenie jest dziś dużo wyżej niż forma, więc ten trening może wejść ciężej niż zwykle.')
  }else if(f&&formaOpis(f.forma,w.trener))w.U(formaOpis(f.forma,w.trener))
  for(const z of f?.sygnaly??[])if(opisSygnalu(z))w.H('One zgłasza: '+z.rodzaj+' ('+opisSygnalu(z)+').')
  if(p&&!dzis.length&&/odpocz|odpu(sc|szcz)/.test(tekst))w.R('Odpoczynek mieści się dziś w planie, więc niczego nie tracisz. Jeśli chcesz się ruszyć, wystarczy spacer albo lekka mobilność.')
  else w.R('Zrób rozgrzewkę i dopiero wtedy zdecyduj. Jeśli nogi nadal są ciężkie, skróć trening albo pobiegnij spokojnie i napisz trenerowi.')
  w.RT('Decyzja należy do Ciebie. Zapytaj zawodnika, jak czuje się po rozgrzewce.')
  return w.koniec()
}
// Karta zawodnika: odpowiedź na pytanie ogólne trenera („co u niej?”). Forma, kilometraż i plan tygodnia w jednym miejscu.
async function karta(d,tekst){
  const czesci=[]
  for(const r of [formaPrzedStartem,kilometraz,realizacja]){
    const w=await r(d,tekst)
    for(const c of w?.czesci??[])if(!czesci.some(x=>x.tekst===c.tekst))czesci.push(c)
  }
  return czesci.length?{czesci:Object.keys(ETYKIETY).flatMap(r=>czesci.filter(c=>c.rodzaj===r)),zdrowie:false}:null
}
// Przebieg liczy sprzet.mjs, międzyczasy wyscig.mjs, a objętość i rekordy siły silownia.mjs. Te same funkcje pracują na ekranach.
async function butyISprzet(d,tekst){
  const s=await d('sprzet')
  if(!s)return null
  const w=wynik(d.trener),buty=/\bbut/.test(tekst),l=s.sprzet.filter(x=>!buty||x.rodzaj==='Buty')
  if(!l.length){
    w.U(w.t('Nie masz zapisan'+(buty?'ych butów':'ego sprzętu')+'. Dodasz to w „Sprzęt”.','Nie widzę zapisan'+(buty?'ych butów':'ego sprzętu')+' tego zawodnika.'))
    return w.koniec()
  }
  for(const x of l.slice(0,6))w.F(x.nazwa+': '+km(x.razem)+(x.limit?' z '+km(x.limit):', bez ustawionego limitu')+'.')
  const zuzyte=l.filter(x=>['po limicie','blisko limitu'].includes(x.stan))
  if(zuzyte.length)w.R('Limit wybierasz sam. Przy „'+zuzyte[0].nazwa+'” '+(zuzyte[0].stan==='po limicie'?'jest już przekroczony, obejrzyj podeszwę i zdecyduj o wymianie.':'zbliża się koniec, pomyśl o następnej parze.'))
  w.U('Przebieg bierze się z dziennika. Trening bez dystansu nic do niego nie dodaje.')
  return w.koniec()
}
async function wyjazdy(d){
  const s=await d('przerwy')
  if(!s)return null
  const w=wynik(d.trener),l=s.przerwy.filter(x=>x.do>=d.dzis).sort((a,b)=>a.od<b.od?-1:1)
  if(!l.length)w.F('W kalendarzu nie ma zaplanowanej niedostępności, wyjazdu ani obozu.')
  for(const x of l.slice(0,4))w.F(x.rodzaj+(x.nazwa?' „'+x.nazwa+'”':'')+': '+x.od+' do '+x.do+(x.od<=d.dzis?', trwa.':', za '+ile(dni(d.dzis,x.od),'dzień','dni','dni')+'.'))
  if(l.length)w.RT('Sprawdź w kalendarzu okresu, czy w tych dniach nie stoi mocny trening.')
  return w.koniec()
}
async function planNaStart(d){
  const s=await d('plany-startow')
  if(!s)return null
  const w=wynik(d.trener),p=s.plany.filter(x=>x.dzien>=d.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
  if(!p){
    w.U(w.t('Nie masz jeszcze planu na żaden nadchodzący start. Ułożysz go w „Starty”, w karcie startu.','Zawodnik nie ma planu na żaden nadchodzący start.'))
    return w.koniec()
  }
  const o=odliczanie(d.dzis,p.dzien)
  w.F(p.nazwa+', '+p.dzien+', '+km(p.metry)+(o.dni?', za '+ile(o.dni,'dzień','dni','dni'):', dziś')+'. '+PRIORYTETY[p.priorytet]+'.')
  w.F('Rozkład: '+STRATEGIE[p.strategia].nazwa.toLowerCase()+(p.cel?', cel '+czas(p.cel):'')+'.')
  if(p.cel){
    let m=null
    try{m=miedzyczasy({metry:p.metry,cel:p.cel,strategia:p.strategia,rozrzut:p.rozrzut,punkty:p.punkty})}catch{}
    if(m){
      const polowa=m.odcinki.findLast(x=>x.do<=p.metry/2)
      if(polowa)w.F('Na '+km(polowa.do)+' plan pokazuje '+czas(Math.round(polowa.narastajaco))+'.')
    }else w.U('Postoje zajmują cały czas celu, więc międzyczasów nie da się policzyć.')
  }else w.U('Bez celu czasowego nie ma międzyczasów.')
  if(p.punkty.length)w.F('Punkty na trasie: '+p.punkty.length+', pierwszy na '+km(p.punkty[0].metr)+' ('+p.punkty[0].nazwa+').')
  if(p.brakuje.length)w.R('Do spakowania zostało: '+p.brakuje.slice(0,6).join(', ')+'.')
  return w.koniec()
}
async function trenujeSile(d){
  const s=await d('silownia')
  if(!s)return null
  const w=wynik(d.trener),l=[...s.sesje].sort((a,b)=>a.dzien<b.dzien?1:-1),o=l[0]
  if(!o){
    w.U('Nie ma jeszcze zapisanego treningu siłowego z seriami.')
    return w.koniec()
  }
  const x=objetosc(o)
  w.F('Ostatni trening siłowy: '+o.dzien+', '+o.nazwa+', '+ile(x.serii,'seria','serie','serii')+(x.kg?', łącznie '+x.kg.toLocaleString('pl-PL')+' kg':'')+'.')
  if(x.bezCiezaru)w.U('Serii bez wpisanego ciężaru: '+x.bezCiezaru+'. Nie liczą się do kilogramów.')
  for(const r of rekordySily(l).filter(r=>r.ciezar).slice(0,5))w.F(r.nazwa+': najcięższa seria '+lp(r.ciezar.wartosc)+' kg × '+r.ciezar.powt+' ('+r.ciezar.dzien+').')
  return w.koniec()
}
// Kolejność ma znaczenie: pytanie „dlaczego” wygrywa z tematem, o który pyta.
const pro=regulyPro({wynik,tempo,ile,lp,srednia,km,godz,czas,formaOpis,NIE_MEDYCZNE}),jeden=regulyTreningu({wynik,tempo,ile,lp,srednia,km,czas,opisSygnalu})
// Jeden trening z dziennika, porównania i odczucia. Ta sama droga dla zawodnika (wprost.mjs) i dla trenera pytającego o jedną osobę.
export async function oTreningu(t,slowa,daj){
  const w=await jeden.oTreningu(t,slowa,daj,(d,{ocena})=>ocena?pro.analizaTreningu(d):pro.opowiedzTrening(d))
  if(w?.zdanie)return {tresc:w.zdanie}
  // Jeden albo dwa fakty i nic więcej to zwykłe zdanie, a nie analiza z podpisami.
  if(w&&w.czesci.length<3&&w.czesci.every(c=>c.rodzaj==='fakt'))return {tresc:w.czesci.map(c=>c.tekst).join(' '),...(!daj.trener&&w.zdrowie===true?{zdrowie:true}:{}),...(w.sygnaly?.length?{sygnaly:w.sygnaly}:{})}
  return w?{tresc:tresc(w.czesci),czesci:w.czesci,...(!daj.trener&&w.zdrowie===true?{zdrowie:true}:{}),...(w.sygnaly?.length?{sygnaly:w.sygnaly}:{})}:null
}
export const poCo=jeden.poCo
const REGULY=[
  [/tydzien|tygodni|\bdni\b/,async(d,tekst)=>{const x=await tydzienWprost(d,tekst);return x?{czesci:[{rodzaj:'fakt',tekst:x}]}:null}],
  [/\braport|podsumuj|podsumowani/,raport],
  [/podcast|scenariusz/,scenariuszPodcastu],
  [/\bbut(y|ow|ach|om|ami)\b|\bsprzet/,butyISprzet],
  [/\boboz|\bwyjazd|niedostepn|\burlop/,wyjazdy],
  [/plan\w* na (start|zawody|wyscig|bieg)\b|strategi|miedzyczas|punkt\w* (kontroln|odzywcz)/,planNaStart],
  [/silown|trening\w* silow|\bprzysiad|martw\w* ciag|\bprogres\w* (cwicz|ciezar)|\bcwiczeni\w*\b.*\bprogres/,trenujeSile],
  [/\bworld\b|jezior|swietlik|wirtualn/,treningWWorld],
  // Sport Intelligence Pro (etap 9): wyraźna prośba o analizę wygrywa z krótką odpowiedzią na ten sam temat.
  [/\banaliz\w* .*(trening|bieg|jednostk|interwal)|przeanalizuj|rozbierz|rozloz\w* .*(trening|bieg)|\bsplit|\bdryf|rowno (pobieg|biegl|poszl)|(pobieg|biegl|poszl)\w* rowno|stabiln\w* temp|rownomiern/,pro.analizaTreningu],
  [/obciazeni\w*.*regenerac|regenerac\w*.*obciazeni|czy .{0,24}regeneruj|nadaz\w* z regenerac|regenerac\w* nadaz|\bprzemecz/,pro.regeneracjaObciazenie],
  // „Jak mi dzisiaj poszło?”: krótka opowieść o ostatnim treningu, gdy są okrążenia. Bez nich pytanie idzie dalej, do dziennika.
  [/\bjak (mi |nam |jej |jemu |mu |im )?(dzis\w* |wczoraj\w* |ostatnio )?(poszlo|poszedl|poszla|wypadl\w*|bylo)\b(?!.*interwal)|\bjak (ci sie|sie) podobal/,pro.opowiedzTrening],
  [/dlugotermin|dlugofalow|\btrend|ostatni\w* (trzy|3|dwa|2|kilka) miesi|\bkwartal|12 tygodni|kilkanascie tygodni|blok\w* (trening|budowa|przygotow)|\bbloki\b|obciazeni\w* w czasie|jak (mi |jej |mu )?idzie (trening|przygotowani)|po przerwie/,pro.analizaDlugoterminowa],
  [/dlaczego|czemu|gorzej|slabo|slabiej|nie poszl|ciezko mi/,dlaczego],
  [/omowi|porozmawia|z trenerem|trenerowi|zapytac trenera/,zTrenerem],
  [/\b(dam rade|pobiegne|zlam\w*|zejde|zejsc|przebiegne)\b.*(dych|maraton|\bpiatke|\b\d+ ?km\b|\bstart|\bzawod(?!ni))|(dych|maraton|\bpiatke)\w*.*(ponizej|\bmin|\bw \d)/,formaPrzedStartem],
  [/za ciezk|zbyt ciezk|za trudn|dam rade|odpu(sc|szcz)|odpocz(ac|ne)|zmeczon|nie mam sil/,ciezar],
  [/\bform\w*\b.*(w porownaniu|\bniz\b|zeszl|ubiegl|poprzedni|miesiac temu)|(zeszl|ubiegl|poprzedni)\w* miesiac\w*.*\bform/,postepy],
  [/forma|gotow|przygotowan|szans|prognoz|jaki czas|przed (pol)?maraton|przed start|przed zawod/,formaPrzedStartem],
  [/postep|poprzedni\w* miesiac|w porownaniu|miesiac temu/,postepy],
  [/interwal|odcink|powtorzen|seri[ieaą]|\b(rytm|podbieg)\w*\b.*\b(najlep|najszyb|wyszl|poszl)/,interwaly],
  [/najdluzsz/,najdluzszy],
  [/kilometraz|zbyt szybko|za szybko|za duzo|za malo|zwieksz|przyrost|przeciaz/,kilometraz],
  [/\bsen\b|\bsnu\b|spie|spalem|spalam|hrv|regenerac|wypoczet|tetno spoczynk/,regeneracja],
  [/jedzen|jadl|zjadl|zywien|kalori|kcal|posil|diet/,zywienie],
  [/realizac|wykonani|ile z planu|plan\w* (w tym )?miesiac/,realizacja],
  [/(\bile\b|kilomet|przebieg|bieg).*\b(styczniu|lutym|marcu|kwietniu|maju|czerwcu|lipcu|sierpniu|wrzesniu|pazdzierniku|listopadzie|grudniu)\b/,miesiacZNazwy],
  [/(\bile\b|kilomet|przebieg).*(miesiac|(zeszl|ubiegl|poprzedni|minion)\w* (tydzien|tygodni))/,sumaOkresu],
  [/regularn|systematy|jak czesto|ile razy(?!.*(tym tygodni|dzis|wczoraj))/,regularnosc],
  [/(?<!(nowego|siego) )\brok\w*|histori|sezon|od kiedy/,rok],
  [/tempo|kadenc|\bmoc\b/,tempoSpokojne]
]
// Części w stałej kolejności: fakty, hipotezy, rekomendacje, uwagi.
export const uloz=czesci=>Object.keys(ETYKIETY).flatMap(r=>czesci.filter(c=>c.rodzaj===r))
export const tresc=czesci=>{
  return Object.keys(ETYKIETY).map(r=>[r,czesci.filter(c=>c.rodzaj===r).map(c=>c.tekst)]).filter(([,l])=>l.length).map(([r,l])=>ETYKIETY[r]+': '+l.join(' ')).join('\n')
}
// daj(nazwa,arg) → wynik odczytu albo null, gdy serwer go nie oddał. Zwraca {tresc,czesci,zdrowie} albo null (pytanie nie dla tej warstwy).
// Reguły, które są wyłącznie sprawą zawodnika: jego rozmowa z trenerem, jego sen i jego jedzenie. Trener ich nie ma.
const TYLKO_ZAWODNIK=new Set([zTrenerem,regeneracja,zywienie,pro.regeneracjaObciazenie])
// Dopytania z rozmowy (rozmowa.mjs): tryb i temat przychodzą ze stanu rozmowy, nie ze słów tego jednego zdania.
const DOPYTANIA=async(daj,t)=>daj.tryb==='zmiana'&&daj.temat?coZmienic(daj,t):daj.temat==='interwaly'&&daj.tryb==='porownanie'?interwalyPorownanie(daj):daj.temat==='interwaly'&&daj.tryb==='tetno'?interwalyTetno(daj):null
// Pytania trenera o rzeczy, których ta rozmowa nie podaje albo których One nie wie. Wcześniej każde z nich dostawało ogólne podsumowanie formy.
const POZA_ROZMOWA=[
  [/\brozm\w*\b.*\b(wieslaw|czeslaw|tob(a|ie))|\b(powiedzial|powiedziala|mowil|mowila|pisal|pisala|zwierzal|zwierzala|pytal|pytala)\w*\b.*\b(ci|cie|tobie|wieslaw\w*|czeslaw\w*)\b/,
    'Rozmowy zawodnika ze mną należą do niego. Nie powtarzam z nich niczego i nie mówię, czy były.'],
  [/\bsen\b|\bsnu\b|\bspi(e|i)?\b|\bspal\w*|\bhrv\b|\bregenerac|\btetn|\bpuls|\bwag(a|e|i|ę)\b|\bwazy|\bschud|\bprzyty|\bjad(l|a)\w*|\bje\b|\bzjad|\bdiet|\bkalori|\bkcal|\bposil|\bzywi|\blek(i|ow|arstw\w*)?\b|\bciaz|\bchor(a|y|ob\w*)\b|\bzdrow|\bsamopoczu|\bczuje\b|\bhumor|\bnastroj|\bokres (jej|ma)|\bmiesiaczk/,
    'O zdrowiu, jedzeniu i samopoczuciu zawodnika w rozmowie nie mówię. Co Ci pokazuje, zobaczysz na jego ekranach: „Dziennik treningów” i „Forma i analiza”. O resztę zapytaj go wprost.'],
  [/\btelefon|\bnumer(u|em)?\b(?!.*startow)|\badres|\bmieszka|\be?-?mail|\burodz|\bile (ona |on )?ma lat|\bpesel|\brodzin|\bdziec(i|ko)\b|\bpracuje\b|\bzarabia|\bmaz\b|\bzona\b/,
    'Danych osobistych nie znam i nie podaję. Czytam plan, dziennik i starty, które zawodnik Ci pokazuje.'],
  [/\bkarnet|\bwejsc(ie|ia|iow)?\b|\bplatn|\bzaplac|\bskladk|\brezerwac/,'Karnetów, wejść i płatności w rozmowie o zawodniku nie widzę. Są w „Studio OS”, u recepcji.']
]
// Podsumowanie całej osoby jest odpowiedzią na pytanie ogólne albo sportowe. Na inne uczciwą odpowiedzią jest „nie wiem”.
const O_CALOSC=/^\W*(\w+\W*){0,1}$|\b(podsum|omow|omaw|opowiedz|przedstaw|kart(a|e)|slychac|nowego|sytuacj|stan|poradzi|radzi|trzyma|wyglad|trenuj|trenowa|trening|biega|bieg|cwicz|plan|km|kilomet|tydzien|tygodni|miesia|rok|sezon|form|start|zawod(?!ni)|wyscig|maraton|interwal|tempo|obciaz|zmecz|odpocz|regular|cel|rekord|wynik|postep|przygotow|dystans|gotow|uwag|uwaza|uwazn|problem|martw|zmieni|popraw|dalej|robic|zrobic|wiesz o|powiesz o|myslisz|sadzisz|rozmaw|rozmow)|\b(co|jak) (u|z|tam|tego)\b|\bjak (jej|mu|jemu|on|ona)?\W*(dzis\w* |ostatnio |teraz )?(idzie|leci|poszlo|jest)\b|\bi jak\b/
export async function odpowiedzSportowa(tekst,daj){
  const t=plaski(tekst)
  if(daj.tryb){
    const w=await DOPYTANIA(daj,t)
    if(w)return {tresc:tresc(w.czesci),czesci:w.czesci,zdrowie:!daj.trener&&w.zdrowie===true}
  }
  if(daj.trener){
    const trening=await oTreningu(t,plaski(daj.slowa??tekst),daj)
    if(trening)return {...trening,zdrowie:false}
    for(const [wzor,regula] of REGULY)if(!TYLKO_ZAWODNIK.has(regula)&&wzor.test(t)){
      const w=await regula(daj,t)
      if(w)return {tresc:tresc(w.czesci),czesci:w.czesci,zdrowie:false,...(w.world?{world:w.world}:{})}
    }
    // Proste pytanie („Co ma jutro?”, „Kiedy ma start?”) dostaje prostą odpowiedź. Karta jest dla pytań ogólnych i dla tych o sen czy jedzenie,
    // na które trener nie dostaje odpowiedzi.
    const prosta=REGULY.some(([w,r])=>TYLKO_ZAWODNIK.has(r)&&w.test(t))?null:await oZawodniku(tekst,daj)
    if(prosta)return {tresc:prosta,zdrowie:false}
    // Najpierw odczyt: bez dostępu do osoby Wiesław mówi o braku dostępu, a nie o tym, czego o niej nie wie.
    const w=await karta(daj,t)
    if(!w)return null
    const slowa=plaski(daj.slowa??tekst),poza=POZA_ROZMOWA.find(([wzor])=>wzor.test(slowa))
    if(poza)return {tresc:poza[1],zdrowie:false,brak:true}
    return O_CALOSC.test(slowa)?{tresc:tresc(w.czesci),czesci:w.czesci,zdrowie:false}:{tresc:'Tego o zawodniku nie wiem. Powiem, jak trenuje, co ma w planie, jaka jest jego forma i kiedy startuje.',zdrowie:false,brak:true}
  }
  for(const [wzor,regula] of REGULY)if(wzor.test(t)){
    const w=await regula(daj,t)
    if(w)return {tresc:tresc(w.czesci),czesci:w.czesci,zdrowie:w.zdrowie,...(w.world?{world:w.world}:{}),...(w.sygnaly?.length?{sygnaly:w.sygnaly}:{})}
  }
  return null
}
