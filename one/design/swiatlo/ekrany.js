import * as D from '../dane.js'
import {$,$$,EKRANY,ikona,logo,rysuj,petla,uruchom,zegar,sciezka,spokojnie} from '../wspolne.js'
const {km,czas,data}=D.fmt
const jasno=()=>getComputedStyle(document.documentElement).colorScheme==='light'
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()
// Ślad świetlny: profil 0..1 na x 0..1. Rdzeń, poświata i ogon to trzy obrysy, bez filtrów rozmycia.
function scena(box,{profil,poz=.5,naZmiane,baza=.68,skala=.3,sam=true}){
  const c=document.createElement('canvas');box.prepend(c);const g=c.getContext('2d');let W,H,px=1,t=0,cel=poz,p=spokojnie.matches?poz:0,kol
  const y=u=>H*(baza-profil(u)*skala),szum=(x,k)=>Math.sin(x*3.1+k)*.5+Math.sin(x*7.3+k*2.1)*.28+Math.sin(x*15.7+k*.7)*.1
  const linia=(a,b)=>{g.beginPath();for(let u=a;u<=b+.0001;u+=.004)u===a?g.moveTo(u*W,y(u)):g.lineTo(u*W,y(u))}
  const rys=()=>{
    if(!W)return
    const j=jasno();g.setTransform(px,0,0,px,0,0)
    let s=g.createLinearGradient(0,0,0,H*.85);s.addColorStop(0,kol[0]);s.addColorStop(.55,kol[1]);s.addColorStop(1,kol[2]);g.fillStyle=s;g.fillRect(0,0,W,H)
    if(!j){g.fillStyle='#fff';for(let i=0;i<70;i++){g.globalAlpha=.1+((i*37)%50)/90;{const q=Math.sin(i*127.1)*43758.5,v=Math.sin(i*311.7)*24634.6;g.fillRect((q-Math.floor(q))*W,(v-Math.floor(v))*H*.42,1.4,1.4)}}g.globalAlpha=1}
    // dalekie wzgórza, zawsze za śladem
    g.fillStyle=kol[3];g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8)g.lineTo(x,H*(baza-.1+szum(x/W,1)*.07));g.lineTo(W,H);g.fill()
    const X=p*W,Y=y(p)
    // łuna reflektora na zboczu
    s=g.createRadialGradient(X,Y,0,X,Y,Math.max(W,H)*.42);s.addColorStop(0,j?'#e8561e55':'#ff9a5a66');s.addColorStop(.2,j?'#e8561e30':'#f0703a48');s.addColorStop(.45,j?'#e8561e16':'#e8561e20');s.addColorStop(.75,j?'#e8561e06':'#e8561e08');s.addColorStop(1,'#e8561e00');g.fillStyle=s;g.fillRect(0,0,W,H)
    g.beginPath();g.moveTo(0,H);for(let u=0;u<=1.001;u+=.005)g.lineTo(u*W,y(u)+3);g.lineTo(W,H);g.closePath();s=g.createLinearGradient(0,H*.4,0,H);s.addColorStop(0,kol[4]);s.addColorStop(1,kol[5]);g.fillStyle=s;g.fill()
    g.lineCap=g.lineJoin='round'
    linia(0,1);g.strokeStyle=j?'#0d1a2040':'#ffffff38';g.lineWidth=1.5;g.setLineDash([2,8]);g.stroke();g.setLineDash([])
    const o=g.createLinearGradient(0,0,Math.max(1,X),0);o.addColorStop(0,'#e8561e00');o.addColorStop(.35,'#e8561e');o.addColorStop(1,j?'#e8561e':'#ffd9b0')
    g.strokeStyle=o;for(const [w,a] of j?[[14,.16],[5,1]]:[[42,.07],[22,.13],[10,.3],[4,1]]){linia(0,Math.max(.004,p));g.globalAlpha=a;g.lineWidth=w;g.stroke()}
    g.globalAlpha=1;g.fillStyle=j?'#e8561e':'#fff';g.beginPath();g.arc(X,Y,j?10:7,0,7);g.fill()
    if(j){g.fillStyle='#fff';g.beginPath();g.arc(X,Y,4,0,7);g.fill()}
  }
  rysuj(box,(w,h)=>{W=w;H=h;px=Math.min(2,devicePixelRatio);c.width=w*px;c.height=h*px;kol=['--n0','--n1','--n2','--dal','--blisko','--tlo'].map(css);rys()})
  let staly=false
  petla(()=>{const d=cel-p;if(Math.abs(d)<.0006){if(!staly){p=cel;rys();staly=true}return}staly=false;p+=d*(spokojnie.matches?1:.07);rys();naZmiane?.(p)})
  const ustaw=u=>{cel=Math.max(0,Math.min(1,u));staly=false}
  if(sam){c.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)ustaw(e.offsetX/W)};c.onpointerdown=e=>ustaw(e.offsetX/W)}
  naZmiane?.(poz)
  return {ustaw}
}
const gladko=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
const E=(f)=>()=>f
const dzis=E({
  html:`<section class="scena"><div class="nad"><div class="wn"><h1>Dziś bieg ciągły</h1><div class="licz">10<small>km</small></div><p style="max-width:32ch;font-size:19px">Najpierw 3 km spokojnie. Potem 5 km w tempie 4:40.</p></div></div>
   <div class="odc nad" style="top:auto;padding:0"><div class="wn"><div aria-live="off" class="tu"></div><a class="gl" href="#studio">Zaczynam</a></div></div></section>
   <section class="wn pas"><h2 style="max-width:18ch">Za Tobą ${km(D.zrobione)} z ${D.suma(D.tydzien)} km tego tygodnia</h2><div style="margin-top:36px">${tydzien(D.miesiac[3],3)}</div></section>`,
  po(r){const tu=$('.tu',r)
    scena($('.scena',r),{poz:.52,baza:.76,skala:.2,profil:u=>.1+gladko(.24,.36,u)*.72-gladko(.76,.88,u)*.62+Math.sin(u*9)*.035,
      naZmiane:u=>{const k=u*10,e=k<3?D.etapy[0]:k<8?D.etapy[1]:D.etapy[2];tu.innerHTML=`<b>${e.n}, ${czas(e.tempo)}/km</b><span class="cichy">${km(k)} km trasy</span>`}})
    wybor(r)}
})
function tydzien(t,i){const mx=18;return `<div class="noc"><b>${D.suma(t)} km<small>od ${data(t[0].data)}</small></b><div class="lampy">${t.map((d,j)=>`<button data-k="${i},${j}" aria-pressed="false" class="${d.km?d.stan:'puste'}" aria-label="${data(d.data)}, ${d.typ}${d.km?', '+d.km+' km':''}"><i style="width:${22+Math.sqrt((d.wynik??d.km)/mx)*62}%;aspect-ratio:1;max-width:104px"></i><span>${D.DNI[j]} ${d.data.getDate()}</span></button>`).join('')}</div></div>`}
function wybor(r,karta){r.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;if(karta)karta(b);else location.hash='kalendarz'}}
const kalendarz=E({
  html:`<section class="wn" style="padding-top:110px"><h1>Pięć tygodni światła</h1><p class="cichy" style="margin:16px 0 48px;max-width:46ch">Każda lampa to trening. Im dłuższy bieg, tym mocniej świeci. Puste okręgi dopiero zapalisz.</p><div class="karta" aria-live="polite"></div><div class="noce">${D.miesiac.map(tydzien).join('')}</div></section>`,
  po(r){const p=b=>{const [i,j]=b.dataset.k.split(',').map(Number),d=D.miesiac[i][j];$$('[data-k]',r).forEach(x=>x.setAttribute('aria-pressed',x===b));$('.karta',r).innerHTML=`<div><h2>${d.typ}${d.km?', '+km(d.wynik??d.km)+' km':''}</h2><span class="cichy">${D.DNI_PELNE[j]}, ${data(d.data)}</span></div>${d.stan==='dzis'?'<a class="gl" href="#studio">Zaczynam</a>':d.czas?'<a class="gl" href="#aktywnosc">Zobacz ślad</a>':''}`}
    wybor(r,p);p($('[data-k="3,4"]',r))}
})
const aktywnosc=E({
  html:`<section class="scena"><div class="nad"><div class="wn"><h1>Sześć błysków<br>po 800 metrów</h1><p class="cichy" style="margin-top:12px">Środa, 23 grudnia</p></div></div><div class="odc nad" style="top:auto;padding:0"><div class="wn tu"></div></div></section>
  <section class="wn pas"><div class="osie"><div><b>${km(D.biegSuma.m/1000)}</b><span class="cichy">kilometra</span></div><div><b>${czas(D.biegSuma.s)}</b><span class="cichy">czas</span></div><div><b>${czas(D.biegSuma.s/D.biegSuma.m*1000)}</b><span class="cichy">tempo na km</span></div><div><b>${D.biegSuma.hsr}</b><span class="cichy">średnie tętno</span></div></div></section>`,
  po(r){const tu=$('.tu',r),b=D.bieg,n=b.length,sr=b.map((_,i)=>{let s=0,k=0;for(let q=-7;q<=7;q++)if(b[i+q]){s+=b[i+q].t;k++}return s/k}),w=u=>sr[Math.min(n-1,Math.floor(u*n))]
    scena($('.scena',r),{poz:.72,baza:innerWidth<760?.6:.76,skala:innerWidth<760?.24:.36,profil:u=>(412-w(u))/180,naZmiane:u=>{const p=b[Math.min(n-1,Math.floor(u*n))];tu.innerHTML=`<div><b>${km(p.m/1000,2)} km</b><span class="cichy">${p.o.n}${p.o.nr?', powtórzenie '+p.o.nr:''}</span></div><div><b>${czas(p.t)}/km</b><span class="cichy">tempo</span></div><div><b>${Math.round(p.h)}</b><span class="cichy">tętno</span></div>`}})}
})
const of=D.forma.at(-1)
const forma=E({
  html:`<section class="wn" style="padding-top:110px"><h1>Forma rośnie</h1><p class="cichy" style="margin-top:16px;max-width:48ch">Dwanaście tygodni, najstarszy na górze. Wysokość grzbietu to kilometry każdego dnia.</p></section><div class="grzbiety"><svg role="img" aria-label="Kilometry dzień po dniu w dwunastu tygodniach"></svg></div>
  <section class="wn pas" style="padding-top:20px"><div class="osie" style="grid-template-columns:repeat(3,1fr)"><div><b>${Math.round(of.f)}</b><span class="cichy">forma, 42 dni</span></div><div><b>${Math.round(of.z)}</b><span class="cichy">zmęczenie, 7 dni</span></div><div><b>−${Math.abs(Math.round(of.s))}</b><span class="cichy">świeżość</span></div></div></section>`,
  po(r){rysuj($('.grzbiety',r),(W,H)=>{const l=Math.max(76,(W-1180)/2+90),p=Math.max(56,(W-1180)/2+60),kr=(H-120)/12,u=[0,.16,.25,.02,.2,.1,.3]
    $('svg',r).innerHTML=D.tygodnie.map((t,i)=>{const b=100+i*kr,dni=t.trwa?D.tydzien.map((d,j)=>j<4?d.wynik??0:0):u.map(x=>x*t.km),pk=[];for(let q=0;q<=140;q++){const x=q/20;let v=0;dni.forEach((k,j)=>v+=k*Math.exp(-((x-j-.5)**2)/.11));pk.push([l+x/7*(W-l-p),b-v*4.7])}
      const o=.3+i/11*.7;return `<path d="${sciezka(pk)}L${W-p} ${b+2}L${l} ${b+2}Z" fill="var(--tlo)"/><path d="${sciezka(pk)}" fill="none" stroke="${t.trwa?'var(--tekst)':'var(--zar)'}" stroke-opacity="${o}" stroke-width="${t.trwa?3:2.4}"/><text x="${l-12}" y="${b+4}" text-anchor="end" font-size="14" fill="var(--cichy)">${data(t.od,{day:'numeric',month:'short'})}</text><text x="${W-p+10}" y="${b+4}" font-size="15" font-weight="${i>9?700:400}" fill="var(--tekst)">${km(t.km,0)}</text>`}).join('')})}
})
const trener=E({
  html:`<section class="wn" style="padding-top:110px"><h1>Dwie osoby czekają na Ciebie</h1><p class="cichy" style="margin:16px 0 36px;max-width:48ch">Pasmo pokazuje dni tygodnia. Światło rośnie z każdym zrobionym treningiem.</p><div class="karta" aria-live="polite"></div><div class="pasma">${D.zespol.map((z,i)=>{let ost=0;const w=z.dni;return `<button data-z="${i}" aria-pressed="${!i}"><span><b>${z.nazwa}</b>${z.uwaga?`<small>${z.uwaga}</small>`:''}</span><svg viewBox="0 0 700 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50H700" stroke="var(--linia)" vector-effect="non-scaling-stroke"/>${[...w].map((d,j)=>{const h={z:40,d:30,p:0,w:0,n:0}[d],x=j*100+50;return h?`<path d="M${x-60} 50Q${x-22} 50 ${x} ${50-h}Q${x+22} 50 ${x+60} 50Z" fill="${d==='d'?'var(--jasny)':'var(--zar)'}" fill-opacity="${d==='d'?1:.85}"/>`:d==='n'?`<path d="M${x-9} 41l18 18m0-18l-18 18" stroke="var(--akcent)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`:d==='p'?`<circle cx="${x}" cy="50" r="4" fill="var(--cichy)"/>`:''}).join('')}</svg><em>${km(z.zrob,0)}/${z.plan}</em></button>`}).join('')}</div></section>`,
  po(r){const p=i=>{const z=D.zespol[i];$$('[data-z]',r).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('.karta',r).innerHTML=`<div><h2>${z.nazwa}</h2><span class="cichy">${z.uwaga??'Tydzień zgodnie z planem'}. ${z.start??''}</span></div><div style="display:flex;gap:10px"><button class="gl">Napisz</button><a class="gl d" href="#kalendarz">Zmień plan</a></div>`};r.onclick=e=>{const b=e.target.closest('[data-z]');if(b)p(+b.dataset.z)};p(0)}
})
const studio=E({
  html:`<section class="scena" style="max-height:none"><div class="st"><div class="fz"></div><div class="cz" role="timer"></div><div class="da"></div><div style="display:flex;gap:10px"><button class="gl" data-a="p"></button><button class="gl d" data-a="d">Następny odcinek</button></div></div></section>`,
  po(r){const gr=[];let a=0;const cal=D.studio.reduce((n,s)=>n+s.s,0);D.studio.forEach(s=>{gr.push([a/cal,(a+s.s)/cal,s.nr?1:s.n==='Trucht'?.35:.25]);a+=s.s})
    const pr=u=>gr.reduce((v,[x,y,h])=>v+h*(gladko(x-.008,x+.008,u)-gladko(y-.008,y+.008,u)),0),sc=scena($('.scena',r),{poz:.45,baza:.95,skala:.1,profil:pr,sam:false});let st='';const $f=$('.fz',r),$c=$('.cz',r),$d=$('.da',r)
    const z=zegar(t=>{sc.ustaw(t.min/t.calosc);$c.textContent=t.tekst;const n=t.idx+''+t.gra;if(n===st)return;st=n;$f.textContent=t.nr?`Szybko, ${t.nr} z 6`:t.n;$d.innerHTML=`<div><b>${t.cel}</b>tempo na km</div><div><b>${t.nr?172:141}</b>tętno</div><div><b>${t.nast?.n??'Koniec'}</b>potem</div>`;$('[data-a=p]',r).textContent=t.gra?'Pauza':'Dalej'})
    r.onclick=e=>{const b=e.target.closest('[data-a]');if(b)b.dataset.a==='p'?z.przelacz():z.dalej()}}
})
const P=D.publiczne,os=o=>`<h2>${o.n}</h2><dl>${o.l.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`
const start=E({
  html:`<section class="scena"><div class="nad"><div class="wn"><h1 style="font-size:clamp(46px,8vw,124px);max-width:12ch">${P.haslo}</h1><p style="margin:26px 0;font-size:20px;max-width:34ch">${P.obietnica}</p><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="gl" href="#dzis">Zacznij z nami</a><a class="gl d" href="#dzis">Mam już konto</a></div></div></div></section>
  <section class="wn pas foto"><img src="../obrazy/filip-kasia.jpg" alt="Filip i Kasia, trenerzy BiegaMy, z pucharem na stadionie"><div>${os(P.filip)}${os(P.kasia)}<p class="cichy" style="max-width:40ch">${P.opis}</p></div></section>
  <section class="wn pas trio" style="padding-top:0">${P.filary.map(f=>`<div><h3>${f[0]}</h3><p class="cichy">${f[1]}</p></div>`).join('')}</section>`,
  po(r){scena($('.scena',r),{poz:.82,baza:.84,skala:.4,profil:u=>gladko(.1,1,u)*.72+Math.sin(u*8)*.07})}
})
uruchom({ekrany:{start,dzis,kalendarz,aktywnosc,forma,trener,studio},powloka:()=>`<header id="gora"><a href="#start" aria-label="Strona publiczna">${logo()}</a><button class="ikb" data-motyw aria-label="Zmień motyw jasny lub ciemny">${ikona('jasny')}</button></header><main id="ekran"></main><p class="proba">Prototyp kierunku Światło. Dane zawodników są wymyślone.</p><nav id="dol" aria-label="Główna">${EKRANY.slice(1).map(([k,n])=>`<a data-idz="${k}" href="#${k}" aria-label="${n}">${ikona(k)}<span>${n}</span></a>`).join('')}</nav>`})
