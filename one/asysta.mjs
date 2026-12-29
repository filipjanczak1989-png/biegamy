import {postac} from './telefon.mjs'
import {wymowa} from './wymowa.mjs'

// Schematy ruchu obu pozycji z programu mobilności. Nie pobieramy obrazu z kamery.
function ruch(p,id){
  const ns='http://www.w3.org/2000/svg'
  const grafika=document.createElementNS(ns,'svg')
  grafika.setAttribute('viewBox','0 0 220 140')
  grafika.setAttribute('aria-label',id==='mostek'?'Unoszenie bioder':'Wykrok z otwarciem tułowia')
  grafika.setAttribute('role','img')
  function element(tag,atrybuty){
    const e=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(atrybuty))e.setAttribute(k,v)
    grafika.append(e)
    return e
  }
  element('path',{d:'M10 123 H210',stroke:'#696973','stroke-width':2})
  const kolory=['#9394a4','#f2f2f7','#ff793f','#f2f2f7']
  const linie=kolory.map(stroke=>element('path',{stroke,fill:'none','stroke-width':10,'stroke-linecap':'round','stroke-linejoin':'round'}))
  const glowa=element('circle',{r:11,fill:'#f2f2f7'})
  function klatka(t){
    const y=114-41*t
    const linia=id==='mostek'?
      [`M109 ${y} L145 58 L160 117 H172`,'M50 115 H96',`M46 111 L104 ${y} L140 55 L169 117 H186`,'M26 112 L48 111']:
      ['M95 76 L60 96 L27 115 H16','M137 68 L137 117 H149','M29 115 L95 76 L135 72 L155 117 H173',`M95 76 L132 63 L${132+42*Math.sin(Math.PI*t)} ${63+46*Math.cos(Math.PI*t)}`]
    linia.forEach((d,i)=>linie[i].setAttribute('d',d))
    glowa.setAttribute('cx',id==='mostek'?25:150)
    glowa.setAttribute('cy',id==='mostek'?110:51)
  }
  p.replaceChildren(grafika)
  klatka(1)
  return klatka
}

export function asysta(p,el,sygnal){
  const box=el(p,'div','','instrukcja')
  const scena=postac(box)
  const rysunek=el(box,'div')
  const glos=el(p,'button','Włącz głos')
  const mowa=globalThis.speechSynthesis
  let aktywny=false,wybrany,tekst='',ostatni='',etap,animacja,timer,zdanie
  function cisza(){
    if(!zdanie)return
    zdanie=null
    mowa.cancel()
  }
  function powiedz(){
    if(!aktywny||sygnal.aborted||!tekst)return
    cisza()
    const u=new SpeechSynthesisUtterance(wymowa(tekst))
    zdanie=u
    u.voice=wybrany
    u.lang='pl-PL'
    u.onend=()=>{if(zdanie===u)zdanie=null}
    u.onerror=()=>{
      if(zdanie!==u)return
      zdanie=null
      aktywny=false
      glos.textContent='Ponów głos'
    }
    mowa.speak(u)
  }
  function odswiez(){
    wybrany=mowa?.getVoices().find(g=>g.localService&&/^pl(-|_|$)/i.test(g.lang))
    glos.disabled=!wybrany
    if(!wybrany){cisza();aktywny=false}
    glos.textContent=wybrany?(aktywny?'Wyłącz głos':'Włącz głos'):'Napisy · brak lokalnego głosu PL'
  }
  odswiez()
  mowa?.addEventListener('voiceschanged',odswiez,{signal:sygnal})
  glos.onclick=()=>{
    aktywny=!aktywny
    odswiez()
    if(aktywny)powiedz()
    else cisza()
  }
  sygnal.addEventListener('abort',()=>{clearInterval(timer);cisza()},{once:true})
  return (s,opis,liczba)=>{
    const stan=s.pauza?'pauza':s.faza
    const klucz=stan+'/'+liczba
    if(klucz===ostatni)return
    ostatni=klucz
    clearInterval(timer)
    const koniec=stan==='koniec'
    rysunek.hidden=koniec
    if(!koniec&&etap!==s.etap.id){
      etap=s.etap.id
      animacja=ruch(rysunek,etap)
    }
    if(!koniec&&stan!=='pauza'&&stan!=='przerwa'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const start=performance.now()
      timer=setInterval(()=>animacja((1-Math.cos((performance.now()-start)*Math.PI/1800))/2),65)
    }
    const gest=koniec?'brawo':stan==='pauza'?'gotowy':stan==='przerwa'?'zegarek':stan==='praca'&&s.wartosc?'liczy':'skupienie'
    globalThis.BM_NEXT_ALIVE.ustaw(scena,gest,s.wartosc||1)
    tekst=koniec?'Dobra robota. Obie serie za nami.':stan==='pauza'?'Pauza.':stan==='przerwa'?'Czas na przerwę.':
      stan==='pokaz'?opis:wskazowka(s)
    powiedz()
  }
}
function wskazowka(s){
  return s.wartosc?String(s.wartosc):'Zaczynamy. Potwierdzaj każde powtórzenie.'
}
