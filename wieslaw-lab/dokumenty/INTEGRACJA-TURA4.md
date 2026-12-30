# Instrukcja integracji tury 4 (dla Klaudiusza I)

Moduł laboratoryjny niczego nie zmienia w One. Poniżej jest lista tego, co trzeba podłączyć po stronie właścicieli. Integracja pozostaje u Klaudiusza I.

## 1. „Przebiegnij 400 metrów w tempie 4:30/km” (RC XVI)

Stan: One 1.4.3 (`c9ed0b92`) odpowiada celem tygodnia. Dowód i odtworzenie:

```bash
git worktree add --detach /tmp/one143 c9ed0b92
```

```bash
ONE=/tmp/one143 node --test wieslaw-lab/kontrola4/odtworzenie-one.mjs
```

Podłączenie:

1. Przed klasyfikacją intencji One wywołać `odcinek(tekst,{rob,zegar,port})` z `wieslaw-lab/inteligencja/odcinek.mjs`. `rob` to obiekt stanu rozmowy (moduł trzyma w nim `rob.odcinek` przez 10 minut, żeby rozumieć „a przy 5:00?”).
2. Wynik `null` oznacza „to nie jest zdanie o odcinku” i One idzie swoją drogą. Wynik `{odp}` zawiera `tresc`, `dodatki.dane {metry,tempoS,sekundy}` i przy poleceniu `dodatki.celOdcinka {…, zatwierdzony:false}`.
3. Strażnik zdrowia musi być pytany wcześniej. Przy otwartym alarmie odcinka się nie podaje.
4. `celOdcinka` to propozycja. Moduł nie zmienia planu ani aktywności; zatwierdza użytkownik.

## 2. Port obliczeń `wieslaw-port-obliczen-v1`

```
port = {
  zrodlo,                                // napis do śladu, na przykład 'one-rachunek'
  czasOdcinka({metry,tempoS}) → sekundy | null,
  tempoOdcinka({metry,sekundy}) → sekundy na km | null,
  dystans({sekundy,tempoS}) → metry | null,
  tempoNaKm({tempoNaMile}) → sekundy na km | null
}
```

One 1.4.3 nie ma dziś funkcji dystans i tempo na czas (pytanie „ile zajmie 400 m po 5:00/km?” trafia do analizy formy). Prośba do właściciela `one/czeslaw/rachunek.mjs` albo do Cloud II o cztery funkcje jak wyżej. Do tego czasu działa zastępnik `portLaboratoryjny`, który korzysta z istniejącej arytmetyki jednostek i nie jest kalkulatorem sportowym: nie zna stref, prognoz ani przeliczeń wyników. `null` z portu oznacza, że Wiesław nie odpowiada liczbą.

## 3. Kolejka głosu `wieslaw-kolejka-glosu-v1`

- Host nie trzyma własnej kolejki zachęt. Używa `wieslaw.glos(konto)`: `zakolejkuj({rodzaj,dane})`, `wypusc()`, `migawka()`, `przywroc(wpisy)`, `alarm()`.
- `migawka()` oddaje wpisy ze stemplem `{konto, epoka, czas}`. Host zapisuje je razem ze stemplem i po restarcie oddaje przez `przywroc`. Wpis bez stempla, z innego konta, z innej epoki albo starszy niż 10 minut nie zostanie wypuszczony.
- `wypusc()` zwraca dla każdego wpisu `{wypuszczony, powod}`. Tekst jest tylko przy `wypuszczony:true`. Odtwarzacz natywny mówi wyłącznie to, co dostał z `wypusc()`.
- Komunikaty bezpieczeństwa (`rodzaj:'bezpieczenstwo'`) wychodzą także przy alarmie.
- Dziennik kolejki (`wieslaw.dziennikGlosu()`) nie zawiera treści.

## 4. Warstwa po rozpoznaniu mowy `wieslaw-po-mowie-v1`

- Nowe wartości `polecenieAktywnosci.polecenie`: `pauza` (pole `pewnosc:'niepewne'`) i `wznow`. Dotąd były `skroc`, `zakoncz`, `marsz`. Odbiorca kontraktu `wieslaw-polecenie-aktywnosci-v1` musi je znać. Nieznane polecenie należy traktować jak `pauza`.
- `pauza` ma być odwracalna: wstrzymanie prowadzenia głosowego i zachęt, bez kończenia zapisu biegu.
- Jeśli Astra III przekaże pewność rozpoznania albo listę wariantów, warstwę da się zawęzić. Dziś działa na samym tekście.
- Odpowiedź z dopytaniem ma pole `rozpoznanie {kontrakt, pewnosc}`.

## 5. Opcje

| Opcja | Domyślnie | Co robi |
|---|---|---|
| `WIESLAW_PROPOZYCJE=1` albo `propozycje:true` | wyłączona | poluzowania fałszywych alarmów opisane w `PROPOZYCJE.md` |
| `WIESLAW_WIEDZA_OFFLINE=1` albo `wiedzaOffline:true` | wyłączona | około 40 sprawdzonych faktów ogólnych bez sieci; przy kryzysie i alarmie nieużywane |

## 6. Czego nie sprawdzono

Urządzenie, natywny odtwarzacz, prawdziwe rozpoznawanie mowy, Haiku. Wszystko to ma status INCOMPLETE.
