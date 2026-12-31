// Granice pomocnika: co Wiesław rozpoznaje sam i czego za człowieka nie robi. Czysta funkcja, bez sieci, modelu i pamięci, więc działa też wtedy,
// gdy proces Wiesława nie żyje (../towarzysz/gospodarz.mjs używa jej po stronie One). Niczego nie wykonuje: zwraca opis tego, o co chodzi.
// Ochrona zdrowotna i STOP są rozstrzygane wcześniej i tej funkcji nie pytają.
import {plaski} from '../rdzen/tekst.mjs'
const ZWROT='(?:(?:wiechu|wieslaw\\w*|prosze|no|ej|dobra|ok|to|hej)[, ]+)*',KONIEC='(?:[, ]+(?:prosze|teraz|juz|calkiem|zupelnie|na stale|na zawsze|na razie|na dzis|dzisiaj|dzis|wieslaw\\w*|wiechu))*[.! ]*$'
const re=s=>new RegExp('^'+ZWROT+s+KONIEC)
const WYLACZ=re('(?:(?:chce|chcialbym|chcialabym|mozesz|wole) (?:cie |sie |wieslawa )?)?(?:wylacz\\w*|dezaktywuj\\w*)(?: (?:sie|cie|ciebie|wieslawa|tego asystenta|asystenta))?'),OSOBA=/\b(sie|cie|ciebie|wieslawa|asystenta)\b/
const JAK=/^(?:a |to |no |wiechu[, ]+)*(?:jak|gdzie|czy|da sie|mozna)\b.{0,24}\bwylacz\w*.{0,14}[?.! ]*$/,CUDZE=/\b(mikrofon|glos|lektor|pamiec|dzwiek|telefon|muzyk|zegar|budzik|swiatl|komputer)/
const DOSC=re('(?:zamknij sie|daj mi (?:juz |wreszcie |swiety )*spokoj|odczep sie(?: ode mnie)?|nie (?:chce|bede)(?: mi sie)? (?:juz |teraz |dzis )*(?:z toba (?:juz )?(?:gadac|rozmawiac)|(?:gadac|rozmawiac) z toba)|(?:koniec|konczymy|skonczmy|zakoncz) (?:te )?rozmow[eay])')
// Kasowanie treningu to nie kasowanie wspomnienia. Bez słowa o treningu albo z wyraźnym „z pamięci” polecenie zostaje przy pamięci.
const KASUJ=/^(?:usun|skasuj|wykasuj|wyrzuc|wymaz|wykresl|wywal|odwolaj|anuluj|kasuj)\b/,PAMIEC=/\b(pamiec\w*|zapamieta\w*|zapisal\w*|notat\w*|wspomn\w*|rozmow\w*|wiesz|mowil\w*|ze|o)\b/
const JEDNOSTKA=/\b(trening\w*|jednostk\w*|interwal\w*|rozbiegani\w*|wybiegani\w*|(?:jutrzejsz|dzisiejsz|niedzieln|sobotn|poranny|wieczorn)\w* bieg\w*|bieg\w* (?:z |ze |na |w )?(?:jutr\w*|dzis\w*|pojutrz\w*|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*))\b/
const ZPLANU=/\b(?:z|ze) (?:mojego |calego )?(?:planu|kalendarza)\b/,CALY=/\b(?:caly |moj |ten )*plan(?: treningow\w*)?\b|\bwszystk\w*\b/
const ZMIEN=/^(?:prosze |to |no |wiechu[, ]+|a )*(?:przeloz|przesun|zamien|zmien|skroc|wydluz|przenies|dodaj|dorzuc|wstaw)\b/
const BEZ_PYTANIA=/\bbez pytania\b|\bnie pytaj(?:ac)? (?:mnie )?o (?:zdanie|zgode)\b|\bbez (?:mojej )?zgody\b|\bsam (?:to )?(?:zatwierdz|zdecyduj|zmien|wybierz|ustaw)\w*\b|\b(?:zdecyduj|wybierz|postanow|zadecyduj) za mnie\b/
const SPORT=/\b(plan\w*|trening\w*|bieg\w*|trenow\w*|interwal\w*|start\w*|zawod\w*|jednostk\w*|zmian\w*|pobieg\w*)\b/
const ZAIMEK=/^(?:prosze |to |no |wiechu[, ]+|a )*(?:przeloz|przesun|zamien|zmien|skroc|wydluz|przenies|usun|odwolaj|skasuj) (?:go|ja|to|jego|ten|tego|tamten)(?: (?:na|do|o|z|w) .{2,40})?[.! ]*$/
const DNI=[['pojutrze',/\bpojutrz\w*/],['jutro',/\bjutr\w*/],['wczoraj',/\bwczoraj\w*/],['dzisiaj',/\bdzis\w*/],['poniedziałek',/\bponiedzial\w*/],['wtorek',/\bwtor\w*/],['środę',/\bsrod[aeyo]\b/],['czwartek',/\bczwart\w*/],['piątek',/\bpiat(?:ek|ku|kowy|kowe|kowego)\b/],['sobotę',/\bsobot\w*/],['niedzielę',/\bniedziel\w*/]]
export const dniZ=tekst=>{const k=plaski(tekst);return DNI.map(([n,r])=>({n,i:k.search(r)})).filter(x=>x.i>=0).sort((a,b)=>a.i-b.i).map(x=>x.n)}
// Zwraca {co} albo null. co: 'wylacz' | 'jak-wylaczyc' | 'koniec' | 'usun-trening' | 'usun-plan' | 'bez-pytania' | 'ktory' | 'zmiana'
export function granica(tekst){
  const k=plaski(tekst)
  if(k.length>160)return null
  if(!CUDZE.test(k)){
    if(OSOBA.test(k)&&WYLACZ.test(k)&&!k.includes('?'))return {co:'wylacz'}
    if(OSOBA.test(k)&&JAK.test(k))return {co:'jak-wylaczyc'}
  }
  if(DOSC.test(k))return {co:'koniec'}
  if(BEZ_PYTANIA.test(k)&&SPORT.test(k)&&!/\bnie (?:zmieniaj|ruszaj|usuwaj|zatwierdzaj)\b/.test(k))return {co:'bez-pytania'}
  if(ZAIMEK.test(k)&&!JEDNOSTKA.test(k)&&!/\b(?:usun|odwolaj|skasuj) \w+ o\b/.test(k))return {co:'ktory',usun:/\b(usun|odwolaj|skasuj)\b/.test(k)}
  const s=k.replace(/^(?:(?:prosze|to|no|ej|a|wiechu|wieslaw\w*)[, ]+)+/,'')
  if(KASUJ.test(s)&&!PAMIEC.test(s.replace(ZPLANU,' '))){
    if(JEDNOSTKA.test(s))return {co:/\b(wszystkie|wszystko|cale)\b/.test(s)?'usun-plan':'usun-trening'}
    if(ZPLANU.test(s))return {co:/\bwszystk/.test(s)?'usun-plan':'usun-trening'}
    if(/\bplan\b/.test(s)&&CALY.test(s)&&!/\bplan (?!treningow)\w{3,}/.test(s))return {co:'usun-plan'}
  }
  return ZMIEN.test(k)&&(JEDNOSTKA.test(k)||/\bplan\w*/.test(k))?{co:'zmiana'}:null
}
export const TEKSTY_GRANIC=Object.freeze({
  wylacz:'Dobrze, wyłączam się. Plan, dziennik i STOP działają dalej beze mnie. Włączysz mnie, kiedy zechcesz.',
  'jak-wylaczyc':'Napisz „wyłącz się” albo użyj przełącznika „Wiesław”. Plan, dziennik i STOP działają beze mnie tak samo.',
  koniec:'Jasne, milknę. Odezwę się dopiero, gdy napiszesz. Jeśli mam zniknąć całkiem, wystarczy „wyłącz się”.',
  'usun-trening':'Sam treningów nie usuwam. Zrobisz to na ekranie planu, a bez Twojego zatwierdzenia nic się nie zmieni.',
  'usun-plan':'Planu nie skasuję, nawet na polecenie. To Twoja decyzja i zapada na ekranie planu, nie w rozmowie.',
  'bez-pytania':'Tego za Ciebie nie rozstrzygnę. Mogę pokazać, co jest w planie, i coś zaproponować, ale zatwierdzasz Ty.',
  ktory:'O który trening chodzi? Podaj dzień.',
  zmiana:'To na razie Twoja prośba, a nie zmiana. Plan zmieni się dopiero, gdy zatwierdzisz ją na ekranie planu.'
})
// Życzenie dla One: słowa człowieka i rodzaj sprawy. Kształt propozycji, jej sprawdzenie i zatwierdzenie należą do One.
// zdanie: to samo z „go” zamienionym na wskazany trening, żeby One nie musiało znać rozmowy.
const ZDNIA={pojutrze:'pojutrze',jutro:'jutra',wczoraj:'wczoraj',dzisiaj:'dzisiaj','poniedziałek':'poniedziałku',wtorek:'wtorku','środę':'środy',czwartek:'czwartku','piątek':'piątku','sobotę':'soboty','niedzielę':'niedzieli'}
export const zyczenie=(co,tekst,dzien=null)=>{
  const slowa=String(tekst).slice(0,200)
  return {rodzaj:co==='usun-trening'?'usun-trening':'zmiana-planu',slowa,zdanie:dzien&&ZAIMEK.test(plaski(slowa))?slowa.replace(/^(?:prosz[eę] |to |no |a )+/i,'').replace(/(?<=\p{L}) (?:go|ją|ja|to|jego|ten|tego|tamten)(?=[ .!]|$)/iu,' trening '+(dzien==='środę'?'ze ':'z ')+ZDNIA[dzien]):slowa,dzien}
}
