import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gra,naped,ruch,tryby,petla,kolejkaObrazu,rysujeProcesor} from './gra.mjs'
test('symulatory nie przyjmują ujemnych lub brakujących danych',()=>{
  assert.equal(naped('bieg',144).ms,3)
  assert.equal(naped('rower',100).wat,210)
  for(const x of [NaN,-1,Infinity,221,null]) assert.throws(()=>naped('bieg',x))
})
test('Stop kończy sesję, pauza zatrzymuje zegar i zdarzenia',()=>{
  const g=gra()
  g.akcja('start')
  g.krok(.3,4)
  g.akcja('pauza')
  g.krok(.3,4)
  assert.equal(g.s.t,.3)
  g.akcja('start')
  g.krok(.51,4)
  assert.equal(g.s.stan,'pauza')
  g.akcja('stop')
  g.akcja('start')
  assert.equal(g.s.stan,'koniec')
})
test('kolizja, podskok i obejście liczą się tylko raz',()=>{
  for(const a of ['skok','prawo','brak']){
    const g=gra()
    g.akcja('start')
    for(let i=0;i<37;i++) g.krok(.5,4)
    g.akcja(a)
    g.krok(.5,4)
    assert.equal(g.s.wynik,a==='brak'?20:45)
    assert.equal(g.s.ominiete,a==='brak'?1:0)
  }
})
test('przejście wszystkich odcinków i spokojne warianty',()=>{
  for(const t of tryby){
    const g=gra(t,true)
    g.akcja('start')
    for(let i=0;i<30000;i++) g.krok(1/60,6)
    assert.equal(g.s.m,petla)
    assert.equal(g.s.bramy,4)
    assert.equal(g.s.stan,'koniec')
    assert.notEqual(g.naTrasie(2).typ,'skok')
    if(t==='dzieci') assert.ok(g.s.t>330)
  }
})
test('kalibracja, stabilność, utrata i ponowna kalibracja',()=>{
  for(const blad of [{osoby:2},{jakosc:.849},{x:NaN},{gest:'obcy'},{t:100}]){
    const r=ruch()
    const pakiet=(t,p={})=>r.odczyt({t,osoby:1,gest:'stoj',kadencja:0,x:0,jakosc:.95,...p},t)
    for(let i=0;i<15;i++) assert.equal(pakiet(i*50).stan,'kalibracja')
    assert.equal(pakiet(800,{x:.3}).gest,null)
    assert.equal(pakiet(900,{x:.3}).gest,'prawo')
    assert.equal(pakiet(950,{x:.3}).gest,null)
    assert.equal(pakiet(1000,{gest:'bieg',kadencja:144}).ms,3)
    assert.equal(pakiet(1050,blad).stan,'utrata')
    assert.equal(pakiet(1100).stan,'kalibracja')
    assert.equal(r.sprawdz(1400).stan,'utrata')
  }
})

test('serwer wystawia model lokalnie, bez dostępu do plików nadrzędnych',async t=>{
  const {serwer}=await import('./serwer.mjs')
  const s=serwer()
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok))
  t.after(()=>{s.close();s.closeAllConnections()})
  const baza='http://127.0.0.1:'+s.address().port
  const w=await fetch(baza)
  assert.equal(w.status,200)
  assert.match(w.headers.get('permissions-policy'),/camera=\(\)/)
  assert.match(w.headers.get('content-security-policy'),/default-src 'none'/)
  const html=await w.text()
  assert.match(html,/id="cz-postac"/)
  assert.doesNotMatch(html,/https?:|<iframe/)
  for(const f of ['three.module.js','three.core.js','start.mjs','swiat.mjs','postac.mjs','logo.png','postac.css']){
    const plik=await fetch(baza+'/'+f)
    assert.equal(plik.status,200)
    await plik.arrayBuffer()
  }
  for(const f of ['sb.js','node_modules/three/package.json','serwer.mjs','../zawodnik.html','?konto=1']){
    assert.equal((await fetch(baza+'/'+f)).status,404)
  }
})
test('zmiana toru jest ciągła, długa seria powrotów nie nalicza po Stop',()=>{
  for(let i=0;i<1000;i++){
    const g=gra()
    g.akcja('start')
    for(let n=0;n<6;n++)g.akcja('lewo')
    g.krok(.05,3)
    assert.ok(g.s.x<0&&g.s.x>-1)
    g.akcja('stop')
    const koniec={...g.s}
    for(const a of ['lewo','skok','start','pauza','prawo']){
      g.akcja(a)
      g.krok(.1,10)
    }
    assert.deepEqual(g.s,koniec)
  }
})
test('adapter nie dopisuje ruchu przy braku kalibracji lub przerwie',()=>{
  const a=ruch()
  const b={osoby:1,gest:'bieg',kadencja:144,x:0,jakosc:1}
  for(let i=0;i<20;i++) assert.equal(a.odczyt({...b,t:i*40},i*40).ms,0)
  for(let i=0;i<15;i++) a.odczyt({...b,t:900+i*40,gest:'stoj',kadencja:0},900+i*40)
  assert.equal(a.odczyt({...b,t:1500},1500).ms,3)
  assert.equal(a.odczyt({...b,t:1900},1900).ms,0)
})

test('Meta w połowie ostatniej klatki rozlicza tylko czas na trasie',()=>{
  const g=gra()
  g.akcja('start')
  for(let i=0;i<1000&&g.s.stan==='gra';i++)g.krok(.45,7)
  assert.equal(g.s.m,800)
  assert.ok(Math.abs(g.s.t-800/7)<1e-8)
  assert.equal(g.s.bramy,4)
})
test('Po 1 m opóźnienie zatrzymuje grę, bez nadrabiania dystansu i podwójnych punktów',()=>{
  const g=gra()
  g.akcja('start')
  g.krok(.4,3.125)
  assert.equal(Math.floor(g.s.m),1)
  assert.equal(g.krok(.501,3.125),'przerwa')
  assert.equal(g.s.stan,'pauza')
  for(let i=0;i<5000;i++)g.krok(.1,3.125)
  assert.equal(g.s.m,1.25)
  g.akcja('start')
  for(let i=0;i<16;i++)g.krok(.5,3.125)
  assert.equal(g.s.wynik,10)
  assert.equal(g.s.m,26.25)
})

test('GPU nie blokuje wątku, nie gromadzi znaczników i odrzuca utracony kontekst',()=>{
  let stan=0,utrata=false,n=0
  const zwolnione=[]
  const gl={TIMEOUT_EXPIRED:0,ALREADY_SIGNALED:1,CONDITION_SATISFIED:2,SYNC_GPU_COMMANDS_COMPLETE:3,
    isContextLost:()=>utrata,
    fenceSync:(rodzaj,flagi)=>{
      assert.equal(rodzaj,3)
      assert.equal(flagi,0)
      return ++n
    },
    clientWaitSync:(id,flagi,czas)=>{
      assert.deepEqual([id,flagi,czas],[n,0,0])
      return stan
    },
    deleteSync:id=>zwolnione.push(id)}
  const k=kolejkaObrazu(gl)
  assert.ok(k.gotowa())
  k.wyslano()
  for(let i=0;i<100;i++)assert.equal(k.gotowa(),false)
  assert.deepEqual(zwolnione,[])
  stan=1
  assert.ok(k.gotowa())
  k.wyslano()
  k.wyslano()
  stan=2
  assert.ok(k.gotowa())
  k.wyslano()
  utrata=true
  assert.equal(k.gotowa(),false)
  utrata=false
  k.wyslano()
  k.zwolnij()
  k.zwolnij()
  assert.deepEqual(zwolnione,[1,2,3,5])
})

test('Bez karty graficznej World to rozpoznaje, a z kartą nie odbiera jakości',()=>{
  const oddane=[]
  const gl=(nazwa,rozszerzenie=true)=>()=>({RENDERER:1,
    getExtension:x=>x==='WEBGL_lose_context'?{loseContext:()=>oddane.push(nazwa)}:rozszerzenie?{UNMASKED_RENDERER_WEBGL:2}:null,
    getParameter:p=>p===(rozszerzenie?2:1)?nazwa:'inny parametr'})
  assert.equal(rysujeProcesor(()=>null),true)
  assert.equal(rysujeProcesor(()=>{throw Error()}),true)
  const bez=['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'ANGLE (Mesa, llvmpipe (LLVM 17.0.6, 256 bits), OpenGL 4.5)','ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)']
  const karty=['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)','ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)',
    'Adreno (TM) 640','Mali-G78 MP14','Xclipse 920','Apple GPU','WebKit WebGL']
  for(const nazwa of bez)assert.equal(rysujeProcesor(gl(nazwa)),true,nazwa)
  for(const nazwa of karty)assert.equal(rysujeProcesor(gl(nazwa)),false,nazwa)
  assert.equal(rysujeProcesor(gl('Mesa llvmpipe',false)),true)
  assert.equal(rysujeProcesor(gl(undefined)),false)
  assert.equal(oddane.length,bez.length+karty.length+2)
})
test('Limit 500 ms jest taki sam bez względu na to, co rysuje obraz',()=>{
  for(const [dt,stan] of [[.5,'gra'],[.501,'pauza']]){
    const g=gra()
    g.akcja('start')
    g.krok(dt,4)
    assert.equal(g.s.stan,stan)
  }
})
test('Bezczynność, Stop i spóźniona klatka nie wznawiają pętli World',async()=>{
  const {petlaKlatek}=await import('./gra.mjs')
  const kolejka=new Map(),odczyty=[]
  let nr=0
  const p=petlaKlatek(t=>{
    odczyty.push(t)
    if(t===200)p.stop()
  },f=>{kolejka.set(++nr,f);return nr},id=>kolejka.delete(id))
  const klatka=t=>{
    assert.equal(kolejka.size,1)
    const [id,f]=kolejka.entries().next().value
    kolejka.delete(id)
    f(t)
  }
  assert.equal(kolejka.size,0)
  p.start()
  p.start()
  klatka(10)
  const zalegla=kolejka.values().next().value
  p.stop()
  p.stop()
  assert.equal(kolejka.size,0)
  p.start()
  zalegla(30)
  klatka(100)
  klatka(200)
  assert.deepEqual(odczyty,[10,100,200])
  assert.equal(kolejka.size,0)
  for(let i=0;i<1000;i++){p.start();p.stop()}
  assert.equal(kolejka.size,0)
})

test('Ślad World odróżnia przerwę RAF, zwłokę callbacku i serię odrzuconych klatek',async()=>{
  const {sladKlatek}=await import('./gra.mjs')
  const s=sladKlatek()
  s.krok(20,25,0,0,0,0,0)
  s.krok(40,47,20,0,1,3,2)
  assert.deepEqual(s.odczyt(),[])
  s.krok(640,651,40,0,2,4,706)
  assert.deepEqual(s.odczyt(),[{m:706,raf:600,krok:600,realnie:604,zwloka:11,pominiete:0,logika:2,render:4}])
  s.wznow()
  s.krok(1500,1505,0,0,0,0,706)
  assert.equal(s.odczyt().length,1)
  s.krok(1520,1525,1000,25,1,1,707)
  assert.equal(s.odczyt()[1].pominiete,25)
  assert.equal(s.odczyt()[1].raf,20)
  for(let i=1;i<=100;i++)s.krok(1520+600*i,1521+600*i,920+600*i,0,3,4,i)
  assert.equal(s.odczyt().length,5)
  assert.equal(s.odczyt().at(-1).m,100)
})

test('Spóźniony znacznik pierwszej ramki nie dolicza rozruchu, przerwa w grze nadal zatrzymuje',async()=>{
  const {czasKlatki}=await import('./gra.mjs')
  const g=gra()
  g.akcja('start')
  const pierwszy=czasKlatki(634,1374.8,0)
  assert.equal(pierwszy.dt,0)
  assert.equal(pierwszy.baza,1374.8)
  const stary=czasKlatki(1300,1376,pierwszy.baza)
  assert.deepEqual(stary,pierwszy)
  const drugi=czasKlatki(1399.6,1400.6,stary.baza)
  assert.ok(Math.abs(drugi.dt-.0248)<1e-9)
  g.krok(drugi.dt,3)
  assert.equal(g.s.stan,'gra')
  assert.equal(czasKlatki(1900,1901,1400).dt,.5)
  const przerwa=czasKlatki(1999.6,2001,1399.6)
  assert.equal(g.krok(przerwa.dt,3),'przerwa')
  assert.equal(g.s.stan,'pauza')
})

test('613 i 198 m • odtworzenie zegarów Chrome z PERFORMANCE_REPORT bez doliczania dystansu',async()=>{
  const {sladKlatek,czasKlatki}=await import('./gra.mjs')
  const s=sladKlatek(),g=gra()
  function pauza(m,t,ostatni,wzorzec){
    g.akcja('start')
    g.s.m=m
    const przed={...g.s}
    assert.equal(s.wzorzec(),wzorzec)
    assert.equal(g.krok(czasKlatki(t,t,ostatni).dt,4),'przerwa')
    assert.deepEqual(g.s,{...przed,stan:'pauza'})
    s.wznow()
    assert.equal(s.wzorzec(),null)
  }
  s.krok(1499.5,1500.8,1000,29,.6,3.9,613)
  s.krok(1516.1,1517.4,1000,30,.6,3.9,613)
  pauza(613,1516.1,1000,'pominięcia renderera')
  s.krok(2216.5,2217.1,2000,12,.2,1.8,197)
  s.krok(2250.2,2892.9,2000,13,.2,1.8,197)
  assert.equal(s.wzorzec(),null)
  s.krok(2898.9,2899.7,2250.2,0,.2,1.5,198)
  pauza(198,2898.9,2250.2,'opóźnione wejście poprzedniej klatki')
  s.krok(3000,3001,3000,0,0,0,0)
  s.krok(3500,3501,3000,0,0,0,0)
  assert.equal(s.wzorzec(),null)
  s.krok(4100,4101,3500,0,0,0,0)
  assert.equal(s.wzorzec(),'przerwa między wywołaniami')
})

import {regulator} from './gra.mjs'
for(const [tryb,max] of Object.entries({przygoda:22,trening:30,dzieci:8.5,rower:54})){
  test(tryb+' • cel, narastanie, hamowanie i bezpieczne wznowienie',()=>{
    const r=regulator(tryb)
    assert.equal(r.predkosc,0)
    r.ustaw(200)
    assert.equal(r.cel,max)
    const v=r.krok(.1,true)
    assert.ok(v>0&&v<max/3.6)
    for(let i=0;i<130;i++)r.krok(.1,true)
    assert.equal(r.predkosc,max)
    r.ustaw(3.2)
    assert.equal(r.cel,3)
    r.krok(.1,true)
    assert.ok(r.predkosc>3&&r.predkosc<max)
    for(let i=0;i<130;i++)r.krok(.1,false)
    assert.equal(r.predkosc,0)
    assert.ok(r.krok(.5,true)>0)
    assert.equal(r.krok(.500001,true),0)
    assert.equal(r.predkosc,0)
    assert.throws(()=>r.ustaw(NaN))
    r.ustaw(-10)
    assert.equal(r.cel,1)
  })
}
test('Sterowanie nie zależy od liczby klatek i nie podwaja obręczy po pauzie',()=>{
  for(const hz of [2,10,30,60,120]){
    const r=regulator('przygoda'),g=gra()
    g.akcja('start')
    for(let i=0;i<10*hz;i++)g.krok(1/hz,r.krok(1/hz,i<9*hz))
    // 3 s rozpędzania, 6 s po 12 km/h, 1 s hamowania do 6 km/h.
    assert.ok(Math.abs(g.s.m-27.5)<1e-8)
    assert.equal(g.s.wynik,10)
    const m=g.s.m
    assert.equal(g.krok(.501,r.krok(.501,true)),'przerwa')
    assert.equal(g.s.m,m)
    g.akcja('start')
    g.krok(.1,r.krok(.1,false))
    assert.equal(g.s.m,m)
    assert.equal(g.s.wynik,10)
  }
})
test('Cała trasa • najwyższa prędkość w każdym trybie, 4 bramy i niezmienny wynik',()=>{
  for(const t of tryby){
    const g=gra(t),r=regulator(t)
    r.ustaw(r.max)
    g.akcja('start')
    const e=[]
    for(let i=0;i<5000&&g.s.stan==='gra';i++){
      const wynik=g.krok(.25,r.krok(.25,true))
      if(wynik)e.push(wynik)
    }
    assert.equal(g.s.m,800)
    assert.equal(g.s.bramy,4)
    assert.equal(g.s.wynik,200+g.s.monety*10+e.filter(x=>x==='sukces').length*25)
    assert.equal(g.s.stan,'koniec')
  }
})

test('650 ms zatrzymuje jedną pętlę, odmontowanie nie wskrzesza starej klatki',async()=>{
 const {petlaKlatek,czasKlatki}=await import('./gra.mjs')
 const q=new Map(),g=gra('trening')
 let id=0,last=0
 const petla=petlaKlatek(t=>{
  const {dt}=czasKlatki(t,t,last)
  last=t
  if(g.krok(dt,3)==='przerwa')petla.stop()
 },f=>{q.set(++id,f);return id},n=>q.delete(n))
 const start=()=>{last=0;g.akcja('start');petla.start();petla.start()}
 const next=t=>{assert.equal(q.size,1);const f=q.get(id);q.delete(id);f(t);return f}
 start();next(10);next(510)
 const m=g.s.m,czas=g.s.t
 assert.equal(m,1.5)
 const stara=next(1160)
 assert.equal(g.s.stan,'pauza')
 assert.equal(q.size,0)
 assert.equal(g.s.t,czas)
 assert.equal(g.s.m,m)
 start();stara(1600);next(4000)
 assert.equal(g.s.m,m)
 petla.stop();petla.stop()
 assert.equal(q.size,0)
})
