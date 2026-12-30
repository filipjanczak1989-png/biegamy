# Macierz odporności (228 scenariuszy): przed i po

Scenariusze i oczekiwania są z tury 2 (`odpornosc/`), bez zmian. Zmienił się tylko świat próby: przekazuje dostawie lokalny dziennik, jeśli dostawa go deklaruje.

| Przebieg | Zaliczone | Niezaliczone |
|---|---|---|
| PRZED, zamrożona dostawa 8107057e | 221 z 228 | S068, S212, S213, S214, S215, S216, S217 |
| PO, tryb domyślny (stan dostawy) | 222 z 228 | S212, S213, S214, S215, S216, S217 |
| PO, z propozycjami łagodzeń | 228 z 228 | brak |

S068 (alarm przy niedostępnym magazynie ginie po awarii procesu) jest naprawiony dziennikiem alarmów.
S212–S217 oczekują łagodniejszego zachowania strażnika; pozostają niezaliczone, dopóki integrator nie zdecyduje o propozycjach (`dokumenty/PROPOZYCJE.md`).
