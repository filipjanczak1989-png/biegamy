// Replay: laboratorium odtwarzania treningu. Lekki odtwarzacz na płótnie, bez renderowania filmu.
// Czyta wyłącznie kontrakt sceny (mapy/kontrakty.mjs: scena i klatka), czyli to samo, co dostanie przyszły pełny Replay.
// Scena „dla innych” przychodzi już bez okolic domu, więc odtwarzacz nie ma czego ukrywać i niczego nie odsłoni.
// Przez lukę GPS i przez strefę ukrytą znacznik znika, a linia jest przerwana: nic nie jest domalowywane.
import {klatka} from '../mapy/kontrakty.mjs'
import {zegar} from './karty.mjs'
export const PREDKOSCI=[10,30,60,120,300]
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
const przerwy=s=>s.zdarzenia.filter(z=>z.rodzaj==='luka'||z.rodzaj==='ukryte')
// Kawałki toru między przerwami. Para sąsiednich klatek tworzy odcinek tylko wtedy, gdy obie mają położenie i nie dzieli ich przerwa.
export function kawalki(s){
  const T=s.tor,P=przerwy(s),w=[];let k=null
  for(let i=0;i<T.t.length;i++){
    const jest=T.x[i]!==null&&T.y[i]!==null,ciag=jest&&k&&!P.some(z=>z.t<T.t[i]&&z.do>T.t[k.at(-1)])&&!P.some(z=>T.t[i]>z.t&&T.t[i]<z.do)
    if(ciag)k.push(i);else{if(k?.length>1)w.push(k);k=jest&&!P.some(z=>T.t[i]>z.t&&T.t[i]<z.do)?[i]:null}
  }
  if(k?.length>1)w.push(k)
  return w
}
// Stan odtwarzania bez przeglądarki: zegar treningu przesuwany o czas ściany razy prędkość. Do testów i do płótna.
export function odtwarzacz(s,{predkosc=60}={}){
  let t=0,gra=false
  return {
    krok(ms){if(gra){t=Math.min(s.czas,t+ms/1000*predkosc);if(t>=s.czas)gra=false}return t},
    graj(){if(t>=s.czas)t=0;gra=true},stoj(){gra=false},idz(c){t=Math.max(0,Math.min(s.czas,c))},predkosc(v){if(v>0)predkosc=v},
    stan:()=>({t,gra,predkosc,klatka:klatka(s,t)})
  }
}
const el=(p,t,tekst='',klasa='')=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;if(klasa)x.className=klasa;p.append(x);return x}
export function replay(host,s,{predkosc=60,barwy=null}={}){
  host.classList.add('ss-replay');host.replaceChildren()
  if(!s.ma.polozenie){el(host,'p','Ten trening nie ma śladu GPS, więc nie ma czego odtwarzać na mapie. Liczby i wykresy są w analizie.','ss-brak').setAttribute('role','status');return {stan:()=>null,zniszcz(){}}}
  const rama=el(host,'div','','ss-replay-rama'),c=el(rama,'canvas'),odczyt=el(host,'div','','ss-replay-odczyt'),ster=el(host,'div','','ss-replay-ster')
  c.setAttribute('role','img')
  const pola={};for(const [k,n] of [['czas','Czas'],['dystans','Dystans'],['tempo','Tempo'],['tetno','Tętno'],['wys','Wysokość']])if(k==='czas'||k==='dystans'||s.ma[{tempo:'tempo',tetno:'tetno',wys:'wysokosc'}[k]]){const d=el(odczyt,'div');el(d,'span',n);pola[k]=el(d,'strong','–')}
  const zdarzenie=el(host,'p','','ss-replay-zdarzenie');zdarzenie.setAttribute('aria-live','polite')
  const graj=el(ster,'button','Odtwórz','ss-graj'),suwak=el(ster,'input'),pr=el(ster,'div','','ss-predkosci')
  graj.type='button';Object.assign(suwak,{type:'range',min:0,max:Math.round(s.czas),step:1,value:0});suwak.setAttribute('aria-label','Chwila treningu')
  pr.setAttribute('role','group');pr.setAttribute('aria-label','Prędkość odtwarzania')
  const o=odtwarzacz(s,{predkosc})
  for(const v of PREDKOSCI){const b=el(pr,'button','×'+v);b.type='button';b.setAttribute('aria-pressed',v===predkosc);b.onclick=()=>{o.predkosc(v);for(const x of pr.children)x.setAttribute('aria-pressed',x===b)}}
  const K=kawalki(s),T=s.tor,xs=T.x.filter(v=>v!==null),ys=T.y.filter(v=>v!==null),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),P=przerwy(s),postoje=s.zdarzenia.filter(z=>z.rodzaj==='postoj')
  let W=0,H=0,k=1,ox=0,oy=0,klatek=0,ostatnia=null,raf=0,koniec=false
  const px=i=>[ox+(T.x[i]-x0)*k,oy+(y1-T.y[i])*k]
  const wymiar=()=>{const r=rama.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const m=28;k=Math.min((W-2*m)/Math.max(1,x1-x0),(H-2*m)/Math.max(1,y1-y0));ox=(W-(x1-x0)*k)/2;oy=(H-(y1-y0)*k)/2;c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)}
  const barwa=n=>barwy?.[n]??getComputedStyle(host).getPropertyValue({slad:'--ds-mark',tor:'--ss-tor',tusz:'--ds-ink',tlo:'--papier'}[n]).trim()
  const maluj=()=>{
    const g=c.getContext('2d'),st=o.stan(),f=st.klatka,t=st.t
    g.clearRect(0,0,W,H);g.lineJoin=g.lineCap='round'
    // Cała droga cienko, przebyta część grubo. Przerwy zostają przerwami.
    for(const [gr,kol,doT] of [[3,barwa('tor'),Infinity],[5.5,barwa('slad'),t]]){
      g.strokeStyle=kol;g.lineWidth=gr;g.beginPath()
      for(const q of K){let pierwszy=true;for(const i of q){if(T.t[i]>doT){if(!pierwszy&&f.x!==null)g.lineTo(ox+(f.x-x0)*k,oy+(y1-f.y)*k);break}const [x,y]=px(i);g[pierwszy?'moveTo':'lineTo'](x,y);pierwszy=false}}
      g.stroke()
    }
    // Miejsca postojów: pierścień w miejscu, gdzie zaczął się postój.
    for(const z of postoje){const m=klatka(s,z.t);if(m.x===null)continue;g.beginPath();g.arc(ox+(m.x-x0)*k,oy+(y1-m.y)*k,7,0,7);g.lineWidth=2.5;g.strokeStyle=barwa('tusz');g.fillStyle=barwa('tlo');g.fill();g.stroke()}
    if(f.x!==null){const x=ox+(f.x-x0)*k,y=oy+(y1-f.y)*k;g.beginPath();g.arc(x,y,10,0,7);g.fillStyle=barwa('tlo');g.fill();g.beginPath();g.arc(x,y,7,0,7);g.fillStyle=barwa('slad');g.fill();g.lineWidth=2;g.strokeStyle=barwa('tusz');g.stroke()}
    pola.czas.textContent=zegar(t);pola.dystans.textContent=f.d===null?'–':ile(f.d/1000,2)+' km'
    if(pola.tempo)pola.tempo.textContent=f.naPostoju||f.tempo===null?'–':zegar(f.tempo)+'/km'
    if(pola.tetno)pola.tetno.textContent=f.tetno===null?'–':ile(f.tetno)
    if(pola.wys)pola.wys.textContent=f.wys===null?'–':ile(f.wys)+' m'
    const prz=P.find(z=>t>z.t&&t<z.do),ost=s.zdarzenia.filter(z=>z.t<=t&&(z.rodzaj==='kilometr'||z.rodzaj==='okrazenie')).at(-1)
    const tekst=prz?(prz.rodzaj==='ukryte'?'Odcinek ukryty: okolica prywatna.':'Luka w śladzie GPS: położenie nieznane, zegar i dystans idą dalej.'):f.naPostoju?'Postój.':ost?(ost.rodzaj==='kilometr'?ost.nr+'. km w '+zegar(ost.tempo)+'/km':'Okrążenie '+ost.nr+' w tempie '+zegar(ost.tempo)+'/km'):'Start.'
    if(zdarzenie.textContent!==tekst)zdarzenie.textContent=tekst
    if(document.activeElement!==suwak||st.gra)suwak.value=Math.round(t)
    graj.textContent=st.gra?'Pauza':t>=s.czas?'Od początku':'Odtwórz'
    c.setAttribute('aria-label','Odtwarzanie trasy, '+zegar(t)+' z '+zegar(s.czas)+'. '+tekst)
    klatek++
  }
  const petla=teraz=>{if(koniec)return;const gra=o.stan().gra;if(gra){o.krok(ostatnia===null?0:Math.min(100,teraz-ostatnia));maluj()}ostatnia=gra?teraz:null;raf=requestAnimationFrame(petla)}
  graj.onclick=()=>{o.stan().gra?o.stoj():o.graj();maluj()}
  suwak.oninput=()=>{o.idz(Number(suwak.value));maluj()}
  const obs=new ResizeObserver(()=>{wymiar();maluj()});obs.observe(rama)
  wymiar();maluj();raf=requestAnimationFrame(petla)
  return {graj(){o.graj()},stoj(){o.stoj();maluj()},idz(t){o.idz(t);maluj()},stan:()=>({...o.stan(),klatek,kawalkow:K.length,przerw:P.length}),plotno:c,zniszcz(){koniec=true;cancelAnimationFrame(raf);obs.disconnect()}}
}
