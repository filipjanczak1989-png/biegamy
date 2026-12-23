# Real Athlete II • odbiór Windows 23.12.2026

Kod codex/real-athlete-ii `f25ef11e8588801380e1c3efa0e6d0565962db58` z 3b90f72d9741fa2834be507c5e201a9394cc826c.
Centrum codex/delivery-real-athlete-ii `dda1ae6186c0704271852554bde42507dcf79e78` z 3024ab445d447f1094ba957f3fff55d178451250.
Dotychczasowy skrót nadal wskazuje katalog centrum-3024ab445d44. Kod II leży w one/.odbior/real-athlete-ii, źródła panelu w sąsiednim centrum-ii. Bez podmiany instalacji, baz, RC2 i I.

## Zakres odbioru

Windows, Node 24.12.0, Chrome headless, konta syntetyczne. Testy Chrome prowadzono podczas implementacji, przed commitem. Obieg społeczności i import wykonano przed końcową zmianą wyboru wzoru grafiku, 24 widoki i zapis na końcowym drzewie. Test Centrum wykonano przed commitem panelu z przypiętym SHA aplikacji. Kontrola 27 składników i regresja One na f25ef11e.

- GPX 1.1. Ręczne przypisanie segmentu, historia po restarcie, nowa suma czasów segmentów z postojami i osobno luki. Test kontraktu dwóch segmentów daje 180,5 s i 30 s luki. Brak przypisywania czasu ruchu lub tempa. GPX pozostaje analizą odcinków, bez samodzielnego zatwierdzenia biegu w dzienniku. Osobno FIT syntetyczny, anulowanie, zatwierdzenie, po restarcie jeden bieg 12 km.
- Trener i zawodnik. Szkic, zatwierdzenie, zamiana dni, odczyt zmienionego planu i celu 42,2 km po restarcie. W kalendarzu biegów Historii nowa nawigacja między miesiącami, wybór 3 marca. Osadzony stary kalendarz bez edycji. Bez kwalifikacji wszystkich szablonów i zaproszeń.
- Komunikacja. Zawodnik wysyła zdanie, trener oznacza odczyt i odpowiada innym zdaniem. Po restarcie nadawca widzi jawne potwierdzenie z istniejącego zdarzenia. Test serwera sprawdza drugą wiadomość nadal nieprzeczytaną, odmowę dla obcego konta i cofnięcie zgody. Nadal tylko gotowe zdania.
- Społeczność. Wyjaśnienie blokady pisania, dwa zatwierdzone syntetyczne importy FIT przez usługę, prywatny wpis, zmiana widoczności na organizację, brawo i komentarz drugiego konta, cofnięcie publikacji, brak wpisu u odbiorcy i usunięcie u autora. Bez próby restartu tej konkretnej rozmowy społecznościowej.
- Odznaki i wyzwania. Stronicowanie, powrót i pusty filtr, postępy miesiąca i sekcja Dla Fabianka. Reguły i restart sprawdzane osobno w testach usług. Bez kwalifikacji wszystkich nadań przez UI i bez rzeczywistych wyników organizatorów.
- Studio. Po utworzeniu wzoru otwiera się cykl z wybranym właściwym ID. Trzy tygodnie z wyłączeniem środka dały 8 i 22 stycznia 2027. Osobno rezerwacja, wejście, sesja, zakończenie, saldo 4 → 3 i zgodność stanu po restarcie.
- Panel. Kontrola czystości RC2 i uruchomienie II przez POST, odmowy Origin, tokenu i rewizji, ponowne otwarcie tego samego okna, trzy role. 2/2. Bez ponownego startu poprzednich wydań i bez kwalifikacji instalatora.

## Nieudane próby i regresja

Początkowe częściowe drzewo bez SQL i grafik dało 5/12. Po odtworzeniu pełnego drzewa 48/48. Dwa testy nowych pól najpierw czerwone, następnie 2/2. Pierwsza próba komunikacji oczekiwała innej wielkości liter niż CSS. Pierwszy test społeczności próbował pisać bez uprawnienia. Poprawiono asercję oraz warunki próby z zachowaniem odmowy. Pierwszy commit Centrum zatrzymał brak plików samokontroli w częściowym checkout. Po uzupełnieniu bramki przeszły.

Regresja zakresowa, nie cała regresja repo. Pierwszy log TAP przerwał się po 143 wynikach, 140 zaliczonych i 3 błędach Studio (rejestracja i usunięcie wzoru HTTP 400, SQLite database or disk is full, C miał 0 B). Nie ustalono osobnej przyczyny obu 400. Ponowiono cały plik Studio 6/6, pozostałe pliki osobno 47/47. Razem 137 + 6 + 47 = 190 unikatowych zaliczeń. Ograniczyć obciążenie i zagwarantować wolne miejsce przed kolejnym przebiegiem. Bez kwalifikacji urządzeń, Androida, OBS, głosu i World.

## Odtworzenie

W czystej kopii kodu II z oryginalnym przypiętym Three.js i obiektem Next zgodnie z FABLE_HANDOFF.md. Polecenia PowerShell wykonywać kolejno i kontrolować kod wyjścia.

```powershell
node one/przygotuj.mjs
node one/convergence/real-athlete.mjs --pliki
node one/convergence/real-athlete.mjs --zapis --obieg
node one/convergence/real-athlete.mjs
$pliki = 'archiwum-terminow coach convergence-cel convergence-fit convergence-intervals convergence-live convergence-studio convergence-wizyty cykl dziennik glos heritage-akcje heritage-medale heritage-spolecznosc kanal-karty kanal karty klub lapy odczucia odznaki pomiar-biegu rejestr-fit serwer stanowiska wizyty wyniki-world zywienie'.Split(' ')
foreach ($n in $pliki) {
  node --test "one/$n.test.mjs"
  if ($LASTEXITCODE) {throw $n}
}
```

W osobnej kopii Centrum II z sąsiednimi czystymi drzewami rc2-a6ebcaa7, astra-rc2 i real-athlete-ii, przy zamkniętym II

```powershell
node --test --test-name-pattern="atleta2|czysta nominacja" one/delivery/rc2.test.mjs
```

Próby zapisują ścieżki zrzutów w konsoli. Lokalne dowody w %TEMP% w katalogach one-odbior-dEdLHK (kalendarz i pliki), one-odbior-uVEvv0 (obieg i wyzwania), one-odbior-zzHrTT (skrzynka, studio i wyniki.json). Nie publikować profili Chrome ani baz.
