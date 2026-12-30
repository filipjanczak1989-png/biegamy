import {readFileSync,writeFileSync} from 'node:fs'
import {refine} from './portrait.mjs'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const svg=refine(read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0])
const css=read('style.css').split('/* PORTRET */')[1]
const js=read('expression.mjs').split('export function expression')[0].replace('export ','')
const text=readFileSync('pl.json','utf8')
const audio=readFileSync('pl.wav').toString('base64')
const cuts=[
 ['O','Obecny','Punkt odniesienia. Oryginalny kadr, opaska, wąs i kurtka.'],
 ['A','Poranek','Bliższy kadr, większe oczy, pełniejsze policzki i łagodny uśmiech.'],
 ['B','Grafit','Smuklejsza twarz, skupione spojrzenie i ciemna kurtka z wysokim kołnierzem.'],
 ['C','Stadion','Szerszy uśmiech, zmarszczki przy oczach i sportowy krój w szerszym kadrze.']]
const poses=[['listen','Spokojne słuchanie'],['quiet','Cisza'],['focus','Skupienie'],['think','Namysł'],['unsure','Zakłopotanie'],['smile','Żart'],['still','Informacja ochronna']]
const image=i=>svg.replaceAll('id="','id="'+i+'-').replaceAll('url(#','url(#'+i+'-')
const body=cuts.map(([key,title,desc])=>`<article data-finish="${key}"><div class="frame">${image(key)}</div><h2><b>${key}</b> ${title}</h2><p>${desc}</p></article>`).join('')
const choices=poses.map(([k,t])=>`<button data-key="${k}" aria-pressed="${k==='listen'}">${t}</button>`).join('')
writeFileSync('Portrety.html',`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wiesław • Trzy wykończenia</title><style>
*{box-sizing:border-box}body{margin:auto;padding:28px 4vw;background:#101115;color:#fff;font:1rem/1.5 system-ui;max-width:1310px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
b{color:#ff923f}strong{font-size:1.28rem;letter-spacing:-.05em}
small{color:#d6d5d3}h1{font-size:clamp(2rem,4vw,3rem);line-height:1.06;letter-spacing:-.045em;margin:28px 0 16px}
nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
button{color:white;background:#292b32;min-height:44px;font:inherit;border:0;border-radius:22px;padding:8px 15px;cursor:pointer}
button[aria-pressed=true]{background:#ff903e;color:#17120e;font-weight:650}button:focus-visible{outline:3px solid #6be2ff;outline-offset:3px}
main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:24px}
.frame{position:relative;overflow:hidden;border-radius:26px;background:radial-gradient(ellipse at bottom,#84432d,#22242b 73%);isolation:isolate}
.frame:before{content:'';position:absolute;inset:10% 6%;background:linear-gradient(150deg,#ff953e,#b94117);border-radius:100%;z-index:-1}
svg{display:block;width:94%;margin:5% auto 0}
h2{font-size:1.36rem;margin:10px 0 2px}h2 b{margin-right:8px}p{color:#d1d1d4;margin:0 0 18px}
footer{border-top:1px solid #41434b;padding:15px 0}audio{max-width:100%}footer div{flex:1 1 270px}footer p{margin:0}
@media(max-width:850px){main{grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}nav{gap:4px}button{padding:7px 10px}article{max-width:420px;margin:auto}.frame{max-height:360px}.frame svg{max-height:344px}}
${css.replaceAll('[id=warm]','[id$="-warm"]').replaceAll('[id=jacket]','[id$="-jacket"]')}
</style><body data-pose="listen"><header><strong><b>///</b> Biega<b>My</b></strong><small>WIESŁAW &nbsp; / &nbsp; ODBIÓR PORTRETU</small><button aria-pressed="false" id="lite">Lite</button></header>
<h1>Wiesław • jeden portret i trzy propozycje</h1><p>Wybierz reakcję, żeby porównać ten sam wyraz twarzy. Wariant O zostaje do czasu decyzji.</p>
<nav aria-label="Mimika">${choices}</nav><main>${body}</main>
<footer><div><b>Próba ust · polski eSpeak NG</b><p id="line"></p><small>Granice słów z nagrania. W Lite i przy ograniczonym ruchu usta pozostają nieruchome. Wybór ochrony przerywa próbkę.</small></div>
<audio controls aria-label="Próbka polskiego lektora" src="data:audio/wav;base64,${audio}"></audio></footer>
<script>
${js}
const data=${text}, player=document.querySelector('audio'),cards=[...document.querySelectorAll('article')],lips=cards.map(c=>articulation(c))
document.getElementById('line').textContent=data.text
const lite=document.getElementById('lite')
lite.onclick=()=>{
 const on=document.body.toggleAttribute('data-lite')
 lite.setAttribute('aria-pressed',String(on))
 cards.forEach((c,i)=>{c.toggleAttribute('data-lite',on);lips[i].stop()})
}
for(const btn of document.querySelectorAll('nav button'))btn.onclick=()=>{
 document.body.dataset.pose=btn.dataset.key
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b===btn))
 if(btn.dataset.key==='still'){player.pause();player.currentTime=0}
}
let frame,index=0
function tick(){
 if(player.paused||player.ended)return
 const ms=player.currentTime*1000
 while(index<data.events.length&&data.events[index][0]<=ms){
  const [time,,length]=data.events[index++]
  if(ms-time<100)for(const l of lips)l.word(length,player.playbackRate)
 }
 frame=requestAnimationFrame(tick)
}
function halt(){cancelAnimationFrame(frame);lips.forEach(l=>l.stop())}
player.onplaying=()=>{
 if(document.body.dataset.pose==='still')document.querySelector('[data-key=listen]').click()
 halt();index=0;tick()
}
player.onpause=player.onended=player.onwaiting=player.onseeking=halt
document.onvisibilitychange=()=>{if(document.hidden)player.pause()}
</script></body></html>`)
