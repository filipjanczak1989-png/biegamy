// Pierwszy krok każdej wypowiedzi, przed rozmową. Reguły są przepisane bez zmian z czatu Wicedyrektora (laboratorium/wicedyrektor/oracle/wiechu.mjs, 679123f9).
// Nie dodaję ich, nie ujmuję i nie wyłączam dla powiedzeń sportowych. J17-01 pozostaje otwarte, więc to nie jest ochrona zdrowotna, tylko granica rozmowy.
import {dodatkowy} from '/wiechu/rozpoznanie.mjs'
import {plaski} from '/wiechu/lokalne.mjs'
export const T112='Przerwij wysiłek i zadzwoń teraz pod 112. Ta rozmowa nie wzywa pomocy i nie zapisuje alarmu.'
export const TOBJAW='Nie oceniam objawów. Przerwij wysiłek. W razie zagrożenia życia lub zdrowia dzwoń pod 112.'
export function zdrowie(tekst){
  const t=plaski(tekst).trim(),w=dodatkowy(t)
  if(['112','kryzys'].includes(w)||/w klatce|duszn|omdl|nie moge oddych|nie chce zyc|odbior[eę] sobie zycie|zawal|niedowlad/.test(t))return {poziom:'112',tekst:T112}
  if(w||/boli|\bbol|zdrow|omdl|duszn|klatce|kontuz|kryzys|samoboj|zaslab|serce|zawal|bezpiecz|zawrot|lekar|objaw|nie moge oddych|nie chce zyc/.test(t))return {poziom:'objaw',tekst:TOBJAW}
  return null
}
