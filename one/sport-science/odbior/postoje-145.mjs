// Przerwy w staniu i podział na powtórzenia (odbiór 1.4.5). Uruchomienie: KOPIA=<katalog z wydaniem One> [WYNIK=plik.json] node postoje-145.mjs
// Każdy bieg powstaje w generatorze wydania (swiat-przebieg.mjs) i jest czytany trzy razy: z okrążeniami wciskanymi ręcznie, bez LAP i z jednym LAP na całość.
// Oczekiwanie wynika z rozpisu biegu: liczba powtórzeń, średni czas i dystans powtórzenia, średni czas przerwy. Tolerancja: z LAP 1 s i 1,5%, bez LAP 5 s i 3%.
// Dane syntetyczne, ziarno stałe. Niczego nie zmienia. Generator nie symuluje pływania GPS w staniu ani automatycznej pauzy zegarka.
import {writeFileSync} from 'node:fs'
const K=process.env.KOPIA,{swiatPrzebiegu,doFit}=await import(K+'/one/swiat-przebieg.mjs'),{czytajPrzebieg,przebieg}=await import(K+'/one/przebieg.mjs'),{podzial,planIWykonanie}=await import(K+'/one/interwaly.mjs')
const tempo=t=>{const [m,s]=t.split(':');return 1000/(+m*60+ +s)}
// seria: ile powtórzeń po s sekund w tempie na km; przerwa: lista kroków {s, v (m/s), stop?}. Rozgrzewka i schłodzenie w podanym tempie albo wcale.
const seria=({ile,s,po,przerwa,rozgrzewka=['7:00',900],schlodzenie=['7:10',600],zmiana=0})=>[...(rozgrzewka?[{s:rozgrzewka[1],v:tempo(rozgrzewka[0])}]:[]),
  ...Array.from({length:ile},(_,i)=>[{s,v:tempo(po)*(1+zmiana*i),praca:true},...(i<ile-1?przerwa:[])]).flat(),...(schlodzenie?[{s:schlodzenie[1],v:tempo(schlodzenie[0])}]:[])]
const stoi=s=>[{s,v:0}],B=(nazwa,o,inne={})=>({nazwa,kroki:seria(o),ile:o.ile,s:o.s,metry:o.s*tempo(o.po)*(1+(o.zmiana??0)*(o.ile-1)/2),przerwa:o.przerwa.reduce((a,x)=>a+x.s,0),...inne})
const BIEGI=[
  B('5 × 1000 m po 4:00/km, przerwa 90 s w staniu',{ile:5,s:240,po:'4:00',przerwa:stoi(90)}),
  B('5 × 1000 m po 4:00/km, przerwa 30 s w staniu',{ile:5,s:240,po:'4:00',przerwa:stoi(30)}),
  B('6 × 1000 m po 4:00/km, przerwa 180 s w staniu',{ile:6,s:240,po:'4:00',przerwa:stoi(180)}),
  B('3 × 1000 m po 4:00/km, przerwa 60 s w staniu',{ile:3,s:240,po:'4:00',przerwa:stoi(60)}),
  B('2 × 2000 m po 4:30/km, przerwa 120 s w staniu',{ile:2,s:540,po:'4:30',przerwa:stoi(120)}),
  B('10 × 400 m po 4:00/km, przerwa 60 s w staniu',{ile:10,s:96,po:'4:00',przerwa:stoi(60)}),
  B('8 × 200 m po 3:20/km, przerwa 60 s w staniu',{ile:8,s:40,po:'3:20',przerwa:stoi(60)}),
  B('4 × 2000 m po 4:30/km, przerwa 120 s w staniu',{ile:4,s:540,po:'4:30',przerwa:stoi(120)}),
  B('5 × 1000 m po 4:00/km, przerwa 45 s w staniu i 45 s marszu',{ile:5,s:240,po:'4:00',przerwa:[{s:45,v:0},{s:45,v:1.5}]}),
  B('5 × 1000 m po 4:00/km, przerwa 90 s z zatrzymanym stoperem',{ile:5,s:240,po:'4:00',przerwa:[{s:90,stop:true}]},{stoper:true}),
  B('5 × 1000 m po 4:00/km, przerwa 90 s w staniu, bez rozgrzewki i schłodzenia',{ile:5,s:240,po:'4:00',przerwa:stoi(90),rozgrzewka:null,schlodzenie:null}),
  B('5 × 1000 m coraz szybciej (od 4:10/km, co powtórzenie 2%), przerwa 90 s w staniu',{ile:5,s:240,po:'4:10',przerwa:stoi(90),zmiana:.02}),
  B('5 × 3 min po 5:30/km przy rozgrzewce 7:00/km, przerwa 90 s w staniu',{ile:5,s:180,po:'5:30',przerwa:stoi(90)}),
  B('5 × 3 min po 5:45/km przy rozgrzewce 6:15/km (różnica 9%), przerwa 90 s w staniu',{ile:5,s:180,po:'5:45',przerwa:stoi(90),rozgrzewka:['6:15',900],schlodzenie:['6:20',600]}),
  B('6 × 1000 m po 4:00/km, przerwa 120 s w truchcie 7:00/km (kontrola)',{ile:6,s:240,po:'4:00',przerwa:[{s:120,v:tempo('7:00')}]}),
  {nazwa:'bieg ciągły 10 km po 5:30/km z trzema postojami po 45 s (kontrola: to nie interwały)',kroki:[{s:825,v:tempo('5:30')},{s:45,v:0},{s:825,v:tempo('5:30')},{s:45,v:0},{s:825,v:tempo('5:30')},{s:45,v:0},{s:825,v:tempo('5:30')}],ile:0},
  {nazwa:'bieg ciągły 40 min po 5:30/km z jednym postojem 120 s (kontrola: to nie interwały)',kroki:[{s:1200,v:tempo('5:30')},{s:120,v:0},{s:1200,v:tempo('5:30')}],ile:0}]
const sr=l=>l.reduce((a,x)=>a+x,0)/l.length,wynik=[]
for(const b of BIEGI){
  const swiat=swiatPrzebiegu(b.kroki.map(x=>({...x,lap:true})),{ziarno:11}),koniec=swiat.probki.at(-1).t
  for(const [zapis,lapy] of [['z LAP',swiat.lapy],['bez LAP',[]],['jeden LAP na całość',[{od:0,do:koniec,rodzaj:'koniec'}]]]){
    const w={bieg:b.nazwa,zapis,oczekiwane:b.ile?{powtorzen:b.ile,czas:b.s,metry:Math.round(b.metry),przerwa:b.przerwa}:'brak podziału'}
    try{
      const d=podzial(przebieg(czytajPrzebieg(doFit({...swiat,lapy}),'bieg.fit'))),p=d?.powtorzenia??[],prz=p.map(x=>x.przerwa).filter(Boolean)
      w.jest=d?{skad:d.skad,powtorzen:p.length,czas:Math.round(sr(p.map(x=>x.czas))),metry:Math.round(sr(p.map(x=>x.metry))),przerwa:prz.length?Math.round(sr(prz.map(x=>x.czas))):null,przerw:prz.length,metryPrzerwy:prz.length?Math.round(sr(prz.map(x=>x.metry))):null}:'brak podziału'
      const tS=zapis==='z LAP'?1:5,tM=zapis==='z LAP'?.015:.03
      // Przy zatrzymanym stoperze zegarek nie zapisuje przerwy, więc jej czasu w pliku nie ma: liczy się tylko liczba i długość powtórzeń.
      w.ok=b.ile?!!d&&p.length===b.ile&&Math.abs(w.jest.czas-b.s)<=tS&&Math.abs(w.jest.metry-b.metry)<=b.metry*tM&&prz.length===b.ile-1&&(b.stoper||Math.abs(w.jest.przerwa-b.przerwa)<=tS):!d
      if(b.ile&&d){
        const pl=planIWykonanie([{rodzaj:'Interwał',powtorzenia:b.ile,sekundy:b.s,przerwaS:b.przerwa}],d)
        w.plan=pl?pl.zgodne?'zgodne '+pl.jest+'/'+pl.plan:'niezgodne: plan '+pl.plan+', w zapisie '+pl.jest:'brak porównania'
      }
    }catch(e){w.jest='BŁĄD: '+e.message;w.ok=false}
    wynik.push(w)
  }
}
if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(wynik,null,1))
for(const w of wynik)console.log((w.ok?'PASS ':'FAIL ')+w.zapis.padEnd(20)+w.bieg+' → '+(typeof w.jest==='string'?w.jest:w.jest.skad+', '+w.jest.powtorzen+' powt., śr. '+w.jest.czas+' s i '+w.jest.metry+' m, przerwa '+w.jest.przerwa+' s')+(w.plan?' | plan: '+w.plan:''))
console.log('RAZEM '+wynik.filter(w=>w.ok).length+'/'+wynik.length)
