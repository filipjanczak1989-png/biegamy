// Rodzaje treningów w dzienniku. Grupa decyduje, do czego trening się liczy: kilometry biegowe mają wyłącznie biegi.
export const GRUPY={bieg:'Bieganie',rower:'Rower',sila:'Siła',inne:'Pozostałe'}
export const AKTYWNOSCI={
  'Rower':{grupa:'rower',metry:true},'Trening siłowy':{grupa:'sila'},
  'Spacer':{grupa:'inne',metry:true},'Pływanie':{grupa:'inne',metry:true},'Joga i mobilność':{grupa:'inne'},
  'Narty':{grupa:'inne',metry:true},'Ergometr':{grupa:'inne',metry:true},'Orbitrek':{grupa:'inne'},'Inna aktywność':{grupa:'inne',metry:true}}
// Rodzaj biegu podaje zawodnik. Bez tego bieg jest „nieoznaczony”, a nie „spokojny”.
export const BIEGI=['Spokojny','Regeneracja','Długi','Progresja','Tempo','Interwały','Rytmy','Podbiegi','Fartlek','Trening mieszany','Start']
// Bieg z planu ma w dzienniku swoją nazwę. Tylko trzy nazwy planu brzmią inaczej niż w dzienniku.
export const zPlanu=typ=>({'Spokojny bieg':'Spokojny','Długi bieg':'Długi','Bieg ciągły':'Tempo'})[typ]??typ
// Rodzaj biegu z dawnej aplikacji (RUN_TYPES). Osoba widziała go w swoim dzienniku i mogła zmienić, więc przechodzi razem z biegiem.
// Bez niego bieg byłby „nieoznaczony”, a forma nie policzyłaby się przez pierwsze 42 dni po przejściu.
const DAWNE_BIEGI={spokojny:'Spokojny','bieg spokojny':'Spokojny',regeneracja:'Regeneracja',wybieganie:'Długi','długi':'Długi',tempo:'Tempo',progresja:'Progresja','interwały':'Interwały',start:'Start','wyścig':'Start'}
export const zDawnego=typ=>DAWNE_BIEGI[String(typ??'').toLowerCase().trim()]??null
// Jednostki planu na czas, bez kilometrów. Trener i zawodnik planują z tej samej listy.
export const POZABIEGOWE=[...new Set(['Trening siłowy','Rower','Mobilność','Regeneracja',...Object.keys(AKTYWNOSCI),'Dzień wolny'])]
// Co z dziennika może być wykonaniem jednostki pozabiegowej.
export const WYKONUJE={'Mobilność':['Joga i mobilność'],'Regeneracja':['Spacer','Joga i mobilność','Regeneracja']}
// Pora dnia i odmiana są dopiskiem do jednostki planu. Nie zmieniają rodzaju, obciążenia ani tego, co się liczy do kilometrów biegowych.
export const PORY=['rano','w południe','wieczorem']
export const ODMIANY={bieg:['Ulica','Stadion','Trail','Ultra','Bieżnia mechaniczna'],Rower:['Szosa','MTB','Trenażer'],Spacer:['Marsz','Nordic walking'],Pływanie:['Basen','Wody otwarte'],
  'Inna aktywność':['Triathlon','Trening łączony','Trening funkcjonalny'],Mobilność:['Rozciąganie','Rolowanie']}
export const odmianyPlanu=typ=>ODMIANY[typ]??(POZABIEGOWE.includes(typ)?[]:ODMIANY.bieg)
// Nazwy, pod którymi zegarek odkłada treningi inne niż bieg (ACT_MAP starej aplikacji).
export const zZegarka=nazwa=>({'Siłownia':'Trening siłowy','Joga':'Joga i mobilność','Zastępczy':'Inna aktywność'})[nazwa]??(Object.hasOwn(AKTYWNOSCI,nazwa)?nazwa:null)
// Grupa jednostki planu, żeby plan i wykonanie dało się zestawić w tej samej rubryce.
export const grupaPlanu=typ=>AKTYWNOSCI[typ]?.grupa??(POZABIEGOWE.includes(typ)?'inne':'bieg')

// Inna objętość tej samej jednostki. Rozpis na odcinki zostaje bez zmian, bo przestałby się zgadzać.
export const skaluj=(j,procent)=>{
  const skala=(n,krok)=>Math.max(krok,Math.round(n*procent/100/krok)*krok)
  return {...j,...(j.odcinki||procent===100?{}:{metry:j.metry?skala(j.metry,100):j.metry,...(j.minuty?{minuty:skala(j.minuty,1)}:{})})}
}
// Zrobione częściowo: najwyżej 70% planu. Ten sam próg, przy którym trener dostaje sygnał „wykonanie inne niż plan”. Stan zostaje „wykonany”, bo trening
// się odbył i jest rozliczony. Zmienia się tylko słowo na ekranie, takie samo u zawodnika i u trenera.
export const CZESC=70
export const czesciowo=j=>j.stan==='wykonany'&&(j.wykonanie?.procent?.metry??j.wykonanie?.procent?.sekundy??100)<=CZESC
// Tempo jednego biegu: z czasu w ruchu, gdy zegarek go podał, a inaczej z całego czasu. Rekord liczy się zawsze z całego czasu.
export const tempoBiegu=w=>(zmierzonyRuch(w)?w.ruch:w.czas)/w.metry*1000
// Pomiar sportowy w obliczeniach. Pole jest liczbą do użycia albo go nie ma: tekst, NaN, Infinity, wartość ujemna i wartość ponad granicę
// nie wchodzą do żadnej sumy i nie zamieniają się po cichu w pomiar. wadyPomiaru mówi, które pola odrzucono.
const liczba=x=>typeof x==='number'&&Number.isFinite(x)
export const GRANICE_POMIARU=Object.freeze({metry:10000000,sekundy:366*86400})
export const metryTreningu=w=>liczba(w.metry)&&w.metry>0&&w.metry<=GRANICE_POMIARU.metry?w.metry:null
export const czasTreningu=w=>liczba(w.czas)&&w.czas>0&&w.czas<=GRANICE_POMIARU.sekundy?w.czas:null
// Czas ruchu jest pomiarem, gdy jest liczbą większą od zera i nie większą od czasu całkowitego. Zero, null i brak pola to brak pomiaru.
export const zmierzonyRuch=w=>liczba(w.ruch)&&w.ruch>0&&w.ruch<=GRANICE_POMIARU.sekundy&&!(czasTreningu(w)!==null&&w.ruch>w.czas)
export const ruchTreningu=w=>zmierzonyRuch(w)?w.ruch:null
// Sekundy do sum (RCII-03): czas ruchu, gdy jest zmierzony, a inaczej czas całkowity. null: wpis nie ma czasu.
export const sekundyTreningu=w=>ruchTreningu(w)??czasTreningu(w)
export const wadyPomiaru=w=>[
  ...(w.metry!=null&&!(liczba(w.metry)&&w.metry>=0&&w.metry<=GRANICE_POMIARU.metry)?['dystans']:[]),
  ...(w.czas!=null&&w.czas!==0&&czasTreningu(w)===null?['czas']:[]),
  ...(w.ruch!=null&&w.ruch!==0&&!zmierzonyRuch(w)?['ruch']:[])]
// Sumy do tempa okresu (RC8-01): suma czasów przez sumę dystansów tych samych biegów, nigdy średnia temp. Liczą się biegi z dystansem i czasem.
// wRuchu: osobno biegi, które mają pomiar czasu w ruchu (większy od zera i nie dłuższy od całego czasu), z ich własnym dystansem i całym czasem.
// Bieg bez takiego pomiaru nie dokłada do tempa w ruchu swojego całego czasu.
const razem=(l,f)=>l.reduce((n,w)=>n+f(w),0)
export const tempoOkresu=wpisy=>{
  const l=wpisy.filter(w=>w.grupa==='bieg'&&metryTreningu(w)!==null&&czasTreningu(w)!==null),r=l.filter(zmierzonyRuch),POLE={metry:metryTreningu,czas:czasTreningu,ruch:ruchTreningu},suma=(x,k)=>x.reduce((n,w)=>n+POLE[k](w),0)
  return {biegow:l.length,metry:suma(l,'metry'),czas:suma(l,'czas'),wRuchu:{biegow:r.length,metry:suma(r,'metry'),czas:suma(r,'czas'),sekundy:suma(r,'ruch')}}
}
// Tempo spokojnych biegów (decyzja integratora, 29.12.2026): nigdy nie miesza podstaw. Gdy co najmniej min biegów ma pomiar ruchu, liczy się czas w ruchu
// tylko z nich. W przeciwnym razie czas całkowity ze wszystkich. podstawa narzucona z zewnątrz służy serii okresów: wszystkie mają wtedy tę samą.
export const podstawaSpokojnych=(l,min=3)=>l.filter(w=>metryTreningu(w)!==null&&zmierzonyRuch(w)).length>=min?'ruch':'calosc'
export function tempoSpokojnych(l,min=3,podstawa=podstawaSpokojnych(l,min)){
  const f=podstawa==='ruch'?ruchTreningu:czasTreningu,x=l.filter(w=>metryTreningu(w)!==null&&f(w)!==null)
  return x.length>=min?{biegow:x.length,tempo:Math.round(razem(x,f)*1000/razem(x,metryTreningu)),podstawa}:null
}
// Porównanie kilku biegów: jedna podstawa dla wszystkich. Ruch tylko wtedy, gdy ma go każdy, w przeciwnym razie czas całkowity.
// razem: łączny czas przez łączny dystans, nie średnia temp. jak: dopisek do liczby, potrzebny tylko wtedy, gdy postoje robią różnicę.
export function porownywalneTempo(l){
  const podstawa=l.length&&l.every(zmierzonyRuch)?'ruch':'calosc',f=w=>podstawa==='ruch'?w.ruch:w.czas,tempo=x=>Math.round(razem(x,f)*1000/razem(x,w=>w.metry))
  return {podstawa,jedno:w=>tempo([w]),razem:tempo,jak:l.some(w=>zmierzonyRuch(w)&&w.ruch<w.czas)?podstawa==='ruch'?' w ruchu':' z postojami':''}
}
// Tempo jednego biegu z odczytanego pomiaru: null, gdy nie ma dystansu albo czasu. tempoBiegu zostaje dla wpisów już sprawdzonych przy zapisie.
export const tempoZPomiaru=w=>{const m=metryTreningu(w),s=sekundyTreningu(w);return m!==null&&s!==null?s*1000/m:null}
// Kontrakt tempa zbioru biegów (U-02). Trzy tempa stoją osobno i każde niesie biegi, dystans i sekundy, z których powstało:
// calkowite z czasu całkowitego wszystkich biegów; wRuchu tylko z biegów z pomiarem czasu ruchu, na ich własnym dystansie;
// zastepcze to dotychczasowe tempo (ruch tam, gdzie zmierzony, reszta z czasu całkowitego) z nazwaną podstawą: 'ruch', 'calosc' albo 'mieszana'.
// Sumy liczone w setnych sekundy i milimetrach, tempo zaokrąglone raz, na końcu.
const setne=x=>Math.round(x*100),mm=x=>Math.round(x*1000)
export function pomiarTempa(wpisy){
  const b=wpisy.filter(w=>w.grupa==='bieg'),l=b.filter(w=>metryTreningu(w)!==null&&czasTreningu(w)!==null),r=l.filter(zmierzonyRuch),bez=l.filter(w=>!zmierzonyRuch(w)),p=b.filter(w=>czasTreningu(w)!==null&&zmierzonyRuch(w)),wadliwe=b.map(wadyPomiaru).filter(x=>x.length)
  const M=x=>razem(x,w=>mm(metryTreningu(w))),C=x=>razem(x,w=>setne(czasTreningu(w))),S=x=>razem(x,w=>setne(sekundyTreningu(w))),tempo=(cs,m)=>m>0?Math.round(cs*10000/m):null
  return {biegow:b.length,
    calkowite:{biegow:l.length,metry:M(l)/1000,sekundy:C(l)/100,tempo:tempo(C(l),M(l))},
    wRuchu:{biegow:r.length,metry:M(r)/1000,sekundy:S(r)/100,sekundyCalkowite:C(r)/100,zPostojem:r.filter(w=>w.ruch<w.czas).length,tempo:tempo(S(r),M(r))},
    // Postoje znamy tylko z biegów z pomiarem czasu ruchu (ESC-21). stan mówi, co wolno z tego wyczytać: 'bez postojów' i 'postoje' przy pełnym pomiarze,
    // 'częściowy pomiar' (sekundy dotyczą tylko zPomiarem biegów), 'brak pomiaru' i 'brak biegów'. Bez pomiaru sekundy to null, a nie zero.
    // Postój nie potrzebuje dystansu: bieg na bieżni bez kilometrów też mógł mieć przerwę. Liczą się więc wszystkie biegi, a nie tylko te z tempem.
    // Bieg bez czasu albo bez pomiaru ruchu jest niewiadomą i nie pozwala powiedzieć „bez postojów”.
    postoje:{stan:!b.length?'brak biegów':!p.length?'brak pomiaru':p.length<b.length?'częściowy pomiar':C(p)>S(p)?'postoje':'bez postojów',
      biegow:p.filter(w=>w.ruch<w.czas).length,sekundy:p.length?(C(p)-S(p))/100:null,wRuchu:S(p)/100,razem:C(p)/100,zPomiarem:p.length,bezPomiaru:b.length-p.length},
    zastepcze:{biegow:l.length,metry:M(l)/1000,sekundy:S(l)/100,tempo:tempo(S(l),M(l)),podstawa:!l.length?null:!bez.length?'ruch':!r.length?'calosc':'mieszana'},
    bezPomiaruRuchu:{biegow:bez.length,metry:M(bez)/1000},
    kompletnosc:{biegowZPomiarem:r.length,biegow:l.length,metryZPomiarem:M(r)/1000,metry:M(l)/1000,pelna:l.length>0&&!bez.length},
    pominiete:{bezDystansu:b.filter(w=>metryTreningu(w)===null).length,bezCzasu:b.filter(w=>metryTreningu(w)!==null&&czasTreningu(w)===null).length},
    odrzucone:{ile:wadliwe.length,pola:Object.fromEntries(['dystans','czas','ruch'].map(p=>[p,wadliwe.filter(x=>x.includes(p)).length]))}}
}
