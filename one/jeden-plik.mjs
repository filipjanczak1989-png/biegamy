// Jeden plik, jeden odczyt. Z tych samych bajtów powstaje to, co trafia do dziennika (okrążenia albo segmenty, bez trasy, tętna i mocy), i to, co widać na mapie i wykresach.
// Wszystko zostaje w przeglądarce. Do serwera idzie tylko to, co osoba zatwierdzi, i nigdy położenie.
import {bezPomiarow,czytajFit,podsumujFit,podsumujGpx,rozbieznosc,sladObokLicznika} from './lapy.mjs'
import {czytajPrzebieg,czytajTelefon} from './przebieg.mjs'
const EPOKA=Date.UTC(1989,11,31)
const wymagaj=(ok,opis)=>{if(!ok)throw Object.assign(Error(opis),{kod:400})}
// Segmenty śladu GPX i TCX liczone dokładnie tak jak dotąd w dzienniku (lapy.mjs: czytajGpx, tcxNaGpx): kula 6371 km, bez wysokości, przerwy poza sumą, a w TCX przerwa
// ponad 10 s zaczyna nowy segment. Ten sam plik musi dać te same liczby, bo po nich serwer poznaje powtórkę.
export function segmentySladu(plik,nr=0){
  const s=plik.surowe,c=s.czesci[nr],l=[]
  wymagaj(!plik.bezStrefy,'Plik nie podaje strefy czasowej, więc nie wiadomo, o której zaczął się bieg. Wpisz ten bieg ręcznie.')
  wymagaj(['bieg','nieznana','marsz','inna'].includes(c.dyscyplina),'Z pliku zapisujemy bieg. Inny trening dodaj przyciskiem „Dodaj trening inny niż bieg”.')
  const granice=new Set(s.segmenty??[])
  let seg=null,a=null
  const zamknij=()=>{if(seg&&seg.n>1&&Math.round(seg.d*100)>0)l.push([(seg.od-EPOKA)/1000,seg.do-seg.od,null,Math.round(seg.d*100),null,null,null,null,null]);seg=null}
  for(const [i,p] of s.probki.entries()){
    if(!(p.t>=c.od&&p.t<=c.do)||p.lat===undefined||p.lon===undefined)continue
    const t=Math.round(p.t*1000)
    if(a&&t<=a.t)continue
    if(!seg||(plik.format==='TCX'?t-a.t>10000:granice.has(i))){
      zamknij()
      // Dziennik zna start co do sekundy. Ułamek sekundy dokładamy do czasu, niczego nie ucinamy.
      seg={od:Math.floor(t/1000)*1000,do:t,d:0,n:0}
    }else{
      const r=Math.PI/180,h=Math.sin((p.lat-a.lat)*r/2)**2+Math.cos(p.lat*r)*Math.cos(a.lat*r)*Math.sin((p.lon-a.lon)*r/2)**2
      seg.d+=12742000*Math.asin(Math.sqrt(Math.min(1,h)))
    }
    seg.do=t;seg.n++
    a={t,lat:p.lat,lon:p.lon}
  }
  zamknij()
  wymagaj(l.length,plik.format==='TCX'?'Ten plik TCX nie ma śladu trasy. Bieg z bieżni dopisz ręcznie.':'W tym pliku nie ma śladu z czasem, więc nie ma z czego policzyć biegu.')
  // Serwer przyjmuje 40 segmentów. Plik z większą liczbą przerw łączymy od najkrótszej przerwy: dystans zostaje, a czas przerwy wchodzi do czasu całkowitego jak zawsze.
  while(l.length>40){
    let j=1
    for(let i=1;i<l.length;i++)if(l[i][0]*1000-l[i-1][0]*1000-l[i-1][1]<l[j][0]*1000-l[j-1][0]*1000-l[j-1][1])j=i
    const [x,y]=[l[j-1],l[j]];l.splice(j-1,2,[x[0],(y[0]-x[0])*1000+y[1],null,x[3]+y[3],null,null,null,null,null])
  }
  return l
}
// Zwraca {format,nazwa,bajty,plik,telefon,doDziennika(nr)}. plik: wejście dla przebieg(). null, gdy źródło podało samo podsumowanie (wtedy telefon albo podsumowanie).
export function jedenPlik(bajty,nazwa=''){
  wymagaj(bajty instanceof Uint8Array&&bajty.length>20,'Ten plik jest pusty.')
  if(/^\s*\{/.test(new TextDecoder().decode(bajty.subarray(0,40)))){
    let o
    try{o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bajty))}catch{}
    wymagaj(o?.v===1&&['biegamy-podsumowanie','biegamy-trening'].includes(o.typ)&&o.trening&&typeof o.trening==='object','To nie jest plik treningu z aplikacji BiegaMy Bieg.')
    const t=o.trening
    return {format:'telefon',nazwa,bajty,plik:o.slad?czytajTelefon(o,nazwa):null,telefon:{sesja:t.sesja,utc:t.utc,metry:t.metry,czas:t.czas,ruch:t.ruch,szacowane:t.szacowaneM,jakosc:t.jakosc,rodzaj:t.rodzaj},
      // Do serwera idzie samo podsumowanie. Ślad z pliku zostaje w przeglądarce.
      tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:t})}
  }
  let plik
  try{plik=czytajPrzebieg(bajty,nazwa)}
  catch(e){
    // Zegarek bez próbek, na przykład zapis z bieżni albo stary model: w pliku są same okrążenia. Do dziennika wystarczą, na wykresy nie.
    let podsumowanie
    try{podsumowanie=podsumujFit(bezPomiarow(czytajFit(bajty)))}catch{throw e}
    return {format:'fit',nazwa,bajty,plik:null,telefon:null,podsumowanie,doDziennika}
  }
  return {format:plik.format.toLowerCase(),nazwa,bajty,plik,telefon:null,doDziennika}
  function doDziennika(nr=0){
    if(plik&&plik.format!=='FIT'){
      const lapy=segmentySladu(plik,nr),c=plik.surowe.czesci[nr]
      // TCX też niesie licznik zegarka obok śladu. Dystans liczymy ze śladu, ale o sprzeczności mówimy tak samo jak przy FIT.
      const slad=plik.format==='TCX'?sladObokLicznika(plik.surowe.probki.filter((p,i,l)=>p.t>=c.od&&p.t<=c.do&&p.lat!==undefined&&p.lon!==undefined).filter((p,i,l)=>!i||p.t>l[i-1].t).map(p=>({t:p.t,...(p.d===undefined?{}:{cm:Math.round(p.d*100)}),sz:p.lat,dl:p.lon}))):null
      return {lapy,w:podsumujGpx(lapy),roznica:null,obok:slad?{jakosc:{cofniecia:[],luki:[],slad:{...slad,zeSladu:true}}}:{}}
    }
    const obok={},lapy=bezPomiarow(czytajFit(bajty,obok))
    return {lapy,w:podsumujFit(lapy),roznica:rozbieznosc(lapy,obok),obok}
  }
}
