// Gdzie odbył się trening. Osobny plik bez zależności, bo tej samej zasady używa przeglądarka.
import {zPlanu} from '../rodzaje.mjs'
export function srodowisko(w){
  const s=w.szczegoly??{}
  if(w.zrodlo==='gra'||w.zrodlo==='symulacja'||s.world)return 'world'
  if(w.rodzaj==='Spacer')return 'spacer'
  if(w.grupa!=='bieg')return 'inne'
  // Bieżnia przed zawodami: start na taśmie nie jest wynikiem z zawodów i nie zasila prognoz (zasada rekordów One).
  if(s.teren==='Bieżnia mechaniczna'||s.nawierzchnia==='Taśma'||w.bieznia)return 'bieżnia'
  if(zPlanu(w.rodzaj)==='Start'||s.zawody)return 'zawody'
  if(s.teren==='Stadion')return 'stadion'
  return 'bieg'
}
