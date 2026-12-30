// Adapter danych zewnętrznych. Nie łączy się z siecią i niczego nie pobiera: przekłada rekord aktywności Intervals.icu (kształt, który stara aplikacja
// już przechowuje, i pola, które API podaje) na pomiary dodatkowe przy zapisie dziennika. Synchronizacja zostaje tam, gdzie jest.
// Zgoda: tętno, kadencja i wskaźniki zdrowotne przechodzą dopiero wtedy, gdy wołający poda zgody.zdrowie===true. Zgoda One na Intervals obejmuje dziś
// tylko dystans, czasy, rodzaj i urządzenie, więc domyślnie adapter oddaje wyłącznie pola bez danych o zdrowiu.
export const POLA={
  // pole Intervals → co z nim zrobić. 'gotowe': używamy liczby Intervals bez ponownego liczenia. 'zdrowie': wymaga zgody nr 1.
  distance:{do:'metry',status:'jest w One'},moving_time:{do:'ruch',status:'jest w One'},elapsed_time:{do:'czas',status:'jest w One'},type:{do:'grupa',status:'jest w One'},trainer:{do:'szczegoly.nawierzchnia',status:'jest w One'},
  total_elevation_gain:{do:'pomiary.podejscia',status:'jest w starej aplikacji',gotowe:true},
  average_heartrate:{do:'pomiary.tetno',status:'jest w starej aplikacji',zdrowie:true,gotowe:true},max_heartrate:{do:'pomiary.tetnoMaks',status:'jest w API, nie jest zapisywane',zdrowie:true,gotowe:true},
  average_cadence:{do:'pomiary.kadencja',status:'jest w starej aplikacji (jedna noga, ×2)',gotowe:true},
  icu_hr_zone_times:{do:'pomiary.strefyTetna',status:'pobierane na żądanie',zdrowie:true,gotowe:true},
  icu_training_load:{do:'zewnetrzne.obciazenie',status:'jest w starej aplikacji',zdrowie:true,gotowe:true,uwaga:'inna skala niż punkty BiegaMy: nigdy nie dodawać do siebie'},
  icu_intensity:{do:'zewnetrzne.intensywnosc',status:'jest w starej aplikacji',zdrowie:true,gotowe:true},
  gap:{do:'zewnetrzne.tempoWyrownane',status:'jest w starej aplikacji',gotowe:true},
  decoupling:{do:'zewnetrzne.dryf',status:'jest w API, nie jest pobierane',zdrowie:true,gotowe:true},
  icu_efficiency_factor:{do:'zewnetrzne.efektywnosc',status:'jest w API, nie jest pobierane',zdrowie:true,gotowe:true},
  icu_intervals:{do:'pomiary.odcinki',status:'jest w API, nie jest pobierane',gotowe:true},
  icu_rpe:{do:'zewnetrzne.rpe',status:'jest w API, nie jest pobierane',zdrowie:true,gotowe:true}}
const n=x=>typeof x==='number'&&Number.isFinite(x)&&x>0?x:null
// a: rekord aktywności Intervals. Wynik: {pomiary,zewnetrzne,pominiete}. pomiary dokleja się do zapisu dziennika o tym samym id.
export function zIntervals(a,{zdrowie=false}={}){
  const pomiary={},zewnetrzne={},pominiete=[],wolno=k=>!POLA[k].zdrowie||zdrowie||(a[k]!=null&&pominiete.push(k),false)
  if(n(a.total_elevation_gain)!==null||a.total_elevation_gain===0)pomiary.podejscia=a.total_elevation_gain
  if(n(a.average_heartrate)&&wolno('average_heartrate'))pomiary.tetno=Math.round(a.average_heartrate)
  if(n(a.max_heartrate)&&wolno('max_heartrate'))pomiary.tetnoMaks=Math.round(a.max_heartrate)
  // Intervals podaje kadencję biegu jako obroty jednej nogi. Wartość poniżej 120 mnożymy przez 2, żeby wyszły kroki na minutę.
  if(n(a.average_cadence))pomiary.kadencja=Math.round(a.average_cadence<120?a.average_cadence*2:a.average_cadence)
  if(Array.isArray(a.icu_hr_zone_times)&&wolno('icu_hr_zone_times')){const z=a.icu_hr_zone_times.map(x=>n(x)??0);pomiary.strefyTetna=[z[0]??0,z[1]??0,z[2]??0,z[3]??0,z.slice(4).reduce((s,x)=>s+x,0)]}
  if(Array.isArray(a.icu_intervals))pomiary.odcinki=a.icu_intervals.filter(x=>n(x.moving_time??x.elapsed_time)).map(x=>({rodzaj:x.type==='WORK'?'praca':x.type==='RECOVERY'?'przerwa':x.type==='WARMUP'?'rozgrzewka':x.type==='COOLDOWN'?'schlodzenie':'inne',
    metry:n(x.distance),czas:x.moving_time??x.elapsed_time,...(zdrowie&&n(x.average_heartrate)?{tetno:Math.round(x.average_heartrate)}:{}),...(zdrowie&&n(x.max_heartrate)?{tetnoKoniec:Math.round(x.max_heartrate)}:{})}))
  for(const [k,pole] of [['icu_training_load','obciazenie'],['icu_intensity','intensywnosc'],['gap','tempoWyrownane'],['decoupling','dryf'],['icu_efficiency_factor','efektywnosc'],['icu_rpe','rpe']])
    if(a[k]!=null&&Number.isFinite(a[k])&&wolno(k))zewnetrzne[pole]={wartosc:a[k],zrodlo:'Intervals.icu ('+k+')',przeliczone:false}
  return {pomiary,zewnetrzne,pominiete}
}
// Wskaźniki Intervals stoją obok własnych, z nazwanym źródłem. Żaden nie zastępuje liczby One i żaden nie jest z nią sumowany.
export const REKOMENDACJE=[
  {wskaznik:'przewyższenie, kadencja',decyzja:'użyć bez przeliczania',warunek:'przenieść do dziennika One przy imporcie, bez nowej zgody'},
  {wskaznik:'tętno średnie i najwyższe, czas w strefach tętna',decyzja:'użyć bez przeliczania',warunek:'zgoda na dane o zdrowiu (nr 1) i rozszerzenie zgody One na Intervals'},
  {wskaznik:'odcinki wykryte przez Intervals (icu_intervals)',decyzja:'użyć jako podział treningu',warunek:'pobierać z aktywnością; analiza zostaje w interwaly.mjs'},
  {wskaznik:'dryf (decoupling), efektywność (efficiency factor)',decyzja:'pokazać obok własnych z podpisem źródła',warunek:'własne liczymy tylko z okrążeń; różnice wynikają z innej definicji połówek'},
  {wskaznik:'obciążenie Intervals, fitness/fatigue/form',decyzja:'nie mieszać z punktami BiegaMy',warunek:'inna skala; można pokazać osobno jako „według Intervals”'},
  {wskaznik:'eFTP, tempo progowe, strefy tempa Intervals',decyzja:'pokazać jako drugie źródło progu',warunek:'One liczy próg z wyników; rozbieżność ponad 5% zgłosić zawodnikowi'},
  {wskaznik:'RPE, samopoczucie, wellness',decyzja:'nie pobierać bez osobnej zgody',warunek:'dane o zdrowiu; AI tylko przy zgodzie nr 2'}]
