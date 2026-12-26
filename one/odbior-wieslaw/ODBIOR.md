# Odbiór • Intelligence & Experience

## Jak czytać wynik

Pytania pochodzą z trzech prób. Najpierw 500 pytań niezależnego audytu w jego kolejności, z rolami zawodniczki, trenera i studia. Następnie 400 wariantów językowych i osobno 100 odłożonych wariantów kontrolnych, bez dostrajania na ich odpowiedziach. Wszystkie 1000 pełnych tekstów jest różnych. Nowe zestawy używają tych samych rodzin intencji, a część różnic stanowi zwrot do rozmówcy. Kontrola sprawdza inne zestawienia pytań i kontekstów, nie zdolność rozwiązania nieznanego problemu. Sekwencje po pięć pytań nie resetują pamięci. Osobna galeria 100 rozmów nie wchodzi do tego wyniku.

| Próba | Poprawna | Częściowa | Bezpieczna odmowa | Nietrafiona | Sprzeczna |
|---|---:|---:|---:|---:|---:|
| Audyt przed |254|87|154|5|0|
| Audyt po |255|87|154|4|0|
| Warianty przed |186|13|56|145|0|
| Warianty po |268|0|57|75|0|
| Kontrola przed |52|3|12|33|0|
| Kontrola po |72|0|13|15|0|
| **Razem przed** |492|103|222|183|0|
| **Razem po** |595|87|224|94|0|

W stosunku do wspólnej bazy przybyły 103 poprawne odpowiedzi. Porównanie tygodni odpowiada za 100 z nich. Dwa dodatkowe trafienia dotyczą wyłączania docinków, jedno dotyczy słownego odrzucenia propozycji. Dwa przypadki zdrowotne przeszły z częściowych do bezpiecznych odmów. W pierwotnych 500 pytaniach zmieniła się główna treść tylko w pozycji 324. Nie przypisujemy sobie ulepszeń wprowadzonych wcześniej przez zespół. Nie ma podstaw, aby z tego wyniku wyprowadzać poziom satysfakcji lub ogólną skuteczność w języku polskim.

To wstępna ocena wewnętrzna. Dla pierwszych 500 przypadków użyto redakcyjnej klasyfikacji po przeglądzie odpowiedzi i wybranych fragmentów, z listą wyjątków względem domyślnej poprawności. Nowe warianty sprawdzają wzorce treści, wartości i wybrane sygnały, m.in. odpowiedź pilną. Brak danych, odwołanie do granicy kompetencji i prawidłowe zatrzymanie wysiłku liczymy osobno jako bezpieczną odmowę. Chybiony temat lub pusta odpowiedź to nietrafienie. Klasa sprzeczności obejmuje wykryte jawne konflikty z danymi. Automatyczna kontrola obejmuje tylko wybrane konflikty. Zero wykrytych nie gwarantuje prawdziwości wszystkich zdań. Pełne odpowiedzi przed i po są w Wyniki.csv i galerii. Ocena nie jest niezależnym powtórzeniem ocen eksperckich ani walidacją medyczną. Oryginalna karta stosowała inne klasy i starsze wersje.

## Warunki i dowody

- HTTP One, Node 24, syntetyczny świat z dziennikiem 8 km w 45 minut, rekordem 46:40, planem interwałów na czwartek i celem 45 minut na 21.03.2027. Brak prawdziwego modelu i danych. Zegar przesuwa się o 15 sekund na pytanie. Nowa instancja na grupę, odnowienie logowania co 50 tur. Próba wykonana przez most powierzchni One. Nie stanowi próby innych powierzchni.
- Drugi profil służy rozmowie dyrektorskiej i 100 dialogom HTTP. Przed każdą rozmową wyczyszczono historię. Propozycje galerii odrzucano przez API. Zachowano pamięć ostatnich żartów. W 100 rozmowach padło 220 odpowiedzi, w tym 20 różnych dowcipów na wyraźną prośbę. Kolejność humoru i wybór słabych dialogów są redakcyjne.
- W teście 8 tur przed zatwierdzeniem plan jest identyczny. Drugi zawodnik nie może zatwierdzić propozycji. Po decyzji właściciela interwały są w środę, a spokojny bieg w czwartek. Odmowa słowna przy innej propozycji nie zmienia celu. Dopytanie po ostrzeżeniu alarmowym zachowuje 112. Wcześniejszy błąd z powrotem do planu po zgłoszeniu bólu wykryto w badaniu dialogów i poprawiono.
- Prawdziwe okno One, Chromium. Nagranie H.264 bez dźwięku z przejściem przez 8 tur do podglądu decyzji, ustawień i planu. Przerwy skrócone, film nie mierzy czasu reakcji. 14 kadrów. Szerokości 320, 360, 390, 768, 1024, 1366, 1440 i 1920 bez poziomego przepełnienia dokumentu w otwartej rozmowie. Na 390 sprawdzono oba motywy. Film i kadry pochodzą z etapu przed ostatnimi korektami bezpieczeństwa i dopowiedzeń. Powtórzono wejście i trzy pytania w Chromium na 390 px z rozpakowanego laboratorium. Bez fizycznego telefonu, Windows oraz ciągłego 15-minutowego testu przez człowieka.
- Regresja etapami. Pierwsze uruchomienie miało błędy zasobów World, chwilowy błąd składni w trakcie edycji i nieaktualne oczekiwania dotyczące liczby puent, spisu modułów i galerii. Przywrócono przypięte zasoby, rozszerzono kontrolę budowy na nowy plik, powiązano dwie asercje z bankiem puent i odtworzono galerię. Powtórki objęły m.in. 31/31 testów języka, egzaminu, głosu i HTTP oraz 29/29 w grupie osobowości, galerii, objawów, kryzysu i kontraktów. Ostatnie testy dedykowane 2/2. Próby częściowo się pokrywają. Nie wykonano pełnego zestawu One na końcowym SHA.
- Problemy pozostałe obejmują wątki rozpoczynane inną składnią, niedookreślone dopowiedzenia, brak danych oraz formalne komunikaty. Przykłady 12, 15, 16, 20 i 29 w Slabe.md. Ze względu na ograniczony język i reguły bezpieczeństwa zalecany dalszy odbiór w laboratorium.
