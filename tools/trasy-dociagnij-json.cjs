'use strict';
// Pomocnik skryptu tools/trasy-dociagnij.sh (T3): składa ciało żądania i zamienia odpowiedź funkcji na jedną linię z polami rozdzielonymi „|”.
//   node trasy-dociagnij-json.cjs cialo <athlete_id> <limit> [przed]   → JSON żądania
//   node trasy-dociagnij-json.cjs wynik  (odpowiedź na wejściu)        → STAN|sprawdzone|zapisane|bez_trasy|zostało|następny_przed|stop|więcej|opis
// Puste pole to „-” (skrypt czyta pola przez read z separatorem „|”; puste pola by się skleiły). Opis nie zawiera znaku „|”.
function cialo(konto, limit, przed) { const o = { athlete_id: String(konto || ''), limit: Number(limit) || 40 }; if (przed && przed !== '-') o.przed = String(przed); if (process.env.TRASY_TYLKO_STARE === '1') o.tylko_stare = true; return JSON.stringify(o); }
function wynik(tekst) {
  let j; try { j = JSON.parse(tekst); } catch (e) { j = null; }
  const czysty = (x) => String(x == null ? '' : x).replace(/[|\r\n]+/g, ' ').trim();
  if (!j || typeof j !== 'object') return ['ZLE', 0, 0, 0, 0, '-', '-', 'nie', 'odpowiedź nie jest JSON-em: ' + czysty(String(tekst).slice(0, 120))].join('|');
  const n = (x) => (Number.isFinite(Number(x)) && Number(x) >= 0 ? Math.floor(Number(x)) : 0);
  const bledy = j.bledy && typeof j.bledy === 'object' && Object.keys(j.bledy).length ? 'błędy ' + czysty(JSON.stringify(j.bledy)) : '';
  const opis = [czysty(j.error || j.blad || ''), bledy, j.czekaj_s ? 'odczekaj ' + n(j.czekaj_s) + ' s' : ''].filter(Boolean).join('; ');
  return [j.ok === true ? 'OK' : 'ZLE', n(j.sprawdzone), n(j.zapisane), n(j.bez_trasy), n(j.zostalo), czysty(j.nastepny_przed) || '-', czysty(j.stop) || '-', j.wiecej === true ? 'tak' : 'nie', opis || '-'].join('|');
}
module.exports = { cialo, wynik };
if (require.main === module) {
  const [tryb, a, b, c] = process.argv.slice(2);
  if (tryb === 'cialo') process.stdout.write(cialo(a, b, c));
  else if (tryb === 'wynik') { let t = ''; process.stdin.on('data', (x) => { t += x; }).on('end', () => process.stdout.write(wynik(t) + '\n')); }
  else { process.stderr.write('tryb: cialo | wynik\n'); process.exit(2); }
}
