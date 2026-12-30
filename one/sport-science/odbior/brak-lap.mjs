// Sportowa interpretacja pliku FIT bez wiadomości LAP (1.4.5). Uruchomienie: KOPIA=<katalog z wydaniem One> node brak-lap.mjs
// Ten sam bieg zapisujemy trzy razy: z okrążeniami, bez żadnego LAP i z jednym LAP na cały bieg (tak kończy zapis wiele zegarków bez wciskania przycisku).
// Sprawdzamy, co z tego wynika dla liczb: dystans, czas, ruch, kilometry, podział na powtórzenia. Dane syntetyczne, ziarno stałe. Niczego nie zmienia.
const K=process.env.KOPIA,{swiatPrzebiegu,interwaly,doFit}=await import(K+'/one/swiat-przebieg.mjs'),{czytajPrzebieg,przebieg,miary,kilometry,okrazenia}=await import(K+'/one/przebieg.mjs')
const {podzial,planIWykonanie}=await import(K+'/one/interwaly.mjs'),{czytajFit}=await import(K+'/one/lapy.mjs')
const mmss=s=>Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0')
const BIEGI={
  'interwały 6 × 220 s (4:00/km) z przerwą 120 s w truchcie':interwaly({ile:6,s:220,v:1000/240,przerwa:120,trucht:2.4}),
  'bieg progowy 3 × 8 min (4:30/km) z przerwą 2 min truchtu 5:15/km, różnica temp 17%':interwaly({ile:3,s:480,v:1000/270,przerwa:120,trucht:1000/315}),
  'odcinki 4 × 6 min (4:45/km) z przerwą 2 min w 5:15/km, różnica temp 10%':interwaly({ile:4,s:360,v:1000/285,przerwa:120,trucht:1000/315}),
  'interwały 5 × 1000 m z przerwą 90 s w staniu (stoper działa)':interwaly({ile:5,s:240,v:1000/240,przerwa:90,trucht:0}),
  'interwały 8 × 60 s z przerwą 60 s w marszu':interwaly({ile:8,s:60,v:5,przerwa:60,trucht:1.6}),
  'bieg ciągły 40 min, 5:30/km':[{s:2400,v:1000/330}],
  'bieg z narastającym tempem 3 × 10 min':[{s:600,v:2.8},{s:600,v:3.2},{s:600,v:3.6}]}
const zLapami=k=>k.map(x=>({...x,lap:true}))
const wynik=[]
for(const [nazwa,kroki] of Object.entries(BIEGI)){
  const swiat=swiatPrzebiegu(zLapami(kroki),{ziarno:11}),wiersz={nazwa,wersje:{}}
  for(const [wersja,lapy] of [['z LAP',swiat.lapy],['bez LAP',[]],['jeden LAP na całość',[{od:0,do:swiat.probki.at(-1).t,rodzaj:'koniec'}]]]){
    let p,blad=null
    try{p=przebieg(czytajPrzebieg(doFit({...swiat,lapy}),'bieg.fit'))}catch(e){blad=e.message}
    if(blad){wiersz.wersje[wersja]={blad};continue}
    const m=miary(p),d=podzial(p),km=kilometry(p)
    let lapyImportu
    try{lapyImportu=czytajFit(doFit({...swiat,lapy})).length+' okrążeń'}catch(e){lapyImportu='odrzucony: '+e.message}
    wiersz.wersje[wersja]={metry:Math.round(m.metry),czas:Math.round(m.czas),ruch:Math.round(m.ruch??m.czasRuchu??NaN),okrazenia:okrazenia(p).length,kilometry:km.length,
      podzial:d?d.skad+', '+d.powtorzenia.length+' powt., średnio '+mmss(d.powtorzenia.reduce((a,x)=>a+x.czas,0)/d.powtorzenia.length)+' i '+Math.round(d.powtorzenia.reduce((a,x)=>a+x.metry,0)/d.powtorzenia.length)+' m':'brak',
      dekoderOkrazen:lapyImportu}
  }
  wynik.push(wiersz)
}
// Plan 6 × 1000 m po 4:00/km na tle wykonania: z LAP, bez LAP oraz bez LAP przy małej różnicy temp (podziału nie da się odtworzyć).
const plan=[{rodzaj:'Rozgrzewka',sekundy:900},{rodzaj:'Interwał',powtorzenia:6,metry:1000,tempo:240,przerwaS:120},{rodzaj:'Schłodzenie',sekundy:600}]
for(const [wersja,bezLap,trucht] of [['z LAP',false,2.4],['bez LAP',true,2.4],['bez LAP, przerwa w tempie 4:20/km',true,1000/260]]){
  const s=swiatPrzebiegu(zLapami(interwaly({ile:6,s:240,v:1000/240,przerwa:120,trucht})),{ziarno:11}),p=przebieg(czytajPrzebieg(doFit({...s,lapy:bezLap?[]:s.lapy}),'bieg.fit'))
  const d=podzial(p),w=planIWykonanie(plan,d)
  wynik.push({nazwa:'plan 6 × 1000 m kontra wykonanie, '+wersja,podzial:d?d.skad+', '+d.powtorzenia.length+' powt.':'brak',
    planIWykonanie:w?w.zgodne?'zgodne '+w.jest+'/'+w.plan+', odchyłki długości '+w.pary.map(x=>(x.dlugosc*100).toFixed(1)+'%').join(' '):'niezgodne: plan '+w.plan+', w pliku '+w.jest:'null (brak porównania)'})
}
console.log(JSON.stringify(wynik,null,1))
