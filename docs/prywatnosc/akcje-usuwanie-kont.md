# Usuwanie kont uczestników akcji charytatywnych (Privacy Shield II, pkt 5)

## Co dzieje się dziś

Sprawdzone testem na lokalnej bazie, na zrzutach funkcji z produkcji (`blizna-654`, scenariusz „bez migracji”).

**K1. Usunięcie konta zmniejsza licznik akcji.** `akcja_km_okna` sumuje na żywo tabelę `training_logs`. `delete_my_account` kasuje treningi usuwanego konta, więc jego kilometry znikają z sumy akcji z mocą wsteczną. Na tej sumie stoją: publiczny licznik, progi, zamknięcie akcji po osiągnięciu celu i wpłaty liczone od kilometra. W teście: suma 118 km, po usunięciu jednego konta 10 km. Przy trwającej akcji jedna osoba z dużym przebiegiem, która usunie konto, cofa licznik.

**K2. Deklaracja sponsora znika.** `delete_my_account` kasuje wiersz `akcja_sponsorzy` (stawka za kilometr zadeklarowana przez konto). Suma zadeklarowanych stawek spada.

**K3. Zapis na bieg wirtualny zostaje z imionami.** Wiersze `akcja_bieg_uczestnicy` usuniętego konta, razem z imieniem zapisanej osoby i imionami dopisanych dzieci, a także `akcja_bieg_maile` i `akcja_bieg_zgody`, zostają do zwykłego sprzątania 90 dni po biegu. Jeśli osoba zgodziła się na imię na liście ukończonych albo na ranking, imię dalej jest tam widoczne, choć konto jest usunięte.

Co już działa dobrze: wynik biegu po skasowaniu treningu obsługują wyzwalacze z 20261219 (przed końcem biegu wynik się czyści, po końcu zostaje zamrożony), odznaki konta znikają, dane gry znikają.

## Rozwiązanie: migracja `20261293_akcje_po_usunieciu_konta.sql`

| Sprawa | Po migracji |
|---|---|
| K1 | Tuż przed skasowaniem treningów kilometry konta są liczone dzień po dniu **tą samą funkcją co licznik** (te same limity dobowe, rodzaje aktywności, okno akcji) i dopisywane do tabeli `akcja_km_po_usunieciu` jako suma na dzień. W tabeli nie ma konta, zawodnika ani treningu. Licznik = żywe treningi + te sumy. |
| K3 | Imię w zapisie zamienia się na „Uczestnik” albo „Dziecko”, zgody na imię, e-mail i ranking są zdejmowane, wiersze o mailach i zgodach mailowych znikają. Sam zapis zostaje: numer startowy, dystans, ukończenie, odznaka. Liczby biegu (zapisani, dzieci, ukończyli, złote) nie zmieniają się. |
| K2 | Bez zmian, patrz warianty niżej. |

Dotychczasowa funkcja licznika nie jest przepisywana: dostaje nową nazwę (`akcja_km_okna_zywe`), a pod starą nazwą staje krótka funkcja, która dodaje obie liczby. Pozostałe liczniki wołają ją po nazwie, więc nie wymagają zmian. Wkład jednej osoby („mój wkład”) liczy się jak dotąd, bez zapisanych sum.

Sprawdzone testem: suma akcji przed i po usunięciu konta identyczna; limit dobowy, rower i dni sprzed startu potraktowane tak jak w liczniku; akcja testowa nic nie zapisuje; dwa konta z tego samego dnia sumują się; przeglądarka nie czyta tabeli i nie wywoła funkcji pomocniczej na cudzym koncie; wycofanie migracji oddaje obie funkcje bajt w bajt, ale odmawia, gdy w tabeli są już kilometry (bo cofnęłoby licznik).

## Co zostaje po usuniętym uczestniku i czy to jeszcze dane osobowe

- W `akcja_km_po_usunieciu`: akcja, dzień, liczba kilometrów. Przy jednym usuniętym koncie w danym dniu to są kilometry jednej osoby, ale bez niczego, co na nią wskazuje.
- W `akcja_bieg_uczestnicy`: numer startowy, dystans, czy ukończono, odznaka, data oświadczenia rodzica, powiązanie z wierszem `athletes`, który po usunięciu konta jest pustą skorupą („Usunięty użytkownik”). Po 90 dniach od biegu znika całość, jak dotąd.

Do potwierdzenia z prawnikiem: czy numer startowy na liście ukończonych bez imienia jest wystarczająco odłączony od osoby (kto zapamiętał cudzy numer, nadal go rozpozna). Jeśli nie, na liście publicznej usuniętego konta można pokazywać samą pozycję bez numeru; to jedna linia w `akcja_bieg_ukonczyli`.

## Warianty do decyzji

**Deklaracja sponsora (K2).**

- **S1, jak dziś:** usunięcie konta wycofuje deklarację, tak samo jak przycisk „wycofaj deklarację”. Proste i uczciwe wobec osoby, ale suma deklaracji spada.
- **S2:** deklaracja zostaje jako sama stawka bez konta (tabela na wzór kilometrów). Suma się nie zmienia, ale nie ma już od kogo tej deklaracji wyegzekwować, więc pokazywana suma byłaby zawyżona.

Rekomenduję S1 i dlatego migracja tego nie rusza.

**Dzieci w zapisach, także przy istniejącym koncie.** Imię dziecka zostaje w bazie do 90 dni po biegu. Można skrócić: po zakończeniu biegu imię dziecka bez zgody na listę zamieniać na „Dziecko” od razu, bo jest potrzebne tylko do dyplomu w aplikacji rodzica. Wymaga decyzji, czy dyplom ma po biegu nadal pokazywać imię.

**Moment wdrożenia.** Migracja dotyka funkcji trwającej akcji. Dwie drogi: (a) wdrożyć teraz, poza godzinami ruchu, po teście w wycofanej transakcji na bazie połączonej, bo K1 już dziś może cofnąć licznik; (b) poczekać do końca akcji, zgodnie z wcześniejszą zasadą „akcji nie ruszamy”. Rekomenduję (a), bo ryzyko K1 istnieje właśnie w trakcie akcji, a migracja nie zmienia żadnej liczby, dopóki nikt nie usunie konta.

## Czego nie sprawdziłem

Zrzut `akcja_km_okna` i `delete_my_account` w repo może się różnić od produkcji. Migracja ma strażniki (kotwica dokładnie raz, istnienie tabel i funkcji) i w razie różnicy odmawia bez zmian. Liczby na produkcji (czy ktoś z uczestników akcji już usunął konto i o ile cofnął się licznik) da się policzyć tylko tam; nie da się ich odtworzyć, bo treningi usuniętych kont nie istnieją.
