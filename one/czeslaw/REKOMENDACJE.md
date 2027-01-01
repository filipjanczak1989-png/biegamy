# Wariant bez rekomendacji treningowych Wiesława

Decyzja Dyrektora z 31.12.2026 do J17-01: nie ustalamy procentowego progu bezpieczeństwa medycznego. Wydanie ma mieć osobny wyłącznik rekomendacji, bez utraty dziennika, planowania, komunikacji i reszty One. Ten plik jest oceną wykonalności i listą zależności. O tym, czy wydanie wychodzi z rekomendacjami, decyduje Dyrektor.

## Ocena

Wariant jest wykonalny i jest zrobiony. Włącza go jedna linia konfiguracji serwera, bez zmiany bazy i bez drugiej budowy:

```json
{"wylaczone": ["wieslaw-rekomendacje"]}
```

Domyślnie rekomendacje są włączone, tak jak w 1.4.6. Powrót do 1.4.6 działa bez dodatkowych kroków, bo wyłącznik niczego nie zapisuje. Uwaga: 1.4.6 tej nazwy modułu nie zna i z nią w konfiguracji nie wstanie (komunikat „Nieznany moduł w konfiguracji”). Przed powrotem trzeba ją usunąć, a po powrocie rekomendacje znowu działają.

Cała rozmowa Wiesława działa dziś wyłącznie w laboratorium (`moduly.mjs`). Ten wyłącznik ma sens dopiero wtedy, gdy Dyrektor dopuści ją do Bety.

Czego ten wariant nie rozwiązuje: **J17-01 zostaje otwarte**. Wyłącznik zmniejsza skutek przeoczonego objawu, bo Wiesław nie namawia do treningu. Nie sprawia, że objaw zostanie rozpoznany. Plan od trenera osoba nadal widzi, tak samo jak bez Wiesława.

## Co się zmienia

| Zostaje | Znika |
|---|---|
| odczyt planu z rozpiską i tempem od trenera, dziennik, rekordy, starty, forma w liczbach | części „Rekomendacja” i „Hipoteza” w analizach |
| odpowiedzi o bólu, chorobie, 112 i kryzysie, co do słowa | ogólne rady: jak się rozgrzać, co jeść, ile spać, czy biegać w deszczu |
| blokada planu po alarmie, wstrzymanie kalendarza i wysyłki na zegarek, wyjaśnianie przyciskiem | propozycje zmian treningu: dodanie, przesunięcie, skrócenie, zamiana, cel tygodnia |
| skierowanie do trenera i lista tematów do rozmowy | prognoza wyniku One w rozmowie |
| propozycje: start, zawody, rezerwacja, zajęcia, notatka, preferencja, usunięcie treningu | puenta i wstęp pod analizą, bo bywały zachętą |
| wyjaśnienia pojęć („Co to jest TSB?”) | „Tak.” na początku odpowiedzi na „Czy mogę…?” |

Na prośbę o radę Wiesław mówi, że rekomendacje są wyłączone, co może powiedzieć i gdzie zmienić plan. Powitanie mówi to od razu. Plan zmienia się na ekranie „Plan i wykonanie”, dokładnie jak bez Wiesława.

## Zależności

| Część One | Czy zależy od rekomendacji | Uwagi |
|---|---|---|
| Dziennik, import, zegarek, telefon | nie | nie wołają silnika Wiesława |
| Plan trenera, własny plan, kalendarz, warsztat, generator planu | nie | generator jest narzędziem planowania, a nie Wiesława; działa dalej |
| Wiadomości, oceny, odpowiedzi trenera | nie | |
| Odznaki, akcje, społeczność | nie | |
| Alarmy (`straz.mjs`, `bezpieczenstwo.mjs`, `zagrozenia.mjs`, `kryzys.mjs`) | nie | stoją przed filtrem rad i za nim; filtr nie dotyka odpowiedzi o zdrowiu |
| Wstrzymanie planu i eksportu do Intervals po alarmie | nie | zależy od rozmowy Wiesława (alarm powstaje tylko w niej), nie od rekomendacji |
| Rozmowa Wiesława (`czeslaw-rozmowa`) | rekomendacje są jej częścią | wyłączenie całej rozmowy wyłącza też rozpoznawanie objawów, więc to nie jest zamiennik tego wariantu |
| Podpowiedzi i odprawa Wiesława | częściowo | zostają, bez rad w treści |
| Haiku (eksperyment, domyślnie wyłączony) | tak | odpowiedź modelu o treningu dostaje zdanie o wyłączeniu |
| World, lustra, prowadzenie ćwiczeń | nie | komentarze gry i liczenie powtórzeń nie są radą treningową Wiesława; pytanie zadane stamtąd przechodzi przez ten sam filtr |
| Inteligentna siłownia (`studio-os-silownia`) | nie | proponuje ciężary na własnym ekranie i ma własny wyłącznik; w Becie jest zamknięta |

## Jak to działa

`rekomendacje.mjs` stoi za silnikiem i za warstwą bezpieczeństwa. Przepuszcza odczyty, a z odpowiedzi wycina zdania, które mówią, jak trenować. Gdy nic nie zostaje, odpowiada zdaniem o wyłączeniu. Zdanie o zdrowiu nie wypada nigdy. Propozycja rady nie powstaje, a taka, która czekała przed wyłączeniem, znika z listy i nie da się jej zatwierdzić.

Rada zapisana słowami, których lista nie zna, może przejść. Dlatego filtr nie jest dowodem, że żadna rada nie padnie, tylko obroną w drugiej linii: pierwszą są części odpowiedzi oznaczone przez silnik jako rekomendacja. Zmierzone na pytaniach z repozytorium: wynik i lista w `koordynacja/MAPA-1.4.7.md`.

Próby: `czeslaw-rekomendacje.test.mjs`. Usterki kontrolne: `mutacje-wieslawa.mjs`.
