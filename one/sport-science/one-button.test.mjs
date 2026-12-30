// Próby podłączenia kalkulatora do rozmowy jednym przyciskiem: kontrola argumentów, kontrola wypowiedzi i porty w postaci tools.mjs (Let's Talk).
import test from 'node:test'
import assert from 'node:assert/strict'
import {kalkulatorOneButton,argumentyZPytania,sprawdzWypowiedz} from './one-button.mjs'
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
    assert.ok(w.source.startsWith('biegamy-kalkulator-wieslawa-v1')&&w.data.liczby.every(l=>l.jednostka&&l.zrodlo&&l.niepewnosc?.stan),n)
  }
  const pusty=kalkulatorOneButton()
  assert.equal(pusty.porty.load({revision:1,today:'2026-12-20'}).data,null)
  assert.equal(pusty.wywolaj('statystyki',{}).stan,'brak danych')
  assert.ok(K.narzedzia.every(x=>x.name.startsWith('kalkulator_')))
})
