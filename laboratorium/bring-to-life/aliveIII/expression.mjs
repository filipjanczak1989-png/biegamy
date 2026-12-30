// Port wyłącznie wizualny. Bez tworzenia głosu i bez próbkowania mikrofonu.
export function articulation(root,win=window){
 const mouth=root.querySelector('.mouth')
 const reduce=win.matchMedia('(prefers-reduced-motion: reduce)')
 let motion,last=-Infinity
 const enabled=()=>!root.hasAttribute('data-static')&&!root.hasAttribute('data-outside')&&!reduce.matches&&!win.document.hidden&&
    root.dataset.ochrona!=='tak'&&!root.hasAttribute('data-stop')&&mouth?.animate
 function stop(){
  motion?.cancel();motion=null;last=-Infinity
 }
 const shape=(y,x=1)=>({transform:'scale('+x+','+y+')'})
 function move(frames,duration){
  if(!enabled())return false
  motion?.cancel()
  motion=mouth.animate(frames,{duration,easing:'linear'})
  return true
 }
 // Na głosach bez granic słów jest to szacunek rytmu, ograniczony startem i końcem zdania.
 function phrase(text,rate=1){
  if(!enabled())return
  const lite=root.hasAttribute('data-lite')
  const parts=text.toLowerCase().match(lite?/[\p{L}\d]+|[,;:!?]/gu:/[aąeęiouóy]+|[,;:!?]/gu)?.slice(0,100)??['a']
  const frames=[shape(.3)]
  for(const part of parts){
   const round=/[ouó]/.test(part),pause=/[,;:!?]/.test(part)
   frames.push(shape(pause?.26:lite?.98:round?1.32:1.13,round?.73:.97),shape(.29))
  }
  move(frames,Math.max(165,parts.length*(lite?345:186)/(rate||1)))
 }
 function word(length,rate=1){
  const lite=root.hasAttribute('data-lite')
  const duration=Math.min(570,Math.max(146,(92+length*37)/(rate||1)))
  const frames=[shape(.3),shape(lite?1:1.23,.87),shape(.39)]
  if(!lite&&length>4)frames.push(shape(.98),shape(.3))
  return move(frames,duration)
 }
 function frame({amplitude,viseme}={}){
  if(!enabled())return false
  const now=win.performance.now()
  if(now-last<(root.hasAttribute('data-lite')?110:48))return false
  const map={closed:[.12,.98],open:[1.32,.94],round:[1.08,.64],wide:[.68,1.08]}
  const target=Object.hasOwn(map,viseme)?map[viseme]:Number.isFinite(amplitude)?[.18+Math.max(0,Math.min(1,amplitude))*1.12,1]:null
  if(!target)return false
  last=now
  return move([{transform:win.getComputedStyle(mouth).transform},shape(...target),shape(.26)],175)
 }
 reduce.addEventListener?.('change',stop)
 root.addEventListener('motionchange',stop)
 return {stop,word,phrase,frame}
}

export function expression(root,win=window,settings=()=>({}),notify=()=>{}){
 const lips=articulation(root,win)
 let latest=null,driven=false
 function stop(){
  latest=null;driven=false
  delete root.dataset.paused
  lips.stop()
  delete root.dataset.voicing
 }
 function Utterance(text){
  stop()
  const u=new win.SpeechSynthesisUtterance(text)
  Object.assign(u,settings())
  latest=u
  notify('waiting')
  let speaking=false,previous=-1,position=0
  const pulse=e=>{
   if(latest!==u||u.volume===0||driven||!speaking||e.name==='sentence')return
   const index=e.charIndex
   if(!Number.isInteger(index)||index<0||index>=u.text.length||index<=previous)return
   position=previous=index
   const len=e.charLength||u.text.slice(index).match(/^[\p{L}\p{N}]+/u)?.[0].length
   if(len)lips.word(len,u.rate)
  }
  const start=e=>{
   if(latest!==u||root.hasAttribute('data-stop')||win.document.hidden)return
   speaking=true
   delete root.dataset.paused
   notify('speaking')
   root.dataset.voicing='yes'
   if(!driven&&u.volume!==0)lips.phrase(u.text.slice(position),u.rate)
  }
  u.addEventListener('start',start)
  u.addEventListener('resume',start)
  u.addEventListener('boundary',pulse)
  u.addEventListener('pause',()=>{
   if(latest!==u)return
   speaking=false
   root.dataset.paused="yes"
   notify("paused")
   lips.stop()
   delete root.dataset.voicing
  })
  for(const name of ['end','error'])u.addEventListener(name,()=>{if(latest===u){stop();notify(name)}})
  return u
 }
 win.document.addEventListener('visibilitychange',()=>{if(win.document.hidden)stop()})
 function frame(owner,sample){
  if(!owner||owner!==latest||owner.volume===0||!root.dataset.voicing)return false
  const accepted=lips.frame(sample)
  if(accepted)driven=true
  return accepted
 }
 const port={get localStorage(){try{return win.localStorage}catch{return null}},
 speechSynthesis:win.speechSynthesis,SpeechSynthesisUtterance:Utterance}
 return {stop,frame,port}
}
