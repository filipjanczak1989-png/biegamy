import { rdzen } from './rdzen.mjs';
import { dozwolone } from './reguly.mjs';
import { odtwarzacz } from './odtwarzacz.mjs';
import { czas } from '../run/symulator.mjs';

const el = (id) => document.getElementById(id);
const scena = el('scena');
const dzwiek = odtwarzacz(window, (e) => sesja.audio(e));
const sesja = rdzen(dzwiek.wykonaj);
const tryby = {
  bezczynnosc: 'Gotowość', trening: 'Trening', rozmowa: 'Rozmowa',
  oddech: 'Oddech', wynik: 'Ukończono', analiza: 'Podsumowanie', alarm: 'Przerwa',
};
const etapy = {
  rozgrzewka: 'Rozgrzewka', odcinek: 'Bieg', odpoczynek: 'Odpoczynek', schlodzenie: 'Schłodzenie',
};
const serwis = new URLSearchParams(location.search).get('diag') === '1';
const przyciski = document.querySelectorAll('button[data-typ]');
const polecenie = (b) => b.dataset.rytm ?
  { typ: b.dataset.typ, technika: b.dataset.rytm } : { typ: b.dataset.typ };
let zegar = null;
let numer = null;

function wyswietl(s) {
  // Zmiana sesji lub pauza odłącza poprzedni zegar. Rdzeń sprawdza też numer przy odbiorze.
  if (numer !== s.sesja || s.zamkniety) {
    clearInterval(zegar);
    zegar = null;
    numer = s.sesja;
    if (!s.zamkniety && s.tryb === 'trening' && !s.pauza) {
      zegar = setInterval(() => sesja.tik(s.sesja), 1000);
    }
  }
  globalThis.BM_NEXT_ALIVE.ustaw(scena, s.poza);
  el('napis').textContent = s.napis;
  el('tryb').textContent = s.pauza ? 'Pauza' : tryby[s.tryb];
  el('czas').textContent = czas(s.ms / 1000);
  el('metry').textContent = Math.round(s.m) + ' m';
  el('etap').textContent = etapy[s.etap] ?? s.technika ?? (s.ukonczony ? 'Meta' : 'Brak');
  el('kanal').textContent = dzwiek.backend();
  for (const b of przyciski) b.disabled = !dozwolone('panel', polecenie(b), s);
  if (!serwis) return;
  el('diag').hidden = false;
  el('moduly').textContent = [
    'Core ' + s.sesja, 'Alive SVG · ' + s.poza, 'Run · ' + (zegar ? 'symulator' : 'wyłączony'),
    'Voice · ' + (s.glos.faza ?? 'cisza'), 'Kolejka ' + s.glos.oczekuje, 'Vision · odłączony',
  ].join(' / ');
  el('log').replaceChildren(...sesja.diagnostyka().reverse().map((w) => {
    const li = document.createElement('li');
    li.textContent = [w.sesja, w.modul, w.kod, w.tryb].join(' · ');
    return li;
  }));
}

for (const b of przyciski) b.addEventListener('click', () => sesja.panel(polecenie(b)));
if (serwis) {
  el('proba').addEventListener('click', () => sesja.model({ typ: 'trening' }));
}
sesja.obserwuj(wyswietl);
wyswietl(sesja.stan());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sesja.panel({ typ: 'stop' });
});
window.addEventListener('pagehide', (e) => sesja.panel({ typ: e.persisted ? 'stop' : 'zamknij' }));
