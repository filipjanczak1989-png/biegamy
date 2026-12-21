# Odbiór Fable • Heritage IV

Wyłącznie izolowany podgląd codex/heritage-integration-preview z bazy One 9a166b78. Checkpoint przed poprawkami 092e6b01. Heritage III pozostaje na 0bd5fc6a. Obowiązuje ten dokument w razie różnic ze starszymi próbami.

## Własność operacji

| Obszar | Właściciel zapisu i klucz | Kontrakt odczytu |
|---|---|---|
| Tożsamość i dziennik | One, organizacja i konto wynikają z sesji. Import identyfikuje para dostawca i id. | porownaj z wersją i pełnymi prefiksami. Brak rozstrzygnięcia lub brak wcześniejszej pary blokuje wynik. Wycofanie dopisuje wersję nieaktywną. Heritage utrwala skróty i numery lokalne, bez kopii pomiarów. |
| Skrzynka | One obsługuje rozmowy i ich potwierdzenia. Dla zdarzeń rozszerzenia potwierdzenie istnieje tylko w heritage_odczyt pod org, konto, nr. | Jedna skrzynka One. Zdarzenia społeczności są projekcją bieżących uprawnień. Dla sportu ostatnia udana ocena odświeża heritage_sygnaly zawierające tylko typ i skrót. Mogą być nieaktualne do kolejnej oceny. Nie uprawniają do odczytu ani przyznania. Nie kopiować ich do rozmów. |
| Tablica | One zapisuje publikacje grupy i reakcje. Rozszerzenie jest jedynym autorem wpisów profilu, relacji i komentarzy pod org, autor, klucz ponowienia. | Różne grona odbiorców. Nie replikować między tablicami. Tekst udostępniony za zgodą nie jest wpisem dziennika. Cofnięcie w miejscu publikacji. Blokada społeczności nie zmienia relacji trenerskiej. |
| Odznaki | One rozstrzyga import i własne decyzje dla źródła. Heritage prowadzi historię przyznania reguł oryginalnego katalogu pod org, konto, id oraz jawne decyzje rozjemcy. | Jedno uzgodnienie przez uzgodnij. Rozjemca ma pierwszeństwo, mobilność nie zmienia importu. Warunek aktualny nie nadpisuje historii. Nie przepisywać nagród do One bez uzgodnienia źródła. |
| Cele | Wyłącznie One ustala cel dystansu. Polecenie cele w połączeniu przyjmuje tylko sekundy, dni i klucz. | sport zwraca celOne oraz wkład importu. Stare lokalne metry pomijamy. Nie dodawać wkładu do sumy drugi raz. Oddzielny demonstrator bez One ma własną bazę testową. |

Nie uruchamiać obu demonstratorów na wspólnej bazie. Przed produkcją konieczna kontrola RLS, migracja oraz rozstrzygnięcie pokrywających się danych przez właścicieli One. Szczegóły w SUPABASE-PROJEKT.md. Wycofanie próby polega na zatrzymaniu procesu i powrocie do bazy kodu w osobnym katalogu. Zachować pliki SQLite oraz ich dzienniki.

## Reprodukcja i testy

Uruchamiać z katalogu repozytorium po przygotowaniu zależności One, Node 24.12.0, TZ=Europe/Warsaw. Testy używają wyłącznie próbek. Do porównania przenieść sam test one/heritage-fable.test.mjs do czystej kopii 092e6b01. Dla API III istnieje osobna wersja w paczce raportowej, bez pola zgody dodanego w IV i bez nowego portu.

| Sprawdzenie | Jak odtworzyć | Wymagany wynik |
|---|---|---|
| F1 | Po wpisie i komentarzu wyłączyć import oraz oceny. Odczytać skrzynkę, potwierdzić, cofnąć i usunąć wpis, zmienić prywatność, zablokować. | Zero wywołań dostawcy na tych operacjach. Stara rewizja sesji nadal odrzucona. Przy awarii edytor nie ma dowodu kilometra. |
| F2 | Usunąć parę jednocześnie z historii i aktywnych wpisów, podnieść wersję. Powtórzyć po otwarciu adaptera oraz dla rywala. | Odmowa i brak przesunięcia znacznika. Jawna rewizja wycofania przechodzi. |
| F3 | Wysłać szóstą oczekującą lub jedenastą po anulowaniach. Ponowić klucz, przekroczyć północ Warszawy. | 429 pod blokadą transakcji. Limity próbne 5 oczekujących i 10 wysłanych na nadawcę w organizacji. Starsze bez czasu liczą się tylko do oczekujących. |
| F4 | Dodać 20 osób i 13 komentarzy. Cofnąć wpis między stronami. | Po 12 wyników poza własnym profilem, oddzielne kursory po kontroli dostępu. Stara kotwica nie daje dostępu. Agregat nadal w pamięci serwera. |
| F5 | Ukryć obserwowany profil po zaproszeniu, odczytać wszystkie listy, spróbować blokady po zgadywanym id i nazwy z kontrolkami. | Bez prywatnych identyfikatorów. Blokada ma własny uchwyt. Nazwy NFC, niedozwolone sterowanie odrzucane. Stare błędne nazwy wyświetlane neutralnie. |
| F6 | Przesłać lokalną odległość konkurencyjną wobec celu One. Ponowić odczyt skrzynki i publikację z innej sesji. | Odmowa zapisu odległości, jeden wpis i jedno potwierdzenie. |

```sh
export TZ=Europe/Warsaw
node --test one/heritage*.test.mjs
node one/heritage/mutacje.mjs
node one/heritage/odbior.mjs
node one/heritage/odbior.mjs --wymagaj-zatwierdzenia
```

Ostatnia próba wymaga decyzji FIT po stronie Astry. Na bazie 9a166b78 zwraca 501 i pozostaje otwartą bramką. Szczegóły w HERITAGE-IV.md. Bez scalania i bez wdrożenia.
