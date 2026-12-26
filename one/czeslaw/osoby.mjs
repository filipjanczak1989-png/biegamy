// O kim trener mówi, gdy w rozmowie o zespole pada imię: „Jak idzie Eli?”, „Skróć Ani jutrzejszy bieg do 10 km”.
// Imiona się odmieniają, a ludzie piszą bez wielkich liter i bez ogonków. Zasada: lepiej nie rozpoznać, niż pomylić osobę.
// Samo imię wystarcza, gdy w zespole jest jedno. Przy dwóch takich samych Wiesław pyta, o którą chodzi.
// Lista osób pochodzi z odczytu trenera, więc nikogo spoza jego zespołu tu nie ma. O tym, co wolno o niej zobaczyć, rozstrzyga potem serwer.

const plaskie=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
const KONCOWKI=new Set(['','a','e','i','o','u','y','ie','ia','iu','io','ii','ej','iej','ego','iego','emu','iemu','em','iem','im','ym','om','owi','iowi','ow','ami','ach','ze'])
// Imię, które małą literą jest zwykłym słowem: „ani razu”, „3 maja”. Liczy się wtedy dopiero po słowie, które prowadzi do osoby.
const ZWYKLE=new Set(['ani','maja','maju','roza','rozy','lis','lisa','klon','grab','dab','sosna','brzoza','kalina','jawor','olcha','modrzew','wierzba','wilk','sowa','kruk','zajac'])
const PRZED=/^(dla|o|u|od|do|z|ze|przy|nad|co|jak|idzie|poszlo|czuje|skroc|wydluz|przesun|przenies|usun|odwolaj|zamien|daj|zmien|napisz|zapytaj|zapytam|podsumuj|pokaz|czy|kiedy|ile)$/
const MIEKKIE={t:['ci'],d:['dzi'],k:['c'],g:['dz'],r:['rz'],h:['sz']}

// Rdzenie, od których zaczynają się wszystkie formy: Bartek i Bartk(owi), Paweł i Pawł(a), Marta, Mart(y) i Marci(e), Kowalski i Kowalsk(iego).
export function rdzenie(nazwa){
  const n=plaskie(nazwa),l=[]
  if(n.length<2)return l
  if(/ek$/.test(n)&&n.length>3)l.push(n.slice(0,-2)+'k')
  else if(/[^aeiouy]el$/.test(n)&&n.length>4)l.push(n.slice(0,-2)+'l')
  if(/[aeiouy]$/.test(n)){
    const r=n.slice(0,-1)
    l.push(r)
    if(/a$/.test(n))for(const s of MIEKKIE[r.at(-1)]??[])l.push(r.slice(0,-1)+s)
  }else l.push(n)
  return l
}
const forma=(slowo,nazwa)=>slowo===plaskie(nazwa)||rdzenie(nazwa).some(r=>r.length>1&&slowo.startsWith(r)&&KONCOWKI.has(slowo.slice(r.length)))

// Zwraca {osoby, tekst}. osoby: pusta lista, jedna osoba albo kilka o tym samym imieniu. tekst: pytanie bez imienia, gotowe do rozmowy o tej osobie.
// Dwie różne osoby w jednym zdaniu („Porównaj Anię i Bartka”) to pytanie o zespół, więc lista jest pusta i wiele:true.
export function osobaZeZdania(tekst,osoby){
  const slowa=[...String(tekst).matchAll(/\p{L}+/gu)].map(m=>({t:m[0],p:plaskie(m[0]),od:m.index,do:m.index+m[0].length,duza:/^\p{Lu}/u.test(m[0])&&m.index>0||/^\p{Lu}/u.test(m[0])&&!ZWYKLE.has(plaskie(m[0]))}))
  const pewne=(i,sasiad)=>sasiad||slowa[i].duza||!ZWYKLE.has(slowa[i].p)&&slowa[i].p.length>3||i>0&&PRZED.test(slowa[i-1].p)
  const trafienia=[]
  for(const osoba of osoby){
    const [imie,...reszta]=String(osoba.nazwa).split(/\s+/).filter(Boolean),nazwisko=reszta.at(-1)
    if(!imie)continue
    let naj=null
    for(let i=0;i<slowa.length;i++){
      const jest=forma(slowa[i].p,imie),dalej=nazwisko&&slowa[i+1]&&forma(slowa[i+1].p,nazwisko),wstecz=nazwisko&&slowa[i-1]&&forma(slowa[i-1].p,nazwisko)
      if(jest&&dalej)naj={waga:3,od:i,do:i+1}
      else if(jest&&wstecz&&!naj)naj={waga:3,od:i-1,do:i}
      else if(jest&&pewne(i,false)&&!(naj?.waga>=2))naj={waga:2,od:i,do:i}
      else if(!naj&&nazwisko&&forma(slowa[i].p,nazwisko)&&pewne(i,false))naj={waga:1,od:i,do:i}
    }
    if(naj)trafienia.push({osoba,...naj})
  }
  if(!trafienia.length)return {osoby:[],tekst}
  // Pełne imię i nazwisko wygrywa z samym imieniem w tym samym miejscu zdania.
  const mocne=trafienia.filter(x=>!trafienia.some(y=>y!==x&&y.waga>x.waga&&y.od<=x.do&&y.do>=x.od))
  const [a]=mocne
  if(mocne.some(x=>x.od>a.do||x.do<a.od))return {osoby:[],wiele:true,tekst}
  let od=slowa[a.od].od
  const przed=slowa[a.od-1]
  if(przed&&/^(dla|o|u|od|do|z|ze|przy|nad)$/.test(przed.p))od=przed.od
  const zostaje=(tekst.slice(0,od)+tekst.slice(slowa[a.do].do)).replace(/\s+([,.?!])/g,'$1').replace(/\s{2,}/g,' ').replace(/^[\s,]+/,'').trim()
  return {osoby:mocne.map(x=>x.osoba),tekst:zostaje.replace(/^\p{Ll}/u,z=>z.toUpperCase())}
}

// „Jak idzie Eli Kalinie?”, gdy nikogo takiego nie ma w zespole. Tylko zdania, które wprost pytają o człowieka, i tylko słowo wielką literą.
const NIE_LUDZIE=/^(World|Wies[lł]aw\w*|One|Miast\w*|Aren\w*|Studi\w*|Garmin\w*|Strav\w*|Biega\w*|Maraton\w*|Dobr\w*|Nowy\w*|Bo[zż]\w*|Twoj\w*|Ty|Ci|Moj\w*|Pan\w*|Zesp\w*)$/
export const pytaONieznana=tekst=>{
  const m=String(tekst).match(/(?:^|[\s,])(?:[Cc]o (?:tam |słychać |slychac )?u|[Cc]o z|[Cc]o|[Cc]zy|[Jj]ak (?:idzie|posz[lł]o|tam u|tam|radzi sobie|wypad[lł][ao]?|czuje si[eę])|[Kk]iedy (?:startuje|biegnie|ma)|[Ii]le (?:biega|przebieg[lł]a?|ma))\s+(\p{Lu}\p{Ll}{2,})/u)
  return Boolean(m)&&!NIE_LUDZIE.test(m[1])
}

// Dalszy ciąg rozmowy o tej samej osobie: krótkie „A jutro?” albo zaimek. Pytanie o kogokolwiek z zespołu nim nie jest.
export const dalejOTejOsobie=tekst=>{
  const t=plaskie(String(tekst)).replace(/[.?!]+$/,'').trim()
  if(/\b(kto|kogo|komu|kim|ktos|kogos|wszys\w+|zespol\w*|zawodnik\w*|zawodnic\w*|osob\w*)\b/.test(t))return false
  return /^(a|i|no a) /.test(t)&&t.split(/\s+/).length<=6||/\b(jej|jego|jemu|niej|niego|niemu|nim|nia|ona|on|mu|ja)\b/.test(t)&&t.split(/\s+/).length<=14
}
