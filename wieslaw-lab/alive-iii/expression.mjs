// Port obserwuje wyłącznie zdarzenia obiektów utworzonych przez ustaChrome.
// Nie przechwytuje audio i nie podmienia globalnych API.
export function expression(root,win=window){
 const mouth=root.querySelector('.mouth')
 const reduce=win.matchMedia('(prefers-reduced-motion: reduce)')
 let active=null,motion=null
 function stop(){
  motion?.cancel()
  motion=null
  active=null
  delete root.dataset.voicing
 }
 function move(u,event){
  if(active!==u||root.hasAttribute('data-lite')||reduce.matches||
     root.dataset.ochrona==='tak'||root.hasAttribute('data-stop')||!mouth.animate)return
  motion?.cancel()
  const count=event.charLength||u.text.slice(event.charIndex||0).split(/\s/)[0].length
  const peak=Math.min(1.38,1.08+count*.045)
  motion=mouth.animate([.65,peak,.76,1.05,.68].map(y=>({transform:'scaleY('+y+')'})),
   {duration:Math.min(460,145+count*32),easing:'ease-in-out'})
 }
 function Utterance(text){
  const u=new win.SpeechSynthesisUtterance(text)
  const start=e=>{
   if(root.hasAttribute('data-stop')||win.document.hidden)return
   active=u
   root.dataset.voicing='yes'
   move(u,e)
  }
  u.addEventListener('start',start)
  u.addEventListener('resume',start)
  u.addEventListener('boundary',e=>move(u,e))
  for(const name of ['end','error','pause'])u.addEventListener(name,()=>{if(active===u)stop()})
  return u
 }
 reduce.addEventListener?.('change',stop)
 return {stop,port:{speechSynthesis:win.speechSynthesis,SpeechSynthesisUtterance:Utterance}}
}
