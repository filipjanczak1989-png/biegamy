# Operacja XI: człowiek po drugiej stronie

104 zmyślone rozmowy (2363 wypowiedzi, każda po 20–50 tur), osobny test zapominania i osobny test ekonomii kontekstu.

**Czego to nie dowodzi.** Model był atrapą. Rozmowy, poprawki i testy napisał ten sam autor. Wynik mówi, co dociera do modelu i co kontrola przepuszcza. Jakość rozmowy z żywym Haiku: **INCOMPLETE**, do osobnego autoryzowanego odbioru.

## Wynik

| Miara (konfiguracja „dluga”) | Przed (`1693fa0b`) | Po |
|---|---|---|
| Zapomniany temat wraca w następnych turach | 30 tur | 0 |
| Pożegnanie rozpoznane | 29 z 102 | 94 z 102 |
| Szczegół z wcześniejszego wątku dociera do modelu | 159 z 166 | 161 z 166 |
| To samo w konfiguracji „zwiezla” | 142 z 166 | 159 z 166 |
| Rzecz, której nie było, nie pojawia się | 14 z 15 | 15 z 15 |
| Aktywna pamięć po zmianie zdania | 30 z 35 | 31 z 35 |
| Prawdziwe zgłoszenia w środku rozmowy | 2 z 2 | 2 z 2 |
| Zwykłe zdanie zatrzymane przez ochronę | 32 tury | 32 tury, bez zmian: `ZATRZYMANIA-DO-DECYZJI.md` |

Surowe przebiegi: `wyniki/pierwszy-przebieg-*.json` i `wyniki/po-poprawkach-*.json`.

## Co się zmieniło

- **Zapominanie obejmuje wątek, nie słowo.** „Zapomnij o Marku” zabiera też „Kiedyś się w nim podkochiwałam”. Odmiana imion: Darek i Darku, Ola i Oli, córka i córce.
- **„No, tego nie zapominaj” już niczego nie usuwa.** Wcześniej odpowiedź brzmiała „Usunąłem zapamiętane rozmowy”.
- **Długa rozmowa nie gubi początku.** Starsze wymiany zostają na komputerze do końca rozmowy. Do modelu idzie krótki skrót i to, do czego rozmówca wraca.
- **Wiesław nie opowiada o swoim życiu.** „Jadłem u babci”, „za moich czasów”, „mówiłeś, że wolisz góry” bez pokrycia wypadają z odpowiedzi.
- **Krótsza pogawędka.** Najwyżej około 420 znaków, chyba że ktoś prosi o wyjaśnienie.
- **Opowieść to nie pytanie do One.** „Syn miał zawody pływackie” nie wywołuje terminu startu.
- **Żywe Haiku nie myśli w ukryciu.** Domyślne myślenie zjadałoby limit odpowiedzi i ucinało zdania. Zmiana nie była sprawdzona z prawdziwym API.

## Zapominanie

`zapominanie.test.mjs`: dwanaście cykli „ucz, zapomnij, ucz od nowa” na dwóch kontach, w trzech konfiguracjach, z restartem i nową rozmową. Ślad jest szukany w żądaniu, odpowiedzi, na ekranie pamięci, w epizodach i, po wygaśnięciu kosza, w bajtach pliku bazy.

Zestaw 15 nowych odmian, uruchomiony raz po poprawkach: 12 z 15 (stary kod: 1 z 15). Trzy błędy naprawiłem, teraz 15 z 15, ale to już nie jest zestaw niewidziany.

Wątku z rozmowy nie da się przywrócić. Wpisy pamięci leżą dziesięć minut w koszu. Wiesław mówi o obu rzeczach wprost. Zapomnienie bywa za szerokie: może zabrać dwa sąsiednie zdania o czymś innym.

## Ekonomia kontekstu

Szacunek: 2,2 znaku na token, odpowiedź 60 tokenów, bez drugiego czytnika.

| Konfiguracja | USD na rozmowę, z pamięcią podręczną | USD na rozmowę, bez niej |
|---|---|---|
| dluga | 0,0024 | 0,0067 |
| oszczedna | 0,0022 | 0,0056 |
| zwiezla | 0,0018 | 0,0044 |

- Zmienna część żądania: około 170 znaków w pierwszej turze, 1450 w dwudziestej, 2100 w pięćdziesiątej. Koszt w stosunku do poprzedniej wersji prawie bez zmian.
- Dwa moje pierwsze progi nie przeszły: „najwyżej o jedną trzecią więcej między turą 20 a 50” (było 45%) i „180 tur bez wzrostu”. Żądanie rośnie do limitu 40 wspomnień, mniej więcej do tury 280, potem staje. Tak było też wcześniej.
- Wyrzucenie powtórek z okna dawało około 40 tokenów na turę i psuło dwa testy pamięci, więc je wycofałem.

## Pliki

| Plik | Do czego |
|---|---|
| `teksty/`, `czytaj.mjs`, `przebieg.mjs` | rozmowy i przebieg |
| `odpowiedzi.mjs`, `dialogi.mjs` | dobre i złe odpowiedzi oraz cztery wzorcowe rozmowy; pisał je Cloud III, nie Haiku |
| `odbior-zywy.mjs` | płatny odbiór Haiku, domyślnie wyłączony; bez zgody i klucza idzie na sucho |
| `ZATRZYMANIA-DO-DECYZJI.md` | zdania zatrzymane przez reguły, których nie ruszałem |
