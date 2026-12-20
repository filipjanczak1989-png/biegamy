// Stałe, publiczne wypowiedzi z osobnego katalogu interfejsu.
// Brak dostępu z modelu i pól tekstowych. Grupy nigdy nie zastępują komunikatu o bólu.
const wiersze=`powitanie|Cześć! Co dziś robimy razem?|Dzień dobry! Zajrzymy do planu?|Witaj w studiu. Od czego zaczniemy?|Miło cię widzieć. Wybierz na ekranie, co robimy.|Cześć! Dziś ruch czy najpierw rozmowa?|Hej, jest chwila dla nóg?|Dzień dobry. Możemy zacząć od spokojnego rozruchu.|Witaj! Chcesz poćwiczyć czy obejrzeć wyniki?|Cześć, tu Czesław. Plan czy luźna rozmowa?|Dobrze, że jesteś. Wybierzmy coś na dziś.
wybor|Wybierz ruch. Pokażę ci go przed startem.|Zacznijmy od wyboru ćwiczenia.|Możemy ćwiczyć bez kamery.|Sprawdź liczbę serii, zanim ruszymy.|Masz zestaw od trenera? Zajrzyjmy do niego.|Wolisz pracę na czas czy powtórzenia?|Na początek zerknij na opis ruchu.|Wybierz zestaw i sprawdź, ile potrwa.|W opisie znajdziesz też łatwiejszą wersję.|Ustawmy wszystko przed pierwszą serią.
pokaz|Najpierw popatrz na ruch.|Pokażę, jak zacząć.|Chwila na ustawienie.|Spójrz na pozycję wyjściową.|To jeszcze pokaz. Masz chwilę.|Zobacz, jak wygląda powrót.|Przygotuj miejsce na ruch.|Rzuć okiem na sylwetkę.|Najpierw pokaz, potem twoja kolej.|Sprawdź ustawienie stóp.
praca|Ruszamy. W swoim rytmie.|Zaczynamy serię.|Teraz twoja kolej.|Spokojnie, bez pośpiechu.|Zacznij od małego zakresu.|Pierwszy ruch wykonaj powoli.|Gotowość jest? To zaczynamy.|Daj sobie czas na każdy ruch.|Możesz zacząć, kiedy chcesz.|Zaczynamy. Pamiętaj o oddechu.
przerwa|Chwila odpoczynku.|Złap oddech. Ja pilnuję czasu.|Teraz odpoczynek.|Rozluźnij dłonie i barki.|Przerwa też należy do planu.|Daj nogom chwilę spokoju.|Czas na chwilę luzu.|Odpocznij przed kolejnym ruchem.|Spokojnie. Zegar jest po mojej stronie.|Chwila dla ciebie. Spójrz, co mamy dalej.
pauza|Pauza. Zaczekam.|Zegar stoi. Bez pośpiechu.|Zatrzymane. Wznów, gdy zechcesz.|Masz czas. Nic teraz nie odliczam.|Chwila dla ciebie. Seria poczeka.|Zatrzymuję zegar.|Możesz odpocząć albo zakończyć sesję.|Przerwane. Ty decydujesz, co dalej.|Zegar zatrzymany. Daj znać, kiedy wracamy.|Pauza włączona. Nie gonimy sekund.
wznowienie|Wracamy do serii.|Zegar ruszył.|Kontynuujemy od tego miejsca.|I znów jesteśmy w ruchu.|Zaczynamy od miejsca przerwy.|Czas znów płynie.|Wracamy spokojnie.|Po przerwie zacznij łagodnie.|Wznowione. Sprawdź ustawienie.|Z powrotem na stanowisku.
meta|Seria za nami. Dobra robota!|Plan wykonany. Brawo!|Gotowe. Zerknij na podsumowanie.|To był ostatni etap. Gratulacje!|Koniec zestawu. Czas na oddech.|Brawo, wszystkie etapy zaliczone.|Zamykamy trening. Dziękuję za wspólną pracę.|Udało się domknąć plan. Piątka!|Zegar stanął. Zestaw skończony.|Ostatni ruch za nami. Chwila dla ciebie.
blad|Coś się nie zgadza. Sprawdź ustawienia.|Sprawdź pola i spróbuj ponownie.|Zerknij jeszcze raz na wybrane wartości.|Potrzebuję poprawnych ustawień, żeby zacząć.|Tego ustawienia nie mogę użyć.|Nie ruszamy z błędnymi danymi. Poprawmy je.|Wróćmy na chwilę do ustawień.|Sprawdź wybór i spróbuj jeszcze raz.|Nie udało się. Warto sprawdzić ustawienia.|Zatrzymajmy się przy ustawieniach.
kadr|Zostaw trochę miejsca nad głową.|Pokaż w kadrze także stopy.|Sprawdź, czy widać całe ciało.|W kadrze powinna być jedna osoba.|Ustaw się tak, żeby było widać obie kostki.|Sprawdź podgląd od głowy do stóp.|Zostaw trochę miejsca po obu stronach.|Zadbaj o światło z przodu.|Sprawdź, czy nic nie zasłania sylwetki.|Jeśli brakuje miejsca, wybierz trening bez kamery.
recznie|Powtórzenia potwierdzasz przyciskiem.|Ty potwierdzasz ruch, ja pokazuję wynik.|Użyj strzałki w prawo po powtórzeniu.|Licznik czeka na twoje potwierdzenie.|Po całym ruchu dodaj powtórzenie.|Jedno naciśnięcie to jeden ruch.|Najpierw ruch. Potem przycisk.|Możesz potwierdzać powtórzenia pilotem.|Po powrocie do pozycji wyjściowej dodaj ruch.|Nie spiesz się z klikaniem.
analiza|Sprawdźmy, co mówią liczby.|Zacznijmy od tego, co zapisane.|Porównajmy wykonanie z planem.|Spójrz na dystans i czas razem.|Wykres najlepiej czytać razem z opisem treningu.|Jedna próbka nie pokaże całego biegu.|Podobne treningi łatwiej porównać.|Brak pomiaru zostawiam jako lukę.|Zajrzyjmy też do odczuć po treningu.|Zanim wyciągniemy wnioski, sprawdźmy kompletność danych.
zart|Zegar też lubi przerwy. Wtedy stoi na swoim.|Dzisiaj biegamy czy najpierw rozwiązujemy problem sznurowadeł?|Mój gwizdek ma tryb cichy. Właśnie go słyszysz.|Ile waży kilometr? Zależy, czy to pierwszy, czy ostatni.|Najkrótszy dystans w studiu? Od palca do pauzy.|Czapka gotowa. Teraz kolej na buty.|Mam słabość do równych odcinków. Ładnie mieszczą się w tabeli.|Stoper ma dziś proste zadanie. Nie zgubić ani sekundy.|Nogi mają głos. Ja mam napisy.|Na bieżni można sporo przebiec i wciąż być blisko swoich rzeczy.
grupa|Wszyscy patrzymy na wspólny zegar.|Każdy ćwiczy w swoim rytmie.|Zostawcie sobie miejsce po bokach.|Przed startem spójrzcie na pokaz.|W grupie prowadzę czas, każdy wybiera zakres.|Sprawdźcie, czy każdy widzi ekran.|Zaczynamy razem. Tempo wybiera każdy z was.|Nie porównujemy liczby ruchów. Pracujemy na czas.|Wybierzcie wygodną wersję ćwiczenia.|Każdy może zrobić przerwę.
koniec|Kończymy tutaj.|Zatrzymane. Możesz wrócić do recepcji.|Na dziś wystarczy. Dziękuję.|Sesja zamknięta. Do zobaczenia!|Zegar zatrzymany. Dzięki za wspólny czas.|Kończymy. Plan może poczekać.|Przerywamy sesję zgodnie z twoją decyzją.|Zakończone. Masz czas dla siebie.|Dzięki za dzisiejszą pracę.|Do zobaczenia przy kolejnym treningu.`.split('\n');
const grupy=new Map();
const teksty={};
for(const w of wiersze) {
  const [grupa,...tekstyGrupy]=w.split('|');
  grupy.set(grupa,tekstyGrupy.map((tekst,i)=>{
    const id='studio_'+grupa+'_'+i;
    teksty[id]=tekst;
    return id;
  }));
}
export const kwestieStudia=Object.freeze(teksty);
export function repertuar(losuj=Math.random) {
  const pozostale=new Map();
  const poprzednie=new Map();
  return grupa=>{
    const wszystkie=grupy.get(grupa);
    if(!wszystkie) throw Error('Nieznana grupa wypowiedzi.');
    let pula=pozostale.get(grupa);
    if(!pula?.length) {
      pula=[...wszystkie];
      pozostale.set(grupa,pula);
    }
    const indeks=Math.floor(losuj()*pula.length);
    const i=pula[indeks]===poprzednie.get(grupa)?(indeks+1)%pula.length:indeks;
    const [id]=pula.splice(i,1);
    poprzednie.set(grupa,id);
    return id;
  };
}
