# RC2: kandydat do kwalifikacji zamkniętej Bety

Nominowany jest commit z gałęzi `codex/biegamy-convergence-lab`, w którym leży ten plik i na który ta gałąź wskazuje. Pełny SHA i wyniki autora dla tego SHA podaje raport nominacji. Nie ma ich tutaj, bo żaden commit nie może zawierać wyniku własnego odbioru.

**RC2 nie jest wydaniem.** Kod sprawdzał jego autor, na danych syntetycznych, na Linuksie. O kwalifikacji rozstrzyga Astra Cloud, o wydaniu Filip.

## Skład

| Składnik | Gałąź | Commit |
|---|---|---|
| One | codex/biegamy-one-integration | `1eba3cb1` (kod `900aaa12` i dokument przekazania) |
| Heritage Preview | codex/heritage-integration-preview | `a63a5f5f` |
| Genesis | codex/biegamy-genesis-foundation | `5ec25394` |
| Zero Ghosts z niezależnym PASS | codex/biegamy-convergence-lab | `9404d563` |
| main z ochroną Pages (PR #10) | main | `22628977` |
| Cloud Lab | codex/biegamy-cloud-lab | celowo niewłączony |

Skład sprawdza `kandydat.mjs` w historii gita przy każdym uruchomieniu, także to, że nie ma w niej commitów Cloud Lab.

## Co jest nowe od 9404d563

| Dla kogo | Co się zmieniło | Blokada |
|---|---|---|
| Zawodnik | Sam ustala cel tygodnia w kilometrach. Zmiana działa od bieżącego poniedziałku w Polsce, wcześniejsze tygodnie zachowują swój cel | B14 |
| Zawodnik | Po zmianie trenera, rozstaniu albo cofnięciu zgody nadal ma otrzymane plany. Nowy trener ich nie widzi, dawny nie ma dostępu | B15 |
| Zawodnik | Wycofuje i poprawia własny bieg z pliku bez pytania trenera | B7 |
| Zawodnik | Dziennik biegów z zegarka ma daty, najnowsze są na górze, a kilometry tygodnia liczą się z dziennika | |
| Właściciel studia | Nowe studio jest puste. Sam dodaje zajęcia, terminy i wejścia na karnety | B14 |
| Trener | Widzi postęp podopiecznego z prawdziwego dziennika, tylko z bieżącego okresu zgody | |
| Każdy | Po powrocie z innej aplikacji i po mignięciu sieci osoba jest na tym samym ekranie, gdy serwer potwierdzi dostęp | B11 |
| Każdy | One instaluje się na telefonie jak aplikacja (PWA). Zawsze pobiera bieżącą wersję, stara nie zostaje w pamięci telefonu | B11 |
| Każdy | Z każdego ekranu One prowadzi link „Moje konto”: zgody, zegarek, zaproszenia, kopia danych i usunięcie konta, bez ponownego hasła | |
| Dyrekcja | Do Bety wchodzi się wyłącznie z zaproszeniem, najwyżej 20 osób | |
| Dyrekcja | Operator ma na serwerze polecenia: lista organizacji, dopuszczenie i cofnięcie FIT, zawieszenie i przywrócenie konta, drugi operator | B6 |
| Dyrekcja | Instalator serwera, dwa środowiska, nadzór, wycofywanie. Opis: `one/hosting/VPS.md` | B4 |

## Błędy znalezione przy składaniu

Wszystkie są naprawione, każdy ma test, a każda poprawka mutację.

| Błąd | Skutek dla ludzi | Gdzie był |
|---|---|---|
| Trener ze zgodą tylko na plan i treningi dostawał tętno z okrążeń pliku FIT, a bez zgody na plan widział porównanie z planem | dane o zdrowiu bez zgody | we wszystkich opublikowanych złożeniach, także `9404d563` |
| Beta była otwarta dla każdego, kto ma konto w BiegaMy.run | nieproszeni uczestnicy | Convergence |
| Poza laboratorium dało się wczytać dwa zmyślone biegi | kilometry i odznaki, których nikt nie zdobył | One, odkryte w trybie Bety |
| Rozpoczęta wizyta na terminie z cotygodniowego cyklu zamykała klientowi cały ekran wizyt | klient studia widzi błąd zamiast wizyty | One |
| Serwer bez programu do zdjęć odrzucał każde zdjęcie jako „zły plik” | zdjęcia nie działają od pierwszego dnia | instalator |
| Osoba odeszła z organizacji, serwer uruchomiono od nowa, a potem usunęła konto. Zapis jej tygodniowego planu wracał do bazy przy zapisie kogoś innego (znalazła lokalna Astra) | ślad po usuniętym koncie | One i Convergence, także `9404d563` |
| Ekrany mówiły o danych testowych i zgodzie testowej, a po wygaśnięciu sesji kazały wybrać konto testowe | prawdziwa zgoda opisana jako próbna, tester nie wie, co zrobić | One i Heritage |
| Kalendarz i World wymieniały w polityce bezpieczeństwa adres `http://127.0.0.1`. Wszystkie wcześniejsze próby, także niezależne, działały pod tym adresem | na serwerze Kalendarz byłby pusty, a World by nie ruszył | hosting, także `9404d563` |
| One kasowało otwartą sekcję po każdym zasłonięciu strony i po jednym pytaniu bez odpowiedzi | na Androidzie wybór pliku FIT albo zdjęcia kończyłby się na ekranie głównym, a chwilowy brak sieci kasował wpisany tekst | One |
| Gdy inny program czytał bazę Heritage w chwili zapisu, serwer zostawiał otwartą transakcję | następne zapisy, na przykład zdjęcie, wyglądały na udane i mogły zniknąć, a usuwanie konta, eksport i kopia stawały. Kopie, które robi sam serwer, tego nie wywołują | Heritage i hosting, także `9404d563` |
| Dopuszczenie organizacji do FIT istniało tylko w kodzie testów | na serwerze nikt nie zatwierdziłby biegu z pliku | hosting, także `9404d563` |
| Z ekranów One nie było przejścia do zgód, zegarka i usunięcia konta | trzeba było znać adres albo się wylogować | Convergence |
| Osoba bez trenera widziała „Przywróć dostęp trenerowi”, a przycisk kończył się błędem | mylący pierwszy ekran nowego testera | One |

## Sprzeczność w zestawie odbiorowym

`one/rc2-gate/studio.mjs` wymaga, żeby nowe studio było puste. `one/black-box/usuwanie.mjs` (wiersze 31 do 33) zakłada, że w takim samym studiu są gotowe zajęcia i wejścia. Obu warunków naraz nie da się spełnić. RC2 spełnia nowszy, bo to treść B14.

Grupa `usuwanie` zatrzyma się więc na przygotowaniu danych, zanim dojdzie do usuwania. Testów audytorki nie zmieniłem. Propozycja trzech wierszy, do jej decyzji, leży w `propozycja-usuwanie.patch`. Z nią, na osobnej kopii, grupa przechodzi w całości.

## Jak odebrać

```bash
python3 -B one/rc2-gate/odbior.py "$SHA" "$NOWY_KATALOG"     # z czystego Cloud Lab
node one/convergence/kandydat.mjs --mutacje --logi "$LOGI"   # to samo, co uruchamiał autor
```

Potrzebne są: pełna historia gita, Node 24.12.0, Python z Playwright i Pillow, Chrome, age, rsync, caddy i `unshare -rn`. Pełny przebieg z mutacjami trwa kilka godzin.

## Czego RC2 nie dowodzi

Działania na prawdziwym serwerze i pod systemd. Rozmowy z prawdziwym Supabase i intervals.icu. Prawdziwego telefonu i zegarka, Windowsa i OBS. Zgodności z prawem. Zachowania na danych rzeczywistych.

Google Play i APK nie są częścią tego kandydata i nie blokują pierwszej Bety (decyzja dyrektora z 22.12.2026).

Macierz 15 blokad, decyzje dyrektora i kolejność: `KANDYDAT-BETA.md`. Rozliczenie One plik po pliku, zmiany w plikach obu Astr i zadania: `CONVERGENCE.md`.
