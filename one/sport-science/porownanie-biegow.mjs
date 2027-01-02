// „Co zrobiłem lepiej niż poprzednio”. Zestawia dwa treningi tej samej osoby, pozycja po pozycji. Ocenę „lepiej” dostaje tylko to, co jest nią w każdym treningu:
// równiejsze tempo, mocniejsza druga połowa, niższe tętno przy tym samym tempie, pełniejsza realizacja planu. Szybsze tempo w spokojnym biegu i krótsze postoje to „inaczej”, nie „lepiej”.
import {fakt} from './fakty-biegu.mjs'
export const PROGI_POROWNANIA=Object.freeze({tempo:3,postoje:10,rownosc:1,polowy:3,tetno:.03,tetnoTempo:.03,przerwa:10,rozrzut:1})
const SPOKOJNE=new Set(['Spokojny','Regeneracja','Długi']),W=(r,id)=>r?.fakty.find(f=>f.id===id)?.wartosc??null,sredniaM=l=>l.reduce((n,x)=>n+x.metry,0)/l.length
export function porownajBiegi({teraz,wtedy=null,historia,zdrowie=false}){
  const a=teraz.raport,b=wtedy?.raport??null,q=[],uwagi=[],zPliku=!!b?.zPliku,spokojny=SPOKOJNE.has(a.charakter.rodzaj),pop=historia.poprzedni
  const dodaj=(co,nazwa,jednostka,t,w,prog,ocena,zdanie,metoda)=>{
    if(t===null||w===null)return
    const d=t-w,f=[fakt('pop-'+co+'-teraz',nazwa+': teraz',t,jednostka,{zrodlo:'ten bieg',metoda,kategoria:'porownanie',slowa:['teraz']}),fakt('pop-'+co+'-wtedy',nazwa+': poprzednio',w,jednostka,{zrodlo:zPliku?'plik poprzedniego biegu':'dziennik osoby',metoda,kategoria:'porownanie',slowa:['poprzednio']})]
    q.push({co,roznica:d,w:Math.abs(d)<prog?'tak samo':ocena(d),tekst:Math.abs(d)<prog?zdanie+' ('+f[0].zapis+')':zdanie+' '+f[0].zapis+', poprzednio '+f[1].zapis,fakty:Math.abs(d)<prog?[f[0]]:f})
  }
  const mniej=d=>d<0?'lepiej':'gorzej',zero=x=>x===null?null:Math.max(0,x)
  const P=a.powtorzenia,R=b?.powtorzenia
  if(P&&R){
    const podobne=P.porownywalne&&R.porownywalne&&Math.abs(sredniaM(P.lista)-sredniaM(R.lista))/sredniaM(R.lista)<=.06
    if(podobne){
      dodaj('powt-tempo','tempo powtórzeń','s/km',W(a,'powt-tempo'),W(b,'powt-tempo'),PROGI_POROWNANIA.tempo,d=>{const cel=teraz.plan?.serie?.tempo?.cel;return cel&&W(a,'powt-tempo')<cel.od-.5?'inaczej':mniej(d)},'tempo powtórzeń','suma czasów przez sumę dystansów')
      dodaj('powt-ile','liczba powtórzeń','szt.',P.lista.length,R.lista.length,1,()=>'inaczej','liczba powtórzeń','podział pliku')
      dodaj('powt-rozrzut','rozrzut powtórzeń','%',W(a,'powt-rozrzut'),W(b,'powt-rozrzut'),PROGI_POROWNANIA.rozrzut,mniej,'rozrzut tempa powtórzeń','najwolniejsze minus najszybsze przez średnią')
      dodaj('powt-przerwa','średnia przerwa','s',W(a,'przerwa'),W(b,'przerwa'),PROGI_POROWNANIA.przerwa,()=>'inaczej','średnia przerwa','czas między powtórzeniami')
      if(Math.abs((W(a,'przerwa')??0)-(W(b,'przerwa')??0))>=PROGI_POROWNANIA.przerwa)uwagi.push('Przerwy miały inną długość, a to zmienia tempo powtórzeń.')
    }else uwagi.push('Powtórzenia miały inną długość, więc ich tempa nie porównuję.')
    return {pozycje:q,uwagi,zPliku}
  }
  if(P||R||a.czesci||b?.czesci){
    if(a.czesci&&b?.czesci&&Math.abs(a.czesci.glowna.metry-b.czesci.glowna.metry)/b.czesci.glowna.metry<=.15){dodaj('glowna-tempo','tempo części głównej','s/km',a.czesci.glowna.tempo,b.czesci.glowna.tempo,PROGI_POROWNANIA.tempo,mniej,'tempo części głównej','czas ruchu przez dystans')}
    else uwagi.push(b?'Te treningi mają inny układ, więc ich tempa nie porównuję.':'Ten trening ma swój układ, więc średniego tempa całego biegu nie porównuję.')
    return {pozycje:q,uwagi,zPliku}
  }
  if(historia.porownanie){
    const h=historia.porownanie;dodaj('tempo','tempo','s/km',h.tempo,h.ostatni.tempo,PROGI_POROWNANIA.tempo,d=>spokojny||!a.charakter.rodzaj?'inaczej':mniej(d),'tempo',(h.podstawa==='ruch'?'czas ruchu':'czas całkowity')+' przez dystans')
    if(spokojny&&Math.abs(h.tempo-h.ostatni.tempo)>=PROGI_POROWNANIA.tempo)uwagi.push('To był spokojny bieg, więc szybciej nie znaczy lepiej.')
  }
  dodaj('postoje','postoje','s',zero(W(a,'postoje')),zero(b?W(b,'postoje'):pop.postoje),PROGI_POROWNANIA.postoje,()=>'inaczej','postoje','czas bez ruchu')
  if(b){
    dodaj('rownosc','zmienność tempa','%',W(a,'zmiennosc-tempa'),W(b,'zmiennosc-tempa'),PROGI_POROWNANIA.rownosc,mniej,'zmienność tempa kilometrów','odchylenie standardowe przez średnią')
    const pa=W(a,'roznica-polowy'),pb=W(b,'roznica-polowy')
    if(pa!==null&&pb!==null&&Math.abs(pa-pb)>=PROGI_POROWNANIA.polowy){const o=(x,n)=>fakt('pop-polowy-'+n,'druga połowa wobec pierwszej: '+n,x,'s/km',{zrodlo:n==='teraz'?'ten bieg':'plik poprzedniego biegu',metoda:'różnica temp połów',kategoria:'porownanie',naRozniceZnak:['wolniej','szybciej'],slowa:[n,'druga połowa']}),f=[o(pa,'teraz'),o(pb,'poprzednio')];q.push({co:'polowy',roznica:pa-pb,w:mniej(pa-pb),tekst:'druga połowa wobec pierwszej: '+f[0].zapis+', poprzednio '+f[1].zapis,fakty:f})}
    const ta=W(a,'tempo'),tb=W(b,'tempo'),ha=W(a,'tetno-srednie'),hb=W(b,'tetno-srednie')
    if(zdrowie&&ha&&hb&&a.jakosc.tetno==='dobra'&&b.jakosc.tetno==='dobra'){if(Math.abs(ta-tb)/tb<=PROGI_POROWNANIA.tetnoTempo)dodaj('tetno','tętno przy podobnym tempie','ud./min',ha,hb,hb*PROGI_POROWNANIA.tetno,mniej,'tętno przy podobnym tempie','średnia ważona czasem');else uwagi.push('Tempo obu biegów za bardzo się różni, żeby porównać tętno.')}
    if(Math.abs((a.trasa.naKm??0)-(b.trasa.naKm??0))>5)uwagi.push('Trasy miały inne podbiegi, więc porównanie tempa jest mniej pewne.')
  }
  return {pozycje:q,uwagi,zPliku}
}
