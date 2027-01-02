// Fragmenty, o które pyta człowiek po biegu: części treningu, strata czasu, podbieg i to, co po nim, jakość przerw, najszybsze ciągłe odcinki.
// Liczy z tych samych odcinków i miar co reszta analizy. Nie nadaje przyczyn: mówi, co było w tym miejscu w pliku, albo że nic nie widać.
import {czasW,dystansW} from '../przebieg.mjs'
import {miary,najlepsze} from './zakresy-biegu.mjs'
import {suma,sr,mediana} from './fakty-biegu.mjs'
// Umowy tego pliku. Progi produktowe, nie wyniki badań.
export const FRAGMENTY=Object.freeze({strata:.03,minStrataS:5,blok:.08,bokM:800,glownyM:1500,poPodbieguM:300,wysilek:.03,podbiegTetnoS:90,opoznienieS:45,przerwaDluzej:15})
const pokrywa=(x,y)=>Math.max(0,Math.min(x.do,y.do)-Math.max(x.od,y.od)),OBOK=new Set(['Rozgrzewka','Schłodzenie','Marsz','Przerwa'])
export const NAJ=Object.freeze([[400,'400 m'],[1000,'1 km'],[3000,'3 km'],[5000,'5 km'],[10000,'10 km'],[21097.5,'półmaraton'],[42195,'maraton']])

// ── Części treningu ──
// Plan mówi wprost, co było rozgrzewką i schłodzeniem. Bez planu szukamy jednego szybszego bloku między dwiema spokojniejszymi częściami. To przypuszczenie i tak jest nazwane.
export function czesciBiegu(p,{plan=null,tempo,rodzaj=null,srodowisko=null}){
  if(!(p.metry>0))return null
  const o=plan?.odcinki??[],jeden=o.length>1&&o.every(x=>(x.powtorzenia??1)===1)&&o.some(x=>OBOK.has(x.rodzaj))&&o.some(x=>!OBOK.has(x.rodzaj))
  if(jeden){
    const b=[];let m=0
    for(const x of o){
      const od=czasW(p,Math.min(m,p.metry)),ko=x.metry?czasW(p,Math.min(p.metry,m+x.metry)):Math.min(p.czas,od+x.sekundy)
      if(ko-od<20)break
      b.push({rodzaj:x.rodzaj,od,do:ko,obok:OBOK.has(x.rodzaj),tempoPlan:x.tempo?{od:x.tempo,do:x.tempoDo??x.tempo}:null});m=dystansW(p,ko)
    }
    // Reszta biegu po ostatnim odcinku planu należy do ostatniej części.
    if(b.length)b.at(-1).do=p.czas
    const g=b.filter(x=>!x.obok)
    if(b.length>1&&g.length)return zloz(p,'plan',b,g)
  }
  if(srodowisko==='zawody'||rodzaj==='Start'||tempo.stan!=='policzone')return null
  const K=p.metry>=6000?500:250,n=Math.floor(p.metry/K),l=[]
  for(let i=0;i<n;i++){const a=czasW(p,i*K),c=czasW(p,(i+1)*K),x=c>a?miary(p,a,c):null;if(!x?.tempo)return null;l.push(x)}
  const bok=Math.ceil(FRAGMENTY.bokM/K),gl=Math.ceil(FRAGMENTY.glownyM/K);if(n<2*bok+gl)return null
  // Sumy od początku, żeby każdy podział kosztował tyle samo.
  const S=[0],Q=[0];for(const x of l){S.push(S.at(-1)+x.tempo);Q.push(Q.at(-1)+x.tempo**2)}
  const bl=(a,b)=>Q[b]-Q[a]-(S[b]-S[a])**2/(b-a),s=(a,b)=>(S[b]-S[a])/(b-a);let naj=null
  for(let a=bok;a<=n-bok-gl;a++)for(let b=a+gl;b<=n-bok;b++){const e=bl(0,a)+bl(a,b)+bl(b,n);if(!naj||e<naj.e)naj={a,b,e}}
  const {a,b}=naj,x=s(0,a),y=s(a,b),z=s(b,n)
  // Obie części obok muszą być wyraźnie wolniejsze, a blok równy: żaden jego odcinek nie jest tak wolny jak one.
  if((x-y)/y<FRAGMENTY.blok||(z-y)/y<FRAGMENTY.blok||l.slice(a,b).some(q=>q.tempo>=Math.min(x,z)))return null
  const A=czasW(p,a*K),B=czasW(p,b*K),h=p.ma.wysokosc?t=>{const m=miary(p,Math.max(0,t-5),Math.min(p.czas,t+5));return m}:null
  if(h){const m=miary(p,A,B);if((m.wDol-m.wGore)/m.metry>.01)return null}
  return zloz(p,'przypuszczenie',[{rodzaj:'Rozgrzewka',od:0,do:A,obok:true},{rodzaj:'Bieg',od:A,do:B,obok:false},{rodzaj:'Schłodzenie',od:B,do:p.czas,obok:true}],[{od:A,do:B}])
}
function zloz(p,skad,b,g){
  const od=g[0].od,ko=g.at(-1).do,m=miary(p,od,ko),sroM=dystansW(p,od)+m.metry/2,pol=m.metry>=1000?[miary(p,od,czasW(p,sroM)),miary(p,czasW(p,sroM),ko)]:null
  return {skad,bloki:b.map(x=>{const q=miary(p,x.od,x.do);return {rodzaj:x.rodzaj,obok:x.obok,od:x.od,do:x.do,metry:q.metry,czas:q.ruch,tempo:q.tempo,tetno:q.tetno?.pokrycie>=.8?q.tetno.srednia:null,tempoPlan:x.tempoPlan??null}}),
    glowna:{od,do:ko,metry:m.metry,czas:m.ruch,tempo:m.tempo,tetno:m.tetno?.pokrycie>=.8?m.tetno.srednia:null,tempoPlan:g.length===1?g[0].tempoPlan??null:null,polowy:pol&&pol[0].tempo&&pol[1].tempo?{pierwsza:pol[0].tempo,druga:pol[1].tempo,roznica:pol[1].tempo-pol[0].tempo}:null}}
}

// ── Strata czasu ──
// Ile sekund dłużej trwał fragment niż w typowym tempie tego biegu (mediana pełnych kilometrów). Postoje stoją osobno, bo nie są wolniejszym biegiem.
// W serii punktem odniesienia jest mediana powtórzeń, a przerwy nie są stratą. Strata to rachunek, nie ocena.
export function strataCzasu(p,{tempo,powtorzenia,czesci,trasa,plan=null}){
  const w=[],post=p.przerwy.filter(x=>x.do-x.od>=10),pod=(a,b)=>trasa.podbiegi.find(x=>pokrywa(x,{od:a,do:b})/(b-a)>=.3)??null
  if(powtorzenia){
    const l=powtorzenia.lista.filter(x=>x.tempo);if(!powtorzenia.porownywalne||l.length<3)return {stan:'nie porównuję',powod:'powtórzenia mają różną długość',lista:[]}
    const m=mediana(l.map(x=>x.tempo));for(const x of l){const s=(x.tempo-m)*x.metry/1000;if((x.tempo-m)/m>=FRAGMENTY.strata/2&&s>=1)w.push({co:'powtórzenie',nr:[x.nr,x.nr],od:x.od,do:x.do,sekundy:s,tempo:x.tempo,podbieg:!!pod(x.od,x.do)})}
    return {stan:'policzone',wobec:m,wobecCzego:'mediana powtórzeń',lista:w.sort((a,b)=>b.sekundy-a.sekundy),razem:suma(w,x=>x.sekundy)}
  }
  if(tempo.stan!=='policzone')return {stan:'za krótki bieg',lista:[]}
  // Niepełny ostatni kilometr nie wchodzi: jego tempo liczy się z krótszego odcinka.
  const g=czesci?.glowna??{od:0,do:p.czas},cale=tempo.odcinki.pelne.filter(x=>!x.niepelny&&x.od>=g.od-1&&x.do<=g.do+1)
  if(cale.length<3)return {stan:'za krótki bieg',lista:[]}
  const m=mediana(cale.map(x=>x.tempo));let gr=null
  for(const x of cale){
    const s=(x.tempo-m)*x.metry/1000,wolno=(x.tempo-m)/m>=FRAGMENTY.strata,gorka=!!pod(x.od,x.do)
    if(!wolno){gr=null;continue}
    if(gr&&gr.podbieg===gorka){gr.nr[1]=x.nr;gr.do=x.do;gr.sekundy+=s;gr.metry+=x.metry;gr.ruch+=x.ruch;gr.tempo=gr.ruch/gr.metry*1000}else w.push(gr={co:'wolniejszy fragment',nr:[x.nr,x.nr],od:x.od,do:x.do,sekundy:s,metry:x.metry,ruch:x.ruch,tempo:x.tempo,podbieg:gorka})
  }
  for(const x of post)if(x.od>=g.od&&x.do<=g.do)w.push({co:'postój',od:x.od,do:x.do,sekundy:x.do-x.od,stoper:x.skad==='stoper'})
  const l=w.filter(x=>x.sekundy>=FRAGMENTY.minStrataS).sort((a,b)=>b.sekundy-a.sekundy)
  return {stan:'policzone',wobec:m,wobecCzego:'typowy '+(tempo.odcinki.krok===1000?'kilometr':'odcinek'),lista:l,razem:suma(l,x=>x.sekundy)}
}

// ── Podbieg, wysiłek na nim i tempo tuż po nim ──
// Wysiłek widać w tętnie albo mocy. Tętno spóźnia się za wysiłkiem, więc pomijamy pierwsze 45 s, a krótkich podbiegów z tętna nie oceniamy.
export function wysilekNaPodbiegach(p,trasa,jakoscTetna){
  if(trasa.stan!=='policzone'||!trasa.podbiegi.length)return {stan:'bez podbiegów',lista:[]}
  const gory=[...trasa.podbiegi,...trasa.zbiegi],plasko=trasa.plaskie??[],waz=(l,f)=>{const z=l.map(x=>[f(x),x.do-x.od]).filter(x=>x[0]!==null);return z.length?suma(z,x=>x[0]*x[1])/suma(z,x=>x[1]):null}
  const moc=(a,b)=>{const m=b-a>=10?miary(p,a,b).moc:null;return m?.pokrycie>=.8?m.srednia:null},tet=(a,b)=>{const m=b-a>=20?miary(p,a,b).tetno:null;return m?.pokrycie>=.8?m.srednia:null}
  const lista=trasa.podbiegi.map((x,i)=>{
    const a=x.doM,b=Math.min(p.metry,a+FRAGMENTY.poPodbieguM),nast=gory.find(y=>y!==x&&y.odM<b&&y.doM>a&&y.zmiana>0),po=b-a>=FRAGMENTY.poPodbieguM*.9&&!nast?miary(p,czasW(p,a),czasW(p,b)):null,q=Math.max(0,x.odM-FRAGMENTY.poPodbieguM),przed=x.odM-q>=FRAGMENTY.poPodbieguM*.9&&!trasa.podbiegi.some(y=>y!==x&&y.doM>q&&y.odM<x.odM)?miary(p,czasW(p,q),x.od):null
    return {nr:i+1,od:x.od,do:x.do,tempo:x.tempo,nachylenie:x.nachylenie,przed:przed?.tempo??null,po:po?.tempo??null,poOd:po?.od??null,poDo:po?.do??null,poZbieg:po?trasa.zbiegi.some(y=>y.odM<b&&y.doM>a+50):null,tetno:x.do-x.od>=FRAGMENTY.podbiegTetnoS?tet(x.od+FRAGMENTY.opoznienieS,x.do):null,moc:moc(x.od,x.do)}
  })
  const tP=jakoscTetna==='dobra'?waz(lista,x=>x.tetno):null,tR=jakoscTetna==='dobra'?waz(plasko,x=>x.do-x.od>=60?tet(x.od+Math.min(FRAGMENTY.opoznienieS,(x.do-x.od)/2),x.do):null):null,mP=waz(lista,x=>x.moc),mR=waz(plasko,x=>moc(x.od,x.do)),[a,b,z]=tP&&tR?[tP,tR,'tętno']:mP&&mR?[mP,mR,'moc']:[null,null,null]
  return {stan:'policzone',lista,ztetna:tP&&tR?{podbiegi:tP,plasko:tR,roznica:tP-tR}:null,zmocy:mP&&mR?{podbiegi:mP,plasko:mR,roznica:mP-mR}:null,z,ocena:a===null?null:(a-b)/b>=FRAGMENTY.wysilek?'większy':(a-b)/b<=-FRAGMENTY.wysilek?'mniejszy':'taki sam'}
}

// ── Przerwy ──
export function jakoscPrzerw(powtorzenia,plan=null){
  const l=powtorzenia.lista.slice(0,-1).map(x=>({po:x.nr,...x.przerwa})).filter(x=>x.czas),s=plan?.odcinki?.filter(x=>(x.powtorzenia??1)>1)??[],cel=s.length===1?s[0].truchtSek??s[0].postojSek??null:null
  if(l.length<2)return null
  const c=l.map(x=>x.czas),m=sr(c),n=Math.floor(l.length/2),sp=l.filter(x=>Number.isFinite(x.spadek)),pierwsze=sp.slice(0,Math.floor(sp.length/2)),ost=sp.slice(-Math.floor(sp.length/2))
  return {ile:l.length,rozrzut:Math.max(...c)-Math.min(...c),koniec:sr(c.slice(-n))-sr(c.slice(0,n)),cel,dluzsze:cel?l.filter(x=>x.czas-cel>=FRAGMENTY.przerwaDluzej).map(x=>x.po):[],krotsze:cel?l.filter(x=>cel-x.czas>=FRAGMENTY.przerwaDluzej).map(x=>x.po):[],nadmiar:cel?suma(l,x=>Math.max(0,x.czas-cel)):null,
    spadek:pierwsze.length&&ost.length?{poczatek:sr(pierwsze.map(x=>x.spadek)),koniec:sr(ost.map(x=>x.spadek))}:null}
}
// ── Najszybsze ciągłe odcinki ──
// Tylko z dystansu, któremu można ufać. Cały bieg na pełnym dystansie nie jest „odcinkiem”, więc go tu nie powtarzamy.
export const ciagleOdcinki=p=>najlepsze(p,NAJ.map(x=>x[0]).filter(m=>m<=p.metry+.5)).map(x=>({metry:x.metry,nazwa:NAJ.find(y=>y[0]===x.metry)[1],czas:x.czas,od:x.od,do:x.do}))
// Ile danego odcinka zajęły przerwy między powtórzeniami. Kilometr z przerwą w środku nie jest „wolniejszym kilometrem”.
export const przerwyWOdcinku=(x,powtorzenia)=>{if(!powtorzenia)return null;const l=powtorzenia.lista,praca=suma(l,y=>pokrywa(x,y)),r=l.slice(0,-1).reduce((n,y,i)=>n+pokrywa(x,{od:y.do,do:l[i+1].od}),0),a=l[0].od,b=l.at(-1).do;return {przerwa:r,praca,obok:Math.max(0,Math.min(x.do,a)-x.od)+Math.max(0,x.do-Math.max(x.od,b)),czas:x.do-x.od}}
