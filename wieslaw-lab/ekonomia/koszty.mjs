// Kalkulator kosztów Wiesława. Same założenia i mnożenie: nic nie jest wysyłane, kupowane ani uruchamiane.
//   node wieslaw-lab/ekonomia/koszty.mjs            tabela na ekran
//   node wieslaw-lab/ekonomia/koszty.mjs --zapisz   zapis dokumenty/KOSZTY.md
// Cennik: one/modele/koszt.mjs (CENNIK, stan na 29.12.2026), źródła na końcu raportu. Liczba tokenów jest szacowana z liczby znaków
// (2,2 znaku na token, ostrożnie), więc każdą kwotę trzeba czytać jako rząd wielkości, a nie fakturę.
import {writeFileSync} from 'node:fs'
import {adapter,zadanieRozumienia,zadanieWypowiedzi,tokeny,CENNIKI,MIN_PAMIECI_TOKENOW} from '../adapter/modele.mjs'
import {LIMITY} from './budzet.mjs'
import {GRANICE_PAMIECI} from '../rdzen/pamiec.mjs'

export const UZYTKOWNICY=Object.freeze([2,10,100,1000,10000])
// Założenia, wszystkie do zmiany. udzialy mierzy egzamin (wyniki/egzamin.json); tu są wartości przyjęte do rachunku.
export const SCENARIUSZE=Object.freeze({
  oszczedny:{opis:'kilka pytań po treningu',dniWMiesiacu:12,wypowiedziDziennie:6,niejasne:.15,doWypowiedzi:.35,trafieniaPamieci:.15},
  typowy:{opis:'codzienna krótka rozmowa',dniWMiesiacu:20,wypowiedziDziennie:15,niejasne:.2,doWypowiedzi:.45,trafieniaPamieci:.25},
  intensywny:{opis:'długie rozmowy, do pół godziny dziennie',dniWMiesiacu:28,wypowiedziDziennie:60,niejasne:.25,doWypowiedzi:.5,trafieniaPamieci:.3}
})
export const ZALOZENIA=Object.freeze({
  godzinAktywnychNaDobe:16,pamiecDostawcyS:300,wyjscieRozumienia:40,wyjscieWypowiedzi:110,
  // Bieg: komunikaty z Voice Pack PL, obliczenia w telefonie, synteza na urządzeniu.
  wywolanWBiegu:0,rozpoznawanieMowy:0,syntezaMowy:0
})
const a=adapter('claude-haiku'),c=CENNIKI['claude-haiku']
const tura=kto=>({kto,tekst:'x'.repeat(GRANICE_PAMIECI.znakow)})
const zr=a.podglad(zadanieRozumienia(Array.from({length:GRANICE_PAMIECI.doModelu},(_,i)=>tura(i%2?'wieslaw':'osoba')),'x'.repeat(80)))
const zw=a.podglad(zadanieWypowiedzi('x'.repeat(80),['x'.repeat(110),'x'.repeat(60),'x'.repeat(70)]))
export const TOKENY=Object.freeze({
  rozumienieStale:tokeny(zr.system[0].text)+tokeny(JSON.stringify(zr.output_config.format)),rozumienieZmienne:tokeny(zr.messages[0].content),
  wypowiedzStale:tokeny(zw.system[0].text),wypowiedzZmienne:tokeny(zw.messages[0].content)
})
// Stała część trafia do pamięci dostawcy tylko wtedy, gdy ma co najmniej MIN_PAMIECI_TOKENOW i gdy poprzednie takie samo zapytanie było najwyżej 5 minut wcześniej.
const cieple=(wywolanMiesiecznie)=>1-Math.exp(-(wywolanMiesiecznie/(30*ZALOZENIA.godzinAktywnychNaDobe*3600))*ZALOZENIA.pamiecDostawcyS)
function cenaWywolania(stale,zmienne,wyjscie,pCieple){
  const zPamiecia=stale>=MIN_PAMIECI_TOKENOW
  const stalaCena=zPamiecia?pCieple*c.pamiecOdczyt+(1-pCieple)*c.pamiecZapis:c.wejscie
  return (stale*stalaCena+zmienne*c.wejscie+wyjscie*c.wyjscie)/1e6
}
export function koszt(osob,s){
  const wyp=osob*s.dniWMiesiacu*s.wypowiedziDziennie,rozumien=wyp*s.niejasne,wypowiedzi=wyp*s.doWypowiedzi*(1-s.trafieniaPamieci)
  const pR=cieple(rozumien),pW=cieple(wypowiedzi)
  const usd=rozumien*cenaWywolania(TOKENY.rozumienieStale,TOKENY.rozumienieZmienne,ZALOZENIA.wyjscieRozumienia,pR)
    +wypowiedzi*cenaWywolania(TOKENY.wypowiedzStale,TOKENY.wypowiedzZmienne,ZALOZENIA.wyjscieWypowiedzi,pW)
  // Bez ekonomii: każda wypowiedź to dwa wywołania, pełna historia 30 wypowiedzi w każdym, bez pamięci dostawcy i bez odpowiedzi lokalnych.
  const historia=tokeny('x'.repeat(30*150))
  const naiwnie=wyp*((TOKENY.rozumienieStale+TOKENY.rozumienieZmienne+historia)*c.wejscie+ZALOZENIA.wyjscieRozumienia*c.wyjscie+(TOKENY.wypowiedzStale+TOKENY.wypowiedzZmienne+historia)*c.wejscie+ZALOZENIA.wyjscieWypowiedzi*c.wyjscie)/1e6
  const sufit=osob*LIMITY.miesieczneUSD
  return {osob,wypowiedzi:wyp,wywolan:Math.round(rozumien+wypowiedzi),bezModelu:1-(rozumien+wypowiedzi)/wyp,pamiecDostawcy:pR,usd,pln:usd*c.kursNBP,naOsobeUSD:usd/osob,naiwnieUSD:naiwnie,sufitUSD:sufit,sufitPLN:sufit*c.kursNBP}
}
const f=(n,d=2)=>n.toLocaleString('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d})
export function raport(){
  const w=['# Koszty Wiesława','','Wygenerowane przez `node wieslaw-lab/ekonomia/koszty.mjs --zapisz`. **To rachunek z założeń, nie pomiar.** Żadne wywołanie płatne nie zostało wykonane.','',
    '## Założenia','',
    '| Założenie | Wartość |','|---|---|',
    '| Model | '+c.model+', cennik z dnia '+c.dzien+' |',
    '| Cena wejścia i wyjścia | '+f(c.wejscie)+' i '+f(c.wyjscie)+' USD za milion tokenów (zapytania do 100 tysięcy tokenów) |',
    '| Pamięć dostawcy | odczyt '+f(c.pamiecOdczyt,3)+' USD, zapis na 5 minut '+f(c.pamiecZapis,3)+' USD za milion tokenów; najmniej '+MIN_PAMIECI_TOKENOW+' tokenów w stałej części |',
    '| Kurs | '+f(c.kursNBP,4)+' zł za dolara (NBP, jak w `one/modele/koszt.mjs`) |',
    '| Tokeny | szacowane: 2,2 znaku polskiego tekstu na token |',
    '| Rozumienie, jedno wywołanie | stałe '+TOKENY.rozumienieStale+', zmienne '+TOKENY.rozumienieZmienne+', wyjście '+ZALOZENIA.wyjscieRozumienia+' tokenów |',
    '| Wypowiedź, jedno wywołanie | stałe '+TOKENY.wypowiedzStale+', zmienne '+TOKENY.wypowiedzZmienne+', wyjście '+ZALOZENIA.wyjscieWypowiedzi+' tokenów |',
    '| Kontekst rozmowy | najwyżej '+GRANICE_PAMIECI.doModelu+' ostatnie wypowiedzi po '+GRANICE_PAMIECI.znakow+' znaków, nigdy cała historia |',
    '| Bieg | '+ZALOZENIA.wywolanWBiegu+' wywołań modelu; komunikaty z Voice Pack PL, synteza i rozpoznawanie mowy na urządzeniu |',
    '| Limit na osobę | '+f(LIMITY.dzienneUSD)+' USD dziennie, '+f(LIMITY.miesieczneUSD)+' USD miesięcznie, '+LIMITY.naMinute+' wywołań na minutę |',
    '| Podatek | kwoty netto |','',
    'Stała część zapytania o wypowiedź ma około '+TOKENY.wypowiedzStale+' tokenów, czyli '+(TOKENY.wypowiedzStale<MIN_PAMIECI_TOKENOW?'**mniej niż próg pamięci dostawcy. Znacznik pamięci w `one/modele/dostawcy.mjs` nic tam dziś nie daje** i rachunek liczy ją po pełnej cenie':'więcej niż próg pamięci dostawcy')+'. Stała część rozumienia ('+TOKENY.rozumienieStale+' tokenów) próg przekracza.','',
    '## Scenariusze','',
    '| Scenariusz | Dni w miesiącu | Wypowiedzi dziennie | Niejasne dla reguł | Odpowiedzi do modelu | Trafienia pamięci |','|---|---|---|---|---|---|',
    ...Object.entries(SCENARIUSZE).map(([n,s])=>'| '+n+' ('+s.opis+') | '+s.dniWMiesiacu+' | '+s.wypowiedziDziennie+' | '+Math.round(s.niejasne*100)+'% | '+Math.round(s.doWypowiedzi*100)+'% | '+Math.round(s.trafieniaPamieci*100)+'% |'),'',
    '## Koszt miesięczny','']
  for(const [n,s] of Object.entries(SCENARIUSZE)){
    w.push('### '+n[0].toUpperCase()+n.slice(1),'','| Osób | Wypowiedzi | Wywołań modelu | Bez modelu | Ciepła pamięć dostawcy | USD | zł | USD na osobę | Bez ekonomii, USD | Twardy sufit limitów, USD |','|---|---|---|---|---|---|---|---|---|---|')
    for(const o of UZYTKOWNICY){const k=koszt(o,s);w.push('| '+o.toLocaleString('pl-PL')+' | '+k.wypowiedzi.toLocaleString('pl-PL')+' | '+k.wywolan.toLocaleString('pl-PL')+' | '+Math.round(k.bezModelu*100)+'% | '+Math.round(k.pamiecDostawcy*100)+'% | '+f(k.usd)+' | '+f(k.pln)+' | '+f(k.naOsobeUSD,4)+' | '+f(k.naiwnieUSD)+' | '+f(k.sufitUSD)+' |')}
    w.push('')
  }
  w.push('## Trening','','Trzygodzinny bieg: 0 wywołań modelu, 0 zł. Potwierdza to próba `egzamin/bieg.test.mjs` (symulacja, licznik wywołań adaptera równy zero). Rozmowa po biegu liczy się jak w tabelach wyżej.','',
    '## Czego rachunek nie obejmuje','','- Nagrań lektora do Voice Pack PL: nie zamówiono i nie wyceniono. Manifest podaje '+'liczbę tekstów i znaków do nagrania.','- Serwera, bazy i ruchu sieciowego One.','- Podatku VAT i zmian cennika.','- Prawdziwej liczby tokenów: poda ją dopiero dostawca (`usage` w odpowiedzi). Adapter ją zapisuje i z niej liczy budżet.','',
    '## Źródła cen','','- Cennik Claude: https://platform.claude.com/docs/en/about-claude/pricing (Haiku 5.5: 0,10 i 0,50 USD za milion tokenów do 100 tysięcy tokenów zapytania, powyżej 0,50 i 2,50)','- Pamięć podręczna zapytań, mnożniki i próg: https://platform.claude.com/docs/en/build-with-claude/prompt-caching (odczyt 0,1 ceny wejścia, zapis na 5 minut 1,25, próg 512 tokenów dla Haiku 5.5)','- Kurs: tabela NBP 251/A/NBP/2026, za `one/dokumenty/WIESLAW-WARIANTY.md`','- Stan cennika w repozytorium: `one/modele/koszt.mjs`, 29.12.2026. Z tego środowiska strony dostawcy nie dało się otworzyć (sieć ograniczona), więc ceny przed decyzją trzeba sprawdzić jeszcze raz.','')
  return w.join('\n')
}
if(process.argv[1]?.endsWith('koszty.mjs')){
  const r=raport()
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('../dokumenty/KOSZTY.md',import.meta.url),r)
  console.log(r.split('## Koszt miesięczny')[1].split('## Trening')[0])
}
