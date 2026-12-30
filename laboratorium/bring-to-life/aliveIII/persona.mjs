// Warstwa wizualna korzysta z jawnych sygnałów. Nie interpretuje słów.
export function pose({stan,powod},{held,stopped,joke,uncertain,silent,serious}){
 if(held||stopped)return 'still'
 if(stan==='przetwarzam')return 'think'
 if(stan==='czekam'||silent&&stan==='slucham')return 'quiet'
 if(stan==='odpowiadam'){
  if(uncertain&&!serious)return 'unsure'
  return joke&&!serious?'smile':'speak'
 }
 if(stan==='slysze')return 'focus'
 if(stan==='slucham'&&powod!=='sprawdzam')return 'listen'
 return 'rest'
}
export function persona(root,liteButton){
 const setLite=on=>{
  root.toggleAttribute('data-lite',on)
  liteButton.setAttribute('aria-pressed',String(on))
 }
 setLite(root.hasAttribute('data-lite')||location.hash.includes('lite')||navigator.connection?.saveData===true||
  (navigator.deviceMemory??8)<=4)
 liteButton.onclick=()=>setLite(!root.hasAttribute('data-lite'))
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
  update('pose',next)
 }
}
