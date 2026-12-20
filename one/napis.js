// Osobny widok dla przechwytywania okna. Bez tokenów i archiwum.
const scena=document.getElementById('postac')
const podpis=document.getElementById('napis')
const zrodlo=parent===window?opener:parent
let koniec
function pauza(){
  clearTimeout(koniec)
  podpis.textContent=''
  BM_NEXT_ALIVE.ustaw(scena,'gotowy')
}
pauza()
window.addEventListener('message',e=>{
  if(!zrodlo||e.source!==zrodlo||e.origin!==location.origin||e.data?.typ!=='napis')return
  pauza()
  const {tekst,gest}=e.data
  if(typeof tekst!=='string'||!tekst||tekst.length>220||!BM_NEXT_ALIVE.stany.includes(gest))return
  podpis.classList.toggle('dlugi',tekst.length>105)
  podpis.textContent=tekst
  BM_NEXT_ALIVE.ustaw(scena,gest)
  koniec=setTimeout(pauza,6000)
})
window.addEventListener('pagehide',pauza)
