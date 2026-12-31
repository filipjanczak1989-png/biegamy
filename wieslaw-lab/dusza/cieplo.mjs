// Zwykła rozmowa bez modelu: kilka zdań na wypadek braku zgody, sieci albo czytnika. Nie udaje, że rozumie więcej, niż rozumie.
// Rozpoznaje rodzaj wypowiedzi (zmęczenie dniem, radość, prośba o pogawędkę), nie jej treść. Zdrowie rozstrzyga ochrona, zanim ktokolwiek tu zajrzy.
import {plaski} from '../rdzen/tekst.mjs'
const RODZAJE=[
  ['ciezko',/\b(ciezki|koszmarny|fatalny|okropny|paskudny|zly|slaby) (dzien|tydzien|poranek|wieczor)\b|\b(mam (wszystkiego |tego |juz )*dosc|wszystko sie sypie|rece opadaja|szlag mnie|padam z nog)\b/],
  ['radosc',/\b(udalo (mi |nam )?sie|zdal[ea]m|dostal[ea]m (awans|prace|nagrode)|wygral[ea]m|super dzien|swietny dzien|dobry dzien|ciesze sie|jestem szczesliw\w*)\b/],
  ['pogadac',/\b(pogadajmy|porozmawiajmy|pogadac|poplotkuj\w*|opowiedz (mi )?cos|nudz[eę] sie|nudzi mi sie)\b/]
]
const ZDANIA={
  ciezko:['Brzmi, jakby ten dzień dał się we znaki. Co poszło nie tak?','Słyszę. Nie musisz teraz nic robić ani niczego nadrabiać. Co było najgorsze?'],
  radosc:['No i pięknie. Opowiedz, jak to było.','Dobra wiadomość! Należy Ci się chwila na to, żeby się nią nacieszyć.'],
  pogadac:['Chętnie posłucham. Rozgadam się dopiero z modelem, a bez niego najlepiej idą mi plan, Twoje biegi i kiepskie żarty.','Jestem. Bez modelu niewiele wiem o świecie, za to żart, plan i Twoje biegi mam pod ręką.']
}
export function cieplo(tekst,kod='brak-zgody',tryby=new Set()){
  const k=plaski(tekst),r=RODZAJE.find(([,w])=>w.test(k))?.[0]
  if(!r||/\bnie (udalo|zdal|dostal|wygral|ciesze)/.test(k))return null
  if(r==='ciezko'&&(tryby.has('sluchanie')||tryby.has('bezpytan')))return 'Słyszę. Jestem, mów dalej.'
  let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0
  return ZDANIA[r][h%ZDANIA[r].length]
}
