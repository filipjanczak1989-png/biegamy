# OCI • decyzja dla Dyrektora | 30.12.2026

**Wstrzymać drugą A1.** Dla planowania z zerowym budżetem przyjmuję łącznie 2 OCPU i 12 GB. Jeśli obecna maszyna ma 2/12 i działa stale, praktycznie wyczerpuje tę pulę. Odczyt 4/24 jest wiarygodny, lecz bez nazwy pola, rodzaju subskrypcji i warunków rozliczenia nie dowodzi dostępności drugiej darmowej 2/12.

## Co się zmieniło

| Dowód Oracle | Interpretacja |
|---|---|
| [Premiera Ampere A1, 25.05.2021](https://blogs.oracle.com/cloud-infrastructure/arm-based-cloud-computing-is-the-next-big-thing-introducing-arm-on-oracle-cloud-infrastructure) | Oracle faktycznie oferował 4 rdzenie i 24 GB Always Free. |
| [Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), metadane strony 12.06.2026 06:56:21 UTC | „All tenancies” otrzymują 1 500 OCPU·h i 9 000 GB·h miesięcznie. Dla Always Free strona podaje 2/12. Tę wersję potwierdzają też wydania DE, FR, ES, JA i PT. Data modyfikacji strony nie ustala dnia wejścia zmiany w życie. |
| [Aktualny cennik, Compute](https://www.oracle.com/cloud/price-list/#pricing-compute) | Nadal podaje 3 000/18 000 w ogólnym przypisie A1 i osobno wprost dla „each paid tenancy”, łącznie dla BM, VM i Container Instances. To odpowiednik 4/24. Puli nie sumujemy z 1 500/9 000. |

Dokumenty są niespójne. Typ płatny może wyjaśnić większą pulę, a w panelu limitów 4/24 może być samym limitem tworzenia zasobów. Możliwe są też indywidualne warunki umowy. [FAQ](https://www.oracle.com/cloud/free/faq/), [opis programu](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm) i [historia Compute](https://docs.oracle.com/en-us/iaas/releasenotes/services/compute/) nie dały mi podstaw do wskazania jednej daty przełączenia ani gwarancji 4/24 dla wszystkich starszych kont. Bezterminowość programu sama nie ustala ilości. [Oracle dopuszcza Usage powyżej obniżonego limitu](https://docs.oracle.com/en-us/iaas/Content/General/service-limits/view-tenancy.htm). Nie sprawdzać możliwości ponownego przydziału przez zatrzymanie, zmianę rozmiaru lub usunięcie VM.

Osobna reguła dotyczy **końca Free Trial**. Przy przekroczeniu dopuszczalnej puli A1 Oracle opisuje wyłączenie wszystkich A1 i usunięcie po 30 dniach bez przejścia na konto płatne. Nie przenoszę tego terminu na już działające konta po okresie próbnym. Kredyt promocyjny może maskować koszt. Nie rekomenduję zmiany planu.

## Kontrola wyłącznie do odczytu

1. W prawym górnym rogu OCI potwierdź tenancy i Home Region. Dla Frankfurtu wybierz eu-frankfurt-1, jeśli jest regionem macierzystym. W **Billing & Cost Management → Billing → [Subscriptions](https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/subscriptions.htm)** otwórz aktywną Infrastructure. Zapisz typ Free Trial / Free Tier / Pay As You Go / umowa, datę początku, okres naliczeń i warunki A1 z Subscription information lub Rate Card, jeśli dostępne. Zero kredytów nie rozstrzyga typu.
2. Przejrzyj [Announcements](https://docs.oracle.com/en-us/iaas/Content/General/Concepts/announcements.htm) i e-mail właściciela pod kątem Ampere, Always Free, zmiany limitu i terminu obowiązywania. Zapisz datę oraz zakres decyzji dotyczącej tego konta.
3. **Governance & Administration → Tenancy Management → Limits, Quotas and Usage → Edit filters**. Wybierz Compute, właściwą subskrypcję, główny compartment i kolejno każdą Availability Domain. Odczytaj **Service Limit / Usage / Available** dla [nazw limitów](https://docs.oracle.com/en-us/iaas/Content/General/service-limits/default.htm) `standard-a1-core-count`, `standard-a1-memory-count`, `standard-e2-micro-core-count`. Powtórz dla compartmentu docelowego, sprawdź jego Quotas i limity Block Volume. Nie dodawaj bezpłatnego przydziału za każdą AD. Available nie gwarantuje wolnego hosta.
4. **Compute → Instances**. We wszystkich compartmentach odczytaj shape, stan, OCPU i RAM. Sprawdź również Container Instances i BM. W **Storage → Block Storage** zsumuj Boot Volumes i Block Volumes, także odłączone, oraz kopie. Sprawdź oznaczenia Always Free, obrazy, licencje i wydajność dysków. Brak uprawnień do części zasobów oznacza niepełny bilans.
5. **Billing & Cost Management → Cost Management → [Cost Analysis](https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/costanalysisoverview.htm)**. Wybierz poprzedni pełny miesiąc i oddzielnie bieżący, wszystkie regiony i compartmenty. Grupuj po SKU / Part Number, odczytaj Usage dla Compute – Ampere A1 – OCPU oraz Memory osobno, potem Cost w walucie umowy. Powtórz dla dysków, backupów i transferu. Jeżeli darmowe pozycje są pominięte, policz zasobogodziny z inwentarza. Zerowy koszt obecnej 2/12 pasuje do obu progów.
6. W publicznym [Cost Estimator](https://www.oracle.com/cloud/costestimator.html) dodaj do **wyceny** Compute VM.Standard.A1.Flex, Linux bez opłat, 2/12, porównaj 1 i 2 sztuki. Ustaw godziny miesiąca lub przelicz domyślne 730 na 744. Uwzględnij obecne wolumeny, nowy boot, VPU, backupy, sieć, IP i ruch wychodzący. Sprawdź czy narzędzie odjęło Free Tier. Nie odejmuj go ponownie. Nie otwieraj kreatora instancji, nie wybieraj Deploy ani Upgrade.
7. Jeżeli warunki nie potwierdzają progu, pozostaw decyzję otwartą. Pytanie do Oracle do wykorzystania przez właściciela, bez wysyłki w ramach audytu — „Jaki przydział A1 OCPU·h i GB·h obowiązuje w naszej istniejącej subskrypcji dla obecnej i nowej VM łącznie, od kiedy, czy zachowujemy 3000/18000, czy odtworzenie zmienia uprawnienie i czy 2976/17856 spowoduje opłatę lub blokadę?” Do raportu wewnętrznego wystarczą wartości i daty bez OCID.

### Kontrola rachunku za 31 dni

| Łącznie | OCPU·h / GB·h | Nadwyżka przy 1500/9000 | Nadwyżka przy 3000/18000 |
|---|---|---|---|
| 2/12 | 1488 / 8928 | 0 / 0 | 0 / 0 |
| 4/24 | 2976 / 17856 | 1476 / 8856 | 0 / 0 |

Dla każdej jednostki oddzielnie liczymy maksimum z zera i zużycia po odjęciu progu. Przy [stawkach przykładowych Oracle](https://www.oracle.com/cloud/compute/arm/) 0,01 USD i 0,0015 USD daje to 14,76 + 13,284 = **28,044 USD** za samą nadwyżkę Compute, tylko gdy konto pozwala na jej naliczenie. Konto bez rozliczeń może odmówić przydziału. To symulacja bez podatku i dodatków. [Kalkulator lokalny](kalkulator.html).

### AMD i zasoby wspólne

Według Always Free Resources są dodatkowo do dwóch VM.Standard.E2.1.Micro w jednej obsługiwanej AD regionu macierzystego. Każda ma x86 AMD, 1/8 OCPU z możliwością chwilowego zwiększenia, 1 GB RAM, 1 VNIC, jeden publiczny IP i do 50 Mb/s do Internetu oraz 480 Mb/s w regionie. Dwie VM nie dają procesowi 2 GB. Instalator One w `one/hosting/vps/instaluj.sh` wymaga 1 800 000 KiB, sam limit sterty Node to 1024 MiB. Odrzucam Micro dla One. Możliwy lekki monitoring, bez gwarancji niezależności od awarii całego konta.

Wspólne 200 GB boot + block i pięć kopii wolumenów. W dokumentacji występują 47 i 50 GB, do planowania przyjmij 50 GB na boot i odczytaj faktyczny rozmiar. Cztery takie dyski wyczerpują pulę. Sprawdź też miesięczny próg 10 TB ruchu wychodzącego. Oracle może odzyskać bezczynne VM po ocenie 7 dni przy jednoczesnym CPU p95 poniżej 20%, sieci poniżej 20% oraz RAM poniżej 20% dla A1. Nie generować sztucznego obciążenia.

## Obecna maszyna

**Dzisiaj brak zgody technicznej na współdzielenie.** Poza wynikami kod sugeruje radio na m3 z awaryjnym Supabase (`sb.js:2360`, `radio.html:182`). Zweryfikować faktyczne procesy i mapowanie hostów u operatora. Nie uruchamiać instalatora z etapu I na tym hoście ze względu na globalne ustawienia Caddy, zapory i systemd.

- Odczytać 7–14 dni istniejących metryk, w tym start biegu, radio, kopie i szczyt wyników. Bez agentów i testów obciążenia na produkcji. Lokalnie operator może uzupełnić obraz przez `free -h`, `vmstat 1 10`, `df -h`, `df -i`, `iostat -xz 1 10` jeśli dostępny, `ps -eo comm,rss,pcpu --sort=-rss`. Zanotować p95 CPU, steal, iowait, minimum MemAvailable, swap, OOM, IOPS, opóźnienie dysku i aplikacji, transfer, błędy i restart usług. Migawka nie zastąpi historii.
- Proponowane warunki dla 2/12 przed próbą na kopii — wolne minimum 5 GiB RAM, CPU p95 do 40% całej VM, iowait p95 poniżej 5%, po przydziale dysku co najmniej 25% wolnego miejsca i inode, sieć p95 poniżej 60%, brak OOM i trwałego swapowania. Brak danych lub przekroczenie oznacza wstrzymanie. Na kopii odtworzyć równoczesny szczyt z syntetycznymi danymi. Wzrost p95 odpowiedzi o ponad 10%, utracony wynik, przerwa radia lub wzrost błędów wyklucza wariant.
- Pełna separacja systemów wymaga osobnej VM. Kontenery współdzielą jądro, dysk fizyczny i ryzyko przestoju. Tylko przy akceptacji tego ryzyka testować osobnego użytkownika bez sudo, rootless, read-only rootfs, oddzielną przestrzeń sieciową z domyślną blokadą, prywatny dostęp przez VPN, bez host network, socketu Dockera, współdzielonych katalogów, sekretów i baz. Osobne logi z rotacją, limity dysku, PID, I/O, MemoryMax 3 GiB i CPUQuota 75% jednego rdzenia jako początek prób. Nie przejmować 80/443 ani istniejącego proxy.
- Przed dopuszczeniem ustalić tolerowaną utratę danych i czas przywrócenia, sprawdzić odtworzenie niezależnej szyfrowanej kopii i wycofanie wyłącznie nowej usługi. Jeśli wymagana jest pełna izolacja, pozostać przy osobnej VM niezależnie od zapasu zasobów.

Nie korzystałem z konsoli konta ani z hosta. Powyższe warunki są kryteriami decyzji, pomiar pozostaje po stronie uprawnionego operatora.
