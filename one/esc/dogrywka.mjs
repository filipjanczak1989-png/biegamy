// Every Second Counts, dogrywka: ESC-19 (raport dziennika importów), ESC-20 (kierunek zmiany tempa), ESC-21 (stan wiedzy o postojach).
// Ten sam plik daje BEFORE na dostawie 46e1388f i AFTER po poprawkach. Oczekiwania liczy niezależny kalkulator.
import * as K from './kalkulator.mjs'
const P=async n=>{try{return await import('../'+n)}catch{return {}}}
const D=await P('dziennik.mjs'),R=await P('rodzaje.mjs'),KW=await P('kontrakt-wieslawa.mjs')
const J=x=>JSON.stringify(x,(k,v)=>typeof v==='number'&&!Number.isFinite(v)?'!'+v:typeof v==='bigint'?'!bigint':v===undefined?'!undefined':v)
const proba=f=>{try{return f()}catch(e){return '!wyjątek: '+e.message}}
const d9=x=>typeof x==='number'?Math.round(x*1e9)/1e9:x
const los=ziarno=>()=>{ziarno|=0;ziarno=ziarno+0x6D2B79F5|0;let t=Math.imul(ziarno^ziarno>>>15,1|ziarno);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export function dogrywka(){
  const w=[],dodaj=(warstwa,nazwa,miara,oczekiwane,wynik)=>w.push({nr:w.length+1,warstwa,nazwa,miara,oczekiwane:J(oczekiwane),wynik:J(wynik),zgodne:J(oczekiwane)===J(wynik)})
  // ESC-19: rzeczywisty port GPS dziennika importów.
  const wpis=(nr,metry,czas,ruch)=>({id:'w'+nr,utc:Date.parse('2026-06-01T06:00:00Z')+nr*86400000,strefa:'Europe/Warsaw',metry,czas,ruch})
  const skrot=r=>typeof r==='object'?{metry:r.metry,czas:r.czas,ruch:r.ruch,liczba:r.liczba,tempo:d9(r.tempo),kmh:d9(r.kmh)}:r
  const e19=(nazwa,lista,kroki=()=>lista)=>{
    const wynik=proba(()=>{const a=D.dziennik().otworz('bm','demo'),port=a.port('gps','zegarek');for(const x of lista)if(port(x)!=='zapisano')throw Error('wpis odrzucony');const prawda=kroki(a,structuredClone(lista));return [prawda,skrot(a.raport('2026')),skrot(D.podsumujImporty(a.wpisy()))]})
    const prawda=Array.isArray(wynik)?wynik[0]:lista
    dodaj('ESC-19 dziennik importów',nazwa,'raport dziennika: metry, czas, ruch, liczba, tempo, km/h',K.raportImportow(prawda),Array.isArray(wynik)?wynik[1]:wynik)
    dodaj('ESC-19 dziennik importów',nazwa,'to samo z listy wpisów (podsumujImporty)',K.raportImportow(prawda),Array.isArray(wynik)?wynik[2]:wynik)
    const b=prawda.map(x=>({grupa:'bieg',...x})),z=K.zbior(b)
    dodaj('ESC-19 dziennik importów',nazwa,'zgodność z pomiarTempa i tempoOkresu: tempo w ruchu tych samych wpisów',[z.wRuchu.tempo,z.wRuchu.metry,z.wRuchu.sekundy],proba(()=>{const p=R.pomiarTempa(b),t=R.tempoOkresu(b);return [t.wRuchu.metry?Math.round(t.wRuchu.sekundy*1000/t.wRuchu.metry):null,p.wRuchu.metry,p.wRuchu.sekundy].map((x,i)=>i?x:(x===p.wRuchu.tempo?x:'różne: '+x+' i '+p.wRuchu.tempo))}))
  }
  const A=wpis(1,5000,1500,1500),B=wpis(2,0,600,600)
  e19('reprodukcja Wicedyrektora: 5000 m w 1500 s i 0 m w 600 s',[A,B])
  e19('odwrotna kolejność zapisów',[B,A])
  e19('kilka wpisów bez dystansu',[A,B,wpis(3,0,900,900),wpis(4,0,300,250),wpis(5,10000,3300,3000)])
  e19('wyłącznie wpisy bez dystansu',[B,wpis(3,0,900,900)])
  e19('wpis bez dystansu i bez pomiaru ruchu',[A,wpis(2,0,600,null)])
  e19('wpis bez dystansu z zerowym ruchem',[A,wpis(2,0,600,0)])
  e19('wpis z dystansem bez pomiaru ruchu',[A,wpis(3,5000,1600,null),B])
  e19('same wpisy z dystansem (bez zmiany zachowania)',[A,wpis(2,10000,3300,3000)])
  e19('jeden wpis',[A])
  e19('brak wpisów',[])
  e19('postoje na wpisie bez dystansu',[wpis(1,5000,1670,1500),wpis(2,0,900,600)])
  e19('korekta dystansu do zera',[A,wpis(2,5000,1600,1600)],(a,l)=>{a.zmien('zegarek','w2',1,'dystans',0);l[1].metry=0;return l})
  e19('korekta dystansu do zera i przywrócenie dystansu',[A,wpis(2,5000,1600,1600)],(a,l)=>{a.zmien('zegarek','w2',1,'dystans',0);a.zmien('zegarek','w2',2,'dystans',5000);return l})
  e19('usunięcie wpisu bez dystansu',[A,B],(a,l)=>{a.zmien('zegarek','w2',1,'wycofaj');return [l[0]]})
  e19('usunięcie wpisu z dystansem',[A,B],(a,l)=>{a.zmien('zegarek','w1',1,'wycofaj');return [l[1]]})
  e19('usunięcie i przywrócenie wpisu',[A,B],(a,l)=>{a.zmien('zegarek','w1',1,'wycofaj');a.zmien('zegarek','w1',2,'przywroc');return l})
  e19('korekta czasu wpisu bez dystansu',[A,B],(a,l)=>{a.zmien('zegarek','w2',1,'opis',undefined,{nazwa:'',czas:700,ruch:650});l[1].czas=700;l[1].ruch=650;return l})
  dodaj('ESC-19 dziennik importów','ponowne przeliczenie','trzy kolejne raporty tego samego dziennika są równe',true,proba(()=>{const a=D.dziennik().otworz('bm','demo'),port=a.port('gps','zegarek');port(A);port(B);const x=J(a.raport('2026'));return x===J(a.raport('2026'))&&x===J(a.raport('2026'))}))
  const r=los(19),cal=(a,b)=>a+Math.floor(r()*(b-a+1))
  for(let i=1;i<=20;i++)e19('dziennik losowy '+i,Array.from({length:cal(1,12)},(_,j)=>{const c=cal(120,7200),t=r();return wpis(j+1,r()<.35?0:cal(200,30000),c,t<.6?cal(Math.ceil(c/2),c):t<.8?null:0)}))
  // ESC-20: kierunek zmiany tempa. Okres bieżący to bieg z dzisiaj, wcześniejszy to bieg sprzed 40 dni.
  const DZIS='2026-12-23',bieg=(dzien,metry,czas)=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry,czas,ruch:null})
  const por=(teraz,wcz)=>proba(()=>KW.daneOTempie({wpisy:[...teraz.map(([m,c],i)=>bieg('2026-12-'+String(20-i%15).padStart(2,'0'),m,c)),...wcz.map(([m,c],i)=>bieg('2026-11-'+String(10-i%9).padStart(2,'0'),m,c))],dzis:DZIS}).miesiacDoMiesiaca.calkowite)
  const suma=l=>({metry:l.reduce((n,[m])=>n+Math.round(m*1000),0)/1000,sekundy:l.reduce((n,[,c])=>n+Math.round(c*100),0)/100})
  const e20=(nazwa,teraz,wcz)=>{
    for(const [opis,a,b] of [['teraz wobec wcześniej',teraz,wcz],['kierunek odwrotny',wcz,teraz]]){
      const x=por(a,b)
      dodaj('ESC-20 kierunek zmiany tempa',nazwa,opis,K.kierunek(suma(a),suma(b)),x?.kierunek??x)
    }
  }
  e20('reprodukcja Wicedyrektora: 333,4 m w 100,02 s wobec 10 000 m w 3000 s',[[333.4,100.02]],[[10000,3000]])
  e20('299,6 s/km wobec 300,4 s/km',[[10000,2996]],[[10000,3004]])
  e20('299,6 s/km na 2,5 km wobec 299,6 s/km na 40 km',[[2500,749]],[[40000,11984]])
  e20('300,4 s/km na 7,5 km wobec 300,4 s/km na 100 km',[[7500,2253]],[[100000,30040]])
  e20('różnica niewidoczna po formatowaniu: 5:00,00 wobec 5:00,49 na km',[[10000,3000]],[[10000,3004.9]])
  e20('różnica jednej setnej sekundy na 300 km',[[300000,90000]],[[300000,90000.01]])
  e20('różnica jednego milimetra na 300 km',[[300000.001,90000]],[[300000,90000]])
  e20('wartości graniczne: 1 m w 0,01 s wobec 10 000 km w 100 000 s',[[1,.01]],[[10000000,100000]])
  e20('wartości graniczne: najwolniej 1 m w 366 dni wobec 2 m w 366 dni',[[1,31622400]],[[2,31622400]])
  e20('długi okres: 15 biegów po 21 097,5 m w 6329,25 s wobec jednego biegu 333,4 m w 100,02 s',Array.from({length:15},()=>[21097.5,6329.25]),[[333.4,100.02]])
  for(const p of [200,300,400,500])for(let i=0;i<10;i++){const n=cal(1,400000),k=cal(1,400000);e20('to samo tempo '+p+' s/km na '+n/10+' m i '+k/10+' m',[[n/10,p*n/1000]],[[k/10,p*k/1000]])}
  for(let i=0;i<10;i++){const n=cal(1,1600)*250,k=cal(1,1600)*250,p=i%2?299.6:300.4;e20('to samo tempo '+p+' s/km na '+n/10+' m i '+k/10+' m',[[n/10,Math.round(p*n/10)/100]],[[k/10,Math.round(p*k/10)/100]])}
  for(let i=0;i<20;i++){const a=[cal(1000,420000)/10,cal(30000,2000000)/100],b=[cal(1000,420000)/10,cal(30000,2000000)/100];e20('okresy losowe '+(i+1),[a],[b])}
  dodaj('ESC-20 kierunek zmiany tempa','brak danych','jeden z okresów bez biegów: stan „brak danych”, bez kierunku',['brak danych',undefined],(x=>[x?.stan,x?.kierunek])(por([[10000,3000]],[])))
  dodaj('ESC-20 kierunek zmiany tempa','zgodność z JSON','dane kontraktu przechodzą przez JSON bez zmiany i bez BigInt',true,proba(()=>{const d=KW.daneOTempie({wpisy:[bieg('2026-12-20',333.4,100.02),bieg('2026-11-10',10000,3000)],dzis:DZIS}),t=JSON.stringify(d);return J(JSON.parse(t))===J(d)&&!J(d).includes('!bigint')}))
  // ESC-21: stan wiedzy o postojach.
  const b=(dzien,czas,ruch,metry=10000)=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry,czas,ruch}),e21=(nazwa,l)=>{
    dodaj('ESC-21 czas postojów',nazwa,'postoje w kontrakcie tempa',K.postoje(l),proba(()=>R.pomiarTempa(l).postoje))
    dodaj('ESC-21 czas postojów',nazwa,'postoje w danych Wiesława (ostatnie 7 dni)',K.postoje(l),proba(()=>KW.daneOTempie({wpisy:l,dzis:DZIS}).okresy.ostatnie7dni.postoje))
    dodaj('ESC-21 czas postojów',nazwa,'zero sekund pada tylko ze stanem „bez postojów” albo „częściowy pomiar”, nigdy przy braku pomiaru',(k=>k.sekundy===0?k.stan:'nie zero')(K.postoje(l)),proba(()=>(p=>p.sekundy===0?p.stan??'zero bez stanu':'nie zero')(R.pomiarTempa(l).postoje)))
  }
  e21('A: pełny pomiar, brak postojów',[b('2026-12-18',3000,3000),b('2026-12-20',3100,3100),b('2026-12-22',2900,2900)])
  e21('B: pełny pomiar, postoje 5:00',[b('2026-12-18',3100,3000),b('2026-12-20',3200,3000),b('2026-12-22',2900,2900)])
  e21('C: dwa z trzech z pomiarem, postoje 5:00',[b('2026-12-18',3100,3000),b('2026-12-20',3200,3000),b('2026-12-22',2900,null)])
  e21('C: dwa z trzech z pomiarem, w zmierzonych bez postojów',[b('2026-12-18',3000,3000),b('2026-12-20',3200,3200),b('2026-12-22',2900,0)])
  e21('D: brak pomiaru czasu ruchu (null, zero, brak pola)',[b('2026-12-18',3000,null),b('2026-12-20',3200,0),b('2026-12-22',2900,undefined)])
  e21('D: pomiar odrzucony (ruch dłuższy od czasu)',[b('2026-12-18',3000,3500)])
  e21('E: brak aktywności',[])
  e21('E: same aktywności poza biegiem',[{grupa:'rower',rodzaj:'Rower',dzien:'2026-12-20',metry:30000,czas:4500,ruch:null}])
  e21('E: bieg bez dystansu z pomiarem ruchu nie tworzy stanu postojów',[b('2026-12-20',600,500,null)])
  e21('jeden bieg, postój 1 s',[b('2026-12-20',3001,3000)])
  e21('jeden bieg, postój 0,01 s',[b('2026-12-20',3000.01,3000)])
  for(let i=1;i<=15;i++)e21('zbiór losowy '+i,Array.from({length:cal(0,8)},(_,j)=>{const c=cal(600,7200),t=r();return b('2026-12-'+String(17+j%7),c,t<.3?c:t<.6?cal(300,c):t<.8?null:0,r()<.1?null:cal(1000,20000))}))
  return w
}
if(import.meta.url==='file://'+process.argv[1]){
  const w=dogrywka(),g={};for(const x of w){const k=g[x.warstwa]??={sprawdzen:0,zgodnych:0};k.sprawdzen++;k.zgodnych+=x.zgodne}
  const {writeFileSync}=await import('node:fs'),{execSync}=await import('node:child_process'),tu=new URL('.',import.meta.url).pathname
  const skrot={etap:process.env.ETAP??'after',sha:execSync('git rev-parse HEAD',{cwd:tu}).toString().trim(),sprawdzen:w.length,zgodnych:w.filter(x=>x.zgodne).length,warstwy:g}
  if(process.env.ETAP)writeFileSync(tu+'wyniki/dogrywka-'+process.env.ETAP+'.json',JSON.stringify({...skrot,wiersze:w},null,1)+'\n')
  console.log(JSON.stringify(skrot));for(const x of w.filter(x=>!x.zgodne).slice(0,+(process.argv[2]??0)))console.log(x.nr,x.nazwa,'|',x.miara,'\n  o',x.oczekiwane.slice(0,260),'\n  w',x.wynik.slice(0,260))
}
