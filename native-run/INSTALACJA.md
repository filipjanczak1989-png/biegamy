# Instalacja bez kabla, aktualizacja i kopia treningów

Aplikacja „BiegaMy Bieg • Próba”, identyfikator `run.biegamy.bieg.lab`. Instaluje się obok BiegaMy One i niczego w niej nie zmienia. Nie ma dostępu do mikrofonu ani lokalizacji w tle. Internetu używa tylko do jednego: po połączeniu z Twoim BiegaMy wysyła tam podsumowanie biegu, gdy naciśniesz „Wyślij do BiegaMy”. Bez połączenia nie łączy się z niczym. To wersja próbna.

## Droga na telefon

Paczki nigdzie nie publikujemy. Podpisany plik przekazuje jego właściciel:

1. Podpisz paczkę według `podpis/PODPIS.md`.
2. Włóż `biegamy-bieg-0.6-lab.apk` do prywatnego folderu na swoim dysku w chmurze, na przykład na Dysku Google. Folder udostępnij tylko Kasi. Poczta często odrzuca pliki APK.
3. W telefonie włącz Wi-Fi, otwórz folder i dotknij pliku.
4. Telefon zapyta o zgodę na instalowanie z tego źródła. Zezwól tylko tej jednej aplikacji, a po instalacji cofnij zgodę.
5. Play Protect może zaproponować sprawdzenie pliku. To normalne, potrzebuje internetu.
6. Ikona bywa tylko na liście wszystkich aplikacji, nie na ekranie głównym.

Dokładnych nazw ekranów na Galaxy M12 nie znam. Proszę je zapisać przy pierwszej instalacji.

## Gdy instalacja się nie uda

Wystarczą trzy rzeczy, bez kabla: **dosłowny tekst ostatniego okna** albo zrzut ekranu, wersja Androida i One UI z „Informacje o telefonie” oraz to, czy w Ustawienia → Aplikacje widać „BiegaMy Bieg • Próba”.

| Co mówi telefon | Co to znaczy |
|---|---|
| „Aplikacja nie została zainstalowana” po wcześniejszej próbie | Możliwa pozostałość z innym podpisem. Odinstaluj „BiegaMy Bieg • Próba” i spróbuj ponownie |
| Telefon chce otworzyć folder albo archiwum | To ZIP z GitHuba, a nie APK. Trzeba go rozpakować na komputerze |
| „Problem z analizą pakietu” | Plik jest niepełny. Pobierz go jeszcze raz |
| Okno sprawdzania bez końca | Brak internetu. Włącz Wi-Fi i zacznij od nowa |

Diagnoza na komputerze, z kablem: `wieslaw-lab/instalacja/diagnoza.mjs` Klaudiusza Cloud III. Przyczyna nieudanej instalacji bazy 3 na M12 **nie jest ustalona**.

Galaxy M12 dostał jako ostatni Androida 13, a aplikacja wymaga Androida 9. Próba aktualizacji na emulatorze działa właśnie na Androidzie 13, ale bez nakładki Samsunga.

## Aktualizacja

Otwórz nowszy plik tak samo i wybierz „Aktualizuj”. Treningi zostają. Nie odinstalowuj starej wersji. Jeśli telefon każe odinstalować, przerwij: podpis jest inny niż powinien.

Z bazy 3 nie da się zaktualizować, bo miała klucz jednorazowy. Jeżeli są w niej treningi do zachowania, przed odinstalowaniem trzeba je wyjąć kablem:

```bash
adb exec-out run-as run.biegamy.bieg.lab ls files/sesje
adb exec-out run-as run.biegamy.bieg.lab cat files/sesje/<numer>.dziennik > stare/<numer>.dziennik
java -cp "<katalog lib odtwarzacza>/*" KopieKt zloz stare stare.biegamy
```

Hasło podaje się w zmiennej `BIEGAMY_HASLO`. Plik `stare.biegamy` nowa aplikacja wczyta przyciskiem „Przywróć z kopii”.

## Kopia treningów

Treningi są tylko w telefonie i zaszyfrowane jego kluczem. Odinstalowanie albo zgubienie telefonu zabiera jedno i drugie. Dlatego w „Zapisane treningi” jest „Zapisz kopię”: wszystkie treningi z trasami w jednym pliku z Twoim hasłem.

- Bez hasła nikt kopii nie odczyta i nikt go nie odzyska.
- „Przywróć z kopii” niczego nie skraca i nie przywraca treningów usuniętych w tym telefonie.
- Kopia zawiera trasy. Nie wkładaj jej do repozytorium, które jest publiczne.

## Połączenie z BiegaMy na prywatnym serwerze

Potrzebne: One 1.5.1 albo nowsze na serwerze, Tailscale włączony w telefonie i zalogowane konto.

1. W BiegaMy: „Moje konto” → „Telefon”. Przeczytaj, co trafi do dziennika, i dotknij „Zgadzam się, pokaż kod”.
2. Dotknij „Połącz aplikację na tym telefonie”. Otworzy się „BiegaMy Bieg” z adresem i kodem. Kod działa raz i przez kilka minut.
3. Od teraz na ekranie Dzisiaj jest „Zacznij bieg”. Pomiar zaczyna się dopiero po potwierdzeniu w „BiegaMy Bieg”.
4. Po biegu: „Wyślij do BiegaMy”, a potem „Wyślij”. Bez internetu bieg poczeka i wyjdzie sam, także przy zamkniętej aplikacji.

Idzie samo podsumowanie, bez trasy. Podobny bieg, który już jest w dzienniku, czeka na Twoją decyzję w zakładce „Telefon”. Połączenie kończysz w BiegaMy albo w „BiegaMy Bieg” przyciskiem „Odłącz”, biegi zostają.

## Bieg w BiegaMy One przez plik

1. W aplikacji otwórz zakończony trening i dotknij „Zapisz do pliku”.
2. Wybierz „Bez trasy” albo „Z trasą”. Plik „Bez trasy” przyjmuje One 1.4.7 i nowsze. Plik „Z trasą” wymaga One 1.4.8.
3. Przenieś plik na urządzenie, na którym masz One, na przykład kablem albo na pendrivie.
4. W One: „Dziennik” → „Wczytaj plik treningu” → „Wybierz pliki”. Obejrzyj trening i wybierz „Zapisz trening”. W One 1.4.7 ten sam plik wczytujesz w zakładce „Telefon” w „Moje konto”.

Plik przenosi człowiek. Gdy telefon jest połączony z BiegaMy, prościej nacisnąć „Wyślij do BiegaMy”: wtedy idzie samo podsumowanie, bez trasy. Ten sam plik wczytany dwa razy to nadal jeden trening. Plik „Z trasą” pokazuje, skąd wychodzisz i gdzie wracasz: nie wysyłaj go nikomu, komu nie chcesz tego pokazać. One nie wysyła trasy na serwer, także z takiego pliku.

## Wycofanie

Zakończ trwający pomiar, zapisz kopię, jeśli jest potrzebna, i odinstaluj aplikację. BiegaMy One zostaje bez zmian.
