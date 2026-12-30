# AFTER · 9ed3b0cbcf952614b4c6026b0c611b89d56666ab

| ID | Próba | Ocena | Poprzednio |
|---|---|---|---|
| S01 | scope cancel | PASS | PASS |
| S02 | scope cancel | PASS | FAIL |
| S03 | scope revoke | PASS | FAIL |
| S04 | scope revoke | PASS | FAIL |
| S05 | scope end | PASS | FAIL |
| S06 | scope retry | PASS | FAIL |
| S07 | ACK duplicate | PASS | FAIL |
| S08 | ACK foreign | PASS | PASS |
| S09 | ACK bad-date | PASS | PASS |
| S10 | ACK client | PASS | FAIL |
| S11 | ACK zero | PASS | FAIL |
| S12 | same day and cancellation | PASS | PASS |
| S13 | same day labels | PASS | FAIL |
| S14 | exact local hour | FAIL | FAIL |
| S15 | cadence | PASS | FAIL |
| S16 | lost response x3 | PASS | PASS |
| S17 | delayed reply revoke | PASS | PASS |
| S18 | delayed reply cancel | PASS | PASS |
| S19 | delayed reply repeat | PASS | PASS |
| S20 | double zero then restart | PASS | PASS |
| S21 | double zero then restart | PASS | PASS |
| S22 | double zero then restart | PASS | PASS |
| S23 | revoke while accepted request waits for calendar write | PASS | PASS |
| S24 | foreign calendar event cannot substitute for missing own ACK | PASS | FAIL |
| F00 | control | PASS | PASS |
| F01 | missing first | PASS | FAIL |
| F02 | missing middle | PASS | FAIL |
| F03 | missing last | PASS | FAIL |
| F04 | duplicate | PASS | PASS |
| F05 | lap +500m | PASS | FAIL |
| F06 | session +900m | PASS | FAIL |
| F07 | record rollback | REVIEW | REVIEW |
| F08 | session +60s | PASS | FAIL |
| F09 | no laps | PASS | PASS |
| F10 | bad CRC | PASS | PASS |
| F11 | truncated | PASS | PASS |
| F12 | missing middle records | REVIEW | REVIEW |
| F13 | lap overlap | PASS | PASS |
| F14 | missing middle no pause | PASS | FAIL |

## PWA · dwa profile Chromium

1.4.4 (21) → 1.4.5 (22) → 1.4.4 (23)

F07 i F12 wymagają oceny ostrzeżenia o jakości próbek. Statusy dotyczą warunków laboratoryjnych. Brak potwierdzenia producenta i fizycznego zegarka.

ASTRA CLOUD III — NEVER LOSE A RUN II
