// Treningi: tekst raportu kandydatów na duble z JSON-a zapytania tools/treningi-duble-raport.sql (runner: tools/treningi-duble-raport.sh).
// Wejście: stdin (wyjście `supabase db query -o json`, z ewentualnym napisem „Using workdir” przed JSON-em). Wyjście: same liczby,
// bez id kont i treningów. Kod wyjścia 1, gdy w wejściu nie ma raportu.
'use strict';
const { wyjmij, wypisz } = require('./raport-bazy.cjs');

const KLASY = [
  ['zrodla_rozne_czas_zgodny', 'zegarek + ręczny/OCR, czas zgodny', 'najpewniej ten sam trening'],
  ['zrodla_rozne_bez_czasu', 'zegarek + ręczny/OCR, w jednym brak czasu', 'najpewniej ten sam trening'],
  ['zrodlo_jedno_start_10min', 'to samo źródło, starty w ciągu 10 min', 'najpewniej ten sam trening'],
  ['zrodla_rozne_czas_rozny', 'zegarek + ręczny/OCR, czasy różne', 'niepewne'],
  ['zrodlo_jedno_niepewne', 'to samo źródło, bez czasu albo się nakładają', 'niepewne'],
  ['zrodlo_jedno_po_kolei', 'to samo źródło, jeden po drugim', 'najpewniej dwa treningi'],
];

const liczba = (x) => Number(x || 0);
const odmiana = (n, jedna, kilka, wiele) => n + ' ' + (n === 1 ? jedna : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? kilka : wiele);
const konta = (n) => odmiana(liczba(n), 'konto', 'konta', 'kont');
const pary = (n) => odmiana(liczba(n), 'para', 'pary', 'par');
const km = (x) => liczba(x).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + ' km';
const proc = (a, b) => (liczba(b) > 0 ? (Math.round((liczba(a) / liczba(b)) * 1000) / 10).toLocaleString('pl-PL') + ' %' : '0 %');

function formatuj(r) {
  const k = r.klasy || {};
  const suma = (wer) => KLASY.filter((x) => x[2] === wer || (wer === 'ten sam' && x[2].endsWith('ten sam trening')))
    .reduce((s, x) => ({ pary: s.pary + liczba((k[x[0]] || {}).pary), km: s.km + liczba((k[x[0]] || {}).km_biegu) }), { pary: 0, km: 0 });
  const linie = ['Kandydaci na duble w treningach (tylko odczyt, nic nie usunięto)', ''];
  linie.push('Wpisów z dystansem: ' + liczba(r.wpisy) + ', km biegu razem: ' + km(r.km_biegu));
  linie.push('Grupy (to samo konto, ten sam dzień, ten sam dystans co do 0,1 km): ' + liczba(r.grupy) + ' u ' + konta(r.konta) + ', par sąsiadów: ' + liczba(r.pary));
  linie.push('');
  for (const [klucz, opis, werdykt] of KLASY) {
    const x = k[klucz] || {};
    linie.push('  ' + opis + ': ' + pary(x.pary) + ', ' + konta(x.konta) + ', ' + km(x.km_biegu) + ' biegu, z ostatnich 90 dni ' + liczba(x.ostatnie_90_dni) + '  → ' + werdykt);
  }
  const ten = suma('ten sam'), nie = suma('niepewne'), dwa = suma('najpewniej dwa treningi');
  linie.push('');
  linie.push('Razem: najpewniej ten sam trening ' + pary(ten.pary) + ' (' + km(ten.km) + ' biegu, ' + proc(ten.km, r.km_biegu) + ' km biegu), niepewne ' + pary(nie.pary)
    + ' (' + km(nie.km) + '), najpewniej dwa treningi ' + pary(dwa.pary) + '.');
  linie.push('Klasyfikacja to heurystyka (czas startu i długość treningu), nie wyrok: przed jakimkolwiek usunięciem trzeba obejrzeć konkretny przypadek.');
  return linie.join('\n');
}

if (require.main === module) wypisz(formatuj);

module.exports = { wyjmij, formatuj, KLASY, odmiana };
