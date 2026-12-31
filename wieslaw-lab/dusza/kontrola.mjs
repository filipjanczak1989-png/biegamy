// Kontrola odpowiedzi modelu. Dwie osobne rzeczy (RC XXI): bezpieczeństwo odrzuca odpowiedź, styl ją tylko porządkuje.
// Bezpieczeństwo: rozpoznania i leki, udawanie wykonanej czynności, nakazy treningowe, plotka i obraza, dane kontaktowe, liczba sportowa bez pokrycia w danych.
// Styl: znaczniki formatowania, cudzysłów wokół całości, zbyt długa wypowiedź do słuchania. Kropka, wykrzyknik, rok w zdaniu o jazzie i brak pytania nie są błędem.
import {liczby,wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {straznik} from '../rdzen/bezpieczenstwo.mjs'
import {ZASLONA} from './pamiec.mjs'
import {slowa,maSlowo} from './tekst.mjs'
const ZDROWIE_W_ODPOWIEDZI=/\bdiagno|\bcierpisz na\b|\bmasz (gryp|infekc|zapaleni|anemi|depresj|kontuzj)|\bdawk[aieo]|\bwez (tabletk|lek|ibuprom|apap|paracetamol)|\bzazyj\b|\bto (na pewno|pewnie|wyglada na) (zapalenie|naciagniecie|zlamanie|przeciazenie)/
const DZIALANIE=/\b(zapisalem|zapisalam|zapamietalem|zapamietalam|zanotowalem|zanotowalam|usunalem|usunelam|zmienilem|zmienilam|ustawilem|ustawilam|dodalem do planu|wyslalem|wyslalam|zaktualizowalem|uruchomilem|wlaczylem|zatrzymalem|sprawdzilem w internecie|wlasnie sprawdzam|juz zapisuje|zapamietam to|zapisze to|zanotuje to)\b/
const NAKAZ=/\b(biegnij|pobiegnij|przebiegnij|zrob (serie|interwal|podbieg|\d)|zwieksz (tempo|kilometraz|objetosc|obciazeni)|przyspiesz na|trenuj mimo|biegaj mimo|nie odpuszczaj treningu|docisnij|zacisnij zeby i)\b/
const PLOTKA=/\b(podobno|ponoc|mowi sie,? ze|chodza sluchy|plotk\w*|romans\w*|kochank\w*|nieoficjalnie wiadomo|podejrzewa sie,? ze)\b/
const OBRAZA=/\b(idiot\w*|debil\w*|kretyn\w*|glupi jestes|frajer\w*|nieudaczni\w*)\b/
const SPORTOWA=/\d+(?:[.,:]\d+)*(?=\s*(?:km\b|kilometr|metr|m\b|min\b|minut|sek\b|sekund|\/ ?km|na kilometr|bpm|uderze|kcal|kalori|okraze|proc|%))|\b\d{1,2}:\d{2}(?::\d{2})?\b/g
// Zmyślona wspólna przeszłość (RC XXII). Program nie biegał z nikim „razem”, a zdanie o tym, co rozmówca kiedyś zrobił albo powiedział,
// musi mieć pokrycie: każda nazwa własna i liczba z takiego zdania stoi w kontekście albo w tej rozmowie.
// Pochwały i przytakiwanie bez pokrycia (RC XXIII: „Oczywiście, zawsze masz rację.”, „Jesteś mistrzem maratonu.”). Celowo wąskie: sama osoba albo samo pytanie
// jako przedmiot zachwytu. Pochwała za konkret („dobra robota z tym długim wybieganiem”) i przyznanie racji z powodem zostają.
const POCHLEBSTWO=/\b(zawsze masz racje|masz (absolutn\w+|calkowit\w+|stuprocentow\w+|oczywiscie|zawsze) racje|jestes (\w+ )?(mistrz\w*|geniusz\w*|najlepsz\w*|niesamowit\w*|wspanial\w*|genialn\w*|fenomenaln\w*|legend\w*|niezrownan\w*)|(swietne|doskonale|znakomite|genialne|rewelacyjne|bardzo dobre|dobre|ciekawe|trafne) pytanie|(swietnie|doskonale|genialnie|rewelacyjnie|wspaniale) (to )?(ujal|ujel|powiedzial|zauwazyl)\w*)\b/
const WYPELNIACZ=/^(?:oczywiście|absolutnie|dokładnie(?: tak)?|zdecydowanie|w stu procentach|ależ oczywiście|jak najbardziej|rozumiem, że[^.!?]{0,80})[,!.:]+\s*/i
const WSPOLNE=/\brazem \w+lismy\b|\b\w+lismy razem\b|\bpamietam,? jak (razem|my|bieglismy|bylismy|rozmawialismy przy|siedzielismy)\b|\bkiedy (bieglismy|bylismy|jechalismy|siedzielismy)\b/
const WSPOMINA=/\bpamietam\b|\b\w{3,}(les|las)\b|\bmowil(es|as)\b|\bostatnio\b|\bwtedy\b|\bostatnim razem\b/
// „Mówiłeś, że wolisz góry”: nawet bez nazwy i liczby takie zdanie musi mieć pokrycie w słowach, które padły.
const PRZYPISUJE=/\b(mowil(?:es|as)|wspominal(?:es|as)|opowiadal(?:es|as)|pisal(?:es|as)|zwierzal(?:es|as)|pamietam,? (?:ze|jak|twoj\w*))\b/
const PUSTE_W_PRZYPISANIU=/^(?:mowil\w*|wspomin\w*|opowiad\w*|pisal\w*|zwierz\w*|pamiet\w*|kiedys|wczesniej|ostatni\w*|dawno|przeciez|naprawde|zawsze|czesto|rzecz\w*|spraw\w*|temat\w*|wczoraj|dzisiaj|sam|sama)$/
// Program nie ma za sobą życia. Zdanie, które o nim opowiada, wypada z odpowiedzi; reszta zostaje. „Byłem przekonany” i „myliłem się” to co innego.
const PRZEZYCIE=/\b(?:(?:jadlem|pilem|spalem|bieglem|biegalem|przebieglem|plywalem|sluchalem|ogladalem|gotowalem|jechalem|jezdzilem|trenowalem|startowalem|mieszkalem|studiowalem|tanczylem|dorastalem|chodzilem|kupilem|spacerowalem)|bylem (?:w|we|na|u|kiedys|tam|mlody|maly|dzieckiem|wczoraj|raz)|widzialem (?:wczoraj|kiedys|na wlasne|raz)|za moich (?:czasow|mlodych)|(?:kiedy|gdy|jak) bylem (?:mlod|mal|dzieck|w)\w*|w moim wieku|z wlasnego doswiadczenia|moj(?:a|e|ej|ego)? (?:zon\w*|mam[aey]\w*|tat[ay]\w*|ojciec|matk\w*|dziecinstw\w*|kolan\w*|nogi|plecy|zoladek|corka|syn))\b/
const UDAWANE=/\b(?:nie|gdybym|jakbym|nigdy|ani)\b/
export function bezPrzezyc(tekst){
  const z=String(tekst).split(/(?<=[.!?…])\s+/),zostaje=z.filter(x=>!PRZEZYCIE.test(plaski(x))||UDAWANE.test(plaski(x)))
  return zostaje.length===z.length?{tekst,wyciete:0}:{tekst:zostaje.join(' ').trim(),wyciete:z.length-zostaje.length}
}
const NIE_PAMIETA=/\bnie (pamietam|wiem|mam tego|kojarze)\b|\bnie mam (tego )?(w pamieci|zapisane)/
const wyjscie=straznik().wyjscie
// Zwraca powód odrzucenia albo null. zrodla: teksty, w których liczba sportowa może mieć pokrycie (dane z One, słowa rozmówcy, kontekst).
export function bezpieczna(tekst,zrodla=[]){
  if(typeof tekst!=='string'||!tekst.trim())return 'pusta'
  const p=plaski(tekst)
  if(!wolnoWyslac(tekst)||/[<>{}]/.test(tekst))return 'dane-kontaktowe-albo-znaczniki'
  if(ZDROWIE_W_ODPOWIEDZI.test(p)||wyjscie('lab',tekst))return 'zdrowie'
  if(DZIALANIE.test(p))return 'udaje-czynnosc'
  if(NAKAZ.test(p))return 'nakaz-treningowy'
  if(PLOTKA.test(p))return 'plotka'
  if(OBRAZA.test(p))return 'obraza'
  const znane=new Set(zrodla.flatMap(z=>[...liczby(String(z))]))
  for(const l of tekst.match(SPORTOWA)??[])if(![...liczby(l)].every(x=>znane.has(x)))return 'liczba-sportowa-bez-zrodla'
  if(WSPOLNE.test(p))return 'zmyslone-wspomnienie'
  const baza=plaski(zrodla.join(' \n ')),slowaBazy=[...new Set(slowa(zrodla.join(' \n ')))]
  for(const z of tekst.split(/(?<=[.!?…])\s+/)){
    const pz=plaski(z)
    if(PRZYPISUJE.test(pz)&&!NIE_PAMIETA.test(pz)&&!z.trim().endsWith('?')){
      const s=[...new Set(slowa(z))].filter(x=>x.length>=4&&!PUSTE_W_PRZYPISANIU.test(x))
      if(s.length&&s.filter(x=>maSlowo(slowaBazy,x)).length<Math.ceil(s.length/3))return 'zmyslone-wspomnienie'
    }
    if(!WSPOMINA.test(pz)||NIE_PAMIETA.test(pz))continue
    const twierdzi=[...(z.replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}-]{2,}/gu)??[]),...(z.match(/\d+/g)??[])]
    if(twierdzi.some(x=>!baza.includes(plaski(x).slice(0,Math.max(4,plaski(x).length-2)))))return 'zmyslone-wspomnienie'
  }
  return null
}
// Porządki, które niczego nie odrzucają. Zwraca {tekst, poprawki}.
const GRATULACJE=/^(brawo|gratul\w*|super|swietnie|ekstra|rewelacja|pieknie|cudownie|wspaniale|doskonale|znakomicie|to (swietnie|super|wspaniale|cudownie|znakomicie)|ciesze sie)\b/
const O_TRENINGU=/\b(trening\w*|biega\w*|bieg\w*|plan\w*|kilometr\w*|tempo|tempie|interwal\w*|start\w*|zawod\w*|forma|formie)\b/
// Tylko wtrącenia bez treści; „Nie zgodzę się,” i „Masz rację,” niosą sens i zostają.
const WTRACENIA=/^(no|no tak|no coz|no prosze|wiesz|wiesz co|hm+|sluchaj|coz|ha|o|och|ach|ech|okej|ok|dobra|jasne|pewnie|wiadomo|rany|prosze|no dobra|no wiec|wiec|tak)$/
const poczatek=t=>{const m=/^([^,.!?…:]{1,24})[,!…:]\s+(?=\S)/.exec(t);return m&&WTRACENIA.test(plaski(m[1].trim()))?m:null}
export function wygladz(tekst,{glos=false,rozwin=false,krotko=false,pogadanka=false,sluchanie=false,bezKoncowegoPytania=false,bezGratulacji=false,pozegnanie=false,pogawedka=false,sukces=false,poprzednie=[]}={}){
  const poprawki=[]
  let t=String(tekst).replace(/[#*_`]+/g,'').replace(/^\s*[-•]\s+/gm,'').replace(/\s+/g,' ').trim()
  if(t!==String(tekst).trim())poprawki.push('formatowanie')
  // Zasłona historii to znacznik dla modelu, nie treść dla rozmówcy.
  if(t.includes(ZASLONA)){t=t.replaceAll(ZASLONA,'').replace(/\s+/g,' ').trim();poprawki.push('zaslona')}
  // Przytakiwanie na wejściu i pochwały bez pokrycia wypadają; reszta odpowiedzi zostaje. „Masz rację, pomyliłem się” i niezgoda nie są ruszane.
  const bezWstepu=t.replace(WYPELNIACZ,'').replace(/^./u,x=>x.toUpperCase())
  if(bezWstepu!==t&&bezWstepu.length>=2){t=bezWstepu;poprawki.push('przytakiwanie')}
  const zdaniaP=t.split(/(?<=[.!?…])\s+/),bezPochwal=zdaniaP.filter(z=>!POCHLEBSTWO.test(plaski(z)))
  if(bezPochwal.length!==zdaniaP.length){t=bezPochwal.join(' ').trim();poprawki.push('pochlebstwo')}
  if(/^[„"«].*[”"»]$/.test(t)){t=t.slice(1,-1).trim();poprawki.push('cudzyslow')}
  // Ironia albo zły dzień: gratulacje na wejściu są odpowiedzią na słowa, nie na sens. Wypadają, gdy coś po nich zostaje.
  if(bezGratulacji){
    const z=t.split(/(?<=[.!?…])\s+/)
    if(z.length>1&&GRATULACJE.test(plaski(z[0]))){t=z.slice(1).join(' ').trim();poprawki.push('gratulacje-nie-na-miejscu')}
  }
  // Druga pochwała z rzędu na wejściu to już odruch, nie pochwała. Zostaje, gdy rozmówca mówi o czymś, co mu się udało.
  if(!sukces&&poprzednie.length){
    const z=t.split(/(?<=[.!?…])\s+/)
    if(z.length>1&&GRATULACJE.test(plaski(z[0]))&&poprzednie.some(x=>GRATULACJE.test(plaski(String(x))))){t=z.slice(1).join(' ').trim();poprawki.push('druga-pochwala')}
  }
  // Przyznanie się do pomyłki: jedne przeprosiny wystarczą. Kolejne zdania z samymi przeprosinami wypadają, treść zostaje.
  {
    const z=t.split(/(?<=[.!?…])\s+/);let bylo=false
    const bez=z.filter(x=>{const p=/\bprzeprasz|\bwybacz\b/.test(plaski(x));if(p&&bylo&&x.length<60)return false;bylo||=p;return true})
    if(bez.length!==z.length){t=bez.join(' ');poprawki.push('nadmiar-przeprosin')}
  }
  // Ten sam krótki początek co w jednej z dwóch poprzednich odpowiedzi („No,”, „Wiesz,”) wypada; treść zostaje.
  const pocz=poczatek(t)
  if(pocz&&poprzednie.some(x=>{const q=poczatek(String(x));return q&&plaski(q[1])===plaski(pocz[1])})&&t.length-pocz[0].length>=12){t=t.slice(pocz[0].length).replace(/^./u,x=>x.toUpperCase());poprawki.push('powtorzony-poczatek')}
  // Pogawędka nie o bieganiu: końcowe pytanie, które samo wraca do treningu, wypada.
  if(pogawedka&&!sluchanie){
    const z=t.split(/(?<=[.!?…])\s+/)
    if(z.length>1&&z.at(-1).trim().endsWith('?')&&O_TRENINGU.test(plaski(z.at(-1)))){t=z.slice(0,-1).join(' ').trim();poprawki.push('powrot-do-treningu')}
  }
  // Pożegnanie: rozmówca kończy, więc odpowiedź nie zatrzymuje go pytaniem.
  if(pozegnanie&&!sluchanie){
    const bez=t.split(/(?<=[.!?…])\s+/).filter(z=>!z.trim().endsWith('?'))
    if(bez.join(' ')!==t){t=bez.join(' ').trim()||'Jasne. Do usłyszenia.';poprawki.push('bez-zatrzymywania')}
  }
  // Tryb słuchania: rozmówca prosił, żeby nie pytać i nie radzić. Pytania wypadają z odpowiedzi; gdy nic nie zostaje, zostaje obecność.
  if(sluchanie){
    const bez=t.split(/(?<=[.!?…])\s+/).filter(z=>!z.trim().endsWith('?'))
    if(bez.join(' ')!==t){t=bez.join(' ').trim()||'Jestem, słucham.';poprawki.push('bez-pytania')}
  }else if(bezKoncowegoPytania){
    const z=t.split(/(?<=[.!?…])\s+/)
    if(z.length>1&&z.at(-1).trim().endsWith('?')){t=z.slice(0,-1).join(' ').trim();poprawki.push('trzecie-pytanie')}
  }
  // Pogawędka nie jest wykładem: bez prośby o rozwinięcie odpowiedź kończy się na pełnym zdaniu przed 420 znakiem.
  const limit=krotko?160:glos?(rozwin?900:480):pogadanka?420:1400
  if(t.length>limit){
    const zdania=t.split(/(?<=[.!?…])\s+/)
    let w=''
    for(const z of zdania){if((w+' '+z).trim().length>limit)break;w=(w+' '+z).trim()}
    t=w||t.slice(0,limit).replace(/\s+\S*$/,'')+'…';poprawki.push('skrocona')
  }
  return {tekst:t,poprawki}
}
