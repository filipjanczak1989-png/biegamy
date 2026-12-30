// Port wizualny ONE BUTTON II. Bez zegara, dostępu do audio lub zapisu.
export function persona(root, liteButton) {
 const setLite=on=>{
  root.toggleAttribute('data-lite',on)
  liteButton.setAttribute('aria-pressed',String(on))
 }
 setLite(location.hash.includes('lite') || navigator.connection?.saveData===true ||
  (navigator.deviceMemory??8)<=4)
 liteButton.onclick=()=>setLite(!root.hasAttribute('data-lite'))
 return ({stan,mowienie,powod}, {held,stopped,joke,interrupted})=>{
  root.dataset.stan=stan
  root.dataset.ochrona=held?'tak':'nie'
  root.dataset.pose=held||stopped?'still':interrupted?'pause':
   stan==='przetwarzam'?'think':stan==='odpowiadam'&&mowienie?(joke?'smile':'speak'):
   ['slucham','slysze'].includes(stan)&&powod!=='sprawdzam'?'listen':'rest'
 }
}
