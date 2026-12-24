/* Prawdziwy kod funkcji Edge w teście, bez sieci i bez Supabase: baza w pamięci, która oddaje TYLKO poproszone kolumny, i zapis wszystkiego, co funkcja chciała
   wysłać na zewnątrz. Zgody z ai-zgody.mjs są w repozytorium puste; tryb „zgoda” podstawia próbną wersję tekstu, żeby sprawdzić drugą gałąź. */
'use strict';
const { registerHooks } = require('node:module');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { inspect } = require('node:util');
const KORZEN = process.env.BM_DRZEWO || path.join(__dirname, '..');   // BM_DRZEWO: inny katalog z kodem, do porównania (tools/ai-co-wychodzi.js)
const WERSJA = 'proba-testu-1';
const kopia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const chwila = (v) => (/^\d{4}-\d\d-\d\d/.test(String(v)) ? Date.parse(v) : v);

let stan = null;   // { tabele, tokeny, wyslane, odpowiedzi, zapytania }

function zapytanie(tabela) {
  const warunki = []; let kolumny = null, co = 'czytaj', dane, limit = Infinity, porzadek = null, jeden = '', licz = false, blad = null;
  const wiersze = () => (stan.tabele[tabela] = stan.tabele[tabela] || []);
  const rzut = (w) => (!kolumny || kolumny.includes('*') || stan.cale ? kopia(w) : Object.fromEntries(kolumny.map((k) => [k, kopia(w[k] === undefined ? null : w[k])])));
  function wykonaj() {
    blad = (stan.bledy || {})[tabela];
    if (blad) return { data: null, count: null, error: { message: blad } };
    let r = wiersze().filter((w) => warunki.every((f) => f(w)));
    if (co === 'dodaj') { r = [].concat(dane).map((w) => ({ id: tabela + '-' + (wiersze().length + 1), ...kopia(w) })); wiersze().push(...r); }
    if (co === 'zmien') r.forEach((w) => Object.assign(w, kopia(dane)));
    if (co === 'usun') stan.tabele[tabela] = wiersze().filter((w) => !r.includes(w));
    if (porzadek) r = [...r].sort((a, b) => (String(a[porzadek[0]]) < String(b[porzadek[0]]) ? -1 : 1) * (porzadek[1] ? 1 : -1));
    r = r.slice(0, limit);
    stan.zapytania.push({ tabela, co, kolumny, ile: r.length });
    if (licz) return { data: null, count: r.length, error: null };
    return { data: jeden ? (r[0] ? rzut(r[0]) : null) : r.map(rzut), count: r.length, error: null };
  }
  const z = { then: (ok, nie) => Promise.resolve().then(wykonaj).then(ok, nie),
    select: (k, o) => { kolumny = k ? k.split(',').map((x) => x.trim()).filter(Boolean) : null; licz = !!(o && o.head); return z; },
    insert: (d) => { co = 'dodaj'; dane = d; return z; }, upsert: (d) => { co = 'dodaj'; dane = d; return z; }, update: (d) => { co = 'zmien'; dane = d; return z; }, delete: () => { co = 'usun'; return z; },
    order: (k, o) => { porzadek = [k, !o || o.ascending !== false]; return z; }, limit: (n) => { limit = n; return z; }, single: () => { jeden = 'tak'; return z; }, maybeSingle: () => { jeden = 'tak'; return z; },
    not: (k, op, v) => { warunki.push((w) => (op === 'is' ? w[k] != null : op === 'like' ? !String(w[k] || '').startsWith(String(v).replace(/%/g, '')) : true)); return z; },
    is: (k, v) => { warunki.push((w) => (v === null ? w[k] == null : w[k] === v)); return z; }, or: () => z, contains: () => z, ilike: () => z, textSearch: () => z, range: () => z };
  for (const [op, f] of Object.entries({ eq: (a, b) => a === b, neq: (a, b) => a !== b, in: (a, b) => b.includes(a), gte: (a, b) => chwila(a) >= chwila(b), lte: (a, b) => chwila(a) <= chwila(b), gt: (a, b) => chwila(a) > chwila(b), lt: (a, b) => chwila(a) < chwila(b) })) z[op] = (k, v) => { warunki.push((w) => f(w[k], v)); return z; };
  return z;
}
globalThis.__bmKlientAI = (_url, _klucz, o) => {
  const naglowek = String((o && o.global && o.global.headers && o.global.headers.Authorization) || '').replace(/^Bearer\s+/i, '');
  const kto = (t) => (stan.tokeny[t] ? { data: { user: { id: stan.tokeny[t] } }, error: null } : { data: { user: null }, error: { message: 'brak sesji' } });
  return { from: zapytanie, rpc: async () => ({ data: null, error: null }), auth: { getUser: async (t) => kto(t || naglowek) } };
};

const HAKI = registerHooks({ resolve(s, c, dalej) {
  if (/^https:\/\/esm\.sh\/@supabase\/supabase-js/.test(s)) return { url: 'data:text/javascript,export const createClient = (...a) => globalThis.__bmKlientAI(...a)', shortCircuit: true };
  if (/^https:\/\/deno\.land\/std@[^/]+\/http\/server\.ts$/.test(s)) return { url: 'data:text/javascript,export const serve = (h) => globalThis.Deno.serve(h)', shortCircuit: true };
  if (s.startsWith('jsr:')) return { url: 'data:text/javascript,', shortCircuit: true };
  const tryb = /[?&]tryb=(\w+)/.exec(c.parentURL || '');
  if (!tryb) return dalej(s, c);
  if (tryb[1] === 'zgoda' && /\/ai-zgody\.mjs$/.test(s)) return { url: 'data:text/javascript,export const ZGODY_AI = { trener: { nr: 6, wersje: ["' + WERSJA + '"] }, zdjecia: { nr: 7, wersje: ["' + WERSJA + '"] } }', shortCircuit: true };
  const r = dalej(s, c);
  return r.url.startsWith('file:') && r.url.includes('/supabase/functions/') && !r.url.includes('?') ? { ...r, url: r.url + '?tryb=' + tryb[1] } : r;
} });

const gotowe = new Map(), ZEWN = /^https:\/\/(api\.anthropic\.com|generativelanguage\.googleapis\.com|api\.elevenlabs\.io)\//;
/** Uruchamia funkcję raz. tryb: 'main' (jak w repozytorium) albo 'zgoda'. ai: odpowiedź modelu, lista odpowiedzi po kolei albo błąd, którym kończy się połączenie.
    cale: baza oddaje całe wiersze mimo listy kolumn (sprawdza ostatnie sito). Zwraca { status, cialo, wyslane, tabele, zapytania, dziennik }. */
async function wywolaj(nazwa, { tryb = 'main', tabele, tokeny = {}, token = 'trener', body = {}, ai = '', statusAI = 200, bledy = {}, inne = null, cale = false }) {
  stan = { tabele: kopia(tabele), tokeny, wyslane: [], zapytania: [], bledy, cale }; const moj = stan;
  const przed = { Deno: globalThis.Deno, fetch: globalThis.fetch }, dziennik = [], konsola = { log: console.log, error: console.error, warn: console.warn };
  let uchwyt; const env = { SUPABASE_URL: 'https://atrapa.invalid', SUPABASE_SERVICE_ROLE_KEY: 'serwer', SB_SECRET_KEY: 'serwer', SUPABASE_ANON_KEY: 'anon', ANTHROPIC_API_KEY: 'klucz-atrapa', GEMINI_API_KEY: 'klucz-atrapa' };
  globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { uchwyt = h; } };
  const odpowiedzi = [].concat(ai);
  globalThis.fetch = async (u, o) => {
    const adres = String(u && u.url ? u.url : u);
    if (ZEWN.test(adres)) {
      moj.wyslane.push({ adres, cialo: JSON.parse(o.body), tekst: String(o.body), naglowki: o.headers });
      const t = odpowiedzi.length > 1 ? odpowiedzi.shift() : odpowiedzi[0];
      if (t instanceof Error) throw t;
      if (statusAI !== 200) return new Response(typeof t === 'string' ? t : JSON.stringify(t), { status: statusAI });
      return new Response(JSON.stringify(adres.includes('googleapis') ? t : { content: [{ type: 'text', text: typeof t === 'string' ? t : JSON.stringify(t) }], usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'end_turn' }), { status: 200 });
    }
    const w = inne && (await inne(adres, o)); if (w) return w;
    moj.zapytania.push({ tabela: '(sieć)', adres }); return new Response('brak', { status: 404 });
  };
  for (const k of Object.keys(konsola)) console[k] = (...a) => { dziennik.push(a.map((x) => (typeof x === 'string' ? x : inspect(x, { depth: 6 }))).join(' ')); };
  try {
    const klucz = nazwa + ':' + tryb;
    if (!gotowe.has(klucz)) { await import(pathToFileURL(path.join(KORZEN, 'supabase/functions', nazwa, 'index.ts')).href + '?tryb=' + tryb); gotowe.set(klucz, uchwyt); }
    const r = await gotowe.get(klucz)(new Request('https://atrapa.invalid/functions/v1/' + nazwa, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
    const t = await r.text(); let c; try { c = JSON.parse(t); } catch { c = t; }
    return { status: r.status, cialo: c, wyslane: moj.wyslane, tabele: moj.tabele, zapytania: moj.zapytania, dziennik };
  } finally { Object.assign(console, konsola); Object.assign(globalThis, przed); }
}

module.exports = { wywolaj, WERSJA, HAKI };
