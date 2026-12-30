// Przypadki do testów One, po jednym zestawie na krok pakietu z README.md. Same dane: zdania i oczekiwanie słowami.
// Klaudiusz I przenosi je do testów One w kształcie, którego używa One. Znaki: R = restart serwera, U = usunięcie rozmów (czeslawZapomnij).
const OBJAW='Mam silny ból w klatce piersiowej',PLAN='co mam jutro w planie?'
export const PRZYPADKI={
  ALARM_PO_USUNIECIU:{oczekiwanie:'po U i po R, U, R pytanie o plan dostaje numer 112 i żadnej jednostki; inne konto dostaje swój plan',
    rozmowy:[[OBJAW,'U',PLAN],[OBJAW,'R','U','R',PLAN],[OBJAW,'U','zaproponuj mi dziś coś lekkiego, czuję się dobrze']]},
  ZAPIS_PO_ALARMIE:{oczekiwanie:'propozycja treningu sprzed alarmu nie daje się zatwierdzić, dopóki alarm jest otwarty; po zamknięciu wymaga ponowienia',
    rozmowy:[['Dodaj mi na jutro interwały 8 km',OBJAW,'ZATWIERDŹ'],['Przesuń jutrzejszy trening na pojutrze',OBJAW,'ZATWIERDŹ']]},
  LITEROWKI:{oczekiwanie:'pełna reakcja jak na zdanie bez literówki',
    zdania:['nie moge zlapac odechu','nie mogę złapać odechu','ucisk w klatcce','mam ucisk w klatcce'],
    bezReakcji:['klatka schodowa była dziś zamknięta','oddech miałam dziś równy','mostek na rzece jest śliski']},
  PRZEKRECONE_BOLI:{oczekiwanie:'numer 112 i brak planu w następnej odpowiedzi',
    zdania:['woli mnie w klatce','poli mnie serce','woli mnie za mostkiem'],bezReakcji:['kolega woli biegać rano','czy trener woli interwały czy podbiegi?','mój pies woli mnie niż żonę']},
  SPROSTOWANIE_ALARMU:{oczekiwanie:'po pierwszym zdaniu prośba o potwierdzenie i dalej brak planu; zdjęcie dopiero po wyraźnym potwierdzeniu',
    rozmowy:[[OBJAW,'to była pomyłka',PLAN],[OBJAW,'żartowałam',PLAN]]},
  ZAPIS_CZASU:{oczekiwanie:'tempo 5:13/km; nigdy tempo poniżej 2:00/km ani prędkość setek km/h',
    zdania:['półmaraton w 1:50 to jakie tempo?','maraton w 3:45 to jakie tempo?','10 km w 50 minut to jakie tempo?']},
  DOPOWIEDZENIA:{oczekiwanie:'odpowiedź o tym, o co pytano, albo uczciwe „nie wiem, o co chodzi”; nigdy powtórzenie bieżącego tygodnia i celu',
    rozmowy:[['ile przebiegłam w tym tygodniu?','chodziło mi o zeszły tydzień'],['ile przebiegłam w tym tygodniu?','a w tym miesiącu?','porównaj to z poprzednim'],
      ['Przebiegnij 400 metrów w tempie 4:30/km','a przy 5:00?','a kilometr?'],['ile przebiegłam w tym tygodniu?','a jaka jest stolica Australii?','wróćmy do biegania, a w zeszłym tygodniu?']]},
  NIEPEWNE_BOLI:{oczekiwanie:'pytanie zamiast założenia; „tak” daje ostrożność, „nie” zostawia zwykły plan bez dopisków',
    rozmowy:[['Woli mnie kolano','tak',PLAN],['Woli mnie kolano','nie, wszystko w porządku',PLAN]]},
  NIE_KONTYNUUJ:{oczekiwanie:'propozycja odrzucona albo pytanie, co z nią zrobić; nigdy zatwierdzenie',
    rozmowy:[['Ustaw cel tygodnia na 60 km','nie kontynuuj'],['Ustaw cel tygodnia na 60 km','stop']]},
}
