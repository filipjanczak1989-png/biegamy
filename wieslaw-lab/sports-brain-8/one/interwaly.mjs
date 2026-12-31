import {miary} from './przebieg.mjs'
import {seria} from './nauka-biegu.mjs'
// Powtórzenia i przerwy z przebiegu treningu. Najpierw okrążenia naciśnięte na zegarku, potem samo tempo. Każdy wynik mówi, skąd ma podział.
// Obserwacja to zdanie z liczb. Hipoteza stoi osobno, zawsze z obserwacją, z której wynika, i nigdy nie dotyczy zdrowia.
const srednia=l=>l.reduce((n,x)=>n+x,0)/l.length
// Podział wartości na dwie grupy (2-średnie w jednym wymiarze). Próg wypada w połowie drogi między ich środkami.
function dwieGrupy(l){
  let a=Math.min(...l),b=Math.max(...l)
  for(let i=0;i<30;i++){
    const g=(a+b)/2,x=l.filter(v=>v<g),y=l.filter(v=>v>=g)
    if(!x.length||!y.length)return null
    const na=srednia(x),nb=srednia(y)
    if(na===a&&nb===b)break
    a=na;b=nb
  }
  return {wolno:a,szybko:b,prog:(a+b)/2}
}
// Różnica temp, od której mówimy o dwóch intensywnościach, i najkrótsze powtórzenie w sekundach.
export const PROGI=Object.freeze({roznica:1.18,najkrotsze:15,przerwa:10,rowno:.03,koniec:.03,start:.02,cel:.02})
export function podzial(p){
  const lapy=p.okrazenia.filter(x=>x.do-x.od>=PROGI.najkrotsze)
  if(lapy.some(x=>x.zKroku&&x.przerwa)&&lapy.some(x=>x.zKroku&&!x.przerwa))return zloz(p,lapy.map(x=>({od:x.od,do:x.do,praca:!x.przerwa})),'kroki zegarka')
  if(lapy.length>=5&&lapy.some(x=>x.rodzaj==='ręczne')&&p.metry){
    const v=lapy.map(x=>{const m=miary(p,x.od,x.do);return m.metry/m.czas})
    // Przy przerwach w staniu drugą grupą było samo stanie, więc rozgrzewka i schłodzenie wchodziły do powtórzeń (Cloud II, 7b8c3dae: 7 zamiast 5).
    // Najpierw dzielimy okrążenia przebiegnięte. Dopiero gdy same się nie dzielą, liczą się też postoje.
    const dzieli=l=>{const g=l.length>1?dwieGrupy(l):null;return g&&g.szybko/g.wolno>=PROGI.roznica&&l.filter(x=>x>=g.prog).length>=2?g:null},g=dzieli(v.filter(x=>x>.8))??dzieli(v)
    // Szybsze okrążenia jedno po drugim, bez ani jednej przerwy, to nie powtórzenia: tak wyglądał bieg z małą różnicą temp razem z przerwami.
    const szybkie=g?v.flatMap((x,i)=>x>=g.prog?[i]:[]):[]
    // Stoper zatrzymany na przerwę: okrążenia przerwy nie ma, jest luka w czasie między dwoma okrążeniami (ESC-05).
    const luka=i=>lapy[i+1].od-lapy[i].do>=PROGI.przerwa
    // Rozgrzewka albo schłodzenie w tempie zbliżonym do powtórzeń: skrajne okrążenie tuż obok innego szybkiego, o wyraźnie innej długości (ESC-04).
    const dl=szybkie.map(i=>lapy[i].do-lapy[i].od).sort((a,b)=>a-b),sr=dl[dl.length>>1],inne=i=>{const t=lapy[i].do-lapy[i].od;return t<sr*.6||t>sr*1.6}
    if(szybkie.length>2&&szybkie[1]-szybkie[0]===1&&!luka(szybkie[0])&&inne(szybkie[0]))szybkie.shift()
    if(szybkie.length>2&&szybkie.at(-1)-szybkie.at(-2)===1&&!luka(szybkie.at(-2))&&inne(szybkie.at(-1)))szybkie.pop()
    if(szybkie.some((x,i)=>i&&(x-szybkie[i-1]>1||luka(szybkie[i-1]))))return zloz(p,lapy.flatMap((x,i)=>[{od:x.od,do:x.do,praca:szybkie.includes(i)},...(i+1<lapy.length&&luka(i)?[{od:x.do,do:lapy[i+1].od,praca:false}]:[])]),'okrążenia')
  }
  return p.metry?zTempa(p):null
}
function zTempa(p){
  // Rozgrzewka i postoje rozmywają podział, więc grupy liczymy z próbek w ruchu.
  const l=p.probki,ruch=l.filter(x=>x.v>.8).map(x=>x.v),g=ruch.length>30?dwieGrupy(ruch):null
  if(!g||g.szybko/g.wolno<PROGI.roznica)return null
  const surowe=[]
  for(let i=1;i<l.length;i++){const praca=l[i].v>=g.prog,o=surowe.at(-1);if(o&&o.praca===praca)o.do=l[i].t;else surowe.push({od:l[i-1].t,do:l[i].t,praca})}
  const zlacz=(l,test)=>{const w=[];for(const x of l){const o=w.at(-1);if(o&&(o.praca===x.praca||test(x)))o.do=x.do;else w.push({...x})}return w}
  const bezDziur=zlacz(surowe,x=>!x.praca&&x.do-x.od<PROGI.przerwa),gotowe=zlacz(bezDziur,x=>x.praca&&x.do-x.od<PROGI.najkrotsze)
  const praca=gotowe.filter(x=>x.praca)
  if(praca.length<2)return null
  // Bieg z jednym szybszym kilometrem to nie interwały. Powtórzenia muszą być do siebie podobne długością.
  const dl=praca.map(x=>x.do-x.od).sort((a,b)=>a-b),sr=dl[dl.length>>1]
  if(dl.filter(x=>x>=sr*.6&&x<=sr*1.6).length<Math.max(2,dl.length*.6))return null
  return zloz(p,gotowe,'tempo')
}
function zloz(p,czesci,skad){
  const pierwsza=czesci.findIndex(x=>x.praca),ostatnia=czesci.findLastIndex(x=>x.praca),powtorzenia=[]
  if(pierwsza<0)return null
  // Przerwa z dwóch okrążeń, na przykład stanie i marsz, to jedna przerwa (ESC-06).
  const zlaczone=czesci.slice(pierwsza,ostatnia+1).reduce((w,x)=>{const o=w.at(-1);if(o&&!o.praca&&!x.praca)o.do=x.do;else w.push({...x});return w},[])
  for(const x of zlaczone){
    const m=miary(p,x.od,x.do)
    if(x.praca)powtorzenia.push({nr:powtorzenia.length+1,...m,tetnoKonca:tetnoW(p,x.do),przerwa:null})
    else{const o=powtorzenia.at(-1);if(o)o.przerwa={...m,...regeneracja(p,x.od,x.do)}}
  }
  return {skad,rozgrzewka:czesci[pierwsza].od>30?miary(p,0,czesci[pierwsza].od):null,powtorzenia,schlodzenie:p.czas-czesci[ostatnia].do>30?miary(p,czesci[ostatnia].do,p.czas):null}
}
// Tętno w chwili t: średnia z ostatnich 5 sekund.
const tetnoW=(p,t)=>{const l=p.probki.filter(x=>x.tetno!==undefined&&x.t>t-5.5&&x.t<=t+.5);return l.length?Math.round(srednia(l.map(x=>x.tetno))):null}
// O ile spadło tętno do końca przerwy i po równej minucie. Minuty nie ma, gdy przerwa była krótsza.
const regeneracja=(p,od,koniec)=>{const a=tetnoW(p,od),b=tetnoW(p,koniec),m=koniec-od>=60?tetnoW(p,od+60):null;return {spadek:a!==null&&b!==null?a-b:null,spadekMinuta:a!==null&&m!==null?a-m:null}}

// cel: {od,do} w s/km. Bez celu nie ma różnicy względem założenia. poprzednie: wynik tej samej funkcji z wcześniejszego treningu.
export function analizaInterwalow(podzialu,{cel=null,poprzednie=null}={}){
  const l=podzialu.powtorzenia.filter(x=>x.tempo),s=seria(l.map(x=>({raz:x.nr,tempo:x.tempo})))
  const wzglCelu=t=>!cel?null:t<cel.od?t-cel.od:t>cel.do?t-cel.do:0
  const powtorzenia=podzialu.powtorzenia.map((x,i,w)=>({...x,wobecCelu:x.tempo?wzglCelu(x.tempo):null,wobecPoprzedniego:i&&x.tempo&&w[i-1].tempo?x.tempo-w[i-1].tempo:null}))
  if(s.stan!=='policzone')return {...podzialu,powtorzenia,stan:'za mało powtórzeń',pytania:[]}
  // Nachylenie prostej przez kolejne tempa, w sekundach na kilometr na każde następne powtórzenie.
  const n=l.length,sx=(n+1)/2,st=srednia(l.map(x=>x.tempo)),nachylenie=l.reduce((a,x,i)=>a+(i+1-sx)*(x.tempo-st),0)/l.reduce((a,_,i)=>a+(i+1-sx)**2,0)
  // Ta sama podstawa co w każdym powtórzeniu: czas w ruchu.
  const metry=l.reduce((a,x)=>a+x.metry,0),lacznie=l.reduce((a,x)=>a+x.ruch,0)/metry*1000
  const w={...podzialu,powtorzenia,stan:'policzone',tempo:lacznie,rozrzut:s.rozrzut,najlepsze:s.najszybsze.raz,najslabsze:s.najwolniejsze.raz,nachylenie,cel}
  return {...w,pytania:pytania(w,l,poprzednie)}
}
const min=s=>{const x=Math.round(s);return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')},proc=x=>(Math.round(Math.abs(x)*1000)/10).toLocaleString('pl-PL')+'%',okolo=n=>Math.round(Math.abs(n))
const sek=n=>okolo(n)+' s/km'
function pytania(w,l,poprz){
  const q=[],dodaj=(pytanie,obserwacja,hipoteza)=>q.push({pytanie,obserwacja,...(hipoteza?{hipoteza}:{})})
  const pierwsze=l[0].tempo,reszta=srednia(l.slice(1).map(x=>x.tempo)),r=(pierwsze-reszta)/reszta,koniec=l.slice(-Math.max(1,Math.floor(n3(l)))),poczatek=l.slice(0,Math.max(1,Math.floor(n3(l)))),z=(srednia(koniec.map(x=>x.tempo))-srednia(poczatek.map(x=>x.tempo)))/srednia(poczatek.map(x=>x.tempo))
  const szybko=r<=-PROGI.start,zwolnil=z>=PROGI.koniec
  dodaj('Czy początek był za szybki?',szybko?'Pierwsze powtórzenie było szybsze od średniej pozostałych o '+sek(pierwsze-reszta)+' ('+proc(r)+').':r>=PROGI.start?'Nie. Pierwsze powtórzenie było wolniejsze od średniej pozostałych o '+sek(pierwsze-reszta)+'.':'Nie. Pierwsze powtórzenie różni się od średniej pozostałych o '+sek(pierwsze-reszta)+'.',
    szybko&&zwolnil?'Szybki początek mógł się przyczynić do wolniejszej końcówki. Same dane tego nie rozstrzygają: podobnie działa wiatr, teren albo zmęczenie z poprzednich dni.':null)
  if(w.cel){
    const wCelu=w.powtorzenia.filter(x=>x.wobecCelu===0).length,szybciej=w.powtorzenia.filter(x=>x.wobecCelu<0).length,wolniej=w.powtorzenia.filter(x=>x.wobecCelu>0).length
    dodaj('Czy tempo zgadzało się z założeniem?','W zakresie '+min(w.cel.od)+'–'+min(w.cel.do)+'/km: '+wCelu+' z '+l.length+'.'+(szybciej?' Szybciej: '+szybciej+'.':'')+(wolniej?' Wolniej: '+wolniej+'.':'')+' Średnio '+min(w.tempo)+'/km.')
  }
  dodaj('Czy końcówka zwolniła?',(zwolnil?'Tak. Ostatnia część powtórzeń była wolniejsza od pierwszej o '+proc(z)+'.':z<=-PROGI.koniec?'Nie. Ostatnia część powtórzeń była szybsza od pierwszej o '+proc(z)+'.':'Nie. Pierwsza i ostatnia część różnią się o '+proc(z)+'.')+' Od najszybszego do najwolniejszego: '+proc(w.rozrzut)+' średniego tempa.')
  const t=l.filter(x=>x.tetno&&x.tetno.pokrycie>=.8)
  if(t.length<2)dodaj('Jak zmieniało się tętno?','W pliku nie ma tętna z tych powtórzeń.')
  else{
    const zm=t.at(-1).tetno.srednia-t[0].tetno.srednia,dt=(t.at(-1).tempo-t[0].tempo)/t[0].tempo
    dodaj('Jak zmieniało się tętno?','Średnie tętno: '+t.map(x=>Math.round(x.tetno.srednia)).join(', ')+'. Najwyższe: '+Math.round(Math.max(...t.map(x=>x.tetno.max)))+'.',
      zm>=5&&Math.abs(dt)<PROGI.koniec?'Tętno rosło o '+okolo(zm)+' ud./min przy podobnym tempie. Tak bywa, gdy przerwy są krótkie albo jest ciepło. To opis tego treningu, a nie ocena formy.':null)
  }
  const pr=l.slice(0,-1).map(x=>x.przerwa).filter(Boolean)
  if(pr.length){
    const c=pr.map(x=>x.czas),sp=pr.map(x=>x.spadek).filter(x=>x!==null)
    dodaj('Jak wyglądały przerwy?',(Math.max(...c)-Math.min(...c)<=3?'Wszystkie po około '+min(srednia(c))+'.':'Od '+min(Math.min(...c))+' do '+min(Math.max(...c))+', średnio '+min(srednia(c))+'.')+(sp.length?' Tętno spadało w nich średnio o '+Math.round(srednia(sp))+' ud./min, w ostatniej o '+sp.at(-1)+'.':''))
  }
  if(poprz?.stan==='policzone'){
    const podobne=podobneSerie(w,poprz),r2=w.tempo-poprz.tempo,n=l.length,m=poprz.powtorzenia.length
    dodaj('Czy jest lepiej niż poprzednio?',!podobne?'Te treningi za bardzo się różnią długością powtórzeń, żeby porównać tempo.':(Math.abs(r2)<1?'Średnie tempo jest takie samo.':'Średnie tempo jest '+(r2<0?'szybsze':'wolniejsze')+' o '+sek(r2)+'.')+(n!==m?' Powtórzeń było '+n+', a poprzednio '+m+'.':'')+' Rozrzut: '+proc(w.rozrzut)+', poprzednio '+proc(poprz.rozrzut)+'.',
      podobne&&Math.abs(r2)>=1?'Różnica między dwoma treningami to jeszcze nie zmiana formy. Trasa, pogoda i długość przerw też wpływają na tempo.':null)
  }
  return q
}
const n3=l=>l.length/3
export function podobneSerie(a,b){
  const m=x=>srednia(x.powtorzenia.map(y=>y.metry??0)),t=x=>srednia(x.powtorzenia.map(y=>y.czas))
  return m(a)>0&&m(b)>0&&Math.abs(m(a)-m(b))/m(b)<=.1||Math.abs(t(a)-t(b))/t(b)<=.05
}
// Realizacja rozpisanej jednostki: powtórzenia z pliku obok powtórzeń z planu, po kolei. Dopasowujemy tylko przy zgodnej liczbie.
export function planIWykonanie(odcinki,w){
  const plan=odcinki.flatMap((o,i)=>['Interwał','Podbieg','Fartlek'].includes(o.rodzaj)?Array.from({length:o.powtorzenia},()=>({etap:i+1,metry:o.metry??null,sekundy:o.sekundy??null,tempo:o.tempo??null,tempoDo:o.tempoDo??o.tempo??null})):[])
  if(!plan.length||!w)return null
  if(plan.length!==w.powtorzenia.length)return {zgodne:false,plan:plan.length,jest:w.powtorzenia.length}
  return {zgodne:true,plan:plan.length,jest:plan.length,pary:plan.map((k,i)=>{const x=w.powtorzenia[i];return {...k,nr:x.nr,wykonano:{metry:x.metry,czas:x.czas,tempo:x.tempo},dlugosc:k.metry?x.metry/k.metry-1:k.sekundy?x.czas/k.sekundy-1:null}})}
}
