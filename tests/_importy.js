/* Prawdziwy kod intervals-sync i intervals-webhook w teście: tabele w pamięci, lista aktywności zamiast intervals.icu, zero sieci.
   Tabela treningów ma ten sam indeks niepowtarzalności co baza i nadaje chwilę zapisu z zegara podanego przez test. */
'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
const { registerHooks } = require('node:module');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KONTO = '00000000-0000-4000-8000-000000000001', FUNKCJE = path.join(__dirname, '..', 'supabase', 'functions');
let tabele, zegar, licznik = 0, uchwyt, uchwyty = null, aktywnosci = [], bramka = null;
const ktora = new AsyncLocalStorage();   // do której z dostaw puszczonych naraz należy polecenie bazy
const kopia = (x) => JSON.parse(JSON.stringify(x));
const liczba = (v) => (/^\d{4}-\d\d-\d\d/.test(String(v)) ? Date.parse(v) : v);   // chwile porównujemy jak baza, nie jak napisy

function zapytanie(tabela) {
  const wiersze = tabele[tabela] || (tabele[tabela] = []), warunki = []; let co = 'czytaj', dane, jeden = false, limit = Infinity;
  const zajety = (w, bez) => tabela === 'training_logs' && w.external_source && w.external_id && wiersze.some((x) => x !== bez && x.athlete_id === w.athlete_id && x.external_source === w.external_source && x.external_id === w.external_id);
  const DUBEL = { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "training_logs_external_uniq"' } };
  function wykonaj() {
    let r = wiersze.filter((w) => warunki.every((f) => f(w))).slice(0, limit);
    if (co === 'dodaj') {
      r = [].concat(dane).map((w) => ({ id: 'L' + (++licznik), ...(tabela === 'training_logs' ? { created_at: zegar } : {}), ...w }));
      if (r.some((w, i) => zajety(w) || r.some((x, j) => j < i && x.external_id && x.external_id === w.external_id))) return DUBEL;
      wiersze.push(...r);
    } else if (co === 'zmien') {
      for (const w of r) { if (zajety({ ...w, ...dane }, w)) return DUBEL; Object.assign(w, dane); }
    }
    return { data: jeden ? (r.length ? kopia(r[0]) : null) : kopia(r), error: null };
  }
  const z = { then: (ok, nie) => Promise.resolve(bramka && tabela === 'training_logs' ? bramka(ktora.getStore()) : null).then(wykonaj).then(ok, nie), select: () => z, order: () => z, limit: (n) => { limit = n; return z; }, single: () => { jeden = true; return z; },
    maybeSingle: () => { jeden = true; return z; }, insert: (d) => { co = 'dodaj'; dane = kopia(d); return z; }, update: (d) => { co = 'zmien'; dane = kopia(d); return z; } };
  z.or = (lista) => {   // tylko kształt, którego używają importy: kolumna.is.null albo kolumna.neq.wartość; NULL <> 'x' nie jest prawdą, jak w bazie
    const czesci = lista.split(',').map((c) => { const [, k, op, v] = /^([a-z_]+)\.(is|neq)\.(\w+)$/.exec(c); return op === 'is' ? (w) => w[k] == null : (w) => w[k] != null && String(w[k]) !== v; });
    warunki.push((w) => czesci.some((f) => f(w))); return z; };
  for (const [op, f] of Object.entries({ eq: (a, b) => a === b, neq: (a, b) => a !== b, in: (a, b) => b.includes(a), gte: (a, b) => liczba(a) >= liczba(b), lte: (a, b) => liczba(a) <= liczba(b), not: (a) => a != null })) {
    z[op] = (k, v) => { warunki.push((w) => f(w[k], v)); return z; };
  }
  return z;
}
globalThis.__bmKlientImportow = { from: zapytanie, auth: { getUser: async () => ({ data: { user: { id: KONTO } } }) } };

/* Kilka dostaw naraz: polecenia do dziennika przeplatają się tak, jak każe `wybierz(ile dostaw czeka)`. Zwraca, ile było decyzji i jakich. */
async function przeplot(dostawy, wybierz) {
  const czeka = new Map(), bledy = []; let trwa = dostawy.length;
  bramka = (nr) => new Promise((dalej) => { czeka.set(nr, [...(czeka.get(nr) || []), dalej]); });   // odzysk po błędzie wstawia wiersze równolegle, stąd lista
  dostawy.forEach((f, nr) => ktora.run(nr, f).catch((e) => bledy.push(e)).finally(() => { trwa--; }));
  while (trwa) {
    while (czeka.size < trwa) await new Promise(setImmediate);
    if (!trwa) break;
    const nry = [...czeka.keys()].sort((a, b) => a - b), nr = nry[wybierz(nry.length)], [dalej, ...reszta] = czeka.get(nr);
    if (reszta.length) czeka.set(nr, reszta); else czeka.delete(nr);
    dalej();
  }
  bramka = null;
  if (bledy.length) throw bledy[0];
}
/* Wszystkie możliwe przeploty, jeden po drugim: przed każdym `start()`, po każdym `sprawdz(kolejność)`. */
async function wszystkiePrzeploty(start, dostawy, sprawdz) {
  let wybory = [], ile = 0;
  for (;;) {
    let i = 0; const mozliwe = [];
    start();
    await przeplot(dostawy, (n) => { if (i === wybory.length) wybory.push(0); mozliwe[i] = n; return wybory[i++]; });
    ile++; sprawdz(wybory.join(''));
    while (wybory.length && wybory[wybory.length - 1] + 1 >= mozliwe[wybory.length - 1]) wybory.pop();
    if (!wybory.length) return ile;
    wybory[wybory.length - 1]++;
  }
}

/* Wczytuje obie funkcje, przy drugim wywołaniu w tym samym pliku bierze już wczytane. ustaw(wpisy) = czysty dziennik; sync(lista, chwila) i webhook(lista, chwila) = dostawa z zegarka o tej godzinie. */
async function importy() {
  const przed = { Deno: globalThis.Deno, fetch: globalThis.fetch };
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'https://atrapa.invalid', SB_SECRET_KEY: 'atrapa', SUPABASE_ANON_KEY: 'atrapa', INTERVALS_WEBHOOK_SECRET: 'sekret-atrapa' })[k] }, serve: (h) => { uchwyt = h; } };
  globalThis.fetch = async (u) => {
    if (!String(u).startsWith('https://intervals.icu/api/v1/athlete/')) throw new Error('nieznany adres: ' + u);
    return new Response(JSON.stringify(String(u).includes('/activities?') ? aktywnosci : []), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  if (!uchwyty) {
    const hak = registerHooks({ resolve: (s, c, dalej) => (s.startsWith('https://esm.sh/@supabase/supabase-js') ? { url: 'data:text/javascript,export const createClient = () => globalThis.__bmKlientImportow', shortCircuit: true } : dalej(s, c)) });
    const wczytaj = async (n) => { await import(pathToFileURL(path.join(FUNKCJE, n, 'index.ts')).href); return uchwyt; };
    uchwyty = [await wczytaj('intervals-sync'), await wczytaj('intervals-webhook')];
    hak.deregister();
  }
  const [hSync, hWebhook] = uchwyty;
  const wyslij = async (h, tresc, chwila) => {
    zegar = chwila;
    const o = await (await h(new Request('https://atrapa.invalid/', { method: 'POST', headers: { Authorization: 'Bearer atrapa' }, body: JSON.stringify(tresc) }))).json();
    if (!o.ok) throw new Error('import odmówił: ' + JSON.stringify(o));
    return o;
  };
  return {
    KONTO,
    ustaw: (wpisy) => { tabele = { athletes: [{ id: KONTO, user_id: KONTO, intervals_athlete_id: 'i100' }], intervals_credentials: [{ athlete_id: KONTO, access_token: 'atrapa' }], trainings: [], training_logs: kopia(wpisy) }; },
    dziennik: () => kopia(tabele.training_logs),
    sync: (lista, chwila) => { aktywnosci = lista; return wyslij(hSync, { athlete_id: KONTO }, chwila); },
    webhook: (lista, chwila) => wyslij(hWebhook, { secret: 'sekret-atrapa', events: lista.map((activity) => ({ type: 'ACTIVITY_UPLOADED', athlete_id: 'i100', activity })) }, chwila),
    koniec: () => Object.assign(globalThis, przed),
  };
}

module.exports = { importy, wszystkiePrzeploty, KONTO };
