// Przegląd odbiorowy: sesja woła każde polecenie, jakie da się znaleźć w źródłach One, tożsamości i Heritage, w kilku kształtach żądania.
// Wzorzec w którejkolwiek odpowiedzi to przeciek. Narzędzie prób, nie część produktu: nic w One go nie importuje.
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {klub} from '../klub.mjs'
import {POLECENIA_CZESLAWA} from '../czeslaw-most.mjs'

const tu=n=>fileURLToPath(new URL('../'+n,import.meta.url))
export function nazwyPolecen(){
  const zbierz=(plik,wynik)=>{
    const z=readFileSync(tu(plik),'utf8')
    // w?.typ to wiadomość z ramki modułu (moduly.mjs), a nie polecenie serwera.
    for(const m of z.matchAll(/(?<!\bw\?\.)typ===?'([a-zA-Z]+)'/g))wynik.add(m[1])
    for(const m of z.matchAll(/case '([a-zA-Z]+)'/g))wynik.add(m[1])
    for(const m of z.matchAll(/\[((?:'[a-zA-Z]+',?\s*)+)\]\.includes\((?:q\.)?typ\)/g))for(const x of m[1].matchAll(/'([a-zA-Z]+)'/g))wynik.add(x[1])
    for(const m of z.matchAll(/\b(?:zawodnik|trener|wlasciciel|pracownik|administrator|klub|recepcja|operator):\[([^\]]+)\]/g))for(const x of m[1].matchAll(/'([a-zA-Z]+)'/g))wynik.add(x[1])
    for(const m of z.matchAll(/\bpolecenia:\{([^}]+)\}/g))for(const x of m[1].split(','))if(/^[a-zA-Z]+(:[a-zA-Z]+)?$/.test(x.trim()))wynik.add(x.trim().split(':')[0])
    // Polecenia Heritage z opisem pól: const pola={mojeDecyzje:['po'],dodajFoto:['id','klucz','jpeg'],...}
    for(const m of z.matchAll(/\bconst pola=\{([^}]+)\}/g))for(const x of m[1].matchAll(/([a-zA-Z]+):\[/g))wynik.add(x[1])
  }
  const one=new Set(),genesis=new Set(),heritage=new Set()
  for(const p of readdirSync(tu('./')).filter(n=>n.endsWith('.mjs')&&!n.endsWith('.test.mjs')&&!/^(widok|proba|mutacje|scenariusz|bramka-mutacji)/.test(n)))zbierz(p,one)
  // Moduły klubu rejestrują polecenia na kilka sposobów zapisu, których czytanie źródeł nie złapie w komplecie.
  // Dlatego ich lista pochodzi z działającego klubu: to ten sam obiekt, z którego serwer wybiera polecenie.
  const uslugi=klub()
  try{for(const n of Object.keys(uslugi.trener))one.add(n)}finally{uslugi.zamknij()}
  // Polecenia Wiesława rejestruje most serwera, poza klubem.
  for(const n of POLECENIA_CZESLAWA)one.add(n)
  zbierz('convergence/tozsamosc.mjs',genesis)
  for(const p of readdirSync(tu('heritage/')).filter(n=>n.endsWith('.mjs')))zbierz('heritage/'+p,heritage)
  // Wzorce łapią też porównania typów (typeof x==='string') i nazwy klas. To nie są polecenia.
  const polecenie=n=>!/^(string|number|object|boolean|function|undefined|bigint|symbol)$/.test(n)&&!/^[A-Z]/.test(n)
  return {one:[...one].filter(polecenie).sort(),genesis:[...genesis].filter(polecenie).sort(),heritage:[...heritage].filter(polecenie).sort()}
}
export const NAZWY=nazwyPolecen()
// Polecenia, które kończą sesję, zmieniają jej rolę albo czekają 25 sekund: wołane w przeglądzie zerwałyby samą próbę.
export const POMIN=new Set(['obserwuj','wyjdz','odwolaj','wyloguj','zmien','demo','kontekst','wejscie','heritage','genesis','zamknijOrganizacje','opusc','usunKonto'])

// Polecenia, które odpowiadają dopiero na własny kształt żądania. Wspólne kształty dostałyby od nich 400, więc przegląd niczego by nie sprawdził.
export const WLASNE_KSZTALTY=Object.freeze({
  telefonBiegu:()=>[{typ:'stan'}],
  trendy:cel=>[{cel,skala:'tydzien'},{cel,skala:'rok'},{skala:'tydzien'}],
  wykonaniaJednostki:cel=>['Spokojny bieg','Bieg ciągły','Interwały'].flatMap(typ=>[{cel,typ},{typ}]),
  kalendarzZespolu:(cel,dzis)=>[{od:dzis,dni:7},{od:dzis,dni:28},{od:'2026-12-14',dni:14}],
  zestawienieZespolu:(cel,dzis)=>[{od:dzis,do:dzis}]
})
// cel: osoba, o którą pyta niepowołana sesja. dodatkowe: własne kształty żądania próby (na przykład numer zajęć).
// pomin: polecenia, których ta sesja nie może wołać w przeglądzie, bo zmieniłyby stan potrzebny dalszej części próby.
export async function przeglad(s,sesja,opis,{wzor,cel,dzis='2026-12-23',dodatkowe=[],pomin=[]}){
  const przecieki=[],kody=new Map(),bez=new Set([...POMIN,...pomin])
  let ile=0,rewizja
  const sprawdz=async(typ,q,etykieta)=>{
    rewizja??=(await s.surowe('kontekst',{},sesja)).j?.rewizja
    let r=await s.surowe(typ,q,sesja,rewizja)
    if(r.s===409){rewizja=(await s.surowe('kontekst',{},sesja)).j?.rewizja;r=await s.surowe(typ,q,sesja,rewizja)}
    ile++
    kody.set(r.s,(kody.get(r.s)??0)+1)
    if(wzor.test(JSON.stringify(r.j??null)))przecieki.push(opis+' · '+etykieta+' → '+r.s)
  }
  const ksztalty=[{cel},{cel,plan:1},{cel,data:dzis},{cel,dzien:dzis},{cel,rodzaj:'tydzien',dzien:dzis},{konto:cel},{zawodnik:cel},{klient:cel},{id:cel},{grafik:true},{},...dodatkowe]
  for(const typ of NAZWY.one.filter(n=>!bez.has(n)))for(const q of [...ksztalty,...(WLASNE_KSZTALTY[typ]?.(cel,dzis)??[])])await sprawdz(typ,q,typ+' '+JSON.stringify(q))
  for(const typ of NAZWY.genesis.filter(n=>!bez.has(n)))
    for(const q of [{typ,cel},{typ,konto:cel},{typ,zawodnik:cel},{typ}])await sprawdz('genesis',q,'genesis '+JSON.stringify(q))
  for(const typ of NAZWY.heritage.filter(n=>!bez.has(n)))
    for(const q of [{typ,id:cel},{typ,konto:cel},{typ},...dodatkowe.map(d=>({typ,...d}))])await sprawdz('heritage',q,'heritage '+JSON.stringify(q))
  // Przegląd nie może się po cichu skończyć na wylogowaniu.
  if((kody.get(401)??0)>=ile/4)przecieki.push(opis+' · przegląd stracił sesję: '+JSON.stringify([...kody]))
  if(kody.has(500))przecieki.push(opis+' · błąd serwera w przeglądzie')
  return {przecieki,ile,kody}
}
