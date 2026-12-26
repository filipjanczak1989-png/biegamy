// Jedna seria, wyłącznie lokalnie. Eksport ma zamknięty zestaw pól liczbowych i etykiet.
export function rejestr(i,demo=false){
 let pierwsza=null,ostatnia=null,probki=0,braki=0,przerwy=0,niepewne=0,ile=0,czas=0
 let faza='',kat=null,q=0,powod='',czeka=false,ponownie=0,od=null,rytm=false
 const przebieg=[],okno=[]
 let straty=null,startStrat=null,poprzedniCykl=null
 const przyczyna=t=>{
  if(!t)return ''
  for(const [w,k] of [[/więcej/,'osoby'],[/kadrze/,'sylwetka'],[/klatek|przerwa|Przerwa/,'czas'],[/kolano/,'kolano'],[/stóp/,'stopy'],[/stron/,'strona'],[/bokiem|przodem/,'orientacja'],[/oświetlenie/,'swiatlo'],[/chwilę/,'kalibracja'],[/staw/,'stawy'],[/szybko/,'tempo']])if(w.test(t))return k
  return 'jakosc'
 }
 function zmierz(t,z,blad='',reset=false,odrzucone=null){
  if(Number.isInteger(odrzucone)){startStrat??=odrzucone;straty=Math.max(0,odrzucone-startStrat)}
  if(!Number.isFinite(t)||ostatnia!==null&&t<=ostatnia)return
  pierwsza??=t
  if(ostatnia!==null&&t-ostatnia>400)przerwy++
  ostatnia=t;probki++
  okno.push(t)
  while(okno.length>1&&t-okno[0]>3000)okno.shift()
  q=z?.pewnosc||0
  powod=blad||(!q?z?.opis||'Brak odczytu':'')
  kat=q&&i!==2&&i!==4&&Number.isFinite(z.v)?Math.round(z.v):null
  if(powod){
   braki++
   if(reset)od??=t
   if(reset&&czeka){niepewne++;czeka=false}
  }else{
   if(od!==null){ponownie+=t-od;od=null}
   if(z.ile>ile){
    if(probki-(poprzedniCykl??0)<8)rytm=true
    poprzedniCykl=probki;czeka=false
   }
   if(z.faza==='Powrót')czeka=true
   if(z.faza==='Pozycja startowa'&&faza==='Powrót'&&z.ile===ile)niepewne++
   ile=z.ile;czas=z.czas
  }
  faza=z?.faza||'Brak'
  const hz=(okno.length-1)*1000/(t-okno[0]||1)
  if(z?.zaKrotko){rytm=true;niepewne++;czeka=false}
  if(t-pierwsza>=1200&&hz<6||przerwy||powod.includes('Za szybko'))rytm=true
  // Zapis zdarzeń zamiast trajektorii lub surowych punktów.
  const kod=powod?(reset?'reset/':'luka/')+przyczyna(powod):faza
  if(przebieg.at(-1)?.stan!==kod||przebieg.at(-1)?.ile!==ile){
   przebieg.push({ms:Math.round(t-pierwsza),stan:kod,ile})
   if(przebieg.length>250)przebieg.shift()
  }
 }
 function wynik(){
  return {wersja:1,zrodlo:demo?'demo':'wideo',cwiczenie:i,probki,
   hz:!probki?0:Math.round(10000*(okno.length-1)/((ostatnia-okno[0])||1))/10||0,
   stabilne:probki?Math.round(100*(probki-braki)/probki):0,odrzucone:braki,utraconeKlatki:straty,przerwy,
   niepotwierdzone:niepewne+Number(czeka),ponownaKalibracjaMs:Math.round(ponownie+(od===null?0:ostatnia-od)),
   automat:i===9?Math.floor(czas/1000):ile,przebieg:przebieg.slice()}
 }
 return {zmierz,wynik,get tempo(){return rytm},get ostrzez(){return rytm||braki>0},
  opis(){
   const a=wynik()
   return [a.hz+' Hz',a.stabilne+'% stabilnych',faza,kat===null?'—':kat+'°','pewność '+q+'%',
    'utracone klatki '+(straty??'—'),'odrzucone '+braki,'luki >400 ms '+przerwy,'niepotwierdzone '+a.niepotwierdzone,
    'automat '+a.automat,powod].filter(Boolean).join(' · ')
  }}
}
