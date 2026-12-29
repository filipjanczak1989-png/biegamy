# 30 przewag ciągłości pierwszego BiegaMy

Pozycje 1–20 to pierwotna lista, 21–30 to rozszerzenie. Kolejność w grupach według skutków utraty kontekstu i pracy potrzebnej do odtworzenia. Każda przewaga dotyczy dostępu do własnej wcześniejszej historii po przejściu, nie stwierdza braku całego modułu One. Porównanie 51cdcf41 → d3617f9e. Kolumna danych wskazuje konkretny klucz kontrolowany w one/migracja/mapa-zrodla.mjs. Wynik automatycznej kontroli i powody wyłączeń w [dowodach](PROBY6.txt). Z użycia w kodzie nie wynika użycie przez konkretną osobę. Proponowani właściciele, bez przydzielania zadań. K1 odpowiada za migrację w każdym przypadku.

Nr | Czynność | Pierwsze BiegaMy | Dane niedostępne przez ten import | Priorytet | Właściciel | Odbiór po naprawie
---|---|---|---|---|---|---
01 | Odczytać poufną notatkę sprzed przejścia | trener.html:7644 | coach_athlete_notes | P1 | K3 | Autor widzi właściwy tag, historię i datę. Inny trener oraz zawodnik nie widzą treści.
02 | Dokończyć oczekujący wniosek o zmianę | js/plan-prosby.mjs:67 | plan_prosby | P1 | K3 | Jedna odpowiedź zmienia plan raz albo osoba dostaje instrukcję dokończenia w starym systemie.
03 | Sprawdzić kto przesunął jednostkę | js/plan-zmiany.mjs:274 | plan_zmiany | P1 | K3 | Historia zawiera autora, stan przed i po oraz cofnięcie.
04 | Odczytać odpowiedź trenera przy biegu | trener.html:3593 | training_logs.coach_comment | P1 | K3 | Po zgodzie odpowiedź wraca do właściwego wykonania. Odmowa chroni tekst.
05 | Odtworzyć samopoczucie po treningu | zawodnik.html:9525 | training_logs.feel | P1 | K3 | Zachowane wartości i braki. Brak nie staje się średnim samopoczuciem.
06 | Sprawdzić tętno starego biegu | zawodnik.html:9520 | training_logs.heart_rate | P1 | K1 | Po zgodzie zgodne bpm. Cofnięcie blokuje panel trenera, sesje i eksport trenera.
07 | Otworzyć własny załącznik treningu | zawodnik.html:11029 | training_logs.attachment_url | P1 | K1 | Osobny wybór właściciela, zgodny plik i odmowa odczytu po cofnięciu.
08 | Odnaleźć historię kontuzji | sb.js:2729 | injuries | P1 | K1 | Odtworzyć daty po odrębnej zgodzie. Domyślna odmowa poza kontem.
09 | Wrócić do ankiety startowej | ankieta.html:1280 | athlete_intake_forms | P1 | K3 | Właściwa wersja ankiety i zgody. Nowy trener bez automatycznego dostępu.
10 | Porównać wcześniejszą regenerację | sb.js:6086 | wellness | P1 | K3 | Daty i skale zgodne po zgodzie, bez uzupełniania luk.
11 | Otworzyć posiłki z kalendarza | kalendarz.html:1647 | nutrition_meals | P1 | K3 | Dzień, porcje i suma kcal zgodne po ponowieniu. Bez kopii przy odmowie.
12 | Zachować ustawienia diety | nutrition.html:1602 | nutrition_profiles | P1 | K3 | Po zatwierdzeniu zachowane jednostki i cele. Brak samoczynnego uruchomienia zaleceń.
13 | Odczytać historyczny raport | raporty.html:620 | ai_reports | P1 | K1 | Oryginalny okres i treść w chronionym archiwum, bez ponownego generowania.
14 | Odtworzyć firmę uczestniczącą w akcji | trener.html:8970 | akcja_firmy | P1 | K1 | Zachowana historia i zgody na logo oraz kwotę. Bez księgowania wpłat.
15 | Zweryfikować wydatek energetyczny biegu | zawodnik.html:9522 | training_logs.calories | P2 | K3 | Po zgodzie kcal odróżnialne od szacunku, brak pozostaje pusty.
16 | Zachować godzinę porannego komunikatu | zawodnik.html:9790 | athletes.morning_push_hour | P2 | K1 | Godzina lokalna zachowana po zmianie czasu. Powiadomienia wymagają opt-in.
17 | Powrócić do ulubionego przepisu | nutrition.html:2639 | przepisy_ulubione | P2 | K3 | Lista per konto po restarcie i ponownym imporcie, bez duplikatów.
18 | Odszukać wcześniejszy przepis | nutrition.html:2697 | recipes | P2 | K3 | Zgodne porcje i składniki, zachowane autorstwo oraz prawa publikacji.
19 | Otworzyć własną playlistę | radio.html:533 | radio_playlists | P2 | K1 | Zachowana kolejność identyfikatorów i prywatność. Bez kopiowania nagrań.
20 | Odczytać wynik dawnej gry | gra.html:1502 | game_scores | P2 | K1 | Tylko archiwum, bez reaktywacji gry i bez kilometrów sportowych.
21 | Odczytać trasę zapisaną przy dawnym biegu | sb.js:4231 | trasy | P1 | K1 | Oddzielna zgoda i odbiór prywatnego śladu albo bezpieczny odczyt u źródła. Trasa nie może stać się publiczna.
22 | Porównać historyczne międzyczasy bez ponownego łączenia zegarka | zawodnik.html:8754 | training_logs.splits | P1 | K3 | Dla odłączonego urządzenia sprawdzić kolejność, etapy i dystanse. Jeśli zapis zostaje tylko w details, sprawdzić odrębnie odzyskanie tego pola.
23 | Sprawdzić dawną kadencję zawodnika | trener.html:3565 | training_logs.cadence | P2 | K3 | Zgodne kroki na minutę po odzyskaniu z urządzenia i poprawna odmowa po cofnięciu zgody.
24 | Odróżnić przeczytane raporty treningowe od nowych | trener.html:3416 | training_logs.read_by_coach | P1 | K3 | Stary odczyt nie tworzy nowej pozycji do obsługi. Nowe konto nie dostaje dostępu poprzednika.
25 | Zachować odpowiedź obrazkową trenera | trener.html:3590 | training_logs.coach_gif | P2 | K3 | Dostępna pierwotna odpowiedź lub bezpieczny opis braku bez ujawnienia prywatnego adresu.
26 | Otworzyć regulamin dawnego startu z profilu | profil.html:3750 | races.url_regulamin | P1 | K3 | Poprawny bezpieczny adres przy właściwym starcie. Brak adresu nie kieruje do innej imprezy.
27 | Rozpoznać imprezę po dotychczasowej okładce | js/kalendarz-lista.mjs:105 | races.cover_url | P2 | K3 | Potwierdzić zgodę na obraz i właściwy identyfikator zawodów lub opisać niedostępność.
28 | Zachować preferencję raportów e-mail | zawodnik.html:9872 | athletes.email_reports_enabled | P2 | K1 | Wyłączenie pozostaje wyłączeniem. Ponowna aktywacja wymaga zgody, próba bez wysyłki.
29 | Rozliczyć historię cegiełek przypisanych do akcji | js/ulica.mjs:805 | akcja_cegielki | P1 | K1 | Zgodność historii publicznej i uprawnionego odczytu bez generowania wpłat lub ponownego naliczenia.
30 | Odzyskać polubione pozycje radia | radio.html:196 | radio_likes | P2 | K1 | Własny zbiór identyfikatorów zgadza się po ponowieniu. Bez transferu nagrań.

K1 — Klaudiusz I. K3 — Klaudiusz III. Dla danych szczególnych pierwszym krokiem jest zatwierdzona polityka i zgoda. Pozostawienie źródła dostępnego tylko uprawnionej osobie jest bezpieczniejszym rozwiązaniem przejściowym niż nieuprawniony import.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
OPERATION PRODUCT MATURITY
