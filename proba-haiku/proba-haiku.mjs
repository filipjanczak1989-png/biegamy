// Próba Claude Haiku na zdaniach testowych. Narzędzie uruchamiane ręcznie. Leży poza katalogiem one/ i na osobnej gałęzi, bo w aplikacji nie wolno trzymać adresu dostawcy modelu. Decyzja Dyrektora z 30.12.2026.
// node proba-haiku/proba-haiku.mjs [plik zdań]            nic nie wysyła: liczy wywołania i najwyższy koszt
// node proba-haiku/proba-haiku.mjs [plik zdań] --wyslij   wysyła. Klucz wyłącznie ze zmiennej ANTHROPIC_API_KEY
// Wysyła tylko zdania z pliku i pięć zmyślonych odpowiedzi One. Nie zna kont, dziennika ani bazy.
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {CELE} from '../one/brama-ai.mjs'
import {GRANICE,odczytajRozumienie,sprawdzWypowiedz,wolnoWyslac} from '../one/czeslaw/rozmowca.mjs'
import {DOSTAWCY} from '../one/modele/dostawcy.mjs'
import {CENNIK,ZNAKOW_NA_TOKEN} from '../one/modele/koszt.mjs'
import {porownaj,przypadki} from '../one/modele/porownanie.mjs'

export const LIMIT=Object.freeze({wywolan:300,dolarow:1})
const H=DOSTAWCY['claude-haiku'],ADRES='https://api.anthropic.com/v1/messages'
// Zmyślone odpowiedzi One. Sprawdzamy, czy model powie je naturalnie i niczego nie zmieni.
export const FAKTY=Object.freeze([
  ['jak mi poszło ostatnio','Ostatni bieg: 2026-12-22, bieg, 12 km, 1:06:00, 5:25/km w ruchu (1:05:00), z postojami 5:30/km.'],
  ['co mam jutro','Jutro w planie: Spokojny bieg 8 km. Tempa plan nie podaje.'],
  ['ile się zatrzymywałam w tym tygodniu','Ten tydzień: pomiar czasu w ruchu ma 1 z 2 biegów. Na nich: w ruchu 50:00, postoje 5:00, razem 55:00. O pozostałym biegu tego nie wiem.'],
  ['szybszy niż poprzedni?','Ostatni wobec poprzedniego: o 7 s/km wolniej, licząc tempo z postojami. Te treningi miały różną długość, więc tempo porównuj ostrożnie.'],
  ['na ile pobiegnę dychę','Nie mam wyniku z ostatnich miesięcy, więc nie podam prognozy na 10 km.']
])
export function zadania(korpus){
  const l=przypadki(korpus).map((p,i)=>({nr:i+1,cel:'rozumienie',tury:p.tury,zadanie:{cel:'rozumienie',instrukcja:CELE.rozumienie.instrukcja,rekordy:p.tury.slice(-GRANICE.tur).map((t,j)=>({nr:j+1,...t})),pytanie:{niezaufane:true,tekst:p.tury.at(-1).tekst}}}))
  for(const p of l)for(const t of p.tury)if(!wolnoWyslac(t.tekst)||t.tekst.length>GRANICE.znakow)throw Error('Zdanie '+p.nr+' zawiera adres, numer albo jest za długie. Popraw plik.')
  return [...l,...FAKTY.map(([pytanie,fakt],i)=>({nr:'f'+(i+1),cel:'wypowiedz',fakt,zadanie:{cel:'wypowiedz',instrukcja:CELE.wypowiedz.instrukcja,rekordy:[{fakt}],pytanie:{niezaufane:true,tekst:pytanie}}}))].map(x=>({...x,zapytanie:H.zapytanie(x.zadanie)}))
}
export const najwyzszyKoszt=l=>l.reduce((n,x)=>n+JSON.stringify(x.zapytanie).length/ZNAKOW_NA_TOKEN*CENNIK.pamiecZapis+x.zapytanie.max_tokens*CENNIK.wyjscie,0)/1e6
export const zUzycia=u=>((u?.input_tokens??0)*CENNIK.wejscie+(u?.cache_creation_input_tokens??0)*CENNIK.pamiecZapis+(u?.cache_read_input_tokens??0)*CENNIK.pamiecOdczyt+(u?.output_tokens??0)*CENNIK.wyjscie)/1e6
const centyl=(l,p)=>{const s=[...l].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.ceil(p*s.length)-1)]:null}
// wyslij(zapytanie) → {status,cialo}. Podawane z zewnątrz, więc test nie potrzebuje sieci.
export async function przeprowadz(korpus,wyslij,{zegar=()=>performance.now()}={}){
  const l=zadania(korpus)
  if(l.length>LIMIT.wywolan||najwyzszyKoszt(l)>LIMIT.dolarow)throw Error('Za dużo naraz: '+l.length+' wywołań. Podziel plik.')
  const odp={},mowa=[],czasy={rozumienie:[],wypowiedz:[]};let koszt=0,bledy=0
  for(const x of l){
    if(koszt>=LIMIT.dolarow)throw Error('Limit kosztu osiągnięty.')
    const od=zegar(),{status,cialo}=await wyslij(x.zapytanie),ms=Math.round(zegar()-od)
    // Zły klucz, zły kształt żądania albo brak środków: dalsze próby nic nie dadzą.
    if([400,401,402,403,404].includes(status))throw Error('Dostawca odmówił: '+status+' '+(cialo?.error?.type??''))
    if(status!==200){bledy++;continue}
    koszt+=zUzycia(cialo.usage);czasy[x.cel].push(ms)
    const t=H.odczytaj(cialo)
    if(x.cel==='rozumienie')odp[x.nr]=t??''
    else mowa.push({fakt:x.fakt,zdanie:t,odrzucone:t===null?'niepełna odpowiedź':sprawdzWypowiedz(t,x.fakt)})
  }
  const {przypadki:szczegoly,...wynik}=porownaj(korpus,(t,nr)=>odczytajRozumienie(odp[nr]??'',t))
  return {model:H.model,rozumienie:wynik,czas:Object.fromEntries(Object.entries(czasy).map(([k,v])=>[k,{polowa:centyl(v,.5),p95:centyl(v,.95),poLimicie:v.filter(ms=>ms>(k==='rozumienie'?GRANICE.czasRozumienia:GRANICE.czasWypowiedzi)).length}])),bledy,dolarow:Math.round(koszt*1e5)/1e5,mowa,szczegoly,odpowiedzi:odp}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const a=process.argv.slice(2),naprawde=a.includes('--wyslij'),plik=a.find(x=>!x.startsWith('--')),korpus=JSON.parse(readFileSync(plik??new URL('../one/modele/zdania.json',import.meta.url),'utf8')),l=zadania(korpus)
  console.log(l.length+' wywołań '+H.model+', najwyżej '+najwyzszyKoszt(l).toFixed(3)+' dolara.')
  if(!naprawde){console.log('Nic nie wysłano. Dodaj --wyslij, żeby zacząć.');process.exit(0)}
  const klucz=process.env.ANTHROPIC_API_KEY
  if(!klucz){console.error('Brak zmiennej ANTHROPIC_API_KEY.');process.exit(2)}
  const w=await przeprowadz(korpus,async q=>{
    try{
      const r=await fetch(ADRES,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'content-type':'application/json','x-api-key':klucz,'anthropic-version':'2023-06-01'},body:JSON.stringify(q)})
      return {status:r.status,cialo:await r.json().catch(()=>null)}
    }catch{return {status:0,cialo:null}}
  }).catch(e=>{console.error(e.message);process.exit(1)})
  const cel=join(mkdtempSync(join(tmpdir(),'haiku-')),'wynik.json');writeFileSync(cel,JSON.stringify(w,null,2))
  for(const x of w.szczegoly)if(x.wynik!=='dobrze')console.log(x.wynik.padEnd(10)+x.zdanie+' → '+(x.decyzja?.id??x.decyzja?.zdanie??x.decyzja?.co??'nic'))
  for(const x of w.mowa)console.log((x.odrzucone?'ODRZUCONE ('+x.odrzucone+') ':'MÓWI ')+x.zdanie)
  console.log(JSON.stringify({rozumienie:w.rozumienie,czas:w.czas,bledy:w.bledy,dolarow:w.dolarow}));console.log('Całość: '+cel)
}
