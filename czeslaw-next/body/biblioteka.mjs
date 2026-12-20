// Opis ruchu, wersja łatwiejsza, wskazówka i ograniczenie do przeglądu trenera.
// Dodatkowe nazwy dotyczą wyłącznie wariantów poza wspólnym katalogiem.
const wiersze=`przysiad|Siła|Cofnij biodra i wróć do stania.|Usiądź na wysokim krześle.|Kolana prowadź zgodnie z kierunkiem stóp.|Nie wymuszaj głębokości.
wykrok|Siła|Zrób krok i ugnij oba kolana.|Zostań w wykroku przy podporze.|Pilnuj równowagi.|Nie uderzaj kolanem o podłogę.
deska|Centrum|Oprzyj przedramiona, unieś biodra i utrzymaj linię tułowia.|Oprzyj kolana.|Oddychaj swobodnie.|Przerwij po utracie pozycji.
plankBok|Centrum|Oprzyj przedramię bokiem i unieś biodra.|Zegnij kolana i podeprzyj się na nich.|Łokieć ustaw pod barkiem.|Nie zapadaj się na barku.
wspiecia|Łydki|Unieś pięty i powoli je opuść.|Podeprzyj się o ścianę.|Pracuj obiema stopami.|Bez odbicia.
jaskolka|Równowaga|Stań na jednej nodze i lekko pochyl tułów.|Trzymaj stabilną podporę.|Spójrz w jeden punkt.|Nie pogłębiaj skłonu kosztem równowagi.
mostek|Pośladki|Leżąc na plecach, ugnij nogi i unieś biodra.|Unoś biodra niżej.|Oprzyj całe stopy.|Nie wyginaj lędźwi.
birdDog|Centrum|W klęku podpartym wyciągnij przeciwną rękę i nogę.|Ruszaj samą ręką.|Utrzymaj miednicę poziomo.|Nie skręcaj tułowia.
deadBug|Centrum|Na plecach opuszczaj przeciwną rękę i nogę.|Dotykaj podłogi samą piętą.|Zwolnij przy powrocie.|Skróć ruch, gdy plecy odrywają się od podłoża.
pompki|Siła|Z podporu ugnij ramiona i wypchnij się.|Zacznij przy ścianie.|Tułów i biodra poruszają się razem.|Nie opuszczaj głowy.
wspinaczka|Centrum|W podporze przyciągaj na zmianę kolana do tułowia.|Oprzyj dłonie na stabilnym podwyższeniu.|Utrzymaj spokojny rytm.|Pomiń przy dyskomforcie nadgarstków.
wykrokRotacja|Mobilność|Z wykroku podeprzyj dłoń przy stopie i otwórz klatkę.|Oprzyj tylne kolano.|Obróć tułów powoli.|Nie ciągnij ręki za siebie.
mostekJednonoz|Pośladki|Unieś biodra z jedną stopą na macie.|Zostaw obie stopy na podłodze.|Pilnuj poziomu bioder.|Skróć serię, gdy miednica opada.
pompkiKolana|Siła|Z podporu na kolanach ugnij i wyprostuj ramiona.|Wybierz podporę przy ścianie.|Prowadź tułów w jednej linii.|Podłóż matę pod kolana.
superman|Centrum|Leżąc przodem, lekko unieś ramiona i nogi.|Unieś samą rękę.|Patrz na matę.|Nie zadzieraj głowy.
pompkiDiament|Siła|Zbliż dłonie pod klatką i wykonaj pompkę.|Rozstaw dłonie szerzej.|Utrzymaj łokcie bliżej tułowia.|Pomiń przy dyskomforcie dłoni.
brzuszki|Centrum|Na plecach z ugiętymi nogami unieś tułów i wróć.|Oderwij tylko łopatki.|Wydychaj przy unoszeniu.|Nie ciągnij za głowę.
russianTwist|Centrum|W siadzie prowadź złączone dłonie na boki.|Postaw obie stopy na podłodze.|Obróć klatkę w małym zakresie.|Nie wykonuj zamachu.
marsz|Rozgrzewka|Maszeruj w miejscu, unosząc naprzemiennie stopy.|Zwolnij i skróć krok.|Pracuj przeciwną ręką.|Bez podskoków.|Marsz w miejscu
kolano|Biodra|Unieś kolano, zatrzymaj na moment i zmień nogę.|Dotknij krzesła dłonią.|Trzymaj pion.|Nie odchylaj tułowia.|Kolano w górę
pieta|Rozgrzewka|Zginaj na zmianę nogi, zbliżając piętę do pośladka.|Zegnij kolano tylko trochę.|Trzymaj uda blisko siebie.|Nie przyciągaj pięty ręką.|Pięta w tył
odwodzenie|Pośladki|Odsuń prostą nogę w bok i wróć. Zmień nogę.|Przesuwaj palce po podłodze.|Miednica pozostaje spokojna.|Nie przechylaj się w bok.|Odwodzenie nogi
bok|Rozgrzewka|Odstaw stopę w bok, dotknij podłogi i wróć. Zmień stronę.|Zmniejsz szerokość.|Ustaw palce na wprost.|Nie ślizgaj się.|Dotknięcia w bok
palce|Stopy|Zostaw pięty na ziemi i unieś przody stóp.|Wykonaj ruch na siedząco.|Rozluźnij palce przy powrocie.|Korzystaj z podpory.|Unoszenie przodów stóp
pietyZmiana|Łydki|Unoś pięty naprzemiennie, bez odrywania palców.|Podeprzyj się obiema dłońmi.|Opuszczaj pięty cicho.|Nie przenoś ciężaru na zewnętrzną krawędź.|Naprzemienne wspięcia
krokPieta|Stopy|Wysuń piętę przed siebie, podnieś palce i wróć. Zmień stopę.|Dotykaj bliżej.|Kolano podporowe pozostaw miękkie.|Nie blokuj kolana.|Dotknięcia piętą
wahadlo|Równowaga|Przenieś ciężar z jednej stopy na drugą.|Trzymaj poręcz.|Stopy pozostają na ziemi.|Bez szarpania.|Przenoszenie ciężaru
biodro|Biodra|Unieś ugięte kolano, otwórz je w bok i wróć. Zmień stronę.|Zrób mały łuk stopą po podłodze.|Miednica jest skierowana w przód.|Nie dociskaj kolana dłonią.|Otwieranie biodra
krokRamiona|Rozgrzewka|Odstawiaj nogę w bok, unosząc oba ramiona.|Ręce tylko do barków.|Wróć do środka przed zmianą strony.|Bez wyskoku.|Pajacyk krokowy
krzyz|Koordynacja|Zbliż dłoń do przeciwnego uniesionego kolana.|Zacznij od samego marszu.|Zmieniaj strony.|Nie ciągnij głowy w dół.|Marsz naprzemienny
skrzydla|Mobilność|Unoś proste ręce bokiem do linii barków.|Pracuj ugiętymi ramionami.|Opuść barki.|Nie wymuszaj wysokości.|Ramiona w bok
luk|Mobilność|Prowadź dłonie szerokim łukiem nad głowę i wróć.|Skończ na wysokości barków.|Pozwól żebrom pozostać spokojnie.|Tylko wygodny zakres.|Łuk ramion
siegaj|Rozgrzewka|Sięgaj na zmianę jedną ręką w górę.|Unieś dłoń tylko do ucha.|Wydłuż bok tułowia.|Nie odchylaj się do tyłu.|Sięganie w górę
lokcie|Mobilność|Unieś łokcie bokiem i zegnij ramiona w kształt litery U.|Zostaw łokcie niżej.|Opuść dłonie powoli.|Nie cofaj ramion na siłę.|Ramiona w literę U
otwarcie|Mobilność|Otwieraj ramiona na boki, a potem zbliżaj dłonie przed sobą.|Zegnij łokcie.|Zwolnij przy zbliżaniu.|Nie wypychaj klatki na siłę.|Otwieranie ramion
pracaRak|Siła biegowa|Naprzemiennie prowadź zgięte ręce jak w truchcie.|Ćwicz na siedząco.|Dłonie trzymaj luźno.|Nie zaciskaj pięści.|Ręce biegacza
oddechLuk|Spokojny oddech|Przy spokojnym wdechu unieś ręce do boków. Przy wydechu opuść.|Zostaw ręce na udach.|Podążaj za własnym oddechem.|Nie wstrzymuj oddechu.|Oddech z ruchem ramion
strzep|Regeneracja|Rozluźnij dłonie i lekko nimi poruszaj przy biodrach.|Opuść nieruchome ramiona.|Pozwól opaść barkom.|Nie potrząsaj mocno.|Rozluźnianie dłoni
barki|Regeneracja|Powoli unieś barki i pozwól im opaść.|Porusz jednym barkiem.|Dłonie zostaw swobodnie.|Nie wysuwaj głowy.|Unoszenie barków
gwiazda|Równowaga|Unieś nogę bokiem i rozłóż ramiona. Wróć i zmień stronę.|Zostaw palce na podłodze.|Zatrzymaj ruch na moment.|Ćwicz obok stabilnej podpory.|Gwiazda w staniu`.split('\n');
export const ruchy=Object.freeze(Object.fromEntries(wiersze.map(w=>{
  const [id,kategoria,opis,latwiej,rada,ograniczenie,nazwa]=w.split('|');
  return [id,Object.freeze({kategoria,opis,latwiej,rada,ograniczenie,nazwa})];
})));

const cykl=[
  'marsz','barki','bok','pietyZmiana','oddechLuk',
  'skrzydla','krokPieta','kolano','odwodzenie','strzep',
  'pracaRak','wahadlo','pieta','siegaj','oddechLuk',
  'krokRamiona','biodro','krzyz','palce','barki',
  'marsz','otwarcie','gwiazda','lokcie','oddechLuk',
  'krokPieta','odwodzenie','luk','wahadlo','strzep',
];
export const zestawy=Object.freeze(Object.fromEntries([5,10,15,20,30].map(n=>[
  'min'+n,Object.freeze(cykl.slice(0,n))
])));

// 5 s demonstracji i 40 s ruchu. Resztę minut dzielimy pomiędzy przerwy.
// Domknięcie na pełnych sekundach bez przerwy po zakończeniu.
export function gotowy(id) {
  if(!Object.hasOwn(zestawy,id)) throw RangeError('Nieznany czas.');
  const ids=zestawy[id];
  const n=ids.length;
  const suma=i=>Math.floor(15*n*i/(n-1));
  return Object.freeze(ids.map((id,i)=>Object.freeze({
    id,cel:40,czas:true,runda:1,seria:1,strona:'',
    przerwa:i===n-1?0:suma(i+1)-suma(i),
  })));
}
