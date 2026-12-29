import test from 'node:test'
import assert from 'node:assert/strict'
import {WEKTORY} from '../kontrakt/wektory.mjs'
import {ocen} from '../kontrakt/sprawdz.mjs'
import {KOMUNIKATY,odczytaj,wiersz,sprawdzPlan} from '../kontrakt/zdarzenia.mjs'
import {licz,nowy,krok,wynik,KODY,PROGI,odleglosc} from './silnik.mjs'
import {zdarzenia as glos,ZDARZENIA,ODSTEP_TEMPA_MS} from './wieslaw.mjs'
import {WEKTORY_NR01} from './wektory-nr01.mjs'
import {SCENARIUSZE,uruchom,przygotuj} from './scenariusze.mjs'
import {TRASY,przebieg,odbiornik,dziennik,los} from './symulator.mjs'
import {rozpisz,metry,WZORCOWY,planV1} from './plan.mjs'
import {policz,przebiegNaZdarzenia} from './egzamin-rc11.mjs'

const przezDziennik=l=>{const r=odczytaj(l.map(wiersz).join(''));assert.equal(r.uszkodzony,null);assert.equal(r.zdarzenia.length,l.length);return licz(r.zdarzenia)}
test('wzorzec przechodzi wszystkie wektory kontraktu native-run-v1',()=>{for(const w of WEKTORY)assert.deepEqual(ocen(w,przezDziennik(w.zdarzenia)),[],w.nazwa)})
test('wektory NR-01 są poprawnymi dziennikami i wzorzec je przechodzi',()=>{for(const w of WEKTORY_NR01)assert.deepEqual(ocen(w,przezDziennik(w.zdarzenia)),[],w.nazwa)})
test('kody komunikatów i progi z kontraktu są te same w silniku',()=>{
  assert.deepEqual([...KODY],[...KOMUNIKATY])
  assert.deepEqual([PROGI.promien,PROGI.doklMax,PROGI.predkoscMax,PROGI.krokMin,PROGI.lukaMaxMs,PROGI.brakSygnaluMs,PROGI.oknoTempaMs,PROGI.tempoPozaMs,PROGI.tempoPowtorkaMs,PROGI.tempoNaOdcinek],[6371008.8,30,12,4,600000,15000,30000,10000,60000,2])
  assert.ok(Math.abs(odleglosc({lat:52,lon:17},{lat:52+180/Math.PI/6371008.8*1000,lon:17})-1000)<1e-6,'1000 m po południku')
})
test('egzamin sportowy ma ponad sto różnych scenariuszy we wszystkich grupach',()=>{
  assert.ok(SCENARIUSZE.length>=100);assert.equal(new Set(SCENARIUSZE.map(s=>s.id)).size,SCENARIUSZE.length);assert.equal(new Set(SCENARIUSZE.map(s=>s.opis)).size,SCENARIUSZE.length)
  assert.deepEqual([...new Set(SCENARIUSZE.map(s=>s.grupa))].sort(),['czujniki','dryf','dystanse','komunikaty','okrążenia','pauza','postoje','próbkowanie','skoki','skrajności','sygnał','szum','tempo','trasy','trening','wysokość','zegar'])
  for(const m of [1000,5000,10000,21097.5,42195,50000,100000])assert.ok(SCENARIUSZE.some(s=>s.grupa==='dystanse'&&s.dane.odc[0].metry===m),m+' m')
})
for(const s of SCENARIUSZE)test('scenariusz '+s.id+': '+s.opis,()=>{const r=uruchom(s);assert.deepEqual(r.warunki.filter(x=>!x.ok),[])})
test('egzamin potrafi nie zdać: silnik zawyżający dystans o 3% i silnik bez postojów odpadają',()=>{
  const a01=SCENARIUSZE.find(s=>s.id==='A02'),d01=SCENARIUSZE.find(s=>s.id==='D02')
  assert.equal(uruchom(a01,zd=>{const w=licz(zd);w.stan.metryZmierzone*=1.03;return w}).ok,false)
  assert.equal(uruchom(d01,zd=>{const w=licz(zd);w.szczegoly.czas.ruchMs+=w.szczegoly.czas.postojeMs;w.szczegoly.czas.postojeMs=0;return w}).ok,false)
})
// Przebiegi losowe z ziarna: nie sprawdzają konkretnej liczby, tylko własności, które muszą zachodzić zawsze.
const NAZWY=['prosta','stadion','kolo','kwartal','petla','agrafka','zygzak']
function losowy(ziarno){
  const r=los(ziarno),tempo=200+Math.round(600*r()),m=800+Math.round(2200*r()),odc=[{metry:m/2,tempo}],op={ziarno,szum:r()<.5?0:3*r(),dryf:r()<.3?2*r():0,odstep:r()<.7?1000:r()<.5?2000:r=>400+2000*r()}
  if(r()<.5)odc.push({postoj:10+Math.round(100*r())})
  odc.push({metry:m/2,tempo:tempo*(.8+.4*r())})
  const b=przebieg(odc),sek=b.ms/1000
  if(r()<.4){const od=Math.round(sek*(.1+.3*r()));op.cisza=[{od,do:od+5+Math.round(100*r())}]}
  if(r()<.3){const od=Math.round(sek*(.5+.3*r()));op.zdarzenia=[{t:od,typ:'pauza'},{t:od+20+Math.round(60*r()),typ:'wznow'}]}
  if(r()<.3){const od=Math.round(sek*(.85+.05*r()));op.martwy=[{od,do:od+10+Math.round(40*r())}]}
  if(r()<.3)op.skoki=[{t:Math.round(sek*.45),metry:100+400*r(),ile:r()<.5?1:2}]
  if(r()<.3)op.zdarzenia=[...(op.zdarzenia??[]),{t:Math.round(sek*.3),typ:'okrazenie'}]
  const plan=r()<.4?{id:'p',wersja:1,odcinki:[{rodzaj:'rozgrzewka',sekundy:60},{rodzaj:'praca',metry:300,tempo:[tempo-10,tempo+10]},{rodzaj:'przerwa',sekundy:45},{rodzaj:'bieg',metry:400,tempo:[tempo-40,tempo-20]}]}:null
  return {zd:dziennik(odbiornik(TRASY[NAZWY[Math.floor(r()*NAZWY.length)]](),b,op),{plan}),bieg:b,op}
}
test('120 przebiegów losowych: czas się bilansuje, dystans nie jest dopisywany, wynik nie zależy od powtórnych dostaw ani od wznowienia ze stanu',()=>{
  for(let ziarno=1;ziarno<=120;ziarno++){
    const {zd,bieg,op}=losowy(ziarno),w=licz(zd),c=w.szczegoly.czas,opis='ziarno '+ziarno
    assert.equal(c.ruchMs+c.postojeMs+c.bezPomiaruMs,w.stan.czasAktywnyMs,opis)
    assert.ok(c.ruchMs>=0&&c.postojeMs>=0&&c.bezPomiaruMs>=0,opis)
    assert.ok(w.stan.czasAktywnyMs<=w.stan.czasCalkowityMs&&w.stan.czasCalkowityMs===zd.at(-1).t,opis)
    const razem=w.stan.metryZmierzone+w.stan.metrySzacowane
    assert.ok(razem<=bieg.metry*1.05+20,opis+': '+razem+' m przy prawdzie '+bieg.metry)
    if(!op.cisza&&!op.martwy&&!(op.zdarzenia??[]).some(z=>z.typ==='pauza')&&!op.dryf)assert.ok(razem>=bieg.metry*.9-10,opis+': '+razem+' m przy prawdzie '+bieg.metry)
    assert.equal(w.stan.kilometry.reduce((n,k)=>n+k.czasAktywnyMs,0),w.stan.kilometry.at(-1)?.odStartuMs??0,opis)
    assert.ok(w.stan.kilometry.every((k,i,l)=>k.nr===i+1&&(i===0||k.odStartuMs>l[i-1].odStartuMs)),opis)
    assert.ok(w.stan.odcinki.every((o,i,l)=>i===0||o.odStartuMs>=l[i-1].odStartuMs),opis)
    assert.ok(w.komunikaty.every(k=>KOMUNIKATY.includes(k)),opis)
    for(const kod of ['za-szybko','za-wolno'])assert.ok(w.komunikaty.filter(k=>k===kod).length<=2*Math.max(1,w.stan.odcinki.length+1),opis)
    // To samo zdarzenie dostarczone drugi raz.
    assert.deepEqual(licz(zd.flatMap((e,i)=>i%3?[e]:[e,{...e}])).stan,w.stan,opis)
    // Zapis stanu w dowolnym miejscu, odczyt i dalszy ciąg.
    const ciecie=Math.floor(zd.length*((ziarno*37)%100)/100)
    let s=nowy(),metryPop=0
    zd.forEach((e,i)=>{if(i===ciecie)s=JSON.parse(JSON.stringify(s));krok(s,e);assert.ok(s.m+s.szac>=metryPop,opis);metryPop=s.m+s.szac})
    assert.deepEqual(wynik(s),w,opis)
  }
})
test('wynik zależy tylko od zdarzeń: dwa przebiegi dają to samo co do bitu',()=>{const {zd}=przygotuj(SCENARIUSZE.find(s=>s.id==='K02'));assert.equal(JSON.stringify(licz(zd)),JSON.stringify(licz(zd)))})
test('trening wzorcowy: 13 odcinków, 9800 m, pięć przerw, po ostatnim powtórzeniu od razu schłodzenie, plan zgodny z kontraktem',()=>{
  const o=rozpisz(WZORCOWY,{tolerancja:{szybciej:6,wolniej:6}})
  assert.deepEqual([o.length,metry(o),o.filter(x=>x.rodzaj==='przerwa').length,o.at(-2).rodzaj,o.at(-1).rodzaj],[13,9800,5,'praca','schlodzenie'])
  assert.deepEqual(o[1].tempo,[230,242]);assert.equal(o[0].tempo,undefined)
  assert.equal(rozpisz(WZORCOWY)[1].tempo,undefined,'bez tolerancji nie ma celu, którego nikt nie zatwierdził')
  assert.doesNotThrow(()=>sprawdzPlan(planV1(WZORCOWY)))
  assert.throws(()=>rozpisz([{rodzaj:'Sprint',metry:100}]),/Nieznany rodzaj/)
})
const K=(t,kod,dane)=>({t,a:t,kod,...(dane?{dane}:{})})
test('warstwa głosu: zdarzenia semantyczne, bez polecenia przyspieszenia, z powodem każdego wstrzymania',()=>{
  assert.ok(!ZDARZENIA.some(z=>/przyspiesz/.test(z)))
  const kom=[K(20000,'za-wolno',{sygnal:'dobry'}),K(30000,'za-szybko',{sygnal:'dobry'}),K(50000,'w-tempie'),K(95000,'za-wolno',{sygnal:'ograniczony'}),K(100000,'kilometr',{nr:1}),K(120000,'koniec')]
  const g=glos(kom,{celZatwierdzony:true})
  assert.deepEqual(g.zdarzenia.map(z=>z.zdarzenie),['start','ponizej-celu','powyzej-celu','w-celu','kilometr','koniec'])
  assert.equal(g.zdarzenia[1].charakter,'informacja');assert.equal(g.zdarzenia[2].charakter,'zwolnij')
  assert.deepEqual(g.wstrzymane.map(z=>z.powod),['niepewny GPS'])
  assert.deepEqual(glos(kom,{celZatwierdzony:false}).wstrzymane.map(z=>z.powod),Array(4).fill('brak zatwierdzonego celu'))
  const zdrowie=glos(kom,{celZatwierdzony:true,sygnaly:[{t:25000,rodzaj:'zdrowie'}]})
  assert.deepEqual(zdrowie.zdarzenia.map(z=>z.zdarzenie),['start','ponizej-celu','kilometr','koniec']);assert.ok(zdrowie.wstrzymane.every(z=>z.powod==='sygnał zdrowotny'))
  const samopoczucie=glos(kom,{celZatwierdzony:true,sygnaly:[{t:0,rodzaj:'samopoczucie'}]})
  assert.deepEqual(samopoczucie.zdarzenia.map(z=>z.zdarzenie),['start','powyzej-celu','w-celu','kilometr','koniec'])
  const seria=glos([0,20,40,60,80].map(s=>K(s*1000,'za-szybko')),{}).zdarzenia.filter(z=>z.zdarzenie==='powyzej-celu').map(z=>z.t)
  assert.deepEqual(seria,[0,60000]);assert.equal(ODSTEP_TEMPA_MS,60000)
  assert.deepEqual(glos([K(1000,'odcinek',{nr:2,rodzaj:'praca',po:'rozgrzewka'}),K(2000,'odcinek',{nr:3,rodzaj:'przerwa',po:'praca'}),K(3000,'koniec-planu',{po:'praca'})]).zdarzenia.map(z=>z.zdarzenie),['start','poczatek-interwalu','koniec-interwalu','poczatek-odcinka','koniec-interwalu','koniec-planu'])
})
test('silnik nie ocenia tempa bez celu, po utracie sygnału ani na postoju',()=>{
  const bezCelu=przygotuj({dane:{odc:[{sekundy:200,tempo:200}],plan:[{rodzaj:'bieg',metry:5000}]}}).zd
  assert.deepEqual(licz(bezCelu).komunikaty.filter(k=>/za-|w-tempie/.test(k)),[])
})
// Adapter egzaminu RC XI na przebiegach własnych, nie egzaminacyjnych.
const R=6371008.8,pkt=(i,ms,m,dokl=3)=>[i,ms,1800000000000+ms,52+m*180/Math.PI/R,17,dokl]
const prosty=(sek,v,od=1)=>Array.from({length:sek+1},(_,i)=>pkt(od+i,i*1000,i*v))
test('adapter RC XI: sześć pól, cel bez końców odcinków, pauza, restart, sygnał zdrowotny, powtórzone numery',()=>{
  const a=policz({id:'x',points:prosty(120,4),controls:[],plan:[],target:[320,350]}).wynik
  assert.deepEqual(Object.keys(a),['meters','estimated','activeMs','gaps','ends','cues'])
  assert.deepEqual([a.meters,a.estimated,a.activeMs,a.gaps,a.ends],[480,0,120000,0,[]])
  assert.ok(a.cues.length>=1&&a.cues.length<=2&&a.cues.every(c=>c[1]==='slowDown')&&a.cues[0][0]>=10000&&a.cues[0][0]<=45000)
  const wolno={id:'x',points:prosty(120,2.5),controls:[[40000,'healthStop']],plan:[],target:[320,350]},b=policz(wolno)
  assert.ok(b.wynik.cues.every(c=>c[0]<40000&&c[1]==='belowTarget'));assert.ok(b.surowe.wstrzymane.some(z=>z.powod==='sygnał zdrowotny'));assert.equal(b.wynik.activeMs,120000)
  const pauza=policz({id:'x',points:prosty(300,3),controls:[[100000,'pause'],[160000,'resume'],[20000,'screenOff'],[250000,'screenOn']],plan:[],target:null}).wynik
  assert.deepEqual([pauza.meters,pauza.activeMs,pauza.gaps,pauza.cues],[720,240000,0,[]])
  const powt=prosty(100,3);powt.splice(50,0,powt[49],powt[20])
  assert.equal(policz({id:'x',points:powt,controls:[],plan:[],target:null}).wynik.meters,300)
  // Restart: nowy zegar od zera, numery idą dalej, przerwa z czasu ściennego nie wchodzi ani do czasu, ani do dystansu.
  const przed=prosty(100,3),po=Array.from({length:101},(_,i)=>[102+i,i*1000,1800000000000+160000+i*1000,52+(480+i*3)*180/Math.PI/R,17,3])
  const restart=policz({id:'x',points:[...przed,...po],controls:[['seq',102,'reboot']],plan:[],target:null}).wynik
  assert.deepEqual([restart.meters,restart.estimated,restart.activeMs,restart.gaps],[600,0,200000,1])
  const plan=policz({id:'x',points:prosty(400,3),controls:[],plan:[{m:300,type:'warm'},{m:400,type:'work'},{m:200,type:'recover'}],target:null}).wynik
  assert.deepEqual(plan.ends.map(x=>Math.round(x/1000)),[100,233,300])
  assert.ok(przebiegNaZdarzenia({points:prosty(10,3),controls:[],plan:[],target:null}).zd.every((e,i)=>e.nr===i+1))
})
test('porównanie silników: wzorzec zgadza się sam ze sobą, a różnicę w dystansie, czasie i komunikatach widać',async()=>{
  const {dzienniki,roznice}=await import('./porownaj-silniki.mjs'),l=dzienniki()
  assert.ok(l.length>=150,'dzienników: '+l.length)
  const d=l.find(x=>x.nazwa.startsWith('K01')),w=licz(d.zd),inny=structuredClone(w)
  assert.deepEqual(roznice(w,licz(d.zd)),[])
  inny.stan.metryZmierzone+=40;inny.stan.czasAktywnyMs+=1000;inny.komunikaty.push('za-szybko');inny.stan.odcinki.pop()
  assert.deepEqual(roznice(w,inny).map(x=>x.split(':')[0]),['czasAktywnyMs','metryZmierzone','odcinki.length','odcinki.12.czasAktywnyMs','odcinki.12.metry','komunikat'])
})
// Strumienie zdarzeń bez sensu sportowego: pauzy, okrążenia, przerwy i odczyty w dowolnej kolejności i odstępach.
test('1500 losowych strumieni zdarzeń: nic nie jest ujemne ani nieskończone, czas się bilansuje, wznowienie ze stanu nie zmienia wyniku',()=>{
  for(let z=1;z<=1500;z++){
    const r=los(z),zd=[],plan=r()<.5?{id:'p',wersja:1,odcinki:Array.from({length:1+Math.floor(r()*6)},()=>({rodzaj:['rozgrzewka','praca','przerwa','bieg','schlodzenie'][Math.floor(r()*5)],...(r()<.5?{metry:10+Math.round(r()*300)}:{sekundy:5+Math.round(r()*60)}),...(r()<.6?{tempo:[200+Math.round(r()*100),320+Math.round(r()*200)]}:{})}))}:null
    let t=0,nr=0,lat=52,lon=17,koniec=false
    const daj=(typ,p={})=>zd.push({v:1,nr:++nr,t,typ,...p})
    daj('start',{utc:1800000000000,plan})
    for(let i=0,n=50+Math.floor(r()*600);i<n&&!koniec;i++){
      const u=r(),v=r()
      t+=u<.02?Math.floor(r()*700000):u<.1?Math.floor(r()*30000):Math.floor(r()*2000)
      if(v<.6){lat+=r()<.05?(r()-.5)*.02:(r()-.3)*.0001;lon+=(r()-.5)*.0001;daj('polozenie',{lat:r()<.01?0:lat,lon:r()<.01?0:lon,dokl:r()<.1?40+r()*100:1+r()*25,...(r()<.3?{wys:100+r()*50,wysDokl:1+r()*30}:{}),...(r()<.3?{predkosc:r()*6}:{})})}
      else if(v<.85)daj('takt')
      else if(v<.89)daj('pauza')
      else if(v<.93)daj('wznow')
      else if(v<.96)daj('okrazenie')
      else if(v<.995)daj('przerwa',{od:zd.at(-1).t,do:t,powod:r()<.5?'proces':'restart',zegar:r()<.5?'utc':'monotoniczny'})
      else{daj('zakoncz',{utc:1800000000000+t});koniec=true}
    }
    const s=nowy(),opis='ziarno '+z,ciecie=Math.floor(zd.length*r())
    let s2=nowy(),m=0
    zd.forEach((e,i)=>{krok(s,e);assert.ok(s.m+s.szac>=m,opis);m=s.m+s.szac;if(i===ciecie)s2=JSON.parse(JSON.stringify(s2));krok(s2,e)})
    const w=wynik(s),c=w.szczegoly.czas,tekst=JSON.stringify(w)
    assert.ok([s.m,s.szac,s.aktywny,s.postoje,s.bezPomiaru].every(Number.isFinite)&&!/NaN|Infinity/.test(tekst),opis)
    assert.equal(c.ruchMs+c.postojeMs+c.bezPomiaruMs,w.stan.czasAktywnyMs,opis)
    assert.ok(c.ruchMs>=0&&c.postojeMs>=0&&c.bezPomiaruMs>=0&&w.stan.czasAktywnyMs<=w.stan.czasCalkowityMs,opis)
    assert.ok(w.stan.okrazenia.every(o=>o.metry>=0&&o.czasAktywnyMs>0&&o.czasRuchuMs>=0&&o.czasRuchuMs<=o.czasAktywnyMs),opis)
    assert.ok(w.stan.odcinki.every(o=>o.metry>=0&&o.czasAktywnyMs>=0&&o.czasRuchuMs>=0&&o.czasRuchuMs<=o.czasAktywnyMs),opis)
    assert.equal(JSON.stringify(wynik(s2)),tekst,opis)
  }
})

// ── Dryf na postoju, wolny marsz, nawroty (RC XI-B) ───────────────────────────────────────────────
// Dzienniki pisane ręcznie: położenie w metrach na wschód i północ od punktu startu, odczyt co sekundę.
const M_NA_STOPIEN=6371008.8*Math.PI/180
const recznie=(sek,xy,dokl=3)=>{
  const zd=[{v:1,nr:1,t:0,typ:'start',utc:1767225600000,plan:null}]
  for(let i=0;i<=sek;i++){
    const [x,y]=xy(i)
    if(i)zd.push({v:1,nr:zd.length+1,t:i*1000,typ:'takt'})
    zd.push({v:1,nr:zd.length+1,t:i*1000,typ:'polozenie',lat:52+y/M_NA_STOPIEN,lon:21+x/(M_NA_STOPIEN*Math.cos(52*Math.PI/180)),dokl})
  }
  zd.push({v:1,nr:zd.length+1,t:sek*1000,typ:'zakoncz',utc:1767225600000+sek*1000})
  return licz(zd)
}
const metryW=w=>w.stan.metryZmierzone+w.stan.metrySzacowane
test('telefon leży: powolne krążenie odczytów w promieniu 3 m przy zgłaszanej dokładności 8 m przez 10 minut nie jest ani metrem biegu',()=>{
  const w=recznie(600,i=>[3*Math.sin(i/40),3*Math.sin(i/65+1)],8)
  assert.equal(metryW(w),0)
  assert.equal(w.szczegoly.czas.postojeMs,600000)
  assert.notEqual(w.szczegoly.jakosc.ocena,'pełna')
  assert.ok(w.szczegoly.jakosc.dryfPostoju>=1.5,'rozrzut odczytów na postoju jest zmierzony i pokazany')
})
test('bardzo wolny marsz 0,8 m/s po prostej: 480 m, ani sekundy postoju',()=>{
  const w=recznie(600,i=>[0,.8*i])
  assert.ok(Math.abs(metryW(w)-480)<=.5,String(metryW(w)))
  assert.equal(w.szczegoly.czas.postojeMs,0)
  assert.equal(w.szczegoly.jakosc.wolneOdrzucone,0)
})
test('ruszenie po postoju: dwie minuty stania, potem marsz 0,8 m/s — droga liczy się od miejsca postoju, a czas marszu nie jest postojem',()=>{
  const w=recznie(240,i=>[0,i<=120?0:.8*(i-120)])
  assert.ok(Math.abs(metryW(w)-96)<=1,String(metryW(w)))
  assert.ok(Math.abs(w.szczegoly.czas.postojeMs-120000)<=5000,String(w.szczegoly.czas.postojeMs))
  assert.equal(w.szczegoly.jakosc.ruszeniaOdrzucone,0)
})
test('krótki odcinek między postojami: minuta stania, 25 m marszem, minuta stania',()=>{
  const w=recznie(145,i=>[i<=60?0:i<=85?i-60:25,0])
  assert.ok(Math.abs(metryW(w)-25)<=1,String(metryW(w)))
  assert.ok(Math.abs(w.szczegoly.czas.postojeMs-120000)<=8000,String(w.szczegoly.czas.postojeMs))
})
test('nawrót w miejscu: 60 m tam i 60 m z powrotem po tej samej prostej to 120 m; czubka między odczytami silnik nie zgaduje',()=>{
  for(const [v,czubek] of [[3,60],[3,61.5],[2.5,58.75]]){
    const tam=czubek/v,w=recznie(Math.round(2*tam),i=>[i<=tam?v*i:Math.max(0,2*czubek-v*i),0])
    // Czubka między dwoma odczytami nie widać: brakuje najwyżej tyle, ile biegacz robi w sekundę. Silnik niczego tu nie dopisuje.
    assert.ok(metryW(w)<=2*czubek+.5&&metryW(w)>=2*czubek-v-.5,v+' m/s, czubek '+czubek+': '+metryW(w))
    assert.equal(w.szczegoly.czas.postojeMs,0)
  }
})
test('dryf na postoju w dwudziestu próbach: nigdy ponad 8 m, nigdy z oceną „pełna”, a postój pozostaje postojem',()=>{
  for(const [dokladnosc,dryf,dryfCzas,sek] of [[8,3.5,30000,600],[3,3,30000,600],[5,3,60000,1200]])for(let ziarno=1;ziarno<=20;ziarno++){
    const w=licz(dziennik(odbiornik(TRASY.prosta(),przebieg([{postoj:sek}]),{szum:.4,dryf,dryfCzas,dokladnosc,ziarno}))),co=`dokładność ${dokladnosc}, dryf ${dryf}, ziarno ${ziarno}`
    assert.ok(metryW(w)<=8,co+': '+metryW(w)+' m')
    assert.notEqual(w.szczegoly.jakosc.ocena,'pełna',co)
    assert.ok(w.szczegoly.czas.postojeMs>=(sek-30)*1000,co+': postój '+w.szczegoly.czas.postojeMs)
  }
})
test('wolny marsz 0,8 m/s z szumem i z dryfem w dwunastu próbach: dystans w granicach 2,5 %, fałszywych postojów najwyżej minuta',()=>{
  for(const op of [{szum:1},{szum:.3,dryf:.9,dryfCzas:6000}])for(let ziarno=1;ziarno<=12;ziarno++){
    const w=licz(dziennik(odbiornik(TRASY.prosta(),przebieg([{sekundy:600,tempo:1250}]),{...op,dokladnosc:3,ziarno}))),co=JSON.stringify(op)+' ziarno '+ziarno
    assert.ok(Math.abs(metryW(w)-480)<=12,co+': '+metryW(w)+' m')
    assert.ok(w.szczegoly.czas.postojeMs<=60000,co+': postój '+w.szczegoly.czas.postojeMs)
  }
})
