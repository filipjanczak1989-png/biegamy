// K2: tekst z JSON-a zapytania tools/k2-skala.sql (runner: tools/k2-skala.sh). Wejście: stdin z `supabase db query -o json`. Wyjście: same liczby.
// Kod wyjścia 1, gdy w wejściu nie ma raportu.
'use strict';
const { wyjmij, odmiana } = require('./treningi-duble-raport.cjs');

const liczba = (x) => Number(x || 0);
const treningi = (n) => odmiana(liczba(n), 'trening', 'treningi', 'treningów');
const konta = (n) => liczba(n) === 1 ? '1 konta' : liczba(n) + ' kont';
const km = (x) => liczba(x).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + ' km';
const jeden = (x) => (Math.round(x * 10) / 10).toLocaleString('pl-PL');

function formatuj(r) {
  const k = r.klasy || {}, p = r.pory || {}, c = r.czestosc || {}, pow = r.powtorki || {};
  const wiersz = (opis, x) => '  ' + opis + ': ' + treningi((x || {}).treningi) + ((x || {}).treningi ? ', ' + km(x.km) + ', u ' + konta(x.konta) : '');
  const z = k.zgubiony || {}, m = k.mozliwy || {}, udzial = liczba(c.dni) ? liczba(c.dwa_rowne) / liczba(c.dni) : 0;
  const linie = ['K2: ile treningów mogło zniknąć przy imporcie z zegarka (tylko odczyt, niczego nie zmieniono)', ''];
  linie.push('Wpisy połączone z biegiem z zegarka: ' + liczba((r.polaczone || {}).treningi) + ' z ' + liczba(r.wpisy) + ' wszystkich');
  linie.push(wiersz('drugi trening na pewno zniknął', z));
  linie.push(wiersz('mógł zniknąć, baza tego nie rozstrzyga', m));
  linie.push('      wpisane do 12: ' + liczba(p.do_12) + ', od 12 do 17: ' + liczba(p.od_12_do_17) + ', od 17 do 21: ' + liczba(p.od_17_do_21) + ', po 21: ' + liczba(p.po_21));
  linie.push(wiersz('na pewno ten sam trening, nic nie zniknęło', k.ten_sam));
  linie.push(wiersz('dawne wpisy bez chwili zapisu, nie do rozstrzygnięcia', k.bez_chwili_zapisu));
  linie.push('');
  linie.push('Górna granica (bez dawnych wpisów): ' + treningi(liczba(z.treningi) + liczba(m.treningi)) + ', ' + km(liczba(z.km) + liczba(m.km)) + '.');
  linie.push('W liczniku Dla Fabianka brakuje najwyżej: ' + km((r.akcja || {}).km) + ' (' + treningi((r.akcja || {}).treningi) + ').');
  linie.push('Szacunek: dwa równe biegi od 2 km zegarek zapisuje w ' + liczba(c.dwa_rowne) + ' z ' + liczba(c.dni) + ' dni z biegiem, więc z ' + liczba(m.treningi)
    + ' niepewnych zniknęło około ' + jeden(liczba(m.treningi) * udzial) + '. To przeciętna, a nie wynik dla konkretnych osób.');
  linie.push('');
  linie.push('Odwrotny błąd: bieg z zegarka obok wpisu o tym samym dystansie');
  for (const [okres, opis] of [['od_8_12', 'od 8.12.2026'], ['wczesniej', 'wcześniej']]) {
    const o = pow[okres] || {};
    linie.push('  ' + opis + ': pasuje dokładnie jeden wpis ' + liczba((o.jednoznaczne || {}).treningi) + ' (' + km((o.jednoznaczne || {}).km) + '), musi zdecydować zawodnik '
      + liczba((o.niejednoznaczne || {}).treningi) + ' (' + km((o.niejednoznaczne || {}).km) + '), prawdziwe dwa treningi ' + liczba((o.osobne || {}).treningi));
  }
  return linie.join('\n');
}

if (require.main === module) {
  let dane = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { dane += c; });
  process.stdin.on('end', () => {
    const r = wyjmij(dane);
    if (!r) { console.error('Brak raportu w odpowiedzi bazy:\n' + dane.slice(-400)); process.exit(1); }
    console.log(formatuj(r));
  });
}

module.exports = { formatuj };
