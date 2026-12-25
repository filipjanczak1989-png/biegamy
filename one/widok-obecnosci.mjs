// Wiesław na ekranach pracy: jedna sytuacja, którą naprawdę zauważył (czeslaw/proaktywny.mjs), i droga do rozmowy o niej.
// Gdy na tym ekranie nie ma nic do powiedzenia, paska nie ma. Niczego nie zmienia: przyjęcie zadaje pytanie albo wskazuje miejsce.
import {postac} from './widok-postaci.mjs'
import {stanSytuacji} from './czeslaw/stany.mjs'

// Ekran i sytuacje, o których na nim mowa. Każda sytuacja ma jedno miejsce, więc nie wraca na każdym ekranie po kolei.
export const EKRANY=Object.freeze({
  'Plan i wykonanie':['przypomnienie-o-treningu','zblizajacy-sie-start'],
  'Dziennik treningów':['niepelne-dane','brak-odczucia'],
  'Forma i analiza':['rozmowa-o-obciazeniu','rekord','podsumowanie-tygodnia','zmiana-regularnosci'],
  'Poranny przegląd':['zawodnicy-do-uwagi','pominiete-treningi'],'Zespół':['brak-planu'],'Rozmowy':['zalegle-odpowiedzi'],'Zawody':['zblizajace-sie-starty']
})
const DALEJ={dziennik:'Uzupełnisz to poniżej, przy każdym z tych wpisów.',trening:'Odczucie wpiszesz poniżej, przy tym treningu.',zespol:'Plan ułożysz poniżej, przy wybranej osobie.'}
const slownie=t=>String(t).replace(/\b20\d\d-\d\d-\d\d\b/g,d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'}))

export async function obecnosc(typ,{root,el,przycisk,api},idz){
  const moje=EKRANY[typ]
  if(!moje)return
  // Miejsce powstaje od razu, żeby odpowiedź serwera nie przestawiała kolejności na stronie.
  const pas=el(root,'section','','w-obecnosc')
  pas.hidden=true
  pas.setAttribute('aria-label','Wiesław zauważył')
  // Podpowiedź jest dodatkiem do ekranu. Bez niej ekran działa tak samo.
  const lista=(await api('czeslawPodpowiedzi',{}).catch(()=>null))?.podpowiedzi??[],p=lista.find(x=>moje.includes(x.rodzaj))
  if(!p||!pas.isConnected)return pas.remove()
  const figura=postac(pas,{rozmiar:96}),tekst=el(pas,'div'),akcje=el(pas,'div','','wiersz')
  figura.stan(stanSytuacji(p.rodzaj),{znakow:p.tytul.length+p.powod.length})
  pas.dataset.sytuacja=p.rodzaj
  el(tekst,'small','Wiesław zauważył')
  el(tekst,'b',slownie(p.tytul))
  el(tekst,'p',slownie(p.podstawa?.[0]??p.powod))
  const decyzja=async d=>{
    try{return await api('czeslawPodpowiedz',{id:p.id,decyzja:d})}catch(e){if(e.message!=='409')throw e;return {stan:'nieaktualna'}}
  }
  przycisk(akcje,'Pokaż',async()=>{
    const w=await decyzja('przyjmij')
    if(w.krok?.pytanie)return idz('Wiesław',null,{pytanie:w.krok.pytanie})
    akcje.remove()
    figura.stan('wyjasnianie')
    tekst.lastChild.textContent=w.stan==='nieaktualna'?'To już nieaktualne.':DALEJ[w.krok?.ekran]??'Przyjęte.'
  },'glowny')
  przycisk(akcje,'Nie teraz',async()=>{await decyzja('odloz');figura.zwolnij();pas.remove()})
  pas.hidden=false
}
