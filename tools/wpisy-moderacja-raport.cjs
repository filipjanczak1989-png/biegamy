// Wpisy: tekst raportu moderacji zdjęć z JSON-a zapytania tools/wpisy-moderacja-raport.sql (runner: tools/wpisy-moderacja-raport.sh).
// Wejście: stdin (wyjście `supabase db query -o json`, z ewentualnym napisem „Using workdir” przed JSON-em), budżet w USD jako argument.
// Wyjście: same liczby, bez id kont. Kod wyjścia 1, gdy w wejściu nie ma raportu.
'use strict';

function wyjmij(tekst) {
  const i = [...'{['].map((c) => tekst.indexOf(c)).filter((x) => x >= 0);
  if (!i.length) return null;
  let j;
  try { j = JSON.parse(tekst.slice(Math.min(...i))); } catch (_) { return null; }
  const wiersze = Array.isArray(j) ? j : (j && j.rows) || [];
  const w = wiersze.find((r) => r && r.raport);
  if (!w) return null;
  return typeof w.raport === 'string' ? JSON.parse(w.raport) : w.raport;
}

function budzetZTekstu(t) {
  const n = Number(String(t ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const usd = (x) => Number(x || 0).toFixed(2) + ' USD';

function formatuj(r, budzet) {
  const t = r.tydzien || {}, s = r.serie || {}, k = r.kategorie_tygodnia || {};
  const koszt = Number(r.koszt_usd || 0);
  const linie = ['Moderacja zdjęć we Wpisach', ''];
  linie.push('Miesiąc (od ' + String(r.miesiac_od || '').slice(0, 10) + ', czas Warszawy):');
  if (budzet > 0) {
    const proc = Math.round((koszt / budzet) * 100);
    linie.push('  koszt ' + usd(koszt) + ' z ' + usd(budzet) + ' (' + proc + ' %)');
    if (koszt >= budzet) linie.push('  ⚠️ budżet wyczerpany: zdjęcia WYŁĄCZONE do końca miesiąca');
    else if (koszt >= 0.8 * budzet) linie.push('  ⚠️ ponad 80 % budżetu');
  } else {
    linie.push('  koszt ' + usd(koszt) + ' (budżet nieznany: podaj MODERACJA_BUDZET_USD albo argument, np. 5)');
  }
  linie.push('  próby ' + (r.proby_miesiaca || 0) + ', tokeny wejścia ' + (r.tok_we || 0) + ', wyjścia ' + (r.tok_wy || 0));
  linie.push('  wpis ostrzeżenia 80 % w logu: ' + (r.ostrzezenie_80_w_miesiacu ? 'tak' : 'nie'));
  linie.push('');
  linie.push('Ostatnie 7 dni:');
  linie.push('  zatwierdzone ' + (t.zatwierdzone || 0) + ', odrzucone ' + (t.odrzucone || 0) + ', niepewne ' + (t.niepewne || 0) + ', błąd ' + (t.blad || 0));
  linie.push('  odmowy przed modelem: limit doby ' + (t.limit_doby || 0) + ', budżet ' + (t.budzet || 0) + '; kont z próbą ' + (t.konta || 0));
  const kl = Object.keys(k).sort();
  linie.push('  kategorie odrzuceń: ' + (kl.length ? kl.map((x) => x + ' ' + k[x]).join(', ') : 'brak'));
  linie.push('');
  linie.push('Odrzucone z rzędu (od ostatniego zatwierdzonego), liczba kont:');
  linie.push('  1: ' + (s.s1 || 0) + ', 2: ' + (s.s2 || 0) + ', 3 i więcej: ' + (s.s3 || 0) + '; najdłuższa seria ' + (s.najdluzsza || 0));
  linie.push('  zablokowane dziś (3 odrzucone z rzędu od początku doby): ' + (s.zablokowane_dzis || 0));
  return linie.join('\n');
}

if (require.main === module) {
  let dane = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { dane += c; });
  process.stdin.on('end', () => {
    const r = wyjmij(dane);
    if (!r) { console.error('Brak raportu w odpowiedzi bazy:\n' + dane.slice(-400)); process.exit(1); }
    console.log(formatuj(r, budzetZTekstu(process.argv[2])));
  });
}

module.exports = { wyjmij, formatuj, budzetZTekstu };
