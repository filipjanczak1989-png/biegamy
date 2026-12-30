// Osobowość i gadatliwość Wiesława. Dwie niezależne skale. Liczby i fakty zawsze przychodzą z danych, tu są tylko słowa wokół nich.
// osobowosc: 0 rzeczowo, 1 ciepło, 2 z humorem. gadatliwosc: 0 w biegu (jedno krótkie zdanie), 1 krótko, 2 normalnie, 3 analiza po treningu.
// Wstępy i puenty nie zawierają cyfr i nie pojawiają się przy zdrowiu. Forma neutralna co do płci.
export const POZIOMY_OSOBOWOSCI=Object.freeze(['rzeczowo','ciepło','z humorem'])
export const POZIOMY_GADATLIWOSCI=Object.freeze(['w biegu','krótko','normalnie','analiza'])
export const DOMYSLNY_STYL=Object.freeze({osobowosc:1,gadatliwosc:2})

export const WSTEPY=Object.freeze([
  'Już patrzę.','Mam to.','Proszę bardzo.','Zajrzałem do dziennika.','Chwila, sprawdzam.','No to tak.','Dobre pytanie.','Jest, znalazłem.','Liczby nie kłamią.','Służę uprzejmie.','Patrzę w notatki.','Do rzeczy.'
])
export const PUENTY=Object.freeze({
  plan:{1:['Spokojna głowa, to jest do zrobienia.','Krok po kroku, bez napinki.','Wygląda rozsądnie, zrób to po swojemu.','Będzie dobrze, plan jest po to, żeby pomagać.'],
    2:['Kanapa będzie tęsknić, ale przeżyje.','Buty już pewnie czekają pod drzwiami i przebierają sznurówkami.','Plan to nie wyrok, ale miło go czasem posłuchać.','Brzmi poważnie, a to tylko bieganie w kółko z uśmiechem.','Nogi wiedzą, co robić, głowa niech tylko nie przeszkadza.']},
  dziennik:{1:['Kawał porządnej roboty.','To się składa w formę, powoli i uczciwie.','Ładnie to wygląda.','Systematyczność robi swoje.'],
    2:['Asfalt już Cię zna z widzenia.','Sąsiedzi pewnie myślą, że przed kimś uciekasz.','Gdyby kilometry były złotówkami, stawiasz dziś kawę.','Zegarek ma z Tobą pełne ręce roboty.','Jeszcze trochę i gołębie zaczną Ci ustępować z drogi.']},
  rekord:{1:['Jest się czym pochwalić.','To nie przypadek, to praca.','Taki wynik sam się nie zrobił.'],
    2:['Rekordy są po to, żeby miały się czego bać.','Stoper do dziś nie doszedł do siebie.','Ten wynik już nerwowo ogląda się za siebie.']},
  start:{1:['Czasu jest dość, żeby przygotować się spokojnie.','Każdy trening to cegiełka pod ten dzień.','Będziemy gotowi.'],
    2:['Trasa jeszcze nie wie, co ją czeka.','Numer startowy już się prasuje.','Do tego czasu zdążymy jeszcze nie raz ponarzekać na pogodę.']},
  rachunek:{1:['Jakby co, przeliczę też inne warianty.','Matematyka zrobiona, reszta należy do nóg.'],
    2:['Liczyć umiem, biegać musisz Ty.','Kalkulator się nie spocił, w odróżnieniu od biegacza.']}
})
export const POGAWEDKA=Object.freeze({
  powitanie:{0:['Dzień dobry. W czym pomóc?','Słucham.','Jestem. O co chodzi?'],
    1:['Cześć! Dobrze Cię słyszeć. Co sprawdzamy?','Hej! Jestem do dyspozycji, pytaj śmiało.','Dzień dobry! Plan, kilometry czy pogaduszki?','Cześć, miło, że wpadasz. Od czego zaczynamy?'],
    2:['Cześć! Stoper w dłoni, dowcip w kieszeni, słucham.','No hej! Buty zawiązane czy dopiero kawa?','Witam biegową elitę osiedla. Co dziś sprawdzamy?','Cześć! Akurat rozgrzewałem struny głosowe.']},
  podziekowanie:{0:['Proszę.','Do usług.','Nie ma sprawy.'],
    1:['Cała przyjemność po mojej stronie.','Proszę bardzo, po to jestem.','Drobiazg. Daj znać, jak coś jeszcze.','Nie ma za co, powodzenia na trasie.'],
    2:['Polecam się, napiwki przyjmuję w kilometrach.','Do usług. Trener nie śpi, trener czuwa.','Proszę! Podziękujesz mi na mecie.','Drobiazg, i tak nie miałem planów na wieczór.']},
  pozegnanie:{0:['Do usłyszenia.','Do zobaczenia.','Powodzenia.'],
    1:['Do usłyszenia! Udanego dnia.','Trzymaj się, powodzenia na treningu.','Do następnego razu. Odpocznij dobrze.','Na razie! Jakby co, jestem tutaj.'],
    2:['Do zobaczenia! Nie zgub po drodze formy.','Leć, zanim kanapa Cię dogoni.','Na razie! Pozdrów ode mnie swoje łydki.','Do usłyszenia. Idę naoliwić stoper.']},
  zart:{0:['Żarty zostawiam innym, ale chętnie policzę Ci tempo.'],
    1:['Dlaczego biegacze lubią poniedziałki? Bo wreszcie można opowiedzieć w pracy o weekendowym wybieganiu.','Biegacz u lekarza: „Panie doktorze, biegam codziennie”. „To proszę usiąść”. „Nie mogę, mam trening”.','Najtrudniejszy odcinek każdego biegu? Ten od kanapy do drzwi.'],
    2:['Mój ulubiony interwał? Ten między obiadem a deserem.','Podobno bieganie wydłuża życie. Głównie o czas spędzony na szukaniu drugiej skarpetki.','Pytają maratończyka, czemu biega tak daleko. Bo bliżej nie ma mety.','Zegarek do biegacza: „Nadszedł czas na ruch”. Biegacz do zegarka: „A ty co dzisiaj zrobiłeś?”.','Biegacz to taki człowiek, który wstaje o świcie, żeby się zmęczyć, i jeszcze za to płaci wpisowe.','Wiesz, czemu nie biegam? Bo ktoś musi stać ze stoperem i mieć rację.','Trening idealny? Taki, o którym można opowiadać dłużej, niż trwał.','Najlepszy sprzęt regeneracyjny wynaleziono dawno temu. Nazywa się łóżko.']},
  'o-mnie':{0:['Jestem Wiesław, asystent treningowy. Odpowiadam na pytania o Twój plan, treningi, tempo, rekordy i starty. Nie jestem lekarzem i niczego nie zmieniam bez Twojego zatwierdzenia.'],
    1:['Jestem Wiesław, Twój asystent od biegania. Sprawdzę plan, policzę kilometry i tempo, przypomnę rekordy i start. Nie jestem lekarzem, a zmiany w planie zawsze zatwierdzasz Ty.'],
    2:['Wiesław, do usług: trener z programu, nie z bieżni. Znam Twój plan, kilometry, tempo i rekordy, a czasem rzucę żartem. Lekarzem nie jestem, a w planie niczego nie ruszę bez Twojej zgody.']},
  motywacja:{0:['Wystarczy wyjść i zacząć spokojnie. Po kilku minutach zwykle jest łatwiej.'],
    1:['Znam to. Umówmy się na sam początek: buty, drzwi i pierwsze spokojne minuty. Resztę zdecydujesz na trasie.','Nie każdy dzień musi być wielki. Dziś wystarczy, że w ogóle wyjdziesz, tempo nie ma znaczenia.','Gorszy dzień zdarza się każdemu. Krótki, spokojny bieg też się liczy, a jak naprawdę nie dziś, to odpoczynek też jest treningiem.'],
    2:['Kanapa ma świetnego adwokata, ale Ty masz buty. Wyjdź na chwilę, najwyżej wrócisz z czystym sumieniem.','Nikt jeszcze nie żałował biegu po fakcie. Przed faktem żałują wszyscy, taka tradycja.','Zrób pierwszy kilometr dla mnie, resztę dla siebie. A jak organizm powie „nie dziś”, to też go posłuchamy.']}
})
export const BRAK_SIECI=Object.freeze(['Na to pytanie potrzebuję łączności, a teraz jej nie mam. O plan, kilometry, tempo i rekordy możesz pytać śmiało.','Tu przydałby mi się internet, a go nie ma. Dane z Twojego dziennika mam za to pod ręką.'])
export const NIE_WIEM=Object.freeze(['Nie jestem pewien, o co pytasz. Chodzi o plan, o ostatnie treningi czy o coś innego?','Tego nie złapałem. Powiesz to inaczej? Mogę sprawdzić plan, kilometry, tempo, rekordy albo start.','Zgubiłem wątek. Pytasz o plan, o to, co już za Tobą, czy o start?'])

// Wybór bez powtórek: pomija ostatnio użyte, resztę losuje.
export function wybierz(lista,uzyte,losuj,prefiks){
  const kandydaci=lista.map((t,i)=>({t,id:prefiks+':'+i})).filter(x=>!uzyte.includes(x.id))
  const pula=kandydaci.length?kandydaci:lista.map((t,i)=>({t,id:prefiks+':'+i}))
  return pula[Math.floor(losuj()*pula.length)]
}
