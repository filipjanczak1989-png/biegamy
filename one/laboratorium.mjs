// Moduły, które stoją w One, ale nie są jeszcze z nim połączone. Mają własne, przykładowe dane i nie znają treningów osoby.
// Oznaczenie znika dopiero razem z prawdziwą integracją.
export const LABORATORIUM={
  'Czesław Next':'Pokaz przyszłego asystenta na przykładowych danych. Nie zna Twoich treningów, niczego nie zapisuje i nie daje porad dla Ciebie.',
  'World':'Gra próbna. Punkty i metry są wirtualne: nie trafiają do dziennika, odznak, planu ani Miasta Dobra.'}
export function laboratorium(root,{el,przycisk},moduly,otworz){
  const s=el(root,'section','','laboratorium')
  el(s,'h2','Laboratorium')
  el(s,'p','Pokazy, a nie część Twojego treningu. Działają na przykładowych danych.','sub')
  const r=el(s,'div','','wiersz')
  for(const nazwa of moduly)przycisk(r,nazwa,()=>otworz(nazwa))
  return s
}
