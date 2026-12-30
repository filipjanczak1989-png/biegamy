// Narzędzia tekstowe rozumienia: spłaszczenie, literówki, skróty i mowa potoczna. Bez sieci i bez modelu.
import {plaski as plaskiOne} from '../../one/czeslaw/lokalne.mjs'

export const plaski=t=>plaskiOne(String(t)).replace(/[^a-z0-9:.,?!%+\/ -]+/g,' ').replace(/\s+/g,' ').trim()

// Odległość Damerau-Levenshteina z przerwaniem po przekroczeniu progu.
export function odleglosc(a,b,max=2){
  if(Math.abs(a.length-b.length)>max)return max+1
  const d=Array.from({length:a.length+1},(_,i)=>[i])
  for(let j=1;j<=b.length;j++)d[0][j]=j
  for(let i=1;i<=a.length;i++){
    let min=Infinity
    for(let j=1;j<=b.length;j++){
      const k=a[i-1]===b[j-1]?0:1
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+k)
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
      min=Math.min(min,d[i][j])
    }
    if(min>max)return max+1
  }
  return d[a.length][b.length]
}

// Skróty i potoczne nazwy sprowadzone do słów, które znają reguły. Klucz i wartość bez polskich znaków.
export const SKROTY=Object.freeze({
  wb:'wybieganie',wb1:'wybieganie',wb2:'wybieganie',bc:'bieg ciagly',bc1:'bieg ciagly',bc2:'bieg ciagly',bnp:'bieg z narastajaca predkoscia',
  hm:'polmaraton',polowka:'polmaraton',polowke:'polmaraton',polowki:'polmaraton',maratonik:'maraton',krolewski:'maraton',
  dycha:'10 km',dyche:'10 km',dychy:'10 km',dysze:'10 km',dyszka:'10 km',dyszke:'10 km',piatka:'5 km',piatke:'5 km',piatki:'5 km',piateczka:'5 km',piateczke:'5 km',
  zyciowka:'rekord',zyciowke:'rekord',zyciowki:'rekord',pb:'rekord',pr:'rekord',rekordzik:'rekord',
  tyg:'tydzien',tygodniowka:'tydzien',mies:'miesiac',msc:'miesiac',
  dzisiej:'dzis',dzisiaj:'dzis',dzisiejszy:'dzis',dzisiejsze:'dzis',dzisiejszego:'dzis',wczorajszy:'wczoraj',wczorajsze:'wczoraj',wczorajszego:'wczoraj',jutrzejszy:'jutro',jutrzejsze:'jutro',jutrzejszego:'jutro',
  trening:'trening',trenio:'trening',trenia:'trening',treningu:'trening',bieganko:'bieg',bieganie:'bieg',biegnac:'bieg',
  kilosy:'km',kilosow:'km',kilometry:'km',kilometrow:'km',kilometr:'km',kilometra:'km',kaemy:'km',kaemow:'km',kaemu:'km',kilos:'km',
  interwalki:'interwaly',interwalow:'interwaly',interwal:'interwaly',tempowka:'bieg tempowy',tempowke:'bieg tempowy',
  zawody:'start',zawodow:'start',zawodach:'start',wyscig:'start',wyscigu:'start',starcik:'start',
  nmg:'nie mam pojecia',nwm:'nie wiem',dzieks:'dzieki',dzk:'dzieki',thx:'dzieki',pzdr:'pozdrawiam',siema:'czesc',siemka:'czesc',elo:'czesc',hejka:'czesc',hej:'czesc',witam:'czesc',
  wiesiek:'wieslaw',wiesiu:'wieslaw',wiesio:'wieslaw',wieslawie:'wieslaw',wiesku:'wieslaw',trenerze:'wieslaw',treneiro:'wieslaw'
})

// Słownik rdzeni, do których wolno poprawić literówkę. Tylko słowa, od których zależy znaczenie.
export const SLOWNIK=Object.freeze(['dzis','dzisiaj','wczoraj','przedwczoraj','jutro','pojutrze','tydzien','tygodniu','tygodnia','miesiac','miesiacu','miesiaca','trening','treningi','treningow','plan','planie','planu',
  'tempo','tempie','tempa','rekord','rekordy','start','startu','maraton','polmaraton','wybieganie','interwaly','rozgrzewka','przebieglem','przebieglam','biegalem','biegalam','pobieglem','pobieglam',
  'poniedzialek','wtorek','sroda','srode','czwartek','piatek','sobota','sobote','niedziela','niedziele','ostatni','ostatnio','ostatnie','poprzedni','zeszly','zeszlym','ubiegly',
  'ile','jakie','kiedy','zapomnij','pamietasz','krocej','dluzej','zartuj','zart','dowcip','dzieki','czesc','przesun','dodaj','skroc','wydluz','usun','zmien','podsumuj','podsumowanie','porownaj',
  'kilometrow','dystans','srednie','srednio','wieslaw','zawody','sumie','razem','lacznie'])
const ZESTAW=new Set(SLOWNIK)

// Poprawia tylko wtedy, gdy kandydat jest jeden. Lepiej nie zrozumieć, niż zrozumieć coś innego.
export function poprawLiterowki(t){
  return t.split(' ').map(s=>{
    if(s.length<4||ZESTAW.has(s)||/\d/.test(s)||Object.hasOwn(SKROTY,s))return s
    const max=s.length>=9?2:1
    let naj=null,ile=0,odl=max+1
    for(const w of SLOWNIK){
      const o=odleglosc(s,w,max)
      if(o<odl){naj=w;odl=o;ile=1}else if(o===odl&&o<=max)ile++
    }
    if(!naj||ile!==1||odl>max||naj[0]!==s[0])return s
    // Różnica na samym końcu słowa to odmiana („jutra”, „jaki”), a nie literówka.
    let wsp=0
    while(wsp<s.length&&wsp<naj.length&&s[wsp]===naj[wsp])wsp++
    return wsp>=Math.min(s.length,naj.length)-1?s:naj
  }).join(' ')
}

const WYPELNIACZE=/\b(?:no|ej|sluchaj|slysz|wiesz co|w sumie|tak w ogole|wlasciwie|prosze|plis|pls|kurde|kurcze|dobra(?! robota)|ok|okej|oki|hmm+|yyy+|eee+|znaczy sie|tak jakby|generalnie|powiedz mi|powiedz|mozesz mi powiedziec|chcialbym wiedziec|chcialabym wiedziec|mam pytanie|pytanko)\b[, ]*/g

// Zdanie kanoniczne: płaskie, bez wypełniaczy, ze skrótami rozwiniętymi i poprawionymi literówkami.
export function kanon(tekst){
  let t=plaski(tekst).replace(/(\d)\s*(?:k|km)\b/g,'$1 km').replace(/(\d)\s*m\b/g,'$1 m').replace(/\?+/g,' ? ').replace(/[!.,]+(?!\d)|(?<!\d)[!.,]+/g,' ').replace(/\s+/g,' ').trim()
  t=t.split(' ').map(s=>Object.hasOwn(SKROTY,s)?SKROTY[s]:s).join(' ')
  t=poprawLiterowki(t).split(' ').map(s=>Object.hasOwn(SKROTY,s)?SKROTY[s]:s).join(' ')
  return t.replace(WYPELNIACZE,' ').replace(/\bwieslaw\b/g,' ').replace(/\s+/g,' ').trim()
}

// Prosty, stabilny skrót napisu do kluczy pamięci podręcznej (FNV-1a, 52 bity z dwóch przebiegów).
export function skrot(napis){
  let a=0x811c9dc5,b=0x01000193
  for(let i=0;i<napis.length;i++){const c=napis.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b+c,0x85ebca6b)>>>0;b^=b>>>13}
  return a.toString(36)+b.toString(36)
}

// Generator losowy z ziarnem: te same wejścia dają tę samą rozmowę i ten sam bieg.
export function los(ziarno=1){
  let s=ziarno>>>0
  return ()=>{s=s+0x6d2b79f5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
