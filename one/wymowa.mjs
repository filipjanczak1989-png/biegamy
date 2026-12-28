// Liczby przetwarzamy jako cyfry dziesiętne, bez zaokrąglania dystansu.
const male='zero jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście trzynaście czternaście piętnaście szesnaście siedemnaście osiemnaście dziewiętnaście'.split(' ')
const dzies='- - dwadzieścia trzydzieści czterdzieści pięćdziesiąt sześćdziesiąt siedemdziesiąt osiemdziesiąt dziewięćdziesiąt'.split(' ')
const setki='- sto dwieście trzysta czterysta pięćset sześćset siedemset osiemset dziewięćset'.split(' ')
function forma(n,f){
  return f.split(' ')[n===1?0:n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?1:2]
}
function licz(n,z=false){
  if(n>=1000000)return String(n)
  if(n>=1000){
    const t=Math.floor(n/1000)
    return (t===1?'':licz(t)+' ')+forma(t,'tysiąc tysiące tysięcy')+(n%100?' '+licz(n%100,z):'')
  }
  if(n>=100)return setki[Math.floor(n/100)]+(n%100?' '+licz(n%100,z):'')
  if(n>=20)return dzies[Math.floor(n/10)]+(n%10?' '+licz(n%10,z):'')
  return n===2&&z?'dwie':male[n]
}
const jednostki={
 km:'kilometr kilometry kilometrów kilometra',m:'metr metry metrów metra',
 'km/h':'kilometr kilometry kilometrów kilometra',w:'wat waty watów wata',
 bpm:'uderzenie uderzenia uderzeń uderzenia',rpm:'obrót obroty obrotów obrotu',
 'kroków/min':'krok kroki kroków kroku','krok/min':'krok kroki kroków kroku',
 '°c':'stopień stopnie stopni stopnia','%':'procent procent procent procent',
 min:'minuta minuty minut minuty',s:'sekunda sekundy sekund sekundy',h:'godzina godziny godzin godziny'
}
function miara(n,u){
  const [a,b='']=n.split(/[.,]/),f=jednostki[u],z=['h','min','s'].includes(u)
  if(u==='km'&&b.length>=3&&+b){
    const metry=b.padEnd(3,'0')
    return (+a?miara(a,u)+' i ':'')+miara(String(+metry.slice(0,3))+','+metry.slice(3),'m')
  }
  const pol=/^50*$/.test(b)
  const wart=+b?pol?(+a?(+a===1?(z?'półtorej':'półtora'):licz(+a,z)+' i pół'):'pół'):licz(+a)+' przecinek '+[...b].map(c=>male[c]).join(' '):+a===1&&z?'jedna':licz(+a,z)
  return wart+' '+(+b?f.split(' ')[3]:forma(+a,f))+({'km/h':' na godzinę',bpm:' na minutę',rpm:' na minutę','°c':' Celsjusza'}[u]??(u.includes('/min')?' na minutę':''))
}
function czas(h,m,s){
  const cz=[+h===1?'godzina':+h&&miara(h,'h'),+m&&miara(m,'min'),(+s||(!+h&&!+m))&&miara(s,'s')].filter(Boolean)
  const koniec=cz.pop()
  return cz.length?cz.join(', ')+' i '+koniec:koniec
}
const mies='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ')
const dni={pon:'poniedziałek',wt:'wtorek',śr:'środa',czw:'czwartek',pt:'piątek',sob:'sobota',niedz:'niedziela'}
const skroty={CTL:'ce te el',ATL:'a te el',TSB:'te es be',HRV:'ha er fał',RPE:'er pe e',VO2MAX:'fał o dwa maks',GPS:'gie pe es'}
export function wymowa(t){
  return t.replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)|\x60[^\x60]*\x60|(?:https?:\/\/|www\.|127\.0\.0\.1|localhost)\S*|\b(?:id|sha|token)\s*[:=]\s*\S+|\b[a-f\d-]{16,}\b|<[^>]+>/gi,' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[*_#~]+/g,' ')
    .replace(/\b(\d{4})-(0[1-9]|1[012])-([012]\d|3[01])\b/g,(_,y,m,d)=>+d+' '+mies[m-1]+' '+y)
    .replace(/\b([0-3]?\d)\.(0[1-9]|1[012])\.(\d{4})\b/g,(_,d,m,y)=>+d+' '+mies[m-1]+' '+y)
    .replace(/(?<!\p{L})(pon|wt|śr|czw|pt|sob|niedz)\./giu,(_,d)=>dni[d.toLowerCase()])
    .replace(/\b(\d+):([0-5]\d):([0-5]\d)\b/g,(_,h,m,s)=>czas(h,m,s))
    .replace(/\b(\d+):([0-5]\d)\s*(?:min\s*)?\/km\b/gi,(_,m,s)=>czas('0',m,s)+' na kilometr')
    .replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g,(_,h,m)=>'godzina '+h+' '+(m==='00'?'zero zero':m.startsWith('0')?'zero '+m[1]:m))
    .replace(/\b(\d+)\s*[×x]\s*(?=\d)/gi,(_,n)=>licz(+n)+' razy ')
    .replace(/(?<![\d.,])([+−-]?)(\d+(?:[.,]\d+)?)\s*(km\/h|km|kroków\/min|krok\/min|bpm|rpm|°C|min|m|s|h|W|%)(?!\p{L})/giu,(_,sign,n,u)=> (sign?u==='%'?sign==='+'?'wzrost o ':'spadek o ':sign==='+'?'plus ':'minus ':'')+miara(n,u.toLowerCase()))
    .replace(/\bZ([1-5])\b/g,(_,n)=>'strefa '+licz(+n))
    .replace(/\b(CTL|ATL|TSB|HRV|RPE|VO2max|GPS)\b/gi,s=>skroty[s.toUpperCase()])
    .replace(/\s+/g,' ').trim()
}
