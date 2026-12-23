// Wyjście obsługuje tylko bieżący panel w tej samej aplikacji.
const scena=document.getElementById('postac')
const podpis=document.getElementById('napis')
const postac=scena.querySelector('.cz-postac')
const zrodlo=parent===window?opener:parent
const lustro=location.hash==='#lustro'
if(location.hash==='#pokaz'){
  document.body.classList.add('pokaz')
  document.querySelector('b').textContent='BiegaMy · Witaj w studiu'
}
if(lustro){
  document.body.classList.add('lustro')
  document.querySelector('b').textContent='BiegaMy · TRENING RĘCZNY'
}
let koniec
function pauza(){
  clearTimeout(koniec)
  podpis.textContent=''
  scena.classList.remove('mowa')
  scena.classList.add('zatrzymany')
  BM_NEXT_ALIVE.ustaw(scena,'gotowy')
  postac.dataset.usta='0'
}
pauza()
window.addEventListener('message',e=>{
  if(!zrodlo||e.source!==zrodlo||e.origin!==location.origin||e.data?.typ!=='napis')return
  const {tekst,gest,usta,mowa}=e.data
  if(Number.isInteger(usta)&&usta>=0&&usta<=4){
    if(scena.classList.contains('mowa')&&!scena.classList.contains('zatrzymany'))postac.dataset.usta=String(usta)
    return
  }
  pauza()
  if(typeof tekst!=='string'||!tekst||tekst.length>220||!BM_NEXT_ALIVE.stany.includes(gest))return
  podpis.classList.toggle('dlugi',tekst.length>105)
  podpis.textContent=tekst
  BM_NEXT_ALIVE.ustaw(scena,gest)
  scena.classList.toggle('zatrzymany',!!e.data.pauza)
  if(mowa){
    scena.classList.add('mowa')
    postac.dataset.usta='0'
  }else koniec=setTimeout(pauza,6000)
})
window.addEventListener('pagehide',pauza)
if(!lustro&&parent===window&&zrodlo)zrodlo.postMessage({typ:'gotowyOBS'},location.origin)

if(location.hash==='#pokaz')import('/world/portret.mjs').then(({portret})=>portret(scena,true))
