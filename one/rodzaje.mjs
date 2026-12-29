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
export const tempoBiegu=w=>(w.ruch>0?w.ruch:w.czas)/w.metry*1000
// Sumy do tempa okresu (RC8-01): suma czasów przez sumę dystansów tych samych biegów, nigdy średnia temp. Liczą się biegi z dystansem i czasem.
// wRuchu: osobno biegi, które mają pomiar czasu w ruchu (większy od zera i nie dłuższy od całego czasu), z ich własnym dystansem i całym czasem.
// Bieg bez takiego pomiaru nie dokłada do tempa w ruchu swojego całego czasu.
export const tempoOkresu=wpisy=>{
  const l=wpisy.filter(w=>w.grupa==='bieg'&&w.metry>0&&w.czas>0),r=l.filter(w=>w.ruch>0&&w.ruch<=w.czas),suma=(x,k)=>x.reduce((n,w)=>n+w[k],0)
  return {biegow:l.length,metry:suma(l,'metry'),czas:suma(l,'czas'),wRuchu:{biegow:r.length,metry:suma(r,'metry'),czas:suma(r,'czas'),sekundy:suma(r,'ruch')}}
}
// Czas ruchu jest pomiarem tylko wtedy, gdy jest liczbą większą od zera i nie przekracza czasu całkowitego. Zero, brak i błąd znaczą to samo: pomiaru nie ma.
export const zmierzonyRuch=w=>Number.isFinite(w.ruch)&&w.ruch>0&&!(w.czas>0&&w.ruch>w.czas)
// Sekundy treningu do sum: czas ruchu, gdy jest zmierzony, a inaczej czas całkowity. Ta sama zasada co w tempie jednego biegu.
export const sekundyTreningu=w=>zmierzonyRuch(w)?w.ruch:w.czas
