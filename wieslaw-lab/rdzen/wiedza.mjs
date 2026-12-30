// Krótkie hasła, na które Wiesław odpowiada bez sieci. Wiedza ogólna o treningu, bez zdrowia, diet i dawek. Reszta pytań o wiedzę czeka na model.
export const HASLA=Object.freeze([
  [/\bbieg z narastajaca predkoscia\b|\bbnp\b/,'Bieg z narastającą prędkością to trening, w którym zaczynasz spokojnie i co odcinek biegniesz trochę szybciej, a kończysz najmocniejszym fragmentem.'],
  [/\binterwal\w*/,'Interwały to powtarzane szybsze odcinki przedzielone przerwą w truchcie albo marszu. Uczą szybszego biegu, dlatego robi się je wypoczętym i po rozgrzewce.'],
  [/\b(?:tempo rozmowy|tempo konwersacyjne|spokojn\w* bieg\w*|bieg\w* spokojn\w*)\b/,'Bieg spokojny to tempo, w którym możesz swobodnie rozmawiać pełnymi zdaniami. Większość kilometrów w tygodniu powinna tak wyglądać.'],
  [/\brozgrzewk\w*|\brozgrzac\b|\brozgrzewac\b/,'Rozgrzewka przed mocniejszym treningiem to zwykle kilkanaście minut truchtu, trochę ćwiczeń w ruchu i kilka krótkich przebieżek. Przed spokojnym biegiem wystarczy zacząć bardzo wolno.'],
  [/\bwybieganie\b|\bdlugi\w* bieg\w*/,'Długie wybieganie to najdłuższy bieg tygodnia w spokojnym tempie. Buduje wytrzymałość, więc liczy się czas na nogach, a nie prędkość.'],
  [/\bprzebiezk\w*|\brytm\w*/,'Przebieżki to krótkie, około stumetrowe odcinki biegane szybko, ale luźno, z pełnym odpoczynkiem. Służą technice, nie zmęczeniu.'],
  [/\bbieg\w* ciagl\w*|\bbieg\w* tempow\w*/,'Bieg ciągły to dłuższy odcinek w równym, wymagającym, ale kontrolowanym tempie, bez przerw.'],
  [/\bschlodzeni\w*|\bwychlodzeni\w*|\btrucht\w* po\b/,'Schłodzenie to kilka do kilkunastu minut bardzo spokojnego truchtu albo marszu po mocnym treningu, żeby organizm wrócił do spokoju stopniowo.'],
  [/\btapering\w*|\btaper\w*/,'Tapering to celowe zmniejszenie obciążeń w ostatnich dniach albo tygodniach przed startem. Biega się mniej, żeby stanąć na starcie wypoczętym.'],
  [/\bpodbieg\w*/,'Podbiegi to powtarzane odcinki pod górę z powrotem w marszu albo truchcie. Budują siłę biegową, więc robi się je wypoczętym i po rozgrzewce.'],
  [/\bregeneracyjn\w*|\brozbiegani\w*/,'Bieg regeneracyjny to bardzo spokojny, krótki bieg po mocniejszym dniu. Ma pomóc odpocząć w ruchu, więc tempo nie ma znaczenia.'],
  [/\btemp\w* progow\w*|\bprog\w* mleczanow\w*/,'Tempo progowe to mocne, równe tempo, które da się utrzymać długo, ale już bez swobodnej rozmowy. Dokładną wartość wyznacza plan, nie ja.'],
  [/\btrucht\w*/,'Trucht to najwolniejszy bieg, tuż ponad marsz. Służy rozgrzewce, przerwom między odcinkami i schłodzeniu.'],
  [/\bkadencj\w*/,'Kadencja to liczba kroków na minutę. To cecha dość indywidualna, więc zmienia się ją powoli i bez forsowania.']
])
export const haslo=t=>HASLA.find(([r])=>r.test(t))?.[1]??null
