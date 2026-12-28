# Co rzeczywiście uruchomiono

Chromium na Linuksie, syntetyczny profil mobilny. Czasy obejmują otwieranie środowiska. Upływ 310 s, godziny, doby i pół godziny trenera wymuszono zegarem przeglądarki. Numery 1–20 odpowiadają poleceniu. Kolumny zbierają wszystkie próby. Kreska oznacza brak pomiaru lub inną funkcję. Szczegóły są w macierz.csv i w plikach JSON z numerem przypadku. Liczby dotyczą biegów o dystansie 7310 m, nie całej historii.

| Nr | Formularz lub czynność | Wynik kolejnych prób i czas w s | Wpisy Kasi / Filipa po restarcie |
|---|---|---|---|
| 1 | Offline przed otwarciem | PASS 48.03 | 1 / 0 |
| 2 | Offline podczas wpisywania | INCOMPLETE 51.91, PASS 30.67 | 0 / 0, 1 / 0 |
| 3 | Offline przed zapisem | PASS 53.06 | 1 / 0 |
| 4 | Odpowiedź utracona po HTTP 200 | INCOMPLETE 48.4 | 1 / 0 |
| 5 | Zamknięcie karty | INCOMPLETE 60.09, INCOMPLETE 58.34, PASS 54.66 | 0 / 0, 1 / 0, 1 / 0 |
| 6 | Odświeżenie | INCOMPLETE 74.67, PASS 72.23 | 0 / 0, 1 / 0 |
| 7 | Zamknięcie przeglądarki | INCOMPLETE 47.95, INCOMPLETE 73.55, PASS 84.22 | 0 / 0, 1 / 0, 1 / 0 |
| 8 | Restart z formularzem | INCOMPLETE 96.1, INCOMPLETE 44.73 | 0 / 0, 1 / 0 |
| 9 | Symulowana odpowiedź HTTP 401 | INCOMPLETE 38.74, PASS 58.76 | 0 / 0, 1 / 0 |
| 10 | 310 sekund | PASS 29.73 | 1 / 0 |
| 11 | Godzina | INCOMPLETE 37.96, PASS 37.35 | 1 / 0, 1 / 0 |
| 12 | Następny dzień | INCOMPLETE 52.93, PASS 64.72 | 0 / 0, 1 / 0 |
| 13 | Dwie karty | INCOMPLETE 70.16, PASS 45.48 | 1 / 0, 1 / 0 |
| 14 | Jednoczesna edycja | INCOMPLETE 70.12, INCOMPLETE 40.6 | 0 / 0, 1 / 0 |
| 15 | Aktualizacja z otwartą pracą | NOT TESTED | – |
| 16 | Powrót C do B z kopią | INCOMPLETE | – |
| 17 | Dwuklik zapisu | PASS 28.71 | 1 / 0 |
| 18 | Wstecz | INCOMPLETE 44.0 | 0 / 0 |
| 19 | Obrót | INCOMPLETE 28.57 | 1 / 0 |
| 20 | Inna karta na wierzchu | PASS 40.16 | 1 / 0 |
| 21 | A z kopią, B cofa zgodę | PASS 32.57 | – / – |
| 22 | Urządzenie wspólne po 310 s | PASS 27.66 | – / – |
| 23 | Realna notatka trenera | INCOMPLETE 19.43, INCOMPLETE 29.81, INCOMPLETE 52.17, PASS 38.05 | – / –, – / –, – / –, – / – |
| 24 | Ziarno 334 | INCOMPLETE 39.0 | 1 / 0 |
| 25 | Ziarno 335 | PASS 35.91 | 1 / 0 |
| 26 | Ziarno 336 | PASS 25.36 | 1 / 0 |
| 27 | Puste A, B cofa zgodę | BLOCK 38.8 | – / – |
| 28 | Zmiana konta i roli | INCOMPLETE 21.91, PASS 24.02 | – / –, – / – |

Wynik PASS dla zapisu wymaga rozpoznania potwierdzenia, jednego wpisu o czasie 2580 s, braku tego dystansu u Filipa i usunięcia kopii. W próbie 4 serwer odpowiedział 200 przed odcięciem odpowiedzi. Interfejs zgłosił brak pewności i po restarcie był jeden wpis. Nie potwierdzono ponowienia z ekranu odzyskiwania. W 14 nie rozstrzygnięto losu obu konkurujących wersji. Próba 8 po przeładowaniu odzyskała pola. W kolejnym odczycie widniał jeden bieg, ale zrzut komunikatów nie dał spójnego końcowego stanu. W próbie 9 badamy odpowiedź serwera symulowaną w Chromium, nie rzeczywiste wygaśnięcie sesji. Zmiana karty nie symuluje zabicia aplikacji przez Android.

Na wcześniejszych przebiegach automat czasem odczytał stan przed zakończeniem renderowania. Dla wznowienia sprawdza teraz rzeczywistą wartość pola i pojawienie się komunikatu w limicie 5,5 s. Zostawiono nieudane próby. W 23 pierwszy przebieg był rozpoznaniem ekranu. Po błędnym wyborze zawodniczki powtórzono próbę z kontrolą imienia Ani przed wpisem i przy odczycie. Prawdziwe pole „Treść notatki” przetrwało 30 minut bez sieci. Po ponownym zapisie i odświeżeniu znaleziono tekst. To nie jest pełna kontrola prywatności notatki.

W 15 przygotowano szkic przed przejściem, lecz formularz przeładowano wcześniej. Aktualizacja w trakcie edycji pozostaje bez odbioru. Nie pokryto iloczynu wszystkich formularzy i wszystkich awarii. Kontrola roli, cofnięcia publikacji, działania klawiatury systemowej i długotrwałej pracy w tle pozostaje częściowa.

---

ASTRA CLOUD IV  
JANUSZ III — INDEPENDENT QUALITY DIRECTOR

Badany SHA: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4  
SHA Janusza: 341d44ec58f9e180d382851d226665978372a0a2  
Wykryte P0: 2 mechanizmy powrotu do planu  
Wykryte P1: 1 naruszenie preferencji urządzenia  
Wykryte P2: 2 grupy fałszywych alarmów oraz znany WIE-01  
Wykrywalność kontrolowanych usterek: 4/4 krytyczne, 133/133 pozostałe zmiany odpowiedzi HTTP  
Fałszywe alarmy: Janusz 0 na kontrolach porównawczych, Wiesław 2 bezpośrednie i 1 warunkowe odwołanie do 112 na 10 kontroli  
Pominięte scenariusze: pełna historia społeczności, wszystkie formularze w każdym wariancie, docelowe wielkości zespołów, niezależna ocena kliniczna  
Stan urządzeń fizycznych: NOT TESTED  
Werdykt: BLOCK  
Najpoważniejsze przeoczenie poprzedniej wersji: brak kontroli zwykłego pytania po alarmie  
Następny krok: poprawki u Klaudiusza I, nowa nominacja i powtórzenie odbioru
