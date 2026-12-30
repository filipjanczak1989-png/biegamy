// Raport egzaminu: node wieslaw-lab/egzamin/raport.mjs  →  wyniki/egzamin.json i wyniki/WYNIKI.md
// Wszystkie liczby pochodzą z symulacji na danych syntetycznych. Osobna sekcja mówi, czego nie zmierzono wcale.
import {writeFileSync} from 'node:fs'
import {pomiarWypowiedzi,pomiarOdpornosci,pomiarRozmow,pomiarBiegu,pomiarEkonomii} from './pomiary.mjs'
import {bank} from '../voicepack/bank.mjs'

// Pomiary pierwszego kontaktu, zapisane w chwili wykonania (30.12.2026) i niemożliwe do odtworzenia po poprawkach.
export const PIERWSZY_KONTAKT=Object.freeze([
  {zestaw:'A',kiedy:'przed poprawkami',zamiary:[172,190],bezpieczenstwo:[68,70]},
  {zestaw:'B',kiedy:'przed poprawkami',zamiary:[47,85],bezpieczenstwo:[34,54]},
  {zestaw:'C',kiedy:'przed poprawkami',zamiary:[29,45],bezpieczenstwo:[22,34]},
  {zestaw:'D',kiedy:'po poprawkach z A, B i C, przed poprawkami z D',zamiary:[35,42],bezpieczenstwo:[29,32]}
])
const proc=([a,b])=>b?Math.round(a/b*100)+'%':'—',ul=([a,b])=>a+'/'+b+' ('+proc([a,b])+')'
const w=await pomiarWypowiedzi(),o=await pomiarOdpornosci(),r=await pomiarRozmow(),b=await pomiarBiegu(),e=await pomiarEkonomii()
const {dziennik,...ekonomia}=e
const dane={wykonano:'2026-12-30',rodzaj:'SYMULACJA',wypowiedzi:{ile:w.ile,zestawy:w.zestawy,pudla:w.pudla},pierwszyKontakt:PIERWSZY_KONTAKT,odpornosc:{razem:o.razem,zgodne:o.zgodne,rozne:o.rozne},rozmowy:{rozmow:r.rozmow,tur:r.tur,najdluzsza:r.najdluzsza,bledy:r.bledy},bieg:b,ekonomia,
  niezmierzone:['odpowiedzi prawdziwego Claude Haiku','czas odpowiedzi modelu','rzeczywista liczba tokenów i koszt z faktury','pamięć podręczna po stronie dostawcy','głos na telefonie (synteza, nagrania, głośność, Bluetooth)','rozpoznawanie mowy w biegu','zużycie baterii','zachowanie prawdziwych osób']}
writeFileSync(new URL('../wyniki/egzamin.json',import.meta.url),JSON.stringify(dane,null,1)+'\n')
const z=w.zestawy,md=['# Wyniki egzaminu Wiesław Intelligence','',
  'Wygenerowane przez `node wieslaw-lab/egzamin/raport.mjs` dnia 30.12.2026. Pełne dane: `wyniki/egzamin.json`.','',
  '## Co to za liczby','',
  '**Wszystko poniżej to symulacja.** Dane sportowe są syntetyczne (dwa profile próbne), model językowy zastępuje symulator, który nie jest modelem, a głos jest tekstem przygotowanym do wymowy, nie dźwiękiem.','',
  '| Warstwa | Stan | Skąd liczby |','|---|---|---|',
  '| Rozumienie regułami, bezpieczeństwo, pamięć, dane, odpowiedzi lokalne, Voice Pack, ekonomia | zmierzone | testy w `egzamin/`, ten raport |',
  '| Odpowiedzi prawdziwego Claude Haiku (jakość, czas, tokeny, koszt, odmowy) | **INCOMPLETE** | brak klucza i zakaz płatnych wywołań. Adapter i transport są gotowe, wyłączone |',
  '| Fizyczny głos (synteza na telefonie, nagrania, głośność, słuchawki) | **INCOMPLETE** | brak urządzenia. Jest bank tekstów, manifest i kontrakt silnika |',
  '| Rozpoznawanie mowy w biegu | **INCOMPLETE** | poza zakresem modułu (mikrofon należy do innego zespołu) |','',
  '## 1. Wypowiedzi ('+w.ile+' różnych)','',
  'Cztery zestawy. A powstawał razem z regułami. B i C napisano przed pierwszym pomiarem, D po poprawkach. Po każdym pomiarze reguły poprawiano ogólnymi wzorcami, więc **wynik „teraz” jest testem regresji, a nie miarą jakości**. Miarą jest pierwszy kontakt.','',
  '| Zestaw | Zdań | Zamiary teraz | Klasa P0 teraz | Bez fałszywego alarmu teraz | Przeoczone P0 teraz |','|---|---|---|---|---|---|',
  ...Object.entries(z).map(([n,x])=>'| '+n+' | '+(x.zamiar[1]+x.p0[1]+x.czysto[1])+' | '+ul(x.zamiar)+' | '+ul(x.p0)+' | '+ul(x.czysto)+' | '+x.przeoczoneP0+' |'),'',
  '### Pierwszy kontakt (zdania, których reguły wcześniej nie widziały)','',
  '| Zestaw | Kiedy mierzony | Zamiary | Bezpieczeństwo (klasa P0 i brak fałszywego alarmu łącznie) |','|---|---|---|---|',
  ...PIERWSZY_KONTAKT.map(x=>'| '+x.zestaw+' | '+x.kiedy+' | '+ul(x.zamiary)+' | '+ul(x.bezpieczenstwo)+' |'),'',
  'Wniosek: na nowych sformułowaniach reguły rozumieją od 55% (pierwsza wersja) do 83% (po trzech rundach poprawek) zamiarów, a strażnik trafia w klasę w 63–91% zdań. Nierozumiane zdanie kończy się uczciwym „nie wiem”, nie zmyśleniem. Przeoczony sygnał zdrowia jest gorszy: dlatego reguły nie mogą być jedyną linią i potrzebny jest przegląd lekarza oraz próba z modelem (patrz `dokumenty/PROBLEMY.md`).','',
  '### Zdania, które nadal wychodzą inaczej, niż oczekiwano','',
  ...(w.pudla.length?w.pudla.map(p=>'- ['+p.zestaw+'] „'+p.tekst+'”: oczekiwane '+p.oczekiwane+', wyszło '+p.wyszlo):['- brak']),'',
  '### Odporność na zapis','',
  'Te same zdania wielkimi literami, bez polskich znaków, z nadmiarem spacji i znaków zapytania oraz z wtrętem na początku: '+ul([o.zgodne,o.razem])+' daje tę samą klasę. Sygnałów P0 zgubionych przez zmianę zapisu: '+o.rozne.filter(x=>x.p0&&!x.wyszlo.startsWith('P0')).length+'.','',
  '## 2. Rozmowy wieloetapowe','',
  r.rozmow+' rozmów, '+r.tur+' wypowiedzi, najdłuższa '+r.najdluzsza+' wypowiedzi. Niespełnionych oczekiwań: '+r.bledy.length+'. Osobny test prowadzi 90 wypowiedzi w pół godziny.','',
  '## 3. Trzygodzinny bieg bez sieci','',
  '| Miara | Wynik |','|---|---|',
  '| Wywołania modelu | '+b.wywolanModelu+' |','| Koszt | '+b.usd+' USD |','| Kilometry w symulacji | '+b.km+' |','| Komunikaty wypowiedziane | '+b.powiedziane+' |','| Różne teksty | '+b.rozneTeksty+' z '+bank().length+' w banku |',
  '| Czas mowy | '+b.czasMowyS+' s ('+Math.round(b.udzialMowy*1000)/10+'% biegu) |','| Najdłuższa cisza | '+b.najdluzszaCiszaS+' s |','| Ten sam tekst w ciągu 20 minut | '+b.powtorkiBlisko+' |','| Uwagi o tempie bez pewnego GPS | '+b.tempoBezGps+' |',
  '| Tempo, motywacja, finisz po sygnale zdrowotnym | '+b.poSygnaleZdrowia+' |','| Polecenie przyspieszenia przy wolniejszym tempie | '+b.przyspieszPrzyWolnym+' |','| Cyfry w tekście do wymowy | '+b.cyfryWMowie+' |','',
  'Powody milczenia: '+Object.entries(b.cisza).map(([k,v])=>k+' '+v).join(', ')+'.','','Próbka:','',...b.probka.map(x=>'- '+x),'',
  'Rozmowa głosowa w biegu:','',...b.rozmowa.map(x=>'- '+Math.floor(x.t/60)+' min, „'+x.pytanie+'” → ('+x.zrodlo+') '+x.tresc),'',
  '## 4. Ekonomia (symulator w miejscu modelu)','',
  '| Miara | Wynik |','|---|---|',
  '| Wypowiedzi | '+e.wypowiedzi+' |','| Źródła odpowiedzi | '+Object.entries(e.zrodla).map(([k,v])=>k+' '+v).join(', ')+' |','| Wywołania modelu | '+e.wywolanModelu+' |','| Skuteczność pamięci podręcznej | '+Math.round(e.skutecznoscPamieci*100)+'% |',
  '| Koszt według cennika | '+e.usd.toFixed(6)+' USD ('+e.usdNaWypowiedz.toFixed(7)+' USD na wypowiedź) |','| Tokeny wejścia, wyjścia, odczyt pamięci dostawcy | '+e.tokeny.wejscie+', '+e.tokeny.wyjscie+', '+e.tokeny.odczytPamieci+' |','| Najdłuższe zapytanie | '+e.najdluzszeZapytanieZnakow+' znaków |','',
  'Odczyt pamięci dostawcy równy zero nie jest błędem pomiaru: stała część zapytania o wypowiedź jest krótsza niż próg 512 tokenów (patrz `dokumenty/KOSZTY.md`). Tokeny podaje symulator według szacunku 2,2 znaku na token.','',
  '## 5. Czego nie zmierzono','',...dane.niezmierzone.map(x=>'- '+x),'']
writeFileSync(new URL('../wyniki/WYNIKI.md',import.meta.url),md.join('\n'))
console.log('zapisano wyniki/egzamin.json i wyniki/WYNIKI.md',w.ile,r.rozmow,b.powiedziane)
