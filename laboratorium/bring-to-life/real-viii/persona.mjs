// Warstwa wizualna korzysta z jawnych sygnałów. Nie interpretuje słów.
export function pose({stan,powod},{held,stopped,joke,uncertain,silent,serious,correction,irony}){
 if(held||stopped)return 'still'
 if(stan==='przetwarzam')return 'think'
 if(stan==='czekam'||silent&&stan==='slucham')return 'quiet'
 if(stan==='odpowiadam'){
  if(serious)return 'serious'
  if(correction)return 'correct'
  if(irony)return 'reflect'
  if(uncertain&&!serious)return 'unsure'
  return joke&&!serious?'smile':'speak'
 }
 if(stan==='slysze')return 'focus'
 if(stan==='slucham'&&powod!=='sprawdzam')return 'listen'
 return 'rest'
}
export function persona(root,liteButton){
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const eyes=root.querySelector('.eyes'),pupils=[...eyes.querySelectorAll('g:not(:first-child)')]
 const why=root.querySelector('#motionWhy'),modes=['full','lite','static']
 let chosen,blink,gaze,timer,lookTimer
 const slow=(navigator.deviceMemory??8)<=4,save=navigator.connection?.saveData
 const fallback=location.hash.includes('lite')||slow||save?'lite':'full'
 try{chosen=localStorage.getItem('wieslaw-motion')}catch{}
 if(!modes.includes(chosen)||location.hash.includes('lite'))chosen=null
 function rest(){
  clearTimeout(timer);clearTimeout(lookTimer)
  blink?.cancel()
  for(const a of gaze??[])a.cancel()
 }
 function visible(){
  return !document.hidden&&!root.hasAttribute('data-static')&&!root.hasAttribute('data-outside')&&
    !root.hasAttribute('data-stop')&&root.dataset.pose!=='still'&&!root.querySelector('#conversation').hidden
 }
 function nextBlink(){
  const sparse=root.hasAttribute('data-lite')
  const quiet=['quiet','rest'].includes(root.dataset.pose)
  const base=sparse?10500:quiet?6500:3800
  timer=setTimeout(()=>{
   if(!visible())return
   blink?.cancel()
   if(!root.dataset.paused&&root.dataset.pose!=='focus')blink=eyes.animate([{scale:'1 1'},{scale:'1 .06',offset:.42},{scale:'1 1'}],{duration:142+Math.random()*51,easing:'ease-in-out'})
   nextBlink()
  },base*(.85+Math.random()*.95))
 }
 function nextLook(){
  if(root.hasAttribute('data-lite'))return
  lookTimer=setTimeout(()=>{
   if(!visible())return
   if(!root.dataset.paused&&['rest','listen'].includes(root.dataset.pose)){
    const x=(Math.random()<.5?-1:1)*(root.dataset.pose==='listen'?.65:1.55)
    for(const a of gaze??[])a.cancel()
    gaze=pupils.map(g=>g.animate([{translate:'0px'},{translate:x+'px 0.8px',offset:.12},{translate:x+'px 0.8px',offset:.72},{translate:'0px'}],{duration:800,easing:'ease-out'}))
   }
   nextLook()
  },8900+Math.random()*11000)
 }
 function wake(){
  rest()
  if(!visible())return
  nextBlink()
  nextLook()
 }
 function apply(){
  const mode=media.matches?'static':chosen||fallback
  root.dataset.motion=mode
  root.toggleAttribute('data-lite',mode==='lite')
  root.toggleAttribute('data-static',mode==='static')
  liteButton.value=mode
  liteButton.disabled=media.matches
  liteButton.title=media.matches?'Ruch wyłączony w systemie':'Mimika Wiesława'
  why.textContent=media.matches?'System ogranicza ruch. Mimika jest wyłączona.':chosen?'Twój wybór dla tej przeglądarki.':
    location.hash.includes('lite')?'Lite wybrany adresem strony.':slow?'Lite automatycznie. Przeglądarka zgłasza do 4 GB pamięci.':save?'Lite automatycznie przy oszczędzaniu danych.':'Pełna mimika włączona automatycznie.'
  if(mode==='static')for(const a of root.querySelector('.coach').getAnimations({subtree:true}))a.cancel()
  root.dispatchEvent(new Event('motionchange'))
  wake()
 }
 liteButton.onchange=()=>{
  chosen=liteButton.value
  try{localStorage.setItem('wieslaw-motion',chosen)}catch{}
  apply()
 }
 media.addEventListener('change',apply)
 document.addEventListener('visibilitychange',wake)
 document.addEventListener('freeze',rest)
 document.addEventListener('resume',wake)
 window.addEventListener('pagehide',rest)
 window.addEventListener('pageshow',wake)
 const observer=new MutationObserver(wake)
 observer.observe(root,{attributes:true,attributeFilter:['data-outside','data-stop']})
 observer.observe(root.querySelector('#conversation'),{attributes:true,attributeFilter:['hidden']})
 apply()
 const select=root.querySelector('#finish')
 if(select){
  const apply=()=>{root.dataset.finish=select.value}
  select.onchange=apply
  apply()
 }
 return (state,signals)=>{
  const next=pose(state,signals)
  const update=(k,v)=>{if(root.dataset[k]!==v)root.dataset[k]=v}
  update('stan',state.stan)
  update('ton',next==='smile'?'zart':'zwykly')
  update('ochrona',signals.held?'tak':'nie')
  const was=root.dataset.pose
  update('pose',next)
  if(was!==next&&next!=='rest')for(const a of gaze??[])a.cancel()
  if(next==='still'){
   rest()
   for(const a of root.querySelector('.coach').getAnimations({subtree:true}))a.cancel()
  }
  else if(was==='still')wake()
 }
}
