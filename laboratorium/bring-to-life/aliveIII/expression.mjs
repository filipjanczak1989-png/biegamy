// Port wyłącznie wizualny. Bez zmian syntezy, tekstu i sterowania.
export function articulation(root,win=window){
 const mouth=root.querySelector('.mouth')
 const reduce=win.matchMedia('(prefers-reduced-motion: reduce)')
 let motion,last=-Infinity
 function stop(){
  motion?.cancel()
  motion=null
  last=-Infinity
 }
 function word(length,rate=1){
  if(root.hasAttribute('data-lite')||root.hasAttribute('data-outside')||reduce.matches||win.document.hidden||
     root.dataset.ochrona==='tak'||root.hasAttribute('data-stop')||!mouth?.animate)return false
  const now=win.performance.now()
  if(now-last<72)return false
  last=now
  const duration=Math.max(95,Math.min(295,(90+Math.min(length||3,10)*22)/(rate||1)))
  const peak=Math.min(1,.73+.036*(length||3))
  const initial=motion?.playState==='running'?win.getComputedStyle(mouth).transform:'scaleY(.51)'
  motion?.cancel()
  motion=mouth.animate([{transform:initial},{transform:'scaleY('+peak+')',offset:.35},{transform:'scaleY(.51)'}],
    {duration,easing:'ease-in-out'})
  return true
 }
 reduce.addEventListener?.('change',stop)
 return {stop,word}
}

export function expression(root,win=window,settings=()=>({}),notify=()=>{}){
 const lips=articulation(root,win)
 let latest=null
 function stop(){
  latest=null
  lips.stop()
  delete root.dataset.voicing
 }
 function Utterance(text){
  stop()
  const u=new win.SpeechSynthesisUtterance(text)
  Object.assign(u,settings())
  latest=u
  notify('waiting')
  let speaking=false,previous=-1
  const pulse=e=>{
   if(latest!==u||u.volume===0||!speaking||e.name==='sentence')return
   const index=e.charIndex
   if(!Number.isInteger(index)||index<0||index>=u.text.length||index<=previous)return
   previous=index
   const len=e.charLength||u.text.slice(index).match(/^[\p{L}\p{N}]+/u)?.[0].length
   if(len)lips.word(len,u.rate)
  }
  const start=e=>{
   if(latest!==u||root.hasAttribute('data-stop')||win.document.hidden)return
   speaking=true
   notify('speaking')
   root.dataset.voicing='yes'
   // Pojedynczy akcent na początku zdania, jeżeli głos nie emituje granic.
   if(e.type==='start')pulse({charIndex:0})
  }
  u.addEventListener('start',start)
  u.addEventListener('resume',start)
  u.addEventListener('boundary',pulse)
  u.addEventListener('pause',()=>{
   if(latest!==u)return
   speaking=false
   notify("paused")
   lips.stop()
   delete root.dataset.voicing
  })
  for(const name of ['end','error'])u.addEventListener(name,()=>{if(latest===u){stop();notify(name)}})
  return u
 }
 win.document.addEventListener('visibilitychange',()=>{if(win.document.hidden)stop()})
 return {stop,freeze:lips.stop,port:{speechSynthesis:win.speechSynthesis,SpeechSynthesisUtterance:Utterance}}
}
