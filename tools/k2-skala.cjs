// K2: tekst z JSON-a zapytania tools/k2-skala.sql (runner: tools/k2-skala.sh). Wejście: stdin z `supabase db query -o json`. Wyjście: same liczby.
// Raport podaje przesłanki, nie wyroki: baza nie ma dowodu na żaden pojedynczy trening. Kod wyjścia 1, gdy w wejściu nie ma raportu.
'use strict';
const { odmiana } = require('./treningi-duble-raport.cjs');
const { wypisz } = require('./raport-bazy.cjs');

const liczba = (x) => Number(x || 0);
const treningi = (n) => odmiana(liczba(n), 'trening', 'treningi', 'treningów');
const konta = (n) => liczba(n) === 1 ? '1 konta' : liczba(n) + ' kont';
const km = (x) => liczba(x).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + ' km';
const jeden = (x) => (Math.round(x * 10) / 10).toLocaleString('pl-PL');

function formatuj(r) {
  const k = r.klasy || {}, p = r.pory || {}, c = r.czestosc || {}, a = r.akcja || {}, pow = r.powtorki || {}, przed = k.wpis_przed_koncem || {}, nieznany = k.start_nieznany || {};
  const grupa = (opis, x, dopisek) => ['  ' + opis + ': ' + treningi((x || {}).treningi) + ((x || {}).treningi ? ', ' + km(x.km) + ', u ' + konta(x.konta) : ''), '      ' + dopisek];
  const razem = (x) => treningi(liczba((x.wpis_przed_koncem || {}).treningi) + liczba((x.start_nieznany || {}).treningi)) + ', ' + km(liczba((x.wpis_przed_koncem || {}).km) + liczba((x.start_nieznany || {}).km));
  const udzial = liczba(c.dni) ? liczba(c.dwa_rowne) / liczba(c.dni) : 0;
  const linie = ['K2: ile treningów mogło zniknąć przy imporcie z zegarka (tylko odczyt, niczego nie zmieniono)',
    'Baza nie ma dowodu na żaden pojedynczy trening. Niżej są przesłanki, a nie potwierdzone straty.', ''];
  linie.push('Wpisy połączone z biegiem z zegarka: ' + liczba((r.polaczone || {}).treningi) + ' z ' + liczba(r.wpisy) + ' wszystkich');
  linie.push(...grupa('przesłanka straty, wpis zapisany przed końcem biegu', przed, 'zniknął drugi trening albo ktoś wpisał ten sam bieg z góry'));
  linie.push(...grupa('nie wiadomo, start biegu nieznany', nieznany, 'wpisane do 12: ' + liczba(p.do_12) + ', od 12 do 17: ' + liczba(p.od_12_do_17) + ', od 17 do 21: ' + liczba(p.od_17_do_21) + ', po 21: ' + liczba(p.po_21)));
  linie.push(...grupa('raczej nic nie zniknęło, wpis zapisany po biegu', k.wpis_po_biegu, 'przy dwóch biegach jednego dnia pomyłki nie da się wykluczyć'));
  linie.push(...grupa('dawne wpisy bez chwili zapisu', k.bez_chwili_zapisu, 'nie do oceny'));
  linie.push('');
  linie.push('Do wyjaśnienia, czyli dwie pierwsze grupy: ' + razem(k) + '. To zakres do sprawdzenia, a nie liczba strat.');
  linie.push('W tym treningi liczone w Dla Fabianka: ' + razem(a) + '. Nie wiadomo, ile z tego naprawdę brakuje w liczniku.');
  linie.push('Orientacyjnie: zegarek zapisuje dwa równe biegi od 2 km w ' + liczba(c.dwa_rowne) + ' z ' + liczba(c.dni) + ' dni z biegiem. Gdyby przy wpisach było tak samo, z '
    + liczba(nieznany.treningi) + ' niewiadomych zniknęłoby około ' + jeden(liczba(nieznany.treningi) * udzial) + '. To założenie, a nie pomiar.');
  linie.push('');
  linie.push('Odwrotny błąd: bieg z zegarka stoi obok wpisu o tym samym dystansie. Czy to ten sam trening, wie tylko zawodnik.');
  for (const [okres, opis] of [['od_8_12', 'od 8.12.2026'], ['wczesniej', 'wcześniej']]) {
    const o = pow[okres] || {}, ile = (x) => liczba((x || {}).treningi) + ' (' + km((x || {}).km) + ')';
    linie.push('  ' + opis + ': pasuje jeden wpis ' + ile(o.jeden_wpis) + ', kilka wpisów albo brak czasu ' + ile(o.kilka_albo_bez_czasu)
      + ', wpis sprzed końca biegu albo z innym czasem ' + ile(o.wpis_przed_koncem_albo_inny_czas));
  }
  return linie.join('\n');
}

if (require.main === module) wypisz(formatuj);

module.exports = { formatuj };
