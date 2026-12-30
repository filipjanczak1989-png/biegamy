# 30 barier przejścia

Pierwsze miejsca dotyczą rozliczeń. H to luki w transferze, także celowe ograniczenia prywatności. Nie wolno ich obchodzić.

Nr | ID | Skutek | Priorytet | Właściciel | Odbiór | Dowód
---|---|---|---|---|---|---
1 | VI-01 | Rozliczyć jeden bieg z trzech źródeł | P0 | K1 | Po decyzji operatora suma 4257 lub jawny wyjątek w księdze. | trust.json
2 | VI-02 | Odwrócić decyzję po wyłączeniu kopii | P0 | K1 | Odwrócenie wymusza ponowne rozliczenie albo blokuje zamknięcie. | trust.json
3 | W5 | Wycofać i przywrócić skorygowany wpis | P0 | K1 | Wycofany wkład wyjaśniony i rozliczony po wznowieniu. | trust.json
4 | D5 | Skorygować datę w źródle | P1 | K1 | Prawidłowy dzień we wszystkich okresach lub oznaczony konflikt. | trust.json
5 | VI-04 | Usunąć wpis u źródła | P1 | K1 | Brak w źródle ma jawny stan i decyzję osoby. | trust.json
6 | M5 | Skorygować dystans o pojedyncze metry | P1 | K1 | 5021 m wraca jako 5021 m. | trust.json
7 | O9 | Zachować źródło przy zmianie kolejności | P1 | K1 | Stały identyfikator albo widoczne uzasadnienie wyboru źródła. | order4
8 | VI-03 | Rozliczyć metr w raporcie operatora | P1 | K1 | SQL zwraca też 8514 m przed formatowaniem. | trust.json
9 | Z04 | Stadion bez nabijania bieżni | P1 | K1 / sprzęt | Bez wyboru urządzenia stadion daje bieżni 0 m. | equipment7
10 | Z05 | Ulica bez nabijania trenażera | P1 | K1 / sprzęt | Bez wyboru urządzenia ulica daje trenażerowi 0 m. | equipment7
11 | D09 | js/dzis-nowy.mjs:46 Zaloguj wynik | P2 | A2 | Po F5 formularz zostaje otwarty albo aplikacja wyjaśnia powrót. | return7
12 | H05 | Migracja · Odtworzyć samopoczucie po treningu | P1 | K1 + K3 | Zachowane wartości i braki. Brak nie staje się średnim samopoczuciem. | coverage6
13 | H06 | Migracja · Sprawdzić tętno starego biegu | P1 | K1 + K1 | Po zgodzie zgodne bpm. Cofnięcie blokuje panel trenera, sesje i eksport trenera. | coverage6
14 | H08 | Migracja · Odnaleźć historię kontuzji | P1 | K1 + K1 | Odtworzyć daty po odrębnej zgodzie. Domyślna odmowa poza kontem. | coverage6
15 | H10 | Migracja · Porównać wcześniejszą regenerację | P1 | K1 + K3 | Daty i skale zgodne po zgodzie, bez uzupełniania luk. | coverage6
16 | H11 | Migracja · Otworzyć posiłki z kalendarza | P1 | K1 + K3 | Dzień, porcje i suma kcal zgodne po ponowieniu. Bez kopii przy odmowie. | coverage6
17 | H12 | Migracja · Zachować ustawienia diety | P1 | K1 + K3 | Po zatwierdzeniu zachowane jednostki i cele. Brak samoczynnego uruchomienia zaleceń. | coverage6
18 | H04 | Migracja · Odczytać odpowiedź trenera przy biegu | P1 | K1 + K3 | Po zgodzie odpowiedź wraca do właściwego wykonania. Odmowa chroni tekst. | coverage6
19 | H07 | Migracja · Otworzyć własny załącznik treningu | P1 | K1 + K1 | Osobny wybór właściciela, zgodny plik i odmowa odczytu po cofnięciu. | coverage6
20 | H21 | Migracja · Odczytać trasę zapisaną przy dawnym biegu | P1 | K1 + K1 | Oddzielna zgoda i odbiór prywatnego śladu albo bezpieczny odczyt u źródła. Trasa nie może stać się publiczna. | coverage6
21 | H22 | Migracja · Porównać historyczne międzyczasy bez ponownego łączenia zegarka | P1 | K1 + K3 | Dla odłączonego urządzenia sprawdzić kolejność, etapy i dystanse. Jeśli zapis zostaje tylko w details, sprawdzić odrębnie odzyskanie tego pola. | coverage6
22 | H03 | Migracja · Sprawdzić kto przesunął jednostkę | P1 | K1 + K3 | Historia zawiera autora, stan przed i po oraz cofnięcie. | coverage6
23 | H02 | Migracja · Dokończyć oczekujący wniosek o zmianę | P1 | K1 + K3 | Jedna odpowiedź zmienia plan raz albo osoba dostaje instrukcję dokończenia w starym systemie. | coverage6
24 | H09 | Migracja · Wrócić do ankiety startowej | P1 | K1 + K3 | Właściwa wersja ankiety i zgody. Nowy trener bez automatycznego dostępu. | coverage6
25 | H13 | Migracja · Odczytać historyczny raport | P1 | K1 + K1 | Oryginalny okres i treść w chronionym archiwum, bez ponownego generowania. | coverage6
26 | H15 | Migracja · Zweryfikować wydatek energetyczny biegu | P2 | K1 + K3 | Po zgodzie kcal odróżnialne od szacunku, brak pozostaje pusty. | coverage6
27 | H17 | Migracja · Powrócić do ulubionego przepisu | P2 | K1 + K3 | Lista per konto po restarcie i ponownym imporcie, bez duplikatów. | coverage6
28 | H18 | Migracja · Odszukać wcześniejszy przepis | P2 | K1 + K3 | Zgodne porcje i składniki, zachowane autorstwo oraz prawa publikacji. | coverage6
29 | H26 | Migracja · Otworzyć regulamin dawnego startu z profilu | P1 | K1 + K3 | Poprawny bezpieczny adres przy właściwym starcie. Brak adresu nie kieruje do innej imprezy. | coverage6
30 | H29 | Migracja · Rozliczyć historię cegiełek przypisanych do akcji | P1 | K1 + K1 | Zgodność historii publicznej i uprawnionego odczytu bez generowania wpłat lub ponownego naliczenia. | coverage6
