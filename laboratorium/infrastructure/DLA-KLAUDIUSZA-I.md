# Decyzje do wydania

**BLOCK** • przekazać pełny SHA zamrożonej 1.4.5, zgodny wpis STAN / ODBIOR / REJESTR-WYDAN oraz niezależny werdykt. Laboratorium sprawdziło 720dde0df83a1b2f1a6e801fcd4dc4860571f931 z codex/claudius-stabilizacja-133. Wyniki w DEPLOY.md dotyczą tego numeru. Nie przenosić ich na kolejne commity. Bez zmian w one/ oraz main.

1. Zweryfikować aktualność Node 24.12.0 i zgodność nowego SHA z instalatorem, który domyślnie wskazuje dawną gałąź codex/biegamy-rc3-convergence. Wrapper wymaga BIEGAMY_ONE_GALAZ zgodnej z wydaniem. Jeśli zmieni się przypięcie runtime, powtórzyć lab.
2. Potwierdzić z Astrą III applicationId Native Run, ciągłość certyfikatu, rosnący versionCode, SHA źródła i podpisanej paczki. Ważna różnica w proxy dla JSON bez Origin tylko na /v1/bieg-z-telefonu. Sprawdzić parowanie, odwołanie, utraconą odpowiedź i powtórkę z prawdziwego M12.
3. Z Astrą I potwierdzić zakres odzyskania szkice.klucz, aktualnego rejestru usunięć i baz po zmianie schematu. Z Januszem osobno odebrać izolację dwóch sesji, wycofanie zgody i zachowanie offline. Utrzymać blokadę beta oraz FIT rzeczywistego.
4. Potwierdzić endpointy Auth tylko dla https://one.ruszamy.fun i /genesis, brak łączności z produkcją. Haiku, Intervals i publiczne webhooki poza pierwszym odbiorem. Alerty i backup poza hostem wymagają testu po zgodzie.
5. Pierwsze BiegaMy wymaga porównania kosztu pollingu czatu z logami API. Szczegóły w SUPABASE.md. Nie włączać poprawek do produkcji w ramach tej gałęzi.

Cofnięcie zmian w repo polega na pominięciu gałęzi lub odwróceniu wyłącznie commita infrastruktury. Cofanie serwera opisuje BACKUP-RESTORE.md.
