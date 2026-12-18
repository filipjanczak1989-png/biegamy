import { raport, porownaj, trening } from '../coach/raport.mjs';
import { dodajDni, poniedzialek } from '../../supabase/functions/_shared/czeslaw-analiza.mjs';
import '../../js/zgoda-analizy.mjs';

export const tryby = ['Przed treningiem','Po treningu','Poranek','Tydzień zawodnika','Raport trenera','Porównanie okresów'];
// Dopuszczamy jedynie adapter demonstracyjny na kopii danych syntetycznych.
export async function przyklad634(numery) {
  const zgoda=globalThis.BM_ZGODA_ANALIZY;
  const adapter={from:()=>({select:()=>({is:()=>({data:numery.map(nr=>({nr}))})})})};
  return (await zgoda.stan(adapter)).wlaczona===true;
}
export function atrapa() {
  const historia=[];
  for (let i=0;i<56;i++) {
    if (i%7===1 || i%7===4) continue;
    const dzien=dodajDni('2026-03-02',i);
    const typ=i===55?'start':i%7===6?'wybieganie':i%7===2?'tempo':'spokojny';
    const km=typ==='start'?10:typ==='wybieganie'?12+i%5:5+i%4;
    const sekundy=(typ==='tempo'?275:typ==='start'?260:320)-Math.floor(i/7)*2;
    historia.push({ dzien,typ,km,planKm:km+(i%3===0?1:0),planTempo:'4:50-5:30',
      tempo:Math.floor(sekundy/60)+':'+String(sekundy%60).padStart(2,'0'),
      tetno:i===7?null:typ==='tempo'?161:140+i%4,odczucie:i%4?'good':'mid',
      strefa:typ==='tempo'?4:typ==='start'?5:2,czasS:sekundy*km });
  }
  return historia;
}
const poprawny=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dodajDni(d,0)===d;
export function okresDanych(lista,od,doDnia) {
  if (!poprawny(od)||!poprawny(doDnia)||doDnia<od) throw RangeError('Sprawdź zakres.');
  const z=[];
  const braki=[];
  const strefy=[0,0,0,0,0,0];
  const rekordy=new Map();
  const rodzaje=new Map();
  const dni=new Set();
  for (const w of lista) {
    const t=trening(w);
    if (!t) {
      braki.push('Nieznana data lub rodzaj');
      continue;
    }
    if (t.dzien<od || t.dzien>doDnia) continue;
    dni.add(t.dzien);
    if (t.km===null || !t.tetno || !t.sekundyKm) braki.push('Brak pomiaru');
    const spójny=Number.isFinite(w.czasS) && w.czasS>0 && t.km && t.sekundyKm &&
      Math.abs(w.czasS/t.km-t.sekundyKm)<=1;
    if (w.czasS!=null && !spójny) braki.push('Sprawdź czas i dystans');
    if (spójny && t.typ==='start') rekordy.set(t.km,Math.min(w.czasS,rekordy.get(t.km)??Infinity));
    const strefa=Number.isInteger(w.strefa)&&w.strefa>=1&&w.strefa<=5?w.strefa:0;
    strefy[strefa]++;
    rodzaje.set(t.typ,(rodzaje.get(t.typ)??0)+1);
    z.push(t);
  }
  const km=z.length && z.every(t=>t.km!==null)?Math.round(z.reduce((s,t)=>s+t.km,0)*100)/100:null;
  return {od,doDnia,km,dni:dni.size,liczba:z.length,strefy,braki,rekordy:[...rekordy],
    najdluzsze:z.filter(t=>t.km).sort((a,b)=>b.km-a.km).slice(0,3),
    starty:z.filter(t=>t.typ==='start'),rodzaje:Object.fromEntries(rodzaje)};
}

// Tolerancje porównania w demonstratorze, bez wnioskowania o przyczynach.
export function podobne(nowy,stary) {
  const d=porownaj(nowy,stary);
  if (!d || d.tetno===null || d.sekundyKm===null || d.km===null ||
      Math.abs(d.km)>stary.km*0.15) return null;
  return { zmianaTempa:Math.abs(d.tetno)<=3?d.sekundyKm:null,
    zmianaTetna:Math.abs(d.sekundyKm)<=5?d.tetno:null };
}

export function analiza(lista,dzien,cel) {
  if (!poprawny(dzien)) throw RangeError('Data.');
  const tygodnie=Array.from({length:8},(_,i)=>{
    const d=i===7?dzien:dodajDni(poniedzialek(dzien),-1-7*(6-i));
    return raport(lista,d,'tydzien',cel);
  });
  return {dzien:okresDanych(lista,dzien,dzien),tydzien:tygodnie.at(-1),tygodnie,
    miesiac:raport(lista,dzien,'miesiac'),rok:okresDanych(lista,dzien.slice(0,4)+'-01-01',dzien)};
}

// Widok konsultacji bez metody zapisu planu. Autoryzację dostarcza otoczenie.
export function konsultacja(kod, uprawniony) {
  const propozycje=new Map([['dane','Uzupełnij brakujące pomiary.'],['plan','Omów realizację planu z trenerem.']]);
  if (!propozycje.has(kod)) throw RangeError('Nieznana propozycja.');
  return {tekst:propozycje.get(kod),zatwierdz:async()=>typeof uprawniony==='function' &&
    (await uprawniony(kod))===true};
}

export function wydarzenie({zatwierdzone,metry,cel}) {
  if (zatwierdzone!==true || !Number.isSafeInteger(metry) || metry<0 ||
      !Number.isSafeInteger(cel) || cel<=0) return null;
  return {km:metry/1000,procent:Math.round(100*metry/cel),osiagniety:metry>=cel};
}
