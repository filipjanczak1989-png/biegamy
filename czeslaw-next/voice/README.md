# Sterowanie głosem w pamięci sesji

Moduł nie wywołuje syntezy, mikrofonu, odtwarzacza, sieci ani magazynu urządzenia. Jedna instancja na użytkownika i sesję. Katalog wejściowy zawiera wyłącznie zatwierdzone kwestie publiczne. Priorytety są przypisane w katalogu. Zdarzenie powiedz przyjmuje wyłącznie klucz.

```js
import { glos } from './glos.mjs';
const sesja = glos({ start: { tekst: 'Zaczynamy.', rodzaj: 'etap' } });
const efekty = sesja.przyjmij({ typ: 'powiedz', klucz: 'start' });
```

1. Wykonawca przetwarza efekty w kolejności. Dla przygotuj przekazuje do tej samej instancji zdarzenie gotowe z id efektu i polem audio typu Uint8Array albo blad z tym samym id. Bufor przechowuje kopię. Nagranie ponad budżet można odtworzyć jednorazowo.
2. Dla odtworz wykonawca rozpoczyna odtwarzanie. Dopiero rzeczywisty początek zgłasza jako start. Napis wyświetla przez textContent. Koniec odtwarzania zgłasza jako koniec, niepowodzenie jako blad. Wykonawca pilnuje limitu oczekiwania i zgłasza blad również po przekroczeniu tego limitu.
3. Przerwij od użytkownika usuwa kolejkę. Efekt anuluj wymaga zatrzymania także w trakcie przygotowania. Następne audio można uruchomić po zatrzymaniu poprzedniego. Zamknij kończy sesję i czyści pamięć. Spóźnionych odpowiedzi nie kierować do nowej instancji.
4. Kolejność to alarm, etap, korekta, rozmowa. Równe priorytety czekają w kolejności przyjęcia. Identyczny klucz oczekujący lub odtwarzany jest scalany. Pełna kolejka odrzuca ostatnią pozycję po uporządkowaniu. Alarm usuwa poprzednie wskazówki. Fizyczne zatrzymanie treningu pozostaje niezależne od głosu.

Domyślne limity wynoszą 8 oczekujących kluczy, 16 wpisów i 2 MiB nagrań w buforze. Pamięć odtwarzacza i dane przekazywane w efektach nie wchodzą do tego limitu. Brak podłączenia do produkcyjnego dostawcy.
