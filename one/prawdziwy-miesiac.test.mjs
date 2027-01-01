import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {ODCZYTY} from './czeslaw/narzedzia.mjs'
import {bezCzekania} from './convergence/bez-czekania.mjs'

// Trzydzieści dni klubu: trzech trenerów i stu zawodników, dane syntetyczne, wszystko przez HTTP. Zegar jest przesuwany, więc to symulacja
// miesiąca, a nie miesiąc działania serwera. Na Linuksie trwa pół minuty, na wolnym dysku Windows kilka minut, stąd długi limit. Obok serwera próba prowadzi własny zeszyt i na końcu porównuje go z każdym ekranem.
const OD='2026-10-05',DNI=30,TRENERZY=['piotr','tola','marek']
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const pon=d=>dodaj(d,-((new Date(d).getUTCDay()+6)%7))
const los=(...c)=>createHash('sha256').update(c.join('|')).digest().readUInt32BE(0)/2**32
const id32=(...c)=>createHash('sha256').update(c.join('|')).digest('hex').slice(0,32)
const POZIOMY=['początkujący','rekreacyjny','zaawansowany','wyczynowy']
const TYDZIEN=[
  {1:['Spokojny bieg',3000],3:['Trening siłowy',null,30],5:['Spokojny bieg',4000]},
  {1:['Spokojny bieg',6000],2:['Trening siłowy',null,40],3:['Bieg ciągły',8000],6:['Długi bieg',12000]},
  {0:['Spokojny bieg',8000],1:['Interwały',null],2:['Rower',null,60],4:['Bieg ciągły',10000],6:['Długi bieg',22000]},
  {0:['Spokojny bieg',14000],1:['Interwały',null],3:['Spokojny bieg',16000],4:['Trening siłowy',null,50],5:['Podbiegi',12000],6:['Długi bieg',32000]}]
const BUDOWA={kroki:[{rodzaj:'Rozgrzewka',metry:2000},{powtorz:5,kroki:[{rodzaj:'Interwał',metry:1000,cel:{miara:'tempo',od:235,do:245}}],przerwa:{rodzaj:'Trucht',sekundy:120}},{rodzaj:'Schłodzenie',metry:2000}]}

test('miesiąc klubu: trzech trenerów, stu zawodników, a dziennik, plan, kalendarz, raport i panel mówią to samo co zeszyt próby',{timeout:900000},async t=>{
  // Ta sama skala i te same porównania na obu systemach. Na Windows próba nie czeka na dysk po każdym z 36 tysięcy wymuszeń zapisu.
  if(process.platform==='win32'||process.env.BM_BEZ_CZEKANIA)bezCzekania()
  const x=await swiat(t,{teraz:utc(OD+'T05:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s,g=x.g
  g.utworzKonto(SYSTEM,{id:'marek',nazwa:'Konto marek'})
  g.nadajRole('ewa',{org:'bm',konto:'marek',rola:'trener'})
  const Z=[]
  for(let i=1;i<=100;i++){
    const id='z'+String(i).padStart(3,'0'),trener=TRENERZY[i<=45?0:i<=80?1:2]
    g.utworzKonto(SYSTEM,{id,nazwa:'Zawodnik '+i})
    g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
    g.polaczZTrenerem('ewa',{org:'bm',zawodnik:id,trener})
    g.udzielZgody(id,{org:'bm',odbiorca:trener,zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
    Z.push({id,trener,poziom:i%4,wersja:0,dziennik:0,plan:[],wpisy:[],zgoda:true,aktywny:true})
  }
  const sesje=new Map
  const s=async(kto,rola='zawodnik')=>{const k=kto+rola;if(!sesje.has(k))sesje.set(k,await x.wejdz(kto,rola));return sesje.get(k)}
  const naRaz=async(l,f,n=8)=>{for(let i=0;i<l.length;i+=n)await Promise.all(l.slice(i,i+n).map(f))}
  const czynni=()=>Z.filter(z=>z.aktywny)
  const licznik={zlecone:0,wykonane:0,pominiete:0,poprawki:0,starty:0,przerwy:0,odmowy:0}
  async function zaplanuj(z,tydz){
    for(const [i,[typ,metry,minuty]] of Object.entries(TYDZIEN[z.poziom])){
      const data=dodaj(tydz,+i),q={cel:z.id,id:null,wersja:z.wersja,data,typ,metry,...(minuty?{minuty}:{}),...(typ==='Interwały'?{budowa:BUDOWA}:{})}
      const w=await ok('zlecBieg',q,await s(z.trener,'trener'))
      z.wersja++
      z.plan.push({id:w.id,data,typ,metry:typ==='Interwały'?9000:metry,minuty})
      licznik.zlecone++
    }
  }
  async function trenuj(z,d){
    for(const j of z.plan.filter(j=>j.data===d&&!j.usuniety)){
      if(z.przerwa&&d>=z.przerwa[0]&&d<=z.przerwa[1]||los(z.id,d,'czy')<.14){licznik.pominiete++;continue}
      if(j.minuty){
        const minuty=Math.max(5,Math.round(j.minuty*(.8+.4*los(z.id,d,'m')))),id=id32(z.id,d,j.typ)
        await ok('zapiszAktywnosc',{id,wersja:0,rodzaj:j.typ,dzien:d,minuty,metry:null},await s(z.id))
        z.wpisy.push({d,grupa:j.typ==='Rower'?'rower':'sila',id,czas:minuty*60,metry:0})
      }else{
        const metry=Math.round(j.metry*(.9+.2*los(z.id,d,'m'))),czas=Math.round(metry*(.36-.03*z.poziom))
        await ok('zapiszReczny',{utc:utc(d+'T05:30:00Z')+z.poziom*60000,metry,czas,wersja:z.dziennik,potwierdzam:true},await s(z.id))
        z.dziennik=(await ok('porownaj',{},await s(z.id))).wersja
        z.wpisy.push({d,grupa:'bieg',metry,czas})
      }
      j.zrobiony=true
      licznik.wykonane++
    }
  }
  const zmiana=co=>{for(const [k] of sesje)if(co(k))sesje.delete(k)}
  for(let n=0;n<DNI;n++){
    const d=dodaj(OD,n)
    x.czas(utc(d+'T18:00:00Z'))
    sesje.clear()
    if(n%7===0)await naRaz(czynni().filter(z=>z.zgoda),z=>zaplanuj(z,d))
    // Urlop zapisany dzień wcześniej. Plan się przez to sam nie zmienia.
    if(n===8)await naRaz(Z.filter((_,i)=>i%9===4),async z=>{z.przerwa=[dodaj(d,1),dodaj(d,6)];await ok('zapiszTeczke',{rodzaj:'przerwa',id:id32(z.id,'urlop'),wersja:0,dane:{rodzaj:'Wyjazd',od:z.przerwa[0],do:z.przerwa[1],nazwa:''}},await s(z.id));licznik.przerwy++})
    if(n===10)await naRaz(Z.filter((_,i)=>i%5===2),async z=>{await ok('zapiszStart',{id:id32(z.id,'start'),wersja:0,nazwa:'Bieg jesienny',dzien:'2026-10-25',metry:10000,cel:3000},await s(z.id));z.start=true;licznik.starty++})
    // Trener przesuwa dwa dalsze treningi naraz.
    if(n===15)await naRaz(czynni().filter((z,i)=>i%10===3),async z=>{
      const l=z.plan.filter(j=>j.data>d).slice(0,2),q={cel:z.id,wersja:z.wersja,id:l.map(j=>j.id),co:'objetosc',procent:80},sesja=await s(z.trener,'trener'),p=await ok('podgladZmian',q,sesja)
      if(!p.ile)return
      z.wersja=(await ok('zmienWiele',{...q,podpis:p.podpis},sesja)).do
      for(const w of p.zmiany){const j=z.plan.find(v=>v.id===w.id);j.metry=w.metry;j.minuty=w.minuty}
      licznik.poprawki++
    })
    if(n===17){
      // Zmiana trenera: nowy nie dziedziczy zgody, więc dopóki zawodnik jej nie da, nie widzi niczego.
      for(const z of Z.slice(0,3)){
        g.zmienTrenera('ewa',{org:'bm',zawodnik:z.id,z:'piotr',na:'marek'})
        z.trener='marek';z.zgoda=false
      }
      for(const z of Z.slice(50,54)){g.cofnijZgody(z.id,{org:'bm',odbiorca:'tola',zakresy:['plan','treningi','odczucia']});z.zgoda=false}
      sesje.clear()
      for(const z of [...Z.slice(0,3),...Z.slice(50,54)]){
        for(const typ of ['tydzienPlanu','treningi','raportTreningow','kalendarzOkresu','teczka'])
          assert.equal((await post(typ,{cel:z.id,...(typ==='teczka'?{rodzaj:'sprzet'}:['raportTreningow','kalendarzOkresu'].includes(typ)?{od:OD,do:d}:{})},await s(z.trener,'trener'))).s,403,z.id+' '+typ)
        licznik.odmowy+=5
      }
    }
    if(n===21)for(const z of Z.slice(97)){
      g.odbierzRole('ewa',{org:'bm',konto:z.id,rola:'zawodnik',powod:'zmiana klubu'})
      z.aktywny=z.zgoda=false
      sesje.clear()
    }
    await naRaz(czynni(),z=>trenuj(z,d))
    // Poprawka wpisu z tego samego dnia.
    if(n%6===5)await naRaz(czynni().filter((z,i)=>i%7===1),async z=>{
      const w=z.wpisy.findLast(w=>w.id&&!w.poprawiony)
      if(!w)return
      await ok('zapiszAktywnosc',{id:w.id,wersja:1,rodzaj:w.grupa==='rower'?'Rower':'Trening siłowy',dzien:w.d,minuty:w.czas/60+5,metry:null},await s(z.id))
      w.czas+=300;w.poprawiony=true
      licznik.poprawki++
    })
  }
  const koniec=dodaj(OD,DNI-1),suma=(z,g,a=OD,b=koniec)=>{const l=z.wpisy.filter(w=>w.grupa===g&&w.d>=a&&w.d<=b);return [l.length,l.reduce((n,w)=>n+w.metry,0),l.reduce((n,w)=>n+w.czas,0)]}
  assert.ok(licznik.zlecone>1500&&licznik.wykonane>1200&&licznik.pominiete>150&&licznik.poprawki>20&&licznik.starty===20&&licznik.przerwy===11,JSON.stringify(licznik))
  await x.restart()
  sesje.clear()
  // Każdy ekran osobno, a wzorcem jest zeszyt próby. Dwie odpowiedzi serwera zgodne ze sobą nie wystarczą.
  await naRaz(czynni(),async z=>{
    const ja=await s(z.id),r=await ok('raportTreningow',{od:OD,do:koniec},ja),k=await ok('kalendarzOkresu',{od:OD,do:koniec},ja)
    for(const gr of ['bieg','rower','sila'])assert.deepEqual([r.grupy[gr].ile,r.grupy[gr].metry??0,r.grupy[gr].czas],suma(z,gr),z.id+' raport '+gr)
    const wszystkie=z.plan.filter(j=>j.data<=koniec),plan=!z.zgoda?[]:wszystkie
    // Po zmianie trenera albo cofnięciu zgody dawny plan nie znika z kalendarza zawodnika, tylko przestaje być planem obecnego trenera.
    assert.deepEqual(k.dawne.map(j=>j.data+j.typ).sort(),!z.zgoda?wszystkie.map(j=>j.data+j.typ).sort():[],z.id+' wcześniejsza współpraca')
    assert.deepEqual([r.plan.jednostek,r.plan.wykonane],[plan.length,plan.filter(j=>j.zrobiony).length],z.id+' plan i wykonanie')
    assert.equal(Object.values(k.dni).flatMap(v=>v.plan).length,plan.length,z.id+' jednostki kalendarza')
    for(const w of k.tygodnie)assert.equal(w.bieg.metry,suma(z,'bieg',w.od,dodaj(w.od,6))[1],z.id+' tydzień kalendarza '+w.od)
    assert.equal(k.tygodnie.reduce((n,w)=>n+w.plan.wykonane,0),r.plan.wykonane,z.id+' kalendarz i raport')
    assert.equal(k.starty.length,z.start?1:0)
    if(!z.zgoda)return
    const rt=await ok('raportTreningow',{cel:z.id,od:OD,do:koniec},await s(z.trener,'trener')),{podopieczny,...bez}=rt
    assert.deepEqual(bez,r,z.id+': trener widzi te same liczby')
  })
  for(const tr of TRENERZY){
    const swoi=Z.filter(z=>z.trener===tr&&z.zgoda),sesja=await s(tr,'trener'),osoby=[]
    let p
    for(let strona=0;!p||strona<p.stron;strona++){p=await ok('panelTrenera',{strona,sortuj:'nazwa'},sesja);osoby.push(...p.osoby)}
    // Ania i Ela to dwie stałe osoby świata próby. Prowadzi je Piotr i nic nie trenują.
    const obce=osoby.filter(o=>!o.id.startsWith('z')).map(o=>o.id).sort()
    assert.deepEqual(obce,tr==='piotr'?['ania','ela']:[])
    assert.deepEqual(osoby.map(o=>o.id).filter(i=>i.startsWith('z')).sort(),swoi.map(z=>z.id).sort(),tr+': każdy raz i nikt obcy')
    for(const o of osoby.filter(o=>o.id.startsWith('z'))){
      const z=Z.find(v=>v.id===o.id),tyg=pon(koniec)
      assert.deepEqual([o.tydzien.grupy.bieg.ile,o.tydzien.grupy.bieg.metry??0],suma(z,'bieg',tyg).slice(0,2),z.id+' panel')
      assert.equal(o.tydzien.plan.wykonane,z.plan.filter(j=>j.data>=tyg&&j.zrobiony).length,z.id+' panel, wykonane')
    }
    assert.equal(ODCZYTY.zespol.wynik(await ok('panelTrenera',{},sesja)).liczba,osoby.length,'Wiesław liczy z tej samej odpowiedzi')
  }
  // Po odejściu z klubu konto nie wchodzi już do niego jako zawodnik, a były trener nie widzi historii.
  for(const z of Z.slice(97))assert.equal((await post('raportTreningow',{cel:z.id,od:OD,do:koniec},await s('marek','trener'))).s,403)
  t.diagnostic(JSON.stringify(licznik))
})
