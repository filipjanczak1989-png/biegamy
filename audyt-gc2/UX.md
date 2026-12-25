# UX • ocena ekspercka b3e3ac5fd90cc53bf72216d10521778cc425d4f1

Otwórz Galeria.html. Nazwy odpowiadają rolom i pozycjom menu. Wybór przy wejściu nie gwarantuje utrzymania wariantu po nawigacji. Przykład ekrany/Trener-jasny-1366.png ma ciemne tło. Dlatego osobna próba motyw sprawdza zaznaczenie tuż przed zdjęciem. W pierwszej serii 112 kadrów, dwa timeouty kliknięcia Właściciel jasny 320 i 768, oba uzyskane w oddzielnym retry. Wcześniejszy błąd selektora w logs/ekrany-zly-selektor pochodzi z mojego skryptu. Rozmiary 320, 360, 390, 768, 1024, 1366, 1440, 1920. Widoczność przycisku oceniana wizualnie, w enumeracji tras używam też kliknięcia DOM, co nie dowodzi odnajdywalności z klawiatury. Wskaźniki small i clip to kandydaci do inspekcji, nie automatyczne naruszenia WCAG.

|Lp.|Najlepsze kadry i zaleta|Najsłabsze i koszt dla użytkownika|
|---|---|---|
|1|Zawodnik 1366, rytmy rozpisane czytelnie na odcinki|Kalendarz zawodnika 1366, tydzień praktycznie pusty mimo planu|
|2|Forma 1366, CTL/ATL i czytelna linia zera TSB|Powiadomienia, surowe wiersze z małymi akcjami|
|3|Miasto Dobra 390, wyrazisty cel i własna ilustracja|Profil sportowy 390, gęste sterowanie formularzem|
|4|Trener 1366, triage i pilne wiadomości|Dziennik treningów 390, drobne elementy wprowadzania danych|
|5|Odznaki, oryginalne grafiki i pamięć osiągnięć|Kalendarz 390 na ciemnym tle, stylistyczny uskok|
|6|Właściciel 1366, obraz pomaga wybrać kontekst pracy|Czesław 390, trudno objąć wszystkie sugestie|
|7|Kuchnia, szybki odczyt bilansu|Plan i wykonanie 390, trudno odróżnić od drugiego wejścia Plan|
|8|Czesław 1366 na jasnym tle, twarz i jedno pole rozmowy|Moje wizyty 390, aktualne rezerwacje giną pod grafikiem|
|9|Zawodnik 390, dyscyplina i dystans od razu widoczne|Start laboratoryjny, katalog osób zamiast prowadzenia|
|10|Zespół, priorytet spraw trenera przed analizą|Warsztat 390, długa droga od szkicu do aktywnego zlecenia|

## Kolejność poprawek dla Astry Cloud II

W każdym wierszu dwie przeszkody i jedna wspólna zmiana. P2 obejmuje funkcje, P3 szlif. To obserwacje eksperckie, bez testu rynku.

|Priorytet|Przeszkoda A|Przeszkoda B|Zmiana|
|---|---|---|---|
|P2|Plan i Plan i wykonanie|Dziennik i Dziennik treningów|Jedna nazwa celu na obu poziomach|
|P2|Forma i Forma i analiza|Kuchnia, Jedzenie i Dziennik żywieniowy|Wspólna nawigacja kontekstowa, wskaźnik aktywnego narzędzia|
|P2|Mój dzień otwiera Mój tydzień|Kalendarz pokazuje inny zakres niż propozycja|Pokazać osobno plan, szkic i zatwierdzone terminy|
|P2|Niedozwolona propozycja|Brak przejścia do właściwej roli|Zastąpić nieskuteczną akcję linkiem do konkretnego dnia trenera|
|P2|Wysoki nagłówek mobilny|Wielokrotne wybory konta i kontekstu|Jeden kompaktowy pasek z czytelną rolą|
|P2|Rezerwacja daleko pod ofertą|Brak szybkiego powrotu do najbliższego terminu|Najpierw pokaż bilet i stan rezerwacji|
|P2|Małe kontrolki dziennika|Dużo pól profilu na małym ekranie|Formularze sekcjami z etykietą powiększającą pole dotyku|
|P2|Po World brak widocznego przekazania wyniku|Komentarz dotyczy innego biegu|Przy wyjściu pokaż rodzaj sesji i jednoznaczne źródło interpretacji|
|P3|Podpowiedzi rozmowy wychodzą za kadr|Przyciski pytań mają nierówne wysokości|Zawijane propozycje, pełny tekst również przy powiększeniu|
|P3|Zbyt ostre przejście do ramki kalendarza|Lista powiadomień przypomina narzędzie administracyjne|Ujednolicić ramkę, typografię, fokus i stany puste|

Dark Performance jest mocniejszy w Studio i na odprawie. Light Editorial lepiej czyta się w analizie. Atutem są konsekwentne sportowe nagłówki i hierarchia metryk. Słaby punkt to przechodzenie między narzędziami, szczególnie powrót z modułu do właściwej osoby. Katalog kont, diagnostyczne listy i symulator nadal zdradzają laboratorium. Nagranie o niskim klatkażu nie wystarcza do oceny animacji, brak odbioru z czytnikiem i na fizycznym telefonie.
