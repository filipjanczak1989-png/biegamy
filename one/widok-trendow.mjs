import {wykres,KOLORY} from './signature.mjs'
import {km,dzienPl,ile} from './widok-planu.mjs'
import {csv,pobierz} from './eksport.mjs'
// Tygodnie, miesiące i lata obok siebie. Liczy nauka-okresow.mjs na serwerze, tutaj są tylko słowa i wspólne wykresy.
const min=s=>{const x=Math.round(s);return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')},pr=u=>(u>0?'+':u<0?'−':'')+Math.round(Math.abs(u)*100)+'%'
export async function widokTrendow(root,cel,{el,przycisk,lista,api}){
  const m=el(root,'section')
  m.dataset.blok='trendy'
  let skala='tydzien'
  async function pokaz(){
    const r=await api('trendy',{...(cel?{cel}:{}),skala})
    if(!m.isConnected)return
    m.replaceChildren()
    const w=lista(m,'Porównuj',[['tydzien','Tygodnie'],['miesiac','Miesiące'],['rok','Lata']],skala)
    w.onchange=()=>przycisk.wykonaj(()=>{skala=w.value;return pokaz()})
    const l=r.okresy
    if(!l.length)return el(m,'p','W dzienniku nie ma jeszcze treningów.')
    const nazwa=i=>skala==='tydzien'?dzienPl(l[i].od)+' – '+dzienPl(l[i].do):skala==='rok'?l[i].od.slice(0,4):new Date(l[i].od+'T12:00:00Z').toLocaleDateString('pl-PL',{month:'long',year:'numeric',timeZone:'UTC'}),krotko=i=>skala==='tydzien'?+l[i].od.slice(8)+'.'+l[i].od.slice(5,7):skala==='rok'?l[i].od.slice(0,4):l[i].od.slice(5,7)+'.'+l[i].od.slice(2,4)
    const x=l.map((_,i)=>i),niepelny=l.flatMap((t,i)=>t.trwa?[i]:[]),W={x,etykieta:nazwa,krotko,niepelny}
    wykres(m,{...W,tytul:'Bieg: wykonane i plan',opis:'km',serie:[{nazwa:'Wykonane',rodzaj:'slupek',kolor:KOLORY.forma,wartosci:l.map(t=>t.bieg.metry/1000)},...(l.some(t=>t.plan)?[{nazwa:'Plan',rodzaj:'slupek',kolor:KOLORY.druga,wartosci:l.map(t=>t.plan?t.plan.metry/1000:null)}]:[])],wartosc:v=>v.toLocaleString('pl-PL',{maximumFractionDigits:1})+' km',osY:v=>String(v)})
    if(l.some(t=>t.obciazenie.punkty||t.plan?.obciazenie.punkty))wykres(m,{...W,tytul:'Obciążenie: wykonane i plan',opis:'punkty',serie:[{nazwa:'Wykonane',rodzaj:'slupek',kolor:KOLORY.forma,wartosci:l.map(t=>t.obciazenie.punkty)},...(l.some(t=>t.plan&&t.plan.obciazenie.bezCzasu<t.plan.jednostek)?[{nazwa:'Plan',rodzaj:'slupek',kolor:KOLORY.druga,wartosci:l.map(t=>t.plan&&t.plan.obciazenie.bezCzasu<t.plan.jednostek?t.plan.obciazenie.punkty:null)}]:[])],wartosc:v=>Math.round(v)+' pkt',osY:v=>String(v),
      dodatkowo:i=>[l[i].obciazenie.bezPunktow?'treningi bez rodzaju: '+l[i].obciazenie.bezPunktow:'',l[i].plan?.obciazenie.bezCzasu?'plan bez czasu: '+l[i].plan.obciazenie.bezCzasu:''].filter(Boolean).join(' · ')})
    else el(m,'p','Obciążenia nie da się policzyć, bo treningi nie mają rodzaju. Uzupełnisz go w dzienniku.','sub')
    if(l.some(t=>t.tempoSpokojne))wykres(m,{...W,tytul:'Tempo spokojnych biegów',opis:'min/km '+(l.find(t=>t.tempoSpokojne).tempoSpokojne.podstawa==='ruch'?'w ruchu':'z postojami')+', od trzech biegów w okresie',serie:[{nazwa:'Tempo',kolor:KOLORY.forma,wartosci:l.map(t=>t.tempoSpokojne?.tempo??null)}],wartosc:v=>min(v)+'/km',osY:min,odwrotnie:true})
    const zd=el(m,'div'),mianownik={tydzien:'tydzień',miesiac:'miesiąc',rok:'rok'}[skala],T=(n,t,f)=>{if(t.stan==='policzone'&&t.zmiana!==null&&t.srednia)el(zd,'p',n+' · średnio '+f(t.srednia)+(Math.abs(t.zmiana)<.005?', bez wyraźnej zmiany':', zmiana '+pr(t.zmiana)+' na '+mianownik)+' (pełnych okresów: '+t.okresow+')')}
    zd.dataset.blok='wnioski-trendow'
    T('Kilometry',r.trend.metry,v=>km(Math.round(v)));T('Obciążenie',r.trend.obciazenie,v=>Math.round(v)+' pkt');T('Tempo spokojne',r.trend.tempoSpokojne,v=>min(v)+'/km')
    for(const b of r.bloki??[])el(zd,'p',(b.rodzaj==='budowanie'?'Objętość rosła':'Objętość malała')+' przez '+ile(b.tygodni,'tydzień','tygodnie','tygodni')+' z rzędu · '+dzienPl(b.od)+' – '+dzienPl(b.do)+' · '+b.metry.map(v=>Math.round(v/1000)).join(', ')+' km')
    for(const b of r.przerwy??[])el(zd,'p','Przerwa od '+dzienPl(b.od)+' do '+dzienPl(b.do)+' · przed nią średnio '+km(b.przed)+' na tydzień, po niej '+b.po.map(v=>Math.round(v/1000)).join(', ')+' km')
    if(r.regularnosc?.stan==='policzone')el(zd,'p','Regularność · ostatnie 4 tygodnie średnio '+String(r.regularnosc.teraz).replace('.',',')+' dnia z treningiem, poprzednie 4 '+String(r.regularnosc.wczesniej).replace('.',','))
    el(m,'p','Trend to prosta poprowadzona przez pełne okresy. Mówi, co było, a nie co będzie. Pusty okres w środku ma zero, bo w dzienniku nic nie ma.','sub')
    przycisk(m,'Pobierz zestawienie (CSV)',()=>{pobierz('trendy-'+skala+'.csv',csv(['Od','Do','Biegi','Biegi bez dystansu','Bieg (km)','Bieg (min w ruchu, a bez pomiaru ruchu min całkowite; też bez dystansu)','Inne treningi','Dni z treningiem','Punkty','Treningi bez punktów','Plan (km)','Wykonane jednostki','Jednostki w planie','Tempo spokojne (s/km)','Tempo spokojne liczone z'],l.map(t=>[t.od,t.do,t.bieg.ile,t.bieg.bezDystansu,t.bieg.metry/1000,Math.round(t.bieg.czas/60),t.inne.ile,t.obciazenie.dni,t.obciazenie.punkty,t.obciazenie.bezPunktow,t.plan?t.plan.metry/1000:null,t.plan?.wykonane??null,t.plan?.jednostek??null,t.tempoSpokojne?.tempo??null,t.tempoSpokojne?{ruch:'czas w ruchu',calosc:'czas całkowity'}[t.tempoSpokojne.podstawa]:null])));return 'Pobrano zestawienie.'})
  }
  await pokaz()
}
