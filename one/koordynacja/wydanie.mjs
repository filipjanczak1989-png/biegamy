// Które wydanie wolno teraz uruchamiać i oceniać. Jedno miejsce dla Centrum, Janusza i ludzi: REJESTR-WYDAN.json na czubku gałęzi głównego integratora.
//   node one/koordynacja/wydanie.mjs                          wypisuje bieżące wydanie, kandydata i ich odbiór
//   node one/koordynacja/wydanie.mjs sprawdz http://127.0.0.1:8191   kod 0 tylko wtedy, gdy działające One to wydanie bieżące albo wskazany kandydat
// Centrum czyta rejestr z repozytorium, a nie z własnego kodu: git show origin/codex/claudius-master-integration:one/koordynacja/REJESTR-WYDAN.json
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const STANY=['kandydat','dopuszczone','odrzucone','zastąpione']
export function sprawdzRejestr(r){
  const bledy=[],zle=(warunek,opis)=>{if(!warunek)bledy.push(opis)}
  zle(r?.schema===1&&Array.isArray(r.wydania)&&r.wydania.length>0,'nieznany kształt rejestru')
  if(bledy.length)return bledy
  const sha=new Set(),sekwencje=[]
  for(const w of r.wydania){
    const kto=w.wersja??'?'
    zle(/^[a-f0-9]{40}$/.test(w.sha??''),kto+': pełny numer Git ma 40 znaków')
    zle(!sha.has(w.sha),kto+': ten sam numer drugi raz')
    sha.add(w.sha)
    zle(/^\d+\.\d+\.\d+$/.test(w.wersja??'')&&Number.isSafeInteger(w.sekwencja)&&w.sekwencja>0,kto+': wersja i sekwencja')
    zle(STANY.includes(w.stan),kto+': stan spoza listy')
    zle(typeof w.integrator==='string'&&typeof w.galaz==='string',kto+': integrator i gałąź')
    // Dopuszcza ktoś inny niż ten, kto składał. Bez podpisu i dowodu wydanie zostaje kandydatem.
    if(w.stan==='dopuszczone')zle(w.odbior?.wynik==='PASS'&&w.odbior.dowod&&w.odbior.kto&&w.odbior.kto!==w.integrator,kto+': dopuszczenie wymaga niezależnego odbioru z dowodem')
    sekwencje.push(w.sekwencja)
  }
  zle(sekwencje.every((s,i)=>!i||s<sekwencje[i-1]),'wydania stoją od najnowszego, sekwencja maleje')
  zle(sha.has(r.biezace),'bieżące wydanie musi być na liście')
  zle(r.kandydat===null||r.wydania.some(w=>w.sha===r.kandydat&&w.stan==='kandydat'),'kandydat musi być na liście i mieć stan „kandydat”')
  zle(r.wydania.find(w=>w.sha===r.biezace)?.stan!=='odrzucone'||r.wyjatek,'bieżące wydanie po odrzuceniu wymaga opisanego wyjątku')
  return bledy
}
// Porównanie z tym, co naprawdę odpowiada pod adresem. dzialajace: treść /alpha/release albo null.
export function porownaj(r,dzialajace){
  const opis=w=>w?w.wersja+' · '+w.sha.slice(0,8):'brak'
  const biezace=r.wydania.find(w=>w.sha===r.biezace),kandydat=r.wydania.find(w=>w.sha===r.kandydat)??null
  if(!dzialajace?.sha)return {zgodne:false,tekst:'One nie podaje numeru Git. Nie wiadomo, co jest uruchomione.'}
  const w=[biezace,kandydat].find(x=>x?.sha===dzialajace.sha)
  if(w)return w.wersja===dzialajace.version&&w.sekwencja===dzialajace.sequence?{zgodne:true,tekst:(w===kandydat?'Kandydat ':'Bieżące wydanie ')+opis(w)}:{zgodne:false,tekst:'Numer Git się zgadza, a wersja albo sekwencja nie. Manifest został zmieniony.'}
  const znane=r.wydania.find(x=>x.sha===dzialajace.sha)
  return {zgodne:false,tekst:'Uruchomione '+(znane?opis(znane)+' ('+znane.stan+')':dzialajace.version+' · '+dzialajace.sha.slice(0,8)+', spoza rejestru')+'. Bieżące to '+opis(biezace)+(kandydat?', kandydat '+opis(kandydat):'')+'.'}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const r=JSON.parse(readFileSync(new URL('REJESTR-WYDAN.json',import.meta.url),'utf8')),bledy=sprawdzRejestr(r)
  if(bledy.length){console.error(bledy.join('\n'));process.exit(1)}
  if(process.argv[2]==='sprawdz'){
    const w=await fetch(new URL('/alpha/release',process.argv[3]),{signal:AbortSignal.timeout(5000)}).then(x=>x.ok?x.json():null).catch(()=>null),o=porownaj(r,w)
    console.log(o.tekst)
    process.exitCode=o.zgodne?0:1
  }else for(const w of r.wydania)console.log([w.sha===r.biezace?'BIEŻĄCE ':w.sha===r.kandydat?'KANDYDAT':'        ',w.wersja,w.sha.slice(0,8),w.stan,w.odbior?w.odbior.kto+': '+w.odbior.wynik:'bez odbioru'].join(' · '))
}
