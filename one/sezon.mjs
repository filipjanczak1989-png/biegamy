// Propozycja sezonu: tygodnie i bloki liczone wstecz od najważniejszego startu. Same obliczenia, bez bazy i zegara. Trener poprawia wszystko przed zapisem.
// To jawne reguły planowania, a nie model fizjologiczny. Założenia są w PRZYJETE i w dokumenty/SEZON.md.
const DOBA=86400000
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const km=m=>Math.round(m/1000)*1000
function wymagaj(ok,opis){if(!ok)throw Object.assign(Error(opis),{kod:400})}
export const PRZYJETE=Object.freeze({wzrost:.1,odciazenie:.75,udzialSzczyt:.25,udzialBudowa:.4,start:.4,
  zejscie:m=>m>=42000?[.75,.55]:m>=21000?[.65]:[],powrot:m=>m>=42000?3:m>=21000?2:1})
const okres=(od,doD)=>({od,do:doD})
// start: {dzien,metry,nazwa}. inne: starty B i C. teraz i szczyt: metry biegu na tydzień. cykl: co ile tygodni tydzień lżejszy. przerwy: {od,do,rodzaj}.
export function ulozSezon({dzis,start,inne=[],teraz,szczyt,treningow=4,cykl=4,przerwy=[],od=null}){
  wymagaj(start?.dzien>dzis,'Data startu musi być w przyszłości.')
  wymagaj(teraz>=1000&&teraz<=500000&&szczyt>=1000&&szczyt<=500000,'Podaj kilometry na tydzień.')
  wymagaj(szczyt>=teraz,'Docelowe kilometry nie mogą być mniejsze niż obecne.')
  wymagaj([3,4,5].includes(cykl)&&treningow>=1&&treningow<=14,'Sprawdź układ tygodni.')
  const pierwszy=od?pon(od):pon(dzis)===dzis?dzis:dodaj(pon(dzis),7),tydzStartu=pon(start.dzien),n=Math.round((Date.parse(tydzStartu)-Date.parse(pierwszy))/DOBA/7)+1,uwagi=[]
  wymagaj(n>=2,'Do startu został mniej niż jeden pełny tydzień. Ułóż go ręcznie.')
  wymagaj(n<=60,'Sezon może mieć najwyżej 60 tygodni.')
  const P=PRZYJETE,zej=P.zejscie(start.metry).slice(-Math.max(0,n-1)),r=n-1-zej.length,szczytow=r>=6?Math.max(2,Math.min(4,Math.round(r*P.udzialSzczyt))):0,budowy=r>=4?Math.max(2,Math.round(r*P.udzialBudowa)):r,bazy=r-szczytow-budowy
  if(r<8)uwagi.push('Do startu jest mało czasu. Pełny układ baza, budowa i szczyt potrzebuje co najmniej 8 tygodni przed zejściem z obciążenia.')
  const rodzaj=i=>i<bazy?'Baza':i<bazy+budowy?'Budowa':i<r?'Szczyt':i<n-1?'Zejście z obciążenia':'Start'
  const lekki=i=>i<r&&(i+1)%cykl===0&&i<r-1
  // Kolejny cięższy tydzień rośnie najwyżej o 10% wobec poprzedniego cięższego i nie przekracza celu.
  const ciezkie=Array.from({length:r},(_,i)=>i).filter(i=>!lekki(i)),doSzczytu=ciezkie.filter(i=>i<bazy+budowy).length,krok=doSzczytu>1?Math.min(P.wzrost,(szczyt/teraz)**(1/(doSzczytu-1))-1):0
  let v=teraz,najwiecej=0
  const tygodnie=[]
  for(let i=0;i<n;i++){
    const a=dodaj(pierwszy,7*i),b=dodaj(a,6),t={...okres(a,b),nr:i+1,rodzaj:rodzaj(i)}
    if(i<r){
      if(lekki(i)){t.metry=km(v*P.odciazenie);t.lekki=true}
      else{
        if(i&&najwiecej)v=Math.min(szczyt,v*(1+krok))
        t.metry=km(v)
        najwiecej=Math.max(najwiecej,v)
      }
    }else t.metry=km((najwiecej||teraz)*(i<n-1?zej[i-r]:P.start))
    t.treningow=i===n-1?Math.max(1,treningow-1):treningow
    const s=[start,...inne].filter(x=>x.dzien>=a&&x.dzien<=b).map(x=>({dzien:x.dzien,nazwa:x.nazwa,priorytet:x===start?'A':x.priorytet??'C'})),p=przerwy.filter(x=>x.od<=b&&x.do>=a)
    if(s.length)t.starty=s
    if(p.length){
      t.przerwy=p.map(x=>x.rodzaj)
      const wolne=Array.from({length:7},(_,k)=>dodaj(a,k)).filter(d=>p.some(x=>x.rodzaj!=='Obóz'&&d>=x.od&&d<=x.do)).length
      if(wolne){t.metry=km(t.metry*(7-wolne)/7);t.wolnych=wolne;t.treningow=Math.max(0,Math.round(t.treningow*(7-wolne)/7))}
    }
    if(s.some(x=>x.priorytet==='B')&&i<n-1&&!t.lekki&&i<r){t.metry=km(t.metry*.85);uwagi.push('Tydzień '+t.nr+' ma ważny start B, więc jest o 15% lżejszy.')}
    tygodnie.push(t)
  }
  for(let i=0;i<P.powrot(start.metry);i++){
    const a=dodaj(tydzStartu,7*(i+1))
    tygodnie.push({...okres(a,dodaj(a,6)),nr:n+i+1,rodzaj:'Regeneracja',metry:km((najwiecej||teraz)*(.25+.2*i)),treningow:Math.max(1,Math.round(treningow/2))})
  }
  if(km(najwiecej)<km(szczyt))uwagi.push('Przy wzroście do 10% na tydzień plan dojdzie do '+km(najwiecej)/1000+' km, a nie do '+km(szczyt)/1000+' km.')
  // Mezocykl: tygodnie jednego rodzaju, w bazie, budowie i szczycie cięte po tygodniu lżejszym.
  const bloki=[]
  for(const t of tygodnie){
    const o=bloki.at(-1)
    if(o&&o.rodzaj===t.rodzaj&&!o.koniec)Object.assign(o,{do:t.do,tyg:[...o.tyg,t]})
    else bloki.push({rodzaj:t.rodzaj,od:t.od,do:t.do,tyg:[t]})
    bloki.at(-1).koniec=!!t.lekki
  }
  const ile={}
  for(const b of bloki)ile[b.rodzaj]=(ile[b.rodzaj]??0)+1
  const nr={}
  return {tygodnie,uwagi,bloki:bloki.map(({tyg,koniec,...b})=>{
    nr[b.rodzaj]=(nr[b.rodzaj]??0)+1
    return {...b,nazwa:b.rodzaj==='Start'?('Start: '+start.nazwa).slice(0,60):b.rodzaj+(ile[b.rodzaj]>1?' '+nr[b.rodzaj]:''),metryTygodnia:Math.max(1000,km(tyg.reduce((n,t)=>n+t.metry,0)/tyg.length)),tygodni:tyg.length}
  })}
}
