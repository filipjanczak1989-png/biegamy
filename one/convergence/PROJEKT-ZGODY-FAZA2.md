# Zgody na dane o zdrowiu: projekt nowych wersji tekstów

> **PROJEKT z 24.12.2026, niezatwierdzony i nieaktywny.** Ten plik niczego w One nie zmienia. Obowiązują teksty z `dokumenty/ZGODY-ZDROWIE.md`.
> Do przeczytania przez prawnika i zatwierdzenia przez Filipa. Po zatwierdzeniu treść trafia do `dokumenty/ZGODY-ZDROWIE.md`.

## Co się stanie po zatwierdzeniu

Zmiana tekstu rozdziału zmienia jego wersję. Zgoda na starą wersję przestaje wtedy wystarczać: One niczego nie usuwa, ale nie przyjmuje nowych danych tej kategorii i nie pokazuje ich trenerowi, dopóki osoba nie przeczyta nowej treści i nie zdecyduje od nowa. Nikt nie dostaje nowej zgody automatycznie. To zachowanie już działa i ma próby (`convergence-zdrowie.test.mjs`, „zmieniony tekst zgody”).

Zakresy dla trenera też się nie rozszerzają. Kto dał trenerowi plan i treningi, ten dał plan i treningi. Odczucia, tętno, żywienie i regenerację włącza się osobno, w Moim koncie, w zakładce Zgody.

## Część wspólna (zmienione jedno zdanie)

Było: „Trener zobaczy te dane tylko wtedy, gdy osobno mu na to pozwolisz.”

Propozycja: „Trener zobaczy te dane tylko wtedy, gdy osobno mu na to pozwolisz, dla każdego rodzaju danych z osobna. Zgoda na plan i treningi tego nie obejmuje. Pozwolenie cofniesz w każdej chwili, a trener przestanie widzieć te dane od razu.”

## Odczucia (zmiana)

Zgadzam się, żeby BiegaMy One zapisywał moje samopoczucie i notatki po treningu, a w generatorze planu brał pod uwagę odczuwany ból.

- Co zapisujemy: ocenę samopoczucia i notatkę, które dodajesz po treningu. O ból pyta generator planu. Tej odpowiedzi nie zapisujemy, wpływa tylko na układany plan.
- Po co: żebyś wiedział, jak znosisz obciążenie.
- Trener: zobaczy ocenę i notatkę tylko wtedy, gdy dasz mu zakres Odczucia i przy danym wpisie zaznaczysz, że jest dla niego. Jedno bez drugiego nie wystarcza.
- Bez zgody: okrążenia nadal możesz pokazać trenerowi, tylko bez oceny. Generator ułoży plan bez pytania o ból.
- Po cofnięciu znikną też odpowiedzi trenera na Twoje oceny.

## Żywienie (zmiana, jeśli trener ma mieć wgląd)

Zgadzam się, żeby BiegaMy One zapisywał moje posiłki i cele żywieniowe.

- Co zapisujemy: posiłki, porcje, własne produkty i przepisy, cele w kaloriach i gramach.
- Po co: żebyś widział podsumowanie dnia i tygodnia.
- Trener zobaczy Twoje posiłki, sumy i cele, gdy osobno mu na to pozwolisz. Twojej kuchni, czyli własnych produktów i przepisów, nie zobaczy.
- Bez zgody: dziennik posiłków i kuchnia pozostaną puste.

Uwaga techniczna: zdanie „Trener zobaczy Twoje posiłki, sumy i cele, gdy osobno mu na to pozwolisz.” musi zostać dosłownie. Kod otwiera trenerowi wgląd w żywienie dopiero wtedy, gdy przyjęta przez osobę treść je zawiera (`convergence/zdrowie.mjs`, `ZAPOWIEDZ_TRENERA`).

## Regeneracja (nowa kategoria)

Zgadzam się, żeby BiegaMy One zapisywał mój sen, zmienność rytmu serca (HRV) i tętno spoczynkowe.

- Co zapisujemy: długość snu, HRV i tętno spoczynkowe, które wpisujesz sam, po jednym wpisie na dzień.
- Po co: żebyś widział, czy odpoczywasz wystarczająco w stosunku do obciążenia.
- Trener: zobaczy te dane tylko wtedy, gdy dasz mu zakres Regeneracja.
- Bez zgody: tej części One po prostu nie ma. Forma i obciążenie liczą się z samych treningów.
- Po cofnięciu usuwamy wszystkie wpisy.

Do wykonania po zatwierdzeniu (dziś niezrobione): dopisanie kategorii `regeneracja` do Genesis (`ZDROWIE`, `ZAKRESY`), rozdziału do `dokumenty.mjs` i nazwy na ekran zgód. Do tego czasu tam, gdzie obowiązują zgody, One odmawia zapisu regeneracji (próba `odbiór 9`).

## Ból i dyskomfort (nowa kategoria, dopisana 24.12.2026 po powstaniu zgłoszeń bólu)

Zgadzam się, żeby BiegaMy One zapisywał moje zgłoszenia bólu i dyskomfortu.

- Co zapisujemy: dzień, miejsce i stronę ciała, nasilenie, wpływ na trening, Twój opis oraz to, czy ból trwa, czy ustąpił. Wszystko wpisujesz sam.
- Po co: żebyś miał historię tego, co i kiedy bolało, i mógł pokazać ją trenerowi.
- Trener: zobaczy zgłoszenie tylko wtedy, gdy dasz mu zakres Ból i dyskomfort i przy tym zgłoszeniu zaznaczysz, że chcesz mu je pokazać. Jedno bez drugiego nie wystarcza. Zobaczysz, kiedy trener je przeczytał.
- Czego One nie robi: nie rozpoznaje przyczyny, nie ocenia, czy możesz trenować, i nie wysyła trenerowi wiadomości poza aplikację. To nie jest porada lekarska. Z bólem, który niepokoi, idź do lekarza albo fizjoterapeuty, a przy objawach nagłych dzwoń pod 112.
- Bez zgody: tej części One po prostu nie ma. O bólu możesz powiedzieć trenerowi sam.
- Po cofnięciu usuwamy wszystkie zgłoszenia, a trener traci do nich dostęp.

Stan w kodzie: kategoria `bol` i zakres `bol` są w Genesis, rozdział nazywa się „Ból i dyskomfort” (`convergence/dokumenty.mjs`). Tam, gdzie obowiązują zgody, zapis jest zamknięty, dopóki tego rozdziału nie ma w zatwierdzonym tekście (próba `odbiór 14a`, próby w `bol.test.mjs`). Generator planu nadal pyta o ból osobno i od razu zapomina odpowiedź, co obejmuje zgoda na Odczucia.

Do sprawdzenia przez prawnika: czy opis wpisywany przez zawodnika może zawierać rozpoznanie lekarskie, jak długo przechowywać zgłoszenia, które ustąpiły, oraz czy zakres dla trenera wymaga osobnego oświadczenia.

## Analiza przez model AI (nowa, osobna zgoda, na przyszłość)

Obowiązujący tekst mówi: „Nie przekazujemy ich innym firmom ani modelom sztucznej inteligencji.” Dopóki to zdanie obowiązuje, brama AI musi być zamknięta, i jest (`brama-ai.mjs`: bez zgody na AI odmawia wszystkim).

Zanim jakikolwiek model dostanie dane, potrzebne są: decyzja, który dostawca i gdzie przetwarza dane, umowa powierzenia, zmiana powyższego zdania oraz osobna zgoda, o którą One zapyta dla każdego celu z osobna. Szkic:

Zgadzam się, żeby BiegaMy One przekazał [nazwa dostawcy] moje [treningi / treningi i odczucia / tętno / zdjęcie posiłku] w celu [analizy treningu / ułożenia planu / raportu / rozpoznania posiłku].

- Co przekazujemy: tylko dane potrzebne do tego celu. Bez imienia, nazwiska, adresu e-mail i numeru konta.
- Czego nie przekazujemy: danych innych osób ani danych, na których przechowywanie nie masz zgody.
- Wynik zawsze oznaczymy jako wygenerowany przez model.
- Zgodę cofniesz w każdej chwili. Od tej chwili nic więcej nie wychodzi, a odpowiedź, która właśnie powstawała, przepada.

## Notatki trenera o zawodniku (do decyzji, nie zgoda)

Trener zapisuje własne notatki o podopiecznym. Zawodnik nie widzi ich w aplikacji, ale dostaje je w kopii swoich danych, bo są to dane o nim. Trzeba zdecydować i napisać to wprost w dwóch miejscach: trenerowi przy polu notatki („zawodnik może otrzymać tę notatkę w kopii swoich danych”) i w polityce prywatności. Szczegóły w `ODBIOR-PRYWATNOSC.md`, ustalenie F4.
