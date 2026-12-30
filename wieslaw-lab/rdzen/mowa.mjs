// Przygotowanie wypowiedzi głosowej. Liczby, daty, tempo i jednostki zamienia na słowa wymowa.mjs z One, jedyne takie miejsce w produkcie
// (KONTRAKT-GLOSU.md). Ta warstwa nie pisze drugiego normalizatora: uzupełnia zapis, którego wymowa.mjs dziś nie rozpoznaje
// (lista w dokumenty/PROBLEMY.md, do przeniesienia do wymowa.mjs przez właściciela), tnie tekst na frazy i pilnuje długości w biegu.
import {wymowa,licz,porzadkowy} from '../../one/wymowa.mjs'
import {MIESIACA} from './czas.mjs'

const MIEJSCOWNIK={1:'kilometrze'}
// Uzupełnienia przed wymowa.mjs. Każde ma test w egzamin/mowa.test.mjs.
export function uzupelnij(t){
  return String(t)
    // „30.12” bez roku w kontekście daty: dziś czytane jako ułamek.
    .replace(/(?<![\d.,:])(\b(?:dnia|z dnia|do|od|na|w dniu|termin|data|start)\s+)?(\d{1,2})\.(\d{2})(?![\d.,:]|\s*(?:km|m|s|min|h|kg|%)\b)/gi,(c,przed,d,m)=>+m>=1&&+m<=12&&+d>=1&&+d<=31&&przed?przed+d+' '+MIESIACA[+m-1]:c)
    // „po 1 km” to „po kilometrze”, nie „po jeden kilometr”.
    .replace(/\b([Pp])o 1 km\b/g,'$1o kilometrze')
    .replace(/\b([Cc])o 1 km\b/g,'$1o kilometr')
    // Zapis tempa z apostrofami: 5'30" na kilometr.
    .replace(/\b(\d{1,2})['′](\d{2})["″]?(?:\s*\/\s*km)?/g,'$1:$2/km')
    // Skróty, które wymowa czyta literami.
    .replace(/\b(\d{1,2})\. (kilometr|km|powtórzenie|odcinek|okrążenie)\b/g,(c,n,r)=>(r==='powtórzenie'||r==='okrążenie'?porzadkowy(+n).replace(/(?:y|i)$/,m=>m==='i'?'ie':'e'):porzadkowy(+n))+' '+(r==='km'?'kilometr':r))
    .replace(/\b(\d+) bpm\b/gi,(c,n)=>n+' '+(+n%10>=2&&+n%10<=4&&!(+n%100>=12&&+n%100<=14)?'uderzenia':+n===1?'uderzenie':'uderzeń')+' na minutę')
    .replace(/\bHR\b/g,'tętno').replace(/\bbpm\b/gi,'uderzeń na minutę').replace(/\bśr\./g,'średnio').replace(/\bmin\/km\b/g,'/km').replace(/(\d:\d\d)\s+\/km/g,'$1/km')
    .replace(/\s+—\s+|\s+–\s+/g,', ')
    // Rok w zdaniu z rozmowy ogólnej: „w 1834 roku” czytane jako „w roku tysiąc osiemset trzydzieści cztery”.
    .replace(/\b(1[0-9]{3}|20[0-9]{2}) (roku|r\.)(?=[\s,.;]|$)/g,(c,r)=>'roku '+licz(+r))
}
// Liczba całkowita, której wymowa.mjs nie rozwinęła (zdarza się w odpowiedziach modelu), jest czytana słowami: do syntezatora nie idzie żadna cyfra.
export const doMowy=tekst=>wymowa(uzupelnij(tekst)).replace(/\d+/g,n=>n.length<=9?licz(+n):n.split('').map(c=>licz(+c)).join(' ')).replace(/\s+/g,' ').trim()

export const GRANICE_MOWY=Object.freeze({wBiegu:140,fraza:220})
// Tnie na frazy do syntezy: po zdaniach, a zbyt długie zdania po przecinkach. W biegu zostaje tylko to, co mieści się w limicie.
export function frazy(tekst,{wBiegu=false}={}){
  const zdania=tekst.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g)?.map(z=>z.trim()).filter(Boolean)??[]
  const wynik=[]
  for(const z of zdania){
    if(z.length<=GRANICE_MOWY.fraza){wynik.push(z);continue}
    let b=''
    for(const cz of z.split(/(?<=,)\s+/)){if((b+' '+cz).trim().length>GRANICE_MOWY.fraza&&b){wynik.push(b);b=cz}else b=(b+' '+cz).trim()}
    if(b)wynik.push(b)
  }
  if(!wBiegu)return wynik
  const krotko=[]
  let ile=0
  for(const f of wynik){if(ile+f.length>GRANICE_MOWY.wBiegu&&krotko.length)break;krotko.push(f);ile+=f.length+1}
  return krotko
}
// Gotowa wypowiedź dla warstwy głosu: frazy z tekstem do pokazania i tekstem do wymówienia.
export const wypowiedzGlosowa=(tekst,opcje={})=>frazy(tekst,opcje).map(f=>({tekst:f,mowa:doMowy(f)}))
export {licz,porzadkowy}
