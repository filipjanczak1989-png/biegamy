# Co jest w BiegaMy One, a czego nie ma

Stan na 1 stycznia 2027. Kolumna „Gdzie” mówi o nominowanym 1.4.7 (`4a26efa24c374c6832dfd71c248f0777e93240ae`), o ile nie napisano inaczej.

| Kategoria | Funkcje | Gdzie | Dlaczego nie od razu, kto odpowiada |
|---|---|---|---|
| 1. Dostępne | dziennik, wpis ręczny, plik FIT, GPX i TCX, plan i kalendarz, analiza i rekordy, odznaki, społeczność, wiadomości, praca trenera, „Pomoc i bezpieczeństwo”, kopia danych konta | 1.4.7 | |
| 2. Po włączeniu modułu | połączenie z intervals.icu i plan na zegarek, powiadomienia, przeliczenie 26 odznak okresowych, Wiesław | 1.4.7, domyślnie wyłączone | operator albo osoba, za zgodą |
| 3. Wyłącznie w laboratorium | Centrum z gotowymi osobami, Native Run, World, lustra i Studio OS, porównanie dwóch biegów na mapie | osobne gałęzie | dane zmyślone, właściciele modułów |
| 4. W pierwszym BiegaMy | dawne zdjęcia i trasy, komentarze, wyszukiwanie produktów po kodzie, radio, dawne wyniki gry | tylko tam | 30 wyłączeń z przeniesienia, spis w raporcie Astry Cloud I (`f2b02a82`). Właściciel: Klaudiusz I |
| 5. Oczekujące na integrację | jedno wczytanie pliku, mapa i odtwarzanie, trasa na urządzeniu, numer 112 w menu, poprawki pomiarów, polskie pola i pytania | następca 1.4.8 | odbiór zespołu |
| 6. Oczekujące na sprzęt | pierwszy bieg z telefonem, Windows, zegarek, głos, czytnik ekranu | | Astra Lokalna, Filip i Kasia |
| 7. Oczekujące na decyzję | 30 dni po alarmie, silny ból z formularza, odznaka i akcja z niepewnego pomiaru, stara akcja, klucz podpisu | | Dyrektor, przy zdrowiu także lekarz |
| 8. Wyłączone dla bezpieczeństwa | Wiesław, prawdziwe dane, szeroka Beta, przeniesienie historii, podkład mapowy z internetu, trasa dla trenera | 1.4.7 i 1.4.8 | J17-01 (Cloud III), świadek poza maszyną (Astra V), zgody |

## Dokumenty a ekrany

Sprawdzone przez przejście ekranów w Chrome.

| Dokument mówi | Ekran | Wynik |
|---|---|---|
| 1.4.7: „Dzisiaj” → „Zmierz bieg telefonem” | przycisk jest, prowadzi do opisu osobnej aplikacji | zgodne, ale nazwa obiecuje więcej. W 1.4.8 „Pomiar biegu na Androidzie” |
| 1.4.7: analiza pliku i zapis pliku | dwa osobne miejsca i dwa wybory tego samego pliku | zgodne i niewygodne. W 1.4.8 jedno |
| 1.4.7: łączenie telefonu kodem | nie ma go na ekranie | zgodne: aplikacja nie ma internetu |
| 1.4.7: poprawka dystansu | tylko w „Importy i porównania” | trudno znaleźć. W 1.4.8 w karcie treningu |
| Instrukcja Centrum: duży przycisk uruchamia One | uruchamia odrzucone 1.0.2 | **niezgodne**, K1-CENTRUM w rejestrze |
| Native Run: „Podsumowanie do pliku” | w 0.4-lab „Zapisz do pliku” z wyborem trasy | dokument poprawiony |

## Bez Wiesława

Dziesięć rzeczy, które muszą działać przy wyłączonym Wiesławie. Dowody: `niezalezne-one.test.mjs`, próby `niezalezne`, `niezalezne-ekrany`, `droga`, `ochrona`. Te same testy chodzą na 1.4.7 i 1.4.8.

| Funkcja | Zależy od Wiesława? |
|---|---|
| plan, historia, dodanie aktywności, analiza | nie |
| ochrona, zgłoszenie dolegliwości, wyjaśnienie alarmu | nie, od 1.4.7 są w podstawowym One |
| kontakt z trenerem | nie |
| synchronizacja, obsługa zegarka | nie |

**Powrót do 1.4.6 włącza Wiesława**, a alarm wyjaśnia się tam tylko w rozmowie. Centrum z poprawką mówi o tym przed powrotem. 1.4.6 ma ponadto otwarte J17-01, więc powrót ma sens do sprawdzenia danych, a nie do biegania.

## Granica z Wiesławem na później

Przyjmuję układ Cloud III: osobny program obok One, `484fec870f8ee53ebd1bb358fa44abf848214d5f`. Nie nakładam łatki `one-1.4.7.patch`, bo zmienia pliki ochrony podstawowego One.

1. One wydaje pomocnikowi osobną sesję: sześć poleceń, krótki czas, osoba odbiera ją w każdej chwili.
2. Jedyny zapis to zgłoszenie, które może tylko wstrzymać trening. Zamyka je człowiek w One.
3. Usunięcie konta w One odbiera sesję i każe pomocnikowi skasować dane.
4. Dopiero potem J17-01 na nowym zestawie Janusza, lekarz i psycholog.

Punkty 1 i 3 to praca po stronie One. Nie zaczynam ich przed odbiorem 1.4.8.
