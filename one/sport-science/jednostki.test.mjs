// Próby jednostek odcinka (RC XVII-03–05). Oczekiwane czasy policzone ręcznie z definicji: mila 1609,344 m, czas = metry × tempo / 1000, zaokrąglenie raz.
import test from 'node:test'
import assert from 'node:assert/strict'
import {odcinek,odcinekObcy,przeliczenie,tempoTreningu,dystansSlowem,czasSlowem,portWzorcowy,kontraktJednostek,MILA,POLMARATON,MARATON} from './jednostki.mjs'
const z=(t,byl)=>odcinek(t,byl?{byl}:{}),czas=t=>z(t)?.pokazane?.czas??z(t)?.stan??null

test('XVII-03: 400 m przy 8:00 na milę to 1:59, nie 3:12; mi, milę, mile, min/mi i dyktowane minuty',()=>{
  // 480 s / 1,609344 = 298,258 s/km; 0,4 km × 298,258 = 119,3 s.
  for(const t of ['400 m przy 8:00 na milę','400 m przy 8:00/mi','400 m przy 8:00 min/mi','400 m w tempie 8:00 / mile','400 m w tempie 8 min/mi','400 metrów przy 8 minut na milę']){
    const o=z(t)
    assert.equal(o.stan,'policzone',t)
    assert.equal(o.pokazane.czas,'1:59',t)
    assert.ok(Math.abs(o.tempoS-480/1.609344)<1e-9&&Math.abs(o.sekundy-400*480/1609.344)<1e-9,t)
    assert.equal(o.wejscie.tempo.jednostka,'min/mi',t)
  }
  assert.equal(z('400 m przy 8:00 na milę').zdanie,'400 m w tempie 8:00/milę (4:58/km) to 1:59.')
  assert.equal(czas('400 m przy 8:00/km'),'3:12','tempo na kilometr zostaje tempem na kilometr')
})
test('jednostki mieszane: mile i metry w dystansie, mile i kilometry między dystansem a tempem',()=>{
  assert.equal(z('1 mila przy 8:00 na milę').pokazane.czas,'8:00')
  assert.equal(z('2 mile przy 8:00/mi').pokazane.czas,'16:00')
  assert.equal(z('1 mila w tempie 5:00/km').pokazane.czas,'8:03')                      // 1,609344 × 300 = 482,8
  assert.equal(z('5 km przy 8:00 na milę').pokazane.czas,'24:51')                      // 5 × 298,258 = 1491,3
  const m=z('1 mila i 200 m przy 5:00/km')
  assert.equal(m.metry,MILA+200)
  assert.equal(m.pokazane.czas,'9:03')                                                  // 1,809344 × 300 = 542,8
  assert.equal(m.pokazane.dystans,'1 mila (1,609 km) i 200 m, razem 1,809 km')
  assert.equal(z('2 km 500 m w tempie 4:00/km').pokazane.czas,'10:00')
  assert.equal(z('1,5 mili przy 5:00/km').pokazane.dystans,'1,5 mili (2,414 km)')
  assert.equal(z('5 mil przy 5:00/km').pokazane.dystans,'5 mil (8,047 km)')
})
test('XVII-04: błędne dopowiedzenie „A w tempie 4:75?” wymaga doprecyzowania i nie zmienia poprzedniego odcinka',()=>{
  const a=z('800 m przy 4:30/km')
  assert.equal(a.zdanie,'800 m w tempie 4:30/km to 3:36.')
  const przed=structuredClone(a.watek)
  for(const t of ['A w tempie 4:75?','a 4:75','4.75','nie, 4:99','a przy 4:75/km?','a w tempie 8:75 na milę?']){
    const b=z(t,a.watek)
    assert.equal(b.stan,'dopytaj',t)
    assert.equal(b.co,'tempo',t)
    assert.deepEqual(b.watek,przed,t+': wątek bez zmian')
    assert.equal(b.sekundy,undefined,t+': żadnej liczby wyniku')
    assert.doesNotMatch(b.zdanie,/5:15/,t)
  }
  // Po doprecyzowaniu liczy na tym samym dystansie; kolejne dopowiedzenia zmieniają tylko to, o czym mówią.
  const b=z('A w tempie 4:75?',a.watek),c=z('4:45',b.watek)
  assert.equal(c.zdanie,'800 m w tempie 4:45/km to 3:48.')
  assert.equal(z('a 8:00 na milę?',c.watek).zdanie,'800 m w tempie 8:00/milę (4:58/km) to 3:59.')
  assert.equal(z('a 1200 m?',c.watek).zdanie,'1,2 km w tempie 4:45/km to 5:42.')
  assert.equal(z('a 2 mile?',z('a 8:00 na milę?',c.watek).watek).pokazane.czas,'16:00')
  // Bez poprzedniego odcinka samo błędne tempo też jest pytaniem, a poprawne samo tempo nie jest odcinkiem.
  assert.equal(z('w tempie 4:75').stan,'dopytaj')
  assert.equal(z('w tempie 4:30'),null)
})
test('XVII-05: 1,05 km, 1,609 km, półmaraton i maraton są pokazane dokładnie, a czas wynika z tego, co pokazane',()=>{
  assert.deepEqual([1050,1609,1000,999,400,21097,POLMARATON,MARATON,10000,1234.5].map(dystansSlowem),['1,05 km','1,609 km','1 km','999 m','400 m','21,097 km','półmaraton (21,0975 km)','maraton (42,195 km)','10 km','1,2345 km'])
  assert.equal(z('1,05 km w tempie 5:00/km').zdanie,'1,05 km w tempie 5:00/km to 5:15.')
  assert.equal(z('1,609 km w tempie 5:00/km').zdanie,'1,609 km w tempie 5:00/km to 8:03.')
  assert.equal(z('półmaraton w tempie 5:00/km').zdanie,'półmaraton (21,0975 km) w tempie 5:00/km to 1:45:29.')   // 21,0975 × 300 = 6329,25
  assert.equal(z('maraton przy 4:16/km').zdanie,'maraton (42,195 km) w tempie 4:16/km to 3:00:02.')              // 42,195 × 256 = 10801,9
  // Spójność: dystans i tempo w kilometrach przeczytane z gotowego zdania dają ten sam czas co w zdaniu.
  for(const t of ['1,05 km w tempie 5:00/km','1,609 km przy 4:37/km','2,345 km w tempie 6:01/km','półmaraton w tempie 4:44/km','maraton przy 5:41/km','999 m przy 3:59/km','10,001 km w tempie 4:00/km']){
    const o=z(t),km=/\(?(\d+(?:,\d+)?) km/.exec(o.pokazane.dystans),m=km?Number(km[1].replace(',','.'))*1000:Number(/(\d+) m/.exec(o.pokazane.dystans)[1]),[mi,s]=o.pokazane.tempo.split('/')[0].split(':').map(Number)
    assert.equal(czasSlowem(m*(mi*60+s)/1000),o.pokazane.czas,t)
  }
})
test('prędkość: km/h, mph, m/s i bieżnia',()=>{
  assert.equal(z('5 km przy 12 km/h').zdanie,'5 km w tempie 12 km/h (5:00/km) to 25:00.')
  assert.equal(z('5 km przy 12 kilometrów na godzinę').pokazane.czas,'25:00')
  assert.equal(z('10 km przy 13,5 km/h').pokazane.czas,'44:27')                           // 10 / 13,5 h = 2666,7 s
  assert.equal(z('5 km przy 7,5 mph').zdanie,'5 km w tempie 7,5 mph (4:58/km) to 24:51.') // 5000 / (7,5 × 1609,344) h = 1491,3 s
  assert.equal(z('1 mila przy 6 mph').pokazane.czas,'10:00')
  assert.equal(z('400 m przy 4 m/s').pokazane.czas,'1:40')
  assert.equal(z('5 km na bieżni przy 12 km/h').pokazane.czas,'25:00')
  assert.equal(z('na bieżni 3 mile przy 6 mph').pokazane.czas,'30:00')
  // Bieżnia bez jednostki prędkości: 12 km/h i 12 mph to 5:00/km i 3:06/km. Pytanie, nie zgadywanie.
  for(const t of ['bieżnia ustawiona na 12, ile zajmie 5 km','5 km na bieżni 12','prędkość 10 na 3 km']){
    const o=z(t)
    assert.equal(o?.stan,'dopytaj',t)
    assert.equal(o.co,'jednostka prędkości',t)
  }
})
test('tempo na 100 m i na okrążenie, dystans w okrążeniach',()=>{
  assert.equal(z('1500 m w tempie 0:30 na 100 m').zdanie,'1,5 km w tempie 0:30/100 m (5:00/km) to 7:30.')
  assert.equal(z('800 m w tempie 20 s na 100 m').pokazane.czas,'2:40')
  assert.equal(z('400 m w tempie 0:18 na setkę').pokazane.czas,'1:12')
  assert.equal(z('2 km przy 1:36 na okrążenie').zdanie,'2 km w tempie 1:36 na okrążenie 400 m (4:00/km) to 8:00.')
  assert.equal(z('3 okrążenia w tempie 4:00/km').zdanie,'3 okrążenia po 400 m (1,2 km) w tempie 4:00/km to 4:48.')
  assert.equal(z('okrążenie stadionu przy 4:30/km').pokazane.czas,'1:48')
  assert.equal(z('5 okrążeń po 200 m w tempie 4:00/km').zdanie,'5 okrążeń po 200 m (1 km) w tempie 4:00/km to 4:00.')
  assert.equal(z('12,5 okrążenia przy 4:00/km').pokazane.czas,'20:00')
  assert.equal(z('4 kółka przy 1:30 na okrążenie').pokazane.czas,'6:00')
})
test('błędne jednostki i liczby poza zakresem kończą się pytaniem, nigdy wynikiem',()=>{
  const P=[['400 jardów przy 5:00/km','jednostka dystansu'],['3000 stóp w tempie 5:00/km','jednostka dystansu'],['5 kg przy 5:00/km','jednostka dystansu'],
    ['5 km przy 8:00 na godzinę','jednostka tempa'],['5 km przy 4:30 na metr','jednostka tempa'],['5 km przy 12 km/min','jednostka tempa'],['5 km przy 10 węzłów','jednostka tempa'],
    ['400 m przy 4:75/km','tempo'],['400 m przy 4:60 na milę','tempo'],
    ['10 km przy 40 km/h','zakres tempa'],['10 km przy 2 km/h','zakres tempa'],['400 m przy 1:30/km','zakres tempa'],['5 km przy 35:00 na milę','zakres tempa'],['400 m przy 0:05 na 100 m','zakres tempa'],
    ['400 kilometrów w tempie 4:30/km','zakres dystansu'],['300 mil przy 5:00/km','zakres dystansu'],
    ['3 mile, ile zajmie','brak tempa'],['przebiegnij 400 m','brak tempa']]
  for(const [t,co] of P){
    const o=z(t)
    assert.equal(o?.stan,'dopytaj',t)
    assert.equal(o.co,co,t)
    assert.equal(o.sekundy,undefined,t)
    assert.equal(o.watek,null,t)
  }
  // Wolny marsz mieści się w zakresie: 25:00 na milę to 15:32/km.
  assert.equal(z('5 km przy 25:00 na milę').pokazane.tempo,'25:00/milę (15:32/km)')
})
test('pytania o własny bieg, plan i rekord nie są odcinkiem do policzenia',()=>{
  for(const t of ['wczoraj przebiegłem 5 km','jaki mam rekord na 10 km','zaplanuj 3 mile na jutro','ile to jest 400 m','dzień dobry'])assert.equal(z(t),null,t)
})
test('liczy wyłącznie port: podmieniony port zmienia wynik, a port bez liczby daje pytanie',()=>{
  const wolania=[],port=Object.fromEntries(Object.entries(portWzorcowy).map(([k,f])=>[k,typeof f==='function'?a=>{wolania.push(k);return f(a)}:f]))
  odcinek('400 m przy 8:00 na milę',{port})
  assert.deepEqual(wolania,['tempoNaKm','czasOdcinka'])
  wolania.length=0
  odcinek('5 km przy 12 km/h',{port})
  assert.deepEqual(wolania,['tempoOdcinka','czasOdcinka'])
  assert.equal(odcinek('400 m przy 5:00/km',{port:{...portWzorcowy,czasOdcinka:()=>null}}).stan,'dopytaj')
  assert.equal(odcinek('400 m przy 5:00/km',{port:{...portWzorcowy,zrodlo:'one-rachunek'}}).zrodlo,'one-rachunek')
})
test('wejście dla wątku: bierze tylko to, czego dotychczasowy czytnik nie zna, i nie rusza liczb przy pytaniu zwrotnym',()=>{
  // Metry i kilometry z tempem na kilometr zostają przy dotychczasowym czytniku (także dyktowane i dopowiedzenia).
  for(const t of ['400 m przy 4:30/km','a przy 5:00?','nie, 600 metrow','5 km w 25 minut to jakie tempo?','jakie tempo na maraton','przebiegnij 400 metrow','4:30'])assert.equal(odcinekObcy(t,null),undefined,t)
  const stary={co:'odcinek',dzien:null,dystans:null,metry:800,tempo:270}
  assert.equal(odcinekObcy('a przy 5:00?',stary),undefined)
  assert.equal(odcinekObcy('a 1200 metrow?',stary),undefined)
  // XVII-04 na wątku dotychczasowego czytnika: metry i tempo zostają, dochodzi pytanie.
  const zle=odcinekObcy('a w tempie 4:75?',stary)
  assert.deepEqual([zle.co,zle.metry,zle.tempo,zle.jednostki.stan,zle.jednostki.co],['odcinek',800,270,'dopytaj','tempo'])
  assert.equal(odcinekObcy('4:45',zle),undefined,'poprawne dopowiedzenie wraca do dotychczasowego czytnika, który ma metry i tempo')
  // XVII-03: mile.
  const mila=odcinekObcy('400 m przy 8:00 na mile',null)
  assert.deepEqual([mila.co,mila.metry,Math.round(mila.tempo),mila.jednostki.pokazane.czas],['odcinek',400,298,'1:59'])
  assert.equal(odcinekObcy('a 2 mile?',mila).jednostki.pokazane.czas,'16:00')
  assert.equal(odcinekObcy('polmaraton w tempie 5:00/km',null).jednostki.pokazane.czas,'1:45:29')
  // Pytanie zwrotne bez poprzedniego odcinka niesie samo pytanie, bez liczb.
  const jardy=odcinekObcy('400 jardow przy 5:00/km',null)
  assert.deepEqual([jardy.metry,jardy.tempo,jardy.jednostki.co],[null,null,'jednostka dystansu'])
  // Długie zdanie o czymś innym nie dziedziczy poprzedniego odcinka.
  assert.equal(odcinekObcy('wczoraj przebieglem 3 mile i bylo mi ciezko pod koniec',mila),undefined)
})
const p=t=>przeliczenie(t)
test('tempo z dystansu i czasu: dokładny dystans, mile, nieprawidłowe minuty i sekundy',()=>{
  // 10 km w 46:40 = 2800 s / 10 km = 280 s/km = 4:40/km. Okrągłe kilometry z poprawnym czasem zostają przy dotychczasowej regule One.
  assert.equal(p('10 km w 46:40 to jakie tempo?'),null)
  assert.equal(p('5 km w 25 minut to jakie tempo?'),null)
  assert.equal(p('4257 m w 21:17 to jakie tempo?').zdanie,'21:17 na 4,257 km to 5:00/km, czyli 12 km/h.')                 // 1277 s / 4,257 km = 299,98
  assert.equal(p('10,05 km w 46:54 to jakie tempo?').pokazane.tempo,'4:40/km')                                         // 2814 / 10,05 = 280,0
  assert.equal(p('5 mil w 40:00 to jakie tempo?').zdanie,'40:00 na 5 mil (8,047 km) to 8:00/milę, czyli 4:58/km (12,1 km/h).')
  assert.equal(p('półmaraton w 1:45:00 to jakie tempo?').zdanie,'1:45:00 na półmaraton (21,0975 km) to 4:59/km, czyli 12,1 km/h.')
  assert.equal(p('okrążenie 400 m w 1:30 to jakie tempo?').pokazane.tempo,'3:45/km')
  assert.equal(p('46:40 na 10,5 km, ile to min/km?'),null)                                                            // 10,5 km mieści się w jednym miejscu po przecinku: zostaje przy regule One
  assert.equal(p('46:40 na 10,55 km, ile to min/km?').pokazane.tempo,'4:25/km')                                        // 2800 / 10,55 = 265,4
  for(const [t,zapis] of [['400 m w 1:75 to jakie tempo?','1:75'],['10 km w 46:75 to jakie tempo?','46:75'],['maraton w 3:75:00 to jakie tempo?','3:75:00'],['maraton w 3:10:61, jakie tempo','3:10:61']]){
    const o=p(t)
    assert.deepEqual([o.stan,o.co,o.zapis],['dopytaj','czas',zapis],t)
    assert.equal(o.tempoS,undefined,t)
    assert.doesNotMatch(o.zdanie,/\/km/,t)
  }
  // „1:75 na 400 m” da się czytać jako czas odcinka albo tempo na okrążenie; w obu odczytaniach to pytanie, nie liczba.
  assert.deepEqual((o=>[o.stan,o.zapis,o.tempoS])(p('1:75 na 400 m, ile to min/km?')),['dopytaj','1:75',undefined])
  // Tempo podane słowem „w tempie” to odcinek, a nie tempo z czasu.
  for(const t of ['10 km w tempie 5:30 to ile?','ile zajmie 5 mil w tempie 5:00/km?','400 m przy 4:30/km'])assert.equal(p(t),null,t)
})
test('czas słowami niesie sekundy: 10 km w 46 minut i 40 sekund to 4:40/km, tak samo jak 46:40',()=>{
  // Wydanie 1.4.4 i dostawa 7b8c3dae czytały „46 minut i 40 sekund” jako 46:00 (4:36/km). 2800 s / 10 km = 280 s/km = 4:40/km.
  const ZDANIE='46:40 na 10 km to 4:40/km, czyli 12,9 km/h.'
  for(const t of ['10 km w 46 minut i 40 sekund to jakie tempo?','10 km w 46 minut 40 sekund, jakie to tempo?','10 km w 46 min 40 s to jakie tempo?','10 km w 46 min i 40 sek, ile to min/km?','46 minut i 40 sekund na 10 km, jakie tempo?',
    'Jakie tempo na 10 km w 46 minut i 40 sekund?','dycha w 46 minut i 40 sekund to jakie tempo?','10 km w 46\'40" jakie tempo?','Przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo?','Mam 10 km w 46 minut i 40 sekund. Jakie to tempo?']){
    const o=p(t)
    assert.deepEqual([o?.stan,o?.sekundy,o?.tempoS,o?.zdanie],['policzone',2800,280,ZDANIE],t)
  }
  // Zapis z dwukropkiem i pełne minuty liczy dotychczasowa reguła One (4:40/km i 4:36/km), więc moduł ich nie przejmuje.
  for(const t of ['10 km w 46:40 to jakie tempo?','10 km w 0:46:40 to jakie tempo?','dycha w 46:40 to jakie tempo?','10 km w 46 minut to jakie tempo?'])assert.equal(p(t),null,t)
  assert.equal(p('półmaraton w 1 godzinę 45 minut i 30 sekund to jakie tempo?').zdanie,'1:45:30 na półmaraton (21,0975 km) to 5:00/km, czyli 12 km/h.')   // 6330 / 21,0975 = 300,04
  assert.equal(p('5 km w 24 minuty i 5 sekund to jakie tempo?').zdanie,'24:05 na 5 km to 4:49/km, czyli 12,5 km/h.')                                 // 1445 / 5 = 289
  assert.equal(p('maraton w 3 h 29 min to jakie tempo?').pokazane.tempo,'4:57/km')                                                                  // 12540 / 42,195 = 297,2
  assert.deepEqual((o=>[o.stan,o.co])(p('10 km w 46 minut i 75 sekund to jakie tempo?')),['dopytaj','czas'])
  // „46.40” i „46,40”: 46 min 40 s czy 46,4 min. Pytanie zamiast liczby.
  for(const t of ['10 km w 46.40 to jakie tempo?','10 km w 46,40 to jakie tempo?'])assert.deepEqual((o=>[o.stan,o.co,o.tempoS])(p(t)),['dopytaj','zapis czasu',undefined],t)
  // Słowo o dzienniku oddaje pytanie regułom One, nawet gdy liczby stoją w zdaniu.
  for(const t of ['wczoraj przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo?','mój rekord to 10 km w 46 minut i 40 sekund, jakie to tempo?'])assert.equal(p(t),null,t)
})
test('przeliczenia mil, kilometrów i prędkości: bez wątku i bez danych osoby',()=>{
  assert.equal(p('ile kilometrów to 5 mil?').zdanie,'5 mil to 8,047 km.')              // 5 × 1,609344 = 8,04672
  assert.equal(p('5 mil to ile?').zdanie,'5 mil to 8,047 km.')
  assert.equal(p('1 mila to ile km').zdanie,'1 mila to 1,609 km.')
  assert.equal(p('10 km to ile mil?').zdanie,'10 km to 6,214 mili.')                   // 10000 / 1609,344 = 6,2137
  assert.equal(p('4257 m to ile mil?').zdanie,'4,257 km to 2,645 mili.')               // 4257 / 1609,344 = 2,6452
  assert.equal(p('12 okrążeń to ile km?').zdanie,'12 okrążeń po 400 m to 4,8 km.')
  assert.equal(p('12 km/h to jakie tempo?').zdanie,'12 km/h to 5:00/km; w milach: 8:03/milę, czyli 7,5 mph.')
  assert.equal(p('5:00/km ile to km/h?').zdanie,'5:00/km to 12 km/h; w milach: 8:03/milę, czyli 7,5 mph.')
  assert.equal(p('8:00 na milę to ile na kilometr?').zdanie,'8:00/milę to 4:58/km, czyli 12,1 km/h; w milach: 7,5 mph.')
  assert.equal(p('5:00/km to ile na milę?').zdanie,'5:00/km to 12 km/h; w milach: 8:03/milę, czyli 7,5 mph.')
  assert.equal(p('7,5 mph ile to km/h?').zdanie,'7,5 mph to 4:58/km, czyli 12,1 km/h; w milach: 8:00/milę.')
  assert.equal(p('10 mph to jakie tempo na kilometr?').zdanie,'10 mph to 3:44/km, czyli 16,1 km/h; w milach: 6:00/milę.')   // 3600 / 16,09344 = 223,7
  assert.equal(p('1:36 na okrążenie to jakie tempo?').zdanie,'1:36 na okrążenie 400 m to 4:00/km, czyli 15 km/h; w milach: 6:26/milę, czyli 9,3 mph.')
  assert.equal(p('4:75/km ile to km/h?').co,'tempo')
  assert.equal(p('40 km/h to jakie tempo?').co,'zakres tempa')
  assert.equal(p('400 jardów to ile metrów?').co,'jednostka dystansu')
  // Pytania o własne biegi i dopowiedzenia do odcinka nie są przeliczeniem.
  for(const t of ['wczoraj 5 mil to ile km','ile mil przebiegłem w ostatnim tygodniu','a 8:00 na milę?','a 2 mile?','4:30','jaki mam rekord na 5 mil'])assert.equal(p(t),null,t)
  // Zdania, w których dystans tylko pada, nie są pytaniem o przeliczenie (pierwsze to zdanie z testu języka w wydaniu, które złapała wcześniejsza wersja tej reguły).
  for(const t of ['Opowiedz mi coś o maratonie w Bostonie w latach siedemdziesiątych i o tym kto tam wygrał','powiedz mi coś o maratonie','ile osób biegnie maraton','daj mi plan na półmaraton','ile mam czasu do maratonu','czy 5 mil to dużo','przygotuj mi 12 okrążeń'])assert.equal(p(t),null,t)
  // Wynik nie zależy od wątku: przeliczenie nie przyjmuje poprzedniego odcinka ani treningu.
  assert.equal(przeliczenie.length,1)
  assert.equal(odcinekObcy('ile kilometrów to 5 mil?',{co:'odcinek',dzien:null,dystans:null,metry:800,tempo:270}),undefined,'przeliczenie nie zmienia wątku')
})
test('trening z niepełnym pomiarem: tempo całkowite i w ruchu osobno, brak z powodem, nigdy zgadywanie',()=>{
  const T=w=>tempoTreningu(w)
  assert.deepEqual((({stan,tempoCalkowite,tempoWRuchu,postoj,braki})=>[stan,tempoCalkowite,tempoWRuchu,postoj,braki])(T({metry:10000,czas:3000,ruch:2940})),['pełny',300,294,60,[]])
  assert.equal(T({metry:10000,czas:3000,ruch:2940}).zdanie,'10 km w 50:00: tempo całkowite 5:00/km, w ruchu 4:54/km, postoje 1:00.')
  assert.equal(T({metry:10000,czas:3000,ruch:3000}).zdanie,'10 km w 50:00: tempo całkowite 5:00/km, w ruchu 5:00/km, bez postojów.')
  // Brak czasu w ruchu: null, zero i brak pola znaczą to samo. Tempo w ruchu i postoje to null, nie zero i nie kopia tempa całkowitego.
  for(const ruch of [undefined,null,0]){
    const o=T({metry:10000,czas:3000,ruch})
    assert.deepEqual([o.stan,o.tempoCalkowite,o.tempoWRuchu,o.postoj,o.braki],['niepełny',300,null,null,['brak czasu w ruchu']],String(ruch))
  }
  assert.deepEqual(T({metry:10000,czas:3000,ruch:3100}).braki,['czas w ruchu dłuższy od całego'])
  assert.equal(T({metry:10000,czas:3000,ruch:3100}).tempoWRuchu,null)
  // Bez dystansu nie ma żadnego tempa, ale postój da się policzyć.
  assert.deepEqual((({stan,tempoCalkowite,tempoWRuchu,postoj,braki})=>[stan,tempoCalkowite,tempoWRuchu,postoj,braki])(T({metry:0,czas:1800,ruch:1700})),['brak',null,null,100,['brak dystansu']])
  // Bez czasu całkowitego zostaje tempo w ruchu: 1277 s na 4,257 km.
  const b=T({metry:4257,czas:null,ruch:1277})
  assert.deepEqual([b.stan,b.tempoCalkowite,Math.round(b.tempoWRuchu),b.postoj,b.braki],['niepełny',null,300,null,['brak czasu']])
  assert.equal(b.zdanie,'4,257 km, 21:17 w ruchu: tempo w ruchu 5:00/km. Trening nie ma czasu.')
  // Tekst, NaN, wartości ujemne i ponad granicę są odrzucone i nazwane.
  for(const [w,brak] of [[{metry:'5000',czas:1500,ruch:1400},'dystans odrzucony'],[{metry:NaN,czas:1500,ruch:1400},'dystans odrzucony'],[{metry:-5,czas:1500,ruch:1400},'dystans odrzucony'],[{metry:2e7,czas:1500,ruch:1400},'dystans odrzucony'],
    [{metry:5000,czas:'25:00',ruch:1400},'czas odrzucony'],[{metry:5000,czas:Infinity,ruch:1400},'czas odrzucony'],[{metry:5000,czas:1500,ruch:-1},'czas w ruchu odrzucony'],[{metry:5000,czas:1500,ruch:'1400'},'czas w ruchu odrzucony']]){
    const o=T(w)
    assert.ok(o.braki.includes(brak),JSON.stringify(w)+' → '+o.braki)
    assert.ok([o.tempoCalkowite,o.tempoWRuchu].every(x=>x===null||Number.isFinite(x)),JSON.stringify(w))
  }
  assert.deepEqual([T({}).stan,T(null).stan,T({}).zdanie.startsWith('Tempa nie policzę.')],['brak','brak',true])
})
test('kontrakt wymienia jednostki, powody pytań i zaokrąglenia',()=>{
  const k=kontraktJednostek()
  assert.equal(k.kontrakt,'biegamy-jednostki-odcinka-v1')
  assert.deepEqual(k.port.funkcje,['czasOdcinka','tempoOdcinka','dystans','tempoNaKm'])
  assert.deepEqual(k.dopytaj,['tempo','jednostka tempa','jednostka prędkości','jednostka dystansu','zakres tempa','zakres dystansu','brak tempa','czas','zapis czasu','sekundy bez jednostki','brak dystansu'])
  assert.deepEqual(Object.keys(k.funkcje),['odcinek','przeliczenie','tempoTreningu','odcinekObcy'])
  assert.deepEqual(k.stale,{MILA:1609.344,OKRAZENIE:400,POLMARATON:21097.5,MARATON:42195})
})
test('1.4.6: sekundy nie giną, liczebniki słowami stają się cyframi, dwa odcinki dają dwa wyniki',()=>{
  const z=t=>przeliczenie(t)?.zdanie??null
  // 3630 s ÷ 10 km = 363 s/km = 6:03/km (ESC-01). 12 s ÷ 0,1 km = 120 s/km. 3600 s ÷ 10 km = 6:00/km. 5400 s ÷ 10 km = 9:00/km.
  assert.equal(z('10 km w 1 godzinę i 30 sekund to jakie tempo?'),'1:00:30 na 10 km to 6:03/km, czyli 9,9 km/h.')
  assert.equal(z('100 m w 12 sekund to jakie tempo?'),'0:12 na 100 m to 2:00/km, czyli 30 km/h.')
  assert.equal(z('10 km w godzinę to jakie tempo?'),'1:00:00 na 10 km to 6:00/km, czyli 10 km/h.')
  assert.equal(z('10 km w półtorej godziny to jakie tempo?'),'1:30:00 na 10 km to 9:00/km, czyli 6,7 km/h.')
  assert.equal(z('10 kilometrów w czterdzieści sześć minut i czterdzieści sekund to jakie tempo?'),'46:40 na 10 km to 4:40/km, czyli 12,9 km/h.')
  assert.equal(z('maraton w trzy godziny dwadzieścia dziewięć minut pięćdziesiąt dziewięć sekund, jakie tempo?'),'3:29:59 na maraton (42,195 km) to 4:59/km, czyli 12,1 km/h.')
  // „46 minut 40”: nikt nie powiedział, że 40 to sekundy (ESC-02). Pytanie zamiast 4:36/km.
  const p=przeliczenie('10 km w 46 minut 40 to jakie tempo?')
  assert.deepEqual([p.stan,p.co,/4:36|4:40/.test(p.zdanie)],['dopytaj','sekundy bez jednostki',false])
  assert.equal(przeliczenie('10 km w 46 minut 40 sekund to jakie tempo?').tempoS,280)
  // Sprint do 400 m: 11 s na 100 m to 110 s na kilometr. Na dłuższym odcinku takie tempo to pomyłka.
  assert.equal(przeliczenie('100 m w 11 sekund to jakie tempo?',{samodzielnie:true}).tempoS,110)
  assert.equal(przeliczenie('10 km w 15 minut to jakie tempo?',{samodzielnie:true}).co,'zakres tempa')
  // Dwa odcinki (LICZ-02): 0,4 × 270 = 108 s i 0,8 × 300 = 240 s, razem 348 s.
  const d=przeliczenie('400 m po 4:30 i 800 m po 5:00')
  assert.deepEqual([d.rodzaj,d.odcinki.map(o=>o.sekundy),d.sekundy,d.zdanie],['dwa odcinki',[108,240],348,'400 m w tempie 4:30/km to 1:48; 800 m w tempie 5:00/km to 4:00. Razem 5:48 biegu, bez przerwy między odcinkami.'])
  assert.equal(przeliczenie('ile zajmie 400 m po 4:30/km i 1 mila po 8:00/mi?').odcinki[1].sekundy,480)
  // Zdania, w których „i” nie łączy dwóch odcinków, zostają po staremu.
  for(const t of ['Opowiedz mi coś o maratonie w Bostonie i o tym jednym biegu','5 km przy 8:00 na godzinę','12 km na godzinę to jakie tempo?','rozgrzewka i 5 km po 5:00'])assert.notEqual(przeliczenie(t)?.rodzaj,'dwa odcinki',t)
  assert.equal(odcinek('dwa kilometry po pięć trzydzieści, ile to?').zdanie,'2 km w tempie 5:30/km to 11:00.')
  // Dystans z czasu i tempa: 210 s ÷ 240 s/km = 0,875 km. 2700 s ÷ 330 s/km = 8,1818 km.
  assert.equal(z('ile metrów przebiegnę w 3 minuty 30 sekund po 4:00/km?'),'3:30 w tempie 4:00/km to 875 m.')
  assert.equal(przeliczenie('jaki dystans zrobię w 45 minut po 5:30/km?').metry.toFixed(1),'8181.8')
})
