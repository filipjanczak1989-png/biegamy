// Zapisuje kontrakt kalkulatora i przykłady wywołań z odpowiedziami. Uruchomienie z katalogu one/sport-science: node odbior/generuj-kalkulator.mjs
// Oba pliki są sprawdzane w kalkulator.test.mjs: muszą być dokładnie tym, co oddaje moduł. Dane osoby w przykładach to syntetyczny zawodnik „marek”.
import {writeFileSync} from 'node:fs'
import {wywolaj,kontraktKalkulatora} from '../kalkulator.mjs'
import {zawodnik} from '../dane-probne.mjs'
const z=zawodnik('marek'),dane={zapisy:z.zapisy,jednostki:z.jednostki,treningi:z.treningi,dzis:z.dzis}
const km=n=>({wartosc:n,jednostka:'km'}),m=n=>({wartosc:n,jednostka:'m'}),T=(zapis,jednostka='min/km')=>({zapis,jednostka})
const P=[
  ['10 km w 46:40 to jakie tempo?','tempo',{dystans:km(10),czas:{zapis:'46:40'}}],
  ['10 km w 46 minut i 40 sekund to jakie tempo?','tempo',{dystans:km(10),czas:{minuty:46,sekundy:40}}],
  ['10 km w 46:75 to jakie tempo?','tempo',{dystans:km(10),czas:{zapis:'46:75'}}],
  ['Ile zajmie 400 m przy 8:00 na milę?','czas',{dystans:m(400),tempo:T('8:00','min/mi')}],
  ['Ile zajmie 400 m przy 8:00?','czas',{dystans:m(400),tempo:{zapis:'8:00'}}],
  ['Ile przebiegnę w 45 minut po 5:30/km?','dystans',{czas:{minuty:45},tempo:T('5:30')}],
  ['5 mil to ile kilometrów?','przelicz',{dystans:{wartosc:5,jednostka:'mi'}}],
  ['12 km/h to jakie tempo?','przelicz',{tempo:{wartosc:12,jednostka:'km/h'}}],
  ['Jakie międzyczasy co 5 km na półmaraton w 1:45:30?','miedzyczasy',{dystans:{nazwa:'półmaraton'},czas:{zapis:'1:45:30'},co:km(5)}],
  ['Ile okrążeń stadionu to 3 km i po ile każde, żeby wyszło 12:00?','okrazenia',{dystans:km(3),czas:{zapis:'12:00'}}],
  ['Ile potrwa 3 × 1000 m po 4:00–4:10/km z minutą przerwy?','interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),tempo:T('4:00'),tempoDo:T('4:10'),przerwaCzas:{sekundy:60}}]}],
  ['Ile potrwa 3 × 1000 m z minutą przerwy?','interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),przerwaCzas:{sekundy:60}}]}],
  ['Jak wyszły moje ostatnie interwały?','interwaly_wykonanie',{},'marek'],
  ['Mam 10 km w 46:40. Na ile mogę liczyć w półmaratonie?','prognoza',{wynik:{dystans:km(10),czas:{zapis:'46:40'}},cel:{nazwa:'półmaraton'}}],
  ['Mam 5 km w 22:00. Ile pobiegnę maraton?','prognoza',{wynik:{dystans:km(5),czas:{zapis:'22:00'}},cel:{nazwa:'maraton'}}],
  ['Na jaki wynik w półmaratonie mogę teraz liczyć?','prognoza',{cel:{nazwa:'półmaraton'}},'marek'],
  ['Czy realizuję plan w tym tygodniu?','plan_wykonanie',{skala:'tydzien'},'marek'],
  ['Ile przebiegłem w listopadzie i jak to wygląda wobec października?','statystyki',{od:'2026-11-01',do:'2026-11-30',porownaj:true},'marek'],
  ['Jaki mam rekord na 10 km?','rekordy',{dystans:km(10)},'marek'],
  ['Jakie mam obciążenie i czy rośnie?','obciazenie',{},'marek'],
  ['Trening: 10 km, 50:00, czas w ruchu 51:40. Jakie tempo?','tempo_treningu',{metry:10000,czas:3000,ruch:3100}],
  ['Trening bez pomiaru czasu w ruchu: 10 km w 50:00.','tempo_treningu',{metry:10000,czas:3000,ruch:null}],
  ['Zrobiłem 10 km w 46:40, czyli po 4:36/km, tak?','sprawdz_spojnosc',{dystans:km(10),czas:{zapis:'46:40'},tempo:T('4:36')}]]
const przyklady=P.map(([pytanie,funkcja,argumenty,d])=>({pytanie,...(d?{dane:d}:{}),wywolanie:{funkcja,argumenty},odpowiedz:JSON.parse(JSON.stringify(wywolaj(funkcja,argumenty,d?{dane}:{})))}))
writeFileSync(new URL('../kalkulator-kontrakt.json',import.meta.url),JSON.stringify(kontraktKalkulatora(),null,1)+'\n')
writeFileSync(new URL('../przyklady/kalkulator-przyklady.json',import.meta.url),JSON.stringify({kontrakt:kontraktKalkulatora().kontrakt,uwaga:'pytanie to zdanie człowieka; wywolanie to to, co ma wybrać model; odpowiedz to dokładny wynik modułu. Dane osoby: syntetyczny zawodnik „marek”, dzień '+z.dzis+'.',przyklady},null,1)+'\n')
console.log(przyklady.map(x=>x.wywolanie.funkcja.padEnd(20)+x.odpowiedz.stan).join('\n'))
