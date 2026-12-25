// Wariant Lite: prawdziwy Wiesław wyrenderowany z modelu, z ruchomymi oczami i ustami. Bez WebGL i bez pętli klatek.
// Oddech i kołysanie prowadzi przeglądarka (Web Animations), więc w spoczynku kod nie robi nic.
const W=640,H=800,KADR={twarz:[128,85,384,480],popiersie:[0,0,640,800],postac:[0,0,640,800]}
const JEDNORAZOWE={powitanie:2600,pozegnanie:2600}
export async function zbuduj({kontener,adres=p=>new URL('../'+p,import.meta.url).href,kadr='popiersie',ograniczony=false,sygnal}={}){
  const warstwy=await fetch(adres('lite/warstwy.json'),{signal:sygnal}).then(r=>{if(!r.ok)throw Error('brak warstw');return r.json()})
  const el=(s,k)=>{const e=document.createElement('div');Object.assign(e.style,{position:'absolute',...s});k?.append(e);return e},proc=(a,b)=>a/b*100+'%'
  const rama=el({inset:0,overflow:'hidden'}),plan=el({transformOrigin:'50% 100%'},rama);rama.setAttribute('aria-hidden','true');if(getComputedStyle(kontener).position==='static')rama.style.position='relative',rama.style.width=rama.style.height='100%'
  let koniec=false,stoi=false,mowi=false,ksztalt=0,teraz='',biezaca=null,kolej=0,zegary=new Set(),ruchy=[],pobrane=0
  const po=(ms,f)=>{const t=setTimeout(()=>{zegary.delete(t);if(!koniec&&!stoi)f()},ms);zegary.add(t);return t}
  const zwolnij=()=>{if(koniec)return;koniec=true;zegary.forEach(clearTimeout);ruchy.forEach(a=>a.cancel());ro.disconnect();rama.remove();pamiec.clear();sygnal?.removeEventListener('abort',zwolnij)}
  const pamiec=new Map(),obraz=p=>{if(!pamiec.has(p)){const i=new Image();i.decoding='async';i.src=adres(p);pamiec.set(p,i.decode().then(()=>i).catch(e=>{pamiec.delete(p);throw e}))}return pamiec.get(p)}
  function uloz(){
    const w=kontener.clientWidth||300,h=kontener.clientHeight||375,[x,y,kw,kh]=KADR[kadr]??KADR.popiersie,s=kadr==='twarz'?Math.max(w/kw,h/kh):Math.min(w/kw,h/kh);Object.assign(plan.style,{width:W*s+'px',height:H*s+'px',left:(w-kw*s)/2-x*s+'px',top:h-kh*s-y*s+'px'})
  }
  const ro=new ResizeObserver(uloz)
  sygnal?.addEventListener('abort',zwolnij)
  // jedna poza: portret, na nim łatka ust i łatka powiek
  function poza(n,portret,pas){
    const d=warstwy[n],k=el({inset:0,opacity:0,transition:ograniczony?'none':'opacity 260ms ease'},plan);k.append(Object.assign(portret.cloneNode(),{alt:''}));Object.assign(k.firstChild.style,{position:'absolute',width:'100%',height:'100%',maxWidth:'none'})
    const latka=(r,sx,sy)=>{const w=r[2]-r[0],h=r[3]-r[1],e=el({left:proc(r[0],W),top:proc(r[1],H),width:proc(w,W),height:proc(h,H),overflow:'hidden',visibility:'hidden'},k),i=pas.cloneNode();i.alt='';Object.assign(i.style,{position:'absolute',maxWidth:'none',width:proc(d.pas[0],w),height:proc(d.pas[1],h),left:-sx/w*100+'%',top:-sy/h*100+'%'});e.append(i);return e}
    const uw=d.usta[2]-d.usta[0],uh=d.usta[3]-d.usta[1];return{k,usta:[0,1,2,3,4].map(i=>latka(d.usta,(i%2)*uw,(i>>1)*uh)),oczy:latka(d.oczy,0,uh*3)}
  }
  function pokazUsta(){biezaca?.usta.forEach((e,i)=>e.style.visibility=mowi&&i===ksztalt?'visible':'hidden')}
  async function stan(n){
    if(koniec)return;if(!warstwy[n])n='spoczynek';if(n===teraz)return;teraz=n;const nr=++kolej
    let p,q;try{[p,q]=await Promise.all([obraz('portrety/'+n+'.webp'),obraz('lite/'+n+'.webp')])}catch{return}
    if(koniec||nr!==kolej)return;const st=biezaca;biezaca=poza(n,p,q);pokazUsta();void biezaca.k.offsetWidth;biezaca.k.style.opacity=1
    // stary obraz zostaje pod nowym do końca przenikania, więc sylwetka nie prześwituje
    if(st){const u=()=>st.k.remove();ograniczony?u():setTimeout(u,300)}
    if(JEDNORAZOWE[n]&&!mowi)po(JEDNORAZOWE[n],()=>teraz===n&&stan('spoczynek'))
  }
  const mrugaj=()=>{const b=biezaca;if(b){b.oczy.style.visibility='visible';po(125,()=>b.oczy.style.visibility='hidden')}po(2300+Math.random()*4200,mrugaj)}
  kontener.append(rama);uloz();ro.observe(kontener);await stan('spoczynek')
  if(sygnal?.aborted||koniec){zwolnij();throw new DOMException('przerwano','AbortError')}
  const ozyw=()=>{if(ograniczony)return;po(1500,mrugaj)}
  if(!ograniczony){
    ruchy.push(plan.animate([{transform:'scale(1,1)'},{transform:'scale(1.003,1.0075)'}],{duration:2150,direction:'alternate',iterations:Infinity,easing:'ease-in-out'}),rama.animate([{transform:'translateX(-.35%) rotate(-.22deg)'},{transform:'translateX(.35%) rotate(.22deg)'}],{duration:5300,direction:'alternate',iterations:Infinity,easing:'ease-in-out'}));rama.style.transformOrigin='50% 100%'
  }
  ozyw()
  return{
    stan,usta(n){ksztalt=Math.max(0,Math.min(4,Math.round(+n||0)));if(!koniec)pokazUsta()},mow(t){mowi=!!t;if(!t)ksztalt=0;if(!koniec)pokazUsta()},
    pauza(t){t=!!t;if(koniec||t===stoi)return;stoi=t;if(t){zegary.forEach(clearTimeout);zegary.clear();ruchy.forEach(a=>a.pause());if(biezaca)biezaca.oczy.style.visibility='hidden'}else{ruchy.forEach(a=>a.play());ozyw();if(JEDNORAZOWE[teraz])stan('spoczynek')}},
    zwolnij,kadr(k){kadr=KADR[k]?k:kadr;uloz()}
  }
}
