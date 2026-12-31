// Fair Play na symulatorze sezonu: zgodność z niezależnym wzorcem w Pythonie, kolejność importu, błąd wobec prawdy, klasyfikacja historyczna.
//   node odbior/fair-play.mjs [--ile=500] [--wejscie=plik.jsonl] [--wynik=plik.json] [--wzorzec=wyjscie-pythona.jsonl]
import {readFileSync,writeFileSync,createWriteStream} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {sezon,akcje,KONIEC,ZALOZENIA} from '../symulator-sezonu.mjs'
import {przeglad,wkladAkcji,rekordyWysilkow,ranking,porownajRankingi,nakladaja,stanPomiaru,naDystansie,NOMINALNE,dzienLokalny,koniec,sladSprzeczny,podzielNaWysilki} from '../zasady-wysilku.mjs'
const Z=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3)
export const CHWILE_REKORDOW=[Date.UTC(2025,11,31,23),Date.UTC(2026,11,31,23),KONIEC]
const zDniem=o=>{for(const p of o.pomiary)p.dzien??=dzienLokalny(p.utc);return o}
const opcje=o=>({wybory:new Set(o.wybory),decyzje:o.decyzje,potwierdzone:new Set(o.potwierdzone),zgodaOrganizatora:new Set(o.zgodaOrganizatora)})
export function policz(osoby,l,CHWILE=CHWILE_REKORDOW){
  const chwile=[...new Set([...l.flatMap(a=>a.chwile),...CHWILE,Infinity])],rank=Object.fromEntries(l.map(a=>[a.nazwa,a.chwile.map(()=>[])])),w=osoby.map(o=>{
    zDniem(o);const op=opcje(o),na=new Map(chwile.map(T=>[T,przeglad(o.pomiary,{...op,chwila:T})])),wklady={},czeka={}
    for(const a of l){const x=a.chwile.map(T=>wkladAkcji(na.get(T),a));wklady[a.nazwa]=x.map(y=>y.metry);czeka[a.nazwa]=x.map(y=>y.czeka.length);x.forEach((y,i)=>rank[a.nazwa][i].push({id:o.osoba,metry:y.metry}))}
    const k=na.get(Infinity);return {osoba:o.osoba,wysilki:k.length,dziennik:k.flatMap(x=>x.dziennik).sort(),rekordy:CHWILE.map(T=>rekordyWysilkow(na.get(T),o.zawody.filter(z=>Date.parse(z.dzien)<=T))),wklady,czeka}})
  return {osoby:w,rankingi:Object.fromEntries(Object.entries(rank).map(([k,x])=>[k,x.map(ranking)]))}
}
// One 1.4.6: zostaje pierwszy pomiar, „osobny” liczy się w całości, usunięcie źródła nie przywraca odłożonego duplikatu, ostrzeżenie o śladzie niczego nie zmienia.
export function dzis146(o,chwila=Infinity){
  const s=[],l=o.pomiary.filter(p=>p.zapisano<=chwila).sort((a,b)=>a.zapisano-b.zapisano||(a.id<b.id?-1:1));let k=0
  // Nakładanie sprawdza się z sąsiadami w czasie: lista s jest krótka w oknie dwóch dni.
  const dni=new Map;for(const p of l){const d=Math.floor(p.utc/864e5),blisko=[d-1,d,d+1].flatMap(x=>dni.get(x)??[]);if(blisko.some(q=>nakladaja(p,q))&&o.decyzje[p.id]!=='osobny'){k++;continue}s.push(p);dni.set(d,[...(dni.get(d)??[]),p])}
  return s.map(p=>stanPomiaru(p,chwila)).filter(p=>p.aktywny&&p.dyscyplina==='bieg')
}
export const wklad146=(l,a)=>{const d=new Map;for(const p of l)if(p.dzien>=a.od&&p.dzien<=a.do)d.set(p.dzien,(d.get(p.dzien)??0)+p.metry);return [...d.values()].reduce((n,m)=>n+Math.min(m,a.limitDniaM),0)}
const rek146=l=>{const r={};for(const p of l)for(const [k,m] of Object.entries(NOMINALNE))if(naDystansie(p.metry,m)){const x=k+'|'+(p.miejsce==='bieżnia'?'bieżnia':'trening');if(!r[x]||p.czas<r[x])r[x]=p.czas}return r}
const czasy=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!k.endsWith('zawody')).map(([k,x])=>[k,x.czas]).sort()),rowne=(a,b)=>JSON.stringify(a)===JSON.stringify(b),R=(x,n=1)=>Math.round(x*10**n)/10**n
export function kolejnosc(ile){
  const l=akcje(),k=['losowa','zegarek','telefon'].map(kolejnosc=>sezon({ile,kolejnosc})),n=k.map(x=>policz(x,l.map(a=>({...a,chwile:[Infinity]})),[Infinity])),stare=k.map(x=>x.map(o=>dzis146(o)))
  const osN=n[0].osoby.filter((o,i)=>n.slice(1).some(m=>!rowne(m.osoby[i],o))).length,rok=l.find(a=>a.nazwa==='rok 2026')
  let wk=0,rk=0,mar=0;for(let i=0;i<ile;i++){const w=stare.map(s=>wklad146(s[i],rok)),r=stare.map(s=>rek146(s[i]));if(new Set(w).size>1)wk++;if(r.slice(1).some(x=>!rowne(Object.entries(x).sort(),Object.entries(r[0]).sort())))rk++;if(new Set(r.map(x=>!!x['maraton|trening'])).size>1)mar++}
  const ro=stare.map(s=>ranking(s.map((p,i)=>({id:k[0][i].osoba,metry:wklad146(p,rok)}))));
  return {osob:ile,nowe:{osobyZInnymWynikiem:osN},dzis:{osobyZInnymWklademRocznym:wk,osobyZInnymRekordem:rk,maratonZTreninguZaleznyOdKolejnosci:mar,zmienioneMiejscaRok2026:porownajRankingi(ro[1],ro[2]).zmienioneMiejsca}}
}
export function wobecPrawdy(osoby,wynik,l){
  const rok=l.filter(a=>a.nazwa.startsWith('rok')),blad={nowe:[],dzis:[]},pary={nowe:{ponad:0,nieuczciwi:0},dzis:{ponad:0,nieuczciwi:0}}
  osoby.forEach((o,i)=>{const st=dzis146(o),aktywne=new Set(o.pomiary.filter(p=>stanPomiaru(p).aktywny).map(p=>p.id)),praw=o.prawda.filter(w=>!w.rower&&w.pomiary.some(x=>aktywne.has(x))).map(w=>({dzien:w.dzien,metry:w.metry}))
    for(const a of rok){const p=wklad146(praw,a),n=wynik.osoby[i].wklady[a.nazwa].at(-1),s=wklad146(st,a);if(!p)continue
      for(const [k,x] of [['nowe',n],['dzis',s]]){blad[k].push((x-p)/p);if(x>p)pary[k].ponad+=x-p;if(o.nieuczciwy)pary[k].nieuczciwi+=x-p}}})
  const op=l=>{const s=l.map(Math.abs).sort((a,b)=>a-b);return {sredniProcent:R(100*l.reduce((a,b)=>a+b,0)/l.length,2),mediana:R(100*s[s.length>>1],2),p95:R(100*s[Math.floor(s.length*.95)],2),ponad10Procent:l.filter(x=>x>.1).length,ponizej10Procent:l.filter(x=>x<-.1).length}}
  return {osobolat:blad.nowe.length,nowe:{...op(blad.nowe),nadmiarKm:Math.round(pary.nowe.ponad/1000),nadmiarNieuczciwychKm:Math.round(pary.nowe.nieuczciwi/1000)},dzis:{...op(blad.dzis),nadmiarKm:Math.round(pary.dzis.ponad/1000),nadmiarNieuczciwychKm:Math.round(pary.dzis.nieuczciwi/1000)}}
}
export function historia(osoby,wynik,l){
  const st=osoby,nieuczciwi=new Set(osoby.filter(o=>o.nieuczciwy).map(o=>o.osoba)),T=[...new Set(l.flatMap(a=>a.chwile))],stare=new Map(T.map(t=>[t,st.map(o=>dzis146(o,t))])),sum=(f)=>{const s={akcji:0,zMiejscami:0,zmienioneMiejsca:0,zmianaPierwszejTrojki:0,wypadaja:0,wypadajaNieuczciwi:0,wchodza:0,najwiekszaZmiana:0};for(const a of l){const d=f(a);s.akcji++;s.zmienioneMiejsca+=d.zmienioneMiejsca;if(d.zmienioneMiejsca)s.zMiejscami++;if(d.wypadaja.length||d.wchodza.length)s.zmianaPierwszejTrojki++;s.wypadaja+=d.wypadaja.length;s.wypadajaNieuczciwi+=d.wypadaja.filter(x=>nieuczciwi.has(x)).length;s.wchodza+=d.wchodza.length;for(const z of d.zmiany)if(z.bylo&&z.jest)s.najwiekszaZmiana=Math.max(s.najwiekszaZmiana,Math.abs(z.bylo-z.jest))}return s}
  const r146=(a,t)=>ranking(stare.get(t).map((p,i)=>({id:osoby[i].osoba,metry:wklad146(p,a)}))),n=a=>wynik.rankingi[a.nazwa]
  return {samaZmianaZasady:sum(a=>porownajRankingi(r146(a,a.chwile[0]),n(a)[0])),sameKorektyPoZamknieciu:sum(a=>porownajRankingi(n(a)[0],n(a)[1])),razemOgloszoneIPrzeliczone:sum(a=>porownajRankingi(r146(a,a.chwile[0]),n(a)[1])),
    rekordy:{osobyZeZmianaRekorduPrzezZasade:osoby.filter((o,i)=>!rowne(Object.fromEntries(Object.entries(rek146(stare.get(KONIEC)[i])).sort()),czasy(wynik.osoby[i].rekordy.at(-1)))).length}}
}
export function f16f20(osoby){
  let sprz=0,potw=0,czeka=0,wyj=0;for(const o of osoby){for(const w of przeglad(o.pomiary,opcje(o)))for(const c of w.czesci){if(c.drugi||c.pomiar.dyscyplina!=='bieg'||!sladSprzeczny(c.pomiar))continue;sprz++;if(!c.rekord.powody.includes('slad'))potw++;else if(c.rekord.stan==='dopuszczony')wyj++;else czeka++}}
  return {wybranePomiaryZeSprzecznymSladem:sprz,potwierdzoneDrugimUrzadzeniem:potw,wyjasnioneRecznie:wyj,czekaja:czeka}
}
export const doPythona=o=>JSON.stringify({osoba:o.osoba,pomiary:o.pomiary.map(({dzien,...p})=>p),wybory:o.wybory,decyzje:o.decyzje,potwierdzone:o.potwierdzone,zgodaOrganizatora:o.zgodaOrganizatora,zawody:o.zawody})
export function porownajZWzorcem(wynik,plik){
  const l=readFileSync(plik,'utf8').trim().split('\n').map(x=>JSON.parse(x)),r=l.pop().rankingi,N=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);let spr=0,roz=0;const przyklady=[],s=(a,b,gdzie)=>{spr++;if(N(a)!==N(b)){roz++;if(przyklady.length<5)przyklady.push({gdzie,js:N(a).slice(0,300),py:N(b).slice(0,300)})}}
  wynik.osoby.forEach((o,i)=>{const p=l[i];s(o.osoba,p.osoba,'osoba');s(o.wysilki,p.wysilki,o.osoba+' wysiłki');s(o.dziennik,p.dziennik,o.osoba+' dziennik');o.rekordy.forEach((x,j)=>s(x,p.rekordy[j],o.osoba+' rekordy '+j));for(const a of Object.keys(o.wklady)){s(o.wklady[a],p.wklady[a],o.osoba+' wkład '+a);s(o.czeka[a],p.czeka[a],o.osoba+' czeka '+a)}})
  for(const [a,x] of Object.entries(wynik.rankingi))x.forEach((k,j)=>s(k.map(y=>[y.id,y.metry,y.miejsce]),r[a][j],'ranking '+a+' '+j))
  return {sprawdzen:spr,rozbieznosci:roz,przyklady}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const ile=+(Z('ile')??500),l=akcje(),osoby=sezon({ile}),wynik=policz(osoby,l)
  if(Z('wejscie')){writeFileSync(Z('wejscie'),[JSON.stringify({akcje:l,chwileRekordow:CHWILE_REKORDOW}),...osoby.map(doPythona)].join('\n')+'\n')}
  const r={opis:'Fair Play: symulator 500 osób, dwa lata, do trzech urządzeń (cztery w tygodniach zmiany zegarka). Dane zmyślone; częstości zdarzeń to założenia.',zalozenia:ZALOZENIA,dane:{osob:ile,wysilkow:osoby.reduce((n,o)=>n+o.prawda.length,0),pomiarow:osoby.reduce((n,o)=>n+o.pomiary.length,0),poprawek:osoby.reduce((n,o)=>n+o.pomiary.reduce((m,p)=>m+p.poprawki.length,0),0),nieuczciwych:osoby.filter(o=>o.nieuczciwy).length,startow:osoby.reduce((n,o)=>n+o.zawody.length,0)},
    kolejnosc:kolejnosc(ile),wobecPrawdy:wobecPrawdy(osoby,wynik,l),historia:historia(osoby,wynik,l),f16f20:f16f20(osoby),...(Z('wzorzec')?{wzorzec:porownajZWzorcem(wynik,Z('wzorzec'))}:{})}
  console.log(JSON.stringify(r,null,1));if(Z('wynik'))writeFileSync(Z('wynik'),JSON.stringify(r,null,1)+'\n');if(r.wzorzec?.rozbieznosci)process.exitCode=1
}
