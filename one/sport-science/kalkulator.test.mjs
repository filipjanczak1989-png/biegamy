// Próby kalkulatora sportowego Wiesława. Oczekiwane liczby są policzone ręcznie i stoją w komentarzach; tam, gdzie wynik musi być zgodny z silnikiem One,
// próba porównuje kalkulator z tym silnikiem wprost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wywolaj,FUNKCJE,STANY,narzedzia,kontraktKalkulatora,KONTRAKT_KALKULATORA,dopowiedz,KONTRAKT_WATKU} from './kalkulator.mjs'
import {miedzyczasy} from '../wyscig.mjs'
import {prognozy} from './wydolnosc.mjs'
import {podsumowanie} from './statystyki.mjs'
import {aktywne} from './dziennik.mjs'
import {zawodnik,ZAWODNICY} from './dane-probne.mjs'
const km=n=>({wartosc:n,jednostka:'km'}),m=n=>({wartosc:n,jednostka:'m'}),mi=n=>({wartosc:n,jednostka:'mi'}),Z=zapis=>({zapis}),T=(zapis,jednostka='min/km')=>({zapis,jednostka})
const L=(w,nazwa)=>w.liczby.find(x=>x.nazwa===nazwa),zapisy=w=>Object.fromEntries(w.liczby.map(x=>[x.nazwa,x.zapis]))
const dane=k=>{const z=zawodnik(k);return {zapisy:z.zapisy,jednostki:z.jednostki,treningi:z.treningi,dzis:z.dzis}}

test('10 km w 46 minut i 40 sekund: każda postać czasu daje 4:40/km, a 46 minut daje 4:36/km',()=>{
  // 2800 s ÷ 10 km = 280 s/km = 4:40/km; 36000 ÷ 2800 = 12,857 km/h; 280 × 1,609344 = 450,6 s = 7:31 na milę.
  for(const czas of [Z('46:40'),Z('0:46:40'),{minuty:46,sekundy:40},{godziny:0,minuty:46,sekundy:40},{sekundy:2800}]){
    const w=wywolaj('tempo',{dystans:km(10),czas})
    assert.equal(w.stan,'policzone',JSON.stringify(czas))
    assert.deepEqual([L(w,'tempo').wartosc,L(w,'tempo').jednostka,L(w,'tempo').zapis,L(w,'prędkość').zapis,L(w,'tempo na milę').zapis],[280,'s/km','4:40/km','12,9 km/h','7:31/milę'],JSON.stringify(czas))
    assert.equal(w.wejscie.czas.zapis,'46:40')
  }
  // Sekundy, których model nie przekazał, nie wracają: 46 minut to 2760 s i 4:36/km. Dlatego czas słowami idzie w częściach, a nie jako sama liczba minut.
  assert.equal(L(wywolaj('tempo',{dystans:km(10),czas:{minuty:46}}),'tempo').zapis,'4:36/km')
  assert.equal(L(wywolaj('tempo',{dystans:{wartosc:10000,jednostka:'m'},czas:Z('46:40')}),'tempo').wartosc,280)
})
test('wejście, którego nie da się przeczytać jednoznacznie, kończy się pytaniem i nie niesie żadnej liczby',()=>{
  const P=[['tempo',{dystans:km(10),czas:Z('46:75')},'czas'],['tempo',{dystans:km(10),czas:Z('46.40')},'zapis czasu'],['tempo',{dystans:km(10),czas:Z('46,40')},'zapis czasu'],['tempo',{dystans:km(10),czas:{minuty:46,sekundy:75}},'czas'],
    ['tempo',{dystans:km(10),czas:{godziny:1,minuty:75}},'czas'],['tempo',{dystans:{wartosc:10},czas:Z('46:40')},'jednostka dystansu'],['tempo',{dystans:{wartosc:400,jednostka:'jardy'},czas:Z('1:30')},'jednostka dystansu'],
    ['tempo',{dystans:km(400),czas:Z('1:30:00')},'zakres dystansu'],['tempo',{dystans:m(100),czas:Z('1:30:00')},'zakres tempa'],['tempo',{dystans:km(10)},'brak pola'],
    ['czas',{dystans:m(400),tempo:{zapis:'8:00'}},'jednostka tempa'],['czas',{dystans:m(400),tempo:T('4:75')},'tempo'],['czas',{dystans:m(400),tempo:T('8:00','min/h')},'jednostka tempa'],['czas',{dystans:m(400),tempo:{wartosc:12}},'jednostka prędkości'],
    ['czas',{dystans:km(10),tempo:{wartosc:40,jednostka:'km/h'}},'zakres tempa'],['czas',{dystans:km(10),tempo:T('35:00','min/mi')},'zakres tempa']]
  for(const [f,a,co] of P){
    const w=wywolaj(f,a)
    assert.deepEqual([w.stan,w.pytanie?.co,w.liczby.length],['dopytaj',co,0],f+' '+JSON.stringify(a))
  }
})
test('czas, dystans i przeliczenia: mile, prędkości, tempo na 100 m i na okrążenie',()=>{
  // 400 m przy 8:00 na milę: 480 ÷ 1,609344 = 298,26 s/km; × 0,4 = 119,3 s = 1:59.
  const a=wywolaj('czas',{dystans:m(400),tempo:T('8:00','min/mi')})
  assert.deepEqual([L(a,'czas').zapis,L(a,'tempo').zapis,Math.round(L(a,'czas').wartosc*10)/10,L(a,'czas').niepewnosc.stan],['1:59','4:58/km',119.3,'zaokrąglenie'])
  assert.equal(L(wywolaj('czas',{dystans:mi(5),tempo:T('5:00')}),'czas').zapis,'40:14')                                        // 8046,72 m × 0,3 = 2414,0 s
  assert.equal(L(wywolaj('czas',{dystans:km(5),tempo:{wartosc:12,jednostka:'km/h'}}),'czas').zapis,'25:00')
  assert.equal(L(wywolaj('czas',{dystans:mi(3),tempo:{wartosc:6,jednostka:'mph'}}),'czas').zapis,'30:00')
  assert.equal(L(wywolaj('czas',{dystans:m(1500),tempo:T('0:30','min/100m')}),'czas').zapis,'7:30')
  assert.equal(L(wywolaj('czas',{dystans:km(2),tempo:T('1:36','min/okrazenie')}),'czas').zapis,'8:00')
  assert.equal(L(wywolaj('czas',{dystans:{wartosc:5,jednostka:'okrazenie',okrazenie:200},tempo:T('4:00')}),'czas').zapis,'4:00')
  assert.equal(L(wywolaj('czas',{dystans:{nazwa:'maraton'},tempo:T('4:16')}),'czas').zapis,'3:00:02')                          // 42,195 × 256 = 10801,9 s
  assert.equal(L(wywolaj('czas',{dystans:m(4257),tempo:T('5:00')}),'czas').zapis,'21:17')                                      // 4,257 × 300 = 1277,1 s
  // 45 minut po 5:30/km: 2700 ÷ 330 = 8,1818 km.
  const d=wywolaj('dystans',{czas:{minuty:45},tempo:T('5:30')})
  assert.deepEqual([L(d,'dystans').zapis,L(d,'dystans').jednostka,L(d,'dystans w milach').zapis],['8,182 km','m','5,084 mi'])
  assert.deepEqual(zapisy(wywolaj('przelicz',{dystans:mi(5)})),{dystans:'8,047 km','dystans w milach':'5 mi','okrążenia 400 m':'20,12'})
  assert.deepEqual(zapisy(wywolaj('przelicz',{dystans:m(4257)})),{dystans:'4,257 km','dystans w milach':'2,645 mi','okrążenia 400 m':'10,64'})
  assert.deepEqual(zapisy(wywolaj('przelicz',{tempo:{wartosc:12,jednostka:'km/h'}})),{tempo:'5:00/km','tempo na milę':'8:03/milę','prędkość':'12 km/h','prędkość w milach':'7,5 mph','czas okrążenia 400 m':'2:00','prędkość w metrach na sekundę':'3,33 m/s'})
  assert.equal(L(wywolaj('przelicz',{tempo:T('8:00','min/mi')}),'tempo').zapis,'4:58/km')
  assert.equal(wywolaj('przelicz',{dystans:mi(5),tempo:T('5:00')}).stan,'błąd wywołania')
})
test('międzyczasy i okrążenia: równe tempo zgodne z wyscig.mjs, ostatni niepełny odcinek, strategia z One',()=>{
  const w=wywolaj('miedzyczasy',{dystans:km(10),czas:Z('46:40')})
  assert.deepEqual([w.tabela.length,w.tabela.every(x=>x.sekundy===280),w.tabela.at(-1).narastajaco,w.tabela[4].zapis.narastajaco,L(w,'tempo średnie').zapis],[10,true,2800,'23:20','4:40/km'])
  // Ten sam plan policzony przez One.
  const one=miedzyczasy({metry:10000,cel:2800,krok:1000}).odcinki
  assert.deepEqual(w.tabela.map(x=>[x.doM,Math.round(x.narastajaco*1000)]),one.map(x=>[x.do,Math.round(x.narastajaco*1000)]))
  // Półmaraton w 1:45:30 co 5 km: tempo 6330 ÷ 21,0975 = 300,04 s/km; cztery pełne piątki i 1097,5 m.
  const h=wywolaj('miedzyczasy',{dystans:{nazwa:'półmaraton'},czas:Z('1:45:30'),co:km(5)})
  assert.deepEqual([h.tabela.length,L(h,'ostatni odcinek').zapis,h.tabela[0].zapis.narastajaco,h.tabela.at(-1).zapis.narastajaco,L(h,'tempo średnie').zapis],[5,'1,0975 km','25:00','1:45:30','5:00/km'])
  // Z tempa zamiast czasu: 5 km po 4:00/km to 20:00.
  assert.equal(L(wywolaj('miedzyczasy',{dystans:km(5),tempo:T('4:00')}),'czas końcowy').zapis,'20:00')
  // Druga połowa szybciej: suma zostaje 46:40, pierwsza połowa trwa dłużej niż druga.
  const n=wywolaj('miedzyczasy',{dystans:km(10),czas:Z('46:40'),strategia:'negatywny'}),pol=n.tabela[4].narastajaco
  assert.equal(Math.round(n.tabela.at(-1).narastajaco),2800)
  assert.ok(pol>1400&&pol<1500,String(pol))
  assert.match(n.zalozenia[0],/Druga połowa szybciej/)
  assert.equal(wywolaj('miedzyczasy',{dystans:{nazwa:'półmaraton'},czas:Z('1:45:30'),strategia:'negatywny'}).stan,'błąd wywołania')
  assert.equal(wywolaj('miedzyczasy',{dystans:km(10),czas:Z('46:40'),tempo:T('4:40')}).stan,'błąd wywołania')
  // 5 km po 4:00/km na stadionie: 12,5 okrążenia po 1:36.
  const o=wywolaj('okrazenia',{dystans:km(5),tempo:T('4:00')})
  assert.deepEqual([L(o,'liczba okrążeń').wartosc,L(o,'czas okrążenia').zapis,L(o,'czas całości').zapis,o.tabela.length,o.tabela.at(-1).zapis.odcinek],[12.5,'1:36','20:00',13,'200 m'])
  assert.equal(L(wywolaj('okrazenia',{dystans:km(3),czas:Z('12:00'),okrazenie:200}),'czas okrążenia').zapis,'0:48')
})
test('interwały z rozpisu: czas odcinków, czas przerw i czas całości to trzy osobne liczby',()=>{
  // 3 × 1000 m z przerwą 60 s, bez tempa: przerwy 2 × 60 = 120 s; czasu odcinków i całości nie ma.
  const a=wywolaj('interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),przerwaCzas:{sekundy:60}}]})
  assert.equal(a.stan,'czesciowe')
  assert.deepEqual(zapisy(a),{'liczba powtórzeń':'3','dystans odcinków':'3 km','czas odcinków':null,'liczba przerw':'2','czas przerw':'2:00','czas całego treningu':null})
  assert.match(L(a,'czas całego treningu').niepewnosc.opis,/odcinki są w metrach bez tempa/)
  // Z tempem 4:00/km: odcinki 3 × 240 = 720 s, całość 720 + 120 = 840 s.
  const b=wywolaj('interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),tempo:T('4:00'),przerwaCzas:{sekundy:60}}]})
  assert.deepEqual([b.stan,L(b,'czas odcinków').zapis,L(b,'czas przerw').zapis,L(b,'czas całego treningu').zapis],['policzone','12:00','2:00','14:00'])
  // Z zakresem 4:00–4:10/km: odcinki 720–750 s, całość 840–870 s.
  const c=wywolaj('interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),tempo:T('4:10'),tempoDo:T('4:00'),przerwaCzas:{sekundy:60}}]})
  assert.deepEqual([L(c,'czas odcinków').niepewnosc.zapis,L(c,'czas całego treningu').niepewnosc.zapis,L(c,'czas całego treningu').niepewnosc.stan],['12:00 – 12:30','14:00 – 14:30','przedział'])
  // W czasie: rozgrzewka 15 min, 6 × 60 s z przerwą 60 s, schłodzenie 10 min: odcinki 900 + 360 + 600 = 1860 s, przerwy 5 × 60 = 300 s, całość 2160 s.
  const d=wywolaj('interwaly_plan',{odcinki:[{rodzaj:'Rozgrzewka',czas:{minuty:15}},{powtorzenia:6,czas:{sekundy:60},przerwaCzas:{sekundy:60}},{rodzaj:'Schłodzenie',czas:{minuty:10}}]})
  assert.deepEqual([L(d,'czas odcinków').zapis,L(d,'liczba przerw').wartosc,L(d,'czas przerw').zapis,L(d,'czas całego treningu').zapis],['31:00',5,'5:00','36:00'])
  // Przerwa w metrach truchtu: jej czas zależy od biegu.
  const e=wywolaj('interwaly_plan',{odcinki:[{powtorzenia:4,dystans:m(400),tempo:T('3:45'),przerwaDystans:m(200)}]})
  assert.deepEqual([L(e,'czas odcinków').zapis,L(e,'czas przerw').wartosc,L(e,'czas całego treningu').wartosc],['6:00',null,null])
  assert.equal(wywolaj('interwaly_plan',{odcinki:[{powtorzenia:3}]}).stan,'błąd wywołania')
  assert.equal(wywolaj('interwaly_plan',{odcinki:[{powtorzenia:3,dystans:m(1000),tempo:{zapis:'4:00'}}]}).pytanie.co,'jednostka tempa')
})
test('prognoza: przedział z założeniami, zgodna z One, z odmową przy dalekim dystansie',()=>{
  // 10 km w 46:40 na półmaraton: 2800 × 2,10975^1,06 = 6177,9 s i 2800 × 2,10975^1,091 = 6322,6 s, czyli 6178 i 6323 s.
  const od=Math.round(2800*(21097.5/10000)**1.06),ko=Math.round(2800*(21097.5/10000)**1.091)
  assert.deepEqual([od,ko],[6178,6323])
  const w=wywolaj('prognoza',{wynik:{dystans:km(10),czas:Z('46:40')},cel:{nazwa:'półmaraton'}}),p=L(w,'prognoza: półmaraton')
  assert.deepEqual([w.stan,p.niepewnosc.stan,p.niepewnosc.od,p.niepewnosc.do,p.niepewnosc.zapis,p.jednostka],['policzone','przedział',od,ko,'1:42:58 – 1:45:23','s'])
  assert.ok(w.zalozenia.length>=3&&w.zalozenia.some(z=>/nie obietnicą/.test(z))&&w.zalozenia.some(z=>/płaską trasę/.test(z)))
  assert.match(p.zrodlo,/10 km w 46:40/)
  assert.match(p.podstawa,/1,06 i 1,091/)
  // Ten sam wynik w dzienniku jako start: One daje ten sam przedział.
  const zOne=prognozy([{dostawca:'biegamy',id:'1',dzien:'2026-12-01',metry:10000,czas:2800,ruch:2800,grupa:'bieg',rodzaj:'Zawody',zrodlo:'gps',szczegoly:{zawody:true}}],'2026-12-20').find(x=>x.dystans==='półmaraton').prognoza
  assert.deepEqual([zOne.wartosc!==null,zOne.zakres?.od,zOne.zakres?.do],[true,od,ko])
  // 5 km na maraton to 8,4 raza dalej: One nie prognozuje powyżej 2,2 raza i kalkulator też nie.
  const daleko=wywolaj('prognoza',{wynik:{dystans:km(5),czas:Z('22:00')},cel:{nazwa:'maraton'}})
  assert.deepEqual([daleko.stan,daleko.liczby[0].wartosc,daleko.liczby[0].niepewnosc.stan],['odmowa',null,'brak liczby'])
  assert.match(daleko.liczby[0].niepewnosc.opis,/ponad 2,2 razy/)
  assert.equal(wywolaj('prognoza',{wynik:{dystans:km(10),czas:Z('46:40')},cel:km(10)}).stan,'odmowa')
  // 5 km w 22:00 na 3 km: 1320 × 0,6^1,06 = 768 s i 1320 × 0,6^1,091 = 756 s.
  assert.equal(L(wywolaj('prognoza',{wynik:{dystans:km(5),czas:Z('22:00')},cel:km(3)}),'prognoza: 3 km').niepewnosc.zapis,'12:36 – 12:48')
  assert.equal(wywolaj('prognoza',{wynik:{dystans:km(10),czas:Z('46:40')}}).stan,'błąd wywołania')
  assert.equal(wywolaj('prognoza',{}).stan,'brak danych')
})
test('plan kontra wykonanie: 5 km z 8 km to jedna wykonana jednostka i 62,5% dystansu',()=>{
  const d={zapisy:[],dzis:'2026-12-20',jednostki:[{id:'a',data:'2026-12-15',typ:'Spokojny bieg',stan:'wykonany',cel:{metry:8000},wykonanie:{metry:5000,sekundy:1700}},{id:'b',data:'2026-12-17',typ:'Spokojny bieg',stan:'niewykonany',cel:{metry:6000}},
    {id:'c',data:'2026-12-19',typ:'Spokojny bieg',stan:'wykonany',cel:{metry:10000},wykonanie:{metry:10000,sekundy:3300}}]}
  const jedna=wywolaj('plan_wykonanie',{od:'2026-12-15',do:'2026-12-15'},{dane:d})
  assert.deepEqual([L(jedna,'realizacja jednostek').zapis,L(jedna,'realizacja dystansu').zapis,L(jedna,'jednostki wykonane z niepełnym dystansem').wartosc],['100%','62,5%',1])
  // Tydzień: wykonane 2 z 3 (66,7%); dystans 15 000 z 24 000 m (62,5%).
  const tydz=wywolaj('plan_wykonanie',{od:'2026-12-14',do:'2026-12-20'},{dane:d})
  assert.deepEqual([L(tydz,'realizacja jednostek').zapis,L(tydz,'realizacja dystansu').zapis,L(tydz,'dystans zaplanowany').zapis,L(tydz,'dystans wykonany').zapis,tydz.tabela.length],['66,7%','62,5%','24 km','15 km',3])
  assert.equal(wywolaj('plan_wykonanie',{od:'2026-12-20',do:'2026-12-14'},{dane:d}).stan,'błąd wywołania')
  assert.equal(wywolaj('plan_wykonanie',{},{dane:null}).stan,'brak danych')
})
test('niepełne i sprzeczne pomiary: brak to brak z powodem, sprzeczność jest nazwana',()=>{
  const p=wywolaj('tempo_treningu',{metry:10000,czas:3000,ruch:2940})
  assert.deepEqual([p.stan,zapisy(p)],['policzone',{'tempo całkowite':'5:00/km','tempo w ruchu':'4:54/km','postoje':'1:00'}])
  const bez=wywolaj('tempo_treningu',{metry:10000,czas:3000,ruch:null})
  assert.deepEqual([bez.stan,L(bez,'tempo w ruchu').wartosc,L(bez,'tempo w ruchu').niepewnosc.opis,L(bez,'postoje').wartosc],['czesciowe',null,'zapis nie ma pomiaru czasu w ruchu',null])
  const spr=wywolaj('tempo_treningu',{metry:10000,czas:3000,ruch:3100})
  assert.deepEqual([spr.stan,spr.pytanie.co,L(spr,'tempo całkowite').zapis,L(spr,'tempo w ruchu').wartosc],['sprzeczne','sprzeczne pomiary','5:00/km',null])
  // Bez dystansu nie ma tempa, ale postój da się policzyć: 1800 − 1700 = 100 s.
  const bezM=wywolaj('tempo_treningu',{metry:0,czas:1800,ruch:1700})
  assert.deepEqual([bezM.stan,L(bezM,'tempo całkowite').wartosc,L(bezM,'postoje').zapis,wywolaj('tempo_treningu',{}).stan],['czesciowe',null,'1:40','brak danych'])
  // Trzy liczby, które się zgadzają, i trzy, które się nie zgadzają: 10 km w 46:40 to 4:40/km, nie 4:36/km (4:36/km to 46:00).
  const ok=wywolaj('sprawdz_spojnosc',{dystans:km(10),czas:Z('46:40'),tempo:T('4:40')})
  assert.deepEqual([ok.stan,ok.zgodne,ok.pytanie],['policzone',true,null])
  const zle=wywolaj('sprawdz_spojnosc',{dystans:km(10),czas:Z('46:40'),tempo:T('4:36')})
  assert.deepEqual([zle.stan,zle.zgodne,zle.pytanie.co,L(zle,'różnica tempa').zapis,L(zle,'czas, gdyby dystans i tempo były dobre').zapis,L(zle,'dystans, gdyby czas i tempo były dobre').zapis],['sprzeczne',false,'sprzeczne dane','+4 s/km','46:00','10,145 km'])
  // Tempo podane w pełnych sekundach mieści się w tolerancji 1 s/km: 4257 m w 21:17 to 299,98 s/km.
  assert.equal(wywolaj('sprawdz_spojnosc',{dystans:m(4257),czas:Z('21:17'),tempo:T('5:00')}).zgodne,true)
})
test('funkcje z dziennika: każda liczba ma jednostkę, źródło, podstawę i niepewność; sumy zgodne z silnikiem',()=>{
  for(const k of ZAWODNICY){
    const d=dane(k)
    for(const [f,a] of [['statystyki',{}],['statystyki',{skala:'miesiac',porownaj:true}],['statystyki',{od:'2026-06-01',do:'2026-06-30'}],['plan_wykonanie',{}],['plan_wykonanie',{skala:'miesiac'}],['rekordy',{}],['obciazenie',{}],['interwaly_wykonanie',{}],['prognoza',{}],['tempo_treningu',{dzien:d.dzis}]]){
      const w=wywolaj(f,a,{dane:d})
      assert.ok(Object.hasOwn(STANY,w.stan),k+' '+f+' '+w.stan)
      assert.notEqual(w.stan,'błąd wywołania',k+' '+f+' '+JSON.stringify(w.pytanie))
      for(const l of w.liczby){
        const gdzie=k+' '+f+' '+l.nazwa
        assert.ok(l.nazwa&&l.jednostka&&l.zrodlo&&l.niepewnosc?.stan,gdzie+' '+JSON.stringify(l))
        assert.ok(l.wartosc===null?l.zapis===null&&l.niepewnosc.stan==='brak liczby'&&l.niepewnosc.opis:typeof l.zapis==='string'&&l.podstawa,gdzie+' '+JSON.stringify(l))
      }
      if(w.stan==='brak danych')assert.ok(w.pytanie?.opis||w.liczby.every(l=>l.wartosc===null),k+' '+f)
    }
  }
  const d=dane('marek'),w=aktywne(d.zapisy).wpisy,s=podsumowanie(w,'2026-11-01','2026-11-30'),k=wywolaj('statystyki',{od:'2026-11-01',do:'2026-11-30'},{dane:d})
  assert.deepEqual([L(k,'dystans').wartosc,L(k,'tempo całkowite').wartosc,L(k,'czas całkowity').wartosc],[s.dystans.wartosc,s.tempoCalkowite.wartosc,s.czasCalkowity.wartosc])
  assert.ok(s.dystans.wartosc>0)
  // Rejestr rekordów przekazany przez integratora ma pierwszeństwo przed dziennikiem: 10 km w 46:40 to 4:40/km.
  const r=wywolaj('rekordy',{dystans:km(10)},{dane:{...d,rekordy:[{dystans:'10 km',metry:10000,czas:2800,dzien:'2026-10-04',zrodlo:'wpisany ręcznie'}]}})
  assert.deepEqual([zapisy(r),L(r,'rekord: 10 km').zrodlo],[{'rekord: 10 km':'46:40','tempo rekordu: 10 km':'4:40/km'},'rekordy One: wpisany ręcznie, 2026-10-04'])
  assert.equal(wywolaj('interwaly_wykonanie',{dzien:'2020-01-01'},{dane:d}).stan,'brak danych')
})
test('wywołanie nigdy nie rzuca i nie zwraca liczby ze złych argumentów',()=>{
  const SMIECI=[null,undefined,'46:40',2800,[],{x:1},{dystans:'10 km',czas:'46:40'},{dystans:{wartosc:'10',jednostka:'km'},czas:{zapis:'46:40'},tempo:{zapis:'4:40',jednostka:'min/km'}},{dystans:{wartosc:NaN,jednostka:'km'},czas:{sekundy:Infinity},tempo:{wartosc:-1,jednostka:'km/h'}},
    {dystans:{wartosc:-5,jednostka:'km'},czas:{minuty:-1},tempo:{zapis:'',jednostka:'min/km'}},{odcinki:'3x1000'},{odcinki:[null]},{od:'wczoraj',do:'dziś'},{skala:'dekada'},{dzien:'17.12.2026'},{metry:'10000',czas:'50:00'},{wynik:{},cel:{}},{dystans:{nazwa:'ultra'}}]
  const d=dane('marek')
  for(const f of [...FUNKCJE.map(x=>x.nazwa),'nieznana',null])for(const a of SMIECI)for(const kontekst of [{},{dane:d},{dane:{zapisy:'x',dzis:'dziś'}}]){
    let w
    assert.doesNotThrow(()=>{w=wywolaj(f,a,kontekst)},String(f)+' '+JSON.stringify(a))
    assert.equal(w.kontrakt,KONTRAKT_KALKULATORA)
    assert.ok(Object.hasOwn(STANY,w.stan),String(f)+' '+w.stan)
    for(const l of w.liczby)assert.ok(l.wartosc===null||Number.isFinite(l.wartosc),String(f)+' '+JSON.stringify(a)+' '+JSON.stringify(l))
    if(['dopytaj','błąd wywołania'].includes(w.stan))assert.deepEqual([w.liczby.length,typeof w.pytanie?.opis],[0,'string'],String(f)+' '+JSON.stringify(a))
  }
})
test('kontrakt JSON i przykłady w repozytorium są tym, co oddaje moduł; narzędzia mają poprawne nazwy i schematy',()=>{
  const plik=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
  assert.deepEqual(plik('./kalkulator-kontrakt.json'),JSON.parse(JSON.stringify(kontraktKalkulatora())))
  const n=narzedzia()
  // 1.4.6: do funkcji doszło jedno narzędzie dopowiedzenia.
  assert.equal(n.length,FUNKCJE.length+1)
  assert.equal(n.at(-1).name,'kalkulator_dopowiedz')
  for(const x of n){
    assert.match(x.name,/^[a-zA-Z0-9_-]{1,64}$/)
    assert.ok(x.description.length>20&&x.input_schema.type==='object'&&x.input_schema.additionalProperties===false,x.name)
  }
  const d=dane('marek'),P=plik('./przyklady/kalkulator-przyklady.json')
  assert.ok(P.przyklady.length>=FUNKCJE.length)
  assert.deepEqual([...new Set(P.przyklady.map(x=>x.wywolanie.funkcja))].sort(),FUNKCJE.map(x=>x.nazwa).sort())
  for(const x of P.przyklady)assert.deepEqual(JSON.parse(JSON.stringify(wywolaj(x.wywolanie.funkcja,x.wywolanie.argumenty,x.dane==='marek'?{dane:d}:{}))),x.odpowiedz,x.pytanie)
  assert.ok(P.dopowiedzenia.length>=6)
  for(const x of P.dopowiedzenia)assert.deepEqual(JSON.parse(JSON.stringify(dopowiedz(x.watek,x.wywolanie.argumenty))),x.odpowiedz,x.pytanie)
})
test('1.4.6 XIX-02: porównanie liczy na wartościach dokładnych, a dwa takie same zapisy mogą się różnić',()=>{
  const km=n=>({wartosc:n,jednostka:'km'}),l=(w,n)=>w.liczby.find(x=>x.nazwa===n)
  // 2796 s ÷ 10 km = 279,6 s/km i 2804 s ÷ 10 km = 280,4 s/km: oba zapisy to 4:40/km. Różnica −0,8 s/km, −8 s, −0,8 ÷ 280,4 = −0,285%.
  const w=wywolaj('porownaj',{a:{dystans:km(10),czas:{zapis:'46:36'}},b:{dystans:km(10),czas:{zapis:'46:44'}}})
  assert.deepEqual([w.stan,w.wniosek,l(w,'tempo: a').zapis,l(w,'tempo: b').zapis],['policzone',{szybszy:'a',rowne:false,rowneWZapisie:true},'4:40/km','4:40/km'])
  assert.deepEqual([l(w,'różnica tempa').wartosc,l(w,'różnica tempa').zapis,l(w,'różnica czasu').wartosc,l(w,'różnica czasu').zapis,l(w,'różnica względna').zapis],[-0.8,'−0,8 s/km',-8,'−0:08','−0,3%'])
  assert.ok(w.zalozenia.some(x=>/zapisy są takie same/.test(x)))
  // Równe naprawdę: 2800 s ÷ 10 km = 280 s/km wobec tempa 4:40.
  const r=wywolaj('porownaj',{a:{dystans:km(10),czas:{zapis:'46:40'}},b:{tempo:{zapis:'4:40',jednostka:'min/km'}}})
  assert.deepEqual([r.wniosek.szybszy,l(r,'różnica tempa').zapis,r.liczby.length],['równe','bez różnicy',3])
  // Różne dystanse: tempo się porównuje, czasu nie. 1390 ÷ 5 = 278 s/km wobec 280 s/km.
  const x=wywolaj('porownaj',{a:{dystans:km(5),czas:{zapis:'23:10'}},b:{dystans:km(10),czas:{zapis:'46:40'}}})
  assert.deepEqual([x.wniosek.szybszy,l(x,'różnica tempa').zapis,l(x,'różnica czasu')],['a','−2 s/km',undefined])
  assert.equal(wywolaj('porownaj',{a:{dystans:km(10)},b:{tempo:{zapis:'4:40',jednostka:'min/km'}}}).stan,'błąd wywołania')
})
test('1.4.6: przewyższenia liczą z umowy One i mówią, że to umowa',()=>{
  const km=n=>({wartosc:n,jednostka:'km'}),l=(w,n)=>w.liczby.find(x=>x.nazwa===n)
  // 200 m na 10 km: 20 m/km, 2%. Równoważnie 10 000 + 10 × 200 = 12 000 m. 3300 s ÷ 10 = 330 s/km; 3300 ÷ 12 = 275 s/km. 200 ÷ (3300 ÷ 3600) = 218,18 m/h.
  const w=wywolaj('przewyzszenia',{dystans:km(10),wGoreM:200,wDolM:150,czas:{minuty:55}})
  assert.deepEqual(['przewyższenie na kilometr','średnie nachylenie','bilans wysokości','dystans równoważny po płaskim','tempo','tempo równoważne po płaskim'].map(n=>l(w,n).wartosc),[20,2,50,12000,330,275])
  assert.equal(l(w,'prędkość wznoszenia').zapis,'218,18 m/h')
  assert.deepEqual([l(w,'dystans równoważny po płaskim').niepewnosc.stan,l(w,'tempo równoważne po płaskim').niepewnosc.stan,l(w,'tempo').niepewnosc.stan],['założenie','założenie','brak'])
  // Płaska trasa: nic się nie zmienia. Bez czasu nie ma tempa. Nachylenie ponad 50% to pytanie.
  assert.equal(l(wywolaj('przewyzszenia',{dystans:km(10),wGoreM:0}),'dystans równoważny po płaskim').wartosc,10000)
  assert.equal(l(wywolaj('przewyzszenia',{dystans:km(10),wGoreM:200}),'tempo'),undefined)
  assert.deepEqual([wywolaj('przewyzszenia',{dystans:km(1),wGoreM:600}).stan,wywolaj('przewyzszenia',{dystans:km(1),wGoreM:600}).pytanie.co],['dopytaj','zakres przewyższenia'])
  assert.equal(wywolaj('przewyzszenia',{dystans:km(10),wGoreM:-5}).stan,'błąd wywołania')
})
test('1.4.6: ocena wykonania rozdziela „trening się odbył” od „ile planu zrobiono”',()=>{
  const km=n=>({wartosc:n,jednostka:'km'}),m=n=>({wartosc:n,jednostka:'m'}),l=(w,n)=>w.liczby.find(x=>x.nazwa===n)
  const a=wywolaj('ocena_wykonania',{plan:{dystans:km(8)},wykonanie:{dystans:km(5)}})
  assert.deepEqual([a.stan,a.ocena.klasa,a.ocena.odbylSie,a.ocena.pelny,l(a,'realizacja').wartosc,l(a,'realizacja').zapis,l(a,'różnica').zapis],['policzone','częściowo',true,false,62.5,'62,5%','−3 km'])
  // Próg 70%: 5600 m z 8000 m to dokładnie próg (częściowo), 5601 m jest ponad nim, a zapis tego nie ukrywa.
  assert.deepEqual([5599,5600,5601].map(x=>{const w=wywolaj('ocena_wykonania',{plan:{dystans:km(8)},wykonanie:{dystans:m(x)}});return [w.ocena.klasa,l(w,'realizacja').zapis]}),[['częściowo','69,99%'],['częściowo','70%'],['wykonany','70,01%']])
  assert.deepEqual([12999,13000].map(x=>wywolaj('ocena_wykonania',{plan:{dystans:km(10)},wykonanie:{dystans:m(x)}}).ocena.klasa),['wykonany','ponad plan'])
  // Plan w czasie i w powtórzeniach: ta sama reguła. 1680 ÷ 2400 = 70%. 4 ÷ 6 = 66,7%.
  assert.equal(wywolaj('ocena_wykonania',{plan:{czas:{minuty:40}},wykonanie:{czas:{minuty:28}}}).ocena.klasa,'częściowo')
  assert.equal(wywolaj('ocena_wykonania',{plan:{czas:{minuty:40}},wykonanie:{czas:{minuty:28,sekundy:1}}}).ocena.klasa,'wykonany')
  const p=wywolaj('ocena_wykonania',{plan:{powtorzenia:6,dystans:km(6)},wykonanie:{powtorzenia:4,dystans:km(4)}})
  assert.deepEqual([p.ocena.klasa,p.ocena.miara,l(p,'realizacja').zapis],['częściowo','powtorzenia','66,7%'])
  // Trening był, ale bez pomiaru w mierze planu: liczby nie ma i nie jest zgadywana.
  const b=wywolaj('ocena_wykonania',{plan:{czas:{minuty:40}},wykonanie:{dystans:km(7)}})
  assert.deepEqual([b.stan,b.ocena.klasa,b.ocena.odbylSie,l(b,'wykonano').wartosc],['czesciowe','brak pomiaru',true,null])
  // Z planu osoby: jednostka rozliczona przez One. Bez danych stan „brak danych”.
  assert.equal(wywolaj('ocena_wykonania',{}).stan,'brak danych')
  const d=wywolaj('ocena_wykonania',{},{dane:dane('marek')})
  assert.ok(['policzone','czesciowe'].includes(d.stan)&&d.wejscie.jednostka.dzien<=dane('marek').dzis&&d.liczby.every(x=>/One/.test(x.zrodlo)))
})
test('1.4.6: wątek obliczeń i dopowiedzenia; moduł niczego nie pamięta',()=>{
  const km=n=>({wartosc:n,jednostka:'km'}),l=(w,n)=>w.liczby.find(x=>x.nazwa===n)
  const a=wywolaj('tempo',{dystans:km(10),czas:{zapis:'46:36'}})
  assert.deepEqual([a.watek.kontrakt,a.watek.funkcja,a.watek.liczby[0]],[KONTRAKT_WATKU,'tempo',{nazwa:'tempo',wartosc:279.6,jednostka:'s/km'}])
  // „A w 45 minut?”: 2700 ÷ 10 = 270 s/km.
  const b=dopowiedz(a.watek,{zmiany:{czas:{minuty:45}}})
  assert.deepEqual([b.funkcja,l(b,'tempo').wartosc,b.dopowiedzenie.zmienione],['tempo',270,['czas']])
  // „A półmaraton w tym tempie?”: 279,6 × 21,0975 = 5898,861 s → 1:38:19. Z zapisu 4:40 wyszłoby 280 × 21,0975 = 5907,3 s → 1:38:27.
  const c=dopowiedz(a.watek,{funkcja:'czas',zmiany:{dystans:{nazwa:'półmaraton'}},odniesienia:{tempo:'tempo'}})
  assert.deepEqual([c.funkcja,l(c,'czas').wartosc,l(c,'czas').zapis],['czas',5898.861,'1:38:19'])
  // Wątek jest wartością: to samo wejście daje to samo wyjście, a pierwszy wynik się nie zmienił.
  assert.deepEqual(dopowiedz(a.watek,{zmiany:{czas:{minuty:45}}}),b)
  assert.equal(a.watek.argumenty.czas.zapis,'46:36')
  // Odpowiedź na pytanie zwrotne: pytanie wskazuje pole, propozycje dają dwie możliwe wartości.
  const q=wywolaj('tempo',{dystans:km(10),czas:{zapis:'46.40'}})
  assert.deepEqual([q.stan,q.pytanie.pole,q.pytanie.propozycje.map(x=>x.znaczenie),q.watek.pytanie],['dopytaj','czas',['46 min 40 s','46,40 min'],{co:'zapis czasu',pole:'czas'}])
  assert.deepEqual(q.pytanie.propozycje.map(x=>l(dopowiedz(q.watek,{zmiany:{czas:x.wartosc}}),'tempo').wartosc),[280,278.4])
  const brak=wywolaj('czas',{dystans:km(10)})
  assert.deepEqual([brak.stan,brak.pytanie.pole],['dopytaj','tempo'])
  assert.equal(l(dopowiedz(brak.watek,{zmiany:{tempo:{zapis:'5:00',jednostka:'min/km'}}}),'czas').wartosc,3000)
  // Bez wątku, z obcą nazwą liczby i ze złym kształtem: pytanie albo błąd, nigdy liczba.
  assert.deepEqual([dopowiedz(null,{zmiany:{}}).pytanie.co,dopowiedz(a.watek,{odniesienia:{tempo:'nie ma'}}).pytanie.co,dopowiedz(a.watek,{zmiany:[]}).stan,dopowiedz({kontrakt:KONTRAKT_WATKU,funkcja:'zmyslona'},{}).pytanie.co],['brak wątku','brak liczby w wątku','błąd wywołania','brak wątku'])
  assert.equal(dopowiedz(a.watek,{usun:['czas']}).stan,'dopytaj')
})
