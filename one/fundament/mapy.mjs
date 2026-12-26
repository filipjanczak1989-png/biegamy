import {writeFileSync} from 'node:fs'
import {ODCZYTY,PROPOZYCJE} from '../czeslaw/narzedzia.mjs'
import {wiedza} from '../czeslaw/wiedza.mjs'
const zapisz=(plik,s)=>writeFileSync(new URL(plik+'.md',import.meta.url),s.trim()+'\n')
zapisz('WIEDZA','# Wiedza sportowa · '+wiedza.length+' kart\n\n'+new Set(wiedza.map(x=>x.dzial)).size+' działów. Autorskie objaśnienia edukacyjne. Pewność to ocena redakcyjna ogólnej zasady, niezależna od oceny zdrowia konkretnej osoby. Pod kartą stoją numery publikacji, bez odnośników. Daty dotyczą przeglądu treści karty.\n\n'+wiedza.map(w=>[
 '## '+w.dzial+' · '+w.nazwa,'Kod `'+w.id+'` · '+w.przejrzano+' · pewność '+w.pewnosc,w.prosto,w.glebiej,'**Zastosowanie** '+w.kiedy,'**Ograniczenia** '+w.ograniczenia,'**Wskaźniki** '+w.metryki,w.zrodla.map(z=>z.replace(/^pubmed:/,'PubMed ').replace(/^pmc:/,'').replace(/^doi:/,'DOI ')).join(' · ')
].join('\n\n')).join('\n\n'))
const kod=f=>'\n\n```js\n'+String(f)+'\n```\n'
zapisz('NARZEDZIA',`# Katalog One · ${Object.keys(ODCZYTY).length} odczytów i ${Object.keys(PROPOZYCJE).length} propozycji

Wygenerowany z czeslaw/narzedzia.mjs. Funkcja q dostaje dzień warszawski dzis i argument arg. Pierwszy blok przy każdym odczycie tworzy parametry polecenia, drugi ogranicza wynik odpowiedzi 200. Widok tygodniowy zostawia zakres, dzień, typy, wersje i do 21 jednostek z wykonaniem. Wybierz bierze tylko nazwane pola, lista dodatkowo ogranicza liczbę rekordów. Brak lub odmowa to brak danych. Rola jest warunkiem wstępnym. Osobowość, relacja, zgody i polecenie serwera nadal ograniczają dostęp.

Plan czytamy przez plan-tygodnia, historię przez ostatnie-treningi i dziennik-dalej. Raport tygodniowy powstaje z planu i dziennika, miesiąc z okresu. Okresy porównuje sport.mjs i wariant.mjs. Interwały obsługują odcinki, regularność trendy i forma. Grafik podaje stan miejsc w chwili odczytu. W World odczyt wyników jest oddzielony od tekstowego projektu ustawień kamery. Raport i kamera nie są poleceniami zapisu.

## Odczyty i symulacje
`+Object.entries(ODCZYTY).map(([k,x])=>'\n### '+k+' → '+x.typ+'\n\n'+x.role.join(', ')+(x.cel?' · dopuszcza cel trenera po sprawdzeniu zgód':'')+(x.zdrowie?' · zdrowie, bez historii':'')+kod(x.q)+kod(x.wynik)).join('')+
'\n## Propozycje\n\nParametry przechodzą przez sprawdzPropozycje. Poniżej konstruktor polecenia i opis przedstawiany użytkownikowi. Wykonanie wymaga zatwierdzenia po stronie One, aktualnej sesji i zgodnych wersji tam, gdzie polecenie wymaga wersji.\n'+Object.entries(PROPOZYCJE).map(([k,x])=>'\n### '+k+' → '+x.typ+'\n\n'+x.role.join(', ')+' · pola '+Object.keys(x.pola).join(', ')+kod(x.polecenie)+kod(x.opis)).join(''))
