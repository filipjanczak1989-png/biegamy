# 39 prób · ocena techniczna 1.4.5

| ID | Próba | Macierz | Ocena techniczna |
|---|---|---|---|
| S01 | scope cancel | PASS | PASS |
| S02 | scope cancel | PASS | PASS |
| S03 | scope revoke | PASS | PASS |
| S04 | scope revoke | PASS | PASS |
| S05 | scope end | PASS | PASS |
| S06 | scope retry | PASS | PASS |
| S07 | ACK duplicate | PASS | PASS |
| S08 | ACK foreign | PASS | PASS |
| S09 | ACK bad-date | PASS | PASS |
| S10 | ACK client | PASS | PASS |
| S11 | ACK zero | PASS | PASS |
| S12 | same day and cancellation | PASS | PASS |
| S13 | same day labels | PASS | PASS |
| S14 | exact local hour | FAIL | OTWARTE · zgoda |
| S15 | cadence | PASS | PASS |
| S16 | lost response x3 | PASS | PASS |
| S17 | delayed reply revoke | PASS | PASS |
| S18 | delayed reply cancel | PASS | PASS |
| S19 | delayed reply repeat | PASS | PASS |
| S20 | double zero then restart | PASS | PASS |
| S21 | double zero then restart | PASS | PASS |
| S22 | double zero then restart | PASS | PASS |
| S23 | revoke while accepted request waits for calendar write | PASS | PASS |
| S24 | foreign calendar event cannot substitute for missing own ACK | PASS | PASS |
| F00 | control | PASS | PASS |
| F01 | missing first | PASS | PASS |
| F02 | missing middle | PASS | PASS |
| F03 | missing last | PASS | PASS |
| F04 | duplicate | PASS | PASS |
| F05 | lap +500m | PASS | PASS |
| F06 | session +900m | PASS | PASS |
| F07 | record rollback | REVIEW | FAIL · brak ostrzeżenia, suma PASS |
| F08 | session +60s | PASS | PASS |
| F09 | no laps | PASS | PASS |
| F10 | bad CRC | PASS | PASS |
| F11 | truncated | PASS | PASS |
| F12 | missing middle records | REVIEW | FAIL · brak ostrzeżenia, suma PASS |
| F13 | lap overlap | PASS | PASS |
| F14 | missing middle no pause | PASS | PASS |

S13 mierzy odrębne etykiety, S15 obecność liczby w eksporcie. Nie potwierdzają godziny ani obsługi celu przez urządzenie.

ASTRA CLOUD III
