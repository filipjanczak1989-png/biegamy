// Prowadzi usta postaci dokładnie według zegara nagrania. Zatrzymanie nagrania w dowolnej chwili zamyka usta.
// Full dostaje kształt głoski, Lite tylko pięć kształtów z kontraktu One.
const PIEC={cisza:0,pbm:0,fw:1,tdn:1,l:2,kg:1,sz:3,s:1,r:1,i:2,e:2,a:4,o:3,u:3}
export function powiedz(postac,audio,{wizemy,czas},{plan=[],rezyser=()=>{},koniec=()=>{}}={}){
  let i=-1,p=0,raf=0,zyje=true;const wyprzedzenie=.055
  const stop=()=>{if(!zyje)return;zyje=false;cancelAnimationFrame(raf);audio.pause();audio.removeEventListener('ended',stop);postac.mow(false);koniec()}
  function krok(){
    if(!zyje)return;const t=audio.currentTime+wyprzedzenie;while(i+1<wizemy.length&&wizemy[i+1][0]<=t){i++;const n=wizemy[i][1];postac.wizem?postac.wizem(n):postac.usta(PIEC[n]??0)}
    while(p<plan.length&&plan[p][0]<=t)rezyser(plan[p++][1]);if(audio.currentTime>=czas)return stop();raf=requestAnimationFrame(krok)
  }
  audio.currentTime=0;audio.addEventListener('ended',stop);const g=audio.play();postac.mow(true);postac.usta(0);raf=requestAnimationFrame(krok);g?.catch(stop);return stop
}
// Reżyseria kwestii: sekunda, stan albo gest. Treść rozmów w One pochodzi z silnika Klaudiusza II, to są próby aktorskie.
export const KWESTIE=[
  {id:'powitanie',nazwa:'Powitanie',plan:[[0,{stan:'powitanie'}],[2.7,{stan:'mowienie'}],[4.4,{gest:'rozlozone'}]]},
  {id:'przed',nazwa:'Przed treningiem',plan:[[0,{stan:'mowienie'}],[2.2,{emocja:'rozbawienie',gest:'nie'}]]},
  {id:'dobry',nazwa:'Po dobrym treningu',plan:[[0,{stan:'gratulacje'}]]},
  {id:'szybko',nazwa:'Za szybki początek',plan:[[0,{emocja:'niedowierzanie',gest:'opieprz'}]]},
  {id:'regeneracja',nazwa:'Regeneracja',plan:[[0,{emocja:'spokoj',gest:'biodra'}],[2.9,{gest:'tak'}]]},
  {id:'analiza',nazwa:'Analiza wyników',plan:[[0,{stan:'wyjasnianie'}],[4.2,{gest:'proporcje'}]]},
  {id:'rekord',nazwa:'Rekord życiowy',plan:[[0,{emocja:'entuzjazm',gest:'piatka'}],[2.1,{gest:'brawa'}]]},
  {id:'stadion',nazwa:'Znalazłeś stadion',plan:[[0,{stan:'powitanie'}],[2.6,{emocja:'rozbawienie',gest:'rozlozone'}]]},
  {id:'osiemsetki',nazwa:'Sześć osiemsetek',plan:[[0,{stan:'mowienie'}],[.5,{gest:'licz5'}],[2.5,{gest:'licz1'}],[4.4,{emocja:'niedowierzanie'}]]},
  {id:'bmw',nazwa:'BC1 i BMW',plan:[[0,{emocja:'niedowierzanie',gest:'skrzyzowane'}],[3.2,{gest:'nie'}]]},
  {id:'masz',nazwa:'Masz to w nogach',plan:[[0,{stan:'gratulacje'}]]},
  {id:'odpoczynek',nazwa:'Dzień odpoczynku',plan:[[0,{stan:'mowienie'}],[2.2,{emocja:'niedowierzanie',gest:'nie'}]]},
  {id:'ostatni',nazwa:'Ostatni odcinek',plan:[[0,{stan:'motywowanie'}],[2.3,{emocja:'rozbawienie'}]]},
  {id:'bol',nazwa:'Poważna sytuacja',plan:[[0,{stan:'ostrzezenie'}],[3.1,{stan:'troska'}]]},
  {id:'koniec',nazwa:'Zakończenie',plan:[[0,{emocja:'satysfakcja',gest:'kciuk'}],[4.2,{stan:'pozegnanie'}]]}
]
