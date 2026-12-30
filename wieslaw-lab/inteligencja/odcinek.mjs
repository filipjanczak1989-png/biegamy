// Rozumienie poleceń i pytań o odcinek: dystans, tempo, czas, jednostki, sprostowania i odwołania do poprzedniej wypowiedzi.
// Ten moduł NIE liczy. Rozpoznaje, o co chodzi, i prosi o wynik port obliczeń (kontrakt wieslaw-port-obliczen-v1), który w integracji
// wypełnia One albo Cloud II. Laboratoryjny zastępnik portu to istniejąca arytmetyka jednostek z rdzen/sport.mjs.
import {plaski,czas as zapisCzasu,km as zapisKm} from '../../one/czeslaw/lokalne.mjs'
import {przelicz} from '../rdzen/sport.mjs'
export const KONTRAKT_OBLICZEN='wieslaw-port-obliczen-v1'
export const MILA_M=1609.344
// Zastępnik laboratoryjny. Ta sama postać wyniku obowiązuje port z One albo Cloud II.
export const portLaboratoryjny=Object.freeze({zrodlo:'zastepnik-laboratoryjny',
  czasOdcinka:({metry,tempoS}={})=>przelicz({metry,tempoS})?.czas??null,
  tempoOdcinka:({metry,sekundy}={})=>przelicz({metry,sekundy})?.tempo??null,
  dystans:({sekundy,tempoS}={})=>tempoS>0&&sekundy>0?Math.round(sekundy/tempoS*1000):null,
  tempoNaKm:({tempoNaMile}={})=>tempoNaMile>0?tempoNaMile/(MILA_M/1000):null})
const JEDNOSTKI={zero:0,jeden:1,jedna:1,dwa:2,dwie:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7,osiem:8,dziewiec:9,dziesiec:10,jedenascie:11,dwanascie:12,trzynascie:13,czternascie:14,pietnascie:15,szesnascie:16,siedemnascie:17,osiemnascie:18,dziewietnascie:19}
const DZIESIATKI={dwadziescia:20,trzydziesci:30,czterdziesci:40,piecdziesiat:50}
const SLOWO='(?:'+[...Object.keys(JEDNOSTKI),...Object.keys(DZIESIATKI)].sort((a,b)=>b.length-a.length).join('|')+')\\b'
const SETKI={sto:100,dwiescie:200,trzysta:300,czterysta:400,piecset:500,szescset:600,siedemset:700,osiemset:800,dziewiecset:900,tysiac:1000}
// Liczby wypowiedziane słowami, tak jak oddaje je rozpoznawanie mowy: „czterysta metrów”, „dwa kilometry”, „cztery i pół minuty na kilometr”.
function liczbyMowy(t){
  return t.replace(new RegExp('\\b('+Object.keys(SETKI).join('|')+')(?: ('+Object.keys(DZIESIATKI).join('|')+'))?(?= (?:metr|m\\b|kilometr|km\\b))','g'),(_,a,b)=>String(SETKI[a]+(b?DZIESIATKI[b]:0)))
    .replace(new RegExp('\\b(\\d{1,2}|'+SLOWO+') i pol(?: minuty)?(?= (?:na k|na mil|min)|\\/)','g'),(c,a)=>{const n=/^\d/.test(a)?+a:liczbaSlownie(a);return n==null?c:n+':30'})
    .replace(new RegExp('\\b('+SLOWO+')(?= (?:kilometr|km\\b|metr))','g'),(c,a)=>{const n=liczbaSlownie(a);return n==null?c:String(n)})
}
const liczbaSlownie=s=>{const w=s.trim().split(' ');if(w.join(' ')==='zero zero')return 0;let n=0;for(const x of w){if(x in DZIESIATKI)n+=DZIESIATKI[x];else if(x in JEDNOSTKI)n+=JEDNOSTKI[x];else return null}return n}
const liczba=s=>parseFloat(String(s).replace(',','.'))
const metryZapis=m=>m<1000?Math.round(m)+' m':zapisKm(m),tempoZapis=s=>zapisCzasu(Math.round(s))+'/km'
const NA_KM='(?: ?\\/ ?km| na km| na kilometr| min ?\\/ ?km| minut\\w* na (?:km|kilometr))',NA_MILE='(?: ?\\/ ?mil\\w*| na mile| minut\\w* na mile| min ?\\/ ?mil\\w*)'
const MS='(\\d{1,2})[:.,](\\d\\d)'
function czytaj(t){
  const w={}
  let s=' '+t+' '
  const wez=(wz,f)=>{const m=s.match(wz);if(!m)return false;if(f(m)===false)return false;s=s.replace(m[0],' ');return true}
  // Tempo na milę i na kilometr.
  wez(new RegExp('\\b(\\d{1,2})(?:[:.,](\\d\\d))? ?(?:min\\w*)?'+NA_MILE),m=>{w.tempoNaMile=+m[1]*60+(+m[2]||0)})
  wez(new RegExp('\\b'+MS+NA_KM),m=>{w.tempoS=+m[1]*60+ +m[2]})||
  wez(new RegExp('\\b(\\d{1,2}) (\\d\\d)'+NA_KM),m=>{if(+m[2]>59)return false;w.tempoS=+m[1]*60+ +m[2]})||
  wez(/\btemp\w+ (\d{1,2}) (\d\d)\b(?! ?(?:m\b|metr|km|kilometr))/,m=>{if(+m[2]>59)return false;w.tempoS=+m[1]*60+ +m[2]})||
  wez(/\btemp\w+ (\d)(\d\d)\b(?! ?(?:m\b|metr|km|kilometr))/,m=>{if(+m[2]>59)return false;w.tempoS=+m[1]*60+ +m[2]})||
  wez(new RegExp('\\b(\\d{1,2}) ?min\\w*'+NA_KM.replace('| min ?\\/ ?km','')),m=>{w.tempoS=+m[1]*60})||
  wez(new RegExp('\\b(?:temp\\w+|po|przy)(?: okolo| jakies| rowno)? '+MS+'\\b'),m=>{w.tempoS=+m[1]*60+ +m[2]})||
  wez(new RegExp('\\b(?:temp\\w+|po|przy) ('+SLOWO+') ((?:'+SLOWO+' ?){1,2})(?:'+NA_KM+')?'),m=>{const a=liczbaSlownie(m[1]),b=liczbaSlownie(m[2]);if(a==null||b==null||a<2||a>15||b>59)return false;w.tempoS=a*60+b})
  // Dystans.
  wez(/\b(?:pol ?maraton\w*)\b/,()=>{w.metry=21097.5})||wez(/\bmaraton\w*\b/,()=>{w.metry=42195})||
  wez(/\bpoltora (?:km|kilometra)\b/,()=>{w.metry=1500})||wez(/\bpol (?:km|kilometra)\b/,()=>{w.metry=500})||
  wez(/\b(\d+(?:[.,]\d+)?) ?(?:km|kilometr\w*)\b/,m=>{w.metry=liczba(m[1])*1000})||
  wez(/\b(\d+(?:[.,]\d+)?) ?(?:m|metr\w*)\b/,m=>{w.metry=liczba(m[1])})||
  wez(/\b(\d+(?:[.,]\d+)?) ?(?:mil\w*)\b/,m=>{w.metry=liczba(m[1])*MILA_M})||
  wez(/\b(?:jeden )?kilometr\b/,()=>{w.metry=1000})
  // Czas trwania.
  wez(/\b(\d{1,2}):(\d\d):(\d\d)\b/,m=>{w.sekundy=+m[1]*3600+ +m[2]*60+ +m[3]})||
  wez(/\b(\d+) ?(?:h|godz\w*)(?: (\d+) ?min\w*)?/,m=>{w.sekundy=+m[1]*3600+(+m[2]||0)*60})||
  wez(/\bpoltorej minuty\b/,()=>{w.sekundy=90})||wez(/\bpol minuty\b/,()=>{w.sekundy=30})||wez(/\bpol godziny\b/,()=>{w.sekundy=1800})||wez(/\bpoltorej godziny\b/,()=>{w.sekundy=5400})||wez(/\bkwadrans\b/,()=>{w.sekundy=900})||
  wez(/\b(\d+(?:[.,]\d+)?) ?min\w*(?: (?:i )?(\d+) ?s\w*)?/,m=>{w.sekundy=Math.round(liczba(m[1])*60)+(+m[2]||0)})||
  wez(/\b(\d+) ?(?:s|sek\w*)\b/,m=>{w.sekundy=+m[1]})||
  wez(new RegExp('\\b(?:w|na|przez) '+MS+'\\b'),m=>{w.sekundy=+m[1]*60+ +m[2];w.dwuznaczny=true})
  // Sam zapis m:ss bez słowa obok: tempo albo czas, rozstrzyga kontekst.
  wez(new RegExp('\\b'+MS+'\\b'),m=>{w.gole=+m[1]*60+ +m[2];w.dwuznaczny=true})
  // Tempo podane jedną liczbą albo z niemożliwymi sekundami: nie zgadujemy.
  if(w.tempoS==null&&/\btemp\w+ \d{1,3}\b/.test(s)||/\b\d{1,2}:[6-9]\d\b/.test(t))w.niejasne=true
  w.reszta=s
  return w
}
const WYPELNIACZE=/\b(?:a|i|to|no|nie|ale|jednak|raczej|tylko|przy|po|w|na|ile|czasu|bedzie|wyjdzie|zajmie|temp\w+|metrow|dystans\w*|odcin\w*|sorry|przepraszam|pomylil\w* sie|pomylil\w*|pomylka|mialo byc|chodzilo( mi)? o|zamiast|znaczy|mialem na mysli|mialam na mysli|wtedy|teraz|co)\b/g
const SPROSTOWANIE=/^(?:nie\b|pomyl\w*|sorry|przepraszam|zle\b|mialo byc|jednak|chodzilo|znaczy|mial[ae]m na mysli)/
const POLECENIE=/\b(?:przebiegnij|pobiegnij|biegnij|zrob|zrobmy|lecimy|polec|pobiegnijmy|przebiegnijmy|ustaw|poprowadz)\b/
const PYTANIE=/\bile\b|\bjaki\w*\b|\bjak dlugo\b|\bto ile\b|\bw jakim\b|\bpolicz\w*|\bprzelicz\w*|\bczyli\b|\?/
const PRZESZLOSC=/\b(?:wczoraj|przedwczoraj|ostatni\w*|w (?:tym|zeszlym|poprzednim|ubieglym) (?:tygodniu|miesiacu|roku)|przebiegl[ae]m|zrobil[ae]m|pobiegl[ae]m|rekord\w*|zyciowk\w*|w dzienniku|mam w planie|plan\w*)\b/
const WAZNE_MS=10*60000
export function odcinek(tekst,{rob,zegar,port=portLaboratoryjny}){
  let t=liczbyMowy(plaski(String(tekst)).replace(/[„”"]/g,' ').replace(/\s+/g,' ').trim())
  const poprz=rob.odcinek&&zegar()-rob.odcinek.od<WAZNE_MS?rob.odcinek:null
  // Odpowiedź na pytanie o jednostkę oraz sprostowanie „nie 400, tylko 800”.
  if(poprz?.czeka==='jednostka'){
    const j=t.match(/^(?:\d+ )?(metr\w*|m|kilometr\w*|km)\b/)
    if(j)t=poprz.liczba+' '+j[1]+' w tempie '+zapisCzasu(poprz.tempoS)+'/km'+(/^k/.test(j[1])?' potwierdzam':'')
  }
  const zam=poprz?.metry!=null&&t.match(/^nie (\d+(?:[.,]\d+)?)[, ]+(?:tylko|a|lecz|ale) (\d+(?:[.,]\d+)?)\W*$/)
  if(zam){
    const a=liczba(zam[1]),b=liczba(zam[2])
    if(poprz.metry===a)t='nie, '+b+' metrow';else if(poprz.metry===a*1000)t='nie, '+b+' km'
    else return {odp:{tresc:'Nie wiem, którą liczbę poprawić. Powiedz całość jeszcze raz: dystans i tempo.',zamiar:'przelicz',treningowe:true,dodatki:{}}}
  }
  const c=czytaj(t)
  const maCos=c.metry!=null||c.tempoS!=null||c.sekundy!=null||c.gole!=null||c.tempoNaMile!=null
  if(!maCos||PRZESZLOSC.test(t))return null
  const czysta=!c.reszta.replace(WYPELNIACZE,' ').replace(/[^a-z0-9]/g,''),polecenie=POLECENIE.test(t),pyta=PYTANIE.test(t)
  const odp=(tresc,dane,dodatkowe={})=>{rob.odcinek={...dane,tryb:dodatkowe.tryb??poprz?.tryb??'czas',czeka:dodatkowe.czeka??null,od:zegar()};return {odp:{tresc,zamiar:'przelicz',treningowe:true,dodatki:{dane:{...dane},obliczenie:{kontrakt:KONTRAKT_OBLICZEN,zrodlo:port.zrodlo},...(dodatkowe.cel?{celOdcinka:dodatkowe.cel}:{})}}}}
  const zleTempo=s=>s!=null&&(s<120||s>900),zlyDystans=m=>m!=null&&(m<10||m>500000)
  // Zamiana tempa z mili na kilometr.
  if(c.tempoNaMile!=null&&c.tempoS==null&&c.sekundy==null){
    const s=port.tempoNaKm({tempoNaMile:c.tempoNaMile})
    return s?odp(zapisCzasu(c.tempoNaMile)+' na milę to '+tempoZapis(s)+'.',{tempoS:Math.round(s)},{tryb:'czas'}):null
  }
  // Odwołanie do poprzedniej wypowiedzi albo sprostowanie: sama liczba z jednostką, bez innej treści.
  let d={metry:c.metry??null,tempoS:c.tempoS??null,sekundy:c.sekundy??null},tryb=null
  const pelne=d.metry!=null&&(d.tempoS!=null||d.sekundy!=null)
  if(poprz&&czysta&&!pelne&&t.split(' ').length<=7){
    if(c.gole!=null){if(poprz.czeka==='tempo'||poprz.tryb==='czas'||/\btemp\w+|\bprzy\b|\bpo\b/.test(t))d.tempoS=c.gole;else d.sekundy=c.gole}
    tryb=poprz.czeka==='tempo'?'czas':poprz.tryb
    if(tryb==='czas'){d.metry??=poprz.metry;d.tempoS??=poprz.tempoS;d.sekundy=null}
    else if(tryb==='tempo'){d.metry??=poprz.metry;d.sekundy??=poprz.sekundy;d.tempoS=null}
  }else{
    if(c.gole!=null){if(d.tempoS==null&&d.sekundy==null&&/\btemp\w+\b/.test(t)&&!/\bjaki\w* temp\w+|\bw jakim temp\w+/.test(t))d.tempoS=c.gole;else if(d.sekundy==null)d.sekundy=c.gole}
    // Zdanie musi być o odcinku: polecenie, pytanie o czas lub tempo albo sam zapis liczb.
    if(!(polecenie||pyta||czysta))return null
    if(SPROSTOWANIE.test(t)&&!poprz)return null
  }
  // Polecenie odcinka dłuższego niż 50 km to najpewniej pomylona jednostka: pytanie zamiast wyniku.
  if(d.metry>50000&&d.metry%1000===0&&d.tempoS!=null&&!/\bpotwierdzam\b/.test(t)&&(polecenie||d.metry>=100000)){
    const n=d.metry/1000;rob.odcinek={czeka:'jednostka',liczba:n,tempoS:d.tempoS,tryb:'czas',od:zegar()}
    return {odp:{tresc:n+' kilometrów czy '+n+' metrów? Wolę dopytać, niż policzyć nie to.',zamiar:'przelicz',treningowe:true,dodatki:{}}}
  }
  if(c.niejasne||zleTempo(d.tempoS)||zlyDystans(d.metry))return odp('Nie jestem pewien tych liczb. Podaj dystans i tempo jeszcze raz, na przykład „400 m w tempie 4:30/km”.',{},{tryb:'czas'})
  const przed=SPROSTOWANIE.test(t)&&poprz?'Poprawione. ':''
  if(d.metry!=null&&d.tempoS!=null){
    // Port gospodarza oddaje wartość bez zaokrąglenia. Do zdania i do celu odcinka idą pełne sekundy.
    const surowe=port.czasOdcinka({metry:d.metry,tempoS:d.tempoS});if(surowe==null)return null
    const s=Math.round(surowe)
    const zdanie=metryZapis(d.metry)+' w tempie '+tempoZapis(d.tempoS)+' to '+zapisCzasu(s)+'.'
    return odp(przed+zdanie+(polecenie?' To cel odcinka do Twojej decyzji, w planie niczego nie zmieniam.':''),{metry:d.metry,tempoS:d.tempoS,sekundy:s},{tryb:'czas',cel:polecenie?{metry:d.metry,tempoS:d.tempoS,sekundy:s,zatwierdzony:false}:null})
  }
  if(d.metry!=null&&d.sekundy!=null){
    // Zapis 1:50 przy długim dystansie to godziny i minuty, nie minuty i sekundy.
    if(c.dwuznaczny&&d.sekundy*1000/d.metry<120&&d.sekundy*60*1000/d.metry<=900)d.sekundy*=60
    const s=port.tempoOdcinka({metry:d.metry,sekundy:d.sekundy});if(s==null)return null
    if(zleTempo(s))return odp('Z tych liczb wychodzi tempo '+tempoZapis(s)+', więc chyba coś się nie zgadza. Podaj dystans i czas jeszcze raz.',{},{tryb:'tempo'})
    return odp(przed+metryZapis(d.metry)+' w '+zapisCzasu(d.sekundy)+' to tempo '+tempoZapis(s)+'.',{metry:d.metry,sekundy:d.sekundy,tempoS:Math.round(s)},{tryb:'tempo'})
  }
  if(d.sekundy!=null&&d.tempoS!=null&&(pyta||polecenie)){
    const metry=port.dystans({sekundy:d.sekundy,tempoS:d.tempoS});if(metry==null)return null
    const m=Math.round(metry)
    return odp(przed+zapisCzasu(d.sekundy)+' w tempie '+tempoZapis(d.tempoS)+' to '+metryZapis(m)+'.',{metry:m,sekundy:d.sekundy,tempoS:d.tempoS},{tryb:'czas'})
  }
  // Niepełne polecenie: dopytanie zamiast zgadywania.
  if(polecenie&&d.metry!=null&&!zlyDystans(d.metry)){rob.odcinek={metry:d.metry,tryb:'czas',czeka:'tempo',od:zegar()};return {odp:{tresc:'W jakim tempie ma być te '+metryZapis(d.metry)+'? Podaj na przykład 4:30/km, a policzę czas odcinka.',zamiar:'przelicz',treningowe:true,dodatki:{dane:{metry:d.metry}}}}}
  return null
}
