// Wynik workflow „testy” (GitHub Actions) dla gałęzi, z laptopa, bez przeglądarki (blizna-421, 30.11.2026).
//   node tools/ci-wynik.mjs [gałąź] [--czekaj]      (albo tools/ci-wynik.sh …)
// Domyślnie bieżąca gałąź. Pokazuje: ZIELONE / CZERWONE / W TOKU / PRZERWANE, dla jakiego commitu, i listę czerwonych testów
// z adnotacji „Czerwone testy (N)” (wystawia ją testy.yml przez tools/ci-czerwone.mjs). --czekaj: co 30 s aż do końca (najwyżej 25 min).
// Repo jest publiczne: bez tokenu (limit API 60 zapytań na godzinę, jedno sprawdzenie = 3–4 zapytania). Jeśli ustawiony jest
// GITHUB_TOKEN albo GH_TOKEN, idzie w nagłówku (limit 5000 na godzinę). Token nigdy nie trafia do wyjścia.
// Kody wyjścia: 0 zielone, 1 czerwone, 2 w toku, 3 brak przebiegu / przerwany / błąd.
import { execFileSync } from 'node:child_process';

const git = (a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
const argi = process.argv.slice(2), czekaj = argi.includes('--czekaj');
const galaz = argi.find((a) => !a.startsWith('--')) || git(['rev-parse', '--abbrev-ref', 'HEAD']);
const zdalny = /github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/.exec(git(['remote', 'get-url', 'origin']) || '');
const REPO = process.env.CI_REPO || (zdalny ? zdalny[1] : 'filipjanczak1989-png/biegamy');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const WORKFLOW = 'testy.yml';

async function api(sciezka) {
  const r = await fetch('https://api.github.com/repos/' + REPO + sciezka, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ci-wynik', ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}) },
  });
  if (!r.ok) {
    const zostalo = r.headers.get('x-ratelimit-remaining');
    throw new Error('API GitHuba ' + r.status + (zostalo === '0' ? ' (wyczerpany limit zapytań bez tokenu: odczekaj godzinę albo ustaw GITHUB_TOKEN)' : ''));
  }
  return r.json();
}
const krotko = (sha) => String(sha || '').slice(0, 8);
const minut = (od) => Math.max(0, Math.round((Date.now() - Date.parse(od)) / 60000));

async function jedenOdczyt() {
  const lista = await api('/actions/workflows/' + WORKFLOW + '/runs?branch=' + encodeURIComponent(galaz) + '&per_page=1');
  const r = (lista.workflow_runs || [])[0];
  if (!r) return { kod: 3, tekst: 'BRAK PRZEBIEGU „testy” dla gałęzi ' + galaz + ' (gałąź niewypchnięta albo commit z [skip ci]).', brak: true };
  const biezaca = git(['rev-parse', '--abbrev-ref', 'HEAD']) === galaz;
  const lokalny = biezaca ? git(['rev-parse', 'HEAD']) : '', zdalnyHead = git(['rev-parse', '--verify', '-q', 'origin/' + galaz]);
  const linie = ['gałąź ' + galaz + ' · commit ' + krotko(r.head_sha) + ' · „' + String(r.display_title || '').slice(0, 70) + '”'];
  const starszy = !!zdalnyHead && zdalnyHead !== r.head_sha;
  if (starszy) linie.push('ⓘ na origin/' + galaz + ' (według ostatniego fetch) jest ' + krotko(zdalnyHead) + ': nowszy push jeszcze bez przebiegu albo commity z [skip ci] (np. bump SW bota)');
  if (lokalny && lokalny !== r.head_sha && lokalny !== zdalnyHead) linie.push('⚠ lokalny HEAD ' + krotko(lokalny) + ' nie jest jeszcze wypchnięty (albo fetch jest nieaktualny)');
  if (r.status !== 'completed') return { kod: 2, tekst: ['W TOKU (' + r.status + ', od ' + minut(r.run_started_at || r.created_at) + ' min)'].concat(linie).join('\n'), wToku: true };
  if (r.conclusion === 'success') return { kod: 0, tekst: ['ZIELONE'].concat(linie).join('\n'), starszy };
  if (r.conclusion !== 'failure') return { kod: 3, tekst: [String(r.conclusion).toUpperCase() === 'CANCELLED' ? 'PRZERWANE (zwykle nowszy push na tę gałąź)' : 'WYNIK: ' + r.conclusion].concat(linie).join('\n'), starszy };
  const out = ['CZERWONE'].concat(linie);
  const zadania = (await api('/actions/runs/' + r.id + '/jobs')).jobs || [];
  for (const z of zadania) {
    const pady = (z.steps || []).filter((k) => k.conclusion === 'failure').map((k) => k.name);
    if (pady.length) out.push('padło: ' + pady.join(', '));
    const adn = await api('/check-runs/' + z.id + '/annotations');
    const nasze = (Array.isArray(adn) ? adn : []).filter((a) => a.annotation_level === 'failure' && /^(Czerwone testy|Silnik generatora)/.test(String(a.title || '')));
    for (const a of nasze) { out.push(a.title + ':'); for (const l of String(a.message).split('\n').filter(Boolean)) out.push('  ' + l); }
    if (!nasze.length) out.push('(brak listy czerwonych w adnotacjach: przebieg sprzed tools/ci-czerwone.mjs; lista tylko w logu, który wymaga tokenu)');
  }
  out.push(r.html_url);
  return { kod: 1, tekst: out.join('\n'), starszy };
}

/* process.exitCode zamiast process.exit(): na Windowsie exit tuż po fetch wywraca libuv (UV_HANDLE_CLOSING, kod 127).
   --czekaj czeka też, gdy przebiegu jeszcze nie ma albo jest dla starszego commitu niż origin (API rejestruje push z opóźnieniem),
   ale najwyżej 3 min: commit z [skip ci] nigdy nie dostanie przebiegu. */
const start = Date.now(), koniec = start + 25 * 60000, CZEKAJ_NA_NOWY_MS = 3 * 60000;
for (;;) {
  let w;
  try { w = await jedenOdczyt(); } catch (e) { console.log('BŁĄD: ' + e.message); process.exitCode = 3; break; }
  const czekaNaNowy = (w.brak || w.starszy) && Date.now() - start < CZEKAJ_NA_NOWY_MS;
  if (!(czekaj && (w.wToku || czekaNaNowy) && Date.now() < koniec)) { console.log(w.tekst); process.exitCode = w.kod; break; }
  console.log(w.tekst.split('\n')[0] + ' … sprawdzę za 30 s');
  await new Promise((ok) => setTimeout(ok, 30000));
}
