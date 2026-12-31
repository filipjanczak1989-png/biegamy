import {naDystansie,SKROT} from './rekordy.mjs'
import {FORMA_EFFORT_FACTORS as WAGI,TSB_PROGI,formaSeria,monotoniaIStrain} from '../supabase/functions/_shared/reguly-treningow.mjs'
import riegel from '../js/riegel.js'
import {zPlanu,sekundyTreningu,metryTreningu,pomiarTempa,tempoSpokojnych} from './rodzaje.mjs'

// Obciążenie, forma, profil, rekordy i sygnały. Same obliczenia na wpisach dziennika, bez bazy i bez zegara. Metodologia: dokumenty/METODOLOGIA-FORMY.md.
// Zasada: brak pomiaru to brak liczby. Trening bez rodzaju albo planu bez rozliczenia zatrzymuje wskaźnik, zamiast udawać zero.
const DOBA=86400000
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
const dni=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DOBA)
const suma=(l,f=x=>x)=>l.reduce((n,x)=>n+(f(x)??0),0)
const d1=x=>Math.round(x*10)/10
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
export const HISTORIA=42,CISZA=14,TYGODNI=12
// Nazwy One, których wspólna tabela wag nie zna, dostają wagę najbliższego rodzaju z tej tabeli.
const JAK={'Rytmy':'interwały','Podbiegi':'interwały','Fartlek':'progresja','Trening mieszany':'progresja','Trening siłowy':'siłownia','Joga i mobilność':'joga','Inna aktywność':'zastępczy'}
export const rodzajWagi=rodzaj=>{
  if(!rodzaj)return null
  const n=zPlanu(rodzaj),k=String(JAK[n]??n).toLowerCase().trim()
  return Object.hasOwn(WAGI,k)?k:null
}
export const NAZWY_WAG=[...new Set([...Object.keys(JAK),'Spokojny','Regeneracja','Długi','Progresja','Tempo','Interwały','Start','Rower','Spacer','Pływanie','Narty','Ergometr','Orbitrek'])]
export const wagi=()=>Object.fromEntries(NAZWY_WAG.map(n=>[n,WAGI[rodzajWagi(n)]]))
// Punkty = minuty ruchu × waga rodzaju. Odczuć nie ma tu celowo: trener bez zgody na nie odczytałby je z różnicy punktów.
export function punkty(w){
  const k=rodzajWagi(w.rodzaj),s=sekundyTreningu(w)
  return k===null||!(s>0)?null:Math.round(s/60*WAGI[k])
}
const doSerii=w=>({training_type:rodzajWagi(w.rodzaj),duration:String(sekundyTreningu(w)/60),logged_at:w.dzien})

// Próg monotonii na liczbach dokładnych. Wspólna tabela zaokrągla wynik do 0,1, więc tydzień z monotonią 2,03 nie dawał sygnału (Cloud II, SB2-01).
// Punkty są całkowite: średnia ponad p odchyleń to S² × (1 + p²) > 7 × p² × suma kwadratów. Bez dzielenia i bez pierwiastka. Sam próg się nie zmienia.
export function maloZroznicowany(punktyDni,prog=PROGI.monotonia){
  const w=punktyDni.slice(-7),S=suma(w)
  return w.length===7&&S*S*(1+prog*prog)>7*prog*prog*suma(w,x=>x*x)
}
// Zapis, który nie przeczy sygnałowi: jedno miejsce, a tuż przy progu tyle, żeby było widać, że wartość jest wyższa.
function dokladnaMonotonia(punktyDni){
  const w=punktyDni.slice(-7),sr=suma(w)/7,sd=Math.sqrt(suma(w,x=>(x-sr)**2)/7),m=sd>0?Math.min(sr/sd,4):4
  return [1,2,3,4].map(n=>Math.round(m*10**n)/10**n).find(z=>z>PROGI.monotonia)??m
}
// Wartości liczymy od początku ostatniego ciągłego okresu treningów, żeby ta sama data miała zawsze tę samą formę.
export function forma(wpisy,jednostki,doDnia){
  const l=wpisy.filter(w=>w.dzien<=doDnia).sort((a,b)=>a.dzien<b.dzien?-1:1),od=dodaj(doDnia,1-HISTORIA)
  const bez=l.filter(w=>punkty(w)===null),bezRodzaju=bez.filter(w=>w.dzien>=od)
  const nierozliczone=jednostki.filter(j=>j.stan==='brak danych'&&j.data>=od&&j.data<=doDnia)
  const braki=[...bezRodzaju.map(w=>({dzien:w.dzien,co:w.rodzaj?'czas':'rodzaj',dostawca:w.dostawca,id:w.id})),...nierozliczone.map(j=>({dzien:j.data,co:'plan',jednostka:j.id}))].sort((a,b)=>a.dzien<b.dzien?1:-1)
  const wynik=o=>({doDnia,braki:braki.slice(0,20),brakow:braki.length,starszeBraki:bez.length-bezRodzaju.length,...o})
  if(!l.length)return wynik({stan:'brak wpisów'})
  const serie=l.filter(w=>punkty(w)!==null).map(doSerii),koniec=new Date(doDnia+'T12:00:00Z')
  // Początek bloku wyznaczają wszystkie wpisy, także te bez punktów.
  const blok=l.reduce((b,w,i)=>i&&dni(l[i-1].dzien,w.dzien)>21?w.dzien:b,l[0].dzien),ostatni=l.at(-1).dzien
  if(dni(ostatni,doDnia)>CISZA)return wynik({stan:'cisza',ostatni})
  if(dni(blok,doDnia)+1<HISTORIA)return wynik({stan:'za krótko',od:blok,pelnaOd:dodaj(blok,HISTORIA-1)})
  if(braki.length)return wynik({stan:'braki'})
  const blokSerii=formaSeria(serie,{koniec,dni:0}).blok_start
  if(!blokSerii||dni(blokSerii,doDnia)+1<HISTORIA)return wynik({stan:'za krótko',od:blokSerii??blok,pelnaOd:dodaj(blokSerii??blok,HISTORIA-1)})
  const x=formaSeria(serie,{koniec,dni:dni(blokSerii,doDnia)+1})
  const dzien=n=>{const v=x.seria.at(-1-n);return v&&v.dzien>=dodaj(blokSerii,HISTORIA-1)?{dzien:v.dzien,ctl:v.ctl,atl:v.atl,tsb:v.tsb}:null}
  return wynik({stan:'policzona',od:blokSerii,dzis:dzien(0),dawniej:[7,28].map(dzien).filter(Boolean),opis:x.forma,
    seria:x.seria.slice(-HISTORIA).filter(v=>v.dzien>=dodaj(blokSerii,HISTORIA-1)).map(({dzien,ctl,atl,tsb})=>({dzien,ctl,atl,tsb})),
    ...monotoniaIStrain(x.seria.map(v=>v.trimp)),...(maloZroznicowany(x.seria.map(v=>v.trimp))?{jednostajny:dokladnaMonotonia(x.seria.map(v=>v.trimp))}:{})})
}
export function obciazenie(wpisy,od,koniec){
  const l=wpisy.filter(w=>w.dzien>=od&&w.dzien<=koniec),p=l.map(punkty)
  return {punkty:suma(p),treningi:l.length,bezPunktow:p.filter(x=>x===null).length,dni:new Set(l.map(w=>w.dzien)).size}
}
export const tygodnie=(wpisy,dzis,ile=TYGODNI)=>Array.from({length:ile},(_,i)=>dodaj(pon(dzis),7*(i+1-ile))).map(od=>{
  const l=wpisy.filter(w=>w.grupa==='bieg'&&w.dzien>=od&&w.dzien<=dodaj(od,6))
  return {od,do:dodaj(od,6),trwa:dodaj(od,6)>=dzis,...obciazenie(wpisy,od,dodaj(od,6)),metry:suma(l,metryTreningu),bezDystansu:l.filter(w=>metryTreningu(w)===null).length}
})

// Profil z pełnych tygodni. Tygodnie sprzed pierwszego wpisu nie obniżają średniej, a pusty tydzień w środku już tak.
export function profil(wpisy,dzis,ile=TYGODNI){
  const pierwszy=wpisy.map(w=>w.dzien).sort()[0]
  if(!pierwszy)return null
  const koniec=dodaj(pon(dzis),-1),start=pon(pierwszy)===pierwszy?pierwszy:dodaj(pon(pierwszy),7),od=[dodaj(koniec,1-7*ile),start].sort().at(-1),n=(dni(od,koniec)+1)/7
  if(n<1)return {tygodni:0}
  const l=wpisy.filter(w=>w.dzien>=od&&w.dzien<=koniec),b=l.filter(w=>w.grupa==='bieg'),zDystansem=b.filter(w=>metryTreningu(w)!==null),spokojne=zDystansem.filter(w=>zPlanu(w.rodzaj)==='Spokojny'&&sekundyTreningu(w)>0)
  const rodzaje=[...new Set(b.map(w=>w.rodzaj??null))].map(rodzaj=>{const x=b.filter(w=>(w.rodzaj??null)===rodzaj);return {rodzaj,ile:x.length,metry:suma(x,metryTreningu)}}).sort((a,b)=>b.metry-a.metry||b.ile-a.ile)
  const najdluzszy=zDystansem.sort((a,b)=>b.metry-a.metry)[0]
  return {od,do:koniec,tygodni:n,biegow:b.length,bezDystansu:b.length-zDystansem.length,metryTygodnia:Math.round(suma(b,metryTreningu)/n),biegiTygodnia:d1(b.length/n),
    dniTygodnia:d1(new Set(l.map(w=>w.dzien)).size/n),najdluzszy:najdluzszy?{dzien:najdluzszy.dzien,metry:najdluzszy.metry}:null,rodzaje,
    tempoSpokojne:tempoSpokojnych(spokojne),
    // Z czego powstało tempo spokojne: tempo całkowite, tempo w ruchu i kompletność pomiaru tych samych biegów (U-02).
    pomiarSpokojnych:pomiarTempa(b.filter(w=>zPlanu(w.rodzaj)==='Spokojny'))}
}

export const DYSTANSE=SKROT
// Najlepszy czas całego biegu na dystansie od pełnego do 2% dłuższego. Odcinków z dłuższych biegów nie wycinamy, czasu nie przeliczamy.
export const zDziennika=wpisy=>Object.fromEntries(Object.entries(DYSTANSE).flatMap(([n,m])=>{
  const w=wpisy.filter(w=>w.grupa==='bieg'&&naDystansie(w.metry,m)&&w.czas>0).sort((a,b)=>a.czas-b.czas||(a.dzien<b.dzien?-1:1))[0]
  return w?[[n,{czas:w.czas,dzien:w.dzien,metry:w.metry,dostawca:w.dostawca,id:w.id}]]:[]
}))
// Prognoza Riegela z najbliższego dystansu. Dolny wykładnik jest wspólny (js/riegel.js), górny to mediana zmierzona na wynikach BiegaMy.
export const GORNY=1.091,SWIEZY=183,SIEGA=2.2
export function prognozy(wyniki,dzis){
  const baza=wyniki.filter(w=>w.dzien&&w.dzien<=dzis&&dni(w.dzien,dzis)<=SWIEZY)
  return Object.entries(DYSTANSE).map(([dystans,m])=>{
    const z=baza.map(w=>({...w,razy:Math.max(DYSTANSE[w.dystans]/m,m/DYSTANSE[w.dystans])})).filter(w=>w.razy>1&&w.razy<=SIEGA).sort((a,b)=>a.razy-b.razy||a.czas-b.czas)[0]
    if(!z)return {dystans,od:null}
    const k=m/DYSTANSE[z.dystans],l=[riegel.WYKLADNIK,GORNY].map(w=>Math.round(z.czas*k**w)).sort((a,b)=>a-b)
    return {dystans,od:l[0],do:l[1],zrodlo:{dystans:z.dystans,czas:z.czas,dzien:z.dzien,skad:z.skad}}
  })
}

// Sygnały do rozmowy. Każdy niesie liczby, z których powstał. Żaden nie mówi o zdrowiu ani o ryzyku urazu.
export const PROGI={wzrost:1.3,podstawa:10000,monotonia:2,odczucia:2}
export function sygnaly({wpisy,oceny=null,forma:f,dzis}){
  const l=[],b=wpisy.filter(w=>w.grupa==='bieg'),okres=(a,z)=>{const od=dodaj(dzis,a),koniec=dodaj(dzis,z);return b.filter(w=>w.dzien>=od&&w.dzien<=koniec)}
  const teraz=okres(-6,0),cztery=[0,1,2,3].map(i=>okres(-13-7*i,-7-7*i)),baza=suma(cztery.flat(),w=>w.metry)/4,metry=suma(teraz,w=>w.metry)
  if(cztery.every(t=>t.length)&&baza>=PROGI.podstawa&&metry>baza*PROGI.wzrost)l.push({rodzaj:'szybki wzrost kilometrów',metry,srednia:Math.round(baza)})
  const przed=dodaj(dzis,-41),dwa=dodaj(dzis,-14),tydzien=dodaj(dzis,-13)
  const wczesniej=new Set(wpisy.filter(w=>w.dzien>=przed&&w.dzien<=dwa).map(w=>w.dzien)).size,ostatni=wpisy.map(w=>w.dzien).sort().at(-1)
  if(wczesniej>=8&&ostatni<dodaj(dzis,-9))l.push({rodzaj:'nagła przerwa',ostatni})
  const ciezkie=(oceny??[]).filter(o=>o.feel==='bad'&&o.dzien>=tydzien&&o.dzien<=dzis)
  if(ciezkie.length>=PROGI.odczucia)l.push({rodzaj:'kilka ciężkich treningów',ile:ciezkie.length,ocen:oceny.filter(o=>o.feel&&o.dzien>=tydzien&&o.dzien<=dzis).length})
  if(f?.stan==='policzona'){
    if(f.dzis.tsb<TSB_PROGI.przeciazenie)l.push({rodzaj:'zmęczenie wyraźnie nad formą',tsb:f.dzis.tsb,prog:TSB_PROGI.przeciazenie})
    if(f.jednostajny)l.push({rodzaj:'mało zróżnicowany tydzień',monotonia:f.jednostajny})
  }
  return l
}
// Średnia z 7 dni obok średniej z 28 dni przed nimi. Za mało pomiarów to brak średniej.
export function trendPomiaru(l,pole,dzis){
  const srednia=(a,z,min)=>{const v=l.filter(w=>w[pole]!==null&&w.dzien>=dodaj(dzis,a)&&w.dzien<=dodaj(dzis,z)).map(w=>w[pole]);return {pomiarow:v.length,srednia:v.length>=min?Math.round(suma(v)/v.length):null}}
  return {tydzien:srednia(-6,0,4),wczesniej:srednia(-34,-7,14)}
}
