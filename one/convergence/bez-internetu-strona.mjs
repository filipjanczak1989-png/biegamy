// Strona, którą One pokazuje bez połączenia. Mówi, co się stało, pilnuje powrotu sieci i pokazuje plan, jeśli osoba go tu trzyma.
import {czytajPlan} from '/zapas/plan.mjs'
const $=id=>document.getElementById(id),dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const dzienPl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
const chwilaPl=ms=>new Date(ms).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
function el(r,typ,tekst,klasa){
  const e=document.createElement(typ)
  if(tekst)e.textContent=tekst
  if(klasa)e.className=klasa
  return r.appendChild(e)
}
function pokazPlan(){
  const p=czytajPlan(),r=$('plan')
  r.replaceChildren()
  r.hidden=!p
  if(!p)return
  el(r,'h2',p.klub?'Twój plan · '+p.klub:'Twój plan')
  el(r,'p','Stan z '+chwilaPl(p.zapisano)+'. Późniejszych zmian tu nie widać.','cichy')
  // Puste dni z rzędu zajmują jeden wiersz. Dziś stoi zawsze osobno.
  let puste=[]
  const zwin=()=>{
    if(puste.length)el(r,'p',dzienPl(puste[0])+(puste.length>1?' – '+dzienPl(puste.at(-1)):'')+' · bez planu','dzien cichy')
    puste=[]
  }
  for(const [d,lista] of p.dni){
    if(!lista.length&&d!==dzis()){puste.push(d);continue}
    zwin()
    const b=el(r,'div','',d===dzis()?'dzien dzis':'dzien')
    b.dataset.dzien=d
    el(b,'h3',(d===dzis()?'Dziś · ':'')+dzienPl(d))
    if(!lista.length)el(b,'p','Bez planu.','cichy')
    for(const j of lista){
      el(b,'p',j.co+(j.zrobione?' · zrobione':'')+(j.wstrzymany?' · wstrzymany, na razie go nie zaczynaj':''))
      if(j.odcinki)for(const o of j.odcinki.split(' / '))el(b,'p',o,'cichy')
      if(j.opis)el(b,'p','Opis treningu zobaczysz po połączeniu.','cichy')
    }
  }
  zwin()
}
const DLUGO=60000
let trwa=false
async function sprawdz(reczne=false){
  if(trwa)return
  trwa=true
  let r=null
  try{r=await fetch('/wydanie',{cache:'no-store',signal:AbortSignal.timeout(8000)})}catch{}
  trwa=false
  // Każda inna odpowiedź oznacza, że serwer działa, choćby wrócił na nim do starszego wydania, które tego adresu nie zna.
  const przerwa=r&&[502,503,504].includes(r.status)
  if(r&&!przerwa){
    $('tytul').textContent='Połączenie wróciło'
    $('stan').textContent=''
    // Sama z siebie wraca najwyżej raz na minutę. Przy słabym zasięgu decyduje człowiek, a nie pętla.
    let ostatnio=0
    try{ostatnio=Number(sessionStorage.getItem('one-powrot-sieci'))}catch{}
    if(reczne||Date.now()-ostatnio>DLUGO){
      try{sessionStorage.setItem('one-powrot-sieci',String(Date.now()))}catch{}
      // Kto wpisał adres strony zapasowej sam, trafia na początek.
      return location.pathname==='/bez-internetu'?location.replace('/'):location.reload()
    }
    $('ponow').textContent='Otwórz One'
    return
  }
  $('ponow').textContent='Spróbuj ponownie'
  $('tytul').textContent=przerwa?'One ma teraz krótką przerwę':navigator.onLine?'Nie mogę połączyć się z One':'Nie masz teraz połączenia'
  if(reczne)$('stan').textContent=przerwa?'Przerwa jeszcze trwa. Spróbuję sam za chwilę.':'Nadal bez połączenia. Spróbuję sam, gdy sieć wróci.'
}
$('ponow').onclick=()=>void sprawdz(true)
addEventListener('online',()=>void sprawdz())
document.addEventListener('visibilitychange',()=>{if(!document.hidden){pokazPlan();void sprawdz()}})
setInterval(()=>{if(!document.hidden)void sprawdz()},20000)
pokazPlan()
void sprawdz()
