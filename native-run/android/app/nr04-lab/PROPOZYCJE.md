# Decyzje dla Klaudiusza I przed połączeniem

1. Baza 1 definiuje plik sesji, CRC32 i fsync. Laboratorium sprawdza alternatywę z prywatną bazą SQLite, FULL, AES-GCM i pojedynczą transakcją zdarzenia oraz stanu. Format native-run-v1 powstaje w pamięci na potrzeby odtworzenia. Nie zmieniono formatu plików integratora. Do wyboru pozostaje zastosowanie tego magazynu lub przeniesienie mechanizmów obsługi awarii na magazyn bazy 2. Nie prowadzić dwóch niezależnych dzienników.
2. NR-02 2cea32c23f248ddf9f177c7dbf6cd816dadcdfb3. Wycofanie lokalne przed wysyłką zostawia zajęty UUID. Nie podłączać sieci do tego wariantu. Przed etapem B potrzebne są strefa startowa, wersja, zakres konta i organizacji, uzgodniony skrót treści, odpowiedź związana z rewizją, wycofanie po utracie odpowiedzi oraz rozdzielenie podsumowania od polityki retencji trasy. ACK w testach oznacza wyłącznie potwierdzenie podsumowania. Stały profil laboratoryjny wyklucza wdrożenie wielokontowe.
3. Most1 to walidator żądań, nie publikować przez addJavascriptInterface. Host musi potwierdzić główną ramkę i dokładny lokalny origin, sprawdzić właściciela, wystawić tylko publiczny stan z koperty v1, bez punktów, oraz potwierdzić wynik po transakcji. Przyciski laboratorium używają natywnej usługi bez JS. Dozwolony start to Spokojny bieg bez planu. Wycofanie i zakończenie sesji przerwanej z potwierdzeniem człowieka. Ujemny czas po zmianie numeru rozruchu blokuje odzyskanie do wyjaśnienia zegara.
4. Przed pierwszym sprawdzeniem aktualizacji założyć blokada(window) z update.mjs. Odtworz wymaga odpowiedzi z polem stan znormalizowanym do tekstu przez host. Wywołać zmiana przy starcie jeszcze przed zleceniem usługi i po każdej potwierdzonej zmianie. Stan nieznany blokuje przełączenie. Nie czyścić blokad innych modułów. Powtórzyć test natywnie pod tą samą blokadą co start przed przełączeniem wersji. Mechanizm nie powstrzymuje wymuszonej instalacji systemowej. APK nie ma aktualizatora. Testowane zdarzenie one-przed-aktualizacja w One, brak połączenia działających aplikacji.

## Panel.kt w One

pakiet.mjs dodaje dwa fonty i pięć obrazów. Filtr drogi dopuszcza litery, ale wybór MIME odrzuca obie końcówki. Proponowany dodatek w zasob, wyłącznie dla GET z https i encodedAuthority równym appassets.androidplatform.net, bez zapytania i fragmentu. Zachować kontrolę encodedPath, bez dekodowania procentów i normalizacji. Użyć plik po zdjęciu początkowego ukośnika. Wstawić zamiast dotychczasowego else zwracającego null przy wyborze MIME.

```kt
else -> when (plik) {
    "fonty/bebas-neue.ttf", "design3/media/stride.ttf" -> "font/ttf"
    "design3/media/tor.webp", "design3/media/ruch.webp",
    "design3/media/day.webp", "design3/media/stol.webp",
    "design3/media/world.webp" -> "image/webp"
    else -> return null
}
```

Dla font/ttf i image/webp użyć kodowania null jak dla image/png. Zachować CSP i nosniff. Odrzucić inny host, port, katalog, zakodowany separator, dodatkowy font i dowolny plik poza listą. Panel.kt pozostaje bez zmian.

ASTRA CLOUD III — ANDROID, GPS & BACKGROUND RELIABILITY
