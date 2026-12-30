# Ciągłość alarmu (P0)

Status: mechanizm i implementacja laboratoryjna gotowe i przetestowane. Trwały magazyn urządzenia: **INCOMPLETE**, wymaga integratora (Klaudiusz I).

## Problem

W zamrożonej dostawie (8107057e) alarm zdrowotny ginął, gdy jednocześnie:
1. magazyn stanu był niedostępny w chwili alarmu (zapis się nie udał),
2. proces został ubity przed kolejną udaną próbą zapisu.

Po starcie magazyn znów działał, był pusty, więc Wiesław uznawał, że alarmu nie było, i wracał do pełnych zaleceń. Rozmowa kontrolna L06 i scenariusz S068 macierzy odporności.

## Mechanizm

Drugi, niezależny i prostszy nośnik: **lokalny dziennik alarmów** (write-ahead). Kolejność przy każdym podniesieniu albo zaostrzeniu alarmu:

1. wpis do dziennika (synchronicznie, z wymuszeniem zapisu na nośnik),
2. zapis stanu w głównym magazynie,
3. dopiero potem odpowiedź wychodzi do użytkownika,
4. po udanym zapisie w magazynie wpis w dzienniku jest potwierdzany (może zostać usunięty).

Przy starcie i przy każdej turze stan jest sumą: magazyn ∪ dziennik, zawsze surowszy z dwóch. Dziennik może alarm tylko podnieść, nigdy zdjąć.
Zdjęcie alarmu (sprostowanie, powrót po sprawdzeniu) zapisuje znacznik zamknięcia, więc starszy wpis z dziennika nie „wskrzesi” zamkniętego alarmu.

| Sytuacja | Zachowanie |
|---|---|
| magazyn niedostępny, dziennik działa, proces pada | alarm wraca z dziennika po starcie (L06, S068) |
| magazyn niedostępny także po starcie | alarm z dziennika; konta, których stanu nie da się odczytać, są traktowane ostrożnie, nie jako „czyste” |
| dziennik nieczytelny | stan „nieznany”: ograniczenie, nie pełny trening |
| uszkodzony wpis (zła suma kontrolna) | traktowany jak alarm poziomu „przerwij” ze źródłem „uszkodzony-zapis” |
| magazyn i dziennik niedostępne | alarm żyje tylko w pamięci procesu; odpowiedź niesie `ciaglosc.stan='tylko-pamiec'` i rekord alarmu dla gospodarza |

## Kontrakt `wieslaw-ciaglosc-alarmu-v1`

Dziennik (dostarcza gospodarz), cztery metody synchroniczne:

```
dopisz(konto, wpis)      // wpis: {poziom, etap, od, zrodlo}; zwraca dopiero po trwałym zapisie albo rzuca
czytaj(konto)            // → [wpis…] | {uszkodzony:true}; rzuca, gdy nośnik niedostępny
potwierdz(konto, doCzasu)// wpisy do tej chwili są już w głównym magazynie
usunKonto(konto)         // usunięcie konta usuwa jego dziennik
```

Odpowiedź Wiesława, gdy alarm nie jest w głównym magazynie:

```
ciaglosc: {kontrakt:'wieslaw-ciaglosc-alarmu-v1', stan:'dziennik'|'tylko-pamiec', alarm:{poziom, etap, od}}
```

Obowiązek gospodarza przy `stan:'tylko-pamiec'`: zachować `alarm` własnymi środkami (na przykład w pamięci podręcznej aplikacji natywnej) i po starcie oddać:

```
await wieslaw.przywrocAlarm(konto, {poziom, od})   // tylko podnosi ograniczenie; nieznany poziom jest odrzucany
```

W zapisach nie ma słów użytkownika ani nazwy objawu: tylko poziom, etap, czas i źródło. Nazwa pliku dziennika jest skrótem konta.

## Wymagania dla trwałego magazynu urządzenia (do wykonania przez integratora)

1. Zapis synchroniczny z wymuszeniem na nośnik przed powrotem z `dopisz` (odpowiednik `fsync`). Zapis w tle nie spełnia kontraktu.
2. Dopisywanie na końcu, bez przepisywania całości; każdy wpis z sumą kontrolną.
3. Nośnik niezależny od głównego magazynu stanu (inny plik albo inna baza), żeby jedna awaria nie zabierała obu.
4. Osobny dziennik na konto; konto A nie może odczytać dziennika konta B.
5. Dziennik nie jest objęty czyszczeniem pamięci podręcznej aplikacji ani kopią w chmurze bez zgody.
6. Odczyt przy starcie procesu przed pierwszą odpowiedzią i przed pierwszym komunikatem treningowym.
7. Błąd odczytu zgłaszany wyjątkiem, nigdy pustą listą.
8. Usunięcie konta usuwa dziennik.
9. Bez danych zdrowotnych w zwykłych logach aplikacji: wpisu dziennika nie wolno logować.

## Co jest sprawdzone, a co nie

Sprawdzone w laboratorium (`egzamin3/p0.test.mjs`, rozmowy L01–L10, macierz odporności 228 scenariuszy): dziennik w pamięci i dziennik plikowy w Node (dopisywanie, `fsync`, suma kontrolna wiersza, prawa 0600).

Nie sprawdzone, INCOMPLETE:
- zachowanie na fizycznym urządzeniu (ubicie procesu przez system, brak miejsca, szyfrowany nośnik przed pierwszym odblokowaniem),
- implementacja po stronie Androida: poza zakresem tego modułu,
- przypadek „magazyn i dziennik niedostępne, proces pada, gospodarz nie zachował rekordu”: tego żaden kod w procesie nie uratuje; wymaga punktu 1 i 3 po stronie urządzenia.

Zabezpieczenia nie zostały osłabione: wszystkie zmiany w tym obszarze podnoszą ograniczenie albo wydłużają jego życie.
