import {zapytaj} from '../../pytanie.mjs'
// Kontrakt Voice PL. Nie otwiera mikrofonu, nie pobiera modeli i nie wysyła tekstu.
// Wspólne przygotowanie tekstu dla głosu (wymowa.mjs).
let doMowy=t=>t
if(globalThis.document)import('/wymowa.mjs').then(m=>{doMowy=m.wymowa},()=>{})
export function glosPL(lista){
  const pl=lista.filter(g=>g.localService===true&&/^pl(-PL)?$/i.test(g.lang)&&g.voiceURI)
  return pl.find(g=>/Adam/i.test(g.name))??pl[0]
}
export async function stanPL(w){
  const S=w.SpeechRecognition||w.webkitSpeechRecognition
  let offline='niepotwierdzone'
  if(S?.available&&S.prototype&&'processLocally' in S.prototype){
    try{
      const wynik=await S.available({langs:['pl-PL'],processLocally:true})
      if(wynik==='available')offline='pakiet zgłoszony, wymaga próby bez sieci'
      if(['downloadable','downloading','unavailable'].includes(wynik))offline='brak gotowego pakietu'
    }catch{}
  }
  return {offline,mikrofon:false,chmura:false,lektor:!!glosPL(w.speechSynthesis?.getVoices?.()??[])}
}
export function zamontuj({miejsce,opcje,mikrofon,pole,rozmowa,signal,ustawStan}){
  if(signal.aborted||self!==top||!isSecureContext)return
  const syn=window.speechSynthesis
  const box=document.createElement('details')
  box.innerHTML=`<summary>Głos na urządzeniu</summary>
    <p>Mikrofon aplikacji jest wyłączony. Dyktowanie klawiaturą zależy od systemu i może korzystać z sieci. Do prywatnych treści użyj tekstu.</p>
    <p role="status">Rozpoznawanie PL i odczyt wymagają osobnego sprawdzenia.</p>
    <button type="button">Sprawdź możliwości</button>
    <button type="button" disabled>Próba głosu PL</button>
    <button type="button" disabled>Czytaj odpowiedź</button>
    <button type="button" disabled>Zatrzymaj</button>
    <button type="button">Wpisz pytanie</button>`
  if(mikrofon){
    mikrofon.disabled=true
    mikrofon.title='Dyktowanie przez aplikację wyłączone'
  }
  const cel=opcje??miejsce
  cel.append(box)
  const [test,proba,czytaj,stop,pisz]=box.querySelectorAll('button')
  const opis=box.querySelector('p[role=status]')
  let trwa=null,sprawdzony=''
  pisz.onclick=()=>pole.focus()
  test.onclick=async()=>{
    const s=await stanPL(window)
    if(signal.aborted)return
    opis.textContent='Offline PL · '+s.offline+'. '+(s.lektor?'Sprawdź krótki odczyt na głos.':'Brak lokalnego głosu PL. Pozostaje tekst.')
    proba.disabled=!s.lektor
  }
  function koniec(stan=''){
    trwa=null
    ustawStan(stan)
    stop.disabled=true
    window.dispatchEvent(new CustomEvent('one-alpha-praca',{detail:{typ:'glos',aktywna:false}}))
  }
  const przerwij=()=>{if(trwa){koniec('przerwano');syn.cancel()}}
  function mow(tekst,probny){
    if(signal.aborted||document.hidden||trwa||!syn||syn.speaking||!tekst)return
    const g=glosPL(syn.getVoices())
    if(!g||(!probny&&g.voiceURI!==sprawdzony)){ustawStan('brak-glosu');return}
    const u=new SpeechSynthesisUtterance(doMowy(tekst.slice(0,1200)))
    u.voice=g
    u.lang='pl-PL'
    trwa=u
    stop.disabled=false
    ustawStan('odpowiadam')
    window.dispatchEvent(new CustomEvent('one-alpha-praca',{detail:{typ:'glos',aktywna:true}}))
    u.onend=async()=>{
      if(trwa!==u)return
      koniec()
      if(probny&&!document.hidden&&await zapytaj('Czy słyszysz polski głos?')){
        sprawdzony=g.voiceURI
        czytaj.disabled=false
        opis.textContent='Odczyt po Twoim kliknięciu. Zadbaj o prywatność otoczenia.'
      }
    }
    u.onerror=()=>{if(trwa===u)koniec('brak-glosu')}
    try{syn.speak(u)}catch{koniec('brak-glosu')}
  }
  proba.onclick=()=>mow('Dzień dobry, tu Wiesław. To próba głosu.',true)
  czytaj.onclick=()=>{
    const d=[...rozmowa.querySelectorAll('[data-kto=czeslaw]')].at(-1)
    if(!d){opis.textContent='Poczekaj na odpowiedź Wiesława.';return}
    mow([...d.querySelectorAll('p')].filter(e=>!e.closest('details')).map(e=>e.textContent).join(' '),false)
  }
  stop.onclick=przerwij
  document.addEventListener('visibilitychange',()=>{if(document.hidden)przerwij()},{signal})
  window.addEventListener('pagehide',przerwij,{signal})
  signal.addEventListener('abort',()=>{przerwij();box.remove()},{once:true})
}

// Tylko dla zatwierdzonego gospodarza. Samo HTTPS nie włącza dyktowania.
// Domyślne zamontuj nadal udostępnia wyłącznie lektora.
export function zatwierdzonyTelefon(origin){
  return Object.freeze({async zamontuj(args){
    if(args.signal.aborted)return
    if(self!==top||!isSecureContext||location.protocol!=='https:'||location.origin!==origin)
      return zamontuj(args)
    let modul
    try{modul=await import('/mowa.mjs')}catch{return zamontuj(args)}
    if(args.signal.aborted)return
    if(typeof modul.adapterPL!=='function')return zamontuj(args)
    return modul.adapterPL({zatwierdzonyOrigin:origin}).zamontuj(args)
  }})
}
