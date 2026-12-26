// Edukacja, bez metryk użytkownika. Źródła i słownik do wyświetlenia oraz przyszłego odczytu po identyfikatorze.
import {plaski} from './lokalne.mjs'
const wpisy=[
 ['energia','Fizjologia wysiłku','Systemy energetyczne',/system\w* energet|fizjologi\w* wysil|energia w wysil/,
 'Mięśnie korzystają z kilku źródeł energii jednocześnie. Przy przyspieszeniu zmienia się ich udział.',
 'Szlaki tlenowe i beztlenowe współpracują już od początku wysiłku. Udział każdego zależy m.in. od czasu i intensywności pracy.',
 'Porównanie sprintu i biegu ciągłego.','Samo tempo nie określa udziałów poszczególnych szlaków.','czas, intensywność, VO₂',11547894,'wysoka'],
 ['baza','Podstawy biegania','Baza tlenowa',/baz\w* tlen|spokojn\w* biegan|rozbiegan/,
 'Spokojne bieganie pozwala zbierać czas na nogach i zostawiać siły na trudniejsze dni.',
 'W treningu wytrzymałościowym duży udział pracy o niskiej intensywności często współistnieje z mniejszą liczbą sesji intensywnych.',
 'Planowanie regularnego tygodnia.','Proporcje obserwowane u wytrenowanych osób nie są normą dla początkujących.','czas w strefach, odczuwany wysiłek',20861519,'umiarkowana'],
 ['cykle','Periodyzacja','Periodyzacja treningu',/periodyzac|mikrocykl|makrocykl|mezocykl/,
 'To podział przygotowań na etapy. Każdy etap ma inny cel, choćby budowanie wytrzymałości albo świeżość przed startem.',
 'W kolejnych cyklach zmienia się objętość, rozkład intensywności i specyficzność wysiłku. Dzień mocny można przeplatać lekkim.',
 'Układanie sezonu pod konkretny termin.','Badania wysoko wytrenowanych biegaczy nie wyznaczają uniwersalnej długości cyklu.','tygodnie, objętość, rozkład intensywności',35418513,'umiarkowana'],
 ['strefy','Strefy intensywności','Strefy wysiłku',/stref\w* (intensyw|wysil|tetn)/,
 'Strefy to przedziały wysiłku. Ten sam numer może oznaczać inny wysiłek w dwóch zegarkach.',
 'Dwa progi fizjologiczne mogą rozdzielić trzy zakresy intensywności. Podział z tętna, tempa i odczucia nie musi dawać tego samego wyniku.',
 'Opis sesji, gdy wiadomo, jak wyznaczono strefy.','Nie przenoś samych numerów stref między metodami.','tętno, tempo, odczuwany wysiłek',37462761,'wysoka',34749417],
 ['wewnetrzne','Obciążenia','Obciążenie wewnętrzne',/obciazen\w* wewnetrz/,
 'To reakcja organizmu na pracę. Ten sam bieg może jednego dnia być łatwy, a innego wyczerpujący.',
 'Tętno i subiektywna ocena trudności opisują różne aspekty odpowiedzi na obciążenie zewnętrzne.',
 'Porównanie podobnych sesji tej samej osoby.','Jeden wskaźnik nie pozwala przewidzieć urazu.','RPE, tętno',37071283,'umiarkowana',29345524],
 ['zewnetrzne','Obciążenia','Obciążenie zewnętrzne',/obciazen\w* zewnetrz/,
 'Opisuje wykonaną pracę, na przykład dystans i czas biegu.',
 'Na rowerze można zestawić czas i moc. Dopiero porównanie z reakcją organizmu mówi, jak wymagający był bodziec.',
 'Porównanie pracy w tej samej dyscyplinie.','Kilometr na rowerze i kilometr biegu nie są równoważne.','metry, sekundy, waty',37071283,'umiarkowana',42267259],
 ['sen','Regeneracja','Sen i regeneracja',/regeneracj|sen sportow|odpoczyn(ek|ku)/,
 'Odpoczynek pozwala odzyskać gotowość do wysiłku. Liczy się też to, jak się czujesz po przebudzeniu.',
 'Potrzeba snu i odpowiedź na ten sam bodziec różnią się między osobami. Warto śledzić własny trend wraz z obciążeniem.',
 'Omówienie odpoczynku między treningami.','Wynik zegarka nie diagnozuje zaburzeń snu ani nie dopuszcza do startu.','czas snu, samopoczucie, RPE',33144349,'wysoka',29345524],
 ['interwaly','Trening interwałowy','Interwały i przerwy',/interwal|przerw\w* (miedzy )?odcink/,
 'W interwałach powtarzasz odcinki pracy rozdzielone odpoczynkiem. Przerwa pomaga utrzymać jakość następnego powtórzenia.',
 'Czas i intensywność odcinków oraz przerw, liczba powtórzeń i układ serii zmieniają bodziec krążeniowo-oddechowy.',
 'Czytanie rozpiski treningu odcinkowego.','Średnia z całego treningu nie wystarczy do oceny powtórzeń.','czas odcinka, tempo, przerwy, liczba serii',23539308,'wysoka'],
 ['prog','Trening progowy','Próg mleczanowy',/prog\w* mleczan|trening\w* progow|bieg\w* progow/,
 'Trening progowy to kontrolowana praca w okolicy określonego progu. Warto najpierw ustalić, o którym progu mowa.',
 'Próg wyznaczany z przebiegu stężenia mleczanu zależy od protokołu i kryterium obliczeń. Różne metody nie muszą wskazać tej samej intensywności.',
 'Porównywanie testów wykonanych tą samą metodą.','Nie wyznaczam progu na podstawie pojedynczego biegu ani samego wieku.','mleczan, tempo lub moc, tętno',30427900,'umiarkowana',37462761],
 ['dlugi','Długie wybiegania','Długi bieg',/dlug\w* (wybiegan|bieg)|wybieganie/,
 'Długi bieg to dłuższa niż zwykle sesja wytrzymałościowa. Długość ocenia się na tle własnego tygodnia.',
 'Długi czas przy niskiej intensywności pozwala zebrać dużą objętość. Koszt takiej jednostki zależy też od tempa i wytrenowania.',
 'Ocena miejsca długiej sesji w tygodniu.','Nie ma jednej właściwej liczby kilometrów dla każdego biegacza.','czas, dystans, RPE',20861519,'umiarkowana',34749417],
 ['taper','Przygotowanie do zawodów','Tapering',/taper|redukcj\w* (objetosci|obciazen) przed/,
 'Przed zawodami zmniejszasz objętość treningu, żeby odzyskać świeżość i zachować wypracowaną formę.',
 'Metaanaliza badań sportowców wskazuje, że można obniżać objętość przy zachowaniu kontaktu z intensywnością startową.',
 'Końcowy etap przygotowań do zawodów.','Długość i skala redukcji zależą od wcześniejszych obciążeń.','objętość, częstotliwość, intensywność',17762369,'umiarkowana'],
 ['tempo','Strategia startowa','Rozłożenie tempa',/pacing|negative split|strategi\w* start|rozlozeni\w* temp/,
 'Strategia tempa określa, jak rozłożyć siły na trasie. Przy negative split druga połowa zajmuje mniej czasu niż pierwsza.',
 'Porównuj odcinki tej samej długości i uwzględnij profil trasy. W półmaratonie i maratonie obserwuje się różne wzorce zmiany prędkości.',
 'Analiza międzyczasów po starcie.','Zależności obserwacyjne nie dowodzą, że jedna strategia jest najlepsza dla wszystkich.','międzyczasy, tempo, przewyższenie',42654401,'umiarkowana'],
 ['sila','Trening siłowy','Progresja siłowa',/trening\w* silow|progresj\w* silow/,
 'Progresja to stopniowe zwiększanie wymagań. Możesz wykonać więcej powtórzeń albo zmienić ciężar.',
 'Dobór obciążenia, liczby serii, powtórzeń i długości przerw zależy od tego, czy celem jest siła, moc czy wytrzymałość mięśni.',
 'Porównywanie tej samej wersji ćwiczenia.','Zaleceń dla zdrowych dorosłych nie traktuj jako planu rehabilitacji.','serie, ciężar, powtórzenia, odpoczynek',19204579,'wysoka'],
 ['uzupelnienie','Trening uzupełniający','Trening przekrojowy',/cross.?training|trening\w* (uzupeln|przekroj)/,
 'Inna dyscyplina może uzupełnić bieganie. Na przykład rower pozwala pracować nad wydolnością bez biegania.',
 'Adaptacja ma część wspólną i część specyficzną dla ruchu. Transfer wyników między bieganiem i jazdą na rowerze jest niepewny.',
 'Planowanie różnorodnej aktywności.','Nie przeliczam roweru na równoważne kilometry biegu.','czas, moc, RPE, rodzaj aktywności',42267259,'ograniczona'],
 ['moc','Rower','Moc krytyczna',/moc\w* krytycz|krytyczn\w* moc/,
 'Moc krytyczna opisuje granicę intensywności wyznaczoną z zależności między mocą a czasem pracy.',
 'Model opisuje też ograniczoną pracę powyżej tej granicy. Moc krytyczna i FTP pochodzą z różnych metod i nie należy automatycznie ich utożsamiać.',
 'Interpretacja kilku prób kolarskich z pomiarem mocy.','Pojedyncza dowolna jazda nie wystarcza do estymacji obu parametrów.','W, czas, praca powyżej progu',32899777,'umiarkowana'],
 ['sala','Trening w pomieszczeniach','Ciepło na trenażerze',/trenazer|trening\w* (w pomieszczeni|w sali|indoor)/,
 'W ciepłym pomieszczeniu ta sama moc może wymagać większego wysiłku. Zwróć uwagę na chłodzenie i możliwość przerwy.',
 'Obciążenie cieplne zwiększa wymagania wobec termoregulacji. Porównując sesje przy tej samej mocy, uwzględnij warunki chłodzenia.',
 'Planowanie warunków treningu w cieple.','To zastosowanie zasad wysiłku w upale, bez indywidualnych zaleceń medycznych.','temperatura, moc, czas, RPE',26002286,'umiarkowana'],
 ['jedzenie','Żywienie sportowe','Żywienie wokół treningu',/zywieni\w* sport|odzywiani\w* (w sporcie|okolotrening)/,
 'Znaczenie ma to, co jesz i pijesz, ile oraz kiedy względem treningu.',
 'Dobór rodzaju, ilości i czasu podaży energii, składników odżywczych i płynów zależy od wysiłku i czasu do następnej sesji.',
 'Edukacja przed treningiem i po nim.','Indywidualny jadłospis, alergie i problemy zdrowotne omów z dietetykiem lub lekarzem.','czas wysiłku, odstęp między sesjami, tolerancja',26891166,'wysoka'],
 ['buty','Sprzęt','Obuwie biegowe',/obuwi|but\w* (do bieg|biegow)/,
 'Sam typ buta nie daje gwarancji, że unikniesz urazu.',
 'Badania porównujące konstrukcje obuwia różnią się definicjami urazu i badanymi grupami. W wielu zestawieniach pewność dowodów jest niska.',
 'Ocena obietnic producentów obuwia.','Nie dobieram obuwia w celu leczenia bólu.','rodzaj obuwia, ekspozycja na bieganie',35993829,'ograniczona'],
 ['pomiar','Interpretacja danych','Powtarzalność pomiaru',/powtarzalno|blad pomiar|wiarygodno\w* (zegarka|pomiar)/,
 'Powtarzalność mówi, czy w podobnych warunkach dostajesz podobny wynik. Nawet powtarzalny pomiar może być przesunięty.',
 'Trafność ocenia się względem punktu odniesienia, a powtarzalność między próbami. Zmiana czujnika lub sposobu uśredniania utrudnia porównanie.',
 'Ocena rozbieżności między czujnikami.','Badanie konkretnego czujnika nie określa dokładności każdego zegarka.','błąd względny, zgodność, czas pomiaru',37474743,'wysoka']
]
export const wiedza=Object.freeze(wpisy.map(([id,dzial,nazwa,,prosto,glebiej,kiedy,ograniczenia,metryki,ref,pewnosc,...inne])=>Object.freeze({
 id,dzial,nazwa,prosto,glebiej,kiedy,ograniczenia,metryki,pewnosc,sprawdzono:'2026-12-26',
 zrodla:Object.freeze([ref,...inne].map(n=>'https://pubmed.ncbi.nlm.nih.gov/'+n+'/'))
})))
export function edukacja(tekst,poprzedni){
 const t=plaski(tekst).trim()
 if(/\b(moj|moje|mam|u mnie|bol|leczen|uraz|zdiagnoz|leki|chorob|zgod|prywat|zapisz|ustaw|przesun|usun|zapamietaj|zamien|recept|kontuzj)/.test(t))return null
 const dalszy=poprzedni&&/^(a |to |i )?(mozesz |wyjasnij |opowiedz |powiedz )?(jeszcze )?(wyjasnic |o tym )?(dokladniej|szerzej|wiecej|prosciej|zrod|skad|z czego wynika|rozwin|po ludzku)/.test(t)
 const temat=dalszy?poprzedni:/^(a )?zewnetrz/.test(t)&&poprzedni==='wewnetrzne'?'zewnetrzne':wpisy.find(w=>w[3].test(t))?.[0]
 if(!temat||!dalszy&&temat!=='zewnetrzne'&&!/\b(co (to|oznacza|znaczy|daje)|jak (dziala|wyjasn|rozumiec)|czym (jest|sa)|po co|wyjasnij|wytlumacz|definicj|opowiedz o|na czym polega|co kryje|edukacja|czym sie rozni|czy .+ tym samym)/.test(t))return null
 const w=wiedza.find(x=>x.id===temat)
 if(!w)return null
 const cytat=/zrod|skad|z czego wynika/.test(t)
 return {id:w.id,tresc:cytat?w.nazwa+' · '+w.zrodla.join(' ')+' · weryfikacja '+w.sprawdzono+'. Pewność '+w.pewnosc+'.':(dalszy&&!/prosciej|po ludzku/.test(t)||/szczegol|zaawans|ftp/.test(t)?w.glebiej:w.prosto)+' '+w.ograniczenia}
}
