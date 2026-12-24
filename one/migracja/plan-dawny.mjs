import {RODZAJE_BIEGU} from '../terminy.mjs'
import {AKTYWNOSCI,zZegarka} from '../rodzaje.mjs'

// Jednostka planu ze starej aplikacji w języku kalendarza One. Słów i liczb trenera nie poprawiamy. Tempo, tętno, czas przy dystansie i rozpiska
// na kroki nie mają w One własnych pól albo znaczą tam co innego, więc stoją w opisie tak, jak były. Czego kalendarz nie umie pokazać, nie zgadujemy.
const BIEG=new Map([...RODZAJE_BIEGU.map(n=>[n.toLowerCase(),n]),['spokojny','Spokojny bieg'],['bieg spokojny','Spokojny bieg'],['regeneracja','Spokojny bieg'],['wybieganie','Długi bieg'],['długi','Długi bieg'],
  ['tempo','Bieg ciągły'],['interwaly','Interwały'],['start','Trening mieszany'],['wyścig','Trening mieszany']])
const INNE=new Map([...Object.keys(AKTYWNOSCI).map(n=>[n.toLowerCase(),n]),...['Siłownia','Joga','Zastępczy'].map(n=>[n.toLowerCase(),zZegarka(n)]),['wzmacniający','Trening siłowy'],['mobilność','Mobilność'],
  ['odpoczynek','Dzień wolny'],['dzień wolny','Dzień wolny'],['wolne','Dzień wolny']])
// Nazwa, której sens ginie w nowej: bieg w dniu zawodów i bieg regeneracyjny. Zostaje pierwszym słowem opisu.
const Z_NAZWA=['start','wyścig','regeneracja']
const LIMIT=600,KROTKO=60
export const RESZTA='… Całość: Moje konto, zakładka Historia BiegaMy.run.'

const czysty=x=>String(x??'').replace(/\r\n?/g,'\n').replace(/[\t\v\f]/g,' ').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/gu,'').replace(/ +\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()
const krotki=x=>{const t=czysty(x).replace(/\s+/g,' ');return t.length>KROTKO?t.slice(0,KROTKO).trim()+'…':t}
const naKm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const calkowita=n=>Number.isSafeInteger(n)&&n>0

// Kroki treningu („5 × 800 m”) słowami. Kształt, którego nie znamy, zwraca null: w historii i tak zostaje oryginał.
const CO={warmup:'Rozgrzewka',run:'Bieg',recovery:'Trucht',rest:'Postój',cooldown:'Schłodzenie'}
function krok(k){
  const d=k?.duration,t=k?.target
  const ile=d?.type==='distance'&&calkowita(d.m)?d.m%1000?d.m+' m':d.m/1000+' km':d?.type==='time'&&calkowita(d.s)?d.s%60?d.s+' s':d.s/60+' min':d?.type==='open'?'':null
  const cel=t?.type==='none'?'':t?.type==='pace'&&calkowita(t.min_s_per_km)&&calkowita(t.max_s_per_km)?[...new Set([t.min_s_per_km,t.max_s_per_km])].map(naKm).join(' do ')+' min/km':
    t?.type==='hr'&&calkowita(t.min_bpm)&&calkowita(t.max_bpm)?'tętno '+t.min_bpm+' do '+t.max_bpm:t?.type==='hr_zone'&&calkowita(t.zone)?'strefa tętna '+t.zone:null
  if(!CO[k?.kind]||ile===null||cel===null)return null
  const nazwa=krotki(k.note)||CO[k.kind]
  return [ile&&!nazwa.includes(ile)?nazwa+' '+ile:nazwa,cel].filter(Boolean).join(', ')
}
export function rozpiska(kroki){
  if(!Array.isArray(kroki)||!kroki.length)return null
  const czesci=kroki.map(k=>{
    if(k?.kind!=='repeat')return krok(k)
    const l=Array.isArray(k.steps)&&k.steps.length?k.steps.map(krok):[null]
    return calkowita(k.count)&&!l.includes(null)?k.count+' × ('+l.join(' + ')+')':null
  })
  return czesci.includes(null)?null:czesci.join(' / ')
}

// Liczby zostają w całości, skracamy tylko słowa. Reszta słów jest w historii osoby.
function zloz(slowa,liczby){
  const tresc=slowa.filter(Boolean).join('\n'),ogon=liczby.filter(Boolean).join(' · '),calosc=[tresc,ogon].filter(Boolean).join('\n')
  if(calosc.length<=LIMIT)return {opis:calosc}
  const miejsce=LIMIT-RESZTA.length-(ogon?ogon.length+1:0)
  return {opis:[tresc.slice(0,miejsce).replace(/\s+\S*$/u,'').replace(/[\ud800-\udbff]$/,'')+RESZTA,ogon].filter(Boolean).join('\n'),skrocony:true}
}

// {jednostka,skrocony} albo {powod}: 'nieznana-nazwa', 'bez-miary'. Dnia zajętego pilnuje przekład, bo widzi cały dzień.
export function jednostkaPlanu(t,{wlasna=false}={}){
  const nazwa=krotki(t.type),n=nazwa.toLowerCase(),km=Math.round(Number(t.distance_km??0)*1000),metry=calkowita(km)&&km<=10000000?km:null
  const min=Math.round(Number(t.duration_min??0)),minuty=calkowita(min)&&min<=1440?min:null
  // Regeneracja bez kilometrów to w One czas na spacer albo jogę, a z kilometrami zwykły spokojny bieg.
  const bieg=n==='regeneracja'&&!metry?undefined:BIEG.get(n),inna=bieg?undefined:n==='regeneracja'?'Regeneracja':INNE.get(n),wolny=inna==='Dzień wolny'
  if(!bieg&&!inna)return {powod:'nieznana-nazwa'}
  if(!wolny&&!minuty&&!(bieg&&metry))return {powod:'bez-miary'}
  const {opis,skrocony}=zloz([bieg&&Z_NAZWA.includes(n)&&nazwa,czysty(t.description),rozpiska(t.steps)],
    [bieg&&metry&&minuty&&'Czas: '+minuty+' min',!bieg&&metry&&'Dystans: '+(metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km',
      krotki(t.pace)&&'Tempo: '+krotki(t.pace),krotki(t.heart_rate)&&'Tętno: '+krotki(t.heart_rate)])
  return {...(skrocony?{skrocony}:{}),jednostka:{typ:bieg??(wlasna&&inna==='Mobilność'?'Joga i mobilność':inna),metry:bieg?metry:null,
    ...(bieg?metry?{}:{odcinki:[{rodzaj:'Bieg',sekundy:minuty*60,powtorzenia:1,przerwa:0,tempo:null}]}:{minuty:wolny?null:minuty}),...(opis?{opis}:{})}}
}
