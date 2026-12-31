import {oddaj,zapamietaj,zapomnij} from './ochrona-urzadzenia.mjs'
import {ZGLOSZENIA} from './ochrona/zgloszenia.mjs'
// Pomoc i trwająca sprawa zdrowotna. Ekran podstawowego One: działa bez Wiesława, modelu, mikrofonu i zgód na AI. Numery stoją zawsze, także bez sieci
// i gdy serwer nie odpowiada. Sprawę zamyka tylko pełne zdanie wybrane przez osobę i potwierdzone drugim dotknięciem.
export const POMOC='Pomoc i bezpieczeństwo'
export const NUMERY=[['112','112','zagrożenie życia i zdrowia'],['800 70 2222','800702222','gdy jest bardzo ciężko, całą dobę i bezpłatnie'],['116 111','116111','do osiemnastych urodzin, całą dobę i bezpłatnie']]
// Czyje to konto, wiadomo z ostatniej odpowiedzi serwera. Dzięki temu zgłoszenie wysłane bez sieci zostaje na tym urządzeniu.
let konto=null
export async function widokPomocy({root,el,przycisk,api},idz){
  const pilne=el(root,'section','','uwaga')
  pilne.setAttribute('aria-label','Numery pomocy')
  el(pilne,'p','Przy bólu w klatce piersiowej, kłopocie z oddechem, omdleniu albo drętwieniu jednej strony ciała przerwij wysiłek i dzwoń pod 112. One nie powiadamia za Ciebie nikogo.')
  const rzad=el(pilne,'div','','wiersz')
  for(const [n,nr,opis] of NUMERY){
    const a=el(rzad,'a','Zadzwoń · '+n,'sig-przycisk')
    a.href='tel:'+nr
    a.setAttribute('aria-label','Zadzwoń · '+n+', '+opis)
  }
  for(const [n,,opis] of NUMERY.slice(1))el(pilne,'p',n+': '+opis+'.','sub')
  const sprawa=el(root,'section')
  sprawa.setAttribute('aria-label','Sprawa zdrowotna')
  const zglos=el(root,'details','','reczny')
  el(zglos,'summary','Coś mi dolega. Wstrzymaj treningi')
  el(zglos,'p','Wybierz zdanie, które pasuje. Treningi i wysyłka na zegarek staną od razu, a wrócą, gdy to potwierdzisz. Bez opisu i bez oceny.')
  const zdania=el(zglos,'div','','wiersz')
  for(const [poziom,zdanie] of Object.entries(ZGLOSZENIA))przycisk(zdania,zdanie,async()=>{
    let w
    try{w=await api('ochronaZglos',{poziom})}catch(e){
      if(['401','403'].includes(e.message))throw e
      const pilne=poziom==='112'||poziom==='kryzys'?' Numery są na górze tego ekranu.':''
      if(!konto)return 'Nie zapisano, bo serwer nie odpowiada. Nie biegnij i spróbuj za chwilę.'+pilne
      zapamietaj(konto,{poziom,nr:poziom+'-'+Date.now(),nietrwale:true})
      void oddaj(konto,api)
      return 'Serwer nie odpowiada. Zgłoszenie pamięta to urządzenie i odda je samo. Nie biegnij.'+pilne
    }
    zglos.open=false
    pokaz(w)
    sprawa.scrollIntoView({block:'nearest'})
    return 'Treningi są wstrzymane.'
  })
  el(root,'h2','Ból i dyskomfort')
  el(root,'p','Opisz, co i gdzie czujesz. Możesz to pokazać trenerowi. One niczego nie rozpoznaje.')
  przycisk(root,'Zgłoś ból albo dyskomfort',()=>idz('Ból i dyskomfort'))
  let bylo=null
  function pokaz(w,pytanie=false){
    if(!sprawa.isConnected)return
    // Bez potwierdzenia z dysku serwera sprawę pamięta też to urządzenie.
    konto=w.dla
    if(w.ostroznosc)zapamietaj(w.ostroznosc.dla,w.ostroznosc)
    if(bylo!==null&&bylo!==w.wstrzymane)dispatchEvent(new Event('one:wstrzymanie'))
    bylo=w.wstrzymane
    sprawa.replaceChildren()
    const s=w.wyjasnienie
    el(sprawa,'h2',w.wstrzymane?'Treningi są wstrzymane':s?'Zgłoszona sprawa':'Treningi')
    if(w.opis)el(sprawa,'p',w.opis,'uwaga')
    if(w.ostroznosc?.nietrwale)el(sprawa,'p','Serwer nie potwierdził jeszcze zapisu tej sprawy. Pamięta ją to urządzenie. Na innym zgłoś to jeszcze raz.','uwaga')
    if(!s){
      if(w.wstrzymane)przycisk(sprawa,'Sprawdź jeszcze raz',async()=>{pokaz(await api('ochrona',{}))})
      else el(sprawa,'p','Nic nie wstrzymuje Twoich treningów.')
      return
    }
    if(!pytanie){przycisk(sprawa,s.przycisk,()=>{pokaz(w,true)});return}
    const p=el(sprawa,'p',s.pytanie)
    p.tabIndex=-1
    p.focus()
    for(const o of s.opcje)przycisk(sprawa,o.tekst,()=>{
      sprawa.replaceChildren()
      const z=el(sprawa,'p','Potwierdzasz: „'+o.tekst+'”')
      z.tabIndex=-1
      z.focus()
      przycisk(sprawa,'Tak, potwierdzam',async()=>{
        let r
        try{r=await api('ochronaWyjasnij',{nr:s.nr,powod:o.powod,potwierdzam:true})}catch(e){
          if(e.message!=='409')throw e
          pokaz(await api('ochrona',{}))
          return 'Od tamtej pory coś się zmieniło. Sprawdź jeszcze raz.'
        }
        if(r.zamkniete&&r.ostroznosc===undefined&&r.dla)zapomnij(r.dla)
        pokaz(r)
        sprawa.prepend(Object.assign(document.createElement('p'),{textContent:r.tresc,className:'uwaga'}))
        return r.zamkniete?'Potwierdzone.':'Nie zapisano.'
      },'glowny')
      przycisk(sprawa,'Wróć do pytania',()=>{pokaz(w,true)})
    })
    przycisk(sprawa,'Jeszcze nie',()=>{pokaz(w);return 'Trening dalej czeka.'})
  }
  el(sprawa,'p','Sprawdzam, czy coś wstrzymuje treningi…')
  try{pokaz(await api('ochrona',{}))}
  catch(e){
    if(['401','403'].includes(e.message))throw e
    sprawa.replaceChildren()
    el(sprawa,'p','Nie mogę teraz sprawdzić, czy coś wstrzymuje treningi. Numery powyżej działają bez tego. Jeśli coś Ci dolega, nie biegnij.','uwaga')
    przycisk(sprawa,'Sprawdź jeszcze raz',async()=>{pokaz(await api('ochrona',{}))})
  }
}
