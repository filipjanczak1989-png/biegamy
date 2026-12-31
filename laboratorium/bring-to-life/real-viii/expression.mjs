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
  // Lite ogranicza liczbę różnych klatek SVG, zachowując szczyt otwarcia.
  const steps=Math.max(4,2*Math.round(duration/125))
  const easing=root.hasAttribute('data-lite')?'steps('+steps+', end)':'linear'
  motion=mouth.animate(frames,{duration,easing})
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
   frames.push(shape(pause?.26:lite?1.21:round?1.48:1.33,round?.73:.97),shape(.29))
  }
  move(frames,Math.max(165,parts.length*(lite?345:186)/(rate||1)))
 }
 function word(length,rate=1,text=""){
  const lite=root.hasAttribute('data-lite')
  const duration=Math.min(570,Math.max(146,(92+length*37)/(rate||1)))
  // Przybliżenie kształtu na podstawie samogłosek wewnątrz słowa.
  const vowels=text.toLowerCase().match(/[aąeęiouóy]/g)
  if(!lite&&vowels){
   const frames=[shape(.27)]
   for(const v of vowels.slice(0,4)){
    frames.push(/[ouó]/.test(v)?shape(1.13,.73):/[iy]/.test(v)?shape(.77,1.08):shape(1.34,.99),shape(.31))
   }
   return move(frames,duration)
  }
  const frames=[shape(.3),shape(lite?1.21:1.49,.81),shape(.39)]
  if(!lite&&length>4)frames.push(shape(1.09,1.04),shape(.3))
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
 const trace=root.querySelector('#lipTrace')
 let latest=null,driven=false,timer,words=0,estimates=0
 function log(reason){
  if(trace)trace.textContent=reason+' · granice słów: '+words+' · uzupełnienia rytmu: '+estimates
 }
 function cancel(){win.clearTimeout(timer);timer=null}
 function stop(){
  cancel()
  if(latest)log("Spoczynek")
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
  words=estimates=0;log('Czekam na start')
  notify('waiting')
  let speaking=false,previous=-1,position=0
  // Jedno zdanie naraz. Stan syntezy potwierdza trwanie, nigdy sam start.
  let begun=false,until=0,cursor=0
  const tokens=u.text.match(/[\p{L}\p{N}]+/gu)??['...']
  const lengths=tokens.map(w=>w.length)
  function watch(delay){
   cancel()
   timer=win.setTimeout(()=>{
    if(latest!==u||!speaking||driven)return
    const syn=win.speechSynthesis
    if(syn.speaking===false){
     speaking=false;lips.stop();delete root.dataset.voicing
     latest=null
     log('Brak sygnału odczytu');notify('lost');return
    }
    if(syn.paused){lips.stop();watch(160);return}
    const now=win.performance.now()
    if(!words&&cursor<tokens.length&&now>=until&&syn.speaking===true&&u.volume!==0&&!root.hasAttribute('data-static')){
     const n=lengths[cursor++]
     if(lips.word(n,u.rate,tokens[cursor-1])){
      estimates++
      if(estimates===1)log('Rytm szacowany podczas odczytu')
     }
     until=now+Math.max(root.hasAttribute('data-lite')?345:175,Math.min(570,(92+n*37)/(u.rate||1)))
    }
    if(typeof syn.speaking==='boolean')watch(120)
   },delay)
  }
  const pulse=e=>{
   if(latest!==u||u.volume===0||driven||!speaking||e.name==='sentence')return
   const index=e.charIndex
   if(!Number.isInteger(index)||index<0||index>=u.text.length||index<=previous)return
   position=previous=index
   const len=e.charLength||u.text.slice(index).match(/^[\p{L}\p{N}]+/u)?.[0].length
   if(len){
    words++;cursor=words;log('Rytm słów')
    lips.word(len,u.rate,u.text.slice(index,index+len))
    until=win.performance.now()+Math.min(570,Math.max(160,(92+len*37)/(u.rate||1)))
   }
  }
  const start=e=>{
   if(latest!==u||root.hasAttribute('data-stop')||win.document.hidden)return
   if(speaking||e?.type==='resume'&&!begun||begun&&e?.type==='start')return
   begun=speaking=true
   log('Start odczytu')
   until=win.performance.now()+Math.max(180,Math.min(400,lengths[0]*65))
   watch(240)
   delete root.dataset.paused
   notify('speaking')
   root.dataset.voicing='yes'
   if(!driven&&u.volume!==0){
    if(typeof win.speechSynthesis.speaking==="boolean"){
     if(!words&&cursor<tokens.length)lips.word(lengths[cursor],u.rate,tokens[cursor++])
    }
    else lips.phrase(u.text.slice(position),u.rate)
   }
  }
  u.addEventListener('start',start)
  u.addEventListener('resume',start)
  u.addEventListener('boundary',pulse)
  u.addEventListener('pause',()=>{
   if(latest!==u||!speaking)return
   speaking=false;cancel();log("Pauza")
   root.dataset.paused="yes"
   notify("paused")
   lips.stop()
   delete root.dataset.voicing
  })
  for(const name of ['end','error'])u.addEventListener(name,()=>{if(latest===u){stop();log(name==="end"?"Koniec":"Błąd");notify(name)}})
  return u
 }
 win.document.addEventListener('visibilitychange',()=>{if(win.document.hidden)stop()})
 function frame(owner,sample){
  if(!owner||owner!==latest||owner.volume===0||!root.dataset.voicing)return false
  const accepted=lips.frame(sample)
  if(accepted){driven=true;cancel()}
  return accepted
 }
 const port={get localStorage(){try{return win.localStorage}catch{return null}},
 speechSynthesis:win.speechSynthesis,SpeechSynthesisUtterance:Utterance}
 return {stop,frame,port}
}
