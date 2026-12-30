// Dyrygent komunikatów w biegu: co powiedzieć, którym wariantem i kiedy milczeć. Działa w całości lokalnie, bez sieci i bez modelu.
// Wejście: zdarzenia semantyczne silnika Native Run (native-run/wzorzec/wieslaw.mjs, KOMUNIKATY.md) i kilka zdarzeń gospodarza
// (motywacja, marsz, ostatnie-metry, bezpieczeństwo). Dyrygent NIE liczy tempa ani dystansu i nie powtarza zdarzeń według własnego zegara.
// Wyjście: {mow:{id,tekst,mowa,plik,...}} albo {cisza:powód}. Każda cisza ma powód, żeby dało się ją sprawdzić.
import {bank,KATEGORIE,WERSJA_BANKU} from './bank.mjs'
import {doMowy} from '../rdzen/mowa.mjs'
import {los} from '../rdzen/tekst.mjs'

export const USTAWIENIA=Object.freeze({odstepMs:2500,znakMs:65,tempoMs:60000,niePowtarzajMs:20*60000,marszMs:5*60000,bezpieczenstwoMs:10*60000,poMowieMotywacjaMs:45000,
  motywacjaMs:[Infinity,Infinity,8*60000,5*60000],poznaOdMs:50*60000,
  sprzeczneMs:45000,gpsPrzypomnienieMs:4*60000,uciszenieMs:90000,pochwalaMs:[Infinity,Infinity,10*60000,5*60000],poKorekciePochwalaMs:90000})
// Tryby słuchawek. Cichy: tylko bezpieczeństwo i stan pomiaru. Oszczędny: to, co potrzebne do wykonania treningu. Standardowy: plus motywacja i pochwały. Rozmowny: to samo częściej.
export const TRYBY=Object.freeze({cichy:{cisza:true,gadatliwosc:1},oszczedny:{cisza:false,gadatliwosc:1},standardowy:{cisza:false,gadatliwosc:2},rozmowny:{cisza:false,gadatliwosc:3}})
const TEMPO=['tempo-za-szybko','tempo-za-wolno','tempo-ok','tempo-przyspiesz']
// Polecenia, które sobie przeczą. Drugie z pary nie pada, dopóki pierwsze jest świeże.
const PRZECIWNE={'tempo-za-szybko':'tempo-przyspiesz','tempo-przyspiesz':'tempo-za-szybko'}
// Zdarzenie → kategoria i typ. Funkcja dostaje zdarzenie i kontekst.
const MAPA={
  start:()=>['start','start'],
  kilometr:(z,k)=>['kilometry',z.dane?.szacowany||!k.gpsPewny?'kilometr-szacowany':'kilometr'],
  polowa:()=>['kilometry','polowa'],
  'przygotuj-zmiane':()=>['interwaly','przygotuj'],
  'poczatek-interwalu':()=>['interwaly','poczatek'],
  'poczatek-odcinka':z=>({rozgrzewka:['rozgrzewka','rozgrzewka'],przerwa:['przerwy','przerwa'],schlodzenie:['zakonczenie','schlodzenie'],praca:['interwaly','poczatek']})[z.dane?.rodzaj]??null,
  'koniec-interwalu':z=>z.dane?.ostatni?['interwaly','koniec']:null,
  'powyzej-celu':z=>['tempo-za-szybko',z.dane?.tempo?'tempo':'bez-liczby'],
  'ponizej-celu':z=>['tempo-za-wolno',z.dane?.tempo?'tempo':'bez-liczby'],
  'w-celu':()=>['tempo-ok','ok'],
  'utrata-gps':()=>['gps','utrata'],'powrot-gps':()=>['gps','powrot'],'gps-dlugo':()=>['gps','dlugo'],'gps-slaby':()=>['gps','slaby'],
  tryb:z=>['tryb',z.dane?.tryb??'standardowy'],'przerwano':()=>['tryb','przerwanie'],'bez-sieci':()=>['tryb','bez-sieci'],
  pauza:()=>['pauza','pauza'],wznowienie:()=>['pauza','wznowienie'],przerwa:()=>['pauza','przerwa-pomiaru'],
  'koniec-planu':()=>['zakonczenie','koniec-planu'],koniec:()=>['zakonczenie','koniec'],
  motywacja:(z,k,u)=>['motywacja',z.t>=u.poznaOdMs?'pozna':'wczesna'],
  marsz:()=>['marsz','marsz'],
  'ostatnie-metry':()=>['ostatnie-metry','finisz'],
  bezpieczenstwo:z=>['bezpieczenstwo',z.dane?.typ??'samopoczucie'],
  // Wersja 2. „przyspiesz” to jawne polecenie gospodarza (silnik uznał, że wolno), inne niż informacja „ponizej-celu”.
  przyspiesz:z=>['tempo-przyspiesz',z.dane?.tempo?'tempo':'bez-liczby'],
  zwolnij:z=>['tempo-za-szybko',z.dane?.tempo?'tempo':'bez-liczby'],
  utrzymaj:()=>['tempo-ok','ok'],
  'pomiar-niepewny':()=>['pomiar','niepewny'],'pomiar-pewny':()=>['pomiar','pewny'],
  pochwala:z=>['pochwala',z.dane?.typ==='odcinek'?'odcinek':'rowno']
}
export const ZDARZENIA_DYRYGENTA=Object.freeze(Object.keys(MAPA))
const s2=n=>String(n).padStart(2,'0'),mmss=s=>Math.floor(s/60)+':'+s2(Math.round(s)%60)
// Wartości slotów w zapisie One. tempo i czas w sekundach, dystans i zostało w metrach albo sekundach.
export function sloty(d={}){
  const w={}
  if(Number.isFinite(d.nr))w.nr=String(d.nr)
  if(Number.isFinite(d.z))w.z=String(d.z)
  if(Number.isFinite(d.tempo))w.tempo=mmss(d.tempo)+'/km'
  if(Number.isFinite(d.czasKm))w.czas=mmss(d.czasKm)
  if(Number.isFinite(d.czas))w.czas=d.czas>=3600?Math.floor(d.czas/3600)+':'+s2(Math.floor(d.czas%3600/60))+':'+s2(Math.round(d.czas)%60):mmss(d.czas)
  if(Number.isFinite(d.metryRazem))w.dystans=(Math.round(d.metryRazem/100)/10).toLocaleString('pl-PL')+' km'
  if(Number.isFinite(d.metry))w.zostalo=d.metry>=1000&&d.metry%500===0?(d.metry/1000).toLocaleString('pl-PL')+' km':Math.round(d.metry/10)*10+' m'
  else if(Number.isFinite(d.ms)){const s=Math.round(d.ms/1000);w.zostalo=s>=120&&s%60===0?s/60+' min':s+' s'}
  return w
}

// alarm: funkcja gospodarza zwracająca prawdę, gdy konto ma aktywne ograniczenie bezpieczeństwa (wieslaw.ograniczenia). Sprawdzana przy każdym zdarzeniu.
export const PO_ZDROWIU=Object.freeze(['bezpieczenstwo','pauza','gps','pomiar','zakonczenie','tryb']),TRYB_CICHY=Object.freeze(['bezpieczenstwo','pomiar','gps','pauza','tryb'])
export function dyrygent({ziarno=1,gadatliwosc=2,osobowosc=1,cisza=false,tryb=null,ustawienia=USTAWIENIA,alarm=null}={}){
  if(tryb){if(!Object.hasOwn(TRYBY,tryb))throw Error('Nieznany tryb '+tryb);({cisza,gadatliwosc}=TRYBY[tryb])}
  const wpisy=bank(),losuj=los(ziarno),u=ustawienia
  const grupy=new Map()
  for(const w of wpisy){const k=w.kat+'.'+w.typ;if(!grupy.has(k))grupy.set(k,[]);grupy.get(k).push(w)}
  const stan={koniecMowy:-Infinity,ostatniaMowa:-Infinity,kat:{},typBezp:{},uzyte:new Map(),kolejka:{},seria:{},bylaUwaga:false,zdrowie:false,pomiarNiepewny:false,gpsUtracony:false,uciszonyDo:-Infinity}
  const stat={powiedziane:0,cisza:{},kategorie:{},przerwane:0}
  const milcz=p=>{stat.cisza[p]=(stat.cisza[p]??0)+1;return {cisza:p}}

  function wariant(kat,typ,wartosci,t){
    let pula=grupy.get(kat+'.'+typ)
    if(!pula)return null
    pula=pula.filter(w=>(!w.humor||osobowosc>=2)&&w.sloty.every(s=>wartosci[s]!==undefined))
    if(!pula.length)return null
    const k=kat+'.'+typ,ost=stan.kolejka[k]??[],ile=Math.min(pula.length-1,6)
    const swieze=pula.filter(w=>!ost.slice(-ile).includes(w.id)&&t-(stan.uzyte.get(w.id)??-Infinity)>=u.niePowtarzajMs)
    const bezOstatnich=swieze.length?swieze:pula.filter(w=>!ost.slice(-ile).includes(w.id))
    // Gdy wszystko było niedawno, bierzemy najdawniej użyty, nigdy ten sam dwa razy z rzędu.
    const w=bezOstatnich.length?bezOstatnich[Math.floor(losuj()*bezOstatnich.length)]:[...pula].sort((a,b)=>(stan.uzyte.get(a.id)??-Infinity)-(stan.uzyte.get(b.id)??-Infinity))[0]
    stan.kolejka[k]=[...ost,w.id].slice(-12)
    return w
  }
  // z: {t, rodzaj, dane}. kontekst: {gpsPewny, sygnalZdrowia, celZatwierdzony, wPauzie, odcinek}
  function zdarzenie(z,kontekst={}){
    const k={gpsPewny:true,celZatwierdzony:true,sygnalZdrowia:false,wPauzie:false,odcinek:null,...kontekst}
    if(k.sygnalZdrowia||alarm?.())stan.zdrowie=true
    const cel=Object.hasOwn(MAPA,z.rodzaj)?MAPA[z.rodzaj](z,k,u):undefined
    if(cel===undefined)return milcz('nieznane zdarzenie')
    if(cel===null)return milcz('połączone z następnym komunikatem')
    const [kat,typ]=cel,pr=KATEGORIE[kat].priorytet,t=z.t
    // Zdrowie i wiarygodność pomiaru przed wszystkim innym.
    // Po sygnale zdrowotnym zostają tylko komunikaty bezpieczeństwa i stanu pomiaru. Kilometry, tempo, odcinki i zachęty milkną do końca sesji.
    if(stan.zdrowie&&!PO_ZDROWIU.includes(kat))return milcz('sygnał zdrowotny')
    // Tryb cichy: wyłącznie bezpieczeństwo, pomiar, GPS i pauza. Nawet start i meta są bez głosu.
    if(cisza&&!TRYB_CICHY.includes(kat))return milcz('tryb ciszy')
    if(kat==='gps'){
      // Reakcja na utratę GPS: przypomnienie najwyżej co kilka minut i tylko dopóki sygnału nie ma.
      if(typ==='dlugo'&&(!stan.gpsUtracony||t-(stan.kat.gps??-Infinity)<u.gpsPrzypomnienieMs))return milcz(stan.gpsUtracony?'to samo niedawno':'nie było czego odwoływać')
      if(typ==='powrot'&&!stan.gpsUtracony)return milcz('nie było czego odwoływać')
      if(typ==='utrata'&&stan.gpsUtracony)return milcz('to samo niedawno')
      if(typ==='utrata')stan.gpsUtracony=true;if(typ==='powrot')stan.gpsUtracony=false
      if(typ!=='slaby'&&typ!=='dlugo')stan.pomiarNiepewny=typ==='utrata'
    }
    // „Cicho” w trakcie: zwykłe komunikaty milkną na chwilę, bezpieczeństwo i pomiar nie.
    if(t<stan.uciszonyDo&&!TRYB_CICHY.includes(kat))return milcz('uciszony przez biegacza')
    if(kat==='pomiar'){
      if(typ==='pewny'&&!stan.pomiarNiepewny)return milcz('nie było czego odwoływać')
      if(typ==='niepewny'&&stan.pomiarNiepewny)return milcz('to samo niedawno')
      stan.pomiarNiepewny=typ==='niepewny'
    }
    if(TEMPO.includes(kat)){
      if(k.celZatwierdzony===false)return milcz('brak zatwierdzonego celu')
      if(!k.gpsPewny||stan.pomiarNiepewny||z.dane?.sygnal==='ograniczony')return milcz('niepewny pomiar')
      // „Przyspiesz” pada tylko na odcinku, na którym ma sens, i nigdy tuż po „zwolnij” (ani odwrotnie).
      if(kat==='tempo-przyspiesz'&&['przerwa','rozgrzewka','schlodzenie','marsz'].includes(k.odcinek))return milcz('nie ten odcinek')
      if(PRZECIWNE[kat]&&t-(stan.kat[PRZECIWNE[kat]]??-Infinity)<u.sprzeczneMs)return milcz('sprzeczne z poprzednim')
      if(kat==='tempo-ok'&&gadatliwosc<=1&&!cisza)return milcz('tryb oszczędny')
      if(kat==='tempo-ok'&&!stan.bylaUwaga)return milcz('nie było czego odwoływać')
      // Ta sama uwaga o tempie raz za razem przestaje pomagać: każde powtórzenie bez powrotu do celu wydłuża przerwę, najwyżej czterokrotnie.
      if(kat!=='tempo-ok'&&t-(stan.kat[kat]??-Infinity)<u.tempoMs*Math.min(4,1+(stan.seria[kat]??0)))return milcz('to samo niedawno')
    }
    if(kat==='ostatnie-metry'&&!k.gpsPewny)return milcz('niepewny pomiar')
    if(k.wPauzie&&!['pauza','zakonczenie','bezpieczenstwo'].includes(kat))return milcz('pauza')
    if((cisza||gadatliwosc===0)&&pr>(cisza?1:2))return milcz('tryb ciszy')
    if(kat==='motywacja'){
      if(k.odcinek==='praca')return milcz('szybki odcinek')
      if(t-(stan.kat.motywacja??-Infinity)<u.motywacjaMs[gadatliwosc])return milcz('motywacja niedawno')
      if(t-stan.ostatniaMowa<u.poMowieMotywacjaMs)return milcz('niedawno mówiłem')
    }
    if(kat==='pochwala'){
      if(t-(stan.kat.pochwala??-Infinity)<u.pochwalaMs[gadatliwosc])return milcz(gadatliwosc<2?'tryb oszczędny':'pochwała niedawno')
      if(t-Math.max(stan.kat['tempo-za-szybko']??-Infinity,stan.kat['tempo-przyspiesz']??-Infinity)<u.poKorekciePochwalaMs)return milcz('tuż po uwadze o tempie')
    }
    if(kat==='marsz'&&(gadatliwosc<2||t-(stan.kat.marsz??-Infinity)<u.marszMs))return milcz('marsz niedawno')
    if(kat==='bezpieczenstwo'&&typ!=='zdrowie-stop'&&t-(stan.typBezp[typ]??-Infinity)<u.bezpieczenstwoMs)return milcz('to samo niedawno')
    // Dwie wypowiedzi naraz: bezpieczeństwo przerywa, komunikaty stanu czekają na swoją kolej u gospodarza (poKolejce).
    const trwa=t<stan.koniecMowy+u.odstepMs
    // Komunikaty stanu i odcinków (priorytet do 2) czekają do 8 sekund, tempo, kilometry i motywacja przepadają.
    if(trwa&&(pr>2||stan.koniecMowy+u.odstepMs-t>8000&&pr>1))return milcz('trwa inna wypowiedź')
    const wartosci=sloty(z.dane),w=wariant(kat,typ,wartosci,t)??(typ==='tempo'?wariant(kat,'bez-liczby',wartosci,t):null)
    if(!w)return milcz('brak wariantu')
    const tekst=w.tekst.replace(/\{(\w+)\}/g,(_,s)=>wartosci[s]),mowa=doMowy(tekst),trwaMs=mowa.length*u.znakMs
    const przerwij=trwa&&pr===0
    if(przerwij)stat.przerwane++
    stan.uzyte.set(w.id,t);stan.kat[kat]=t;stan.ostatniaMowa=t
    stan.koniecMowy=(trwa&&!przerwij?stan.koniecMowy+u.odstepMs:t)+trwaMs
    if(kat==='bezpieczenstwo')stan.typBezp[typ]=t
    if(kat==='tempo-za-szybko'||kat==='tempo-za-wolno'||kat==='tempo-przyspiesz'){stan.bylaUwaga=true;stan.seria={[kat]:(stan.seria[kat]??0)+1}}
    if(kat==='tempo-ok'){stan.bylaUwaga=false;stan.seria={}}
    stat.powiedziane++;stat.kategorie[kat]=(stat.kategorie[kat]??0)+1
    return {mow:{id:w.id,kat,typ,priorytet:pr,tekst,mowa,trwaMs,przerwij,poKolejce:trwa&&!przerwij,
      // Tekst bez slotów ma jedno stałe nagranie. Tekst ze slotami wymaga syntezy lokalnej albo składania z fragmentów.
      plik:w.sloty.length?null:'audio/pl/wieslaw-v'+WERSJA_BANKU+'/'+w.id+'.ogg'}}
  }
  // Przerwanie wypowiedzi przez biegacza („cicho”, „stop”): bieżąca mowa się kończy, a przez półtorej minuty padają tylko rzeczy ważne.
  function przerwij(t){stan.koniecMowy=t;stan.uciszonyDo=t+u.uciszenieMs;stat.przerwane++;return {przerwij:true,ciszaDo:stan.uciszonyDo}}
  return Object.freeze({zdarzenie,przerwij,stat,ustaw(o){if(o.gadatliwosc!==undefined)gadatliwosc=o.gadatliwosc;if(o.osobowosc!==undefined)osobowosc=o.osobowosc;if(o.cisza!==undefined)cisza=o.cisza;if(o.tryb!==undefined){if(!Object.hasOwn(TRYBY,o.tryb))throw Error('Nieznany tryb '+o.tryb);({cisza,gadatliwosc}=TRYBY[o.tryb])}},
    zglosZdrowie(){stan.zdrowie=true},zdrowie:()=>stan.zdrowie})
}
