# Grand Convergence: następne wspólne wydanie One

Gałąź `codex/one-grand-convergence`, 25.12.2026. **Do niezależnego odbioru. Nie jest nominowane ani wdrożone.** Zamrożony kandydat `3e2d6845` (`RC3.md`, `ODBIOR-RC3.md`) zostaje bez zmian i jego audyt trwa. To wydanie zaczyna się dokładnie od niego. Wyniki dla dokładnego SHA podaje raport, bo commit nie może zawierać wyniku własnego odbioru.

## Co doszło

| Dostawa | Gałąź | Commit |
|---|---|---|
| One jako aplikacja na telefonie, spis modułów | to wydanie | `d003e61a` |
| Universe i Universe 3.0: World, wyprawy, Arena, wydarzenia miasta | `codex/universe-handover`, `codex/universe-3` | `5bbeeeaa`, `2c3aab50` |
| World, dolina Świetlika | `codex/world-beyond-reality` | `c38d7726` |
| Signature, strony publiczne, próg wejścia | `claude/sweet-hamilton-fh9lie` | `5e218696` |
| Studio OS | `claude/adoring-mayer-pew213` | `8bf15661` |
| Czesław: rozmowa, retencja, inteligencja sportowa, głos, działania, kontrakty dla innych ekranów, router na atrapach | `codex/one-czeslaw-intelligence` | `9ac8498c` |
| Jedno konto, jeden kalendarz, jedno zwolnienie miejsc | to wydanie | `4de8ae7a`, `0ef1d0e0` |
| Powrót między wydaniami, trzy powroty | to wydanie | `48a14a70`, `../hosting/POWROT.md` |
| Wiele studiów, klubów i trenerów | to wydanie | `653701ae`, `../hosting/WIELE-ORGANIZACJI.md` |
| **Żywe studio:** jedno wejście do całego One, ludzie z historią, trasa Dyrektora, Ulica Świetlików | to wydanie | `../zywe/ZYWE-STUDIO.md` |

Rozliczone maszynowo: z 315 gałęzi repozytorium 280 jest w całości w tym wydaniu. Poza nim zostają te same grupy, co w `RC3.md` („Skład”), oraz:

| Gałęzie | Co to jest | Dlaczego obok |
|---|---|---|
| `claude/kind-goodall-4xt26c`, `codex/astra-design-revolution` | dwie propozycje wyglądu | demonstratory. Czekają na wybór Filipa |
| `codex/universe-3-qa` | zestaw prób autorki | narzędzie odbioru, leży poza `one/`, więc trafiłoby na stronę razem z `main` |
| `codex/centrum-ii-wspolne`, `codex/delivery-real-athlete-iii` | Centrum II na Windows | uruchamia gotowe wydania |
| `codex/proba-negatywna-bramki-one` | dwa celowo złe polecenia | dowód, że bramka w GitHub Actions działa. Nie scalać |

Stan każdego modułu i powód, gdy nie jest dopuszczony: `MODULY.md`. Poza katalogiem `one` zmienił się tylko workflow `one-izolacja.yml`: doszła próba Studio OS.

## Odtworzenie

Jak w `ODBIOR-RC3.md`, część 1. Różnice: 32 składniki zamiast 28, 40 prób Chromium i dwie próby, których bramka nie uruchamia sama:

```bash
node one/hosting/proba-wydan.mjs <czysta kopia 3e2d6845 po „node one/instaluj.mjs”>   # aktualizacja i powrót dwóch prawdziwych wydań
node one/hosting/pomiar-organizacji.mjs 1 30                                          # wiele organizacji na jednym serwerze
```

## Wyniki wydania `11ab4418`

| Co | Wynik |
|---|---|
| `kandydat.mjs` | 14/14. Regresja 6157/6160, 3 pominięte, 40 prób Chromium, 20/20 i 15/15 kroków, migracja 15/15 |
| Celowe usterki, 10 zestawów | 1659, każda wykryta: Convergence 570, wspólne 254, Genesis 234, migracja 159, IX 140, kilometry 132, zgody 103, dawne One 32, Heritage 25, akcje 10 |
| `proba-wydan.mjs` z `3e2d6845` | aktualizacja, powrót i druga aktualizacja z tych samych danych |
| Windows Server w GitHubie, gałąź `claude/trasa-windows` | świeża kopia, budowa studia w 20 sekund, trasa Dyrektora w Chrome, przycisk w Centrum II, testy One 1123/1205. Pominięte 82 wymagają Linuksa albo Postgresa |

Zestawy usterek miały dwa braki, oba naprawione po wydaniu (`4c56c1b1`, `4fa347c1`), bez zmian w produkcie. `one/mutacje.mjs` przerywał się na wzorcu, który pasował do trzech miejsc. Usterka „odczucia w panelu trenera” od zasady pierwszego nadania niczego nie zmieniała, więc zastąpiła ją mocniejsza.

## Gdzie szukałbym błędów

1. **Powrót do starszego wydania** (`hosting/wydania.mjs`: `cofnij`). Wizyta z karnetem, brak miejsca na kopię, padnięcie w połowie, dwa powroty z rzędu, konto usunięte po aktualizacji.
2. **Studio OS** (`studio/`, `uprawnienia-studio.json`). 95 poleceń, osiem rodzajów osób, dwie lokalizacje, dwa studia. Czy recepcja, technik albo trener zobaczą klienta, którego nie powinni. Urządzenie z odebranym kluczem. Kod wejścia użyty dwa razy.
3. **Oddanie miejsc przy odejściu** (`platforma.mjs`: `zwolnijMiejsca`, `studio/karnety.mjs`: `oddajStanowiska`). Zawieszenie, usunięcie, odebrana rola, powrót. Czy zniknie coś, co się już odbyło.
4. **Jedna nazwa** (`heritage/most.mjs`: `nazwaKonta`). Pseudonim, dwie organizacje, znaki złożone i rozłożone. Czy z odpowiedzi da się poznać czyjś pseudonim.
5. **Jeden kalendarz** (`kalendarz-osoby.mjs`, `tozsamosc.mjs`: `wInnychOrganizacjach`). Stara sesja, zmiana roli w trakcie, moduł wyłączony, moduł zepsuty. Czy ktoś zobaczy tydzień bez zajęć i uzna go za pusty. Osoba w dwóch organizacjach: czy którakolwiek dowie się o drugiej.
6. **Aplikacja na telefonie** (`aplikacja.mjs`, `bez-internetu*.mjs`). Czy pracownik zapamięta cokolwiek poza stroną zapasową i planem na życzenie. Nowe wydanie, wyłącznik, wylogowanie na wspólnym telefonie.
7. **World i Arena** (`szlaki.mjs`, `arena.mjs`). Czy wynik wirtualny dojdzie do dziennika, odznak albo akcji. Czy w Becie powstają tabele albo adresy, których tam nie ma być.
8. **Strony publiczne** (`publiczne.mjs`, `tresci/`). Treść z katalogu na serwerze, wyszukiwarki poza Betą, wizytówka trenera bez jego decyzji.
9. **Czesław** (`czeslaw/`). Zdanie, które udaje polecenie, propozycja zatwierdzona po cofnięciu zgody, rozmowa trenera o zawodniku bez relacji, retencja. Moduł działa tylko w laboratorium: czy na pewno nie ma go w Becie.
10. **Indeks w Genesis** (`genesis.mjs`: `g_czlonkostwa_konta`). Kopia ze starszego wydania po czyszczeniu ma wrócić do dawnej budowy, a starsze wydanie ma otworzyć bazę z indeksem.

11. **Żywe studio i ulica** (`zywe/`, `heritage/ulica-one.mjs`). Czy konto próbne da się otworzyć na serwerze Bety. Czy z sumy ulicy da się policzyć czyjś wkład. Czy cofnięta zgoda albo usunięte konto coś zostawia. Czy ból zapisany w rozmowie z Czesławem trafi do pamięci.

## Zmiany w cudzych plikach, do przyjęcia albo odrzucenia

Druga lista, ze zmianami z trasy Dyrektora, jest w `../zywe/ZYWE-STUDIO.md`.

| Plik | Zmiana | Czyj |
|---|---|---|
| `platforma.mjs` | port obiektu Studio OS i karnet we wpisie wizyty (dostawa Studio OS), wywołanie `poOdejsciu` | lokalna Astra |
| `panel.mjs`, `serwer.mjs`, `widok.mjs` | wejścia modułów, polecenie `mojKalendarz`, komunikaty z ramek sprawdzane po typie | lokalna Astra |
| `world/*`, `world/qa/swietlik.py` | jedna pogoda i jedna jakość grafiki dla menu i panelu „Widok”, na procesorze najwyżej Low, zmienione nazwy pól w Twojej próbie | lokalna Astra i Astra Cloud |
| `heritage/most.mjs`, `heritage/wspolny.mjs` | nazwa w społeczności idzie za nazwą konta, o ile osoba nie wybrała pseudonimu. Nowy profil dostaje podpowiedź | Astra Cloud |
| `heritage/organizator.mjs` | podział drużyn znika, gdy po usuniętych osobach została jakakolwiek suma | Astra Cloud |
| `szlaki.mjs`, `arena.mjs` | na wspólnym koncie tylko w laboratorium. World dostaje opis dnia i długości odcinków, bez tempa, tętna i słów trenera | Astra Cloud |
| `proba.mjs` | `--world` oczekuje jakości Low, gdy rysuje procesor | Astra Cloud |
| `studio/karnety.mjs`, `studio/index.mjs` | kto odchodzi, oddaje przyszłe stanowiska w chwili zmiany roli | zespół Studio OS |
| `studio/urzadzenia.mjs` | urządzenie bez klucza dostaje 401 przed sprawdzeniem treści | zespół Studio OS |
| `studio/ekran/styl.css`, `studio/swiat-testowy.mjs` | odstęp nad dolnym paskiem telefonu, ustawienia serwera w próbach | zespół Studio OS |
| `widok-planu.mjs`, `widok-startu.mjs`, `signature.css` | starty, zajęcia i rezerwacje obok treningów | Klaudiusz III |
| `tresci/miasto-dobra.json` | przycisk dla firm prowadzi do kontaktu. `miasto.html` i `miasto-firmy.html` są pokazami, do których aplikacja nie linkuje (blizny 206 i 214) | Klaudiusz III |
| `privacy-odbior.test.mjs`, `convergence-zdrowie.test.mjs`, oba rejestry w `convergence/` | nowe polecenia i ich kształty. Zamek próby 6f reaguje na samo podanie organizatora serwerowi | Klaudiusz II |
| `uprawnienia-polecen.test.mjs` | bramka mierzy role także tam, gdzie nikt nie pobrał silnika World | Klaudiusz II |

## Czego to nie dowodzi

Komputera Dyrektora (Windows sprawdził serwer GitHuba, bez karty graficznej i skrótu z pulpitu), Androida, iPhone'a, prawdziwej karty graficznej, zegarka, urządzeń w studiu, serwera i prawdziwych danych. Studio OS, strony publiczne, World 3 i Czesław nie miały jeszcze niezależnego odbioru. Rozdziały polityki prywatności o Studio OS i planie na telefonie są projektami dla prawnika.
