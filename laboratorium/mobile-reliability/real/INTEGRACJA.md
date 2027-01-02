# Klaudiusz I · adapter zapisu

Własny moduł [kolejka.mjs](kolejka.mjs) do podłączenia przez integratora. Brak podmiany panelu, API i APK. Zastosuj wyłącznie w prywatnym profilu z wyraźną zgodą i istniejącą ochroną One. Bez lokalnego przechowywania formularz online nadal musi działać.

1. Po zalogowaniu i uzyskaniu zgody przygotuj klucz, zanim zniknie sieć. Zachowaj serwerowy plik sekretu szkiców poza wydaniem i kopiuj go zgodnie z zasadami One. Bez stałego sekretu restart może uniemożliwić odzyskanie. Nie zapisuj kodu, sesji ani obiektu banku w pamięci trwałej.
2. Przekaż rzeczywiste api z api.kto i transakcjaKopii z convergence/bez-internetu.mjs. Funkcja zgoda ma sprawdzać bieżącą zgodę, tryb prywatny oraz generację sesji także po sygnale z innej karty. Uchwyt ma być jeden na generację. Zamknij i porzuć go przy wylogowaniu lub zmianie konta. Przy wycofaniu lokalnych kopii uruchom globalną transakcję oznaczWspolne i usuń uchwyty we wszystkich kartach. Dla samej kolejki zapomnij() wywołaj przed unieważnieniem dostępu. Przy błędzie usuwania pokaż brak potwierdzenia. Żądania oddanego serwerowi nie można uznać za cofnięte.
3. Serializuj zmiany pola w jednej karcie, zachowując op i rev z ostatniej zakończonej obietnicy. Zapisuj przy edycji, bez czekania na unload. Na konflikt wersji odczytaj listę, nie nadpisuj. Użyj obliczeń i walidacji formularza, nie przeliczaj godziny w nowej strefie po odzyskaniu.

```js
const bank = await podlacz(api, zgoda, transakcjaKopii)
let szkic = await bank.szkic({km:'7,315', min:'43', sek:'00', nagrody:false})
// Dopiero po świadomym zatwierdzeniu i walidacji pól przez One.
await bank.zlec(szkic.op, szkic.rev, {
  utc, metry:7315, czas:2580, wersja, potwierdzam:true
})
const wynik = await bank.wyslij(szkic.op)
```

4. Po powrocie użyj await bank.lista(). Pozycja szkic wymaga zatwierdzenia. Pozycja oczekuje zawiera dokładne, zamrożone q. Ponawiaj pojedynczo po dostępie do sieci na tym samym koncie. Nie twórz drugiego UUID, nie podbijaj wersji w tle, nie ponawiaj po konflikcie. Przy 401 poproś o wejście na konto. Przy niepewności pokaż „Nie znam wyniku. Sprawdź dziennik lub ponów ten sam zapis”. Przy konflikcie daj wybór otwarcia aktualnego wpisu lub pozostawienia kopii do porównania. usun(op,rev) usuwa wyłącznie lokalną kopię po decyzji człowieka. Odpowiedź „sprawdź kolejkę” wymaga ponownego odczytu. Wyjątki zapisu oznaczają brak potwierdzenia, pozostaw formularz otwarty.
5. Moduł przeznaczony dla prostego ręcznego biegu. Kopia zawiera datę, godzinę, dystans, czas, czas ruchu i przełącznik nagród. Przełącznik jest wskazówką dla formularza, nie poleceniem przyznania nagrody. Nie uruchamiaj go zamiast istniejącej ochrony notatki, zdrowia, rodzaju, zawodów lub interwałów. Nie przekazuj tam plików, śladu ani ocen. Nie wywołuj równolegle drugiego zapisu z formularza. Zakończ zwykły szkic zgodnie z polityką One dopiero po uzgodnieniu wszystkich kroków.
6. Serwer 1.4.11 zwraca id wpisu i rozpoznaje ponowienie treści. UUID kolejki pozostaje lokalny. Dla pełnej idempotencji między urządzeniami proponuję trwałe powiązanie organizacji, właściciela, typu i UUID z odciskiem niezmiennego żądania oraz ID wyniku w tej samej transakcji co bieg. Powtórzenie zwraca ten sam ID, zmiana treści daje konflikt. Po wycofaniu zachować informację o operacji zgodnie z retencją. Nie zmieniałam schematu serwera.

**Granica trwałości**. Zapis jest potwierdzony lokalnie po zakończeniu ścisłej transakcji IndexedDB. Brak miejsca, usunięcie danych witryny przez system, utrata sekretu, upływ 48 h lub wyłączenie kopii nie dają gwarancji odtworzenia. Przy pierwszym wejściu bez sieci i bez klucza nie ma nowych zabezpieczonych szkiców. Po restarcie offline wymagane ponowne uwierzytelnienie przy dostępie do serwera. Nie obiecuj odzyskania ostatniego znaku wpisanego tuż przed śmiercią procesu. Wydanie z innego origin nie widzi poprzedniego magazynu.

ASTRA CLOUD III
