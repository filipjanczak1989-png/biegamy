// Te same dziesięć pytań innymi słowami. Lista powstała przed pierwszym pomiarem i nie była potem zmieniana. node egzamin/warianty-filipa.mjs
import {rozpoznajPytanie} from '../pytania-biegu.mjs'
export const WARIANTY={
  strata:['gdzie mi uciekł czas?','Na którym odcinku straciłem najwięcej?','gdzie stracilam najwiecej sekund','w którym miejscu zgubiłem czas','Co mi zabrało najwięcej czasu?','gdzie mogłem urwać trochę czasu'],
  poczatek:['nie przesadziłem na początku?','Czy start był za mocny?','ruszylem za szybko?','Czy pierwsze kilometry były za szybkie?','za ostro zacząłem?','jak rozpocząłem ten bieg'],
  kilometr:['Co się stało na siódmym kilometrze?','czemu 7 km tak wolno','dlaczego na 7. kilometrze zwolniłem','Skąd taki słaby siódmy kilometr?','siodmy kilometr wolniejszy, czemu?','Jak poszedł kilometr siódmy?'],
  zakres:['dwa ostatnie powtórzenia poszły gorzej?','Czy końcowe dwa interwały były wolniejsze?','ostatnie 2 odcinki interwałów slabsze?','Jak wypadły dwa ostatnie interwały?','czy na dwóch ostatnich powtórzeniach osłabłem','ostatnie dwa interwaly jak tempo'],
  'hip-dystans':['Jaki czas na dychę w tym tempie?','ile wyszłoby 10 km takim tempem','Gdybym tak biegł dychę, jaki miałbym czas?','10 km tym tempem to ile?','w takim tempie dziesięć kilometrów to jaki czas','Na ile to tempo na 10 km?'],
  'gory-wysilek':['Czy pod górę nie odpuściłem?','trzymałem moc na podbiegach?','jak z wysiłkiem na górkach','Czy utrzymałam wysiłek pod górkę?','na podbiegach cisnąłem równo?','Podbiegi: trzymałem intensywność?'],
  historia:['Czy przez miesiąc przyspieszyłem?','jestem szybsza niż miesiąc temu?','szybciej biegam niz przed miesiacem?','Czy zrobiłem postęp przez ostatni miesiąc?','Jak moje tempo wobec poprzedniego miesiąca?','czy jest lepiej niż miesiąc temu'],
  rekord:['To życiówka?','czy pobiłem rekord','Mam nowy rekord?','jest pb?','Czy to mój najlepszy czas?','rekordowy bieg czy nie?'],
  koncowka:['Jak poszedł finisz?','co z końcówką biegu','Jak biegłem pod koniec?','czy na koncu dalem rade','Jak wyglądał ostatni fragment?','mocna była końcówka?'],
  lepiej:['W czym byłem lepszy niż ostatnio?','co poprawiłem względem poprzedniego biegu','Co wyszło lepiej niż poprzednim razem?','co się poprawiło od ostatniego treningu','porównaj z poprzednim biegiem, co lepiej','czy poszło mi lepiej niż poprzednio']
}
const PASUJE={strata:/^(strata|najwolniejszy)$/,poczatek:/^(poczatek|powt-start)$/,zakres:/^(zakres|powt-koniec)$/,historia:/^(historia|postep|forma)/,koncowka:/^(koncowka|zakres)$/,'gory-wysilek':/^gory/}
export function pomiar(){const zle=[];let n=0;for(const [t,l] of Object.entries(WARIANTY))for(const q of l){n++;const o=rozpoznajPytanie(q)?.temat??null;if(!(PASUJE[t]?.test(o??'')||o===t))zle.push([q,t,o])}return {razem:n,dobrze:n-zle.length,zle}}
if(process.argv[1]?.endsWith('warianty-filipa.mjs')){const w=pomiar();console.log(w.dobrze+' z '+w.razem);for(const x of w.zle)console.log(x.join('  |  '))}
