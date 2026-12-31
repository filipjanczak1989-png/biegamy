// Pamięć wyników narzędzi (Sports Brain III, etap VI): ponowne użycie wyniku zamiast ponownego liczenia, bezpieczne wobec korekt i zgód.
// Wynik wolno oddać z pamięci tylko wtedy, gdy nic, od czego zależy, się nie zmieniło:
//   klucz  = osoba, narzędzie, argumenty, odbiorca (zawodnik albo trener), relacja (klub i trener), zgody (sport, zdrowie), udostępnienie historii trenerowi
//   odcisk = dzień „dziś” i wszystkie wersje zapisów, jednostki planu, niedostępności i zgłoszenia osoby
// Korekta biegu, późny import, usunięcie, zmiana planu albo nowy dzień zmieniają odcisk: stary wynik przestaje pasować i jest liczony od nowa.
// Zmiana zgody zmienia klucz, a wycofanie zgody usuwa z pamięci wszystkie wyniki osoby (wycofanoZgode), żeby nic po niej nie zostało.
// Pamięć niczego nie liczy i nie utrwala: żyje w procesie. Wyniki są zamrożone, więc odbiorca nie zmieni cudzej kopii.
export const KONTRAKT_PAMIECI='biegamy-pamiec-wynikow-v1'
const mieszaj=(h,s)=>{let a=h[0],b=h[1];for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)+c)|0}h[0]=a;h[1]=b}
const P=x=>x===undefined||x===null?'':typeof x==='object'?JSON.stringify(x):String(x)
// Odcisk danych osoby: dwa niezależne skróty 32-bitowe i liczności. Liczy się liniowo po zapisach, bez dat i bez stref (o rząd wielkości taniej niż analiza).
export function odciskDanych(dane){
  const h=[2166136261|0,5381]
  mieszaj(h,P(dane.dzis)+'|'+P(dane.historiaUdostepniona))
  for(const z of dane.zapisy??[])mieszaj(h,z.dostawca+'|'+z.id+'|'+P(z.wersja)+'|'+P(z.aktywny)+'|'+z.utc+'|'+P(z.dzien)+'|'+P(z.metry)+'|'+P(z.czas)+'|'+P(z.ruch)+'|'+P(z.zapisano)+'|'+P(z.rodzaj)+'|'+P(z.grupa)+'|'+P(z.zrodlo)+'|'+P(z.strefa)+'|'+P(z.nazwa)+'|'+P(z.duplikatOd)+'|'+P(z.sprzedZgody)+'|'+P(z.szczegoly)+'|'+P(z.pomiary)+';')
  for(const j of dane.jednostki??[])mieszaj(h,P(j.id)+'|'+j.data+'|'+P(j.typ)+'|'+P(j.cel)+'|'+P(j.autor)+';')
  mieszaj(h,P(dane.niedostepnosci)+P(dane.zgloszenia)+P(dane.treningi?.length))
  return (h[0]>>>0).toString(36)+'.'+(h[1]>>>0).toString(36)+'.'+(dane.zapisy?.length??0)+'.'+(dane.jednostki?.length??0)
}
const porzadek=x=>Array.isArray(x)?x.map(porzadek):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,porzadek(x[k])])):x
const zamroz=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))zamroz(v)}return x}
export const kluczWyniku=({osoba,narzedzie,argumenty={},odbiorca='zawodnik',relacja=null,zgody={}})=>[osoba,narzedzie,JSON.stringify(porzadek(argumenty)),odbiorca,relacja??'',zgody.sport===true?1:0,zgody.zdrowie===true?1:0].join('\u0001')
export const nowaPamiec=({limit=20000}={})=>({kontrakt:KONTRAKT_PAMIECI,limit,wpisy:new Map,odciski:new WeakMap,licznik:{trafienia:0,liczenia:0,uniewaznienia:0,wyrzucone:0,bezPamieci:0}})
// licz() jest wywoływane tylko wtedy, gdy w pamięci nie ma wyniku pasującego do klucza i do odcisku. rewizja: licznik zmian z One, jeśli sterownik go ma
// (wtedy odcisk nie jest liczony z danych). Wyniku z błędem wywołania pamięć nie przechowuje.
// relacja: klub i trener, dla którego liczono. Trener bez podanej relacji nie korzysta z pamięci: po zmianie klubu nowy trener nie może dostać wyniku starego.
export function zPamieci(pamiec,{osoba,narzedzie,argumenty,odbiorca,relacja,zgody,dane,rewizja},licz){
  if(!osoba||!dane){pamiec.licznik.bezPamieci++;return {wynik:licz(),zrodlo:'policzone',powod:'brak osoby albo danych'}}
  if(odbiorca&&odbiorca!=='zawodnik'&&odbiorca!=='wlasciciel'&&!relacja){pamiec.licznik.bezPamieci++;return {wynik:licz(),zrodlo:'policzone',powod:'odbiorca inny niż zawodnik, a brak relacji'}}
  let odcisk=rewizja!==undefined?'r'+rewizja+'|'+dane.dzis:pamiec.odciski.get(dane);if(odcisk===undefined){odcisk=odciskDanych(dane);pamiec.odciski.set(dane,odcisk)}
  const k=kluczWyniku({osoba,narzedzie,argumenty,odbiorca,relacja,zgody}),jest=pamiec.wpisy.get(k)
  if(jest&&jest.odcisk===odcisk){pamiec.licznik.trafienia++;pamiec.wpisy.delete(k);pamiec.wpisy.set(k,jest);return {wynik:jest.wynik,zrodlo:'pamięć',powod:null}}
  const powod=jest?'dane osoby zmieniły się od poprzedniego liczenia':'pierwsze liczenie';if(jest)pamiec.licznik.uniewaznienia++
  const wynik=zamroz(licz());pamiec.licznik.liczenia++
  if(wynik?.stan!=='błąd wywołania'){pamiec.wpisy.delete(k);pamiec.wpisy.set(k,{odcisk,wynik,osoba,odbiorca,relacja:relacja??null})
    while(pamiec.wpisy.size>pamiec.limit){pamiec.wpisy.delete(pamiec.wpisy.keys().next().value);pamiec.licznik.wyrzucone++}}
  return {wynik,zrodlo:'policzone',powod}
}
// Usunięcie wszystkich wyników osoby: po wycofaniu zgody, usunięciu konta albo na żądanie sterownika.
export function wycofanoZgode(pamiec,osoba){let n=0;for(const [k,w] of pamiec.wpisy)if(w.osoba===osoba){pamiec.wpisy.delete(k);n++}return n}
export const uniewaznij=wycofanoZgode
// Koniec relacji (zmiana klubu albo trenera): znikają wyniki policzone dla tamtego trenera, wyniki zawodnika zostają.
export function zakonczonoRelacje(pamiec,osoba,relacja){let n=0;for(const [k,w] of pamiec.wpisy)if(w.osoba===osoba&&w.relacja===relacja){pamiec.wpisy.delete(k);n++}return n}
export const kontraktPamieci=()=>({kontrakt:KONTRAKT_PAMIECI,klucz:['osoba','narzędzie','argumenty (kolejność pól bez znaczenia)','odbiorca','relacja (klub i trener; dla trenera obowiązkowa)','zgoda sport','zgoda zdrowie'],odcisk:'dzień dziś + wszystkie wersje zapisów, plan, niedostępności, zgłoszenia; albo rewizja z One',
  zasady:['wynik z pamięci jest identyczny z policzonym na nowo: sprawdza to odbior/obciazenie-lata.mjs na każdym wyniku','każda zmiana danych osoby unieważnia wszystkie jej wyniki: unieważnianie jest zgrubne, ale nie może zostawić starej liczby',
    'zmiana zgody albo odbiorcy to inny klucz: wynik policzony za zgodą nie jest oddawany bez niej','po wycofaniu zgody sterownik woła wycofanoZgode: w pamięci nie zostaje żaden wynik osoby','pamięć jest w procesie, bez zapisu na dysk i bez wysyłania','wyniki są zamrożone'],
  funkcje:{nowaPamiec:'({limit})',zPamieci:'(pamiec,{osoba,narzedzie,argumenty,odbiorca,relacja?,zgody,dane,rewizja?},licz) → {wynik,zrodlo: pamięć|policzone,powod}',wycofanoZgode:'(pamiec,osoba) → liczba usuniętych',zakonczonoRelacje:'(pamiec,osoba,relacja) → liczba usuniętych',odciskDanych:'(dane) → tekst'}})
