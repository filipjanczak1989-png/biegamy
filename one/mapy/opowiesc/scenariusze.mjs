export const nazwy=['Spokojne 10 km','Podbieg na siódmym kilometrze','Zwolnienie na końcu','Szybki finisz','Interwały 6 × 1 km','Postój na światłach','Stadion · pięć okrążeń','Tam i z powrotem','Ta sama trasa miesiąc wcześniej','Przerwa GPS','Bieżnia bez GPS','Maraton','Bez tętna','Korekta dystansu','Pętla przez strefę prywatną','Dwa pomiary w tej samej chwili','Tylko podsumowanie','Pomiar odrzucony','Zmiana urządzenia','Niepełna końcówka']
export function proba(n,metry=n===12?42195:n===7?2000:n===20?7390:10000,dt=1){
 const ref={konto:'lab',sesja:'test',wersja:'1',zrodlo:'symulacja',trening:'bieg-'+n}
 const probki=[],przerwy=[],okrazenia=[],zdarzenia=[],powtorzenia=[],strefy=[]
 const raw={probki,przerwy,okrazenia,metry,dystans:'urządzenie',czas:0,slad:n!==11,utc:Date.UTC(2026,n===9?5:6,7,5),dyscyplina:'bieg',format:'FIT'}
 const opcje={zdarzenia,powtorzenia,strefy}
 if(n===17)return {ref,raw:{...raw,czas:3600},opcje}
 if(n===15)strefy.push({lat:0,lon:0,promien:125,sol:12})
 let t=0,d=0
 const postoj=n===6?60:0
 while(true){
  const u=n===8?Math.min(d,metry-d):d
  const petla=[7,15].includes(n),R=(n===7?400:2000)/(2*Math.PI)
  const x=petla?R*Math.sin(d/R):u*.72+140*Math.sin(u/540)
  const y=petla?R*(1-Math.cos(d/R)):u*.34+280*Math.sin(u/1100)+70*Math.cos(u/263)
  const pause=n===6&&t>=1250&&t<1250+postoj
  const v=pause?0:n===3&&d>=8000?2:n===4&&d>=9000?5:n===5?(d>=1000&&d<8500&&(d-1000)%1250<1000?5:2.5):n===9?3.5:4
  const f=n===2?Math.max(0,Math.min(1,(d-6000)/1000,(8000-d)/1000)):0
  const q={id:probki.length,t,d,v,wys:65+f*72+8*Math.sin(d/430),kad:v?170+4*Math.sin(t/17):0,moc:v?185+12*v+f*90:0,nach:Math.cos(d/430)*1.86+(f>0?(d<7000?7.2:-7.2):0)}
  if(n!==13)q.tetno=Math.round(112+7*v+10*Math.sin(t/92)+20*f)
  if(n!==11&&!(n===10&&d>=6500&&d<7200)){q.lat=y/111195;q.lon=x/111195}
  if(n===10&&d===1600)q.lat=1
  if(n===18&&d===2220)q.odrzucona=true
  if(n===19){q.urzadzenie=d>=5000?'b':'a';if(d>=5000)q.d-=5000}
  probki.push(q)
  if(n===16&&d===2400)probki.push({...q,id:probki.length})
  if(d>=metry)break
  const krok=v?Math.min(dt,(metry-d)/v):dt
  d=Math.min(metry,d+v*krok);t+=krok
 }
 raw.czas=t
 if(n===6)przerwy.push({od:1250,do:1310,skad:'stoper'})
 if(n===14)opcje.korekta=probki.map(q=>q.d*1.03)
 if(n===7)for(let i=0;i<5;i++)okrazenia.push({od:i*100,do:i*100+100})
 if(n===5)for(let i=0;i<6;i++)powtorzenia.push({od:400+i*300,do:600+i*300})
 const dodaj=(nazwa,typ,od,koniec)=>zdarzenia.push({...ref,v:1,typ,id:'zdarzenie-1',os:'urzadzenie',od,do:koniec,nazwa,pochodzenie:'scenariusz laboratoryjny',obliczenia:['test-1']})
 if(n===2)dodaj('Podbieg · przykład','wysokość',6000,7000)
 if(n===3)dodaj('Zwolnienie · przykład','tempo',8000,10000)
 if(n===4)dodaj('Finisz · przykład','tempo',9000,10000)
 if(n===1&&metry>4000)dodaj('Odczyt tętna','tętno',4000,4000)
 return {ref,raw,opcje}
}
