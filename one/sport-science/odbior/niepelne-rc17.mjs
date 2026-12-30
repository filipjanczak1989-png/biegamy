// Treningi z niepełnymi pomiarami (1.4.5). Uruchomienie: KOPIA=<katalog z wydaniem One> node niepelne-rc17.mjs
// Oczekiwania są policzone tutaj ręcznie: tempo = sekundy × 1000 / metry albo null, gdy brakuje liczby. Sprawdzane są trzy miejsca: tempaWpisu i zdanieOTempie
// z wydania (to, co mówi Wiesław o jednym biegu), pomiarTempa z wydania (sumy okresu) i tempoTreningu z modułu jednostek. Dane syntetyczne.
const K=process.env.KOPIA,{tempaWpisu,zdanieOTempie}=await import(K+'/one/czeslaw/tempo.mjs'),{pomiarTempa}=await import(K+'/one/rodzaje.mjs'),{tempoTreningu}=await import('../jednostki.mjs')
const P=(nazwa,w,calosc,ruch)=>({nazwa,w:{grupa:'bieg',dzien:'2026-12-20',...w},calosc,ruch})
export const NIEPELNE=[
  P('pełny pomiar z postojem',{metry:10000,czas:3000,ruch:2940},300,294),
  P('pełny pomiar bez postoju',{metry:10000,czas:3000,ruch:3000},300,300),
  P('brak czasu w ruchu (null)',{metry:10000,czas:3000,ruch:null},300,null),
  P('brak czasu w ruchu (zero)',{metry:10000,czas:3000,ruch:0},300,null),
  P('brak pola ruch',{metry:10000,czas:3000},300,null),
  P('ruch dłuższy od całego czasu',{metry:10000,czas:3000,ruch:3100},300,null),
  P('brak dystansu (bieżnia bez kilometrów)',{metry:0,czas:1800,ruch:1700},null,null),
  P('dystans null',{metry:null,czas:1800,ruch:1800},null,null),
  P('brak czasu, jest ruch',{metry:4257,czas:null,ruch:1277},null,1277000/4257),
  P('brak czasu i ruchu',{metry:4257,czas:0,ruch:0},null,null),
  P('dystans tekstem',{metry:'5000',czas:1500,ruch:1500},null,null),
  P('czas tekstem',{metry:5000,czas:'25:00',ruch:1400},null,280),
  P('dystans NaN',{metry:NaN,czas:1500,ruch:1500},null,null),
  P('czas nieskończony',{metry:5000,czas:Infinity,ruch:1400},null,280),
  P('ujemny dystans',{metry:-5000,czas:1500,ruch:1500},null,null),
  P('ujemny czas w ruchu',{metry:5000,czas:1500,ruch:-1},300,null),
  P('4257 m w 21:17',{metry:4257,czas:1277,ruch:1277},1277000/4257,1277000/4257)]
const blisko=(a,b)=>a===null||b===null?a===b:Number.isFinite(a)&&Math.abs(a-b)<1e-6,bezpiecznie=f=>{try{return f()}catch(e){return {blad:e.message}}}
const wynik=NIEPELNE.map(p=>{
  const r=bezpiecznie(()=>tempaWpisu(p.w)),z=bezpiecznie(()=>zdanieOTempie(p.w)),m=bezpiecznie(()=>tempoTreningu(p.w)),o=bezpiecznie(()=>pomiarTempa([p.w]))
  const wydanie={calosc:r?.calosc??null,ruch:r?.ruch??null},modul={calosc:m.tempoCalkowite,ruch:m.tempoWRuchu}
  return {nazwa:p.nazwa,oczekiwane:{calosc:p.calosc,ruch:p.ruch},wydanie:{...wydanie,ok:blisko(wydanie.calosc,p.calosc)&&blisko(wydanie.ruch,p.ruch),zdanie:typeof z==='string'?z:JSON.stringify(z)},
    okres:o.blad?o:{calkowite:o.calkowite.tempo,wRuchu:o.wRuchu.tempo,postoje:o.postoje.stan},modul:{...modul,ok:blisko(modul.calosc,p.calosc)&&blisko(modul.ruch,p.ruch),zdanie:m.zdanie}}
})
console.log(JSON.stringify(wynik,null,1))
