# Kontrakt: Wiesław obok One (`wieslaw-obok-v1`)

Dla Klaudiusza I. Wiesław jest osobnym programem obok niezmienionego One. **One 1.4.7 (`4a26efa2`) nie dostaje żadnej łatki.** Wyłączenie Wiesława nie wymaga niczego po stronie One.

## 1. Co trzeba dodać w One, zanim zobaczy to prawdziwa osoba

Dziś, w laboratorium, Wiesław używa zwykłej sesji wymyślonej osoby. Taka sesja w One może wszystko, co ta osoba. Ogranicza ją tylko plik `drzwi.mjs`, a nie One. Do prób to wystarcza, do ludzi nie.

Propozycja: One wydaje **sesję pomocnika**, którą osoba włącza na swoim ekranie i w każdej chwili odbiera.

| Cecha | Wymaganie |
|---|---|
| Zakres | wyłącznie sześć poleceń z punktu 2, sprawdzane w One |
| Ważność | krótka, osobna dla osoby i urządzenia; znika przy wylogowaniu, zmianie roli i usunięciu konta |
| Dane | `treningi`, `tydzienPlanu`, `mojeStarty`, `analiza` tylko przy osobnej zgodzie „Wiesław widzi plan i dziennik” |
| Domyślnie | brak sesji, czyli Wiesław wyłączony |

Bez tej sesji połączenie zostaje w laboratorium.

## 2. Zamknięta lista operacji

| Polecenie | Kształt | Skutek w One |
|---|---|---|
| `kontekst` | `{}` | odczyt: kto jest zalogowany |
| `treningi` | `{}` albo `{od: liczba}` | odczyt |
| `tydzienPlanu` | `{}` albo `{od: "RRRR-MM-DD"}` | odczyt |
| `mojeStarty`, `analiza` | `{}` | odczyt |
| `ochrona` | `{}` | odczyt |
| `ochronaZglos` | `{poziom: "112"/"przerwij"/"choroba"/"kryzys"}` | **jedyny zapis: może tylko wstrzymać treningi** |

Próba przechodzi po całym rejestrze poleceń One i potwierdza, że żadne inne nie wychodzi z procesu. Na liście nie ma usuwania i zmiany treningów, zgód, trenera, sporów, wiadomości ani `ochronaWyjasnij`.

## 3. Kto decyduje

- **Zmiana planu albo dziennika.** Wiesław zapisuje prośbę i nazywa ekran One. Zatwierdza człowiek w One. Przycisk potwierdzenia po stronie Wiesława niczego nie zmienia. Na życzenie sprawdza odczytem, czy w One coś się zmieniło.
- **Ochrona.** Źródłem prawdy jest One. Wiesław pyta o nią przed każdą odpowiedzią. Gdy sprawa trwa, nie ma modelu ani planu, jest wskazanie ekranu „Pomoc i bezpieczeństwo”. Wyjaśnia wyłącznie człowiek w One.
- **Nie wiadomo.** Brak odpowiedzi One to nie „brak ochrony”. Wiesław mówi, że nie może sprawdzić, i nie rozmawia o treningu.
- **Zgłoszenie, którego One nie przyjęło,** czeka w pliku, ponawia się samo i przeżywa restart. Człowiek widzi, że nie jest potwierdzone.

Zaburzenia odżywiania nie mają w One własnego zgłoszenia, więc idą jako `przerwij`, czyli blokada tej samej wagi. Dolegliwość i ciąża nie wstrzymują treningu także w One, więc zostają ostrzeżeniem w rozmowie.

## 4. Wyłącznik

Wyłączenie działa bez One, bez sieci i bez czekania na model. Każda tura w drodze przepada. Jedyny wyjątek: jeśli drugi czytnik już sprawdzał wypowiedź i znajdzie zagrożenie, zgłoszenie nadal trafia do One.

Przy wyłączonym Wiesławie lokalne reguły zagrożeń nadal odpowiadają, jeśli ktoś mimo to coś napisze w jego oknie. Wyłączenie zamyka też mikrofon i lektora we wszystkich kartach.

## 5. Usunięcie konta w One

One nie wie, że Wiesław coś przechowuje. Do czasu sesji pomocnika obowiązuje ręcznie: przed usunięciem konta przycisk albo polecenie `usun-wszystko` w Wiesławie. Docelowo One przy usuwaniu konta odbiera sesję, a Wiesław po odpowiedzi 401 dla usuniętego konta kasuje swoje dane. **Tego jeszcze nie ma**, bo One 1.4.7 nie odróżnia wylogowania od usunięcia konta.

## 6. Widok

Serwer rozmowy jest ten sam, więc widok Astry II działa bez zmian po jej stronie (próba: `proba-astra2.cjs`, jej zapis `b180a861`). Żeby wyłącznik zamykał także jej mikrofon, w `view.mjs` potrzebna jest jedna linia. W próbie dokleja ją serwer:

```js
addEventListener('wieslaw:wylaczony',()=>{resetAudio();controller.zakoncz('uzytkownik')})
```

## 7. Wycofanie

Zamknąć program Wiesława. One nie zauważa różnicy, bo nie ma w nim ani jednego zmienionego pliku. Sprawy zdrowotne już zgłoszone do One zostają w One. Dane Wiesława leżą w jednym katalogu podanym przy starcie.
