# BiegaMy Design System 3.0 • wydanie laboratoryjne

Punkt wejścia to /design3/one.css. Importuje sport.css, obszary.css i wejscie.css. Pliki wchodzą po istniejących arkuszach widoków. Zachować ścieżki względne. W osadzonych modułach działają osobne arkusze tydzien.css i world.css. Dostęp do plików kontroluje lista w publiczne.mjs. Nie dodawać ogólnego serwera katalogu.

## Paleta i hierarchia

| Token | Dark Performance | Light Editorial | Przeznaczenie |
|---|---|---|---|
| --czern | #07070A | #F8F5EE | Tło |
| --papier | #151619 | #FFFDF9 | Karty |
| --papier2 | #212226 | #EEE9DF | Kontrolki, drugi poziom |
| --ds-ink | #FCF9F1 | #191813 | Nagłówki |
| --tekst | #DEDDE0 | #423E39 | Tekst |
| --cichy | #BCBCC3 | #635F59 | Metadane |
| --ds-mark | #E8561E | #E8561E | Linie i elementy znaku |
| --ds-pop | #FF7944 | #A7350B | Akcent tekstowy |
| --ds-cool | #94DAE5 | #00677D | Fokus i dane |
| --linia | #35353A | #CFC9BD | Podziały |

Stride to lokalny Barlow Condensed w odmianie ExtraBold Italic na licencji OFL. Służy do krótkich tytułów, wyróżnionych miar i cytatów. W tekście i tabelach stosujemy Arial lub systemowy sans z cyframi tabelarycznymi. Odstęp --ds-gap wynosi 14–30 px. Tytuły skalują się z szerokością. W nagłówkach panelu występują trzy ukośne kreski. Zachować oryginalny znak BiegaMy i ikony z signature.mjs. Dekoracje SVG pominąć w drzewie dostępności. Przyciski ikonowe muszą mieć nazwę.

## Wzorce w One

| Obszar | Implementacja i reguły |
|---|---|
| Nawigacja | index.html, .sig-nawigacja, .sig-menu, .sig-rozwin i selektor kontekstu. Dolny pasek zachowuje safe area. Stan bieżący oznacza aria-current. |
| Motyw | .ds-motyw zawiera #ds-jasny. Stan kontroluje CSS :has. motyw.mjs pamięta wyłącznie wariant w sessionStorage. Strony bez JS wybierają wariant na stronie. Offline stosuje motyw systemu. |
| Formularze | Etykieta otacza pole. Przyciski akcji przez przycisk gospodarza, lokalne wybory type=button. .glowny z ciemnym tekstem na pomarańczu. Dla kontroli typowa wysokość 44 px, w gęstych widokach sprawdzić odstępy. |
| Filtry | filtrStrony(rodzic, etykieta, pary) przyjmuje pary element i jawny tekst wyszukiwania. Reset zwraca fokus. Nigdy nie dołączać nazw ukrytych przez serwer. |
| Tabela trenera | .ds-tabela ma caption, scope, wiersze zależne od filtra, lokalne przewijanie i skrót do karty. Brak planu, brak odczytu i liczba wykonanych pozostają różnymi stanami. |
| Trening | .sig-dzisiaj pokazuje dzisiejszą jednostkę. struktura renderuje do 24 kresek na etap i pełną liczbę w podpisie. Podgląd dnia i opis odcinka korzystają z oznaczeń tekstowych. |
| Kalendarz | .ds-miesiac pokazuje wpisy dostępne dla zawodnika. .sig-kalendarz zachowuje oryginalny mechanizm zmian. Tydzień osadzony jest widokiem tylko do odczytu. |
| Wykresy | .sig-plotno i .sig-dymek obsługują wskaźnik, strzałki i Escape. ds-odczyt działa na wspólnym rodzicu, tylko dla tej samej referencji osi. Null pozostawia przerwę. Nie interpolować pomiarów. |
| Mapy i World | Zachować mapy, siatki i opisy tras właściciela. Styl menu ograniczać do #menu. W trakcie gry nie modyfikować HUD ani canvas. |
| Status | [role=status], [role=alert], .uwaga, progress i [aria-busy]. Zachować oznaczenie niepełnych danych. Używać istniejących pustych stanów i akcji powrotu. |
| Potwierdzenia | dialog i role=dialog mają ograniczenie wysokości i wewnętrzne przewijanie. Zostawić mechanizmy otwierania, zamykania, potwierdzania i autoryzacji gospodarzowi. |
| Ruch | Wejście nagłówka i dialogu trwa 280 ms. Refleks i perspektywa medalu działają dla hover i fokusu. prefers-reduced-motion ogranicza ruch w panelu. |

Media w design3/media są lokalnymi ilustracjami, w tym materiałami generowanymi. Nie dokumentują osób, realizacji planu, rzeczywistych posiłków ani wydarzeń. Portrety i opisy redakcyjne pozostają w źródłach CMS. Nie podmieniać oryginalnych zdjęć profilowych dekoracją.

## Utrzymanie

Przy dodawaniu widoku sprawdzić pustą listę, częściowy zakres uprawnień, długie etykiety, fokus, motyw, brak połączenia i powrót. Dla osadzonych ramek wyłączyć wymuszenie schematu barw w automatyzacji. Motyw musi wynikać z bieżącego dokumentu. Szczegóły odbioru zawiera DOSTEPNOSC.md oraz kontrola.csv. Stan funkcji opisuje BRAKI.md.
