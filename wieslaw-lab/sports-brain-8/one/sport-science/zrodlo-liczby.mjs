// Skąd wolno wziąć liczby do odpowiedzi: z pytania, z dziennika czy znikąd (J17-04, Sports Brain V). Propozycja dla 1.4.7: warunek przed każdą regułą,
// która sięga po ostatni bieg. Nic nie liczy. 'pytanie': tylko liczby z pytania; 'dziennik': wolno czytać dziennik; 'poprzednie': dopowiedzenie do rachunku z tej rozmowy;
// 'niejasne': trzeba dopytać. Zasada: dziennik jest dozwolony tylko wtedy, gdy pytanie o niego prosi. Brak danych w pytaniu nie jest taką prośbą.
import {slowa} from './cechy-doboru.mjs'
export const KONTRAKT_ZRODLA='biegamy-zrodlo-liczby-v1'
const HIPOTEZA=/\b(gdyb\w*|jakbym|jakby|jesli|jezeli|zaloz\w*|zakladaj\w*|zalozenie|powiedzmy|przypusc\w*|hipotetyczn\w*|teoretyczn\w*|przyklad\w*|wyobraz\w*|niech bedzie|\w+(l|la|al|el)bym)\b/
const KTOS=/\b(kole(ga|gi|zank\w*)|ktos|kogos|zona|zony|maz|mezem|syn|corka|brat|siostra|tata|mama|dziadek|babcia|sasiad\w*|znajom\w*|kumpel\w*|kumpl\w*|zawodnik\w*|biegacz\w*|czlowiek|piechur\w*|turyst\w*|dziecko|partner\w*|przyjaciel\w*|przyjaciolk\w*|szef\w*|trenerk?a?|kipchoge\w*|rekordzist\w*|on|ona)\b/
const DZIENNIK=/\b(ostatni\w*|wczoraj\w*|przedwczoraj\w*|dziennik\w*|dzisiejsz\w*|poprzedni\w* (bieg|trening|wybieg|start)\w*|(w|we|z|od) (ostatni\w* |zeszl\w* |miniony? )?(poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piatek|piatku|piatkow\w*|sobot\w*|niedziel\w*)|(poniedzialkow|wtorkow|srodow|czwartkow|piatkow|sobotni|niedzieln|porann|wieczorn|zeszlotygodniow)\w*|dzis (rano|bieg|pobieg|przebieg|zrobil|wysz)\w*|rano|(w|z) (tym|zeszl\w*|ubiegl\w*|minion\w*) (tygodniu|miesiacu|tygodnia)|moj\w* (bieg|trening|wybiegani|start|wynik|rekord|zyciowk|sredni|prob|parkrun|zawod|dych|polmaraton|maraton|interwal)\w*|zrobil(em|am) (dzis|juz)|(po|prze)?bieg(lem|lam)|(wy)?bieg(alem|alam)|truchtal(em|am)|wyszlo mi|mi wyszl\w*|mial(em|am)|zrobil(em|am)|lecial(em|am)|(prze|wy|po)?szed(lem)|szlam|(prze)?jechal(em|am)|maszerowal(em|am)|(prze)?spacerowal(em|am)|pokonal(em|am)|wykrecil(em|am)|nabieg(alem|alam|al\w*)|zapisan\w*|zegarek (pokazal|zapisal|zmierzyl)|na (ostatnich )?zawodach)\b/
const ZLEPIONE=[['dziennik',/wczoraj|ostatni(bieg|trening|ego|m|ej)|przedwczoraj/],['hipoteza',/gdyb(ym|ys|y)|zalozmy|przypuscmy|hipotetycz/]]
const DYSTANS=/_n (i pol )?(k|km|kilometr\w*|kilos\w*|m|metr\w*|mil|mile|mila|mili|okrazen\w*|kolk?\w*)\b(?! na (godz|sek))|\b(pol)?maraton\w*|\bpolowk\w*|\bdych\w*|\bdyszk\w*|\bpiatk(a|e|i)\b(?! wieczor)|\bpietnastk\w*/
const CZAS=/_n (i pol )?(minut\w*|min|sekund\w*|sek|s|godzin\w*|h|godz)\b(?! na (km|kilometr|kilos|mil))|(w|przez|przebieg\w*|w czasie|ciagu) (_czas|(pol(torej)? )?godzin\w*|kwadrans\w*)|\bpol godziny|\bgodzin(e|y)\b(?<!na godzine)|\bkwadrans/
const TEMPO=/_n (kmh|mph)|_n (km|kilometr\w*|mil\w*|metr\w*|m) (na|w ciagu) (godz\w*|sek\w*|minut\w*)|(_czas|_n( _n)?|_n (sekund\w*|sek|s|minut\w*|min)) (na(km|mil\w*)|na (km|kilometr\w*|kilos\w*|mil\w*))|\b(tempo|tempie|tempem|predkosc\w*|po) (\w+ )?(_czas|_n)|_n ms\b/
export function zrodloLiczby(tekst,{poprzednie=null}={}){
  const t=slowa(String(tekst).replace(/m\s*\/\s*s\b/gi,' ms ')).join(' ').replaceAll('_n i pol','_n'),z=t.replaceAll(' ',''),k=[DYSTANS,CZAS,TEMPO].filter(r=>r.test(t)).length,ma=k>0||/_n|_czas/.test(t)
  const hip=HIPOTEZA.test(t)||ZLEPIONE[1][1].test(z),kto=KTOS.test(t),dz=DZIENNIK.test(t)||ZLEPIONE[0][1].test(z)
  if(k>=2)return {zrodlo:'pytanie',powod:'komplet danych w pytaniu'}
  if(hip||kto)return ma?{zrodlo:'pytanie',powod:hip?'hipoteza z liczbą':'cudza liczba'}:poprzednie==='pytanie'?{zrodlo:'poprzednie',powod:'hipoteza do poprzedniego rachunku'}:{zrodlo:'niejasne',powod:'hipoteza bez liczb'}
  if(dz)return {zrodlo:'dziennik',powod:'pytanie o własny zapis'}
  if(ma)return {zrodlo:'pytanie',powod:'liczba w pytaniu'}
  return poprzednie==='pytanie'?{zrodlo:'poprzednie',powod:'dopowiedzenie do rachunku na liczbach z pytania'}:{zrodlo:'niejasne',powod:'brak liczb i brak odwołania do dziennika'}
}
export const wolnoZDziennika=(tekst,o)=>zrodloLiczby(tekst,o).zrodlo==='dziennik'
