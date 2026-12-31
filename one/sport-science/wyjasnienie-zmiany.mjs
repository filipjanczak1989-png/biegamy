// Dlaczego mój wynik się zmienił (Sports Brain VII). Bierze różnice policzone silnikami One (odbior/wyniki-osoby.mjs → roznice) i układa z nich opis dla człowieka.
// Sam niczego nie liczy: każda liczba w opisie jest liczbą z wejścia. Nie zgaduje powodu: gdy One go nie zapisało, opis mówi to wprost.
export const KONTRAKT_WYJASNIENIA='biegamy-wyjasnienie-zmiany-v1'
const zamien=(x,n)=>x.toLocaleString('pl-PL',{minimumFractionDigits:0,maximumFractionDigits:n})
export const km=m=>zamien(m/1000,2)+' km'
export const czas=s=>{const t=Math.round(s),h=Math.floor(t/3600),dwa=n=>String(n).padStart(2,'0'),m=Math.floor(t%3600/60);return h?h+':'+dwa(m)+':'+dwa(t%60):m+':'+dwa(t%60)}
const MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'],MIAN=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień']
export const dzien=d=>{const [r,m,n]=d.split('-').map(Number);return n+' '+MIES[m-1]+' '+r}
const miesiac=m=>MIAN[+m.slice(5)-1]+' '+m.slice(0,4)
export const POWODY=Object.freeze({
  'dystans osoba':'Dystans tego treningu został poprawiony ręcznie.','czas osoba':'Czas tego treningu został poprawiony ręcznie.','ukryty osoba':'Ten trening został ukryty na Twoim koncie.','przywrocony osoba':'Ten trening został przywrócony na Twoim koncie.',
  'pomiar drugi':'Na Twoim koncie wybrano pomiar z drugiego urządzenia. Trening nadal liczy się raz.','dystans zrodlo':'Zegarek lub jego serwis przysłał poprawione dane.','dystans plik':'Wczytano poprawiony plik tego treningu.','nowy zrodlo':'Trening dotarł z opóźnieniem. Liczy się w dniu, w którym się odbył.',
  'rodzaj osoba':'Zmieniono rodzaj tego treningu.','nazwa osoba':'Zmieniono tylko nazwę tego treningu.'})
export const NIEZNANY='One nie zapisało powodu tej zmiany.'
const tekst=v=>v===null?null:typeof v==='string'&&/^[[{]/.test(v)?JSON.parse(v):v
const OPIS={
  dziennik:(o,p,a,b)=>{if(p==='tempo'||p==='treningi'||/^(wpis|dzień)/.test(o))return null;const f=p==='metry'?km:czas,k=o.startsWith('tydzień')?'Tydzień od '+dzien(o.slice(11)):o.startsWith('miesiąc')?miesiac(o.slice(8)):'Rok '+o.slice(4);return {co:k[0].toUpperCase()+k.slice(1)+(p==='metry'?', dystans':', czas'),bylo:a===null?'brak':f(a),jest:b===null?'brak':f(b)}},
  rekord:(o,p,a,b)=>{const f=x=>x===null?'brak':czas(x[0])+', '+dzien(x[1]);return {co:'Rekord: '+o.replace(/ zyciowy$/,'').replace(/ rok$/,', ten rok').replace(/ sezon$/,', ten sezon'),bylo:f(a),jest:f(b)}},
  prognoza:(o,p,a,b)=>{const f=x=>x===null?'za mało danych':'od '+czas(x[0])+' do '+czas(x[1]);return {co:'Prognoza na '+o,bylo:f(a),jest:f(b),uwaga:'To szacunek, a nie pewny wynik.'}},
  akcja:(o,p,a,b)=>({co:'Twój wkład w trwającą akcję',bylo:a===null?'brak':km(a),jest:b===null?'brak':km(b)}),
  miejsce:(o,p,a,b)=>o==='Twoje'?{co:'Twoje miejsce w klasyfikacji',bylo:a===null?'brak':String(a),jest:b===null?'brak':String(b)}:null,
  sprzet:(o,p,a,b)=>({co:'Przebieg: '+o,bylo:km(a??0),jest:km(b??0)}),
  cel:(o,p,a,b)=>({co:'Cel tygodnia',bylo:a===null?'brak':a.procent+'%',jest:b===null?'brak':b.procent+'%'}),
  plan:(o,p,a,b)=>({co:'Wykonanie planu tego dnia',bylo:typeof a==='number'?zamien(a,1)+'%':'brak wykonania',jest:typeof b==='number'?zamien(b,1)+'%':'brak wykonania'})}
// Rodziny bez własnego zdania: liczby pochodne, których człowiek nie zapisuje. Opis tylko je wymienia.
export const POCHODNE=Object.freeze({okresy:'raport okresu u Ciebie i trenera',trend:'trend tygodni',forma:'forma i obciążenie',profil:'profil z ostatnich 12 tygodni',pojedynek:'wynik trwającego pojedynku'})
// zmiana: {co:'dystans'|'czas'|'ukryty'|'przywrocony'|'pomiar'|'nowy'|'rodzaj', kto:'osoba'|'drugi'|'zrodlo'|'plik'|null, dzien, bylo?, jest?}. roznice: [{klucz,rodzina,bylo,jest}]. nazwy: {id odznaki → nazwa}.
export function wyjasnij({zmiana,roznice,nazwy={}}){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(zmiana?.dzien??''))throw Error('Brak dnia treningu')
  const zmienilo=[],pochodne=new Set(),zostaje=[]
  for(const {klucz,rodzina,bylo,jest} of roznice){
    const [,o,p]=klucz.split('|'),a=tekst(bylo),b=tekst(jest)
    if(rodzina==='warunek'){if(b===null)zostaje.push('Odznaka „'+(nazwy[o]??o)+'” zostaje w gablocie, choć dziś jej warunek nie byłby spełniony.');continue}
    if(rodzina==='gablota'){if(b===null)throw Error('Odznaka nie może zniknąć z gabloty: '+o);zmienilo.push({co:'Nowa odznaka',bylo:'brak',jest:nazwy[o]??o});continue}
    if(rodzina==='kamien'){if(b===null)zostaje.push('Wspólny kamień '+km(+o)+' zostaje, jeśli grupa już go osiągnęła.');continue}
    if(rodzina==='archiwum')throw Error('Zakończona akcja nie może się zmienić')
    if(POCHODNE[rodzina]){pochodne.add(POCHODNE[rodzina]);continue}
    const w=OPIS[rodzina]?.(o,p,a,b);if(w&&w.bylo!==w.jest)zmienilo.push(w)
  }
  const waga=x=>['Tydzień','Rekord','Twoje miejsce','Twój wkład','Nowa odznaka'].findIndex(k=>x.co.startsWith(k));zmienilo.sort((a,b)=>(waga(a)+1||99)-(waga(b)+1||99))
  return {kontrakt:KONTRAKT_WYJASNIENIA,naglowek:zmienilo.length||pochodne.size?'Zmienił się trening z '+dzien(zmiana.dzien):'Nic się nie zmieniło',powod:POWODY[zmiana.co+' '+zmiana.kto]??NIEZNANY,
    trening:zmiana.bylo===undefined?null:{bylo:zmiana.co==='czas'?czas(zmiana.bylo):km(zmiana.bylo),jest:zmiana.jest===null?'ukryty':zmiana.co==='czas'?czas(zmiana.jest):km(zmiana.jest)},zmienilo,takze:[...pochodne],zostaje,
    stale:['Zdobyte odznaki zostają w gablocie.','Wyniki zakończonych akcji się nie zmieniają.']}
}
