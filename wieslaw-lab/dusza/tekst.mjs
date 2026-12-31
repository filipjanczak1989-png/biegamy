// Wspólne narzędzia tekstowe duszy: sprowadzanie do postaci porównywalnej, słowa znaczące, dopasowanie odmiany, daty po polsku.
const ZNAKI={ą:'a',ć:'c',ę:'e',ł:'l',ń:'n',ó:'o',ś:'s',ź:'z',ż:'z'}
// Zachowuje długość napisu, więc pozycje w postaci płaskiej odpowiadają pozycjom w oryginale.
export const plask=t=>String(t).toLowerCase().replace(/[ąćęłńóśźż]/g,c=>ZNAKI[c])
const PUSTE=new Set(('ale albo bez byl byla bylo byli bym byc bede bedzie cie ciebie cos czy dla dzis dzisiaj jak jakas jakis jako jest jestem jeszcze juz kiedy ktora ktory ktore lub mam mamy masz mnie moge moj moja moje moim mojej mojego moich nad nam nas nie nic niz oraz pan pod prosze przez przy sie sobie soba tak takze tam ten tego tej tez to tobie tutaj tylko twoj twoja tym wiec wiem wiesz wlasnie wtedy wszystko zeby znowu chyba troche bardzo teraz potem pamietasz pamietaj zapamietaj powiedz mowilem mowilam mowil wieslaw wieslawie wiechu czesc hej sluchaj znaczy chodzi fajnie super dobra dobrze okej jasne no nom aha hmm').split(' '))
const ODMIANA={psa:'pies',psie:'pies',psem:'pies',psu:'pies',piesek:'pies',pieska:'pies',meza:'maz',mezem:'maz',mezowi:'maz',dnia:'dzien',dni:'dzien',tygodnia:'tydzien',tygodniu:'tydzien',kotka:'kot',kotki:'kot',kocie:'kot'}
export const slowa=t=>plask(t).split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!PUSTE.has(w)||/^\d+$/.test(w)).map(w=>ODMIANA[w]??w)
// Dwa słowa to ta sama rzecz w innej odmianie, gdy mają długi wspólny początek. Krótkie słowa muszą zgadzać się prawie całe, żeby Bruno nie był Brutusem.
// Ruchome „e”: Darek i Darkiem, kubek i kubka to te same słowa.
const bezE=w=>w.length>=4?w.replace(/^(.{2,})e([bcdfghklmnprstwz])$/,'$1$2'):w
export function pasuje(a,b){
  return zgodne(a,b)||miejscownik(a,b)||miejscownik(b,a)||krotkieImie(a,b)||(bezE(a)!==a||bezE(b)!==b)&&Math.min(a.length,b.length)>=4&&ruchome(a,b)
}
// „O córce”, „o Oldze”, „o siostrze”: w miejscowniku zmienia się spółgłoska przed końcówką.
const WYMIANA=[['ce',/k[aeio]$/],['dze',/g[aeio]$/],['rze',/r[aoy]?$/],['dzie',/d[aoy]?$/],['cie',/t[aoy]?$/],['sze',/ch[aoy]?$/]]
const miejscownik=(a,b)=>WYMIANA.some(([k,r])=>a.endsWith(k)&&r.test(b)&&a.length-k.length>=2&&a.slice(0,-k.length)===b.replace(r,''))
// Ola i Oli, Ewa i Ewie: przy trzech, czterech literach liczy się rdzeń bez samogłoski na końcu.
const rdzen=w=>w.replace(/(?:ie|ia|[aeiouy])$/,''),krotkieImie=(a,b)=>a.length<=4&&b.length<=4&&rdzen(a)!==a&&rdzen(b)!==b&&rdzen(a).length>=2&&rdzen(a)===rdzen(b)
// Porównanie po zdjęciu ruchomego „e”: cały krótszy rdzeń musi się zgadzać, żeby Marek nie był Martą.
function ruchome(a,b){const [k,d]=[bezE(a),bezE(b)].sort((x,y)=>x.length-y.length);return k.length>=4&&d.length-k.length<=3&&d.startsWith(k)}
function zgodne(a,b){
  if(a===b)return true
  if(/\d/.test(a)||/\d/.test(b))return false
  // „Stare radia” to nie „start”: cztery wspólne litery nie wystarczą.
  if(a.startsWith('start')!==b.startsWith('start'))return false
  const [k,d]=a.length<=b.length?[a,b]:[b,a]
  if(d.length-k.length>2)return false
  let i=0
  while(i<k.length&&k[i]===d[i])i++
  return i>=Math.max(3,k.length<=5?k.length-1:k.length-2)
}
export const maSlowo=(lista,s)=>lista.some(x=>pasuje(x,s))
export function podobienstwo(a,b){
  const A=[...new Set(a)],B=[...new Set(b)]
  if(!A.length||!B.length)return 0
  const m=A.filter(x=>maSlowo(B,x)).length
  return m/(A.length+B.length-m)
}
const DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
const czesci=ms=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',weekday:'short'}).formatToParts(ms).map(x=>[x.type,x.value]));return p}
export const dzien=ms=>{const p=czesci(ms);return p.year+'-'+p.month+'-'+p.day}
const numer=ms=>Math.round(Date.parse(dzien(ms)+'T00:00:00Z')/864e5)
export const dniMiedzy=(a,b)=>numer(b)-numer(a)
export const dzienTygodnia=ms=>new Date(dzien(ms)+'T12:00:00Z').getUTCDay()
export const data=ms=>{const p=czesci(ms);return DNI[dzienTygodnia(ms)]+' '+Number(p.day)+' '+MIES[Number(p.month)-1]}
export const godzina=ms=>{const p=czesci(ms);return p.hour+':'+p.minute}
export function kiedy(ms,teraz){
  const d=dniMiedzy(ms,teraz)
  return d<=0?'dziś':d===1?'wczoraj':d===2?'przedwczoraj':d<7?d+' dni temu, '+DNI[dzienTygodnia(ms)]:data(ms)+(d>300?' '+czesci(ms).year:'')
}
const LICZBY={dwa:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7}
const TYG=[['niedziel',0],['poniedzial',1],['wtor',2],['srod',3],['czwart',4],['piat',5],['sobot',6]]
// Dzień, którego dotyczy zapowiedź („jutro”, „w sobotę”, „za trzy dni”). Zwraca liczbę dni od dziś albo null.
export function zaIleDni(k,teraz){
  if(/\bpojutrze\b/.test(k))return 2
  if(/\bjutro\b|\bjutrzejsz/.test(k))return 1
  if(/\bza tydzien\b|\bw przyszlym tygodniu\b/.test(k))return 7
  if(/\bza (dwa|2) tygodnie\b/.test(k))return 14
  const z=k.match(/\bza (\d+|dwa|trzy|cztery|piec|szesc|siedem) dni\b/)
  if(z)return LICZBY[z[1]]??Number(z[1])
  const dzis=dzienTygodnia(teraz)
  if(/\bw (ten |najblizszy |przyszly )?weekend\b/.test(k))return ((6-dzis+7)%7)||7
  for(const [r,n] of TYG)if(new RegExp('\\b(w|we|na) (te |ta |ten |najblizsz\\w+ |przyszl\\w+ )?'+r).test(k))return ((n-dzis+7)%7)||7
  if(/\b(dzis|dzisiaj) (wieczor|po poludniu|w nocy)|\bwieczorem\b/.test(k))return 0
  return null
}
// Dzień z przeszłości, do którego ktoś się odwołuje („wczoraj”, „w poniedziałek”, „tydzień temu”). Zwraca zakres dni wstecz [od,do] albo null.
export function ileDniTemu(k,teraz){
  if(/\bprzedwczoraj\b/.test(k))return [2,2]
  if(/\bwczoraj\b|\bwczorajsz/.test(k))return [1,1]
  if(/\btydzien temu\b|\bw zeszlym tygodniu\b|\bw tamtym tygodniu\b/.test(k))return [5,10]
  if(/\bostatnio\b|\bostatnim razem\b|\bpoprzednio\b|\bniedawno\b|\bostatniej rozmow/.test(k))return [0,6]
  const z=k.match(/\b(\d+|dwa|trzy|cztery|piec|szesc|siedem) dni temu\b/)
  if(z){const n=LICZBY[z[1]]??Number(z[1]);return [n,n]}
  const dzis=dzienTygodnia(teraz)
  for(const [r,n] of TYG)if(new RegExp('\\b(w|we) (zeszl\\w+ |ostatni\\w+ |tamt\\w+ )?'+r).test(k)&&!/\bprzyszl|\bnajblizsz/.test(k)){const d=((dzis-n+7)%7)||7;return [d,d]}
  return null
}
