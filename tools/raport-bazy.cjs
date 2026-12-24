// Wspólne dla raportów liczonych na bazie (tools/k2-skala.sh, tools/treningi-duble-raport.sh): wyjęcie raportu z odpowiedzi `supabase db query -o json`
// i bezpieczny opis, dlaczego go nie ma. Odpowiedź bazy albo jej błąd może zawierać dane osób, więc treści nigdy nie wypisujemy: tylko powód z listy i długość.
'use strict';

const POWODY = [
  [/statement timeout|57014/i, 'zapytanie przekroczyło limit czasu'],
  [/lock timeout|55P03/i, 'baza była zajęta'],
  [/permission denied|42501/i, 'brak uprawnień do odczytu'],
  [/access token|supabase login|unauthorized/i, 'Supabase CLI nie jest zalogowane'],
  [/not linked|supabase link|project ref/i, 'folder nie jest połączony z projektem'],
  [/connection refused|failed to connect|no such host|dial tcp|i\/o timeout/i, 'brak połączenia z bazą'],
  [/does not exist|42P01|42703|42883/i, 'w bazie brakuje tabeli, kolumny albo funkcji'],
  [/syntax error|42601/i, 'baza nie rozumie zapytania'],
  [/not found|nie odnaleziono/i, 'brak programu supabase'],
];

function wyjmij(tekst) {
  const koniec = Math.max(tekst.lastIndexOf('}'), tekst.lastIndexOf(']')) + 1;
  for (const { index } of [...tekst.matchAll(/[{[]/g)].slice(0, 50)) {
    try {
      const j = JSON.parse(tekst.slice(index, koniec)), w = (Array.isArray(j) ? j : (j && j.rows) || []).find((r) => r && r.raport);
      if (w) return typeof w.raport === 'string' ? JSON.parse(w.raport) : w.raport;
    } catch (_) { /* komunikat programu przed JSON-em */ }
  }
  return null;
}

function powodBraku(tekst) {
  const znany = POWODY.find(([wzor]) => wzor.test(tekst));
  return 'Brak raportu: ' + (znany ? znany[1] : tekst.trim() ? 'odpowiedź w nieznanym kształcie' : 'pusta odpowiedź') + '. Treści odpowiedzi (' + tekst.length
    + ' znaków) nie wypisuję, bo może zawierać dane osób.';
}

/** Raport ze stdin na ekran; bez raportu powód na stderr i kod wyjścia 1. */
function wypisz(formatuj) {
  let dane = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { dane += c; });
  process.stdin.on('end', () => {
    const r = wyjmij(dane);
    if (r) console.log(formatuj(r)); else { console.error(powodBraku(dane)); process.exitCode = 1; }
  });
}

module.exports = { wyjmij, powodBraku, wypisz };
