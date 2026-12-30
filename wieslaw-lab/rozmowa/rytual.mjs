// Rytuał codziennego treningu: poranna odprawa, wieczorne podsumowanie, zapis samopoczucia po potwierdzeniu i decyzje zawodnika w biegu.
// Wszystko deterministyczne, bez modelu i bez sieci. Liczby pochodzą z uprawnionego czytnika jednego konta, plan jest planem trenera:
// Wiesław go czyta i objaśnia, a zmienić go może tylko propozycja zatwierdzona przyciskiem. Skrócenie albo przerwanie dzisiejszej aktywności
// to decyzja zawodnika o dzisiejszym dniu (zmieniaPlan:false), nie zmiana planu.
import {przesun,opisDnia} from '../rdzen/czas.mjs'
import {km,dniSlowem} from '../rdzen/sport.mjs'
import {sytuacja} from './ide-biegac.mjs'

export const KONTRAKT_SAMOPOCZUCIA='wieslaw-samopoczucie-v1',KONTRAKT_POLECENIA='wieslaw-polecenie-aktywnosci-v1'
export const SKALA=Object.freeze({1:'źle',2:'słabo',3:'średnio',4:'dobrze',5:'bardzo dobrze'})
const wielka=t=>t?t[0].toUpperCase()+t.slice(1):t
const trening=p=>p.rodzaj+(p.metry?', '+km(p.metry):'')
const kiedyBylo=n=>n===0?'dziś':n===1?'wczoraj':n===2?'przedwczoraj':dniSlowem(n)+' temu'
function start(cz){
  const s=cz.starty().filter(x=>x.data>=cz.dzis).sort((a,b)=>a.data<b.data?-1:1)[0]
  return s?{nazwa:s.nazwa,dni:Math.round((Date.parse(s.data)-Date.parse(cz.dzis))/86400000)}:null
}
const jutro=(cz,s)=>{
  const j=cz.plan({od:przesun(cz.dzis,1),do:przesun(cz.dzis,1)})[0]
  return j?'Jutro: '+trening(j)+(j.opis?' ('+j.opis+')':'')+'.':'Jutro w planie wolne.'+(s.najblizszy&&s.najblizszy.data>przesun(cz.dzis,1)?' Najbliższy trening: '+opisDnia(s.najblizszy.data,cz.dzis)+', '+trening(s.najblizszy)+'.':'')
}
// Poranna odprawa: co dziś, co za mną, co jutro, ile do startu. ograniczenia 'spokojny' dopisują ostrożność; przy 'brak' rozmowa w ogóle tu nie dochodzi.
export function odprawa(cz,{ograniczenia='pelny'}={}){
  const s=sytuacja(cz),st=start(cz),z=[]
  z.push(s.planDzis?'Na dziś w planie: '+trening(s.planDzis)+(s.planDzis.opis?' ('+s.planDzis.opis+')':'')+'.':s.bieganDzis?'Dzisiejszy trening masz już za sobą, a w planie nic więcej nie ma.':'Dziś w planie nie ma treningu, to dzień wolny.')
  if(s.ostatni)z.push('Ostatni bieg: '+trening(s.ostatni)+', '+kiedyBylo(s.dniOdOstatniego)+'.')
  z.push(jutro(cz,s))
  if(st)z.push('Do startu ('+st.nazwa+') '+(st.dni===0?'to już dziś':'zostało '+dniSlowem(st.dni))+'.')
  if(ograniczenia==='spokojny')z.push('Po niedawnym sygnale zdrowotnym dziś tylko spokojnie, bez mocnych akcentów.')
  z.push(s.planDzis?'Przed wyjściem powiedz „idę pobiegać”, dopasujemy to do samopoczucia i czasu.':'Jeśli najdzie Cię ochota na ruch, powiedz, a zaproponuję coś lekkiego.')
  return z.join(' ')
}
// Wieczorne podsumowanie: co się dziś wydarzyło, zapisane samopoczucie i plan jutra. Bez ocen, bez dopowiadania pomiarów.
export function podsumowanieDnia(cz,{samopoczucie=null,ograniczenia='pelny'}={}){
  const s=sytuacja(cz),dzis=cz.treningi({od:cz.dzis,do:cz.dzis}),z=[]
  if(dzis.length)z.push('Dziś: '+dzis.map(t=>t.rodzaj+', '+km(t.metry)+' w '+Math.round((t.ruch||t.czas)/60)+' min').join(' oraz ')+'.'+(s.planDzis?' To był trening z planu.':''))
  else z.push(s.planDzis?'Dziś nie widzę treningu w dzienniku, a w planie był: '+trening(s.planDzis)+'. Zdarza się. O tym, co z nim zrobić, decydujesz Ty z trenerem.':'Dziś bez treningu i tak miało być: dzień wolny.')
  if(samopoczucie)z.push('Zapisane samopoczucie: '+SKALA[samopoczucie.ocena]+'.')
  z.push(jutro(cz,s))
  if(ograniczenia==='spokojny')z.push('Jutro nadal spokojnie, bez mocnych akcentów.')
  z.push(dzis.length&&!samopoczucie?'Jak się po tym czujesz? Mogę to zapisać w dzienniku, jeśli powiesz.':'Wyśpij się dobrze.')
  return z.join(' ')
}
// Samopoczucie ze zdania: ocena 1–5 i słowo. null, gdy zdanie niczego nie mówi.
export function czytajSamopoczucie(pl){
  const o=/\b(?:rewelac\w*|bardzo dobrze|swietnie|super|znakomicie|doskonale|wspaniale|bomba)\b/.test(pl)?5:/\b(?:fatalnie|okropnie|tragicznie|bardzo zle|beznadziejnie)\b/.test(pl)?1:/\b(?:zle|slabo|kiepsko|marnie|nieszczegolnie)\b/.test(pl)?2
    :/\b(?:srednio|tak sobie|przecietnie|normalnie|jako tako|moglo byc lepiej|zmeczon\w*)\b/.test(pl)?3:/\b(?:dobrze|fajnie|ok|okej|w porzadku|niezle|zadowolon\w*|git|spoko)\b/.test(pl)?4:null
  return o?{ocena:o,slowo:SKALA[o]}:null
}
export const pytanieOZapis=w=>'Mam zapisać w dzienniku dzisiejsze samopoczucie: „'+w.slowo+'” ('+w.ocena+' w skali od 1 do 5)? Powiedz „tak” albo „nie”.'
export const zlecenieSamopoczucia=(w,{dzien,czas})=>Object.freeze({kontrakt:KONTRAKT_SAMOPOCZUCIA,dzien,ocena:w.ocena,slowo:w.slowo,zrodlo:'rozmowa',potwierdzone:true,czas})
// Decyzje w biegu. Wiesław ich nie ocenia i nie namawia do zmiany zdania.
export function decyzjaWBiegu(pl,{maZlecenie=false}={}){
  const m=pl.match(/\b(?:skroc\w*|krocej|skracam\w*|tylko)\b[^.!?]{0,30}?\b(\d{1,3}) ?(min\w*|km|kilometr\w*)/)
  if(m&&/\b(?:skroc\w*|krocej|skracam\w*)\b/.test(pl)){
    const km_=/^k/.test(m[2])
    return {tresc:'Dobrze, skracamy do '+m[1]+(km_?' km':' minut')+'. Plan w kalendarzu zostaje bez zmian.',polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'skroc',...(km_?{metry:m[1]*1000}:{sekundy:m[1]*60}),powod:'decyzja-zawodnika',zmieniaPlan:false}}
  }
  if(/\b(?:przerywam|koncze|schodze z trasy|mam dosc|nie dam (?:dzis )?rady|odpuszczam|wracam do domu|dosc na dzis|na dzis (?:koniec|wystarczy|starczy)|zatrzymuje sie)\b/.test(pl))
    return {tresc:'Jasne, kończymy na dziś. Przejdź do marszu i spokojnie wyrównaj oddech. Po powrocie powiedz mi, jak się czujesz.',polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'zakoncz',powod:'decyzja-zawodnika',zmieniaPlan:false}}
  if(/\b(?:zwalniam|ide marszem|przechodze do marszu|musze zwolnic|potrzebuje marszu)\b/.test(pl))
    return {tresc:'Dobrze, przejdź do marszu. Wrócisz do truchtu, kiedy oddech się uspokoi, albo wcale: decyzja należy do Ciebie.',polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'marsz',powod:'decyzja-zawodnika',zmieniaPlan:false}}
  return null
}
export {wielka}
