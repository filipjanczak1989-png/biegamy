import { bieg, symulator } from '../run/bieg.mjs';
import { trening } from '../run/trening.mjs';
import { powtorka } from './powtorka.mjs';

// Wyłącznie scenariusze testowe. Żadna dawka nie pochodzi z konta zawodnika.
export const nazwyBiegow = Object.freeze({
  czas:'Bieg spokojny', regeneracja:'Regeneracja', bc2:'BC2', prog:'Tempo progowe',
  interwaly:'Interwały', fartlek:'Fartlek', podbiegi:'Podbiegi', przebiezki:'Przebieżki',
  dystans:'Długie wybieganie', progresywny:'Progresja', trener:'Plan trenera',
});
const czas = (sekundy, cel) => ({sekundy, tempo:[cel-10,cel+10]});
const dystans = (metry, cel) => ({metry, tempo:[cel-10,cel+10]});
const wzory = {
  czas:[czas(600,330)], regeneracja:[czas(300,390)], bc2:[czas(300,310)],
  prog:[czas(180,290)], interwaly:[dystans(200,280),czas(60,380)],
  fartlek:[czas(30,300),czas(45,355),czas(20,290),czas(60,375)],
  podbiegi:[{...czas(25,325),nachylenie:4},czas(45,380)],
  przebiezki:[czas(15,270),czas(45,390)], dystans:[dystans(15000,365)],
  progresywny:[czas(90,360),czas(90,330),czas(90,300)],
  trener:[czas(120,360),dystans(400,305),czas(60,360)],
};

function parametry(id) {
  if (!Object.hasOwn(wzory,id)) throw RangeError('Nieznany przykład.');
  const rodzaj = ['regeneracja','bc2','prog'].includes(id) ? 'czas' :
    id==='interwaly' ? 'trener' : id;
  const powtorzenia = ['interwaly','fartlek','podbiegi','przebiezki'].includes(id) ? 3 : 1;
  return {rodzaj, powtorzenia, etapy:wzory[id]};
}

export function rozpiska(id) {
  const {powtorzenia,etapy} = parametry(id);
  const lista = etapy.map(e => (e.metry ? e.metry+' m' : e.sekundy+' s')+
    (e.nachylenie ? ' ↑ '+e.nachylenie+'%' : '')+' · '+e.tempo.join(' do ')+' s/km');
  return (powtorzenia>1 ? powtorzenia+' × ' : '')+lista.join(' / ');
}

export function proba(id,zatwierdzony) {
  const plan = trening({...parametry(id),zatwierdzony});
  const silnik = bieg({plan});
  const historia = [];
  let stan = silnik.wynik();
  let km = 0;
  let poprzedniGPS = false;
  function krok(gps,puls) {
    if (stan.zakonczony || stan.pauza) return stan;
    const etap = plan[stan.etap];
    const cel = (etap.tempo[0]+etap.tempo[1])/2;
    const t = stan.ms/1000+1;
    // Przywrócenie odbiornika zaczyna nowy ślad. Nie uzupełniamy luki.
    if (gps && !poprzedniGPS) silnik.krok(stan.ms,{gps:symulator(km,1).gps});
    km += 1/(cel+12*Math.sin(t/36));
    const probka = {gps:null,bpm:null};
    if (gps) probka.gps = symulator(km,1).gps;
    if (puls) probka.bpm = Math.round(139+12*Math.sin(t/30));
    poprzedniGPS = gps;
    stan = silnik.krok(t*1000,probka);
    const tempo = gps ? stan.wygladzone : null;
    const bpm = puls ? stan.bpm : null;
    historia.push([tempo,bpm,cel]);
    if (historia.length>300) historia.shift();
    return {...stan,wygladzone:tempo,bpm,brakGPS:!gps,brakBpm:!puls};
  }
  return {
    krok, historia, liczba:plan.length,
    pauza() {
      poprzedniGPS=false;
      stan=silnik.pauza(stan.ms);
    },
    wznow() { stan=silnik.wznow(stan.ms); },
    okrazenie: silnik.okrazenie,
    stop() {
      stan=silnik.stop(stan.ms);
      return stan;
    },
    replay() {
      const zapis=historia.map(([s,b,cel])=>powtorka([[s,b]],cel).klatka(0));
      return {ilosc:zapis.length,klatka:i=>zapis[i]??null};
    },
  };
}
