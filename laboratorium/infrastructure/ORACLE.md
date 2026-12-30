# Oracle Cloud • decyzja kosztowa

**BLOCK na założenie o zapasie.** Odczyt dokumentacji 30.12.2026. Nie odczytano panelu konta. [Always Free Resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) podaje 1500 OCPU-h i 9000 GB-h A1 miesięcznie, równowartość 2 OCPU i 12 GB. [Cennik Compute](https://www.oracle.com/cloud/price-list/#pricing-compute) nadal wskazuje 3000/18000 dla **paid tenancy**, wspólnie z innymi zastosowaniami A1. Limit kształtu 4/24 nie rozstrzyga taryfy.

Przy 744 h obecne 2/12 wykorzysta 1488/8928. Dwie takie VM potrzebują 2976/17856. Na Free pozostaje w tym miesiącu równowartość **6 godzin** drugiej VM, jeżeli w ogóle można ją utworzyć. Nie planować rotacji. Nie przechodzić na konto płatne.

|Pozycja|Kontrola przed przyszłą zgodą|
|---|---|
|Region i pojemność|Frankfurt musi być home region. Limits, Quotas and Usage oraz Cost Analysis dla wszystkich compartmentów. Sprawdzić typ konta, kształt i obraz z oznaczeniem Always Free. Out of host capacity możliwe mimo limitu. Inna AD lub późniejszy termin, bez zwalniania obecnej VM.|
|Dyski|200 GB boot + block łącznie, pięć kopii wolumenów. Strona podaje zarówno 47 jak i 50 GB, rezerwujemy minimum 50. Spisać też odłączone dyski, kopie i poziom wydajności. Sprawdzić pozostałe GB. Object Storage Free ma osobne 20 GB z warunkami klas i żądań. Nie jest gotowym celem rsync.|
|Sieć|10 TB wychodzących miesięcznie wg Always Free. Sprawdzić osobno koszty między regionami, zasobów NAT, kopii, płatnych obrazów, LB i logów. Plan bez LB i NAT Gateway.|
|Adresy|Jeden efemeryczny publiczny IPv4 na VNIC, do dwóch na VM, zastrzeżone do 50 na region wg tabeli ogólnej. To limity techniczne, dostępność i cena IPv4 na tym koncie INCOMPLETE. Potrzeba jednego adresu. Sprawdzić koszt i limit przed alokacją, po wymianie VM zaktualizować DNS i endpoint VPN. Bez AAAA.|

[Limity IP](https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/managingpublicIPs.htm) · [Service Limits](https://docs.oracle.com/en-us/iaas/Content/General/service-limits/default.htm)

Oracle może odzyskać nieaktywną instancję Always Free, gdy przez okno 7 dni jednocześnie CPU p95 <20%, wykorzystanie sieci <20% i dla A1 pamięć <20%. Dwie osoby to realne ryzyko. Nie tworzyć sztucznego obciążenia. Śledzić powiadomienia, mieć odtwarzalne kopie poza OCI i zakładać brak pojemności po utracie VM.

Przed jakąkolwiek alokacją zachować lokalnie wycenę całego zestawu i potwierdzenie taryfy. Budżet i alerty nie zatrzymują naliczania. Gdy choć jedna pozycja nie ma potwierdzenia 0 zł, pozostać przy wariancie lokalnym.
