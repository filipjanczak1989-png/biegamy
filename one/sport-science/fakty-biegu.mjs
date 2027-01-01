// Wspólne części analizy biegu: kategorie twierdzeń, umowne progi, zapis liczb i fakt z pochodzeniem.
export const KATEGORIE=Object.freeze({pomiar:'fakt z pomiaru',obliczenie:'wynik obliczenia',porownanie:'porównanie historyczne',hipoteza:'hipoteza interpretacyjna',brak:'brak wystarczających danych'})
// Umowy tego modułu. To progi produktowe, a nie wyniki badań: mają oddzielić widoczną różnicę od szumu pomiaru (WERYFIKACJA-NAUKOWA.md).
export const UMOWY=Object.freeze({
  polowy:.01,           // od tej różnicy połów mówimy o szybszej albo wolniejszej połowie
  zwolnienie:.03,       // trwała utrata tempa: średnia po punkcie zmiany wolniejsza o tyle
  koncowka:.03,         // przyspieszenie na końcu
  odstaje:.06,          // odcinek inny od mediany
  minCzesc:.5,          // niepełny kilometr krótszy niż pół nie staje do porównań
  postojS:10,           // od tylu sekund zatrzymanie jest momentem
  dryfS:2400,           // dryf liczymy od 40 minut biegu po rozgrzewce
  dryfRozgrzewkaS:600,dryfPostoje:.03,dryfTempo:.05,dryfPodejscia:12,
  pokrycieTetna:.9,nachylenie:2,podbiegM:150,podbiegWGore:5,skokTetna:12,kadencjaMin:120,zmianaKadencji:.04})
export const suma=(l,f=x=>x)=>l.reduce((n,x)=>n+f(x),0),sr=l=>l.length?suma(l)/l.length:null
export const mediana=l=>{const s=[...l].sort((a,b)=>a-b),n=s.length;return n?n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2:null}
// ── Zapis liczb. Jedno miejsce zaokrągleń, jawna reguła przy każdym fakcie. ──
export const pl=(n,m=0)=>n.toLocaleString('pl-PL',{minimumFractionDigits:0,maximumFractionDigits:m,useGrouping:false}),dwa=n=>String(n).padStart(2,'0')
export const zegar=s=>{const x=Math.round(s);return x>=3600?Math.floor(x/3600)+':'+dwa(Math.floor(x%3600/60))+':'+dwa(x%60):Math.floor(x/60)+':'+dwa(x%60)}
export const ZAPISY=Object.freeze({
  m:[v=>pl(Math.round(v)/1000,2)+' km','do 10 m, zapis w kilometrach'],mKrotko:[v=>pl(Math.round(v))+' m','do 1 m'],s:[v=>zegar(v),'do 1 s'],'s/km':[v=>zegar(v)+' min/km','do 1 s na kilometr'],
  'Δs/km':[v=>pl(v)+' s/km','do 1 s na kilometr'],'km/h':[v=>pl(v,1)+' km/h','do 0,1 km/h'],'ud./min':[v=>pl(v)+' ud./min','do 1 uderzenia'],'kroki/min':[v=>pl(v)+' '+(x=>x===1?'krok':x%10>=2&&x%10<=4&&(x%100<12||x%100>14)?'kroki':'kroków')(Math.round(v))+'/min','do 1 kroku'],'%':[v=>pl(v,1)+'%','do 0,1 punktu'],
  W:[v=>pl(v)+' W','do 1 W'],'°C':[v=>pl(v)+'°C','do 1 stopnia'],cm:[v=>pl(v)+' cm','do 1 cm'],mm:[v=>pl(v,1)+' mm','do 0,1 mm'],ms:[v=>pl(v)+' ms','do 1 ms'],'szt.':[v=>pl(v),'liczba całkowita'],'r':[v=>pl(v,2),'do 0,01']})
export const zapisz=(v,jednostka)=>v===null?null:(ZAPISY[jednostka]??ZAPISY['szt.'])[0](v)
// Dane o zdrowiu: tętno i wszystko, co z niego wynika. Reszta to dane sportowe.
const ZDROWIE=/tetn|stref|dryf/
export function fakt(id,nazwa,wartosc,jednostka,{zrodlo='plik treningu',metoda,zakres=null,jakosc='dobra',kategoria='obliczenie',powod=null,slowa=[],naRozniceZnak=null}={}){
  const jest=typeof wartosc==='number'&&Number.isFinite(wartosc),klucz=jednostka==='m'&&Math.abs(wartosc)<1000?'mKrotko':naRozniceZnak&&jednostka==='s/km'?'Δs/km':jednostka,zero=jest&&!/[1-9]/.test(zapisz(Math.abs(wartosc),klucz))
  return {id,nazwa,wartosc:jest?wartosc:null,jednostka,zapis:jest?(naRozniceZnak?zero?'bez różnicy':zapisz(Math.abs(wartosc),klucz)+' '+(wartosc>0?naRozniceZnak[0]:naRozniceZnak[1]):zapisz(wartosc,klucz)):null,zaokraglenie:(ZAPISY[klucz]??['','liczba całkowita'])[1],
    zrodlo,metoda,zakres,jakosc:jest?jakosc:'brak',kategoria:jest?kategoria:'brak',zgoda:ZDROWIE.test(id)?'zdrowie':'sport',...(slowa.length?{slowa}:{}),...(naRozniceZnak?{znak:zero?0:Math.sign(wartosc)||0,kierunek:zero||!jest?null:wartosc>0?naRozniceZnak[0]:naRozniceZnak[1]}:{}),...(jest?{}:{powod:powod??'brak danych'})}
}
// Punkt, od którego bieg jest trwale wolniejszy: najlepszy podział na dwie średnie, po co najmniej dwa odcinki z każdej strony.
// Warunek trwałości: żaden późniejszy odcinek nie wraca do średniej sprzed zmiany, a różnica przekracza umowę. Inaczej punktu nie ma.
// Przy trzech i czterech powtórzeniach po jednej stronie wystarcza jedno.
export function punktZmiany(l,{prog=UMOWY.zwolnienie,min=2}={}){
  if(l.length<2*min+1)return null
  let naj=null
  for(let k=min;k<=l.length-min;k++){
    const a=sr(l.slice(0,k).map(x=>x.tempo)),b=sr(l.slice(k).map(x=>x.tempo)),s=suma(l.slice(0,k),x=>(x.tempo-a)**2)+suma(l.slice(k),x=>(x.tempo-b)**2)
    if(!naj||s<naj.s)naj={k,a,b,s}
  }
  const r=(naj.b-naj.a)/naj.a
  return r>=prog&&l.slice(naj.k).every(x=>x.tempo>naj.a*(1+prog/3))?{...naj,roznica:naj.b-naj.a,udzial:r}:null
}
export const dystansu=m=>zapisz(m,Math.abs(m)<1000?'mKrotko':'m')
