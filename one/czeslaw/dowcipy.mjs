// Dowcipy Wiesława na wyraźną prośbę. Krótkie, stadionowe, bez wagi, wyglądu, chorób i pieniędzy. O żarcie sytuacyjnym (puenta) decyduje wieslaw.mjs.
// Pamięć żartów jest wspólna: kto usłyszał dowcip, dostanie następnym razem inny, aż do końca listy. Wtedy wraca ten najdawniej opowiadany.
import {createHash} from 'node:crypto'
export const DOWCIPY=Object.freeze([
  'Trener kazał biec tak, żeby dało się rozmawiać. Zadzwoniłem do siostry. Dziesięć kilometrów, a ja jeszcze nie doszedłem do słowa.',
  'Pytam jednego, czemu stanął na trzydziestym kilometrze. A on: trenerze, ja nie stoję, ja czekam, aż nogi dobiegną.',
  'Był u mnie taki, co zawsze zaczynał za szybko. Na maratonie prowadził przez pierwszy kilometr. Do dziś opowiada, że prowadził maraton.',
  'Na starcie pytam chłopaka: jaki plan? A on: zacząć spokojnie, a potem zwolnić.',
  'Sąsiad mówi, że on to biega tylko wtedy, jak go pies goni. To mu pożyczyłem psa. Teraz obaj leżą na kanapie.',
  'Jeden mi się skarży: trenerze, wczoraj wiało mi w twarz w obie strony. Mówię: to trzeba było biec bokiem.',
  'Pytają mnie, co najlepsze na zakwasy. Zepsuta winda. Nie pomaga, ale człowiek przestaje narzekać na trening.',
  'Kolega kupił zegarek, który mierzy wszystko. Teraz wie dokładnie, ile baterii ma zegarek i że on sam ma mniej.',
  'Dzwoni zawodnik: trenerze, pada, co robić? Mówię: jak zawsze, lewa, prawa, lewa, prawa.',
  'Najkrótsza bajka dla biegacza: jutro wstanę o piątej.',
  'Za moich czasów żelem energetycznym był kompot z wiśni. I też się go wylewało na koszulkę.',
  'Mówię do grupy: ostatnie powtórzenie. Oni na to: trenerze, ale ostatnie ostatnie czy to przedostatnie ostatnie?',
  'Zgubiłem grupę na rozgrzewce. Wróciłem pod stadion, a tam wszyscy. Mówią, że przecież miało być w kółko.',
  'Biegłem dziś z wiatrem. Przez całe trzy metry. Potem skręciłem za blok.',
  'Na stadionie mówię: dziś bez zegarków. Piętnaście osób odruchowo sprawdziło, która godzina.',
  'Pytam, czemu biegniesz z bułką. Bo w planie mam bieg ciągły, a po drodze jest piekarnia.',
  'Mój pierwszy negatywny split? Na trening szedłem kwadrans, do domu na pierogi wróciłem w siedem minut.',
  'Pytam grupę, kto zna skrót przez las. Cisza. Pytam, komu brakuje kilometra do równej dychy. Nagle sami przewodnicy.',
  'Wczoraj poprowadziłem bieg na orientację. Dziś już mniej więcej wiem, gdzie jesteśmy.',
  'Kolega ustawił sobie w zegarku wirtualnego rywala. Po tygodniu pyta, czy ten drugi też musi stawać na światłach.'
])
// „Wyłącz żarty” i „nie chcę dowcipów” to nie zaproszenie. Prośba, w której jest też zdrowie, zgoda albo pieniądze, dostaje odpowiedź na tamto.
const PROSBA=/\b(opowiedz|powiedz|znasz|masz|daj|rzuc|dawaj|poprosze|prosze|jeszcze|inny|inne|kolejn\w*|nastepn\w*|jakis|jakies|no to)\b.*\b(zart|dowcip|kawal|suchar)\w*|^\W*(zart|dowcip|kawal|suchar)\w*\W*$|\brozsmiesz mnie|\bposmiejmy sie|\b(?:opowiedz|powiedz|rzuc) (?:mi )?cos (?:smiesznego|zabawnego|wesolego)\b/
const NIE=/\b(nie|bez|wylacz\w*|dosc|przestan\w*|skoncz\w*|zero|zadnych|koniec|stop|spokoj|wiecej nie)\b/,POWAZNE=/\bzgod|\bkont[oa]\b|\bgoraczk|\bbol|\bchor|\blek(i|ow|arz)|\bpienied|\bplat|\brachun|\bkarnet|\bskarg/
export const prosbaOZart=t=>PROSBA.test(t)&&!NIE.test(t)&&!POWAZNE.test(t)
export function dowcip(slyszane,ziarno){
  const id=i=>'dowcip:'+i,nowe=DOWCIPY.map((_,i)=>i).filter(i=>!slyszane.includes(id(i)))
  const i=nowe.length?nowe[createHash('sha256').update(String(ziarno)).digest()[0]%nowe.length]:DOWCIPY.map((_,i)=>i).sort((a,b)=>slyszane.indexOf(id(b))-slyszane.indexOf(id(a)))[0]
  return {id:id(i),tresc:DOWCIPY[i]}
}
