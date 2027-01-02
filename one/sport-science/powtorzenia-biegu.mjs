// Powtórzenia jednego biegu. Podział na odcinki i ich analizę robi One (interwaly.mjs). Ten plik sprawdza, czy to naprawdę seria:
// bieg ciągły z postojami na światłach i ręcznymi okrążeniami dostawał dawniej opis interwałów. Lekki postój to nie przerwa, a szybszy kilometr to nie powtórzenie.
import {miary} from './zakresy-biegu.mjs'
import {podzial,analizaInterwalow,PROGI} from '../interwaly.mjs'
import {punktZmiany,zapisz,zegar,sr,suma,UMOWY} from './fakty-biegu.mjs'
// Umowne długości powtórzeń. Seria rozpoznana z samego tempa ma powtórzenia równe sobie albo bliskie takim długościom (piramida).
const METRY=[200,300,400,500,600,800,1000,1200,1500,1600,2000,2400,3000,4000,5000],SEKUNDY=[15,20,30,45,60,90,120,180,240,300,360,480,600,720,900,1200]
const cv=l=>{const s=sr(l);return Math.sqrt(sr(l.map(x=>(x-s)**2)))/s},blisko=(v,l,t)=>l.some(x=>Math.abs(v-x)/x<=t)
export const GRANICE_SERII=Object.freeze({rowne:.06,nazwane:.04,stanie:.25,marsz:2.0,kontrast:1.06,spokojnieS:180,przerwaS:15,zbieg:-2})
// Przerwa: co człowiek w niej robił. stanie: prawie bez ruchu. marsz: średnio wolniej niż 2 m/s w ruchu. trucht: reszta.
const jaka=x=>!x?null:x.metry===null||x.ruch/x.czas<GRANICE_SERII.stanie||x.metry/x.czas<.35?'stanie':x.metry/Math.max(1,x.ruch)<GRANICE_SERII.marsz?'marsz':'trucht'
export function powtorzeniaBiegu(p){
  const nie=powod=>({wiarygodne:false,powod,lista:[],fakty:[]})
  const d=p.metry?podzial(p):null
  if(!d||d.powtorzenia.length<2)return nie(null)
  const l=d.powtorzenia,przerwy=l.slice(0,-1).map(x=>jaka(x.przerwa)),kroki=d.skad==='kroki zegarka',m=l.map(x=>x.metry),t=l.map(x=>x.ruch)
  const rowne=cv(m)<=GRANICE_SERII.rowne?'dystans':cv(t)<=GRANICE_SERII.rowne?'czas':null
  const nazwane=m.every(v=>blisko(v,METRY,GRANICE_SERII.nazwane))?'dystans':t.every(v=>blisko(v,SEKUNDY,GRANICE_SERII.nazwane))?'czas':null
  const praca=suma(m)/suma(t),inne=p.probki.filter(x=>x.v>GRANICE_SERII.marsz&&!l.some(q=>x.t>=q.od&&x.t<=q.do)),spokojnie=inne.length?{s:inne.length*((p.czas)/p.probki.length),v:sr(inne.map(x=>x.v))}:{s:0,v:null}
  const nach=p.ma.wysokosc?x=>{const q=p.probki.filter(y=>y.wys!==undefined&&y.t>=x.od&&y.t<=x.do);return q.length>1&&x.metry>50?(q.at(-1).wys-q[0].wys)/x.metry*100:0}:()=>0
  const stopnie=l.map(nach),stoi=przerwy.filter(x=>x==='stanie').length,marsz=przerwy.filter(x=>x==='marsz').length
  if(!kroki){
    // Szybciej, bo z górki. Na zbiegach samo tempo udaje powtórzenia.
    if(sr(stopnie)<=GRANICE_SERII.zbieg)return nie('szybsze odcinki wypadają na zbiegach, więc to profil trasy, a nie seria')
    // Ta sama pomyłka w drugą stronę: „przerwą” jest podbieg, na którym biegło się wolniej.
    const wPrzerwach=l.slice(0,-1).filter(x=>x.przerwa?.metry>50).map(x=>nach(x.przerwa));if(wPrzerwach.length&&sr(wPrzerwach)>=-GRANICE_SERII.zbieg&&sr(stopnie)<sr(wPrzerwach)-2)return nie('wolniejsze odcinki wypadają na podbiegach, więc to profil trasy, a nie przerwy')
    // Kilka wolniejszych kroków w środku szybkiego odcinka to wahnięcie tempa albo GPS, a nie przerwa. Ręczne okrążenia rozstrzygają inaczej.
    const ruszane=l.slice(0,-1).map(x=>x.przerwa).filter(Boolean),dl=ruszane.map(x=>x.czas).sort((a,b)=>a-b);if(d.skad==='tempo'&&dl.length&&dl[dl.length>>1]<GRANICE_SERII.przerwaS&&!stoi&&!marsz)return nie('przerwy między szybszymi odcinkami trwają kilkanaście sekund albo mniej, więc to zwykłe wahania tempa')
    // Dwie części biegu i jedna wolniejsza między nimi, bez rozgrzewki i schłodzenia: to bieg ze słabszym miejscem, a nie seria z dwóch powtórzeń. Ręczne okrążenia rozstrzygają inaczej.
    if(l.length===2&&d.skad==='tempo'&&l[0].od+(p.czas-l[1].do)<GRANICE_SERII.spokojnieS)return nie('są tylko dwie szybsze części i jedna wolniejsza między nimi, więc to może być zwykły bieg ze słabszym miejscem')
    if(!rowne&&!nazwane&&(stoi>marsz+przerwy.filter(x=>x==='trucht').length))return nie('zatrzymania dzielą bieg na odcinki różnej długości, więc to postoje, a nie przerwy treningowe')
    // Różne długości i to samo tempo, a między nimi tylko krótkie chwile: bieg ciągły, który ktoś kilka razy przerwał.
    if(!rowne&&!nazwane&&(spokojnie.s<GRANICE_SERII.spokojnieS||praca<spokojnie.v*GRANICE_SERII.kontrast))return nie('odcinki mają różną długość i to samo tempo, więc to bieg z postojami, a nie seria')
    // Same zatrzymania i ani chwili spokojniejszego biegu obok: z pliku nie da się odróżnić serii od biegu z regularnymi postojami.
    if(stoi===przerwy.length&&(spokojnie.s<GRANICE_SERII.spokojnieS||praca<spokojnie.v*GRANICE_SERII.kontrast))return {...nie('bieg ma równe odcinki i zatrzymania między nimi, ale nic w pliku nie mówi, czy to była seria, czy postoje'),mozliwe:l.length}
  }
  const pewnosc=kroki?'pewne':(l.length>=3?rowne||nazwane:nazwane)&&spokojnie.s>=GRANICE_SERII.spokojnieS?'prawdopodobne':'niepewne'
  return opisz(p,{...d,pewnosc,rowne:rowne??(nazwane?'zmienna '+nazwane:null),przerwy,podbiegi:sr(stopnie)>=3,marsz:marsz===przerwy.length&&spokojnie.s<GRANICE_SERII.spokojnieS})
}
// Opis potwierdzonej serii. Tempo porównujemy tylko między powtórzeniami podobnej długości: 400 m i 2 km nie mają jednego „najlepszego”.
export function opisz(p,d,{cel=null}={}){
  const a=analizaInterwalow(d,{cel}),l=a.powtorzenia,porownywalne=d.rowne==='dystans'||d.rowne==='czas'||l.length<2,zT=l.filter(x=>x.tempo),min=zT.length>=5?2:1,zm=porownywalne?punktZmiany(zT,{min}):null,pr=l.slice(0,-1).map(x=>x.przerwa).filter(Boolean),f=[],zakres=x=>({odS:x.od,doS:x.do})
  f.push(['powtorzenia-ile','liczba powtórzeń',l.length,'szt.',{metoda:'podział: '+d.skad}])
  for(const x of l){const o={metoda:'pomiar odcinka z podziału: '+d.skad,zakres:zakres(x),slowa:['powtórzenie '+x.nr]};f.push(['powt-tempo-'+x.nr,'tempo powtórzenia '+x.nr,x.tempo,'s/km',o],['powt-czas-'+x.nr,'czas powtórzenia '+x.nr,x.ruch,'s',o],['powt-metry-'+x.nr,'dystans powtórzenia '+x.nr,x.metry,'m',o]);if(x.tetno)f.push(['powt-tetno-'+x.nr,'średnie tętno powtórzenia '+x.nr,x.tetno.srednia,'ud./min',o])}
  if(a.stan==='policzone'){
    f.push(['powt-tempo','średnie tempo powtórzeń',a.tempo,'s/km',{metoda:'suma czasów w ruchu przez sumę dystansów',slowa:['powtórzenia']}])
    if(porownywalne){const n=zT.length;f.push(['powt-rozrzut','rozrzut tempa powtórzeń',a.rozrzut*100,'%',{metoda:'najwolniejsze minus najszybsze przez średnią'}],['powt-najlepsze','numer najszybszego powtórzenia',a.najlepsze,'szt.',{metoda:'najniższe tempo',slowa:['najszybsze powtórzenie']}],['powt-najslabsze','numer najwolniejszego powtórzenia',a.najslabsze,'szt.',{metoda:'najwyższe tempo',slowa:['najwolniejsze powtórzenie']}],
      ['roznica-powt','ostatnie powtórzenie wobec pierwszego',zT[n-1].tempo-zT[0].tempo,'s/km',{metoda:'różnica temp',naRozniceZnak:['wolniej','szybciej'],slowa:['ostatnie powtórzenie']}],['roznica-powt-start','pierwsze powtórzenie wobec średniej pozostałych',zT[0].tempo-sr(zT.slice(1).map(x=>x.tempo)),'s/km',{metoda:'różnica temp',naRozniceZnak:['wolniej','szybciej'],slowa:['pierwsze powtórzenie']}])
      if(n>=4)f.push(['roznica-powt-dwa','dwa ostatnie powtórzenia wobec wcześniejszych',sr(zT.slice(-2).map(x=>x.tempo))-sr(zT.slice(0,-2).map(x=>x.tempo)),'s/km',{metoda:'różnica średnich temp',naRozniceZnak:['wolniej','szybciej'],slowa:['dwa ostatnie']}])
      if(zm)f.push(['powt-zwolnienie-nr','powtórzenie, od którego tempo spada',zT[zm.k].nr,'szt.',{metoda:'podział na dwie średnie; zmiana trwała i co najmniej 3%',slowa:['zwolnienie']}])}
  }
  if(pr.length)f.push(['przerwa','średnia przerwa',sr(pr.map(x=>x.czas)),'s',{metoda:'czas między powtórzeniami'}],['przerwa-min','najkrótsza przerwa',Math.min(...pr.map(x=>x.czas)),'s',{metoda:'czas między powtórzeniami'}],['przerwa-maks','najdłuższa przerwa',Math.max(...pr.map(x=>x.czas)),'s',{metoda:'czas między powtórzeniami'}])
  const sp=pr.map(x=>x.spadek).filter(x=>x!==null);if(sp.length)f.push(['tetno-spadek','średni spadek tętna w przerwie',sr(sp),'ud./min',{metoda:'tętno na początku przerwy minus na końcu'}])
  for(const [k,n] of [['rozgrzewka','rozgrzewka'],['schlodzenie','schłodzenie']])if(a[k])f.push([k+'-metry',n,a[k].metry,'m',{metoda:'bieg '+(k==='rozgrzewka'?'przed pierwszym':'po ostatnim')+' powtórzeniu'}],[k+'-czas',n+': czas',a[k].czas,'s',{metoda:'czas '+(k==='rozgrzewka'?'przed pierwszym':'po ostatnim')+' powtórzeniu'}])
  const dluga=pr.length>=3?pr.findIndex(x=>x.czas>=1.5*sr(pr.filter(y=>y!==x).map(y=>y.czas))&&x.czas-sr(pr.filter(y=>y!==x).map(y=>y.czas))>=30):-1
  return {...a,wiarygodne:true,porownywalne,zwolnienie:zm?{nr:zT[zm.k].nr,roznica:zm.roznica}:null,przedluzonaPrzerwa:dluga<0?null:{po:dluga+1,czas:pr[dluga].czas},
    lista:l.map((x,i)=>({nr:x.nr,od:x.od,do:x.do,metry:x.metry,czas:x.ruch,tempo:x.tempo,tetno:x.tetno?.srednia??null,przerwa:x.przerwa?{czas:x.przerwa.czas,metry:x.przerwa.metry??null,rodzaj:d.przerwy?.[i]??null,spadek:x.przerwa.spadek}:null})),fakty:f}
}
// Ocena serii wobec zakresu tempa: osobna funkcja, bo cel pochodzi z planu obowiązującego w dniu biegu.
export const wZakresie=(l,cel)=>({w:l.filter(x=>x.tempo&&x.tempo>=cel.od-.5&&x.tempo<=cel.do+.5).length,szybciej:l.filter(x=>x.tempo&&x.tempo<cel.od-.5).length,wolniej:l.filter(x=>x.tempo&&x.tempo>cel.do+.5).length,z:l.filter(x=>x.tempo).length})
