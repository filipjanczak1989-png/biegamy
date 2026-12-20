import { strategiaStartu } from '../run/ultra.mjs';

// Jednostki wejściowe to sekundy od startu i metry narastająco.
// Regulamin jest listą dopuszczeń. Brak zaznaczenia wyłącza funkcję.
const dodatnia = n => Number.isFinite(n) && n > 0;
const sprawdz = (ok) => {
  if (!ok) throw new RangeError('Sprawdź dane zawodów.');
};
const godziny = ['6h','12h','24h','48h'];
const typy = ['jedzenie','picie','przerwa','sprzet','support'];
export function strategiaPlus(o) {
  sprawdz(o.zatwierdzona === true && dodatnia(o.tempo));
  let limit = null;
  let meta = null;
  if (godziny.includes(o.format)) limit = parseInt(o.format,10)*3600;
  else if (o.format === 'czas') limit = o.sekundy;
  else if (o.format === 'dni') {
    sprawdz(Number.isInteger(o.dni));
    limit = o.dni*86400;
  } else if (o.format === 'dystans') meta = o.metry;
  else if (o.format === '100mil') meta = 160934.4;
  else meta = strategiaStartu({ dystans:o.format, tempo:o.tempo, zatwierdzona:true }).metry;
  sprawdz(meta === null ? dodatnia(limit) && Number.isSafeInteger(limit) : dodatnia(meta));
  // Ograniczenia obliczeń demonstratora, niezależne od dawki treningowej.
  sprawdz(o.harmonogram === undefined || (Array.isArray(o.harmonogram) && o.harmonogram.length<=256));
  const cel = meta ?? limit*1000/o.tempo;
  const petla = o.petla ?? 1000;
  sprawdz(dodatnia(petla) && Math.ceil(cel/petla) <= 50000);
  const odcinki = o.odcinki ?? [{ do:cel, tempo:o.tempo }];
  sprawdz(Array.isArray(odcinki) && odcinki.length<=256 && odcinki.at(-1)?.do === cel);
  let od = 0;
  let czas = 0;
  const etapy = odcinki.map(e => {
    sprawdz(dodatnia(e.tempo) && dodatnia(e.do) && e.do > od);
    const etap = { od, do:e.do, tempo:e.tempo, czas };
    czas += (e.do-od)*e.tempo/1000;
    od = e.do;
    return etap;
  });
  sprawdz(Number.isFinite(czas) && (limit === null || Math.abs(czas-limit)<0.001));
  const harmonogram = (o.harmonogram ?? []).map(({ typ, s }) => {
    sprawdz(typy.includes(typ) && dodatnia(s) && (limit === null || s < limit));
    return { typ,s };
  }).sort((a,b) => a.s-b.s);
  const dozwolone = k => o.elektronika === true && o[k] === true;
  return { meta, limit, petla, cel, czas, etapy, harmonogram, gps:dozwolone('gps'),
    glos:dozwolone('glos'), pomoc:dozwolone('pomoc'), ultra:o.ultra === true };
}
export function czasPlanu(plan,m) {
  const e = plan.etapy.find(e => m <= e.do) ?? plan.etapy.at(-1);
  return e.czas + (m-e.od)*e.tempo/1000;
}

// Dziennik obejmuje wyłącznie zatwierdzone zdarzenia. Wznowienie odtwarza je
// przez te same reguły i nie odtwarza historycznych komunikatów.
export function zawody(o, zapis) {
  const p = strategiaPlus(o);
  const klucz = JSON.stringify(p);
  const dziennik = [];
  const okrazenia = [];
  const zdarzenia = [];
  let s = 0, aktywny = 0, m = 0, indeks = 0;
  let pauza = false, luka = false, brak = false, koniec = false;
  // Zegar i potwierdzenia nie są próbkami położenia.
  let czasPomiaru = 0;
  let przezPauze = false;
  let ostatniaMowa = -Infinity;
  function raport() {
    const prognoza = luka || brak || !m || !s ? null :
      p.meta !== null ? s*p.meta/m : m*p.limit/s;
    return { s, aktywny, m, pauza, luka, brak, koniec, okrazenia:okrazenia.length,
      pozostalo:p.meta !== null ? Math.max(0,p.meta-m) : p.limit-s,
      odchylenieS:luka ? null : s-czasPlanu(p,m),
      prognoza, pewnosc:prognoza === null ? 'brak' : 'szacunek przy stałej średniej',
      zdarzenia:zdarzenia.map(x => ({ ...x })) };
  }
  function krok(e) {
    sprawdz(!koniec && Number.isSafeInteger(e.s) && e.s >= s && (p.limit === null || e.s <= p.limit));
    const typ = e.typ;
    sprawdz(['czas','gps','brak','pauza','wznow','kolo','potwierdz','stop','bol'].includes(typ));
    if (typ === 'gps') sprawdz(p.gps && !pauza && Number.isFinite(e.m) && e.m >= m && e.s > s && Math.floor(e.m/p.petla) <= 50000);
    if (typ === 'brak') sprawdz(p.gps);
    if (typ === 'pauza') sprawdz(!pauza);
    if (typ === 'wznow') sprawdz(pauza);
    if (typ === 'kolo') sprawdz(!pauza && e.s > czasPomiaru && okrazenia.length < 50000 && e.s > (okrazenia.at(-1)?.s ?? 0));
    if (typ === 'potwierdz') sprawdz(Number.isInteger(e.nr) && e.nr >= 0 &&
      e.nr < zdarzenia.length && !zdarzenia[e.nr].potwierdzone);
    const poprzedni = czasPomiaru;
    if (!pauza) aktywny += e.s-s;
    s = e.s;
    if (typ === 'pauza') {
      pauza = true;
      przezPauze = true;
    }
    if (typ === 'wznow') pauza = false;
    if (typ === 'brak') luka = brak = true;
    if (typ === 'potwierdz') zdarzenia[e.nr].potwierdzone = true;
    if (typ === 'gps' || typ === 'kolo') {
      const nowy = typ === 'gps' ? e.m : (okrazenia.length+1)*p.petla;
      const krokow = Math.floor(nowy/p.petla)-okrazenia.length;
      if (krokow > 50000 || !Number.isFinite(nowy)) throw new RangeError('Nadmiar okrążeń.');
      for (let i=0;i<krokow;i++) {
        const metr = (okrazenia.length+1)*p.petla;
        if (p.meta !== null && metr > p.meta) break;
        const t = typ === 'kolo' ? s : brak || przezPauze ? null : poprzedni+(s-poprzedni)*(metr-m)/(nowy-m);
        okrazenia.push({ metr, s:t, plan:czasPlanu(p,metr), reczne:typ === 'kolo' });
      }
      m = p.meta === null ? nowy : Math.min(p.meta,nowy);
      czasPomiaru = s;
      przezPauze = false;
      if (typ === 'gps') brak = false;
    }
    koniec = typ === 'bol' || typ === 'stop' || s === p.limit || m === p.meta;
    const nowe = [];
    while (indeks < p.harmonogram.length && s >= p.harmonogram[indeks].s) {
      const wpis = p.harmonogram[indeks++];
      if (['support','sprzet'].includes(wpis.typ) && !p.pomoc) continue;
      if (!koniec) {
        zdarzenia.push({ ...wpis, potwierdzone:false });
        nowe.push(wpis.typ);
      }
    }
    const komunikaty = [];
    if (!koniec && p.glos && !pauza && nowe.length && s-ostatniaMowa >= (p.ultra ? 300 : 30)) {
      komunikaty.push(nowe[0]);
      ostatniaMowa = s;
    }
    dziennik.push({ typ, s, ...(typ==='gps'?{ m:e.m }:{}), ...(typ==='potwierdz'?{ nr:e.nr }:{}) });
    return { ...raport(), komunikaty };
  }
  if (zapis !== undefined) {
    sprawdz(zapis !== null && typeof zapis === 'object');
    sprawdz(zapis.klucz === klucz && Array.isArray(zapis.dziennik));
    for (const e of zapis.dziennik) {
      sprawdz(e && typeof e === 'object' && !Array.isArray(e));
      const pola = e.typ === 'gps' ? ['typ','s','m'] :
        e.typ === 'potwierdz' ? ['typ','s','nr'] : ['typ','s'];
      sprawdz(Object.keys(e).length === pola.length && pola.every(k => Object.hasOwn(e,k)));
      krok(e);
    }
  }
  return { krok, raport, miedzyczasy:() => okrazenia.map(x => ({ ...x })),
    zapis:() => ({ klucz, dziennik:dziennik.map(x => ({ ...x })) }) };
}

// Wariant próby spowalnia wyłącznie symulowany ruch od połowy dystansu.
// Dla zawodów czasowych punktem odniesienia jest dystans z planu.
export function symuluj(o, awarie = false, spowolnienie = 0) {
  sprawdz(typeof awarie === 'boolean' && [0,10,20].includes(spowolnienie));
  const plan = strategiaPlus(o);
  sprawdz(plan.gps);
  let silnik = zawody(o);
  const polowa = plan.cel/2;
  const mnoznik = 1+spowolnienie/100;
  const doPolowy = czasPlanu(plan,polowa);
  const czasProby = m => {
    const bazowy = czasPlanu(plan,m);
    return bazowy + Math.max(0,bazowy-doPolowy)*(mnoznik-1);
  };
  const koniec = plan.limit ?? Math.ceil(czasProby(plan.cel))+3600;
  sprawdz(koniec <= 366*86400);
  let m = 0;
  for (let t=0;t<koniec;) {
    // Ostatnia próbka dystansowa kończy się na mecie z dokładnością do sekundy.
    const doMety = plan.meta === null ? Infinity : Math.ceil(czasProby(plan.cel)-czasProby(m)-1e-8);
    const dt = Math.min(60,koniec-t,Math.max(1,doMety));
    t += dt;
    if (awarie && t === 720) silnik.krok({ typ:'wznow',s:t });
    else if (awarie && t === 1200) silnik.krok({ typ:'brak',s:t });
    else if (!silnik.raport().pauza) {
      let czas = dt;
      for (const e of plan.etapy) {
        if (m >= e.do || czas <= 0) continue;
        // Próbka może przecinać zarazem połowę trasy i granicę etapu.
        while (czas>0 && m<e.do) {
          const granica = m<polowa ? Math.min(polowa,e.do) : e.do;
          const tempo = m<polowa ? e.tempo : e.tempo*mnoznik;
          const doGranicy = (granica-m)*tempo/1000;
          if (doGranicy<=czas) {
            m = granica;
            czas -= doGranicy;
          } else {
            m += czas*1000/tempo;
            czas = 0;
          }
        }
      }
      // Na końcu idealnego przebiegu unikamy błędu sumowania minut.
      if (!awarie && t === plan.limit && Math.abs(plan.cel-m)<1e-6) m = plan.cel;
      if (plan.meta !== null && plan.meta-m < 1e-6) m = plan.meta;
      silnik.krok({ typ:'gps',s:t,m });
    } else silnik.krok({ typ:'czas',s:t });
    if (silnik.raport().koniec) break;
    if (awarie && t === 600) silnik.krok({ typ:'pauza',s:t });
    if (awarie && t === 1800) silnik = zawody(o,JSON.parse(JSON.stringify(silnik.zapis())));
  }
  return {...silnik.raport(),miedzyczasy:silnik.miedzyczasy()};
}
