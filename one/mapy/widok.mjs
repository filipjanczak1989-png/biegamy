import {mapaTrasy,zegar} from './mapa.mjs'
import {BARWIENIE} from './geometria.mjs'
import {przygotuj} from './przestrzen.mjs'
import {odtwarzacz} from './zegar-replay.mjs'
import {polozenieW} from './analiza.mjs'
import {okrazenia} from '../przebieg.mjs'
const el=(p,tag,text='',attrs={})=>{
  const n=Object.assign(document.createElement(tag),{textContent:text},attrs)
  p.append(n);return n
}
const wart=(v,u='')=>Number.isFinite(v)?v.toLocaleString('pl-PL',{maximumFractionDigits:1})+u:'—'
const tempo=v=>v?zegar(v)+' min/km':'—'
export function szczegoly(host,przebieg,{obraz,x,t,fragment,etapy,recznie,zawody,dostep,signal,oszczedny=false}={}){
  if(!host||dostep?.()!==true||!signal||signal.aborted)throw Error('Brak aktywnego dostępu')
  const m=przygotuj(przebieg,{etapy,recznie,zawody}),p=m.p,o=odtwarzacz(p)
  const ctl=new AbortController(),on=(n,k,fn)=>n.addEventListener(k,fn,{signal:ctl.signal})
  const box=el(host,'section','',{className:'bm-trasa'})
  el(box,'h3','Trasa i odtwarzanie')
  if(p.slad)box.dataset.blok='mapa'
  const src={urzadzenie:p.natywny?'Silnik telefonu':'Urządzenie',gps:'GPS · znane odcinki',recznie:'Korekta',zawody:'Oficjalny wynik'}
  el(box,'p',Object.entries(m.dystanse).filter(([,v])=>Number.isFinite(v)).map(([k,v])=>src[k]+' '+wart(v,' m')).join(' · '))
  el(box,'p',m.uwagi.join(' ')||'Ślad ciągły. Dokładność odbiornika może się zmieniać.')
  const controls=el(box,'div','',{className:'bm-pasek'})
  const label=el(controls,'label','Kolor trasy '),select=el(label,'select')
  select.add(new Option('Jedna linia','jednolita'))
  for(const [k,b] of Object.entries(BARWIENIE)){
    if(p.probki.filter(q=>q.lat!==undefined&&Number.isFinite(q[b.pole])&&b.z(q[b.pole])!==null).length>=2)
      select.add(new Option(b.opis,k))
  }
  const praca=m.etapy.filter(z=>z.rola==='praca')
  if(praca.length)select.add(new Option('Odcinki pracy','odcinki'))
  label.hidden=!p.slad||select.length<2
  const area=el(box,'div')
  const a={interwaly:{powtorzenia:praca},postoje:p.przerwy.filter(z=>z.skad!=='brak pomiaru').map(z=>({...z,miejsce:polozenieW(p,z.od,m.gaps)})),okrazenia:okrazenia(p)}
  const mapa=p.slad?mapaTrasy(area,{przebieg:p,analiza:a}):null
  on(select,'change',()=>mapa?.ustaw({barwa:select.value}))
  const bar=el(box,'div','',{className:'bm-pasek'})
  const btn=(name,fn)=>{const b=el(bar,'button',name,{type:'button'});on(b,'click',fn);return b}
  let frame=0,last=0,dead=false,played=false
  const start=btn('Odtwórz',()=>{
    if(!access())return
    if(o.stan().gra){stop();render(true);return}
    o.graj();played=true;last=performance.now();start.textContent='Wstrzymaj';frame=requestAnimationFrame(tick)
  })
  btn('Od początku',()=>{stop();played=false;seek(0);start.textContent='Odtwórz'})
  const speed=el(el(bar,'label','Szybkość '),'select')
  for(const n of [1,2,5,10,20,50])speed.add(new Option(n+'×',n))
  on(speed,'change',()=>{przesun();o.predkosc(+speed.value)})
  const low=el(el(bar,'label','Oszczędnie '),'input','',{type:'checkbox',checked:oszczedny})
  const pos=el(box,'input','',{type:'range',min:0,max:p.czas,step:'any',value:0})
  pos.setAttribute('aria-label','Moment treningu')
  const row=el(box,'div','',{className:'bm-metry'})
  const labels=['Czas','Dystans','Tempo','Szybkość','W górę¹','Wysokość','Tętno','Kadencja','Kolejny km','Okrążenie','Tempo odcinka','Stan']
  const values=labels.map(k=>el(el(row,'div',k),'strong'))
  el(box,'small','— brak pomiaru · ¹ suma podejść w znanych próbkach. Tempo z okna pomiarowego.')
  const notes=[...m.gaps.map(g=>({...g,rola:'Luka GPS'})),...p.przerwy.map(z=>({...z,rola:z.skad==='brak pomiaru'?'Brak pomiaru':'Postój'})),...m.etapy].sort((a,b)=>a.od-b.od)
  if(notes.length){
    const sel=el(el(box,'label','Zdarzenia '),'select')
    sel.add(new Option('Wybierz moment',''))
    for(const z of notes)sel.add(new Option(zegar(z.od)+'–'+zegar(z.do)+' · '+z.rola,z.od))
    on(sel,'change',()=>{if(sel.value!==''){stop();seek(+sel.value)}})
  }
  function access(){if(dead)return false;if(dostep()!==true||!box.isConnected){zniszcz();return false}return true}
  function przesun(){
    const now=performance.now()
    if(o.stan().gra){o.krok(Math.max(0,now-last));last=now}
  }
  function stop(){cancelAnimationFrame(frame);przesun();o.stoj();start.textContent=played&&o.stan().t<p.czas?'Wznów':'Odtwórz'}
  function render(send){
    if(!access())return
    const u=m.w(o.stan().t)
    pos.value=u.t;pos.setAttribute('aria-valuetext',zegar(u.t))
    mapa?.ustaw({wskaz:u.luka?null:u.probka})
    const parts=[zegar(u.t),wart(u.metry,' m'),tempo(u.tempo),wart(u.kmh,' km/h'),wart(u.podbieg,' m'),wart(u.wys,' m n.p.m.'),wart(u.tetno,' ud./min'),wart(u.kad,p.dyscyplina==='rower'?' obr./min':' kroków/min'),wart(u.nastepny),wart(u.okraz),tempo(u.tempoOdcinka),
      [u.rola,u.pauza,u.luka?'Brak pozycji':null].filter(Boolean).join(' · ')||'Pomiar']
    values.forEach((v,i)=>{if(v.textContent!==parts[i])v.textContent=parts[i]})
    if(send&&obraz&&x?.length){
      const step=t(1)-t(0),j=Math.round((u.t-t(0))/step)
      const i=u.t>=t(0)-step/2-1e-6&&u.t<=t(x.length-1)+step/2+1e-6&&u.probka!==null?Math.min(x.length-1,Math.max(0,j)):null
      obraz.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{k:box,x,i}}))
    }
  }
  function seek(v,send=true){if(Number.isFinite(v)){o.idz(v);render(send)}}
  function tick(now){
    if(!access())return
    if(now-last>=(low.checked?200:50)){o.krok(now-last);last=now;render(true)}
    if(o.stan().gra)frame=requestAnimationFrame(tick);else stop()
  }
  function zniszcz(){if(dead)return;dead=true;stop();ctl.abort();watch.disconnect();mapa?.zniszcz();box.remove()}
  const watch=new MutationObserver(()=>{if(!box.isConnected)zniszcz()})
  watch.observe(document.body,{childList:true,subtree:true})
  on(signal,'abort',zniszcz)
  on(document,'visibilitychange',()=>{if(document.hidden){stop();if(access())render(true)}else access()})
  on(pos,'input',()=>{stop();seek(+pos.value)})
  on(area,'mapa-wskaz',e=>{if(Number.isFinite(e.detail.t)){stop();seek(e.detail.t)}})
  if(obraz){
    on(obraz,'ds-odczyt',e=>{const d=e.detail;if(d.x===x&&d.k!==box&&Number.isInteger(d.i)){stop();seek(t(d.i),false)}})
    const mark=()=>mapa?.ustaw({zaznaczenie:fragment?.()??null})
    on(obraz,'fragment',mark);mark()
  }
  render(false)
  return {zniszcz,seek,stan:()=>dead?null:o.stan()}
}
