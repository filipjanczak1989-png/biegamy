# Reality Check V • warstwa prezentacji

Baza d3617f9e8ec7ee3351771a27522d618a5e8830f0. Zakres zmian ograniczony do stylów i widoków. Bez zmian w panelu, pobieraniu danych, ukrywaniu treści, obliczeniach i zapisie.

## Do integracji
- W oknie dodawania widoczna kontrola biegu po wpisaniu 7,31 km i 43 min. Przy 1366 × 584, 641 i 768 sprawdzić też otwarcie sekund, zgodę i zamknięcie. Tło World przyciemnione w obu motywach.
- Otwieranie formularza i ponowne montowanie dymków nie uruchamia już rozjaśniania ds-in. Nie wyłączać osłony prywatności. Nie potwierdzono źródła cyklicznej czerni na Windows.
- We własnej karcie opublikowanego wyniku zachować cofnięcie i jego potwierdzenie. Dopiero po cofnięciu można wybrać aktualny trening, pola i wyrazić nową zgodę. Nie ma pewnego powiązania starego wpisu z biegiem. Nowa publikacja ma odrębny identyfikator, dawny wpis pozostaje prywatny.
- Start z wynikiem otwiera drogę do statystyk, dziennika, medali oraz wbudowanej kroniki Soul. Brak automatycznego tworzenia biegu, medalu lub publikacji. Sprawdzić również układ przy braku Soul, dostępie trenera i pustej historii.
- Odmiana w kronice, materiałach zawodnika i okresie wyzwania. Próby językowe uruchamia polecenie node --test one/design3/rc5/odmiana.test.mjs.

## Do Klaudiusza

1. W 1.3.5 wejście przez pierwsze.mjs, sekcja Starty, przycisk Kronika wywołuje idz('Kronika'). Występuje tytuł Kronika i zawartość dziennika żywieniowego. Kronika jest akcją Soul, nie zwykłą sekcją. W zablokowanym pierwsze.mjs należy podłączyć przycisk do tej samej akcji co Ja lub zrezygnować z powtórzenia w pasku. Testować treść i powrót fokusu. Nowy skrót Otwórz kronikę w podsumowaniu korzysta z istniejącego modułu.
2. Przy odpowiedzi Wiesława aktywny element na 33–167 ms zmienia się z INPUT na BODY i wraca. Zestawić z oknem root.inert w panel.mjs i czasem aktualizacji wiadomości. Wyjaśnić na telefonie, czy powoduje to chowanie klawiatury. Nie zmieniać ochrony konta.
3. Przy zgłoszeniu czerni na Windows zestawić czas fizycznej klatki z visibilitychange, pointer:fine, klasą ukryte, aria-busy, podmianą węzłów i utratą fokusu. W 1.3.5 styl .ukryte ukrywa główne obszary. Opóźnienie 10 s zależy od dopasowania pointer:fine. Nie zmieniać zasłony na podstawie samej hipotezy. W próbach na Linuksie nie wystąpiło przejście w stan ukryty.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
