// Wyłącznie dane wymyślone, stałe i spójne ze sobą. Żadnych połączeń, żadnych prawdziwych osób.
export const DNI=['Pn','Wt','Śr','Cz','Pt','So','Nd']
export const DNI_PELNE=['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela']
export const DZIS=4
const spokojny='Spokojny bieg',dlugi='Długi bieg',interwal='Interwały',ciagly='Bieg ciągły',mob='Mobilność',wolne='Odpoczynek'
export const tydzien=[
  {typ:wolne,km:0,opis:'Dzień wolny. Nic nie nadrabiasz.',stan:'wolne'},
  {typ:spokojny,km:8,wynik:8.1,czas:2722,opis:'Swobodnie, tak żeby dało się rozmawiać.',stan:'zrobione'},
  {typ:interwal,km:11,wynik:11.2,czas:3494,opis:'6 × 800 m, przerwa 400 m truchtu.',stan:'zrobione'},
  {typ:mob,km:0,minuty:20,opis:'20 minut z Czesławem.',stan:'zrobione'},
  {typ:ciagly,km:10,opis:'3 km spokojnie, 5 km w tempie 4:40, 2 km luźno.',stan:'dzis',minuty:51},
  {typ:spokojny,km:6,opis:'Luźno, po miękkim.',stan:'plan'},
  {typ:dlugi,km:18,opis:'Równo od początku do końca.',stan:'plan'}
]
export const etapy=[{n:'Rozgrzewka',km:3,tempo:335},{n:'Tempo',km:5,tempo:280},{n:'Schłodzenie',km:2,tempo:340}]
export const suma=t=>t.reduce((n,d)=>n+d.km,0)
export const zrobione=tydzien.reduce((n,d)=>n+(d.wynik??0),0)
const w=(km,stan)=>[wolne,spokojny,interwal,mob,ciagly,spokojny,dlugi].map((typ,i)=>({typ:km[i]||typ===mob?typ:wolne,km:km[i],stan}))
export const START=new Date(2026,10,30)
export const miesiac=[
  w([0,8,10,0,8,5,15],'zrobione'),w([0,8,11,0,9,5,16],'zrobione'),w([0,8,11,0,9,6,17],'zrobione'),
  tydzien,w([0,6,8,0,6,0,12],'plan')
].map((t,i)=>t.map((d,j)=>({...d,data:new Date(2026,10,30+i*7+j)})))
export const tygodnie=[34,38,41,30,42,45,47,35,46,49,51].map((km,i)=>({km,od:new Date(2026,9,5+i*7)})).concat({km:zrobione,plan:53,od:new Date(2026,11,21),trwa:true})
// Forma i zmęczenie: średnie wykładnicze z dziennego obciążenia (42 i 7 dni), jak w METODOLOGIA-FORMY.md.
export const forma=(()=>{
  const uklad=[0,.16,.25,.04,.2,.1,.3],wyn=[]
  let f=36,z=38
  tygodnie.forEach((t,i)=>uklad.forEach((u,d)=>{
    if(t.trwa&&d>=DZIS)return
    const o=(t.plan??t.km)*u*6.1
    f+=(o-f)/42;z+=(o-z)/7
    wyn.push({f,z,s:f-z,tydz:i,d})
  }))
  return wyn
})()
// Trening ze środy: przebieg liczony z odcinków, więc suma, międzyczasy i wykres zawsze się zgadzają.
const powt=[244,242,243,240,239,236]
export const odcinki=[{n:'Rozgrzewka',m:2600,t:340},...powt.flatMap((t,i)=>[{n:'800 m',nr:i+1,m:800,t},{n:'Trucht',m:400,t:405}]),{n:'Schłodzenie',m:1400,t:345}]
export const bieg=(()=>{
  const p=[];let m=0,s=0,h=112
  for(const o of odcinki){
    for(let i=0;i<o.m;i+=25){
      const fal=Math.sin(m/61)*3+Math.sin(m/23+1)*2.4,t=o.t+fal
      h+=((o.nr?171+o.nr*1.5:o.n==='Trucht'?146:140)-h)*(o.nr?.085:.06)
      p.push({m,s,t,h,w:118+Math.sin(m/1500)*9+Math.sin(m/480)*3,o})
      m+=25;s+=o.t*.025
    }
  }
  return p
})()
export const biegSuma={m:odcinki.reduce((n,o)=>n+o.m,0),s:Math.round(odcinki.reduce((n,o)=>n+o.m*o.t/1000,0)),
  hsr:Math.round(bieg.reduce((n,p)=>n+p.h,0)/bieg.length),hmax:Math.round(Math.max(...bieg.map(p=>p.h)))}
// Kształt pętli jest umowny, bez podkładu mapy i bez prawdziwego miejsca.
export const slad=bieg.map((p,i)=>{
  const a=i/bieg.length*Math.PI*4,r=1+.24*Math.sin(a*1.5+.6)+.1*Math.cos(a*3)+(i>bieg.length/2?.035:0)
  return [Math.cos(a)*r*1.45,Math.sin(a)*r*.8]
})
const z=(nr,plan,zrob,dni,uwaga,start)=>({nr,nazwa:'Zawodnik '+String(nr).padStart(2,'0'),plan,zrob,dni,uwaga,start})
// dni: z zrobione, n niewykonane, d dziś, p plan, w wolne
export const zespol=[
  z(3,42,6,'wznndpp','Dwa treningi bez zapisu','Ostatnia wiadomość: „Wyjazd, wracam w piątek”'),
  z(7,60,41.4,'zzzzdpp','Obciążenie wyższe o 31% niż średnia z 4 tygodni',null),
  z(1,53,19.3,'wzzzdpp',null,'Półmaraton za 86 dni'),
  z(2,36,18.2,'wzwzdwp',null,null),
  z(4,48,27.5,'zzwzdpp',null,null),
  z(5,28,16.1,'zwzwdwp',null,null),
  z(6,70,44.8,'zzzzwpp',null,'Maraton za 107 dni'),
  z(8,24,12,'wzwzwpp',null,null)
]
export const studio=[{n:'Rozgrzewka',s:600,cel:'5:40'},...powt.flatMap((_,i)=>[{n:'Szybko',nr:i+1,s:195,cel:'4:04'},{n:'Trucht',s:90,cel:'6:45'}]),{n:'Schłodzenie',s:480,cel:'5:45'}]
export const fmt={
  km:(v,m=1)=>v.toLocaleString('pl-PL',{maximumFractionDigits:m}),
  czas:s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x},
  data:(d,o={day:'numeric',month:'long'})=>d.toLocaleDateString('pl-PL',o)
}
// Fakty o trenerach i zdania pochodzą z publicznej strony BiegaMy.run (index.html).
export const publiczne={
  haslo:'Plan od trenera prosto na Twój zegarek.',
  obietnica:'Nie obiecuję, że będzie łatwo. Obiecuję, że będzie warto.',
  opis:'Nie jesteś dla nas numerkiem. Trenujemy z głową, długoterminowo, z ekipą, która wraca do nas latami.',
  filip:{n:'Filip',l:[['2:27','maraton'],['50 km','srebro MP'],['6 h','brąz MP']],c:'Robiłem błędy, które dziś znam na pamięć, żebyś Ty ich nie powtórzył.'},
  kasia:{n:'Kasia',l:[['238 km','bieg dobowy'],['2:55','maraton'],['Top 10','na świecie']],c:'Jak zaczynałam, nie wierzyłam, że pobiegnę 5 km.'},
  filary:[['Znamy każdego po imieniu','Grafik, kontuzje, cele. Wielu jest z nami latami.'],['Plan zmienia się co 7 dni','Pod to, jak się czujesz, co zrobiłeś i jak spałeś.'],['Piszesz do trenera 7 dni w tygodniu','Pytanie o trening, zdjęcie z biegu, bolące kolano.']]
}
