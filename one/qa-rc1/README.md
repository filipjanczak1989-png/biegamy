# Niezależny odbiór BiegaMy One RC1

Pakiet testowy Cloud Lab. Bez wdrażania aplikacji. Uruchom w oddzielnej, czystej kopii kandydata z przygotowanymi zależnościami One, bez danych użytkowników, usług produkcyjnych i sekretów. Wymaga Node 24.12.0, Python 3.10+, Playwright z route_web_socket i Chromium. Katalog QA może pozostać w innej kopii. Serwery korzystają z lokalnych baz tymczasowych.

## Procedura

1. Ustal u wydawcy pełny SHA RC1 i odpowiadający mu ref. Sam HEAD Convergence nie stanowi nominacji. Zachowaj źródło nominacji. Pobierz ref do osobnej kopii, zweryfikuj SHA, utwórz odłączone drzewo i przygotuj zależności zgodnie z instrukcją One.
2. Ustaw QA na bezwzględną ścieżkę tego katalogu, SHA na potwierdzone 40 znaków, REF na pełną nazwę gałęzi lub tagu, WYNIKI na nowy katalog poza kopią. Z katalogu głównego kandydata wykonaj

```sh
python3 "$QA/odbior.py" "$SHA" "$WYNIKI" --rc1 "$REF"
```

Dla kontroli narzędzi zamiast opcji --rc1 i refu użyj --kalibracja. Tryb wydania sprawdza aktualny ref na origin przez git ls-remote, w tym tag opisany. Przy przesuniętym refie ustal przypięty ref z wydawcą. Pozostałe kroki działają lokalnie. Sprawdź logi TAP, wyniki.json i obrazy. Kod 2 oznacza niespełnione kryterium grupy lub zmianę kopii. Błąd wstępny przerywa start. Kod 0 wymaga kompletu prób bez skip, todo i anulowań oraz 41 obrazów. Nie zastępuje niezależnej decyzji.

## Warunki Bety

| Próba | Wymagany wynik |
|---|---|
| QA01 | Genesis wymusza aktywną rolę i organizację. Plan i treningi mają niezależne zgody. Jawna odmowa i filtrowanie pól także po restarcie. |
| QA02 | Dwie sesje, jeden post, komentarz i stan odczytu. Obca organizacja i użytkownik bez dostępu. Blokada i cofnięcie działają przy konflikcie importu. |
| QA03 | Syntetyczny plik FIT, dwie sesje, jeden import, jawne zatwierdzenie, raz 12 km w dzienniku i celu, jedno przyznanie, publikacja tylko dystansu za zgodą, cofnięcie i ponowienie po restarcie. HTTP 501 nie jest zaliczeniem. |
| QA04 | Przerwanie procesu podczas zapisu, ponowienie w odwrotnej kolejności, wykrycie konfliktu, zmiana schematu, rollback i niezależne porównanie kopii SQLite. Zgodność autorów, zakresów, wersji i treści wszystkich 18 zdarzeń tablicy, medali, wyzwań i World w dwóch organizacjach. |
| Kopie i akcje | Odtworzenie pięciu magazynów, utrzymanie odmowy, brak duplikatów i dostępu starej sesji. Osobno zamknięta akcja i brak wyniku w innej organizacji. World nie jest potwierdzeniem wpłaty. |
| Chromium | Tylko lokalny origin, bez service workerów i WebSocket. Dziesięć ekranów na 320, 390, 768 i 1280 px oraz odmowa trenera. Tytuł, język, szerokość, nagłówki, nazwy kontrolek, Tab i Enter. |

Przy błędzie zatrzymuje się dany scenariusz. Dalszych asercji w nim nie licz jako wykonanych. Awaria importu modułu blokuje uruchomienie jego prób. Przy zmianie API uzgodnij odpowiednik i powtórz odbiór bez zmniejszania zakresu. Archiwum syntetyczne nie rozstrzyga kompletności migracji rzeczywistych danych. Osobno porównaj źródło i cel dla akcji organizatora, deklaracji i potwierdzonych wpłat, jeżeli kandydat wprowadza ich migrację. Wykonaj ręczne próby czytnika, kontrastu, dotyku i porządku fokusu. Chromium na zadanych szerokościach nie potwierdza pełnej zgodności WCAG.

BLOCK przy braku kandydata, utracie historii, wycieku, podwójnym naliczeniu lub niezweryfikowanej ścieżce krytycznej. APPROVE WITH CONDITIONS wymaga opisania pozostałych niekrytycznych usterek, właściciela i terminu ponownej kontroli. APPROVE po pozytywnym odbiorze wszystkich wymagań na jednym SHA.
