# Komentarze i wiadomości po usunięciu konta: polityka a kod (Privacy Shield II, pkt 6)

## Rozbieżność

Polityka prywatności 1.7, sekcja 9:

> Celowo pozostają Twoje wiadomości i komentarze u ich odbiorców, ale podpisane już jako „Usunięty użytkownik”, bez powiązania z Twoją tożsamością.

Kod robi coś innego, i to od dawna. `delete_my_account` (zrzut z produkcji w repo) **kasuje**:

| Treść | Tabela | Co dokładnie znika |
|---|---|---|
| komentarze przy treningach | `log_comments` | komentarze napisane przez konto |
| rozmowa z trenerem | `messages` | cały wątek zawodnika, czyli także wiadomości trenera do niego |
| wiadomości między użytkownikami | `peer_messages` | wysłane **i otrzymane**, czyli znikają też u drugiej strony |
| komentarze w radiu | `radio_comments` | komentarze konta |
| posty profilu | `profile_posts` | posty konta |
| wpisy i komentarze w Społeczności | `wpisy`, `wpisy_komentarze` | dziś zostają przez błąd (U1); migracja 20261290 je kasuje |

Czyli zdanie z polityki nie jest prawdziwe w żadnym miejscu: nic nie zostaje jako „Usunięty użytkownik”. Do decyzji jest, czy dopasować politykę do kodu, czy kod do polityki.

## Warianty

### A. Kasujemy wszystko, co konto napisało (stan kodu plus 20261290)

- Polityka: zdanie o pozostających komentarzach znika, w jego miejsce: „Usuwamy też Twoje wpisy, komentarze i wiadomości. Rozmowa z trenerem i wiadomości wymienione z innymi osobami znikają u obu stron.”
- Kod: bez zmian poza 20261290.
- Za: najmocniejsze wykonanie prawa do usunięcia; treść komentarza często sama zdradza autora (imię, miejsce, start), więc anonimowy podpis nie wystarcza; najprostsze.
- Przeciw: druga strona traci swoją część rozmowy (trener traci własne wiadomości do zawodnika, znajomy traci otrzymane wiadomości); pod cudzymi wpisami mogą zostać odpowiedzi bez kontekstu.

### B. Zostawiamy treść jako „Usunięty użytkownik” (stan polityki)

- Polityka: bez zmian.
- Kod: `delete_my_account` przestaje kasować `log_comments`, `wpisy_komentarze` pod cudzymi wpisami, `peer_messages` i `messages`; 20261290 trzeba by zmienić przed wdrożeniem.
- Za: rozmowy innych osób zostają spójne.
- Przeciw: treść napisana przez osobę zostaje w bazie po żądaniu usunięcia, a podpis „Usunięty użytkownik” nie usuwa danych z samej treści; rozmowa z trenerem bywa o zdrowiu, więc zostawałyby dane o zdrowiu po usunięciu konta; trzeba by dobudować zgłaszanie i ręczne usuwanie pojedynczych treści na prośbę. Tego wariantu nie polecam.

### C. Własne słowa znikają, cudze zostają

- Zasada: kasujemy to, co konto **napisało**. Tego, co napisali do niego inni, nie kasujemy im.
- Kod względem dziś: `peer_messages` kasuje tylko wysłane przez konto (otrzymane zostają u nadawcy, z adresatem „Usunięty użytkownik”); `messages` kasuje tylko wiadomości zawodnika, a wiadomości trenera zostają u trenera na okres z retencji (propozycja 30 dni po zakończeniu współpracy, potem też znikają); reszta jak w A.
- Polityka: „Usuwamy Twoje wpisy, komentarze i wiadomości. To, co inni napisali do Ciebie, zostaje u nich, bez Twojego imienia.”
- Za: nikt nie traci własnych słów przez cudzą decyzję; własne słowa osoby znikają w całości.
- Przeciw: wiadomości trenera do zawodnika często cytują albo opisują zawodnika (także zdrowie), więc bez terminu z retencji byłby to wariant B tylnymi drzwiami; wymaga zmiany w `delete_my_account` i rozróżnienia autora w `messages`.

## Rekomendacja

**A teraz, C jako możliwy następny krok.** A jest zgodne z tym, co kod robi od miesięcy, wymaga tylko poprawienia jednego zdania w polityce (nowa wersja polityki, testy przypinające wersję) i nie zostawia po osobie żadnej treści. C jest uczciwsze wobec drugiej strony rozmowy, ale ma sens dopiero razem z działającą retencją.

## Co jest potrzebne po decyzji

| Wariant | Zmiana w polityce | Zmiana w kodzie |
|---|---|---|
| A | zdanie w sekcji 9, nowa wersja | brak (20261290 już to robi) |
| B | brak | cofnięcie kasowania w `delete_my_account`, zmiana 20261290, narzędzie do usuwania treści na prośbę |
| C | zdanie w sekcji 9, nowa wersja | nowa migracja: `peer_messages` i `messages` po autorze, termin w retencji |

Do czasu decyzji 20261290 zostaje w wariancie A i nie jest wdrażana.
