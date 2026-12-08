// Wpisy: tekst raportu zgłoszeń z JSON-a zapytania tools/wpisy-zgloszenia-raport.sql (runner: tools/wpisy-zgloszenia-raport.sh).
// Wejście: stdin (wyjście `supabase db query -o json`, z ewentualnym napisem „Using workdir” przed JSON-em). Wyjście: bez id kont i e-maili,
// id wpisu i komentarza po 8 znaków. Treść pisana przez użytkowników: znaki sterujące (w tym sekwencje terminala) i kierunkowe Unicode
// zamieniane na spację, zanim trafią na ekran. Kod wyjścia 1, gdy w wejściu nie ma raportu.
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

const sterujacy = (k) => k < 0x20 || (k >= 0x7f && k <= 0x9f) || (k >= 0x200b && k <= 0x200f) || (k >= 0x2028 && k <= 0x202e) || (k >= 0x2066 && k <= 0x2069) || k === 0xfeff;
const bezpieczny = (s) => [...String(s ?? '')].map((z) => (sterujacy(z.codePointAt(0)) ? ' ' : z)).join('');
const krotkiId = (s) => (/^[0-9a-f]{8}$/.test(String(s || '')) ? s : '????????');
const liczbaZgl = (n) => n + (n === 1 ? ' zgłoszenie' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? ' zgłoszenia' : ' zgłoszeń');

function formatuj(r) {
  const poz = Array.isArray(r.pozycje) ? r.pozycje : [];
  const linie = ['Zgłoszenia we Wpisach (ostatnie 7 dni, od ' + String(r.od || '').slice(0, 16).replace('T', ' ') + ' UTC)', ''];
  if (!poz.length) { linie.push('Brak zgłoszeń.'); }
  for (const p of poz) {
    const powody = Object.keys(p.powody || {}).sort().map((k) => bezpieczny(k) + ' ' + p.powody[k]).join(', ');
    const id = p.rodzaj === 'komentarz' ? 'komentarz ' + krotkiId(p.komentarz) + ' pod wpisem ' + krotkiId(p.wpis) : 'wpis ' + krotkiId(p.wpis);
    linie.push('[' + id + '] ' + (p.ukryty ? 'UKRYTY' : 'widoczny') + (p.rodzaj === 'wpis' ? ', zdjęcie: ' + (p.zdjecie ? 'tak' : 'nie') : '')
      + ' · ' + liczbaZgl(p.zgloszen_7_dni || 0) + ' w 7 dni (łącznie ' + (p.zgloszen_lacznie || 0) + '): ' + powody + ' · ostatnie ' + bezpieczny(p.ostatnie));
    linie.push('    „' + bezpieczny(p.tresc) + '”');
  }
  linie.push('');
  linie.push('Pełne id wpisu (8 znaków z nawiasu w miejsce <początek>):');
  linie.push('  supabase db query --linked --workdir ~/.cache/sb-audit "select id from public.wpisy where id::text like \'<początek>%\'"');
  linie.push('Zdjęcie bez usuwania wpisu (pełne id z komendy wyżej):');
  linie.push('  supabase db query --linked --workdir ~/.cache/sb-audit "select public.wpis_zdjecie_zdejmij(\'<pełne id>\')"');
  linie.push('Usunięcie wpisu albo komentarza: w aplikacji „Usuń (moderacja)” (wpis_usun / wpis_komentarz_usun z p_powod).');
  return linie.join('\n');
}

if (require.main === module) {
  let dane = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { dane += c; });
  process.stdin.on('end', () => {
    const r = wyjmij(dane);
    if (!r) { console.error('Brak raportu w odpowiedzi bazy:\n' + bezpieczny(dane.slice(-400))); process.exit(1); }
    console.log(formatuj(r));
  });
}

module.exports = { wyjmij, formatuj, bezpieczny };
