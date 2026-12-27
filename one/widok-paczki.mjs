// Wygląd Wiesława z paczki (paczka-postaci.mjs). Ten plik pobiera się tylko wtedy, gdy serwer ma sprawdzoną paczkę: <html data-postac="wydanie">.
// Trzy sposoby: portrety, lekka animacja i pełna. Moduł, którego nie da się uruchomić, oddaje miejsce portretowi, a ekran działa dalej.
import {najblizszy} from './czeslaw/stany.mjs'
let opis
export const paczka=()=>opis??=fetch('/czeslaw/alive/manifest.json').then(r=>{if(!r.ok)throw Error('Brak paczki.');return r.json()}).catch(e=>{opis=undefined;throw e})
// Numer wydania w adresie: przeglądarka nie pokaże starej twarzy po podmianie.
export const adresPliku=(m,plik)=>'/czeslaw/alive/'+plik+'?v='+encodeURIComponent(m.wydanie)
// Kadr liczy się z prostokąta twarzy, więc jeden obraz wystarcza na małe koło w rozmowie, na kartę i na całą postać. Wynik w pikselach obrazu.
export function kadrObrazu({szer,wys,twarz:[x,y,w,h]},kadr,stosunek=1){
  if(kadr==='postac')return {x:0,y:0,w:szer,h:wys}
  const bok=Math.max(w*szer,h*wys)*(kadr==='popiersie'?2.1:1.25),wh=Math.min(wys,bok),ww=Math.min(szer,wh*stosunek),hh=ww/stosunek
  const srodekX=(x+w/2)*szer,srodekY=(y+h/2)*wys+(kadr==='popiersie'?hh*.16:0),miedzy=(v,do_)=>Math.min(Math.max(0,v),do_)
  return {x:miedzy(srodekX-ww/2,szer-ww),y:miedzy(srodekY-hh/2,wys-hh),w:ww,h:hh}
}
const STYL=':host{position:relative}.p{position:absolute;inset:0;overflow:hidden}.p>img{position:absolute;max-width:none;transition:opacity .25s}.p>img[data-stara]{opacity:0}@media(prefers-reduced-motion:reduce){.p>img{transition:none}}'
// ramka: element postaci z widok-postaci.mjs. Rysujemy w jej cieniu, żeby style ekranu nie zmieniały twarzy, a paczka stylów ekranu.
export function pustaScena(ramka){
  const cien=ramka.shadowRoot??ramka.attachShadow({mode:'open'}),arkusz=new CSSStyleSheet(),pole=document.createElement('div')
  arkusz.replaceSync(STYL)
  cien.adoptedStyleSheets=[arkusz]
  pole.className='p'
  cien.replaceChildren(pole)
  return pole
}
export function portret(ramka,m,kadr){
  const pole=pustaScena(ramka)
  let teraz=null
  const ustaw=(obraz,p)=>{
    const k=kadrObrazu(p,kadr,kadr==='popiersie'?1.15:1),r=pole.getBoundingClientRect(),stosunek=r.height?r.width/r.height:k.w/k.h
    // Ramka o innych proporcjach niż kadr: obraz wypełnia ją całą, a przy całej postaci mieści się w niej cały.
    const skala=(kadr==='postac'?Math.min:Math.max)(100/k.w,100/stosunek/k.h),wx=100-k.w*skala,wy=100/stosunek-k.h*skala
    Object.assign(obraz.style,{width:p.szer*skala+'%',left:wx/2-k.x*skala+'%',top:(wy/2-k.y*skala)*stosunek+'%'})
  }
  return {rodzaj:'static',usta(){},mow(){},pauza(){},zwolnij(){pole.remove()},
    stan(nazwa){
      const s=najblizszy(nazwa,x=>Object.hasOwn(m.portrety,x))
      if(s===teraz)return
      teraz=s
      const p=m.portrety[s],o=document.createElement('img')
      o.alt=''
      o.dataset.stan=s
      ustaw(o,p)
      // Stary obraz znika dopiero wtedy, gdy nowy już jest, więc postać nigdy nie mruga pustym kołem. Obrazy dochodzą w dowolnej kolejności:
      // zostaje najnowszy z wczytanych, a znika tylko to, co stoi przed nim.
      const sprzatnij=()=>{
        const l=[...pole.children]
        for(const x of l.slice(0,Math.max(0,l.findLastIndex(x=>x.complete&&x.naturalWidth))))if(x.dataset.stara)x.remove();else{x.dataset.stara='1';setTimeout(()=>x.remove(),300)}
      }
      o.onload=sprzatnij
      o.onerror=()=>{if(pole.childElementCount>1){o.remove();teraz=null;sprzatnij()}}
      o.src=adresPliku(m,p.plik)
      pole.append(o)
    }}
}
// Lite albo Full: moduł z paczki, w pustym elemencie. Nic poza kontraktem nie dostaje: nazwę stanu, siłę, otwarcie ust i pauzę.
export async function ozywiona(ramka,m,rodzaj,{kadr,ograniczony}){
  const modul=await import(adresPliku(m,m[rodzaj].modul)),stop=new AbortController,pole=pustaScena(ramka)
  try{
    const x=await modul.zbuduj({kontener:pole,adres:plik=>adresPliku(m,plik),kadr:kadr==='portret'?'twarz':kadr,ograniczony,sygnal:stop.signal})
    for(const n of ['stan','usta','mow','pauza','zwolnij'])if(typeof x?.[n]!=='function')throw Error('Moduł postaci bez „'+n+'”.')
    return {rodzaj,stan:(n,o)=>x.stan(n,o),usta:n=>x.usta(n),mow:t=>x.mow(t),pauza:t=>x.pauza(t),zwolnij(){stop.abort();try{x.zwolnij()}finally{pole.remove()}}}
  }catch(e){
    stop.abort()
    pole.remove()
    throw e
  }
}
// Nazwa karty graficznej: potrzebna tylko do decyzji o pełnej animacji. Kontekst zwalniamy od razu.
export function kartaGraficzna(){
  try{
    const gl=document.createElement('canvas').getContext('webgl'),i=gl?.getExtension('WEBGL_debug_renderer_info'),n=i?String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL)):null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return n
  }catch{return null}
}
