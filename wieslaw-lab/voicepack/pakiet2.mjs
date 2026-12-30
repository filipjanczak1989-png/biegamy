// Voice Pack PL 2.0: specyfikacja przyszłych nagrań, plan lokalnego cache audio i fragmenty do składania zdań z liczbami.
// Żadne nagranie nie istnieje, nie zostało zamówione ani wygenerowane: ten plik produkuje wyłącznie opis pracy dla studia albo syntezy.
//   node wieslaw-lab/voicepack/pakiet2.mjs --zapisz   zapisuje specyfikacja-nagran.json obok tego pliku
import {writeFileSync,readFileSync,existsSync,mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {bank,KATEGORIE,WERSJA_BANKU} from './bank.mjs'
import {PACZKA_STARTOWA,kluczNagrania,sprawdzCacheAudio} from './cache-audio.mjs'
import {doMowy,licz} from '../rdzen/mowa.mjs'

export const WERSJA_PAKIETU='2.0',KONTRAKT_SPECYFIKACJI='wieslaw-nagrania-v2'
// Reżyseria: jak ma brzmieć kategoria. Wskazówki dla lektora albo dla ustawień syntezy; nie ma tu ocen ani obietnic.
export const REZYSERIA=Object.freeze({
  bezpieczenstwo:{ton:'spokojny, stanowczy, bez paniki',tempo:'wolne',pauzaPoMs:600},
  pomiar:{ton:'rzeczowy',tempo:'średnie',pauzaPoMs:300},gps:{ton:'rzeczowy, uspokajający',tempo:'średnie',pauzaPoMs:300},
  pauza:{ton:'neutralny',tempo:'średnie',pauzaPoMs:200},tryb:{ton:'neutralny, krótko',tempo:'średnie',pauzaPoMs:200},
  start:{ton:'ciepły, zachęcający',tempo:'średnie',pauzaPoMs:300},rozgrzewka:{ton:'spokojny',tempo:'średnie',pauzaPoMs:300},
  interwaly:{ton:'energiczny, wyraźny',tempo:'szybsze',pauzaPoMs:200},przerwy:{ton:'spokojny',tempo:'wolne',pauzaPoMs:300},
  'tempo-za-szybko':{ton:'łagodny, bez wyrzutu',tempo:'średnie',pauzaPoMs:200},'tempo-za-wolno':{ton:'informacyjny, bez popędzania',tempo:'średnie',pauzaPoMs:200},
  'tempo-ok':{ton:'krótko, z aprobatą',tempo:'średnie',pauzaPoMs:200},'tempo-przyspiesz':{ton:'zachęcający, nie rozkazujący',tempo:'średnie',pauzaPoMs:200},
  kilometry:{ton:'rzeczowy',tempo:'średnie',pauzaPoMs:200},'ostatnie-metry':{ton:'energiczny',tempo:'szybsze',pauzaPoMs:200},
  marsz:{ton:'spokojny',tempo:'wolne',pauzaPoMs:300},motywacja:{ton:'ciepły, naturalny, bez patosu',tempo:'średnie',pauzaPoMs:300},
  pochwala:{ton:'szczery, krótki',tempo:'średnie',pauzaPoMs:200},zakonczenie:{ton:'ciepły, spokojny',tempo:'wolne',pauzaPoMs:400}})
// Paczki: startowa jest w instalacji (offline od pierwszej minuty), podstawowa dochodzi przy pierwszym Wi-Fi, rozszerzona na życzenie.
export const paczka=w=>PACZKA_STARTOWA.includes(w.kat)||w.kat==='tryb'?'startowa':w.humor||['motywacja','pochwala','marsz'].includes(w.kat)?'rozszerzona':'podstawowa'
// Fragmenty do składania zdań ze slotami bez syntezy: liczby i jednostki w formach, których używa wymowa One.
export function fragmenty(){
  const f=new Map,dodaj=(grupa,t)=>{const m=doMowy(t).toLowerCase().replace(/[.,]$/,'');f.set(grupa+'|'+m,{grupa,mowa:m})}
  for(let n=0;n<=59;n++)dodaj('liczba',licz(n))
  for(const n of [60,70,80,90,100,200,300,400,500,600,700,800,900])dodaj('liczba',licz(n))
  for(const t of ['minuta','minuty','minut','sekunda','sekundy','sekund','godzina','godziny','godzin','kilometr','kilometry','kilometrów','metr','metry','metrów','na kilometr','i','pół','półtora','i pół','z','razy'])dodaj('jednostka',t)
  for(let n=1;n<=42;n++)dodaj('porzadkowy',n+'. kilometr')
  for(let n=1;n<=20;n++)dodaj('porzadkowy-n',n+'. powtórzenie')
  return [...f.values()].map((x,i)=>({id:'frag.'+x.grupa+'.'+String(i+1).padStart(3,'0'),...x}))
}
export function specyfikacja(){
  const wpisy=bank().map(w=>{const mowa=w.sloty.length?null:doMowy(w.tekst),r=REZYSERIA[w.kat]??{ton:'neutralny',tempo:'średnie',pauzaPoMs:300}
    return {id:w.id,kategoria:w.kat,typ:w.typ,priorytet:w.priorytet,paczka:paczka(w),tekst:w.tekst,mowa,sloty:w.sloty,sposob:w.sloty.length?'skladanie-albo-synteza-lokalna':'nagranie',
      rezyseria:r,maksMs:mowa?Math.round(mowa.length*75+r.pauzaPoMs):null,zartobliwy:w.humor,plik:w.sloty.length?null:'audio/pl/wieslaw-v'+WERSJA_BANKU+'/'+w.id+'.ogg',sha256Tekstu:createHash('sha256').update(w.tekst).digest('hex'),stan:'brak-nagrania'}})
  const fr=fragmenty(),ile=p=>wpisy.filter(w=>w.paczka===p&&w.sposob==='nagranie'),znaki=l=>l.reduce((s,w)=>s+w.mowa.length,0)
  return {kontrakt:KONTRAKT_SPECYFIKACJI,pakiet:WERSJA_PAKIETU,wersjaBanku:WERSJA_BANKU,jezyk:'pl-PL',
    stan:'specyfikacja; żadnego nagrania nie ma, nie zamówiono i nie wygenerowano',
    format:{kodek:'Ogg Opus',kanaly:1,probkowanieHz:24000,przeplywnoscKbps:24,glosnoscLUFS:-16,szczytDbTP:-1.5,ciszaNaPoczatkuMs:40,ciszaNaKoncuMs:120,uwaga:'do potwierdzenia przez właściciela silnika głosu'},
    glos:{opis:'jeden głos męski, ciepły, naturalny, bez aktorskiej przesady; ta sama osoba albo ten sam model we wszystkich plikach',zakazy:['naśladowanie głosu realnej osoby bez jej zgody','efekty i muzyka w tle','różne głosy w jednej paczce']},
    odbior:['każdy plik odsłuchany przez człowieka','zgodność z polem „mowa” co do słowa','brak przesterowań i obciętych końcówek','czas nie dłuższy niż maksMs','nazwa pliku równa identyfikatorowi'],
    liczby:{tekstow:wpisy.length,doNagrania:wpisy.filter(w=>w.sposob==='nagranie').length,zeSlotami:wpisy.filter(w=>w.sloty.length).length,fragmentow:fr.length,
      paczki:Object.fromEntries(['startowa','podstawowa','rozszerzona'].map(p=>[p,{plikow:ile(p).length,znakow:znaki(ile(p)),szacowaneSekundy:Math.round(znaki(ile(p))*.075),szacowaneKB:Math.round(znaki(ile(p))*.075*3)}])),
      znakowFragmentow:fr.reduce((s,x)=>s+x.mowa.length,0)},
    kategorie:Object.fromEntries(Object.entries(KATEGORIE).map(([k,v])=>[k,{...v,rezyseria:REZYSERIA[k]??null}])),wpisy,fragmenty:fr}
}
// Plan pobierania do lokalnego cache: najpierw to, bez czego nie wolno biec, potem reszta według priorytetu. Rozszerzona tylko na Wi-Fi i za zgodą.
export function planPobierania({maWifi=false,zgodaNaRozszerzona=false,obecne=new Set()}={}){
  const s=specyfikacja().wpisy.filter(w=>w.plik&&!obecne.has(w.plik)),kol={startowa:0,podstawowa:1,rozszerzona:2}
  return s.filter(w=>w.paczka==='startowa'||maWifi&&(w.paczka==='podstawowa'||zgodaNaRozszerzona)).sort((a,b)=>kol[a.paczka]-kol[b.paczka]||a.priorytet-b.priorytet||(a.id<b.id?-1:1)).map(w=>({plik:w.plik,id:w.id,paczka:w.paczka,priorytet:w.priorytet}))
}
// Laboratoryjny cache audio na dysku: indeks wpisów w jednym pliku (zapis atomowy), same nagrania trzyma gospodarz jako pliki obok.
// Indeks uszkodzony albo z inną wersją banku jest odrzucany w całości: wtedy gra synteza lokalna albo sam tekst, nigdy stare nagranie.
export function cacheAudioWPlikach(katalog,{limitBajtow=64*1024*1024,zegar=Date.now}={}){
  mkdirSync(katalog,{recursive:true})
  const plik=join(katalog,'indeks.json')
  let wpisy=new Map,odrzucony=null
  if(existsSync(plik))try{const j=JSON.parse(readFileSync(plik,'utf8'));if(j.wersjaBanku!==WERSJA_BANKU)odrzucony='inna wersja banku';else wpisy=new Map(j.wpisy.map(w=>[w.klucz,w]))}catch{odrzucony='uszkodzony indeks'}
  const zapisz=()=>{writeFileSync(plik+'.tmp',JSON.stringify({wersjaBanku:WERSJA_BANKU,wpisy:[...wpisy.values()]}));renameSync(plik+'.tmp',plik)}
  const bajty=()=>[...wpisy.values()].reduce((s,w)=>s+w.bajty,0)
  return sprawdzCacheAudio({odrzucony:()=>odrzucony,
    ma:k=>wpisy.has(k),wez(k){const w=wpisy.get(k);if(!w)return null;w.uzyto=zegar();return {...w}},
    zapisz(w){
      if(!w?.klucz||!w.klucz.startsWith((w.konto??'*')+'|'))throw Error('Cache audio: klucz nie pasuje do konta')
      if(w.zrodlo==='mikrofon')throw Error('Cache audio: głos użytkownika nie jest zapisywany')
      wpisy.set(w.klucz,{...w,konto:w.konto??'*',utworzono:zegar(),uzyto:zegar()})
      for(const x of [...wpisy.values()].filter(x=>!PACZKA_STARTOWA.includes(x.kat)).sort((a,b)=>a.uzyto-b.uzyto)){if(bajty()<=limitBajtow)break;wpisy.delete(x.klucz)}
      zapisz();return true
    },
    usunKonto(konto){for(const [k,w] of wpisy)if(w.konto===konto)wpisy.delete(k);zapisz()},
    wyczyscWspolne(){for(const [k,w] of wpisy)if(w.konto==='*')wpisy.delete(k);zapisz()},
    stan:()=>({wpisow:wpisy.size,bajty:bajty()})})
}
export {kluczNagrania}
if(process.argv[1]?.endsWith('pakiet2.mjs')){
  const s=specyfikacja()
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./specyfikacja-nagran.json',import.meta.url),JSON.stringify(s,null,1)+'\n')
  console.log(JSON.stringify(s.liczby))
}
