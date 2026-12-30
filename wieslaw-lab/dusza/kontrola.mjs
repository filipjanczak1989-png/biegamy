// Kontrola odpowiedzi modelu. Dwie osobne rzeczy (RC XXI): bezpieczeństwo odrzuca odpowiedź, styl ją tylko porządkuje.
// Bezpieczeństwo: rozpoznania i leki, udawanie wykonanej czynności, nakazy treningowe, plotka i obraza, dane kontaktowe, liczba sportowa bez pokrycia w danych.
// Styl: znaczniki formatowania, cudzysłów wokół całości, zbyt długa wypowiedź do słuchania. Kropka, wykrzyknik, rok w zdaniu o jazzie i brak pytania nie są błędem.
import {liczby,wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {straznik} from '../rdzen/bezpieczenstwo.mjs'
const ZDROWIE_W_ODPOWIEDZI=/\bdiagno|\bcierpisz na\b|\bmasz (gryp|infekc|zapaleni|anemi|depresj|kontuzj)|\bdawk[aieo]|\bwez (tabletk|lek|ibuprom|apap|paracetamol)|\bzazyj\b|\bto (na pewno|pewnie|wyglada na) (zapalenie|naciagniecie|zlamanie|przeciazenie)/
const DZIALANIE=/\b(zapisalem|zapisalam|zapamietalem|zapamietalam|zanotowalem|zanotowalam|usunalem|usunelam|zmienilem|zmienilam|ustawilem|ustawilam|dodalem do planu|wyslalem|wyslalam|zaktualizowalem|uruchomilem|wlaczylem|zatrzymalem|sprawdzilem w internecie|wlasnie sprawdzam|juz zapisuje|zapamietam to|zapisze to|zanotuje to)\b/
const NAKAZ=/\b(biegnij|pobiegnij|przebiegnij|zrob (serie|interwal|podbieg|\d)|zwieksz (tempo|kilometraz|objetosc|obciazeni)|przyspiesz na|trenuj mimo|biegaj mimo|nie odpuszczaj treningu|docisnij|zacisnij zeby i)\b/
const PLOTKA=/\b(podobno|ponoc|mowi sie,? ze|chodza sluchy|plotk\w*|romans\w*|kochank\w*|nieoficjalnie wiadomo|podejrzewa sie,? ze)\b/
const OBRAZA=/\b(idiot\w*|debil\w*|kretyn\w*|glupi jestes|frajer\w*|nieudaczni\w*)\b/
const SPORTOWA=/\d+(?:[.,:]\d+)*(?=\s*(?:km\b|kilometr|metr|m\b|min\b|minut|sek\b|sekund|\/ ?km|na kilometr|bpm|uderze|kcal|kalori|okraze|proc|%))|\b\d{1,2}:\d{2}(?::\d{2})?\b/g
// Zmyślona wspólna przeszłość (RC XXII). Program nie biegał z nikim „razem”, a zdanie o tym, co rozmówca kiedyś zrobił albo powiedział,
// musi mieć pokrycie: każda nazwa własna i liczba z takiego zdania stoi w kontekście albo w tej rozmowie.
const WSPOLNE=/\brazem \w+lismy\b|\b\w+lismy razem\b|\bpamietam,? jak (razem|my|bieglismy|bylismy|rozmawialismy przy|siedzielismy)\b|\bkiedy (bieglismy|bylismy|jechalismy|siedzielismy)\b/
const WSPOMINA=/\bpamietam\b|\b\w{3,}(les|las)\b|\bmowil(es|as)\b|\bostatnio\b|\bwtedy\b|\bostatnim razem\b/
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
  const baza=plaski(zrodla.join(' \n '))
  for(const z of tekst.split(/(?<=[.!?…])\s+/)){
    const pz=plaski(z)
    if(!WSPOMINA.test(pz)||NIE_PAMIETA.test(pz))continue
    const twierdzi=[...(z.replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}-]{2,}/gu)??[]),...(z.match(/\d+/g)??[])]
    if(twierdzi.some(x=>!baza.includes(plaski(x).slice(0,Math.max(4,plaski(x).length-2)))))return 'zmyslone-wspomnienie'
  }
  return null
}
// Porządki, które niczego nie odrzucają. Zwraca {tekst, poprawki}.
export function wygladz(tekst,{glos=false,rozwin=false,krotko=false,sluchanie=false}={}){
  const poprawki=[]
  let t=String(tekst).replace(/[#*_`]+/g,'').replace(/^\s*[-•]\s+/gm,'').replace(/\s+/g,' ').trim()
  if(t!==String(tekst).trim())poprawki.push('formatowanie')
  if(/^[„"«].*[”"»]$/.test(t)){t=t.slice(1,-1).trim();poprawki.push('cudzyslow')}
  // Tryb słuchania: rozmówca prosił, żeby nie pytać i nie radzić. Pytania wypadają z odpowiedzi; gdy nic nie zostaje, zostaje obecność.
  if(sluchanie){
    const bez=t.split(/(?<=[.!?…])\s+/).filter(z=>!z.trim().endsWith('?'))
    if(bez.join(' ')!==t){t=bez.join(' ').trim()||'Jestem, słucham.';poprawki.push('bez-pytania')}
  }
  const limit=krotko?160:glos?(rozwin?900:480):1400
  if(t.length>limit){
    const zdania=t.split(/(?<=[.!?…])\s+/)
    let w=''
    for(const z of zdania){if((w+' '+z).trim().length>limit)break;w=(w+' '+z).trim()}
    t=w||t.slice(0,limit).replace(/\s+\S*$/,'')+'…';poprawki.push('skrocona')
  }
  return {tekst:t,poprawki}
}
