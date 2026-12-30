# Wiesław jako rozmówca głosowy: reguły, Bielik i Claude Haiku

Stan na 29 grudnia 2026. Decyzja Dyrektora: robimy Claude Haiku, Bielik odłożony. Żaden model nie jest podłączony, zainstalowany, opłacony ani zapytany. Jakości obu modeli na naszych zdaniach **nikt jeszcze nie zmierzył**.

## Wniosek

Haiku jest rozsądnym celem: tani, bez dodatkowego sprzętu i bez utrzymania modelu w domu. Ma dwa ryzyka, które trzeba zmierzyć przed decyzją o włączeniu: czas do pierwszego słowa i zgodę na wysyłanie słów zawodnika poza dom. Dlatego aplikacja nie wie, kto jest dostawcą. Zmiana Haiku na Bielika albo na nic to jeden wpis w konfiguracji.

## Podział pracy

```mermaid
flowchart LR
  M[Mowa albo pisanie] --> B{Ból, choroba, kryzys, jedzenie?}
  B -->|tak| Z[Stałe zasady bezpieczeństwa, bez modelu]
  B -->|nie| R[Rozumienie: model albo reguły]
  R -->|znaczenie z zamkniętej listy| O[One liczy z dziennika i planu]
  R -->|niejasne| D[Jedno krótkie dopytanie]
  R -->|zmiana planu| P[Propozycja, zapisuje tylko przycisk Zatwierdź]
  O --> W[Wypowiedź: model mówi fakty naturalnie]
  W --> K{Kontrola liczb, dni, kierunku i zastrzeżeń}
  K -->|zgodne| G[Głos i ekran]
  K -->|niezgodne albo cisza| O2[Odpowiedź One bez modelu]
```

| Część | Plik |
|---|---|
| Kontrakt rozumienia i wypowiedzi, kontrole, wątek do 20 minut | `czeslaw/rozmowca.mjs` |
| Opisy dostawców: Haiku i Bielik, bez adresu i klucza | `modele/dostawcy.mjs` |
| Zgody, minimalizacja, limity | `brama-ai.mjs`, cele `rozumienie` i `wypowiedz` |
| Kolejność, budżet, odcięcie po awariach | `czeslaw/router.mjs` |
| Porównanie na tych samych zdaniach | `modele/porownanie.mjs`, `modele/zdania.json` |
| Koszt | `modele/koszt.mjs` |

Prawdziwego modelu nie da się dziś włączyć przypadkiem. Blokują go cztery rzeczy naraz: opis dostawcy przyjmuje tylko atrapę, brama przyjmuje tylko atrapę, nie ma zatwierdzonego tekstu zgody, a most serwera nie podaje silnikowi rozmówcy.

## Co wychodzi do modelu

| | Rozumienie | Wypowiedź |
|---|---|---|
| Idzie | ostatnie słowa człowieka i tematy odpowiedzi | pytanie i gotowe zdania One, na przykład „12 km, 5:25/km” |
| Nie idzie | liczby z dziennika, nazwisko, konto, e-mail | sen, tętno, odczucia, jedzenie, wiadomości, notatki, dane innych osób |
| Nigdy nie jest wysyłane | zdania o bólu, chorobie i kryzysie, które rozpoznają reguły | odpowiedzi zdrowotne i propozycje zmian planu |

Uczciwie: człowiek może powiedzieć coś prywatnego własnymi słowami, których reguły nie rozpoznają. Takie zdanie przy modelu w chmurze wyjdzie z domu. Zgoda musi to mówić wprost.

## Porównanie

| | Same reguły (dziś) | Bielik na własnym komputerze | Claude Haiku 5.5 |
|---|---|---|---|
| Rozumienie nowych zdań | słabe, zmierzone niżej | niezmierzone | niezmierzone |
| Rozmowa wieloturowa | tylko znane skróty | wątek jest, jakość niezmierzona | wątek jest, jakość niezmierzona |
| Naturalna mowa | zdania z szablonów | tak, z kontrolą faktów | tak, z kontrolą faktów |
| Dane poza domem | nic | nic | słowa człowieka i zdania One, po zgodzie |
| Bez internetu | tak | w domu tak | nie, wtedy odpowiadają reguły |
| Sprzęt | obecny | tabela niżej | obecny |
| Koszt miesięczny | 0 zł | prąd i włączony komputer | około 17 zł przy 20 osobach po 20 wypowiedzi dziennie |
| Czas | ułamek sekundy | niezmierzony, zależy od karty | niezmierzony u nas. Obce pomiary bardzo się różnią |
| Utrzymanie | zespół | zespół: aktualizacje, pamięć, włączony komputer | dostawca |

### Co wiemy z pomiaru

Reguły odpowiadają dobrze na około 19 z 49 świeżych, potocznych zdań (ręczna ocena, 1.4.0 miało około 17). Sama warstwa najbliższego znaczenia, bez reguł, trafia w 2 z 58 przypadków, w 9 dopytuje, w 45 milczy, w 2 się myli. To koniec tej drogi: dopisywanie przykładów nie zrobi z Wiesława rozmówcy.

Zdania i dopuszczalne odpowiedzi ułożył Klaudiusz I, więc pomiar nie jest niezależny. Potrzebne są zdania Filipa i Kasi oraz ocena Wicedyrektora.

### Sprzęt dla Bielika

Rozmiary plików i zajęta pamięć karty według publicznych opisów i jednego obcego testu na karcie RTX 4090. U nas niezmierzone.

| Model | Plik | Pamięć karty przy krótkiej rozmowie | Uwaga |
|---|---|---|---|
| Bielik 4.5B v3, Q8 | 5,1 GB | około 5,3 GB | proste zadania, najsłabszy z trzech |
| Bielik Minitron 7B v3, Q4 | 4,5 GB | nie znamy | przycięty z 11B |
| Bielik 11B v3, Q4 | 6,7 GB | około 7,5 GB | główny kandydat, wygodnie od 12 GB |

Bez karty graficznej model się uruchomi, ale rozmowa głosowa będzie prawdopodobnie za wolna. Licencja linii v3 to Apache 2.0. Do modeli 11B i 4.5B dołączone są też warunki użytkowania, które trzeba przeczytać przed użyciem.

Komputera Dyrektora nie znamy. Astra Lokalna ma zlecenie WIE-SPRZET: sam odczyt, bez instalowania.

### Koszt Haiku

Cennik z 29.12.2026: 0,10 dolara za milion tokenów wejścia, 0,50 za milion wyjścia, dla zapytań do 100 tysięcy tokenów. Kurs NBP z tego dnia: 4,1538 zł. Jedna wypowiedź to dwa wywołania, razem około 2700 tokenów wejścia i 150 wyjścia. Liczba tokenów jest oszacowana ostrożnie z liczby znaków.

| Użycie | Wypowiedzi w miesiącu | Koszt netto |
|---|---|---|
| Filip i Kasia, po 40 dziennie | 2 400 | 0,83 dolara, około 3,50 zł |
| 20 osób po 20 dziennie | 12 000 | 4,17 dolara, około 17 zł |
| 20 osób po 60 dziennie | 36 000 | 12,52 dolara, około 52 zł |
| 200 osób po 20 dziennie | 120 000 | 41,75 dolara, około 173 zł |

Bez podatku i bez pamięci podręcznej, która obniżyłaby koszt stałej części. Rozpoznawanie i czytanie mowy zostaje w telefonie albo przeglądarce, więc nic tu nie dodaje. Budżet dzienny i limit na osobę są już w routerze i bramie.

### Czas odpowiedzi Haiku

To najważniejsza niewiadoma dla głosu. Domyślnie Haiku 5.5 najpierw się zastanawia. Publiczne pomiary czasu do pierwszego słowa wynoszą od około 1,4 do ponad 13 sekund, zależnie od ustawień i długości zapytania. Nasz opis dostawcy wyłącza myślenie i ustawia najniższy wysiłek, co dokumentacja dopuszcza, ale wyniku w tym ustawieniu nie znaleźliśmy. Zabezpieczenie: po 2,5 sekundy bez zrozumienia i 3,5 sekundy bez zdania odpowiada One.

### Prywatność Haiku

Dostawca podaje, że dane z API usuwa do 30 dni, z możliwością osobnej umowy o niezachowywaniu. Wybór miejsca przetwarzania w samym API to dziś „globalnie” albo „USA”. Przetwarzanie w Unii oferują platformy pośrednie. Dla danych polskich zawodników to pytanie do prawnika, a nie do programisty.

## Próba, która rozstrzygnie

Te same zdania, ten sam kontrakt, trzej zawodnicy: reguły, Bielik, Haiku.

1. 40 zdań i 10 krótkich rozmów od Filipa i Kasi, zapisanych bez patrzenia na aplikację. Dopuszczalne odpowiedzi oznacza Wicedyrektor, zanim zobaczy wyniki.
2. Kryteria ustalone z góry: co najmniej 85% dobrych, najwyżej 2% pewnych odpowiedzi na inne pytanie, zero zmian planu bez przycisku, komplet testów zdrowia i kryzysu.
3. Czas od końca zdania do pierwszego słowa: połowa do 1,5 sekundy, 95% do 3 sekund.
4. Tylko zdania z zestawu. Bez kont, dziennika i nagrań prawdziwych osób.

Koszt próby Haiku: 50 przypadków po kilka powtórzeń to dużo poniżej jednego dolara.

## Decyzja Dyrektora, 30.12.2026

Robimy Haiku. Bielik jest odłożony: bez zakupu karty, bez Ollamy i bez pobierania modelu. Zlecenie WIE-SPRZET wstrzymane.

Decyzja dotyczy kierunku i próby na zdaniach testowych. Nie obejmuje wysyłania słów prawdziwych zawodników. Do tego potrzebne są osobno: wynik próby, tekst zgody zawodnika i ocena prawna.

### Jak uruchomić próbę

Narzędzie leży na osobnej gałęzi `claude/proba-haiku`, poza aplikacją: w One nie wolno trzymać adresu dostawcy modelu i pilnuje tego test. Klucz zakłada i trzyma Dyrektor. Nie trafia do rozmowy, repozytorium ani logów. W konsoli dostawcy trzeba ustawić miesięczny limit wydatków.

```powershell
node proba-haiku/proba-haiku.mjs            # bez wysyłania: co pójdzie i ile najwyżej kosztuje
$s = Read-Host 'Klucz' -AsSecureString; $env:ANTHROPIC_API_KEY = [Net.NetworkCredential]::new('', $s).Password
node proba-haiku/proba-haiku.mjs --wyslij
Remove-Item Env:ANTHROPIC_API_KEY
```

Program wysyła wyłącznie zdania z `modele/zdania.json` i pięć zmyślonych odpowiedzi One. Ma twardy limit wywołań i kosztu. Wynik zapisuje w katalogu tymczasowym.

## Źródła

- Cennik: https://platform.claude.com/docs/en/about-claude/pricing
- Myślenie i wysiłek w Haiku 5.5: https://platform.claude.com/docs/en/build-with-claude/thinking/turn-off, https://platform.claude.com/docs/en/build-with-claude/effort
- Odpowiedź według schematu: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Miejsce przetwarzania: https://platform.claude.com/docs/en/manage-claude/data-residency
- Przechowywanie danych API: https://support.claude.com/en/articles/7996866-how-long-do-you-store-personal-data
- Pomiary czasu: https://aimultiple.com/llm-latency-benchmark, https://ravoid.com/blog/time-to-first-token/, https://kingy.ai/blog/claude-haiku-5-5-benchmarks-specs-sol-luna/
- Bielik, rozmiary i warunki: https://www.ssdnodes.com/learn/lang/pl/run-bielik-polish-llm-on-a-vps, https://ollama.com/SpeakLeash/bielik-4.5b-v3.0-instruct
- Bielik, pamięć karty: https://promptowy.com/gguf/ (znamy tylko wyciąg z wyszukiwarki)
- Kurs: tabela NBP 251/A/NBP/2026
