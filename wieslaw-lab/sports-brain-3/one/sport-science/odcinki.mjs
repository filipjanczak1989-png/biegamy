// Zaawansowana analiza interwałów. Liczy analizaInterwalow z One (interwaly.mjs): tempo serii, rozrzut, nachylenie, różnica wobec celu, pytania.
// Ten plik dokłada: wejście z gotowych odcinków (okrążenia zegarka albo adapter Intervals), parowanie z planem także wtedy, gdy trening
// nie został dokończony, zestawienie pierwszego i ostatniego powtórzenia, przerwy z tętnem i porównanie z podobnymi jednostkami z historii.
import {analizaInterwalow,podobneSerie} from '../interwaly.mjs'
import {fakt,zaokr} from './dziennik.mjs'
const liczba=x=>typeof x==='number'&&Number.isFinite(x)&&x>0
// odcinki: [{rodzaj:'praca'|'przerwa'|'rozgrzewka'|'schlodzenie',metry,czas,tetno?,tetnoPoczatek?,tetnoKoniec?,tetnoPoMinucie?}] w kolejności.
// Wynik ma kształt podziału One, więc dalej liczy już interwaly.mjs. ruch = czas: odcinek pracy nie ma w sobie postoju.
export function zOdcinkow(odcinki,skad='okrążenia'){
  const powtorzenia=[]
  for(const o of odcinki){
    if(o.rodzaj==='praca'&&liczba(o.czas))powtorzenia.push({nr:powtorzenia.length+1,metry:liczba(o.metry)?o.metry:null,czas:o.czas,ruch:o.czas,tempo:liczba(o.metry)?o.czas*1000/o.metry:null,
      tetno:liczba(o.tetno)?{srednia:o.tetno,max:o.tetnoMaks??o.tetnoKoniec??o.tetno,pokrycie:1}:null,tetnoKonca:o.tetnoKoniec??null,przerwa:null})
    else if(o.rodzaj==='przerwa'&&powtorzenia.length&&liczba(o.czas)){
      const a=o.tetnoPoczatek??powtorzenia.at(-1).tetnoKonca??null,b=o.tetnoKoniec??null
      powtorzenia.at(-1).przerwa={metry:o.metry??null,czas:o.czas,spadek:a!==null&&b!==null?a-b:null,spadekMinuta:a!==null&&o.czas>=60&&liczba(o.tetnoPoMinucie)?a-o.tetnoPoMinucie:null}
    }
  }
  const r=odcinki.find(o=>o.rodzaj==='rozgrzewka'),s=odcinki.find(o=>o.rodzaj==='schlodzenie')
  return powtorzenia.length?{skad,rozgrzewka:r?{metry:r.metry,czas:r.czas}:null,powtorzenia,schlodzenie:s?{metry:s.metry,czas:s.czas}:null}:null
}
// plan: {powtorzen,metry|sekundy,tempo:{od,do},przerwa} z jednostki planu. Parowanie po kolei. Gdy powtórzeń jest mniej niż w planie, trening jest
// niedokończony: zrobione powtórzenia mają parę, reszta jest wymieniona jako niewykonana. Gdy jest ich więcej, nadmiar stoi osobno.
export function wobecPlanu(plan,podzial){
  if(!plan?.powtorzen||!podzial)return null
  const jest=podzial.powtorzenia.length,n=Math.min(jest,plan.powtorzen)
  return {plan:plan.powtorzen,jest,stan:jest===plan.powtorzen?'zgodny':jest<plan.powtorzen?'niedokończony':'więcej niż w planie',ukonczono:zaokr(n/plan.powtorzen*100),brakuje:Math.max(0,plan.powtorzen-jest),ponadPlan:Math.max(0,jest-plan.powtorzen),
    pary:podzial.powtorzenia.slice(0,n).map(x=>({nr:x.nr,dlugosc:plan.metry&&x.metry?zaokr((x.metry/plan.metry-1)*100,1):plan.sekundy?zaokr((x.czas/plan.sekundy-1)*100,1):null,
      tempo:x.tempo&&plan.tempo?zaokr(x.tempo<plan.tempo.od?x.tempo-plan.tempo.od:x.tempo>plan.tempo.do?x.tempo-plan.tempo.do:0,1):null,
      przerwa:x.przerwa&&plan.przerwa?zaokr(x.przerwa.czas-plan.przerwa,1):null}))}
}
// trening: {id,dzien,odcinki,plan?}. historia: wcześniejsze treningi w tym samym kształcie. Podobne jednostki wybiera podobneSerie z One.
export function analizaTreningu(trening,historia=[]){
  const okres={od:trening.dzien,do:trening.dzien},zr='odcinki zapisu '+trening.id,p=zOdcinkow(trening.odcinki??[])
  if(!p)return {stan:'brak odcinków',powod:'zapis nie ma odcinków pracy',id:trening.id,dzien:trening.dzien}
  const licz=t=>{const x=zOdcinkow(t.odcinki??[]);return x?{trening:t,analiza:analizaInterwalow(x,{cel:t.plan?.tempo??null})}:null}
  const wczesniej=historia.filter(t=>t.dzien<trening.dzien).sort((a,b)=>a.dzien<b.dzien?1:-1).map(licz).filter(x=>x&&x.analiza.stan==='policzone')
  const wstepna=analizaInterwalow(p,{cel:trening.plan?.tempo??null}),podobne=wstepna.stan==='policzone'?wczesniej.filter(x=>podobneSerie(wstepna,x.analiza)).slice(0,5):[]
  const a=analizaInterwalow(p,{cel:trening.plan?.tempo??null,poprzednie:podobne[0]?.analiza??null}),l=a.powtorzenia.filter(x=>x.tempo),jest=a.stan==='policzone'
  const F=(n,v,j,o={})=>fakt(n,v,j,{zrodlo:zr,okres,biegow:1,...o}),malo='mniej niż 2 powtórzenia z tempem (jest '+l.length+')'
  const pierwsze=l[0]??null,ostatnie=l.at(-1)??null,przerwy=a.powtorzenia.map(x=>x.przerwa).filter(Boolean),spadki=przerwy.map(x=>x.spadek).filter(x=>x!==null),minuty=przerwy.map(x=>x.spadekMinuta).filter(x=>x!==null),zTetnem=l.filter(x=>x.tetno)
  const sr=x=>x.reduce((n,y)=>n+y,0)/x.length
  // Trzy osobne czasy: odcinki pracy, przerwy między nimi i cały zapisany trening (z rozgrzewką i schłodzeniem). Żaden nie zastępuje drugiego.
  const od=trening.odcinki??[],sek=r=>od.filter(x=>x.rodzaj===r).reduce((n,x)=>n+(x.czas??0),0),caly=trening.czas??od.reduce((n,x)=>n+(x.czas??0),0)
  const czasy={odcinki:F('czas odcinków',sek('praca')||null,'s',{zrodlo:zr+': suma czasów powtórzeń, bez przerw',powod:'zapis nie ma odcinków pracy'}),
    przerwy:F('czas przerw',przerwy.length?sek('przerwa'):null,'s',{zrodlo:zr+': suma czasów przerw między powtórzeniami',powod:'trening nie ma przerw w zapisie'}),
    calosc:F('czas całego treningu',caly||null,'s',{zrodlo:trening.czas?'czas zapisu '+trening.id:zr+': suma wszystkich zapisanych odcinków z rozgrzewką i schłodzeniem',powod:'zapis nie ma czasu'}),
    plan:trening.plan?{odcinki:trening.plan.sekundy?trening.plan.sekundy*trening.plan.powtorzen:null,przerwy:trening.plan.przerwa?trening.plan.przerwa*(trening.plan.powtorzen-1):null,calosc:null,
      uwaga:'plan zadaje odcinki'+(trening.plan.sekundy?' w sekundach':' w metrach')+' i przerwy; czasu całego treningu plan nie podaje'}:null}
  return {stan:a.stan,id:trening.id,dzien:trening.dzien,skad:a.skad,czasy,
    powtorzenia:a.powtorzenia.map(x=>({nr:x.nr,metry:x.metry,czas:x.czas,tempo:zaokr(x.tempo,1),wobecCelu:zaokr(x.wobecCelu,1),wobecPoprzedniego:zaokr(x.wobecPoprzedniego,1),tetno:x.tetno?Math.round(x.tetno.srednia):null,
      przerwa:x.przerwa?{czas:x.przerwa.czas,metry:x.przerwa.metry,spadek:x.przerwa.spadek,spadekMinuta:x.przerwa.spadekMinuta}:null})),
    tempo:F('tempo powtórzeń',jest?zaokr(a.tempo,1):null,'s/km',{podstawa:'ruch',powod:malo}),
    // Rozrzut One: (najwolniejsze − najszybsze) ÷ średnia. Mniejszy rozrzut to równiejsze wykonanie.
    stabilnosc:F('rozrzut tempa powtórzeń',jest?zaokr(a.rozrzut*100,1):null,'%',{powod:malo}),
    nachylenie:F('zmiana tempa z powtórzenia na powtórzenie',jest?zaokr(a.nachylenie,1):null,'s/km',{powod:malo}),
    pierwszeOstatnie:F('ostatnie powtórzenie wobec pierwszego',jest?zaokr(ostatnie.tempo-pierwsze.tempo,1):null,'s/km',{powod:malo,zmiana:jest?{teraz:zaokr(ostatnie.tempo,1),wczesniej:zaokr(pierwsze.tempo,1),procent:zaokr((ostatnie.tempo-pierwsze.tempo)/pierwsze.tempo*100,1)}:undefined}),
    wCelu:trening.plan?.tempo?F('powtórzenia w założonym tempie',l.filter(x=>x.wobecCelu===0).length,'szt.',{pokrycie:null,zakres:{od:trening.plan.tempo.od,do:trening.plan.tempo.do},zmiana:{szybciej:l.filter(x=>x.wobecCelu<0).length,wolniej:l.filter(x=>x.wobecCelu>0).length,wszystkich:l.length}}):F('powtórzenia w założonym tempie',null,'szt.',{powod:'jednostka nie ma założonego tempa'}),
    tetno:F('tętno ostatniego powtórzenia wobec pierwszego',zTetnem.length>=2?Math.round(zTetnem.at(-1).tetno.srednia-zTetnem[0].tetno.srednia):null,'ud./min',{pokrycie:l.length?zTetnem.length/l.length:null,powod:'mniej niż 2 powtórzenia z tętnem'}),
    odpoczynek:{przerw:przerwy.length,czas:F('średnia przerwa',przerwy.length?zaokr(sr(przerwy.map(x=>x.czas))):null,'s',{powod:'brak przerw w zapisie'}),
      spadek:F('spadek tętna w przerwie',spadki.length?Math.round(sr(spadki)):null,'ud./min',{pokrycie:przerwy.length?spadki.length/przerwy.length:null,powod:'przerwy bez tętna'}),
      spadekMinuta:F('spadek tętna po minucie przerwy',minuty.length?Math.round(sr(minuty)):null,'ud./min',{pokrycie:przerwy.length?minuty.length/przerwy.length:null,powod:przerwy.length?'przerwy krótsze niż minuta albo bez tętna':'brak przerw w zapisie'}),
      ostatnia:spadki.length?spadki.at(-1):null},
    plan:wobecPlanu(trening.plan,p),
    podobne:podobne.map(x=>({id:x.trening.id,dzien:x.trening.dzien,powtorzen:x.analiza.powtorzenia.length,tempo:zaokr(x.analiza.tempo,1),rozrzut:zaokr(x.analiza.rozrzut*100,1),roznicaTempa:jest?zaokr(a.tempo-x.analiza.tempo,1):null})),
    pytania:a.pytania}
}
