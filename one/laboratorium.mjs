// Moduły, które stoją w One jako pokaz. Wiesław Next ma własne, przykładowe dane. World dostaje tylko opis dzisiejszego treningu z planu i długości jego odcinków.
// Oznaczenie znika dopiero razem z prawdziwą integracją.
export const LABORATORIUM={
  'Wiesław Next':'Pokaz przyszłego asystenta na przykładowych danych. Nie zna Twoich treningów, niczego nie zapisuje i nie daje porad dla Ciebie.',
  'World':'Gra. Zna tylko opis Twojego planu na dziś i długości jego odcinków. Punkty i metry są wirtualne: nie trafiają do dziennika, odznak, planu ani Miasta Dobra.'}
// Moduł, którego serwer nie dopuszcza (moduly.mjs). Nazwy są na stronie, więc ekran nie pyta o nie serwera.
export const zamkniety=nazwa=>(globalThis.document?.documentElement?.dataset?.zamkniete??'').split('|').includes(nazwa)
// Wejście do World spoza sekcji Laboratorium: „Dziś” i rozmowa z Wiesławem. Oznaczenie idzie razem z wejściem, a wyłączony moduł wejścia nie ma.
export const wejscieDoWorld=otworz=>otworz&&!zamkniety('World')?{nazwa:'Jezioro Świetlik',oznaczenie:'Laboratorium · gra',otworz}:null
// Bez opcjonalnego pomocnika One nie wspomina o nim wcale: ani w wejściach, ani jako „teraz wyłączony”.
export const bezPomocnika=()=>zamkniety('Wiesław')
export const ZAMKNIETY='Ten moduł jest teraz wyłączony. Reszta One działa bez zmian.'
export function laboratorium(root,{el,przycisk},moduly,otworz){
  if(bezPomocnika())moduly=moduly.filter(n=>n!=='Wiesław Next')
  if(!moduly.length)return null
  const s=el(root,'section','','laboratorium')
  el(s,'h2','Poznaj kolejne funkcje')
  el(s,'p','Pokazy, a nie część Twojego treningu. Niczego nie dopisują do dziennika ani planu.','sub')
  const r=el(s,'div','','wiersz')
  for(const nazwa of moduly)if(zamkniety(nazwa))el(r,'span',nazwa+' · teraz wyłączony','sub');else przycisk(r,nazwa,()=>otworz(nazwa))
  return s
}
