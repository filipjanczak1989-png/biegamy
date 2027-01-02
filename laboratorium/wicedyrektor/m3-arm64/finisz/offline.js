import {jedenPlik} from './jeden-plik.mjs'
import {przebieg,kilometry,LIMIT} from './przebieg.mjs'
import {calaAnaliza} from './sport-science/calosc-biegu.mjs'
import {odpowiedzBiegu} from './sport-science/odpowiedzi-biegu.mjs'
const $=id=>document.getElementById(id)
let current,thread,version=0
const distance=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
function clock(t){
 const s=Math.round(t)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
function clear(){
 version++
 current=thread=null
 $('q').value=$('file').value=''
 $('report').hidden=$('clear').hidden=true
 for(const id of ['answer','splits','summary','source','notice','focus'])$(id).replaceChildren()
 $('route').width=920
}
function draw(p,s){
 const c=$('route'),ctx=c.getContext('2d')
 c.hidden=true
 const points=p.probki.filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon))
 if(points.length<2)return
 let l=180,r=-180,b=90,t=-90
 for(const a of points){l=Math.min(l,a.lon);r=Math.max(r,a.lon);t=Math.max(t,a.lat);b=Math.min(b,a.lat)}
 const k=Math.cos((t+b)*Math.PI/360),scale=Math.min(830/((r-l)*k),320/(t-b))
 if(!Number.isFinite(scale)||r-l>180)return
 let prev
 ctx.lineWidth=6;ctx.strokeStyle='#ff823b';ctx.lineJoin='round';ctx.lineCap='round'
 ctx.beginPath()
 for(const a of points){
   const x=460+(a.lon-(r+l)/2)*scale*k,y=200-(a.lat-(t+b)/2)*scale
   if(prev===undefined||a.t-prev>10||a.t===prev)ctx.moveTo(x,y)
   else ctx.lineTo(x,y)
   prev=a.t
 }
 ctx.stroke()
 if(s){
   ctx.strokeStyle='#8effdf';ctx.lineWidth=12;ctx.beginPath()
   let last,n=0
   for(const a of points){
    if(a.t<s.od||a.t>s.do)continue
    const x=460+(a.lon-(r+l)/2)*scale*k,y=200-(a.lat-(t+b)/2)*scale
    if(last===undefined||a.t-last>10)ctx.moveTo(x,y)
    else {ctx.lineTo(x,y);n++}
    last=a.t
   }
   ctx.stroke()
   if(!n)$('focus').textContent+=' Brak ciągłego śladu na tym odcinku.'
 }
 c.hidden=false
}
function ask(q){
 if(!current||!q.trim())return
 try{
  const o=odpowiedzBiegu({...current,pytanie:q,watek:thread,zgody:{zdrowie:false}})
  thread=o?.watek
  $('answer').textContent=o?.czesci.map(c=>c.tekst).filter(x=>!x.includes('oznaczony jako „Bieg”')).join('\n')||'Zapytaj o tempo, postoje albo konkretny kilometr.'
 }catch{$('answer').textContent='Brak podstaw do odpowiedzi w tym pliku.'}
 $('q').value=''
}
$('file').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 clear()
 const v=version
 try{
  if(f.size>LIMIT||!/[.](gpx|fit|tcx)$/i.test(f.name))throw Error()
  const bytes=new Uint8Array(await f.arrayBuffer())
  if(v!==version)return
  const {plik}=jedenPlik(bytes,f.name)
  if(!plik||plik.surowe.czesci.length!==1)throw Error()
  const p=przebieg(plik)
  if(!['bieg','nieznana'].includes(p.dyscyplina)||!p.utc||!(p.metry>0&&p.czas>0))throw Error()
  current=calaAnaliza({wpis:{dostawca:p.format,id:'1',wersja:1,utc:p.utc,metry:p.metry,czas:p.czas,grupa:'bieg',rodzaj:'Bieg'},przebieg:p})
  $('source').textContent=p.format+' · '+new Date(p.utc).toLocaleDateString('pl-PL')+' · '+(p.dyscyplina==='nieznana'?'ZAŁOŻONO BIEG':'BIEG')
  for(const [value,title] of [[distance(p.metry),'Dystans'],[clock(p.czas),'Czas (min:s)'],[clock(1000*p.czas/p.metry)+'/km','Z postojami']]){
   const item=document.createElement('div'),label=document.createElement('span')
   item.textContent=value;label.textContent=title;item.append(label);$('summary').append(item)
  }
  draw(p)
  const splits=kilometry(p).filter(x=>x.tempoCalkowite>0)
  const best=Math.min(...splits.map(x=>x.tempoCalkowite))
  for(const s of splits){
   const tr=$('splits').insertRow()
   const b=document.createElement('button')
   tr.insertCell().append(b)
   b.onclick=()=>{
    const active=b.getAttribute('aria-pressed')!=='true'
    for(const x of $('splits').querySelectorAll('button'))x.setAttribute('aria-pressed','false')
    b.setAttribute('aria-pressed',String(active))
    $('focus').textContent=active?b.textContent+' · czas odcinka '+clock(s.czas)+' · od '+clock(s.od)+' do '+clock(s.do):''
    draw(p,active?s:null)
    $('summary').scrollIntoView()
   }
   b.textContent=s.nr+'.'+(s.niepelny?' ('+Math.round(s.metry)+' m)':' km')
   const bar=document.createElement('div')
   bar.className='bar';bar.style.width=best*100/s.tempoCalkowite+'%'
   tr.insertCell().append(bar)
   tr.insertCell().textContent=clock(s.tempoCalkowite)+'/km'
  }
  $('report').hidden=$('clear').hidden=false
  ask('Co sądzisz o tym biegu?')
 }catch{
  if(v===version){clear();$('notice').textContent='Potrzebuję jednego biegu z próbkami, czasem i dystansem. Sprawdź plik FIT, GPX lub TCX do 25 MiB.'}
 }
}
$('clear').onclick=clear
$('send').onclick=()=>ask($('q').value)
$('q').onkeydown=e=>{if(e.key==='Enter')ask(e.target.value)}
$('quick').onclick=e=>{if(e.target.tagName==='BUTTON')ask(e.target.textContent)}
window.addEventListener('pagehide',clear)
