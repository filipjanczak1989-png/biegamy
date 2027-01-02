import { czas, symulacja } from './symulator.mjs';

const el = (id) => document.getElementById(id);
const klucz = 'bm-next-symulacja-1';
const km = (metry) => (metry / 1000).toFixed(2).replace('.', ',');
let sesja;
let timer;
let poprzedni;
let skok = false;
let zapisana;

function ustawienia() {
  const tempo = Number(el('tempoWe').value);
  const puls = Number(el('puls').value);
  el('tempoOpis').textContent = czas(tempo) + ' min/km';
  el('pulsOpis').textContent = puls + ' ud./min';
  return { tempo, puls, brakGPS: el('brakGPS').checked, brakBpm: el('brakBpm').checked, skok };
}

function wpis(tekst) {
  const wiersz = document.createElement('li');
  wiersz.textContent = tekst;
  el('lista').prepend(wiersz);
}

function pokaz(w) {
  const aktywna = !w.zakonczony;
  el('start').disabled = aktywna;
  el('plan').disabled = aktywna;
  el('pauza').disabled = !aktywna;
  el('pauza').textContent = w.pauza ? 'Wznów' : 'Pauza';
  el('stop').disabled = !aktywna;
  el('runda').disabled = el('skok').disabled = w.pauza || !aktywna;
  el('km').textContent = km(w.m);
  el('czas').textContent = czas(w.ms / 1000);
  el('bpm').textContent = w.bpm ?? 'brak';
  el('tempo').textContent = czas(w.chwilowe);
  el('okno').textContent = czas(w.wygladzone);
  el('srednia').textContent = czas(w.srednie);
  el('sygnal').textContent = [
    w.brakGPS ? 'Brak GPS' : '', w.brakBpm ? 'Brak pulsu' : '',
  ].filter(Boolean).join(' · ');
  el('etap').textContent = aktywna ?
    (w.pauza ? 'Pauza · ' : '') + sesja.plan[w.etap].nazwa +
      ' · ' + (w.etap + 1) + ' z ' + sesja.plan.length :
    'Koniec symulacji';
  if (!poprzedni) el('lista').replaceChildren();
  for (const punkt of w.kilometry.slice(poprzedni?.kilometry.length ?? 0)) {
    wpis(punkt.metr / 1000 + ' km · międzyczas ' + czas(punkt.odcinek / 1000));
  }
  for (const punkt of w.okrazenia.slice(poprzedni?.okrazenia.length ?? 0)) {
    wpis('Okrążenie · ' + km(punkt.m) + ' km · ' + czas(punkt.ms / 1000));
  }
  for (const tekst of w.mowa) wpis(tekst);
  if (w.mowa.length) el('komunikat').textContent = w.mowa.at(-1);
  if (!aktywna) {
    el('komunikat').textContent = 'Średnie tętno: ' + (w.srednieBpm ?? 'brak') +
      ' · Okrążenia: ' + w.okrazenia.length;
  }
  poprzedni = w;
  clearTimeout(timer);
  if (aktywna && !w.pauza) timer = setTimeout(tik, 1000);
  try {
    if (aktywna) {
      localStorage.setItem(klucz, JSON.stringify({ id: el('plan').value, stan: sesja.zapis() }));
    } else {
      localStorage.removeItem(klucz);
    }
    el('zapis').textContent = aktywna ? 'Lokalna kopia symulacji bez współrzędnych.' : '';
  } catch {
    el('zapis').textContent = 'Magazyn lokalny niedostępny.';
  }
}

function tik() {
  const wynik = sesja.krok(ustawienia(), Number(el('szybkosc').value));
  skok = false;
  pokaz(wynik);
}

function start(zapis) {
  sesja = symulacja(el('plan').value, zapis);
  poprzedni = null;
  skok = false;
  el('odzyskaj').hidden = true;
  el('komunikat').textContent = zapis ? 'Przywrócono zapis. Wznów, gdy chcesz.' : 'Bieg symulowany.';
  pokaz(zapis ? sesja.wynik() : sesja.krok(ustawienia()));
}

el('start').onclick = () => start();
el('pauza').onclick = () => pokaz(poprzedni.pauza ? sesja.wznow() : sesja.pauza());
el('stop').onclick = () => pokaz(sesja.stop());
el('runda').onclick = () => pokaz(sesja.okrazenie());
el('skok').onclick = () => { skok = true; };
el('tempoWe').oninput = el('puls').oninput = ustawienia;
ustawienia();

try {
  zapisana = JSON.parse(localStorage.getItem(klucz));
  if (zapisana) {
    symulacja(zapisana.id, zapisana.stan);
    el('odzyskaj').hidden = false;
    el('odzyskaj').onclick = () => {
      el('plan').value = zapisana.id;
      start(zapisana.stan);
    };
  }
} catch {
  el('zapis').textContent = 'Nie udało się odczytać kopii symulacji.';
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && sesja && !poprzedni.pauza && !poprzedni.zakonczony) pokaz(sesja.pauza());
});
addEventListener('pagehide', () => clearTimeout(timer));

// Oddzielny zakres działa tylko w lokalnym laboratorium, bez rejestracji w głównej PWA.
if (['localhost', '127.0.0.1'].includes(location.hostname) && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./offline.js', { scope: './' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => { el('offline').textContent = 'Symulator gotowy offline'; })
    .catch(() => { el('offline').textContent = 'Brak kopii offline'; });
}
