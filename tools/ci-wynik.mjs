// Wynik workflow „testy” (GitHub Actions) dla gałęzi, z laptopa, bez przeglądarki (blizna-421, 30.11.2026; blizna-481, 2.12.2026).
//   node tools/ci-wynik.mjs [gałąź] [--czekaj]      (albo tools/ci-wynik.sh …)
// Domyślnie bieżąca gałąź. Pokazuje: ZIELONE / CZERWONE / W TOKU / PRZERWANE, dla jakiego commitu, i listę czerwonych testów
// z adnotacji „Czerwone testy (N)” (wystawia ją testy.yml przez tools/ci-czerwone.mjs). --czekaj: co 45 s aż do końca (najwyżej 25 min).
// Repo jest publiczne: bez tokenu (limit API 60 zapytań na godzinę). Jeśli ustawiony jest GITHUB_TOKEN albo GH_TOKEN, idzie w nagłówku
// (limit 5000 na godzinę). Token nigdy nie trafia do wyjścia.
// Kody wyjścia: 0 zielone, 1 czerwone, 2 w toku, 3 brak przebiegu / przerwany, 4 GitHub nie dał odpowiedzi (odmowa, limit zapytań, brak sieci).
//
// ⚠️ blizna-481: NIE pytamy filtrem gałęzi jako pierwszym. 2.12.2026 skrypt dwa razy z rzędu napisał „BRAK PRZEBIEGU”, choć „testy” były
// zielone po ~1,5 min: lista przebiegów z filtrem (branch=, head_sha=, event=) idzie przez indeks wyszukiwania GitHuba, który bywa spóźniony
// o dziesiątki minut (zmierzone: przebieg #505 widoczny na liście bez filtra, a z filtrem gałęzi 0 przebiegów jeszcze po 25 min). Lista BEZ
// filtra jest natychmiastowa: bierzemy z niej najnowszy przebieg tej gałęzi; filtr zostaje tylko dla starszych przebiegów spoza listy.
import { execFileSync } from 'node:child_process';

const git = (a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
const argi = process.argv.slice(2), czekaj = argi.includes('--czekaj');
const galaz = argi.find((a) => !a.startsWith('--')) || git(['rev-parse', '--abbrev-ref', 'HEAD']);
const zdalny = /github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/.exec(git(['remote', 'get-url', 'origin']) || '');
const REPO = process.env.CI_REPO || (zdalny ? zdalny[1] : 'filipjanczak1989-png/biegamy');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const WORKFLOW = 'testy.yml';
const ODSTEP_MS = Number(process.env.CI_WYNIK_ODSTEP_MS) > 0 ? Number(process.env.CI_WYNIK_ODSTEP_MS) : 45000;   // co 45 s: ~1 zapytanie na sprawdzenie
const MIN_ZAPAS = 5;                                                                                              // poniżej tylu zapytań przestajemy czekać
const ADRES_AKCJI = 'https://github.com/' + REPO + '/actions/workflows/' + WORKFLOW;

/** Odpowiedzi nie ma (odmowa, limit, sieć): to NIE jest „brak przebiegu”, tylko „nie wiadomo”. Kod 4. Treść bez tokenu. */
class BezOdpowiedzi extends Error {}
const limit = { zostalo: null, reset: null };
const godzina = (sek) => new Date(sek * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' });
const bezTokenu = (t) => (TOKEN ? String(t).split(TOKEN).join('***') : String(t));

async function api(sciezka) {
  let r;
  try {
    r = await fetch('https://api.github.com/repos/' + REPO + sciezka, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ci-wynik', ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}) },
    });
  } catch (e) {
    throw new BezOdpowiedzi('nie da się połączyć z API GitHuba (' + bezTokenu((e && e.cause && e.cause.code) || (e && e.message) || 'sieć') + ')');
  }
  const z = Number(r.headers.get('x-ratelimit-remaining')), rs = Number(r.headers.get('x-ratelimit-reset'));
  if (r.headers.get('x-ratelimit-remaining') != null && isFinite(z)) limit.zostalo = z;
  if (r.headers.get('x-ratelimit-reset') != null && isFinite(rs) && rs > 0) limit.reset = rs;
  if (!r.ok) {
    if ((r.status === 403 || r.status === 429) && (limit.zostalo === 0 || r.headers.get('retry-after') != null)) {
      throw new BezOdpowiedzi('LIMIT ZAPYTAŃ API GitHuba wyczerpany' + (limit.reset ? ' (odnowi się o ' + godzina(limit.reset) + ')' : '')
        + (TOKEN ? '' : '; z tokenem w zmiennej GITHUB_TOKEN albo GH_TOKEN limit jest 5000 na godzinę'));
    }
    throw new BezOdpowiedzi('GitHub odmówił odpowiedzi: HTTP ' + r.status);
  }
  try { return await r.json(); } catch (e) { throw new BezOdpowiedzi('GitHub oddał odpowiedź, której nie da się odczytać (HTTP ' + r.status + ')'); }
}
const krotko = (sha) => String(sha || '').slice(0, 8);
const minut = (od) => Math.max(0, Math.round((Date.now() - Date.parse(od)) / 60000));

/** Najnowszy przebieg „testy” tej gałęzi: najpierw lista BEZ filtra (natychmiastowa), filtr gałęzi tylko jako zapas dla starszych. */
async function przebiegGalezi() {
  const lista = await api('/actions/workflows/' + WORKFLOW + '/runs?per_page=50');
  const r = (lista.workflow_runs || []).find((x) => x && x.head_branch === galaz);
  if (r) return r;
  const f = await api('/actions/workflows/' + WORKFLOW + '/runs?branch=' + encodeURIComponent(galaz) + '&per_page=1');
  return (f.workflow_runs || []).find((x) => x && x.head_branch === galaz) || null;
}

async function jedenOdczyt() {
  const r = await przebiegGalezi();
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
   --czekaj czeka też, gdy przebiegu jeszcze nie ma albo jest dla starszego commitu niż origin (GitHub rejestruje push z opóźnieniem),
   ale najwyżej 3 min: commit z [skip ci] nigdy nie dostanie przebiegu. Gdy zapas zapytań spada poniżej MIN_ZAPAS, przestajemy czekać
   z kodem 4 (lepiej nie wiedzieć teraz niż zablokować następny łańcuch na godzinę). */
const start = Date.now(), koniec = start + 25 * 60000, CZEKAJ_NA_NOWY_MS = 3 * 60000;
for (;;) {
  let w;
  try { w = await jedenOdczyt(); } catch (e) {
    const tekst = e instanceof BezOdpowiedzi ? e.message : 'nieoczekiwany błąd skryptu: ' + bezTokenu(e && e.message);
    console.log('GITHUB NIE DAŁ ODPOWIEDZI (to nie znaczy „brak przebiegu”): ' + tekst + '\nWynik sprawdź ręcznie: ' + ADRES_AKCJI);
    process.exitCode = 4; break;
  }
  const czekaNaNowy = (w.brak || w.starszy) && Date.now() - start < CZEKAJ_NA_NOWY_MS;
  if (!(czekaj && (w.wToku || czekaNaNowy) && Date.now() < koniec)) { console.log(w.tekst); process.exitCode = w.kod; break; }
  if (limit.zostalo != null && limit.zostalo < MIN_ZAPAS) {
    console.log(w.tekst + '\nGITHUB NIE DAŁ ODPOWIEDZI (to nie znaczy „brak przebiegu”): zostało ' + limit.zostalo + ' zapytań do API'
      + (limit.reset ? ' (limit odnowi się o ' + godzina(limit.reset) + ')' : '') + ', przestaję czekać.\nWynik sprawdź ręcznie: ' + ADRES_AKCJI);
    process.exitCode = 4; break;
  }
  console.log(w.tekst.split('\n')[0] + ' … sprawdzę za ' + Math.round(ODSTEP_MS / 1000) + ' s');
  await new Promise((ok) => setTimeout(ok, ODSTEP_MS));
}
