# Zgoda zawodnika na wgląd trenera w dane o zdrowiu (Privacy Shield II, pkt 3)

Zasada: relacja trenerska nie zastępuje zgody. Trener bez zgody widzi plan, kilometry, czas i tempo. Tętno, sen, HRV, gotowość, odczucia po treningu, komentarze i zgłoszenia bólu widzi dopiero wtedy, gdy zawodnik to włączy, i przestaje widzieć w chwili, gdy zawodnik to wyłączy albo zmieni trenera.

## Co jest gotowe na tej gałęzi

| Element | Plik | Stan |
|---|---|---|
| Zgoda nr 4 w bazie: funkcja dla reguł, pytanie o stan, wycofanie przy zmianie trenera | `20261291_zgoda_trenera_zdrowie.sql` | sprawdzone na lokalnej bazie; niczego nie odbiera |
| Egzekwowanie dla `wellness` i `injuries` | `20261292_zgoda_trenera_egzekwowanie.sql` | sprawdzone na lokalnej bazie; z bezpiecznikiem |
| Karta zgody i przełącznik, stan dla panelu trenera | `js/zgoda-trenera.mjs` | gotowe, niepodpięte; zapis zgody zablokowany do zatwierdzenia tekstu |
| Testy | `blizna-652` (baza, 6 scenariuszy), `blizna-653` (moduł) | zielone |

Zachowanie potwierdzone testem na bazie: trener ze zgodą widzi tylko tego zawodnika, który ją dał; właściciel zawsze widzi swoje; obcy trener nic; wycofanie zgody odbiera wgląd od razu; zmiana trenera albo koniec współpracy wycofuje zgodę i nowy trener niczego nie dziedziczy; historia zgód zostaje.

## Tekst karty (szkic do zatwierdzenia)

> Twój trener zobaczy Twoje tętno, sen, odczucia po treningu i zgłoszenia bólu, żeby lepiej prowadzić Twój trening. Bez tej zgody widzi plan, kilometry, czas i tempo.

Przyciski „Włącz” i „Nie teraz”, odnośnik „Więcej” do `privacy.html#zdrowie`. Wersja `trener-zdrowie-1`. Moduł ma przełącznik `ZATWIERDZONA = false`: dopóki tak jest, nie zapisze zgody i nie pokaże karty. Zatwierdzenie tekstu przez prawnika i Dyrektora to osobny commit i wpis w `status-wdrozen.md`.

## Etapy wdrożenia (każdy z osobną zgodą Dyrektora)

1. **Baza, część bezpieczna.** 20261291. Nic się nie zmienia dla nikogo.
2. **Karta na produkcji.** Podpięcie `js/zgoda-trenera.mjs`: karta u zawodnika z trenerem (Dziś albo profil), przełącznik w Ustawieniach obok „Analiza Czesława”, w polityce nowy akapit w sekcji 4. Od tej chwili zgody się zbierają, trener widzi wszystko jak dotąd.
3. **Okres przejściowy.** Proponuję 14 dni z powiadomieniem dla zawodników z trenerem. W panelu trenera można już pokazywać, kto włączył zgodę (`stanDlaTrenera`).
4. **Egzekwowanie w bazie.** 20261292: `wellness` i `injuries`. Migracja sama odmówi, jeśli nikt jeszcze nie ma zgody.
5. **Kolumny w treningach.** Patrz niżej, to większa zmiana.
6. **Funkcje serwera.** Patrz niżej.

## Czego ten etap jeszcze nie zamyka

**Treningi (`training_logs`).** Tętno (`avg_hr` i pokrewne), samopoczucie i komentarz leżą w tych samych wierszach co kilometry. Reguła wierszowa nie ukrywa kolumn, a odebranie kolumn roli `authenticated` zepsułoby odczyt właścicielowi, bo właściciel i trener to ta sama rola bazy. Rozwiązanie: trener czyta treningi podopiecznych przez funkcję `treningi_podopiecznego(p_athlete_id, p_od, p_do)`, która bez zgody oddaje kolumny zdrowotne puste, a polityki trenera na tabeli znikają. Wymaga zmiany każdego odczytu `training_logs` w `trener.html` (plik zmienia też gałąź bramy AI, więc dopiero po jej scaleniu) i listy kolumn zdrowotnych uzgodnionej z bramą AI (`POLE_ZDROWIA` w `ai-brama.mjs`), żeby obie listy były jedną.

**Funkcje Edge.** Raport, brief i plan czytają bazę kluczem serwera, więc reguły ich nie dotyczą. Każda z nich pokazuje wynik trenerowi, więc przed włożeniem danych o zdrowiu do odpowiedzi musi zapytać `ma_zgode(konto, 4)`. Brama AI pyta już o zgodę nr 6 (wysłanie do modelu); to inna zgoda. Dopisanie warunku nr 4 należy do tych samych plików, które zmienia gałąź bramy AI, więc robi się to po jej scaleniu, w jednym miejscu: tam, gdzie brama wybiera zakres „ze zdrowiem” albo „bez zdrowia”, warunek ma brzmieć „zgoda 6 i zgoda 4”.

**Powiadomienie trenera o bólu** (`_shared/bol-trener.mjs`): push do trenera przy zgłoszeniu bólu. Zawodnik sam klika „Coś boli”, żeby trener wiedział, więc to można uznać za osobne, wyraźne działanie. Do potwierdzenia z prawnikiem, czy samo kliknięcie wystarcza, czy powiadomienie też ma zależeć od zgody nr 4.

**Raporty AI już zapisane** (`ai_reports`) zawierają dane o zdrowiu i trener je czyta. Po wycofaniu zgody proponuję ukrywać je trenerowi tą samą funkcją (reguła wierszowa wystarczy, cała tabela jest zdrowotna).

**Ankieta startowa.** Ma własną zgodę i własny problem (każdy trener czyta wysłaną ankietę przed przyjęciem). Opisane w materiale dla prawnika, pytanie 4.

## Podpięcie karty (gotowy przepis, do wykonania po decyzji)

`profil.html`: w nagłówku `<script src="js/zgoda-trenera.mjs"></script>` obok `zgoda-analizy.mjs`; w grupie Prywatność pod `#zg-analiza` nowy `<div id="zg-trener" class="zg-wiersz" hidden></div>`; funkcja bliźniacza do `pokazZgodeAnalizy`, widoczna tylko na własnym profilu konta, które ma `coach_id`. `sw.js`: dopisanie pliku do listy pamięci podręcznej (plik `sw.js` zmienia gałąź pierwszego Klaudiusza, więc po jej scaleniu). `privacy.html`: nowa wersja polityki z akapitem o zgodzie i testami przypinającymi wersję.

## Pytania do decyzji

1. Tekst karty: czy w tej postaci.
2. Długość okresu przejściowego przed etapem 4.
3. Co widzi trener w miejscu ukrytych danych: proponuję jedno zdanie „Zawodnik nie udostępnia danych o zdrowiu.”, bez zachęcania trenera do nacisku na zawodnika.
4. Czy brak zgody ma w czymkolwiek ograniczać współpracę. Proponuję: nie. Trener prowadzi wtedy z planu, kilometrów, czasu i tempa.
