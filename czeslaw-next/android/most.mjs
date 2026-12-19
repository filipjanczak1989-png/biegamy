import { sprawdzWznowienie } from './wznowienie.mjs';
import { bieg } from '../run/bieg.mjs';
import { strefy } from '../run/zawody.mjs';
import { rdzen } from '../core/rdzen.mjs';

export const typy=['Spokojny','Regeneracja','BC2','Próg','Interwały','Fartlek','Podbiegi',
  'Przebieżki','Długi','Progresja','Plan trenera'];
// Wyłącznie plan przekazany przez trenera. Nazwa nie generuje obciążenia.
export function urzadzenie({zrodlo, rodzaj, plan=[], zatwierdzony=false, progi, zapis, teraz=0}) {
  if (!['telefon','symulator'].includes(zrodlo)||!typy.includes(rodzaj)) throw Error('Tryb.');
  if (plan.length && zatwierdzony!==true || rodzaj==='Plan trenera' && !plan.length) throw Error('Brak zatwierdzonego planu.');
  const klucz=JSON.stringify([zrodlo,rodzaj,plan,progi]);
  if(zapis!=null) sprawdzWznowienie(zapis,klucz,plan);
  plan=structuredClone(plan);
  progi=structuredClone(progi);
  const silnik=bieg({plan,wznow:zapis?.stan,teraz});
  const core=rdzen();
  core.panel({typ:'trening'});
  if(zapis) core.panel({typ:'pauza'});
  let t=teraz;
  let koniec=false;
  let nr=0;
  let pauza=!!zapis;
  let ostatnieOstrzezenie=-Infinity;
  let sygnal=false;
  let poprzedniEtap=-1;
  let poprzednio=null;
  if (progi) strefy({},progi);
  function odbierz(e) {
    if(koniec || !e || e.zrodlo!==zrodlo || !Number.isSafeInteger(e.nr) || e.nr<=nr ||
      !Number.isSafeInteger(e.t) || e.t<t || !['pomiar','pauza','wznow','stop','kolo'].includes(e.typ)) return null;
    t=e.t;
    nr=e.nr;
    if (e.typ==='pauza'||e.typ==='wznow') {
      core.panel({typ:e.typ});
      pauza=e.typ==='pauza';
    }
    // Okrążenie należy do chwili naciśnięcia, nawet bez nowego pomiaru GPS.
    if(e.typ==='kolo') silnik.krok(t);
    const w=e.typ==='pomiar'?silnik.krok(t,pauza?{}:{gps:e.gps,bpm:e.bpm}):
      e.typ==='kolo'?silnik.okrazenie():silnik[e.typ](t);
    if(w.zakonczony) {
      koniec=true;
      core.panel({typ:'zamknij'});
    }
    const etap=plan[w.etap];
    const mEtapu=w.m-w.odM;
    const pozostalo=etap?.metry==null?null:etap.metry-mEtapu;
    const przed=w.etap===poprzedniEtap ? poprzednio : etap?.metry;
    poprzedniEtap=w.etap;
    poprzednio=pozostalo;
    const ostrzezenia=[];
    if(!pauza && !koniec && t-ostatnieOstrzezenie>=20000) {
      if(w.brakGPS) ostrzezenia.push('Nie mam sygnału GPS.');
      else if(sygnal && w.brakBpm) ostrzezenia.push('Straciłem sygnał pulsometru. Nie będę zgadywał tętna.');
      else if(pozostalo!==null && przed>200 && pozostalo<=200 && pozostalo>=190) ostrzezenia.push('Zostało około 200 metrów odcinka.');
      else if(w.wygladzone && etap?.tempo && w.wygladzone<etap.tempo[0]) ostrzezenia.push('Trochę za szybko względem planu.');
      if(ostrzezenia.length) ostatnieOstrzezenie=t;
    }
    if(w.bpm) sygnal=true;
    return {
      ms:w.ms,m:w.m,bpm:w.brakBpm?null:w.bpm,chwilowe:w.chwilowe,
      srednie:w.srednie,wygladzone:w.brakGPS?null:w.wygladzone,
      odcinek:mEtapu && !w.brakGPS?(w.ms-w.odMs)/mEtapu:null,
      wysokosc:!pauza && Number.isFinite(e.wysokosc)?e.wysokosc:null,
      kadencja:!pauza && Number.isInteger(e.kadencja)&&e.kadencja>0?e.kadencja:null,
      strefy:progi?strefy(w,progi):null, pauza, koniec, komunikat:ostrzezenia[0]??null,
      zapis:{klucz,stan:silnik.zapis()},
    };
  }
  return odbierz;
}

// Przygotowanie eksportu wymaga oddzielnej, autoryzowanej ścieżki wejściowej.
// Zbiorcza historia usługi nie zawiera współrzędnych do odtworzenia trasy.
export function eksport(punkty,zrodlo) {
  if(!['telefon','symulator'].includes(zrodlo) || !Array.isArray(punkty) || !punkty.length) throw Error('Brak trasy.');
  const rekordy=punkty.map(({lat,lon,t},i)=>{
    if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180||
      !Number.isSafeInteger(t)||t<0||(i && t<=punkty[i-1].t)) throw Error('Punkt.');
    return {lat,lon,t};
  });
  const gpx='<?xml version="1.0"?><gpx version="1.1" creator="BiegaMy" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+
    zrodlo+'</name><trkseg>'+rekordy.map(r=>'<trkpt lat="'+r.lat+'" lon="'+r.lon+'"><time>'+
      new Date(r.t).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>';
  return {gpx,doKoderaFIT:rekordy};
}
