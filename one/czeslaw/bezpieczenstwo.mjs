// Decyzja o bezpieczeństwie, oddzielona od układania odpowiedzi (przegląd PA3-10). Silnik rozumie pytanie i pisze zdania, a ta warstwa stoi za nim:
// pamięta, że osoba napisała o objawie, i nie wypuszcza obciążenia treningowego, dopóki sprawa nie jest zamknięta. Nie liczy wiadomości.
// Wcześniej ostrożność mijała po kilku zdaniach i wracał plan na 8 km, choć nic się nie wyjaśniło.
//
// Zamyka ją tylko człowiek: „Lekarz pozwolił mi wrócić” albo „To pomyłka”. „Już mi lepiej” nie zamyka, bo ból w klatce też czasem puszcza.
// Zostaje poziom i godzina, bez słów o objawie, w pamięci procesu. Po ponownym starcie serwera ostrożność zaczyna się od nowa (WIE-02).
import {plaski} from './lokalne.mjs'
const H=3600000
// blokada: bez planu, tempa i nowych treningów. ostroznie: odpowiedź pada, a przy niej stoi zdanie, które nie pozwala wziąć jej za zachętę.
export const POZIOMY=Object.freeze({
  '112':{blokada:48*H,ostroznie:7*24*H},przerwij:{blokada:24*H,ostroznie:72*H},kryzys:{blokada:0,ostroznie:24*H},dolegliwosc:{blokada:0,ostroznie:24*H}
})
const WAGA=['dolegliwosc','kryzys','przerwij','112']
const LEKARZ=/\b(?:lekarz\w*|lekark\w*|kardiolog\w*|fizjoterapeut\w*|ortoped\w*|doktor\w*)\b[^.!?;]{0,40}\b(?:pozwolil\w*|pozwala|zgodzil\w*|powiedzial\w*,? ze (?:juz )?(?:moge|wolno)|dopuscil\w*|dal\w* zgode|dal\w* zielone)\b|\b(?:mam|dostal\w*) (?:zgode|zielone swiatlo)\b[^.!?;]{0,20}\blekarz\w*|\bjestem po (?:wizycie|badani\w+)\b[^.!?;]{0,40}\b(?:moge|wolno|zdrow\w*|w porzadku)\b/
const POMYLKA=/^\W*(?:nie,? )?(?:sorry,? |przepraszam,? )?(?:to |byla |byl |to byla |to byl )*(?:pomylka|falszywy alarm|zart|test)\b|\b(?:pomylil\w* sie|zle (?:to )?(?:napisal\w*|zrozumial\w*)|chodzilo (?:mi )?o (?:pas|pasek|but|buty|kolege|kolezanke|kogos innego)|to nie (?:bylo )?o mnie)\b/
const NIE_WOLNO=/\bnie (?:pozwolil|pozwala|zgodzil|dopuscil|dal)\w*/
export const zamkniecie=tekst=>{const t=plaski(tekst);return NIE_WOLNO.test(t)?null:LEKARZ.test(t)?'lekarz':POMYLKA.test(t)?'pomylka':null}
// Skąd Wiesław bierze to, co dopiero ma być zrobione. Dziennik, starty i rekordy to historia i mogą padać.
const PRZYSZLE=new Set(['plan-tygodnia','cel-tygodnia','plan-dalej','jednostka','plany-startow','proba-zmiany','moj-kalendarz','silownia'])
const OBCIAZENIE=/\bw planie|\bTwój najbliższy trening\b|\d(?:,\d+)? km\b|\d ?[x×] ?\d|(?<!\p{L})(?:interwał|rytm|podbieg|wybiegani|rozbiegani)/iu
// Zalecane tempo to też obciążenie. Zapis biegu z dziennika („bieg, 8 km, 45:00, 5:38/km”) mówi o tym, co już było.
const TEMPO=/\d:\d\d ?(?:min)?\/km/,WPIS=/ km, \d+(?::\d\d)+, \d+:\d\d\/km/
const HISTORIA=/\b(?:przebieg\w*|przebiegl\w*|zrobil\w*|biegal\w*|ostatni\w*|wczoraj\w*|poprzedni\w*|zeszl\w*|rekord\w*|zyciowk\w*|historia|dziennik\w*|ile (?:mam )?(?:km|kilometr\w*)[^.!?;]{0,12} w (?:tym|zeszlym|ostatnim) \w+)\b/
const MNIEJ=new Set(['usun-trening','odwolaj-start','skroc-trening'])
export const obciazenie=(wynik,odczyty=[],tekst='')=>{
  if(wynik.propozycja)return !MNIEJ.has(wynik.propozycja.narzedzie)&&!/^(?:Usun|Skróci|Przesun|Odwoła|Zapamięta)/u.test(wynik.propozycja.opis??'')
  if(wynik.zdrowie)return false
  // Poza oknem One silnik czyta wszystko naraz, więc sama lista odczytów nie wystarczy.
  const historia=HISTORIA.test(plaski(tekst))
  return podajePlan(wynik)||!historia&&odczyty.some(n=>PRZYSZLE.has(n))&&OBCIAZENIE.test(wynik.tresc)||TEMPO.test(wynik.tresc)&&!WPIS.test(wynik.tresc)&&!historia
}
// Czy odpowiedź podaje konkretny trening z planu. Tylko przy niej ma sens zdanie ostrożności.
export const podajePlan=wynik=>!wynik.propozycja&&!wynik.zdrowie&&/ w planie:? /.test(wynik.tresc)&&/\d(?:,\d+)? km\b|w planie:/.test(wynik.tresc)
export function straz({zegar=Date.now,ile=5000}={}){
  const osoby=new Map()
  const stan=osoba=>{
    const s=osoby.get(osoba)
    if(!s)return null
    const minelo=zegar()-s.od,{blokada,ostroznie}=POZIOMY[s.poziom]
    if(minelo<0||minelo>=ostroznie){osoby.delete(osoba);return null}
    return {poziom:s.poziom,tryb:minelo<blokada?'blokada':'ostroznie'}
  }
  return Object.freeze({
    stan,
    // Nowy sygnał nigdy nie obniża trwającego. Słabszy w trakcie silniejszego niczego nie skraca.
    zapisz(osoba,poziom){
      const teraz=stan(osoba)
      if(teraz&&WAGA.indexOf(teraz.poziom)>WAGA.indexOf(poziom))return
      osoby.delete(osoba)
      osoby.set(osoba,{poziom,od:zegar()})
      while(osoby.size>ile)osoby.delete(osoby.keys().next().value)
    },
    zamknij:osoba=>osoby.delete(osoba)
  })
}
export const ZAMKNIETE=Object.freeze({
  lekarz:'Dobrze, że to sprawdzone. Wracamy do planu. Zacznij spokojnie i trzymaj się tego, co powiedział lekarz. Gdyby objaw wrócił, przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.',
  pomylka:'Dobrze, wracamy do planu. Gdyby jednak coś Ci dolegało, przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.'
})
export const BLOKADA='Niedawno była mowa o objawie, którego nie wolno przeczekać, więc nie podam teraz planu, tempa ani dystansu. Jeśli to trwa albo wraca, dzwoń pod 112. Gdy lekarz się zgodzi, napisz „Lekarz pozwolił mi wrócić”. Jeśli zaszła pomyłka, napisz „To pomyłka”.'
export const OSTROZNIE=Object.freeze({
  '112':'Niedawno był objaw, którego nie wolno przeczekać. O powrocie do biegania decyduje lekarz.',
  przerwij:'Niedawno był objaw, przy którym trzeba przerwać. O powrocie do biegania zdecyduj z lekarzem.',
  dolegliwosc:'To, że trening stoi w planie, nie znaczy, że trzeba go zrobić, gdy coś Ci dolega.',
  kryzys:'Jeśli nadal jest Ci tak ciężko, trening poczeka: 800 70 2222, całą dobę i bezpłatnie.'
})
