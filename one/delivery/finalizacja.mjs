// Wyłącznie dla przypiętej próby desktopowej. Bez dodatkowego odczytu strumienia.
export function cisza(przerwa=1800){
  let silne=0,sygnal=false,fragment=false,od=null,ostatni=null,koniec=false
  return (teraz,zdarzenie)=>{
    if(koniec)return false
    if(zdarzenie==='koniec'){koniec=true;return false}
    if(zdarzenie==='fragment'){fragment=true;od=null;return false}
    if(!Number.isFinite(zdarzenie)||ostatni===null||teraz-ostatni>350||teraz<ostatni)od=null
    ostatni=teraz
    if(zdarzenie>0.008){sygnal=true;silne++;od=null}
    if(!sygnal||(!fragment&&silne<3)||!Number.isFinite(zdarzenie)||zdarzenie>0.008)return false
    od??=teraz
    if(teraz-od<(fragment?przerwa:3500))return false
    koniec=true
    return true
  }
}
function polacz(origin,cisza){
  if(window!==top||location.origin!==origin||location.hostname!=='127.0.0.1')return
  const S=window.SpeechRecognition||window.webkitSpeechRecognition
  if(!S||!('processLocally' in S.prototype)||S.prototype.start.bmCisza)return
  const start=S.prototype.start
  function startPL(track){
    if(!this.processLocally||this.lang!=='pl-PL'||this.continuous||!track||track.kind!=='audio'||!document.querySelector('.cz-pisz button[data-stop]'))return start.apply(this,arguments)
    const decyzja=cisza(),kontrola=new AbortController(),opcje={signal:kontrola.signal}
    let timer
    const zamknij=()=>{clearInterval(timer);kontrola.abort()}
    this.addEventListener('result',e=>{
      if(Array.from(e.results).some(a=>a.isFinal))return zamknij()
      decyzja(performance.now(),'fragment')
    },opcje)
    for(const n of ['end','error'])this.addEventListener(n,zamknij,opcje)
    window.addEventListener('pagehide',zamknij,opcje)
    timer=setInterval(()=>{
      if(document.hidden||track.readyState!=='live'||!document.querySelector('.cz-pisz button[data-stop]'))return zamknij()
      const m=document.querySelectorAll('meter[aria-label="Poziom mikrofonu"]:not([hidden])')
      if(decyzja(performance.now(),m.length===1?m[0].value:null)){
        zamknij()
        try{this.stop()}catch{/* Oryginalny limit i obsługa anulowania należą do One. */}
      }
    },100)
    try{return start.apply(this,arguments)}catch(e){zamknij();throw e}
  }
  startPL.bmCisza=true
  S.prototype.start=startPL
}
export function finalizacja(origin){
  return '('+polacz.toString()+')('+JSON.stringify(origin)+','+cisza.toString()+')'
}
