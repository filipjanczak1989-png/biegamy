import {obciazenie,punkty,wagi} from './forma.mjs'
import {zPlanu,grupaPlanu,sekundyTreningu,metryTreningu,czasTreningu,pomiarTempa,tempoSpokojnych,podstawaSpokojnych} from './rodzaje.mjs'

// Trendy tygodni, miesięcy i lat oraz to, co z nich wynika: bloki, przerwy, plan wobec wykonania. Same obliczenia, bez bazy, zegara i tekstów dla ludzi.
// Jedno źródło dla ekranów i Wiesława (lista Klaudiusza II w czeslaw/CZESLAW-SPORT.md). Definicje: dokumenty/ANALITYKA.md.
const DOBA=86400000
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
const suma=(l,f=x=>x)=>l.reduce((n,x)=>n+(f(x)??0),0)
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const d1=x=>Math.round(x*10)/10
export const SKALE={tydzien:{ile:26,max:104},miesiac:{ile:18,max:60},rok:{ile:5,max:15}}
export const MIN={spokojnych:3,trend:4,blok:3,przerwa:2}
export function granice(skala,d){
  if(skala==='tydzien'){const od=pon(d);return [od,dodaj(od,6)]}
  if(skala==='miesiac')return [d.slice(0,7)+'-01',dodaj(dodaj(d.slice(0,7)+'-01',32).slice(0,7)+'-01',-1)]
  return [d.slice(0,4)+'-01-01',d.slice(0,4)+'-12-31']
}
// Obciążenie planowane w tych samych punktach co wykonane. Jednostka bez czasu nie dostaje go z domysłu: liczymy ją osobno.
export function planPunkty(jednostki){
  const w=wagi(),l=jednostki.filter(j=>j.stan!=='odpoczynek'),z=l.map(j=>j.cel?.sekundy>0?punkty({rodzaj:zPlanu(j.typ),czas:j.cel.sekundy})??null:null)
  return {punkty:suma(z),jednostek:l.length,bezCzasu:z.filter(x=>x===null).length}
}
// wpisy: dziennik. jednostki: plan z wykonaniem. Okres sprzed pierwszego wpisu jest pusty (null), a okres bez treningu w środku ma zero.
export function okresy({wpisy,jednostki=[],dzis,skala,ile=SKALE[skala].ile}){
  const pierwszy=wpisy.map(w=>w.dzien).sort()[0],l=[]
  for(let d=dzis,i=0;i<ile;i++){
    const [od,koniec]=granice(skala,d)
    d=dodaj(od,-1)
    if(!pierwszy||koniec<pierwszy)break
    const w=wpisy.filter(x=>x.dzien>=od&&x.dzien<=koniec),b=w.filter(x=>x.grupa==='bieg'),sp=b.filter(x=>metryTreningu(x)!==null&&sekundyTreningu(x)>0&&zPlanu(x.rodzaj)==='Spokojny'),j=jednostki.filter(x=>x.data>=od&&x.data<=koniec&&x.stan!=='odpoczynek')
    const minelo=j.filter(x=>x.stan!=='zaplanowany')
    l.unshift({od,do:koniec,trwa:koniec>=dzis,niepelny:od<pierwszy,bieg:{ile:b.length,metry:suma(b,metryTreningu),czas:suma(b,sekundyTreningu),bezDystansu:b.filter(x=>metryTreningu(x)===null).length,najdluzszy:Math.max(0,...b.map(x=>metryTreningu(x)??0))||null},
      inne:{ile:w.length-b.length,czas:suma(w.filter(x=>x.grupa!=='bieg'),czasTreningu)},obciazenie:obciazenie(w,od,koniec),
      plan:j.length?{jednostek:j.length,wykonane:j.filter(x=>x.stan==='wykonany').length,minelo:minelo.length,metry:suma(j.filter(x=>grupaPlanu(x.typ)==='bieg'),x=>x.cel?.metry),obciazenie:planPunkty(j)}:null,
      tempoSpokojne:sp,pomiarSpokojnych:pomiarTempa(b.filter(x=>zPlanu(x.rodzaj)==='Spokojny'))})
  }
  // Jedna podstawa tempa dla całej serii: zmiana sposobu pomiaru nie może wyglądać jak poprawa formy.
  const dosc=l.map(t=>t.tempoSpokojne).filter(x=>x.length>=MIN.spokojnych),podstawa=dosc.length&&dosc.every(x=>podstawaSpokojnych(x,MIN.spokojnych)==='ruch')?'ruch':'calosc'
  for(const t of l)t.tempoSpokojne=tempoSpokojnych(t.tempoSpokojne,MIN.spokojnych,podstawa)
  return l
}
// Nachylenie prostej najmniejszych kwadratów na okres, tylko z pełnych okresów. „zmiana” to nachylenie wobec średniej.
export function trend(wartosci){
  const l=wartosci.map((y,x)=>({x,y})).filter(p=>p.y!==null&&p.y!==undefined)
  if(l.length<MIN.trend)return {stan:'za mało danych',jest:l.length,trzeba:MIN.trend}
  const mx=suma(l,p=>p.x)/l.length,my=suma(l,p=>p.y)/l.length,k=suma(l,p=>(p.x-mx)*(p.y-my))/suma(l,p=>(p.x-mx)**2)
  return {stan:'policzone',okresow:l.length,srednia:my,naOkres:k,zmiana:my?k/my:null}
}
const pelne=l=>l.filter(t=>!t.trwa&&!t.niepelny)
// Co najmniej trzy tygodnie z rzędu z rosnącą albo malejącą objętością.
export function bloki(tygodnie){
  const l=pelne(tygodnie),wynik=[]
  for(let i=1,od=0,kierunek=0;i<=l.length;i++){
    const k=i<l.length?Math.sign(l[i].bieg.metry-l[i-1].bieg.metry):0
    if(k===kierunek&&k)continue
    // Pusty tydzień nie należy do bloku: powrót po przerwie opisuje przerwy().
    if(kierunek>0&&!l[od].bieg.metry)od++
    const koniec=kierunek<0&&!l[i-1].bieg.metry?i-1:i
    if(kierunek&&koniec-od>=MIN.blok)
      wynik.push({rodzaj:kierunek>0?'budowanie':'schodzenie',od:l[od].od,do:l[koniec-1].do,tygodni:koniec-od,metry:l.slice(od,koniec).map(t=>t.bieg.metry)})
    od=i-1
    kierunek=k
  }
  return wynik
}
// Przerwa: co najmniej dwa pełne tygodnie bez żadnego treningu między tygodniami z treningiem.
export function przerwy(tygodnie){
  const l=pelne(tygodnie),wynik=[],sr=x=>x.length?Math.round(suma(x,t=>t.bieg.metry)/x.length):null
  for(let i=0;i<l.length;i++){
    if(l[i].obciazenie.treningi)continue
    let k=i
    while(k<l.length&&!l[k].obciazenie.treningi)k++
    if(i>0&&k<l.length&&k-i>=MIN.przerwa)wynik.push({od:l[i].od,do:l[k-1].do,tygodni:k-i,przed:sr(l.slice(Math.max(0,i-4),i)),po:l.slice(k,k+4).map(t=>t.bieg.metry)})
    i=k
  }
  return wynik
}
export function obciazenieWobecSredniej(tygodnie,ile=8){
  const l=pelne(tygodnie),ost=l.at(-1),wcz=l.slice(-1-ile,-1)
  if(wcz.length<MIN.trend)return {stan:'za mało danych',jest:wcz.length,trzeba:MIN.trend}
  const s=suma(wcz,t=>t.obciazenie.punkty)/wcz.length
  return {stan:'policzone',od:ost.od,punkty:ost.obciazenie.punkty,srednia:Math.round(s),tygodni:wcz.length,zmiana:s?ost.obciazenie.punkty/s-1:null,bezPunktow:suma([...wcz,ost],t=>t.obciazenie.bezPunktow)}
}
// Regularność dwóch kolejnych okien: średnia dni treningowych w tygodniu.
export function regularnoscOkien(tygodnie,ile=4){
  const l=pelne(tygodnie)
  if(l.length<2*ile)return {stan:'za mało danych',jest:l.length,trzeba:2*ile}
  const dni=x=>d1(suma(x,t=>t.obciazenie.dni)/x.length),a=dni(l.slice(-2*ile,-ile)),b=dni(l.slice(-ile))
  return {stan:'policzone',tygodni:ile,wczesniej:a,teraz:b,roznica:d1(b-a)}
}
export const podsumowanie=tygodnie=>({bloki:bloki(tygodnie),przerwy:przerwy(tygodnie),obciazenie:obciazenieWobecSredniej(tygodnie),regularnosc:regularnoscOkien(tygodnie)})
