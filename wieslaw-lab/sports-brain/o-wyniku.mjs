// Pytania o sam wynik: skąd jest, z kiedy są dane, czego nie da się potwierdzić i dlaczego dwa wyniki się różnią.
// Niczego nie liczy. Mówi tylko to, co widać w śladzie obliczenia i w pochodzeniu danych; powód, którego nie widać, nazywa możliwością.
import {dataSlowem} from './mowa-lat.mjs'
import {nakladaja} from '../sports-brain-8/one/sport-science/zasady-wysilku.mjs'
import {plaski} from '../rdzen/tekst.mjs'
const SKAD=/\bskad (ty )?(to |ta liczb\w* |te liczb\w* |te dane |ten wynik |masz |wiesz |wzial\w* |sie wzi\w+ |o tym )+|\bna jakiej podstawie\b|\bjakie jest zrodlo\b|\bz czego to (policzyl\w*|wynika|liczysz)\b/
const KIEDY=/\b(kiedy|z kiedy|jak dawno)\b.{0,30}\b(aktualiz\w*|zaktualiz\w*|odswiez\w*|pobr\w*|te dane|ta informacja)\b|\bczy (to|te dane|dane) (jest|sa)? ?(aktualn\w*|swiez\w*)\b|\bz kiedy (sa|jest|masz)\b/
const CZEGO=/\bczego (nie (mozesz|umiesz|potrafisz) (potwierdzic|sprawdzic)|(tu |tutaj |w tym )?nie wiesz|nie jestes pewien)\b|\bjak (bardzo )?(to )?(jest )?(pewne|dokladne|wiarygodne)\b|\bczy to (jest )?(pewne|dokladne)\b/
const ROZNE=/\bdlaczego\b.{0,60}\b(rozni\w*|inn[ayei]\w*|inaczej|nie zgadza\w*|dwa (rozne )?wyniki|rozne (wyniki|liczby))\b|\bczemu\b.{0,60}\b(rozni\w*|inn[ayei]\w*|inaczej|nie zgadza\w*)\b|\b(przed chwila|wczesniej|poprzednio|przedtem) (mowil\w*|podal\w*|bylo) (co innego|inaczej|inn\w*)\b|\bskad (ta )?roznica\b/
const SPORT=/\b(wynik\w*|liczb\w*|tempo|tempa|dystans\w*|kilometr\w*|km|zegar\w*|dan[ey]\w*|suma|sum[ay]|garmin\w*|strav\w*)\b/
const godzina=t=>new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}).format(t),dzienZ=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(t)
const okres=w=>{const o=w.wejscie?.okres??w.wejscie?.zakres??null;return o?.od&&o?.do?'od '+dataSlowem(o.od)+' do '+dataSlowem(o.do):null}
const nazwa=w=>String(w.funkcja??'obliczenie').replaceAll('_',' ')
const chwila=(meta,d)=>meta?.pobrano?'Dane pobrałem z One '+(dzienZ(meta.pobrano)===d?.dzis?'dziś':dataSlowem(dzienZ(meta.pobrano)))+' o '+godzina(meta.pobrano)+'.':'Nie mam zapisanej godziny pobrania tych danych.'
const ostatniBieg=d=>{const m=(d?.zapisy??[]).reduce((a,z)=>z.dzien>a?z.dzien:a,'');return m?'Najnowszy trening w dzienniku jest z dnia '+dataSlowem(m)+'.':'W dzienniku nie widzę żadnego treningu.'}
export function oWyniku(tekst,{slady=[],poOne=false,odcisk=null,d=null,meta=null}={}){
  const k=plaski(tekst),o=poOne?null:slady.at(-1)??null
  if(ROZNE.test(k)&&(slady.length||SPORT.test(k))){
    const dziennikowe=slady.filter(x=>x.zakres!=='pytanie'),[a,b]=slady.slice(-2)
    if(slady.length>1&&/\b(przed chwila|wczesniej|poprzednio|przedtem|rozn\w*|dwa)\b/.test(k)){
      const oa=okres(a.wynik),ob=okres(b.wynik)
      if(a.zakres==='pytanie'!==(b.zakres==='pytanie'))return 'Bo liczyłem z czego innego: '+(a.zakres==='pytanie'?'pierwszy wynik był z liczb, które podałeś w rozmowie, a drugi z dziennika One.':'pierwszy wynik był z dziennika One, a drugi z liczb, które podałeś w rozmowie.')
      if(oa&&ob&&oa!==ob)return 'Bo to różne okresy: pierwszy wynik był '+oa+', drugi '+ob+'.'
      if(dziennikowe.length>1&&a.odcisk&&b.odcisk&&a.odcisk!==b.odcisk)return 'Bo między pytaniami zmienił się dziennik One: doszedł albo został poprawiony trening. Aktualny jest drugi wynik.'
      if(a.wynik.funkcja!==b.wynik.funkcja)return 'Bo to dwa różne obliczenia: „'+nazwa(a.wynik)+'” i „'+nazwa(b.wynik)+'”. Mierzą co innego, więc nie muszą się zgadzać.'
    }
    const l=d?.zapisy??[],pary=l.flatMap((x,i)=>l.slice(i+1).filter(y=>x.grupa===y.grupa&&Number.isFinite(x.utc)&&Number.isFinite(y.utc)&&nakladaja(x,y)).map(y=>[x,y])).at(0)
    if(pary)return 'Widzę w dzienniku dwa zapisy tego samego czasu z dnia '+dataSlowem(pary[0].dzien)+', z różnych źródeł. Jeden wysiłek zmierzyły dwa urządzenia, a każde mierzy trochę inaczej. Który zostaje, wybierasz w dzienniku One.'
    return 'Tego z zapisów nie potrafię rozstrzygnąć. Najczęściej różni się czas całkowity i czas ruchu, zaokrąglenie dystansu z GPS albo poprawka wpisana ręcznie. One liczy z tego, co stoi w dzienniku.'
  }
  // Poprzednią odpowiedź podało samo One (plan, dziennik, start), a nie kalkulator.
  if(poOne&&CZEGO.test(k))return 'Wiem tyle, ile stoi w planie i dzienniku One. Nie potwierdzę, czy zapis zgadza się z tym, co było naprawdę, ani czy trener nie zmieni planu.'
  if(SKAD.test(k+' ')&&(o||poOne||SPORT.test(k))){
    if(!o)return poOne?'Z planu i dziennika w One. '+chwila(meta,d):'Liczby sportowe biorę z dziennika i planu w One. '+chwila(meta,d)
    if(o.zakres==='pytanie')return 'Policzyłem to z liczb, które sam podałeś w rozmowie. Dziennika do tego nie brałem.'
    const p=okres(o.wynik);return 'Z Twojego dziennika w One'+(p?', okres '+p:'')+'. Policzył to kalkulator One („'+nazwa(o.wynik)+'”), nie ja. '+chwila(meta,d)
  }
  if(KIEDY.test(k)&&(o||poOne||SPORT.test(k)))return o?.zakres==='pytanie'?'Ten wynik jest z liczb, które podałeś w rozmowie, więc nie ma daty aktualizacji.':chwila(meta,d)+' '+ostatniBieg(d)
  if(CZEGO.test(k)&&o){
    const n=(o.wynik.nieWiadomo??o.wynik.braki??[]).map(x=>typeof x==='string'?x:x?.tekst??x?.nazwa).filter(x=>typeof x==='string').slice(0,3)
    return (n.length?'Nie mogę potwierdzić: '+n.join('; ')+'.':'Sam rachunek jest pewny. Nie mogę potwierdzić, czy zapis w dzienniku zgadza się z tym, co naprawdę przebiegłeś.')+' Wiem tyle, ile stoi w '+(o.zakres==='pytanie'?'Twoim pytaniu.':'dzienniku One.')
  }
  return null
}
