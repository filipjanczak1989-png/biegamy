// Every Second Counts: niezależny kalkulator referencyjny. Nie importuje niczego z produktu.
// Liczy na liczbach całkowitych (milimetry i setne sekundy, BigInt), więc wynik nie zależy od kolejności działań ani od zaokrągleń zmiennoprzecinkowych.
// Zaokrąglenie jest jedno, na samym końcu: do najbliższej całości, połówka w górę.
export const LIMIT={metry:10000000,sekundy:366*86400}
const liczba=x=>typeof x==='number'&&Number.isFinite(x)
const mm=m=>BigInt(Math.round(m*1000)),cs=s=>BigInt(Math.round(s*100))
// Ułamek [licznik, mianownik] w BigInt. null: nie ma z czego liczyć.
export const ulamek=(a,b)=>b>0n?[a,b]:null
export const wartosc=u=>u===null?null:Number(u[0])/Number(u[1])
export const zaokr=u=>u===null?null:Number((2n*u[0]+u[1])/(2n*u[1]))
// Tempo w sekundach na kilometr z sekund i metrów: (cs/100) / (mm/1 000 000).
export const tempo=(sekundy,metry)=>ulamek(cs(sekundy)*10000n,mm(metry))
export const zegar=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')

// Odczyt jednego wpisu. Każde pole jest: liczbą do użycia, brakiem (null, bez wady) albo wadą (wartość odrzucona, pole staje się brakiem).
// Dystans: liczba od 0 do 10 000 km. Czas całkowity: liczba większa od 0, najwyżej 366 dni; zero znaczy brak czasu.
// Czas ruchu: liczba większa od 0 i nie większa od czasu całkowitego, gdy ten jest ważny; zero, null i brak pola znaczą brak pomiaru.
export function odczyt(w){
  const wady=[]
  let metry=null,czas=null,ruch=null
  if(w.metry!=null){if(liczba(w.metry)&&w.metry>=0&&w.metry<=LIMIT.metry)metry=w.metry;else wady.push('dystans')}
  if(w.czas!=null&&w.czas!==0){if(liczba(w.czas)&&w.czas>0&&w.czas<=LIMIT.sekundy)czas=w.czas;else wady.push('czas')}
  if(w.ruch!=null&&w.ruch!==0){if(liczba(w.ruch)&&w.ruch>0&&w.ruch<=LIMIT.sekundy&&(czas===null||w.ruch<=czas))ruch=w.ruch;else wady.push('ruch')}
  return {metry,czas,ruch,wady}
}
// Sekundy treningu do sum (reguła RCII-03): czas ruchu, gdy jest zmierzony, a inaczej czas całkowity.
export const sekundy=w=>{const o=odczyt(w);return o.ruch??o.czas}
export const tempoBiegu=w=>{const o=odczyt(w),s=o.ruch??o.czas;return o.metry>0&&s!==null?wartosc(tempo(s,o.metry)):null}

// Wagi rodzajów przepisane z metodologii formy (dokumenty/METODOLOGIA-FORMY.md), nie importowane z produktu.
export const WAGA={Spokojny:1.5,Regeneracja:1,'Długi':2.5,Progresja:3,Tempo:3.5,'Interwały':4.5,Rytmy:4.5,Podbiegi:4.5,Fartlek:3,Start:5,Rower:1,Spacer:.5,'Trening siłowy':1.2,'Joga i mobilność':.6,'Pływanie':1}
// Punkty obciążenia: minuty × waga rodzaju, zaokrąglone na końcu. Bez rodzaju albo bez czasu punktów nie ma.
export const punkty=w=>{
  const s=sekundy(w),k=WAGA[w.rodzaj]
  return k===undefined||s===null?null:zaokr(ulamek(cs(s)*BigInt(Math.round(k*10)),60000n))
}
const S=(l,f)=>l.reduce((n,w)=>n+f(w),0n)
const ile=(l,f)=>Number(S(l,f))
// Kontrakt tempa zbioru biegów (U-02). Trzy tempa stoją osobno i każde mówi, z których biegów powstało.
export function zbior(wpisy){
  const b=wpisy.filter(w=>w.grupa==='bieg').map(w=>({w,o:odczyt(w)}))
  const wazne=b.filter(x=>x.o.metry>0&&x.o.czas!==null),r=wazne.filter(x=>x.o.ruch!==null),bez=wazne.filter(x=>x.o.ruch===null)
  const M=l=>S(l,x=>mm(x.o.metry)),T=(l,f)=>S(l,x=>cs(f(x.o))),t=(c,m)=>zaokr(ulamek(c*10000n,m))
  const zs=T(wazne,o=>o.ruch??o.czas),wadliwe=b.filter(x=>x.o.wady.length)
  return {biegow:b.length,
    calkowite:{biegow:wazne.length,metry:Number(M(wazne))/1000,sekundy:Number(T(wazne,o=>o.czas))/100,tempo:t(T(wazne,o=>o.czas),M(wazne))},
    wRuchu:{biegow:r.length,metry:Number(M(r))/1000,sekundy:Number(T(r,o=>o.ruch))/100,sekundyCalkowite:Number(T(r,o=>o.czas))/100,zPostojem:r.filter(x=>x.o.ruch<x.o.czas).length,tempo:t(T(r,o=>o.ruch),M(r))},
    // Od dogrywki (ESC-21) postoje niosą stan pomiaru, a bez pomiaru sekundy to null. Wzorzec liczy osobna funkcja postoje().
    postoje:postoje(wpisy),
    zastepcze:{biegow:wazne.length,metry:Number(M(wazne))/1000,sekundy:Number(zs)/100,tempo:t(zs,M(wazne)),podstawa:!wazne.length?null:!bez.length?'ruch':!r.length?'calosc':'mieszana'},
    bezPomiaruRuchu:{biegow:bez.length,metry:Number(M(bez))/1000},
    kompletnosc:{biegowZPomiarem:r.length,biegow:wazne.length,metryZPomiarem:Number(M(r))/1000,metry:Number(M(wazne))/1000,pelna:wazne.length>0&&!bez.length},
    pominiete:{bezDystansu:b.filter(x=>!(x.o.metry>0)).length,bezCzasu:b.filter(x=>x.o.metry>0&&x.o.czas===null).length},
    odrzucone:{ile:wadliwe.length,pola:Object.fromEntries(['dystans','czas','ruch'].map(p=>[p,wadliwe.filter(x=>x.o.wady.includes(p)).length]))}}
}
// Dotychczasowe wskaźniki produktu, policzone niezależnie na odczytanych wartościach.
export const tempoSpokojne=(wpisy,narzucona=null)=>{
  // Decyzja integratora z 29.12.2026: bez mieszania podstaw. Trzy zmierzone biegi: ruch z nich. Mniej: czas całkowity ze wszystkich.
  const s=wpisy.filter(w=>w.grupa==='bieg'&&w.rodzaj==='Spokojny').map(odczyt).filter(o=>o.metry>0),z=s.filter(o=>o.ruch!==null),pole=narzucona??(z.length>=3?'ruch':'czas'),l=pole==='ruch'?z:s.filter(o=>o.czas!==null)
  return l.length>=3?{biegow:l.length,tempo:zaokr(ulamek(S(l,o=>cs(o[pole]))*10000n,S(l,o=>mm(o.metry)))),podstawa:pole==='ruch'?'ruch':'calosc'}:null
}
// Seria okresów ma jedną podstawę: ruch tylko wtedy, gdy każdy okres z tempem ma trzy zmierzone biegi.
export const podstawaSerii=okresy=>{const t=okresy.map(l=>tempoSpokojne(l,'czas')?tempoSpokojne(l):null).filter(Boolean);return t.length&&t.every(x=>x.podstawa==='ruch')?'ruch':'czas'}
export const obciazenie=wpisy=>{const p=wpisy.map(punkty);return {punkty:p.reduce((n,x)=>n+(x??0),0),treningi:wpisy.length,bezPunktow:p.filter(x=>x===null).length,dni:new Set(wpisy.map(w=>w.dzien)).size}}
export const sumyBiegow=wpisy=>{const l=wpisy.filter(w=>w.grupa==='bieg').map(odczyt);return {ile:l.length,metry:ile(l,o=>mm(o.metry??0))/1000,czas:ile(l,o=>cs(o.ruch??o.czas??0))/100,bezDystansu:l.filter(o=>!(o.metry>0)).length,najdluzszy:Math.max(0,...l.map(o=>o.metry??0))||null}}
// Odcinki: sumy powtórzeń i przerw oraz tempo z sum (nie średnia temp).
export const sumaOdcinkow=l=>({metry:l.reduce((n,x)=>n+(x.ile??1)*x.metry,0),czas:l.reduce((n,x)=>n+(x.ile??1)*x.czas,0)})

// Dogrywka (ESC-19, ESC-20, ESC-21).
// Raport dziennika importów: sumy obejmują wszystkie wpisy, a tempo i prędkość tylko wpisy z dystansem, na ich własnym czasie ruchu.
// Bez pomiaru ruchu choć jednego wpisu z dystansem tempa nie ma. Wyniki jako ułamki skrócone do 9 miejsc.
const d9=x=>x===null?null:Math.round(x*1e9)/1e9
export const raportImportow=wpisy=>{
  const l=wpisy.map(odczyt),zD=l.filter(o=>o.metry>0),M=S(zD,o=>mm(o.metry)),pelny=zD.length>0&&zD.every(o=>o.ruch!==null),RD=pelny?S(zD,o=>cs(o.ruch)):null
  return {metry:Number(M)/1000,czas:ile(l,o=>cs(o.czas??0))/100,ruch:l.length>0&&l.every(o=>o.ruch!==null)?ile(l,o=>cs(o.ruch))/100:null,liczba:l.length,
    tempo:RD===null?null:d9(wartosc(ulamek(RD*10000n,M))),kmh:RD===null?null:d9(wartosc(ulamek(M*36n,RD*100n)))}
}
// Kierunek zmiany tempa między dwoma okresami {sekundy, metry}: dokładny iloczyn krzyżowy w setnych sekundy i milimetrach.
export const kierunek=(teraz,wczesniej)=>{
  const x=cs(teraz.sekundy)*mm(wczesniej.metry),y=cs(wczesniej.sekundy)*mm(teraz.metry)
  return x<y?'szybciej':x>y?'wolniej':'bez zmiany'
}
// Stan wiedzy o postojach we wszystkich biegach, także bez dystansu (zlecenie Dyrektora po dogrywce, 29.12.2026). Zero sekund istnieje tylko przy pełnym pomiarze.
export const postoje=wpisy=>{
  const l=wpisy.filter(w=>w.grupa==='bieg').map(odczyt),r=l.filter(o=>o.ruch!==null&&o.czas!==null),sek=Number(S(r,o=>cs(o.czas)-cs(o.ruch)))/100
  const stan=!l.length?'brak biegów':!r.length?'brak pomiaru':r.length<l.length?'częściowy pomiar':sek>0?'postoje':'bez postojów'
  return {stan,biegow:r.filter(o=>o.ruch<o.czas).length,sekundy:r.length?sek:null,wRuchu:Number(S(r,o=>cs(o.ruch)))/100,razem:Number(S(r,o=>cs(o.czas)))/100,zPomiarem:r.length,bezPomiaru:l.length-r.length}
}
// Podsumowanie dziennika. Od dogrywki (ESC-19) tempo dzieli czas ruchu wpisów z dystansem przez ich dystans; wcześniej ten wzorzec
// powtarzał błąd produktu i dzielił czas ruchu wszystkich wpisów przez dystans tylko części z nich.
export const raport=wpisy=>{const x=raportImportow(wpisy);return {metry:x.metry,czas:x.czas,ruch:x.ruch,liczba:x.liczba,tempo:x.tempo}}
