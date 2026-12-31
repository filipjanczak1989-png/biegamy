// Moduły niezależne: powstają obok One, mają własnych właścicieli i wydania. W One są gośćmi z umową: co czytają, co zapisują i spod jakich
// adresów działają. Moduł niedopuszczony nie wychodzi z serwera, a reszta One działa bez niego. O dopuszczeniu decyduje to wydanie. Serwer może
// moduł wyłączyć („wylaczone” w konfiguracji), ale żadnego nie włączy. Zasady i dowody: convergence/MODULY.md.
//   node one/moduly.mjs    stan modułów w tej kopii
import {fileURLToPath} from 'node:url'
import {sprawny} from './skladniki.mjs'

const NEXT={wlasciciel:'zespół Wiesława',galaz:'codex/czeslaw-next-1.0',commit:'1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c'}
// zapowiedz: słowa, które muszą stać w polityce prywatności. Bez nich moduł działa tylko tam, gdzie nie ma dokumentów, czyli na danych syntetycznych.
// testy i proby: wyłącznie własne próby modułu. Gdy moduł jest niedopuszczony, nie zatrzymują odbioru całości (convergence/kandydat.mjs).
export const MODULY=Object.freeze([
  // Mechanika, wyprawy i wznowienia z codex/universe-4 (4be098d4), sześć środowisk i obraz z codex/world-living-world, złożone w jedną scenę.
  {id:'world',nazwa:'World',stan:'laboratorium',wlasciciel:'Astra Cloud III (świat), Astra Cloud I (mechanika)',galaz:'codex/world-living-world',commit:'76aebc90edc7c4c7c9bba3c34be65ccb3080a067',
    czyta:'opis dnia z planu i długości jego odcinków, bez danych osoby',zapisuje:'wynik wirtualny na koncie zawodnika',polecenia:['wynikGry'],testy:['one/world/test.mjs'],proby:['--world','world-wyprawa','world-plan'],
    adresy:['index.html','start.mjs','gra.mjs','trasy.mjs','swiat.mjs','postac.mjs','portret.mjs','styl.css','atlas.mjs','jezioro.mjs','zycie.mjs','laboratorium.mjs','fitness.mjs','dekodery.mjs','kolekcja.mjs','audio-world.mjs','bieznia.mjs','lekko.mjs','stadion.mjs','obiekt.mjs','wieslaw.webp','lokalne.mjs','three.module.js','three.core.js','logo.png'].map(n=>'/world/'+n)},
  {id:'czeslaw-next',nazwa:'Wiesław Next',pomocnik:true,stan:'laboratorium',...NEXT,czyta:'nic',zapisuje:'nic',polecenia:[],testy:[],proby:[],adresy:['/next.html']},
  // Opisy ćwiczeń mobilności i licznik potwierdzeń. Same słowa i liczby, bez postaci i głosu, więc należą do podstawowego One.
  {id:'cwiczenia',nazwa:'Ćwiczenia mobilności',stan:'dopuszczony',...NEXT,czyta:'mobilność z planu i trening wizyty w studiu',zapisuje:'potwierdzone powtórzenia, przez zwykłe polecenia One',polecenia:[],testy:[],proby:[],
    adresy:['/prowadzenie.mjs','/silnik/czeslaw-next/body/']},
  {id:'czeslaw-prowadzenie',nazwa:'Wiesław prowadzi ćwiczenia',pomocnik:true,stan:'dopuszczony',...NEXT,czyta:'mobilność z planu i trening wizyty w studiu',zapisuje:'potwierdzone powtórzenia, przez zwykłe polecenia One',polecenia:[],testy:['one/next/test.mjs'],proby:[],
    adresy:['/podcast.html','/podcast.mjs','/pokaz.mjs','/podcast.css','/gesty.css','/napis.js','/world/alive.js','/world/alive.css','/world/postac.css','/silnik/js/','/silnik/czeslaw-next/vision/','/postac/']},
  {id:'kalendarz',nazwa:'Kalendarz',stan:'dopuszczony',wlasciciel:'BiegaMy.run, przypięty plik',galaz:'main',commit:'08ee2340aea33b1aa0718655a1f67aa6466e0786',czyta:'plan tygodnia, który zawodnik ma już na ekranie',zapisuje:'nic',polecenia:[],testy:[],proby:[],
    adresy:['/tydzien.html','/tydzien.js','/tydzien.css']},
  // Rozmowa jest częścią wydania, a nie przypiętym plikiem. Serwer włącza ją wyłącznie w laboratorium (serwer.mjs), więc w Becie jej nie ma.
  {id:'czeslaw-rozmowa',nazwa:'Wiesław',pomocnik:true,stan:'tylko-laboratorium',wlasciciel:'Klaudiusz II (inteligencja, osobowość), Klaudiusz I (złożenie)',galaz:'codex/czeslaw-next-intelligence',commit:'2d00ed02f2fc73c3e7212a9c34fd165eadbd8f54',wlasne:true,
    czyta:'to, co pytający sam widzi w One, jego sesją',zapisuje:'rozmowę na 30 dni, propozycje, które zatwierdza człowiek, preferencje zapisane za jego zgodą i decyzje o podpowiedziach',polecenia:['czeslawStart','czeslaw','czeslawHistoria','czeslawZapomnij','czeslawWyjasnij','czeslawPropozycje','czeslawZaproponuj','czeslawZatwierdz','czeslawOdrzuc','czeslawPamiec','czeslawPamietaj','czeslawPamiecUsun','czeslawPodpowiedzi','czeslawPodpowiedz'],testy:['czeslaw','czeslaw-alarmy','czeslaw-bezpieczenstwo','czeslaw-codziennie','czeslaw-dokonczenie','czeslaw-dzialania','czeslaw-egzamin','czeslaw-egzamin2','czeslaw-glos','czeslaw-http','czeslaw-jezyk','czeslaw-kontrakty','czeslaw-kryzys','czeslaw-kontrola','czeslaw-odcinek','czeslaw-nagle','czeslaw-domysl','czeslaw-negocjacje','czeslaw-objawy','czeslaw-okresy','czeslaw-osoby','czeslaw-pamiec','czeslaw-poczatek','czeslaw-proaktywny','czeslaw-router','czeslaw-sport','czeslaw-sportpro','czeslaw-trening','czeslaw-wariant','czeslaw-wiedza','czeslaw-zagrozenia','czeslaw-zagrozenia-bez','czeslaw-zrodlo','czeslaw-zmiany-planu','fundament','tozsamosc-wieslawa','wieslaw','wieslaw-galeria'].map(n=>'one/'+n+'.test.mjs'),proby:['czeslaw'],adresy:['/widok-czeslawa.mjs']},
  // Część rozmowy z osobnym wyłącznikiem (Dyrektor, 31.12.2026, J17-01): bez niej Wiesław czyta plan i dziennik i pilnuje alarmów, ale nie radzi, jak trenować.
  // Zależności i zakres: czeslaw/REKOMENDACJE.md. Dziennik, plan, wiadomości i pozostałe funkcje jej nie używają.
  {id:'wieslaw-rekomendacje',nazwa:'Rekomendacje treningowe Wiesława',pomocnik:true,stan:'tylko-laboratorium',wlasciciel:'Klaudiusz I (wyłącznik), Cloud III (treść)',galaz:'codex/claudius-stabilizacja-133',commit:'8a223bf73ca65cdb4219a44aee66a7a6f618d915',wlasne:true,
    czyta:'to, co rozmowa Wiesława',zapisuje:'propozycje zmian w planie, które zatwierdza człowiek',polecenia:[],testy:['one/czeslaw-rekomendacje.test.mjs'],proby:[]},
  {id:'studio-os',nazwa:'Studio OS',stan:'dopuszczony',wlasciciel:'Klaudiusz IV, zespół Studio OS',galaz:'codex/studio-os-intelligent-gym',commit:'6d9b081eae8192fb453eb9925c9d118c60963b3c',wlasne:true,zapowiedz:'Studio, które prowadzi klientów w One',
    czyta:'role i osoby swojej organizacji z Genesis, grafik i wizyty z dziennika One, nazwę i kroki treningu, gdy zawodnik sam ustawi swój plan na maszynie',zapisuje:'kartoteki, karnety, rezerwacje, wejścia i urządzenia w tabelach studio_*. Obecność na zajęciach wyłącznie w dzienniku wizyt One',
    polecenia:['studioOs','urzadzenie'],testy:['centrum','dostep','granice','innowacje','karnety','obiekt','produkt','urzadzenia','zywe'].map(n=>'one/studio-os-'+n+'.test.mjs'),proby:['studio-os'],adresy:['/studio/','/stanowisko']},
  // Druga część Studio OS. Ma nowe rodzaje danych osobowych (rozrachunki, zapytania, identyfikatory), więc poza laboratorium jest zamknięta.
  {id:'studio-os-silownia',nazwa:'Inteligentna siłownia',stan:'tylko-laboratorium',wlasciciel:'Klaudiusz IV, zespół Studio OS',galaz:'codex/studio-os-intelligent-gym',commit:'6d9b081eae8192fb453eb9925c9d118c60963b3c',wlasne:true,zapowiedz:'Rozrachunki, identyfikatory i zapytania w Studio OS',
    czyta:'to, co Studio OS, oraz pomiary maszyn i czujników z ich adapterów',zapisuje:'symulowane rozrachunki, identyfikatory, zapytania, serwis, areny i wdrożenie w nowych tabelach studio_*. Maszynami, drzwiami i instalacjami nie steruje',
    polecenia:['studioOs:silownia'],testy:['arena','czeslaw','hala','kasa','kreator','recepcja','rozwoj','sila','wieslaw'].map(n=>'one/studio-os-silownia-'+n+'.test.mjs'),proby:['silownia','flagship']},
  // Zapisane wyprawy i rekordy World, drużyny po kodzie i wspólny start. Poza laboratorium nie ma ich serwer, a w bazie nie powstają nawet tabele.
  {id:'arena',nazwa:'Arena',stan:'tylko-laboratorium',wlasciciel:'Astra Cloud',galaz:'codex/universe-4',commit:'4be098d49252769028d1c701726abf7da46324a5',wlasne:true,
    czyta:'rolę i organizację, a przy wyborze koloru awatara poziom sezonu',zapisuje:'wyprawę z punktem wznowienia, ulubione trasy, odwiedzone miejsca, czasy i kod drużyny World w tabelach u3_*. Pokój wspólnego startu tylko w pamięci serwera',polecenia:['atlas','arena'],testy:['arena','duchy','http','v3','v4'].map(n=>'one/universe-'+n+'.test.mjs'),proby:['arena'],adresy:[]},
  // Jedna ulica dla osób z jednej organizacji, na ekranie Miasta Dobra. Bez stron publicznych, drużyn, sponsorów i płatności.
  {id:'miasto-ulica',nazwa:'Ulica Miasta Dobra',stan:'tylko-laboratorium',wlasciciel:'Claude (złożenie), Astra Cloud (licznik i zasady)',galaz:'codex/one-grand-convergence',commit:'b962df1ec3bf15a0cfc8873740036da8bc59763b',wlasne:true,
    czyta:'kilometry z dzienników osób, które zapisały zgodę na tę ulicę',zapisuje:'zgodę na udział i jedną liczbę po osobach, które usunęły konto, w tabelach heritage_akcja_*',polecenia:['udzialUlica'],testy:['one/ulica.test.mjs'],proby:[],adresy:[]},
  {id:'miasto-wydarzenia',nazwa:'Wydarzenia Miasta Dobra',stan:'niedopuszczony',wlasciciel:'Astra Cloud',galaz:'codex/universe-4',commit:'4be098d49252769028d1c701726abf7da46324a5',
    powod:'Strony publiczne potrzebują zapisanej zgody na udział publiczny i trwałego rejestru uczestników. Sumę po usunięciu konta trzyma już ten sam licznik co ulicę. Kod jest w wydaniu, a uruchamia go tylko osobne laboratorium one/universe-lab.mjs.'},
  {id:'czeslaw-live',nazwa:'Wiesław Live',stan:'niedopuszczony',wlasciciel:'lokalna Astra',galaz:'codex/czeslaw-live-pwa',commit:'d78f4178d732227b47811c3ae7dbb4450b1a1505',
    powod:'Osobny pokaz bez kont. Bieg z GPS zostaje w przeglądarce, nie trafia do dziennika One i nie był sprawdzony w terenie.'},
  {id:'android',nazwa:'Aplikacja na Androida (APK)',stan:'niedopuszczony',wlasciciel:'lokalna Astra',galaz:'codex/biegamy-one-integration',commit:'7c11b52e',
    powod:'Wydania wstrzymane. Samsung odrzuca instalację, a przyczyna nie jest ustalona (one/ANDROID_P0.md). Na telefonie One działa jako PWA.'}
])
const nalezy=(m,adres)=>(m.adresy??[]).some(a=>a.endsWith('/')?adres.startsWith(a):adres===a)

// wieslaw: czy ten serwer ma opcjonalnego pomocnika. Domyślnie nie (Dyrektor, INDEPENDENT ONE, 31.12.2026): podstawowe One jest bez niego kompletne,
// a jego własny werdykt jest osobny. Włącza go tylko świadome „wieslaw: true” w konfiguracji.
export function dopuszczenia(wylaczone=[],{dziala=sprawny,polityka=null,wieslaw=false}={}){
  // Literówka w wyłączniku nie może po cichu zostawić modułu włączonego.
  for(const id of wylaczone)if(!MODULY.some(m=>m.id===id&&m.stan!=='niedopuszczony'))throw Object.assign(Error('Nieznany moduł w konfiguracji: '+id),{kod:503})
  const powody=new Map(MODULY.map(m=>[m,m.stan==='niedopuszczony'?m.powod:m.pomocnik&&wieslaw!==true?'Wiesław jest wyłączony na tym serwerze.':wylaczone.includes(m.id)?'Wyłączony w ustawieniach serwera.':
    m.zapowiedz&&polityka!==null&&!polityka.includes(m.zapowiedz)?'Polityka prywatności jeszcze o nim nie mówi.':
    m.wlasne||dziala(a=>nalezy(m,a))?null:'Pliki modułu nie zgadzają się z przypiętym wydaniem.']))
  const zamkniete=MODULY.filter(m=>powody.get(m))
  return {
    // Tylko moduły, które mają swoje ekrany. O pozostałych nie ma czego mówić osobie.
    zamkniete:zamkniete.filter(m=>m.adresy).map(m=>m.nazwa),
    dziala:id=>!zamkniete.some(m=>m.id===id),
    adres:a=>zamkniete.some(m=>nalezy(m,a)),
    polecenie:t=>zamkniete.some(m=>m.polecenia?.includes(t)),
    lista:()=>MODULY.map(m=>({id:m.id,nazwa:m.nazwa,stan:powody.get(m)?'niedopuszczony':m.stan,...(powody.get(m)?{powod:powody.get(m)}:{})}))
  }
}
// Odbiór całości nie czeka na próby modułu, którego to wydanie nie dopuszcza. Reszta prób zostaje obowiązkowa.
export function pozaOdbiorem(moduly=MODULY){
  const obok=moduly.filter(m=>m.stan==='niedopuszczony')
  return {testy:obok.flatMap(m=>m.testy??[]),proby:obok.flatMap(m=>m.proby??[])}
}
if(process.argv[1]===fileURLToPath(import.meta.url))for(const m of dopuszczenia().lista())console.log(m.stan.padEnd(20)+m.nazwa+(m.powod?' · '+m.powod:''))
