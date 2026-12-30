// Próby podłączenia kalkulatora do rozmowy jednym przyciskiem: kontrola argumentów, kontrola wypowiedzi i porty w postaci tools.mjs (Let's Talk).
import test from 'node:test'
import assert from 'node:assert/strict'
import {kalkulatorOneButton,argumentyZPytania,sprawdzWypowiedz,odpowiedzTekstem} from './one-button.mjs'
import {zawodnik} from './dane-probne.mjs'
const km=n=>({wartosc:n,jednostka:'km'}),T=(zapis,jednostka='min/km')=>({zapis,jednostka})
const z=zawodnik('marek'),dane=()=>({zapisy:z.zapisy,jednostki:z.jednostki,treningi:z.treningi,dzis:z.dzis}),K=kalkulatorOneButton({dane})
test('argumenty muszą stać w pytaniu: model przepisuje liczby, nie liczy ich',()=>{
  const P='10 km w 46 minut i 40 sekund to jakie tempo?'
  assert.deepEqual(argumentyZPytania(P,{dystans:km(10),czas:{minuty:46,sekundy:40}}),{ok:true,brak:[]})
  assert.deepEqual(argumentyZPytania(P,{dystans:km(10),czas:{godziny:0,minuty:46,sekundy:40}}),{ok:true,brak:[]})
  // Model policzył sekundy sam albo zgubił je po drodze.
  assert.deepEqual(argumentyZPytania(P,{dystans:km(10),czas:{sekundy:2800}}),{ok:false,brak:['2800']})
  assert.deepEqual(argumentyZPytania(P,{dystans:km(10),czas:{zapis:'46:40'}}),{ok:false,brak:['46:40']})
  assert.deepEqual(argumentyZPytania('10 km w 46:40 to jakie tempo?',{dystans:km(10),czas:{zapis:'46:40'}}),{ok:true,brak:[]})
  assert.deepEqual(argumentyZPytania('10 km w 46:40 to jakie tempo?',{dystans:km(10),czas:{zapis:'0:46:40'}}),{ok:true,brak:[]})
  assert.deepEqual(argumentyZPytania('5,5 km po 5:00',{dystans:km(5.5),tempo:T('5:00')}),{ok:true,brak:[]})
  assert.deepEqual(argumentyZPytania('3×1000 m z minutą przerwy',{odcinki:[{powtorzenia:3,dystans:{wartosc:1000,jednostka:'m'},przerwaCzas:{sekundy:60}}]}),{ok:false,brak:['60']})
  // Liczebniki słowami i liczba z poprzedniej tury: orkiestrator ma dopytać.
  assert.equal(argumentyZPytania('dziesięć kilometrów w czterdzieści sześć minut',{dystans:km(10),czas:{minuty:46}}).ok,false)
  assert.deepEqual(argumentyZPytania('a w 45 minut?',{dystans:km(10),czas:{minuty:45}}),{ok:false,brak:['10']})
  // Daty, skale i nazwy nie są liczbami z pytania.
  assert.equal(argumentyZPytania('ile przebiegłem w listopadzie?',{od:'2026-11-01',do:'2026-11-30',porownaj:true}).ok,true)
  assert.equal(argumentyZPytania('prognoza na półmaraton z 10 km w 46:40',{wynik:{dystans:km(10),czas:{zapis:'46:40'}},cel:{nazwa:'półmaraton'}}).ok,true)
})
test('wywołanie z pytaniem: dobre argumenty dają liczbę, złe kończą się pytaniem bez liczby',()=>{
  const P='10 km w 46 minut i 40 sekund to jakie tempo?',dobre=K.wywolaj('kalkulator_tempo',{dystans:km(10),czas:{minuty:46,sekundy:40}},{pytanie:P})
  assert.deepEqual([dobre.stan,dobre.liczby.find(l=>l.nazwa==='tempo').zapis],['policzone','4:40/km'])
  const zle=K.wywolaj('tempo',{dystans:km(10),czas:{minuty:46}},{pytanie:'10 km w 45 minut'})
  assert.deepEqual([zle.stan,zle.liczby.length,zle.pytanie.co,zle.pytanie.brak],['dopytaj',0,'liczba spoza pytania',['46']])
  assert.equal(K.wywolaj('tempo',{dystans:km(10),czas:{minuty:46}}).stan,'policzone','bez tekstu pytania kontroli nie ma: to droga orkiestratora z własnymi regułami')
})
test('wypowiedź niesie tylko liczby z wyniku',()=>{
  const w=K.wywolaj('tempo',{dystans:km(10),czas:{minuty:46,sekundy:40}})
  assert.deepEqual(sprawdzWypowiedz('46:40 na 10 km to 4:40/km, czyli 12,9 km/h.',w),{ok:true,obce:[]})
  assert.deepEqual(sprawdzWypowiedz('To 4:40/km, na milę 7:31.',w),{ok:true,obce:[]})
  assert.deepEqual(sprawdzWypowiedz('To około 4:36/km.',w),{ok:false,obce:['4:36']})
  assert.deepEqual(sprawdzWypowiedz('To 4:40/km, czyli 13 km/h.',w),{ok:false,obce:['13']})
  const p=K.wywolaj('prognoza',{wynik:{dystans:km(10),czas:{zapis:'46:40'}},cel:{nazwa:'półmaraton'}})
  assert.equal(sprawdzWypowiedz('Z 10 km w 46:40 wychodzi półmaraton między 1:42:58 a 1:45:23.',p).ok,true)
  assert.deepEqual(sprawdzWypowiedz('Półmaraton pobiegniesz w 1:44:00.',p),{ok:false,obce:['1:44:00']})
  const d=K.wywolaj('tempo',{dystans:km(10),czas:{zapis:'46:75'}})
  assert.equal(sprawdzWypowiedz('To będzie 4:43/km.',d).ok,false)
})
test('porty w postaci tools.mjs: liczby z dziennika albo brak danych, bez wyjątku',()=>{
  for(const n of ['intervals','load']){
    const w=K.porty[n]({revision:1,today:z.dzis})
    assert.ok(w.source.startsWith('biegamy-kalkulator-wieslawa-v2')&&w.data.liczby.every(l=>l.jednostka&&l.zrodlo&&l.niepewnosc?.stan),n)
  }
  const pusty=kalkulatorOneButton()
  assert.equal(pusty.porty.load({revision:1,today:'2026-12-20'}).data,null)
  assert.equal(pusty.wywolaj('statystyki',{}).stan,'brak danych')
  assert.ok(K.narzedzia.every(x=>x.name.startsWith('kalkulator_')))
})
// ── 1.4.6: port tekstowy, dopowiedzenia i pytania zwrotne ──
const rozmowa=zdania=>{let w=null;return zdania.map(t=>{const o=odpowiedzTekstem(t,{watek:w});w=o.watek;return [o.stan,o.tresc]})}
test('port tekstowy: dopowiedzenia odnoszą się do poprzedniego obliczenia',()=>{
  // 2796 ÷ 10 = 279,6 s/km. 2700 ÷ 10 = 270. 270 × 21,0975 = 5696,3 s = 1:34:56. 270 × 42,195 = 11 392,65 s = 3:09:53.
  assert.deepEqual(rozmowa(['10 km w 46:36 to jakie tempo?','a w 45 minut?','a półmaraton w tym tempie?','a maraton?','w tym samym tempie']),[
    ['policzone','46:36 na 10 km to 4:40/km, czyli 12,9 km/h.'],['policzone','45:00 na 10 km to 4:30/km, czyli 13,3 km/h.'],['policzone','półmaraton (21,0975 km) w tempie 4:30/km to 1:34:56.'],
    ['dopytaj','maraton (42,195 km) w tym samym tempie, 4:30/km, czy w tym samym czasie, 1:34:56?'],['policzone','maraton (42,195 km) w tempie 4:30/km to 3:09:53.']])
  // XIX-02: dalej liczy się z 279,6 s/km, nie z zapisu 4:40. 279,6 × 21,0975 = 5898,861 s = 1:38:19 (z 280 wyszłoby 1:38:27).
  assert.deepEqual(rozmowa(['10 km w 46:36 to jakie tempo?','a półmaraton w tym tempie?'])[1],['policzone','półmaraton (21,0975 km) w tempie 4:40/km (dokładnie 279,6 s/km) to 1:38:19.'])
  assert.deepEqual(rozmowa(['5 km po 5:00 ile to?','a 10 km?','a przy 4:30?','a w 45 minut?']).map(x=>x[1]),['5 km w tempie 5:00/km to 25:00.','10 km w tempie 5:00/km to 50:00.','10 km w tempie 4:30/km to 45:00.','45:00 na 10 km to 4:30/km, czyli 13,3 km/h.'])
  // „Ten sam czas” po pytaniu o tempo czy czas: 3000 s ÷ 5 km = 600 s/km.
  assert.deepEqual(rozmowa(['10 km w 50 minut to jakie tempo?','a 5 km?','w tym samym czasie'])[2],['policzone','50:00 na 5 km to 10:00/km, czyli 6 km/h.'])
})
test('port tekstowy: odpowiedź na pytanie zwrotne kończy obliczenie, a niezrozumiała nie daje liczby',()=>{
  assert.deepEqual(rozmowa(['10 km w 46 minut 40 to jakie tempo?','tak, sekundy'])[1],['policzone','46:40 na 10 km to 4:40/km, czyli 12,9 km/h.'])
  assert.deepEqual(rozmowa(['10 km w 46.40 to jakie tempo?','46:40'])[1],['policzone','46:40 na 10 km to 4:40/km, czyli 12,9 km/h.'])
  assert.deepEqual(rozmowa(['Ile zajmie 10 km?','po 5:00'])[1],['policzone','10 km w tempie 5:00/km to 50:00.'])
  assert.deepEqual(rozmowa(['ile zajmie 5 km po 4:75?','4:45'])[1],['policzone','5 km w tempie 4:45/km to 23:45.'])
  assert.deepEqual(rozmowa(['bieżnia ustawiona na 12, jakie to tempo?','kilometry na godzinę'])[1],['policzone','12 km/h to 5:00/km; w milach: 8:03/milę, czyli 7,5 mph.'])
  // Odpowiedź bez treści: pytanie wraca najwyżej dwa razy, potem zdanie nie jest nasze. Liczby nie ma w żadnej turze.
  const r=rozmowa(['10 km w 46 minut 40 to jakie tempo?','nie wiem 7','nie wiem 7','nie wiem 7'])
  assert.deepEqual(r.map(x=>x[0]),['dopytaj','dopytaj','nie moje','nie moje'])
  assert.ok(r.every(x=>!/\/km/.test(x[1]??'')||/na przykład/.test(x[1])))
  // Zdanie spoza liczenia nie rusza wątku: następne dopowiedzenie dalej się liczy.
  assert.deepEqual(rozmowa(['10 km w 50 minut to jakie tempo?','Jaka jest stolica Francji?','a w 45 minut?']).map(x=>x[0]),['policzone','nie moje','policzone'])
})
test('port tekstowy: interwały, dwa odcinki i częściowe wykonanie',()=>{
  // 6 × 0,8 km × 200 s/km = 960 s; 5 przerw × 120 s = 600 s; razem 1560 s. Po 3:30: 6 × 0,8 × 210 = 1008 s; razem 1608 s. 8 powtórzeń: 1344 s + 7 × 120 = 2184 s.
  assert.deepEqual(rozmowa(['6 razy 800 m po 3:20 z przerwą 2 minuty','a po 3:30?','a 8 razy?']).map(x=>x[1]),[
    '6 × 800 m w tempie 3:20/km: biegu 16:00 (4,8 km), 5 przerw to 10:00, razem 26:00. Po ostatnim powtórzeniu nie ma przerwy.',
    '6 × 800 m w tempie 3:30/km: biegu 16:48 (4,8 km), 5 przerw to 10:00, razem 26:48. Po ostatnim powtórzeniu nie ma przerwy.',
    '8 × 800 m w tempie 3:30/km: biegu 22:24 (6,4 km), 7 przerw to 14:00, razem 36:24. Po ostatnim powtórzeniu nie ma przerwy.'])
  assert.equal(odpowiedzTekstem('3 razy 1 km po 4:00 z przerwą 90 sekund').tresc,'3 × 1 km w tempie 4:00/km: biegu 12:00 (3 km), 2 przerwy to 3:00, razem 15:00. Po ostatnim powtórzeniu nie ma przerwy.')
  assert.match(odpowiedzTekstem('10 x 400 m po 4:00 przerwa 200 m truchtu').tresc,/biegu 16:00 \(4 km\)\. Czasu przerw w metrach nie policzę/)
  assert.equal(odpowiedzTekstem('400 m po 4:30 i 800 m po 5:00').tresc,'400 m w tempie 4:30/km to 1:48; 800 m w tempie 5:00/km to 4:00. Razem 5:48 biegu, bez przerwy między odcinkami.')
  assert.equal(odpowiedzTekstem('Zrobiłem 5 km z planowanych 8 km, jak to się liczy?').tresc,'5 km z planowanych 8 km to 62,5% dystansu, 3 km mniej. Trening się odbył; w rozliczeniu planu liczy się jako zrobiony częściowo.')
  assert.equal(odpowiedzTekstem('przebiegłam 7,5 km z 10 km planu').tresc,'7,5 km z planowanych 10 km to 75% dystansu, 2,5 km mniej. Trening się odbył; liczy się jako wykonany, ale dystans jest niepełny.')
  for(const t of ['Jaki mam plan na jutro?','Jaka jest stolica Francji?','Boli mnie kolano od 3 dni','Dodaj 5 km na jutro','Jaki mam rekord na 10 km?'])assert.equal(odpowiedzTekstem(t).stan,'nie moje',t)
})
test('dopowiedzenie przez narzędzie: liczby w zmianach muszą stać w bieżącym zdaniu',()=>{
  const K=kalkulatorOneButton(),a=K.wywolaj('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{zapis:'46:36'}},{pytanie:'10 km w 46:36 to jakie tempo?'})
  const b=K.wywolaj('kalkulator_dopowiedz',{zmiany:{czas:{minuty:45}}},{pytanie:'A w 45 minut?',watek:a.watek})
  assert.deepEqual([b.funkcja,b.liczby[0].zapis],['tempo','4:30/km'])
  // Odniesienie nie niesie liczb, więc „w tym tempie” przechodzi bez cyfr w zdaniu; liczba wymyślona przez model nie.
  assert.equal(K.wywolaj('kalkulator_dopowiedz',{funkcja:'czas',zmiany:{dystans:{nazwa:'półmaraton'}},odniesienia:{tempo:'tempo'}},{pytanie:'A półmaraton w tym tempie?',watek:a.watek}).liczby[0].zapis,'1:38:19')
  assert.equal(K.wywolaj('kalkulator_dopowiedz',{zmiany:{czas:{minuty:44}}},{pytanie:'A w 45 minut?',watek:a.watek}).pytanie.co,'liczba spoza pytania')
  assert.equal(K.wywolaj('kalkulator_dopowiedz',{zmiany:{czas:{minuty:45}}},{pytanie:'A w 45 minut?'}).pytanie.co,'brak wątku')
  assert.equal(K.odpowiedz('10 km w 50 minut to jakie tempo?').tresc,'50:00 na 10 km to 5:00/km, czyli 12 km/h.')
})
test('port tekstowy: „a gdybym pobiegł wolniej?” i korekty wcześniejszych liczb',()=>{
  // 279,6 + 10 = 289,6 s/km; 2896 s = 48:16; 100 s dłużej.
  assert.deepEqual(rozmowa(['10 km w 46:36 to jakie tempo?','a gdybym pobiegł wolniej?','10 sekund']).slice(1),[
    ['dopytaj','O ile wolniej? Podaj różnicę w sekundach na kilometr, na przykład 10 sekund.'],
    ['policzone','10 km w tempie 4:50/km (dokładnie 289,6 s/km) to 48:16, czyli 1:40 dłużej niż przy 4:40/km. To tylko wariant, niczego nie zmienia w planie.']])
  assert.deepEqual(rozmowa(['10 km w 50 minut to jakie tempo?','a gdybym pobiegł 15 sekund wolniej?','a gdybym pobiegł 5% szybciej?']).slice(1).map(x=>x[1]),[
    '10 km w tempie 5:15/km to 52:30, czyli 2:30 dłużej niż przy 5:00/km. To tylko wariant, niczego nie zmienia w planie.',
    '10 km w tempie 4:45/km to 47:30, czyli 2:30 krócej niż przy 5:00/km. To tylko wariant, niczego nie zmienia w planie.'])
  // Wariant nie staje się nowym punktem odniesienia: drugi wariant liczy się od 5:00, nie od 5:15.
  assert.equal(odpowiedzTekstem('a gdybym pobiegł wolniej?').stan,'nie moje')
  assert.equal(rozmowa(['10 km w 50 minut to jakie tempo?','a gdybym pobiegł 300 sekund szybciej?'])[1][0],'dopytaj')
  // Korekty: 2860 ÷ 10 = 286 s/km (+6). 2800 ÷ 12 = 233,33 s/km (−46,7). 5 × 310 = 1550 s. 6 × 300 = 1800 s.
  assert.equal(rozmowa(['10 km w 46:40 to jakie tempo?','nie, 47:40'])[1][1],'Poprawione: 47:40 na 10 km to 4:46/km, czyli 12,6 km/h. Poprzednio wyszło 4:40/km, różnica +6 s/km.')
  assert.equal(rozmowa(['10 km w 46:40 to jakie tempo?','pomyłka, miało być 12 km'])[1][1],'Poprawione: 46:40 na 12 km to 3:53/km, czyli 15,4 km/h. Poprzednio wyszło 4:40/km, różnica −46,7 s/km.')
  assert.equal(rozmowa(['5 km po 5:00 ile to?','nie, po 5:10'])[1][1],'Poprawione: 5 km w tempie 5:10/km to 25:50. Poprzednio wyszło 25:00.')
  assert.equal(rozmowa(['5 km po 5:00 ile to?','przepraszam, 6 km'])[1][1],'Poprawione: 6 km w tempie 5:00/km to 30:00. Poprzednio wyszło 25:00.')
  // Po korekcie dopowiedzenia odnoszą się do poprawionych liczb.
  assert.equal(rozmowa(['10 km w 46:40 to jakie tempo?','nie, 47:40','a półmaraton w tym tempie?'])[2][1],'półmaraton (21,0975 km) w tempie 4:46/km to 1:40:34.')
})
