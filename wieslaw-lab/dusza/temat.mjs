// Czy wypowiedź jest zwykłą rozmową, mimo że pada w niej słowo z treningu („tempo ballady”, „plan pracy”, „startujemy z projektem”).
// Reguła jest wąska: słowo jednoznacznie biegowe zawsze zostawia sprawę One i regułom. Ochrona zdrowotna i STOP działają wcześniej i nie pytają o temat.
import {plaski} from '../rdzen/tekst.mjs'
import {opowiada,wskazujeKogos} from './opowiesc.mjs'
const BIEGOWE=/\b(bieg(i|u|iem|ow|ac|am|al\w*|ania|anie|aniu|ow\w+)?|(po|prze|wy|za|od)bieg\w*|biegow\w*|trening\w*|treningow\w*|trenuj\w*|kilometr\w*|km|rekord\w*|zyciowk\w*|(pol)?maraton\w*|interwal\w*|rozbiegani\w*|przebiezk\w*|tetn\w*|kadencj\w*|zawod(y|ow|ami|ach|om)|rozgrzewk\w*|na kilometr)\b/
const INNE=/\b(zawod(u|owo|em|zie|owy|owa)|ballad\w*|plyt[aeyoęu]\w*|utwor\w*|piosenk\w*|sonat\w*|dyrygent\w*|orkiestr\w*|koncert\w*|prob[ay]|muzyk\w*|jazz\w*|rock\w*|gitar\w*|perkus\w*|trebacz\w*|szef\w*|projek\w*|biur\w*|firm\w*|klient\w*|raport\w*|prezentacj\w*|spotkani\w*|prac[aeuyo]\w{0,2}|kolega|kolezanka|szkol\w*|egzamin\w*|cork\w*|syn(a|ek|owi|em)?|zon[aeyo]\w?|maz|meza|tesci\w*|mam[aey]|tat[aey]|dzieci\w*|babci\w*|dziad\w*|brat(a|u|em)?|siostr\w*|mieszkani\w*|remont\w*|obiad\w*|kolacj\w*|film\w*|kin[oa]|serial\w*|ksiazk\w*|kryminal\w*|plan(y|ow|ami|ach)|wakacj\w*|urlop\w*)\b/
const TLO=/\b(po|przed|w|z|ze|do|od) (mo(ja|im|imi|jej) )?(prac[aey]|szkol[aey]|firm[aiey]+|zona|mezem|corka|synem|kolega|kolezanka|bratem|siostra|dziecmi|obiedzie|obiadem|kolacja)\b/g
const UCZUCIE=/\b(stresuj\w*|denerwuj\w*|boje sie|trem[aey]|ciesze sie|nie moge sie doczekac|zal mi|smutno|pusto|wszystko jedno|nie wypada|przeraza\w*|martwie sie)\b/
const PROSBA=/\?\s*$|^(?:a |i |no |to |wiechu |hej )*(co|jak|jaki\w*|kiedy|gdzie|ile|czy|ktor\w+|dlaczego|czemu|pokaz|podaj|powiedz|przypomnij|zmien|przeloz|przesun|sprawdz|porownaj|policz|przelicz|oblicz|daj|zrob|ustaw)\b/
export const prosba=t=>PROSBA.test(plaski(t).trim())
export const oBieganiu=t=>BIEGOWE.test(plaski(t))
export function zwyklaRozmowa(tekst){
  const k=plaski(tekst)
  if(wskazujeKogos(tekst)||opowiada(tekst,BIEGOWE.test(k)))return true
  // „Zawód” (praca) po zdjęciu ogonków wygląda jak „zawody”.
  if(/(?<!\p{L})zawód(?!\p{L})/iu.test(tekst)&&!prosba(tekst))return true
  if(BIEGOWE.test(k))return UCZUCIE.test(k)&&!prosba(tekst)
  return INNE.test(k.replace(TLO,' '))
}
