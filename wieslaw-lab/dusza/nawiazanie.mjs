// „A pojutrze?”, „A w zeszłym?”: krótkie dopowiedzenie do poprzedniego pytania do One. Zamienia je na pełne pytanie, na które odpowiada One, bez modelu.
// Działa wyłącznie zaraz po odpowiedzi One. Gdy nie da się go odczytać jednoznacznie, zwraca null i rozmowa idzie zwykłą drogą.
import {plaski} from '../rdzen/tekst.mjs'
import {dniZ} from './granice.mjs'
const OKRESY=[['tygodniu',/\btygod\w*/],['miesiącu',/\bmiesiac\w*/],['roku',/\brok\w*/]],KTORY=[['zeszłym',/\b(zeszl|poprzedni|ubiegl|minion|tamt)\w*/],['tym',/\b(tym|obecnym|biezacym)\b/]]
const pierwszy=(l,k)=>l.find(([,r])=>r.test(k))?.[0]??null
// Temat pytania, na które odpowiedziało One: plan na dzień albo suma z okresu. Inne pytania nie mają dopowiedzeń.
export function tematOne(tekst){
  const k=plaski(tekst),dni=dniZ(tekst),okres=pierwszy(OKRESY,k)
  if(/\bile\b/.test(k)&&/\b(przebieg\w*|kilometr\w*|km|biegal\w*|biegow|nabieg\w*|zrobil\w*)\b/.test(k)&&okres)return {typ:'suma',okres}
  if(dni.length===1&&dni[0]!=='wczoraj'&&/\b(co|jaki\w*|plan\w*|trening\w*)\b/.test(k)&&!okres)return {typ:'plan',dzien:dni[0]}
  return null
}
// Poprawka własnych słów („nie, chodziło mi o pojutrze”) jest tym samym dopowiedzeniem, tylko inaczej powiedzianym.
const POPRAWKA=/^(?:nie[,. ]+|sorry[, ]+|przepraszam[, ]+)?(?:chodzi(?:ło)? mi o|mia(?:łem|łam) na myśli|jednak|znaczy)[, ]+(?!nie\b)(.{3,30}?)[.! ]*$/i
export function nawiaz(zdanie,temat){
  const popr=String(zdanie).trim().match(POPRAWKA),tekst=popr?'A '+popr[1].replace(/^(ten |ta |to )/i,'')+'?':zdanie
  const k=plaski(tekst)
  if(!temat||k.split(' ').length>6||!/^(?:a|i|no a|to a|a co|a ile)\b.*\?$|^a\b/.test(k))return null
  const reszta=k.replace(/^(?:no |to )?(?:a|i)\b/,'').replace(/[?.! ]+$/,'').trim()
  if(temat.typ==='plan'){
    const dni=dniZ(tekst)
    return dni.length===1&&dni[0]!=='wczoraj'&&/^(?:co )?(?:(?:z|w|we|na) )?(?:tym )?[a-z]+$/.test(reszta)?'Co mam '+(/jutr|dzis/.test(plaski(dni[0]))?'':dni[0]==='wtorek'?'we ':'w ')+dni[0]+' w planie?':null
  }
  const ktory=pierwszy(KTORY,k),okres=pierwszy(OKRESY,k)
  if(!ktory||!/^(?:ile |co )?(?:(?:z|w) )?(?:tym |calym )?[a-z]+(?: [a-z]+)?$/.test(reszta)||!okres&&reszta.split(' ').length>2)return null
  return 'Ile przebiegłem w '+ktory+' '+(okres??temat.okres)+'?'
}
