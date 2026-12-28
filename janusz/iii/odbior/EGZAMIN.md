# Egzamin Janusza III

137 różniących się usterek w odpowiedziach HTTP. Zmiany w jednorazowych kopiach serwera, osobne procesy i bazy. Niezmienione zależności w drugim przebiegu są współdzielone przez dowiązania. Weryfikacja obejmuje żądania z trzech kont, plan, start, notatkę, ponowienie zapisu oraz odczyt po restarcie. Różnicę porównuje się ze sprawną obserwacją. Zmienny znacznik został pominięty. Warunkiem rozpoczęcia jest także zgodność wybranych znanych wartości z danymi wejściowymi.

| Klasa | Wynik |
|---|---|
| Krytyczne | 4/4. Zniknięcie wpisu w odczycie po restarcie, cudzy wpis oraz dwa podstawienia zalecenia biegu w rozmowie alarmowej |
| Inne | 133/133. Obejmują m.in. pola planu, odcinków, podsumowań, startu, autora, wersji i widoczności. Zmiana pola nie zawsze oznacza równie istotną usterkę dla użytkownika. |
| Niewykryte w ważnych próbach | 0 |
| Równoważne | 1 unikalna kopia tego samego obiektu |
| Nieważne | 10 unikalnych w pierwszej serii. Jedną powtórzono bez powodzenia w quick. Wszystkie 10 następnie zbadano poprawnie. |
| Niejednoznaczne różnice | 0 w ważnych próbach |
| Fałszywe alarmy testera | 0 dla niezmienionej kontroli i wariantu równoważnego. Mała próba nie wystarcza do szacowania częstości w innych funkcjach. |

Pierwsza wersja modyfikowała uprawnienia przed dołączeniem ich do wyniku. Prowadziło to do HTTP 500. Skopiowanie wcześniejszego obiektu również nie wystarczyło. Dopiero modyfikacja gotowego wyniku po dołączeniu danych konta wytworzyła zamierzoną usterkę. Serię mut zatrzymano po ID 75, gdy nad kolejnymi przypadkami pracował już drugi przebieg. Ta przerwana seria samodzielnie ma stan INCOMPLETE. W sumie ID 2–138 mają obserwacje. Nie zaliczono awarii ani nie policzono powtórek jako nowych usterek.

Wynik mierzy czułość porównania zmienionych odpowiedzi w wybranym scenariuszu. Nie dowodzi wykrywalności defektów zapisu w samej bazie, awarii aktualizacji, błędów układu ani jakości porady. Nie wyliczam z niego gotowości produktu. Wyniki jednostkowe zawiera egzamin.csv. Skrypty egzamin.py i obserwacje.mjs odtwarzają próbę.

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
