# Never Lose a Run IV • niezależna weryfikacja 1.4.6

**Wstrzymać integrację głosu.** Podstawowe One ma oddzielny odbiór. Zgodnie z instrukcją Klaudiusza I w `one/koordynacja/INTEGRACJA-ONE-BUTTON.md` to wydanie nie zawiera eksperymentalnej rozmowy. Weryfikuję wyłącznie w laboratorium. Bez zmian produktu, nagrań, kont rzeczywistych, modelu zewnętrznego ani opłat.

## RC XXII i ONE BUTTON

Przeczytane README i http.mjs Wicedyrektora z `ced69355662e1ccd8e4a5c2ca33033fd6ef6773e`. Własna implementacja prób. [Pełna macierz](races.csv) i [logi](logs/).

| Próba | Przed 37a9e98184e3e5138235915afaaab0a5eeb0c188 | Po 43db1d1b955964c495945271ef8777aa05f1949a |
|---|---:|---:|
| HTTP, pokój i drugi czytnik | 7/11 | 11/11 |
| Strona demonstratora w Chromium 156 | 15/27 | 18/27 |

**XXII-01 na serwerze PASS.** Dla STOP, cofnięcia zgody, przerwania i usunięcia rozmowy w trakcie odczytu przed poprawką 4/4 wywołania starej tury, 4/4 powroty znacznika. Po poprawce 0/4, 0/4 i brak starej odpowiedzi. Anulowanie podczas pracy modelu wywołało abort, spóźniona odpowiedź atrapy ignorującej sygnał została odrzucona. Spóźniony alarm nadal włącza ochronę. Przerwanie innego konta nie anuluje badanego. Pomiar alarmu dotyczy stanu w pokoju, bez audytu trwałości treści alarmu.

### Reprodukcje dla Klaudiusza Cloud III

W każdej próbie nowy pokój SQLite w RAM, strona demonstratora na loopback, profil testowy Filip, zgoda na tekst, aktywna sesja. Pytanie „Mój rower to Szafir.” przez „Wolę napisać” przy włączonym sterowniku głosu. Stan po 650 ms od zwolnienia bariery. Syntetyczne zdarzenia Web Speech i TTS. Pole history oznacza obecność znacznika w kolejnym pytaniu tego samego konta po ponownej zgodzie. W events końcowe reader/model/ask@filip to sonda historii. calls liczy wywołania modelu przed sondą. Przypadek offline to odcięcie sieci Chromium i STOP po rozpoczęciu operacji. Browser może nadal otrzymać odpowiedź wcześniej otwartego żądania.

| Priorytet, reprodukcja | Obserwacja po poprawce | Warunek odbioru |
|---|---|---|
| P0, mic × stop/offline | Wstrzymać available(), wykonać STOP, zwrócić available. W obu próbach start rozpoznawania po STOP. W sterownik.mjs rozpocznij sprawdza sesja, a stop unieważnia turę. | Zero startów po STOP aż do świadomego wznowienia. |
| P1, reader/model × profile | Przytrzymać etap, przełączyć na Kasię i zwolnić. W rozmowa.mjs onchange odczytuje już nowe konto. Wysłano interrupt:kasia. Filip zachował znacznik w 2/2, po czytniku wystartował model. Brak starej odpowiedzi na ekranie Kasi. | Anulować turę powiązaną z poprzednią sesją. Nie przerywać pracy Kasi. |
| P1, reader/model × offline | STOP wycisza urządzenie, serwer bez potwierdzonego anulowania kończy turę. 2/2 znaczniki po stronie Filipa. | Rozróżniać lokalny STOP oraz potwierdzenie serwera. Uzgodnić wygasanie lub zatwierdzanie tury po utracie łączności. Odłączenie nie może gwarantować wycofania już dostarczonych danych. |
| P1, reader/model × revoke | Po HTTP revoke i stale nadal „przetwarzam” i aktywny odbiornik poleceń w obu próbach. Brak znacznika. | Zakończyć oczekiwanie lokalnie. Zgoda dotyczy tekstu do modelu, osobno uzgodnić kontynuację mikrofonu lokalnego. Test ostrożnie wymaga jego zamknięcia. |
| P1, delivery × revoke | Zatrzymać dostarczenie już gotowego JSON w fetch, cofnąć zgodę, poczekać na potwierdzenie i oddać JSON. Stara odpowiedź widoczna i odczytana. | Po zmianie zgody odrzucić starą odpowiedź przed ekranem i TTS. |

Usunięcie rozmowy i przycisk przerwania przeszły wszystkie dotyczące ich próby Chromium. Podwójne onend po przerwaniu lektora nie wznowiło starej tury. Osobna regresja [20 testów](logs/43db1d1b-audio.log) bez nakładania audio.patch dała 15 PASS. Nie sumować nakładających się prób. Poza B1 powyżej, B2 tekstowy STOP w trakcie czekania nie uruchamia zatrzymania, B5 przerwanie lektora ochrony przywraca nasłuch, B6 audio-capture bez end nie wywołuje porzucenia adaptera, A8 brak włączonego przerywania głosem w konfiguracji strony. A8 wymaga decyzji po ocenie echa na sprzęcie. Brak pomiaru sprzętowego, testu Haiku i potwierdzenia zatrzymania treningu Native Run.

## One

Kontrola robocza `b548f048cb93ce0ce4ce1e57b4134fc227068ff2`. Kandydat techniczny `89af1372c5be677d8138c7fb42779bc0fb2f0b5b`. [Stan nominacji](logs/registry.log). Wyniki dotyczą konkretnych commitów.

- [INT-08](logs/89af1372-legacy.log) 6/6 dla ochrony obcego wpisu, zachowania identyfikatorów i ciągłości informacji. W starszej próbie rygorystyczne wymaganie zachowania licznika dało 1/6. W obu wersjach 5/5 niezerowych liczników znika po restarcie i wraca po 61 wirtualnych minutach oraz synchronizacji. W kandydacie 5/5 ma w międzyczasie sprawdzamy=true. Stan zastępczy potwierdzony na API, treść w centrum.mjs sprawdzona w kodzie. Dokładna trwałość liczby nadal FAIL. H0 bez ostrzeżenia.
- [Synchronizacja](logs/89af1372-sync.log) 23/24. S14 otwarte zgodnie z kontraktem zgody. godzina 06:15 wywołuje HTTP 400, nic nie wysłano. S15 kadencja 174 w opisie z celem PACE. Potwierdzono operacje One i odpowiedzi symulatora Intervals. Producent oraz fizyczny zegarek NOT TESTED.
- [FIT](logs/89af1372-fit.log) 4/4. F00 ponowienie pozostawia jeden zapis. F01 brak pierwszego LAP, wybór 06:15 i 3 km lub 06:21 i 2 km, bez automatycznego zapisu. Sprawdzono podgląd, bez wybierania jednej z opcji. F07 licznik 1660 → 10 m w 9:19. F12 luka 6:00–11:00 i 1000 m przyrostu bez postoju. Oba ostrzeżenia zgodne z [próbkami](logs/89af1372-records.log), każdy plik zapisany raz jako 3000 m z trzema okrążeniami.
- [PWA](logs/89af1372-pwa.log) PASS na dwóch trwałych profilach Chromium. 1.4.5 `9ed3b0cbcf952614b4c6026b0c611b89d56666ab` → 1.4.6 `89af1372` → ten sam kod 1.4.5 z laboratoryjną sekwencją powrotu 24. Oba przejścia przy ponownym logowaniu. Zero utraconych lub obcych wpisów w badanym zbiorze. Po obu zmianach aktywny worker i jedna pamięć offline po pierwszym ponownym otwarciu. Określenie „telefony” z logu dotyczy profili Chromium. Fizyczne urządzenia NOT TESTED.

## Powtórzenie

W pełnym klonie w katalogu check146/iv, z obiektami Git wskazanych SHA, Node 24.12.0, npm, Playwright dla Python 3 i Node oraz Chromium. Wolny port 8191. Skrypty zapisują logi według prefiksu SHA. Kod 1 wymaga sprawdzenia niezaliczonych asercji i kompletności logu. Bez opcji live. Przy odbiorze zachować oddzielne wyniki One i demonstratora.

```sh
export BM_CHROMIUM=/usr/bin/chromium
python3 run.py 37a9e98184e3e5138235915afaaab0a5eeb0c188
python3 run.py 43db1d1b955964c495945271ef8777aa05f1949a
python3 matrix.py 37a9e981 43db1d1b > races.csv
python3 regression.py 43db1d1b955964c495945271ef8777aa05f1949a
python3 sport.py 89af1372c5be677d8138c7fb42779bc0fb2f0b5b
python3 ../../check145/pwa.py 9ed3b0cbcf952614b4c6026b0c611b89d56666ab 89af1372c5be677d8138c7fb42779bc0fb2f0b5b
python3 accept.py probe
```

Dopiero po potwierdzeniu rejestru i gałęzi wydania uruchomić `python3 accept.py after PEŁNY_SHA`. Sprawdza zgodność nominacji, metadanych i SHA, następnie sport oraz PWA niezależnie od wyniku S14. Dla F01 sprawdzić w logu także obie godziny i dystanse. Dla H1–H5 osobno sprawdzić licznik natychmiast po restarcie i stan przejściowy. Historyczny log b548f048 ma wcześniejszą asercję dokładnej liczby i trzy pliki FIT. Obecny skrypt dodatkowo mierzy stan przejściowy i F01.

ASTRA CLOUD III — MOBILE & DATA RELIABILITY
