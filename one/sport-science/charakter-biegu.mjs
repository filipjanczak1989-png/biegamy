// Charakter treningu. Cztery rzeczy osobno: co było w planie, co napisała osoba, co widać w pliku i co przypuszcza silnik.
// Plan i słowa osoby mają pierwszeństwo. Z samego pliku nie zgadujemy intensywności: „spokojny” i „tempowy” wymagają planu, słów osoby albo jej własnego punktu odniesienia.
import {zPlanu} from '../rodzaje.mjs'
import {suma,sr,mediana} from './fakty-biegu.mjs'
export const NIE_WIEM='Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu.'
export const ROZSADZA=Object.freeze({dlugi:1.5,biegow:5,progresja:.05,przebiezkaS:35,spokojnie:.97,szybko:.92})
const SERIE=new Set(['Interwały','Rytmy','Podbiegi','Fartlek'])
export function charakterBiegu({sporny=false,bieg,plan=null,historia=null,p=null,tempo=null,powtorzenia=null,trasa=null,czesci=null}){
  const zaplanowane=plan?.typ?zPlanu(plan.typ):null,zadeklarowane=bieg.rodzaj?zPlanu(bieg.rodzaj):null,widac=[],w=powtorzenia?.wiarygodne?powtorzenia:null,bieznia=!!p?.wewnatrz||bieg.srodowisko==='bieżnia'
  let stopien=0
  if(bieznia)widac.push('bieżnia')
  if(bieg.srodowisko==='zawody')widac.push('zawody')
  if(p){
    if(w)widac.push(w.marsz?'marsz i bieg na zmianę':'powtarzane szybsze odcinki');else if(tempo?.stan==='policzone')widac.push('bieg ciągły')
    if(p.przerwy.some(x=>x.do-x.od>=10))widac.push('postoje')
    const k=tempo?.stan==='policzone'?tempo.odcinki.pelne.filter(x=>!x.niepelny):[]
    if(!w&&k.length>=6){const n=Math.floor(k.length/3),t=[k.slice(0,n),k.slice(n,-n),k.slice(-n)].map(x=>sr(x.map(y=>y.tempo)));if(t[1]<t[0]*.985&&t[2]<t[1]*.985&&(t[0]-t[2])/t[0]>=ROZSADZA.progresja){widac.push('coraz szybciej');stopien=(t[0]-t[2])/t[0]}}
    if(trasa?.stan==='policzone'&&trasa.naKm>=15)widac.push('dużo podbiegów')
  }
  // Przypuszczenie powstaje tylko z tego, co rozstrzyga. Każde ma powód.
  let g=null
  const daj=(rodzaj,pewnosc,powod)=>{g??={rodzaj,pewnosc,powod}}
  if(bieg.srodowisko==='zawody')daj('Start','pewne','osoba oznaczyła zawody')
  if(w?.marsz)daj('Marszobieg','prawdopodobne','odcinki biegu i marszu na zmianę, bez osobnej rozgrzewki biegiem')
  if(w&&!w.marsz){
    const s=w.lista.map(x=>x.czas),kr=mediana(s)
    if(w.podbiegi)daj('Podbiegi',w.pewnosc,'powtórzenia wypadają pod górę')
    else if(kr<=ROZSADZA.przebiezkaS&&suma(s)<p.czas*.2)daj('Rytmy',w.pewnosc,'krótkie szybkie odcinki w spokojnym biegu')
    else if(!w.rowne)daj('Fartlek','niepewne','szybsze odcinki mają różną długość')
    else daj('Interwały',w.pewnosc,w.skad==='kroki zegarka'?'zegarek prowadził trening po krokach':'powtórzenia mają równą albo typową długość, a między nimi są przerwy')
  }
  if(!w&&czesci?.skad==='przypuszczenie')daj('Tempo','prawdopodobne','między spokojniejszym początkiem i końcem jest jeden dłuższy, szybszy odcinek')
  if(!w&&p&&widac.includes('coraz szybciej'))daj('Progresja',stopien>=.08?'prawdopodobne':'niepewne','każda trzecia część biegu była szybsza od poprzedniej')
  if(!w&&historia&&!sporny){
    const m=bieg.metry,d=historia.dystanse??[],t=historia.spokojneTempo,x=(bieg.ruch||bieg.czas)/bieg.metry*1000
    if(m>0&&d.length>=ROZSADZA.biegow&&m>=mediana(d)*ROZSADZA.dlugi&&m>=Math.max(...d)*.9)daj('Długi','prawdopodobne','bieg jest dużo dłuższy od Twoich zwykłych z ostatnich tygodni')
    else if(m>0&&t>0&&x>=t*ROZSADZA.spokojnie&&x<=t*1.15)daj('Spokojny','prawdopodobne','tempo jest takie jak w Twoich biegach oznaczonych jako spokojne')
    else if(m>0&&t>0&&x<=t*ROZSADZA.szybko&&!bieznia)daj('Tempo','niepewne','bieg ciągły był wyraźnie szybszy od Twoich spokojnych')
  }
  const rodzaj=zaplanowane??zadeklarowane??g?.rodzaj??null,skad=zaplanowane?'plan':zadeklarowane?'słowa osoby':g?'przypuszczenie':'brak'
  const niezgodnosci=[]
  if(zaplanowane&&zadeklarowane&&zaplanowane!==zadeklarowane)niezgodnosci.push('W planie był trening „'+zaplanowane+'”, a we wpisie jest „'+zadeklarowane+'”.')
  if(p&&rodzaj&&SERIE.has(rodzaj)&&skad!=='przypuszczenie'&&!w)niezgodnosci.push('W pliku nie widzę powtórzeń'+(powtorzenia?.powod?': '+powtorzenia.powod:'')+'.')
  if(w&&!w.marsz&&rodzaj&&['Spokojny','Regeneracja','Długi'].includes(rodzaj)&&skad!=='przypuszczenie')niezgodnosci.push('W pliku widać powtarzane szybsze odcinki, choć trening jest oznaczony jako „'+rodzaj+'”.')
  return {zaplanowane,zadeklarowane,zarejestrowane:widac,przypuszczenie:g,rodzaj,skad,pewnosc:skad==='plan'||skad==='słowa osoby'?'pewne':g?.pewnosc??'brak',niezgodnosci,
    zdanie:skad==='plan'?'W planie był trening „'+rodzaj+'”.':skad==='słowa osoby'?'Ten bieg jest oznaczony jako „'+rodzaj+'”.':g?(g.pewnosc==='pewne'?'To był trening „':g.pewnosc==='prawdopodobne'?'To wygląda na „':'Możliwe, że to „')+g.rodzaj+'”: '+g.powod+'.':
      NIE_WIEM+(widac.includes('bieg ciągły')?' Widzę bieg ciągły.':'')+(powtorzenia?.mozliwe?' '+powtorzenia.powod[0].toUpperCase()+powtorzenia.powod.slice(1)+'.':'')}
}
