// Kontrakt odznak dla 1.4.7 i tabela 26 odznak okresowych, z kodu, audytu i symulacji: node one/sport-science/odbior/generuj-sb6.mjs. Test pilnuje zgodności.
import {readFileSync,writeFileSync} from 'node:fs'
import {KONTRAKT_OKRESOW,REGULY,ODZNAKI} from '../odznaki-okresy.mjs'
import {WARIANTY,WLACZONE} from '../odznaki-z-biegow.mjs'
const P=p=>new URL(p,import.meta.url),J=p=>JSON.parse(readFileSync(P(p),'utf8'))
const badanie=(({przypadki,...b})=>b)(J('../dostawa-odznaki/badanie-progu.json')),audyt=J('../audyt-odznak.json'),sym=J('../dostawa-odznaki/piec-lat.json'),a=new Map((Array.isArray(audyt)?audyt:audyt.odznaki??Object.values(audyt)[0]).map(x=>[x.id,x]))
// Dlaczego odznaka znika, gdy nikt nie otworzy aplikacji w porę.
const UWAGA={bez_skipa:'może przepaść nawet w tym samym tygodniu, gdy pojawi się dłuższa przerwa',rakieta:'zależy od średniego tempa tygodnia, więc może przepaść po następnym biegu'}
export const kontrakt=()=>({kontrakt:KONTRAKT_OKRESOW,stan:'zatwierdzone przez Dyrektora 31.12.2026, do odbioru Klaudiusza I; nic nie jest włączone w produkcie',podstawa:'codex/claudius-stabilizacja-133 @ 62696d5b',
  zasady:['O osiągnięciu decyduje data wykonania treningu.','Data importu i otwarcia aplikacji nie ma znaczenia.','Zdobyte odznaki zostają w gablocie.','Jeden wysiłek z kilku urządzeń liczy się raz.','Pierwsze przeliczenie z historii nie zasypuje powiadomieniami.','Zamiast tego jest jedno podsumowanie odzyskanych osiągnięć, z listą.','Odznaki z danych zdrowotnych są wstrzymane do odbioru prywatności.','Zamrożone wyniki historycznych akcji są nienaruszone.'],
  dostawa:[
    {latka:'01-dziewiec-odznak.patch',zakres:'fakty dla dziewięciu odznak, warunki bez zmian; pięć działa, cztery wstrzymane',decyzja:'zatwierdzona 31.12.2026',wstrzymane:['kiepski_dzien','7_usmiechow','wieczny_optymista','pierwszy_koment'],odznaki:{
      pierwszy_koment:'pierwszy własny komentarz pod treningiem',kiepski_dzien:'jedna ocena „ciężko”','7_usmiechow':'siedem ocen „dobrze” lub „świetnie”',wieczny_optymista:'dziesięć ocen „dobrze” lub „świetnie”',
      pierwszy_start:'pierwszy zapis na zawody',pliszka:'przyjęte zaproszenie do znajomych',stary_druh:'znajomość dłuższa niż rok',coach_whisperer:'50 wiadomości w rozmowie z trenerem, w obie strony',spam_friend:'100 wiadomości do jednej osoby'}},
    {latka:'02-odznaki-okresowe.patch',zakres:'26 odznak tygodniowych i miesięcznych według daty aktywności',decyzja:'zatwierdzona 31.12.2026, z całej dostępnej i uprawnionej historii',wymaga:'01',wlaczenie:'osobne polecenie operatora; samo wgranie kodu nic nie zmienia',wycofanie:'usuwa tylko wiersze dopisane przez przeliczenie'}],
  pominiete:['odznaka urodzinowa','kliknięcia w logo'],
  okresy:{tydzien:Object.keys(REGULY.tydzien),miesiac:Object.keys(REGULY.miesiac),strefa:'Europe/Warsaw',tydzienOd:'poniedziałek'},
  gwarancje:['warunek sprawdzany po każdej aktywności, w kolejności dat aktywności','data odznaki to dzień aktywności, która spełniła warunek','kolejność importu, telefon i chwila otwarcia aplikacji nie zmieniają wyniku','odznaka raz zdobyta nie znika i nie zmienia daty','powtórzony import nie daje drugiej odznaki','jeden wysiłek liczy się raz, nawet z trzech urządzeń'],
  propozycjeWylaczone:{wlaczone:WLACZONE,warianty:Object.fromEntries(Object.entries(WARIANTY).map(([id,w])=>[id,Object.fromEntries(Object.entries(w).map(([k,v])=>[k,{opis:v.opis,zalecany:!!v.zalecany}]))]))},
  pytanieOZegar:{decyzja:'zatwierdzona przez Dyrektora',plik:'dostawa-odznaki/03-przestawiony-zegar.patch',godziny:[1,3],tolerancjaStartuS:120,dystans:'5% albo 300 m',czas:'1% albo 10 s',laczySamo:false,pytanNa500OsobPrzez5Lat:596,wSymulacjiZbednych:0},
  badanieProgu:badanie,symulacja:sym})
export const tabela=()=>`# 26 odznak tygodniowych i miesięcznych

Opracowanie Cloud II (\`307a5c1a\`). Słowo „dziś” oznacza zachowanie sprzed przeliczenia, czyli 1.4.6 i 1.4.7 przed poleceniem \`wlacz\` ([procedura](../heritage/PRZELICZENIE-ODZNAK.md)).

Dziś aplikacja pyta tylko o bieżący tydzień i bieżący miesiąc, i tylko w chwili otwarcia. Kto otworzy ją po niedzieli albo po końcu miesiąca, traci odznakę zdobytą wcześniej. Kolumna „przepadło” pochodzi z symulacji: ${sym.osob} zmyślonych osób, ${sym.lat} lat. Nawyki zaglądania do aplikacji są założeniem, więc to nie jest prognoza dla prawdziwych osób.

| Odznaka | Warunek | Okres | Przepadło dziś | Uwaga |
|---|---|---|---:|---|
${ODZNAKI.map(id=>`| ${a.get(id).nazwa} (\`${id}\`) | ${a.get(id).opis} | ${REGULY.tydzien[id]?'tydzień':'miesiąc'} | ${sym.straconePoOdznakach[id]??0} | ${UWAGA[id]??''} |`).join('\n')}

Według daty aktywności nie przepada żadna z nich. Warunki są te same.
`
if(process.argv[1]?.endsWith('generuj-sb6.mjs')){writeFileSync(P('../kontrakt-odznaki.json'),JSON.stringify(kontrakt(),null,1)+'\n');writeFileSync(P('../ODZNAKI-OKRESOWE.md'),tabela())}
