// Blizna #608 (14.12.2026) — P1a: zawodnik z trenerem prosi o zmianę w treningu od trenera („Poproś o zmianę”), trener akceptuje albo odrzuca.
//
//   Dotąd zawodnik zmieniał trening trenera sam (km, czas, odpuszczenie), a trener dowiadywał się po fakcie. Teraz przesunięcie w tygodniu zostaje
//   bezpośrednie, a skrócenie, zamiana na spokojny i pominięcie idą prośbą. Akceptacja stosuje zmianę funkcjami planu (te same zasady i historia).
//   „Pomiń” po akceptacji = status excused (odpuszczony za zgodą trenera), który NIE jest niewykonanym: nie liczy się w regularności, raportach ani briefie.
//   Ten test pilnuje: bazy (plik migracji i wycofania, bo SQL na żywej bazie sprawdza tools/plan-prosby-test.sh), modułu zawodnika i trenera
//   (atrapa DOM bez innerHTML), wpięcia w kalendarz i panel trenera oraz każdego miejsca, które liczy statusy treningów.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261274_plan_prosby.sql'), WYC = czytaj('supabase/migrations/20261274_WYCOFANIE_plan_prosby.sql');
const PLAN = czytaj('js/plan-zmiany.mjs'), PROSBY = czytaj('js/plan-prosby.mjs'), KAL = czytaj('kalendarz.html'), TRENER = czytaj('trener.html'), SW = czytaj('sw.js');
const goly = (x) => JSON.parse(JSON.stringify(x));
const plukanie = async () => { for (let i = 0; i < 14; i++) await new Promise((ok) => setImmediate(ok)); };
const ID = '11111111-2222-4333-8444-555555555555', PID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', ATH = '99999999-0000-4000-8000-000000000001';
const DZIS = new Date(2026, 11, 14, 10, 0, 0);   // poniedziałek 14.12.2026

function funkcja(nazwa) {
  const m = MIG.match(new RegExp('create or replace function public\\.' + nazwa + '\\([^]*?\\n(?:end \\$\\$;|\\$\\$;)'));
  assert.ok(m, 'brak funkcji ' + nazwa + ' w migracji');
  return m[0];
}

// ───────────────────────────── baza (plik migracji) ─────────────────────────────
test('(1) migracja: czwarty status treningu excused, tabela próśb z RLS, odczyt tylko właściciel i trener, zero zapisu z przeglądarki', () => {
  assert.match(MIG, /check \(status is null or status in \('planned', 'done', 'missed', 'excused'\)\)/);
  assert.match(MIG, /create table if not exists public\.plan_prosby/);
  assert.match(MIG, /rodzaj\s+text not null check \(rodzaj in \('przesun', 'skroc', 'spokojny', 'pomin'\)\)/);
  assert.match(MIG, /status\s+text not null default 'czeka' check \(status in \('czeka', 'zaakceptowana', 'odrzucona', 'wycofana', 'wygasla', 'nieaktualna'\)\)/);
  assert.match(MIG, /athlete_id\s+uuid not null references public\.athletes\(id\) on delete cascade/);
  assert.match(MIG, /char_length\(komentarz\) <= 300/);
  assert.match(MIG, /char_length\(odpowiedz\) <= 300/);
  assert.match(MIG, /create unique index if not exists plan_prosby_jedna_czeka_idx on public\.plan_prosby \(training_id\) where status = 'czeka'/);
  assert.match(MIG, /alter table public\.plan_prosby enable row level security;/);
  assert.match(MIG, /revoke all on table public\.plan_prosby from public, anon, authenticated;\ngrant select on table public\.plan_prosby to authenticated;/);
  assert.doesNotMatch(MIG, /grant (insert|update|delete|all)[^;]*on table public\.plan_prosby to (anon|authenticated|public)/);
  assert.doesNotMatch(MIG, /on public\.plan_prosby for (insert|update|delete|all)/);
  assert.match(MIG, /create policy plan_prosby_odczyt on public\.plan_prosby for select to authenticated\n\s+using \(athlete_id in \(select a\.id from public\.athletes a where a\.user_id = \(select auth\.uid\(\)\) or a\.coach_id = \(select auth\.uid\(\)\)\)\)/);
});

test('(2) migracja: funkcje zapisu są SECURITY DEFINER z search_path, tylko dla authenticated; pomocnicze niewidoczne z przeglądarki', () => {
  for (const f of ['plan_prosba_zloz', 'plan_prosba_wycofaj', 'plan_prosba_rozstrzygnij', 'plan_prosby_odswiez']) {
    assert.match(funkcja(f), /security definer set search_path = public, pg_temp/, f);
    assert.match(MIG, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon;'), f + ': bez anon');
    assert.match(MIG, new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to authenticated;'), f + ': tylko zalogowani');
  }
  for (const f of ['plan__prosby_wygas', 'plan__skrocenie', 'plan__prosba_opis', 'plan__prosba_powiadom']) {
    assert.match(MIG, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon, authenticated;'), f + ': niewidoczna z przeglądarki');
  }
  for (const f of ['plan_prosba_zloz', 'plan_prosba_wycofaj', 'plan_prosba_rozstrzygnij', 'plan_prosby_odswiez']) assert.match(funkcja(f), /auth\.uid\(\)/, f + ': tożsamość z JWT');
});

test('(3) złożenie prośby: tylko konto z trenerem, tylko trening trenera, zaplanowany, nie start/odpoczynek, limity 1/5/10, powiadomienie bez komentarza', () => {
  const z = funkcja('plan_prosba_zloz');
  assert.match(z, /if a\.coach_id is null then return jsonb_build_object\('ok', false, 'blokada', 'bez_trenera'\)/);
  assert.match(z, /if t\.coach_id is distinct from a\.coach_id then return jsonb_build_object\('ok', false, 'blokada', 'nie_trenerski'\)/);
  assert.match(z, /if t\.status is distinct from 'planned' then return jsonb_build_object\('ok', false, 'blokada', 'nie_zaplanowany'\)/);
  assert.match(z, /if t\.date < dzis then return jsonb_build_object\('ok', false, 'blokada', 'przeszly'\)/);
  assert.match(z, /'odpoczynek'\)/); assert.match(z, /'start'\)/);
  assert.match(z, /r\.training_id = t\.id and r\.status = 'czeka'\) then return jsonb_build_object\('ok', false, 'blokada', 'juz_jest'\)/);
  assert.match(z, /r\.status = 'czeka'\) >= 5 then return jsonb_build_object\('ok', false, 'blokada', 'limit_otwartych'\)/);
  assert.match(z, /r\.utworzono > now\(\) - interval '1 day'\) >= 10 then return jsonb_build_object\('ok', false, 'blokada', 'limit_dobowy'\)/);
  assert.match(z, /v := public\.plan_przesun_podglad\(t\.id, na\);\n\s+if not \(v->>'ok'\)::boolean then return v; end if;/, 'przesunięcie: te same zasady co kalendarz');
  assert.match(z, /public\.plan_akcent\(t\.type\)/, 'zamiana na spokojny tylko mocnych');
  assert.match(z, /'prosba_zmiany', imie \|\| ' prosi o zmianę: ' \|\| public\.plan__prosba_opis\(p_rodzaj, t\.type, t\.date, par\)/);
  assert.doesNotMatch(z.split("'prosba_zmiany'")[1] || '', /kom\b/, 'komentarz zawodnika nie wchodzi do treści powiadomienia');
  assert.match(funkcja('plan__prosba_powiadom'), /exception when others then\n\s+return;/, 'powiadomienie nie psuje zapisu prośby');
});

test('(4) rozstrzygnięcie: tylko trener tej prośby i tego zawodnika, stan sprawdzany od nowa, zmiana istniejącymi funkcjami planu, ostrzeżenia z drugim potwierdzeniem', () => {
  const r = funkcja('plan_prosba_rozstrzygnij');
  assert.match(r, /r\.trener_user_id is distinct from uid or not exists \(select 1 from public\.athletes a where a\.id = r\.athlete_id and a\.coach_id = uid\)/);
  assert.match(r, /p_decyzja not in \('podglad', 'akceptuj', 'odrzuc'\)/);
  assert.match(r, /if r\.status <> 'czeka' then return jsonb_build_object\('ok', false, 'blokada', 'rozstrzygnieta'/);
  assert.match(r, /t\.date is distinct from \(r\.trening->>'date'\)::date or left\(t\.type, 40\) is distinct from \(r\.trening->>'type'\)/, 'nieaktualna po zmianie treningu');
  assert.match(r, /t\.distance_km is distinct from nullif\(r\.trening->>'distance_km', ''\)::numeric or t\.duration_min is distinct from/);
  assert.match(r, /status = 'nieaktualna'/);
  assert.match(r, /if potw and p_potwierdzam is not true then\n\s+return jsonb_build_object\('ok', false, 'wymaga_potwierdzenia', true/);
  assert.match(r, /public\.plan_przesun\(t\.id, na, 'plan', p_potwierdzam\)/);
  assert.equal((r.match(/public\.plan_edytuj\(/g) || []).length, 2, 'skrócenie i zamiana na spokojny przez plan_edytuj');
  assert.match(r, /'type', 'Bieg spokojny', 'pace', null, 'heart_rate', null, 'steps', null, 'steps_version', null/, 'zamiana czyści tempo i rozpiskę akcentu');
  assert.match(r, /update public\.trainings set status = 'excused' where id = t\.id;\n\s+insert into public\.plan_zmiany \(training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po\)\n\s+values \(t\.id, t\.athlete_id, uid, 'odpuszczenie', 'plan', true,/);
  assert.match(r, /jsonb_build_object\('status', 'excused', 'powod', 'za zgodą trenera'\)/);
  assert.match(r, /'prosba_odpowiedz'/);
  assert.match(funkcja('plan__skrocenie'), /p_procent not in \(25, 50\)/);
  assert.match(funkcja('plan__skrocenie'), /< 3 then null/, 'nie poniżej minimum jednostki');
});

test('(5) wygasanie: do dnia treningu, najdłużej 14 dni; odświeżenie dla konta i podopiecznych trenera', () => {
  assert.match(funkcja('plan__prosby_wygas'), /\(trening->>'date'\)::date < \(now\(\) at time zone 'Europe\/Warsaw'\)::date or utworzono < now\(\) - interval '14 days'/);
  assert.match(funkcja('plan_prosby_odswiez'), /x\.user_id = uid or x\.coach_id = uid/);
});

test('(6) zmiany w istniejących funkcjach: zawodnik na treningu trenera nie edytuje ani nie odpuszcza wprost (przesunięcie zostaje), cofnięcie zna excused, kasowanie konta czyści prośby', () => {
  assert.match(MIG, /nowa := E'if rola = ''zawodnik'' and t\.coach_id is not null then return jsonb_build_object\(''ok'', false, ''blokada'', ''trenerski_prosba''\); end if;'/);
  assert.match(MIG, /t\.date >= \(now\(\) at time zone ''Europe\/Warsaw''\)::date then return jsonb_build_object\(''ok'', false, ''blokada'', ''trenerski_prosba''\)/, 'wstecz (dzień minął) odpuszczenie zostaje');
  assert.match(MIG, /nowa := E'if t\.status is distinct from coalesce\(z\.po->>''status'', ''missed''\) then return jsonb_build_object/);
  assert.match(MIG, /position\('coalesce\(z\.po->>''status'', ''missed''\)' in def\) = 0/, 'ponowne uruchomienie nie zmienia cofnięcia drugi raz');
  assert.match(MIG, /DELETE FROM public\.plan_prosby           WHERE athlete_id = v_athlete_id;\\n  DELETE FROM public\.plan_zmiany/);
  assert.equal((MIG.match(/if ile <> 1 then raise exception/g) || []).length, 4, 'każda zamiana tylko przy dokładnie jednej kotwicy');
  assert.match(MIG, /\nbegin;\nset local lock_timeout = '5s';/);
  assert.match(MIG, /\nnotify pgrst, 'reload schema';\ncommit;\n$/);
});

test('(7) plik wycofania odwraca wszystko i nie gubi treningów excused', () => {
  for (const f of ['plan_prosba_zloz', 'plan_prosba_wycofaj', 'plan_prosba_rozstrzygnij', 'plan_prosby_odswiez', 'plan__prosba_powiadom', 'plan__prosba_opis', 'plan__skrocenie', 'plan__prosby_wygas']) assert.match(WYC, new RegExp('drop function if exists public\\.' + f + '\\('), f);
  assert.match(WYC, /drop table if exists public\.plan_prosby;/);
  assert.match(WYC, /update public\.trainings set status = 'missed' where status = 'excused';\nalter table public\.trainings drop constraint if exists trainings_status_check;/, 'najpierw wiersze, potem ograniczenie');
  assert.match(WYC, /status in \('planned', 'done', 'missed'\)\);/);
  assert.match(WYC, /execute replace\(def, nowa, kotwica\)/);
  assert.match(WYC, /raise exception '20261274 WYCOFANIE: funkcje nie wróciły/);
});

test('(8) powiadomienia: dwa nowe typy w send-push i migracja nie wpisuje kwot, adresów ani UUID kont', () => {
  const PUSH = czytaj('supabase/functions/send-push/index.ts');
  assert.match(PUSH, /prosba_zmiany: \{ title: "Prośba o zmianę w planie", url: "\/trener\.html" \}/);
  assert.match(PUSH, /prosba_odpowiedz: \{ title: "Trener odpowiedział na prośbę", url: "\/zawodnik\.html" \}/);
  for (const t of [MIG, WYC, PROSBY]) { assert.doesNotMatch(t, /@[a-z0-9-]+\.[a-z]{2,}/i); assert.doesNotMatch(t, /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i); }
});

// ───────────────────────────── moduł (atrapa DOM) ─────────────────────────────
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; this.hidden = false; this.disabled = false; this.value = ''; this._t = ''; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.length ? this.childNodes.map((c) => c.textContent).join(' ') : this._t; }
  set textContent(v) { this.childNodes = []; this._t = v == null ? '' : String(v); }
  set innerHTML(v) { throw new Error('moduł nie używa innerHTML'); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  klik() { if (this.disabled) return false; (this._ls.click || []).forEach((f) => f({ target: this })); return true; }
  wpisz(v) { this.value = v; (this._ls.input || []).forEach((f) => f({ target: this })); }
}
const wsz = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wsz(c, w)); } return w; };
const zTekstem = (e, t) => wsz(e).filter((x) => x.childNodes.length === 0 && x._t === t || (x.childNodes.length === 0 && x._t.startsWith(t)));
const guzik = (e, t) => { const g = zTekstem(e, t).find((x) => x.tagName === 'BUTTON'); assert.ok(g, 'brak przycisku „' + t + '”'); return g; };

function strona(o = {}) {
  const body = new El('body'), head = new El('head'), wolania = [], komunikaty = [], zmiany = [], bol = [];
  const doc = { body, head, documentElement: head, createElement: (t) => new El(t), getElementById: (id) => wsz(body).concat(wsz(head)).find((x) => x.id === id) || null };
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(DZIS.getTime()); } static now() { return DZIS.getTime(); } };
  const win = {};
  const sb = {
    rpc: (nazwa, args) => { wolania.push([nazwa, goly(args)]); const r = o.rpc ? o.rpc(nazwa, args) : { ok: true }; return Promise.resolve(r && (r.error || r.data) ? r : { data: r, error: null }); },
    auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 't', user: { id: ATH } } } }) },
    from(t) { const l = { select() { return l; }, eq() { return l; }, order() { return l; }, limit() { return l; }, then(a, b) { return Promise.resolve(o.tabele ? o.tabele(t) : { data: [], error: null }).then(a, b); } }; return l; },
  };
  const ctx = { window: win, document: doc, Date: DataT, setTimeout, clearTimeout, AbortController: undefined };
  vm.runInNewContext(PLAN, ctx); vm.runInNewContext(PROSBY, ctx);
  const opcje = (dod) => Object.assign({ sb, z: '2026-12-16', coJestWDniu: () => [], poZmianie: () => zmiany.push(1), powiedz: (t) => komunikaty.push(t), zglosBol: () => bol.push(1) }, dod || {});
  const ark = () => body.childNodes.find((c) => c.id === 'bm-plan-ark') || null;
  return { R: win.BM_PROSBY, P: win.BM_PLAN, body, sb, opcje, wolania, komunikaty, zmiany, bol, ark };
}
const TR = { _id: ID, _coachId: 'c', type: 'Interwały', dist: 8, time: 50, status: 'planned' };
const wyslane = (s) => s.wolania.filter((x) => x[0] === 'plan_prosba_zloz');

test('(9) arkusz zawodnika: cztery opcje, nic nie wychodzi do bazy bez wyboru i przycisku', async () => {
  const s = strona(); await s.R.otworz(TR, s.opcje());
  const a = s.ark(); assert.ok(a);
  for (const t of ['Przesuń na inny dzień', 'Skróć', 'Zamień na spokojny bieg', 'Pomiń ten trening']) guzik(a, t);
  const wyslij = guzik(a, 'Wyślij prośbę'); assert.equal(wyslij.disabled, true, 'bez wyboru przycisk nieaktywny');
  assert.equal(wyslane(s).length, 0);
});

test('(10) przesunięcie: wybór dnia, wysłanie z dniem i komentarzem, komunikat i odświeżenie po sukcesie', async () => {
  const s = strona({ rpc: (n) => (n === 'plan_prosba_zloz' ? { ok: true, id: PID } : { ok: true }) }); await s.R.otworz(TR, s.opcje());
  const a = s.ark(); guzik(a, 'Przesuń na inny dzień').klik();
  const dni = wsz(a).filter((x) => x.className === 'pz-d'); assert.equal(dni.length, 7);
  assert.equal(dni.filter((x) => x.disabled).length, 1, 'wyłączony tylko dzień, w którym trening jest teraz (14.12 to dziś, nie przeszłość)');
  const sroda = dni.find((x) => x.childNodes[0].textContent.startsWith('czw.')); sroda.klik();
  wsz(a).find((x) => x.tagName === 'TEXTAREA').wpisz('  wolę czwartek  ');
  guzik(a, 'Wyślij prośbę').klik(); await plukanie();
  assert.deepEqual(wyslane(s)[0][1], { p_training: ID, p_rodzaj: 'przesun', p_parametry: { na: '2026-12-17' }, p_komentarz: 'wolę czwartek' });
  assert.deepEqual(s.komunikaty, ['Prośba wysłana do trenera.']); assert.equal(s.zmiany.length, 1); assert.equal(s.ark(), null, 'arkusz zamknięty');
});

test('(11) skrócenie: 25 i 50 % z wyliczonym wynikiem; za krótki trening wyłącza przycisk; zamiana na spokojny tylko dla mocnych', async () => {
  const s = strona(); await s.R.otworz(TR, s.opcje()); const a = s.ark();
  guzik(a, 'Skróć').klik(); guzik(a, 'O 25% → 6 km').klik(); guzik(a, 'Wyślij prośbę').klik(); await plukanie();
  assert.deepEqual(wyslane(s)[0][1].p_parametry, { procent: 25 });
  const k = strona(); await k.R.otworz({ _id: ID, type: 'Bieg spokojny', dist: 5, status: 'planned' }, k.opcje()); const b = k.ark();
  assert.equal(guzik(b, 'Zamień na spokojny bieg').disabled, true, 'spokojny nie zamienia się na spokojny');
  guzik(b, 'Skróć').klik(); assert.equal(guzik(b, 'O 50% (za krótki)').disabled, true);
  const mocny = strona(); await mocny.R.otworz({ _id: ID, type: 'Tempo', dist: 10, status: 'planned' }, mocny.opcje());
  assert.equal(guzik(mocny.ark(), 'Zamień na spokojny bieg').disabled, false);
  assert.deepEqual(goly([25, 50, 30].map((p) => s.R._skrocenie(12, 70, p))), [{ km: 9, min: 53 }, { km: 6, min: 35 }, null]);
  assert.equal(s.R._skrocenie(5, null, 50), null); assert.deepEqual(goly(s.R._skrocenie(null, 60, 50)), { km: null, min: 30 }); assert.equal(s.R._skrocenie(null, 30, 50), null);
});

test('(12) ból nie idzie prośbą: przy „Pomiń” i przy słowach o bólu jest podpowiedź z przyciskiem zgłoszenia bólu', async () => {
  const s = strona(); await s.R.otworz(TR, s.opcje()); const a = s.ark();
  assert.equal(wsz(a).find((x) => x.className === 'pr-bol').hidden, true, 'na starcie schowana');
  guzik(a, 'Pomiń ten trening').klik();
  assert.equal(wsz(a).find((x) => x.className === 'pr-bol').hidden, false);
  guzik(a, 'Zgłoś ból').klik(); assert.equal(s.bol.length, 1, 'przycisk woła zgłoszenie bólu'); assert.equal(s.ark(), null);
  const k = strona(); await k.R.otworz(TR, k.opcje()); const b = k.ark(); guzik(b, 'Zamień na spokojny bieg').klik();
  assert.equal(wsz(b).find((x) => x.className === 'pr-bol').hidden, true);
  wsz(b).find((x) => x.tagName === 'TEXTAREA').wpisz('boli mnie kolano');
  assert.equal(wsz(b).find((x) => x.className === 'pr-bol').hidden, false, 'słowo o bólu w komentarzu');
  for (const t of ['boli', 'Ból pięty', 'kontuzja', 'uraz', 'ścięgno', 'Achilles']) assert.ok(s.R._RE_BOL.test(t), t);
  for (const t of ['zmęczenie', 'praca', 'wyjazd']) assert.ok(!s.R._RE_BOL.test(t), t);
});

test('(13) odmowa bazy: komunikat po polsku, przycisk wraca; baza bez funkcji: bez wyjątku', async () => {
  const s = strona({ rpc: () => ({ ok: false, blokada: 'limit_otwartych' }) }); await s.R.otworz(TR, s.opcje()); const a = s.ark();
  guzik(a, 'Pomiń ten trening').klik(); guzik(a, 'Wyślij prośbę').klik(); await plukanie();
  assert.ok(wsz(a).some((x) => x._t === 'Masz już 5 próśb czekających na trenera.')); assert.ok(s.ark(), 'arkusz zostaje przy odmowie'); assert.equal(s.zmiany.length, 0);
  const b = strona({ rpc: () => ({ error: { code: 'PGRST202', message: 'x' } }) }); await b.R.otworz(TR, b.opcje()); const c = b.ark();
  guzik(c, 'Pomiń ten trening').klik(); guzik(c, 'Wyślij prośbę').klik(); await plukanie();
  assert.ok(wsz(c).some((x) => x._t === 'Nie udało się wysłać. Spróbuj ponownie.'));
});

test('(14) status prośby: czeka = „Wycofaj”, rozstrzygnięta = odpowiedź trenera i można prosić ponownie; plakietka na karcie', async () => {
  const czeka = { id: PID, training_id: ID, rodzaj: 'pomin', parametry: {}, trening: { type: 'Interwały', date: '2026-12-16' }, status: 'czeka' };
  const s = strona({ rpc: () => ({ ok: true }) }); await s.R.otworz(TR, s.opcje({ prosba: czeka })); const a = s.ark();
  assert.ok(wsz(a).some((x) => x._t === 'Czeka na trenera')); assert.equal(zTekstem(a, 'Wyślij prośbę').length, 0, 'nie składa drugiej, gdy jedna czeka');
  guzik(a, 'Wycofaj prośbę').klik(); await plukanie();
  assert.deepEqual(s.wolania.filter((x) => x[0] === 'plan_prosba_wycofaj')[0][1], { p_id: PID }); assert.deepEqual(s.komunikaty, ['Prośba wycofana.']);
  const odrz = Object.assign({}, czeka, { status: 'odrzucona', odpowiedz: 'Zostaje, to kluczowy trening' });
  const k = strona(); await k.R.otworz(TR, k.opcje({ prosba: odrz })); const b = k.ark();
  assert.ok(wsz(b).some((x) => x._t === 'Odrzucona')); assert.ok(wsz(b).some((x) => x._t === 'Trener: Zostaje, to kluczowy trening')); guzik(b, 'Wyślij prośbę');
  assert.equal(k.R.plakietka(czeka), 'Prośba wysłana'); assert.equal(k.R.plakietka(odrz), 'Prośba odrzucona'); assert.equal(k.R.plakietka(Object.assign({}, czeka, { status: 'wygasla' })), ''); assert.equal(k.R.plakietka(null), '');
});

test('(15) wczytanie próśb: odświeżenie wygasania, potem odczyt; błąd i brak tabeli = pusta lista; mapa po treningu bierze najnowszą', async () => {
  const wiersze = [{ id: 'n', training_id: ID, status: 'czeka' }, { id: 's', training_id: ID, status: 'odrzucona' }, { id: 'i', training_id: 'inny', status: 'czeka' }];
  const s = strona({ tabele: () => ({ data: wiersze, error: null }) }); const l = await s.R.wczytaj(s.sb, ATH);
  assert.equal(s.wolania[0][0], 'plan_prosby_odswiez'); assert.equal(l.length, 3);
  assert.equal(s.R.poTreningu(l)[ID].id, 'n'); assert.equal(Object.keys(s.R.poTreningu(l)).length, 2);
  const b = strona({ tabele: () => ({ data: null, error: { code: '42P01' } }) }); assert.deepEqual(goly(await b.R.wczytaj(b.sb, ATH)), []);
  assert.deepEqual(goly(await b.R.wczytaj(b.sb, 'zly')), []);
});

const PROSBA_T = (dod) => Object.assign({ id: PID, athlete_id: ATH, training_id: ID, rodzaj: 'przesun', parametry: { na: '2026-12-17' }, trening: { type: 'Interwały', date: '2026-12-16' }, komentarz: '<img src=x onerror=alert(1)>', status: 'czeka', utworzono: '2026-12-14T08:00:00Z' }, dod || {});

test('(16) panel trenera: opis prośby i komentarz jako zwykły tekst, podgląd z bazy, ostrzeżenie wymaga drugiego dotknięcia przed zapisem', async () => {
  const s = strona({ tabele: () => ({ data: [PROSBA_T()], error: null }), rpc: (n, a) => {
    if (n !== 'plan_prosba_rozstrzygnij') return { ok: true };
    if (a.p_decyzja === 'podglad') return { ok: true, ostrzezenia: ['akcent_obok'], potwierdz: true };
    return a.p_potwierdzam ? { ok: true, status: 'zaakceptowana', zmiana: 'z' } : { ok: false, wymaga_potwierdzenia: true };
  } });
  const k = new El('div'); const ile = await s.R.panelTrenera(k, { sb: s.sb, athleteId: ATH, poZmianie: () => s.zmiany.push(1), powiedz: (t) => s.komunikaty.push(t) }); await plukanie();
  assert.equal(ile, 1); assert.equal(k.hidden, false);
  const tekst = k.textContent; assert.match(tekst, /Przesuń „Interwały” z śr\. 16\.12 na czw\. 17\.12/); assert.match(tekst, /Zawodnik: <img src=x onerror=alert\(1\)>/);
  assert.match(tekst, /Uwaga: Dwa mocne treningi dzień po dniu\./);
  const ak = guzik(k, 'Akceptuj'); ak.klik(); await plukanie();
  assert.equal(s.wolania.filter((x) => x[1].p_decyzja === 'akceptuj').length, 0, 'pierwsze dotknięcie przy ostrzeżeniu niczego nie zapisuje');
  assert.equal(ak.textContent, 'Potwierdź akceptację mimo ostrzeżenia');
  wsz(k).find((x) => x.tagName === 'TEXTAREA').value = ' dobra ';
  ak.klik(); await plukanie();
  const zap = s.wolania.filter((x) => x[1].p_decyzja === 'akceptuj'); assert.equal(zap.length, 1);
  assert.deepEqual(zap[0][1], { p_id: PID, p_decyzja: 'akceptuj', p_odpowiedz: 'dobra', p_potwierdzam: true });
  assert.deepEqual(s.komunikaty, ['Zaakceptowane. Plan zmieniony.']); assert.equal(s.zmiany.length, 1);
});

test('(17) panel trenera: bez ostrzeżeń akceptacja jednym dotknięciem, odrzucenie z odpowiedzią, nieaktualna wyłącza Akceptuj, pusto = schowany', async () => {
  const rp = (n, a) => (n === 'plan_prosba_rozstrzygnij' ? (a.p_decyzja === 'podglad' ? { ok: true, ostrzezenia: [], potwierdz: false } : { ok: true, status: 'x' }) : { ok: true });
  const s = strona({ tabele: () => ({ data: [PROSBA_T({ rodzaj: 'pomin', parametry: {}, komentarz: null })], error: null }), rpc: rp });
  const k = new El('div'); await s.R.panelTrenera(k, { sb: s.sb, athleteId: ATH, powiedz: (t) => s.komunikaty.push(t) }); await plukanie();
  guzik(k, 'Odrzuć').klik(); await plukanie();
  assert.deepEqual(s.wolania.filter((x) => x[1].p_decyzja === 'odrzuc')[0][1], { p_id: PID, p_decyzja: 'odrzuc', p_odpowiedz: null, p_potwierdzam: false });
  const t2 = strona({ tabele: () => ({ data: [PROSBA_T()], error: null }), rpc: rp }); const k2 = new El('div'); await t2.R.panelTrenera(k2, { sb: t2.sb, athleteId: ATH, powiedz() {} }); await plukanie();
  guzik(k2, 'Akceptuj').klik(); await plukanie(); assert.equal(t2.wolania.filter((x) => x[1].p_decyzja === 'akceptuj').length, 1, 'bez ostrzeżeń jedno dotknięcie');
  const n = strona({ tabele: () => ({ data: [PROSBA_T()], error: null }), rpc: (nz, a) => (a && a.p_decyzja === 'podglad' ? { ok: false, blokada: 'nieaktualna', status: 'nieaktualna' } : { ok: true }) });
  const k3 = new El('div'); await n.R.panelTrenera(k3, { sb: n.sb, athleteId: ATH, powiedz() {} }); await plukanie();
  assert.equal(guzik(k3, 'Akceptuj').disabled, true); assert.match(k3.textContent, /prośba jest nieaktualna/i);
  const p = strona({ tabele: () => ({ data: [], error: null }) }); const k4 = new El('div'); k4.hidden = false; assert.equal(await p.R.panelTrenera(k4, { sb: p.sb, athleteId: ATH }), 0); assert.equal(k4.hidden, true);
  const st = strona({ tabele: () => ({ data: [PROSBA_T({ status: 'wygasla' }), PROSBA_T({ id: 'x', status: 'zaakceptowana', rozstrzygnieto_at: '2020-01-01T00:00:00Z' })], error: null }) });
  const k5 = new El('div'); assert.equal(await st.R.panelTrenera(k5, { sb: st.sb, athleteId: ATH }), 0); assert.equal(k5.hidden, true, 'wygasłe i stare rozstrzygnięte się nie pokazują');
});

test('(18) moduł nie używa innerHTML ani eval; teksty blokad są po polsku i dla każdego kodu z bazy', () => {
  assert.doesNotMatch(PROSBY, /innerHTML|insertAdjacentHTML|eval\(|new Function/);
  const BLOK = Object.keys(vm.runInNewContext('(' + PLAN.match(/var BLOKADY = (\{[^]*?\n  \});/)[1] + ')'));
  for (const k of ['trenerski_prosba', 'bez_trenera', 'nie_trenerski', 'odpoczynek', 'start', 'za_krotki', 'juz_spokojny', 'juz_jest', 'limit_otwartych', 'limit_dobowy', 'parametry', 'rodzaj', 'rozstrzygnieta', 'nieaktualna']) assert.ok(BLOK.includes(k), k);
  const kody = [...MIG.matchAll(/'blokada', '([a-z_]+)'/g)].map((m) => m[1]).filter((k) => !['brak', 'nie_zaplanowany', 'przeszly'].includes(k));
  for (const k of new Set(kody)) assert.ok(BLOK.includes(k) || ['inny_tydzien', 'ten_sam_dzien', 'cel_przeszly', 'dzien_startu', 'zmieniony', 'wartosc', 'pole', 'zrodlo'].includes(k), 'kod blokady bez tekstu: ' + k);
});

// ───────────────────────────── wpięcie w strony ─────────────────────────────
test('(19) kalendarz: skrypt, przycisk „Poproś o zmianę” przy treningu trenera od dziś, „Nie zrobię” tylko wstecz, status excused, panel trenera, precache', () => {
  assert.match(KAL, /<script src="js\/plan-prosby\.mjs"><\/script>/);
  assert.ok(KAL.indexOf('js/plan-zmiany.mjs') < KAL.indexOf('js/plan-prosby.mjs'), 'moduł prośby po module zmian');
  assert.match(KAL, /ds >= dateStr\(new Date\(\)\) && window\.BM_PROSBY\n\s+\? '<button class="card-delete card-odpusc" onclick="prosbaZmiany\(event,\\'' \+ ds/);
  assert.match(KAL, /aria-label="Nie zrobię tego treningu">Nie zrobię<\/button>'\) : ''\)/);
  assert.match(KAL, /if \(ds >= dateStr\(new Date\(\)\) && window\.BM_PROSBY\) \{ prosbaZmiany\(null, ds, idx\); return; \}/);
  assert.match(KAL, /t\.status==='excused'\?'excused'/); assert.match(KAL, /Odpuszczony za zgodą trenera/);
  assert.match(KAL, /\.training-card\.excused\{/); assert.match(KAL, /\.card-status\.excused\{/);
  assert.match(KAL, /\$\{t\.status!=='done'&&t\.status!=='excused'&&t\.type!=='Odpoczynek'\?`<button class="card-approve"/, 'pominięty za zgodą nie ma „Zatwierdź”');
  assert.match(KAL, /t\.status!=='excused' && t\.type!=='Odpoczynek' && _mozeNieZrobil\(ds\)/);
  assert.match(KAL, /<div id="plan-prosby" hidden><\/div>\n<div id="plan-historia" hidden><\/div>/);
  assert.match(KAL, /_planProsby\(id, rola\);\n\s+const p = BM_PLAN\.historia\(/);
  assert.match(KAL, /BM_PROSBY\.panelTrenera\(k, \{ sb: sb, athleteId: id,/);
  assert.match(KAL, /window\.BOL\.zglos\(_planMojeKonto,/);
  assert.match(SW, /'\/js\/plan-prosby\.mjs',/);
});

test('(20) panel trenera: znacznik „prośba o zmianę” na karcie zawodnika, toast co minutę z tego samego zegara co ból, bez wygasłych', () => {
  assert.match(TRENER, /from\('plan_prosby'\)\.select\('id,athlete_id,trening,utworzono'\)\.in\('athlete_id', _allIds\)\.eq\('status', 'czeka'\)/);
  assert.match(TRENER, /prosbyPlanu: _prosbyByAth\[a\.id\] \|\| 0/);
  assert.match(TRENER, /data-badge="prosby"[^]*?kalendarz\.html\?role=coach&athlete='\+encodeURIComponent\(this\.dataset\.athleteId\)\+'#plan-prosby'/);
  assert.match(TRENER, /async function sprawdzNoweProsby\(athleteIds\)/);
  assert.match(TRENER, /prosi o zmianę w planie/);
  assert.match(TRENER, /await sprawdzNowyBol\(athleteIds\);\n\s+await sprawdzNoweProsby\(athleteIds\);/);
  assert.equal((TRENER.match(/String\(\(r\.trening && r\.trening\.date\) \|\| ''\) < _dzisP/g) || []).length, 1, 'znacznik pomija prośby na minione dni');
  assert.match(TRENER, /excused: 'opuszczony za zgodą trenera'/);
});

// ───────────────────────────── status excused w miejscach, które liczą statusy ─────────────────────────────
test('(21) excused nie jest niewykonanym: domykanie logiem (3 kopie), Forma, Dziś, tydzień, badge trenera, jedzenie, brief, raport, generator, poranny brief', async () => {
  const SB = czytaj('sb.js');
  assert.match(SB, /filter\(r => r && r\.status !== 'missed' && r\.status !== 'excused'\)/, 'sb.js: kandydat do domknięcia');
  assert.match(czytaj('supabase/functions/_shared/domknij-plan.mjs'), /filter\(\(r\) => r && r\.status !== 'missed' && r\.status !== 'excused'\)/, 'kopia dla Edge Functions');
  const dom = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/domknij-plan.mjs')).href);
  assert.equal(dom.wybierzPlanDoDomkniecia([{ id: 'a', type: 'Spokojny', status: 'excused' }], 'Spokojny'), null);
  assert.equal(dom.wybierzPlanDoDomkniecia([{ id: 'a', type: 'Spokojny', status: 'excused' }, { id: 'b', type: 'Tempo', status: 'planned' }], 'Rower').id, 'b');
  assert.match(SB, /if \(t\.status === 'excused'\) return;   \/\* odpuszczony za zgodą trenera: nie wchodzi do prognozy obciążenia/);
  assert.match(czytaj('js/dzis-nowy.mjs'), /return t && t\.status !== "excused" && WOLNE\.indexOf/);
  const ZAW = czytaj('zawodnik.html');
  assert.match(ZAW, /filter\(t => t\.type !== 'Odpoczynek' && t\.status !== 'excused'\)\.length/, 'pierścień tygodnia: nie liczy odpuszczonych za zgodą');
  assert.match(ZAW, /t\.status === 'done' \|\| t\.status === 'excused'\) \{ btn\.style\.display = 'none'/, '„Wczoraj nie zrobiłem” nie wraca do rozliczonego');
  assert.match(TRENER, /\.neq\('type', 'Odpoczynek'\)\.neq\('status', 'done'\)\.neq\('status', 'excused'\)/, 'badge „brak treningu” trenera');
  const P = czytaj('js/jedzenie-paliwo.mjs');
  assert.equal((P.match(/w\.status !== "missed" && w\.status !== "excused"/g) || []).length, 2);
  assert.match(czytaj('supabase/functions/generate-coach-brief/index.ts'), /const plans7Total = aPlans\.filter\(\(p: any\) => p\.status !== "excused"\)\.length;/);
  assert.match(czytaj('supabase/functions/generate-athlete-report/index.ts'), /\.or\("status\.is\.null,status\.neq\.excused"\)/);
  const G = czytaj('supabase/functions/generate-training-plan/index.ts');
  assert.match(G, /t\.date >= last28dStr && t\.status !== 'excused'/); assert.match(G, /t\.status === "excused" \? "➖"/);
  assert.match(czytaj('supabase/functions/morning-brief-cron/index.ts'), /\.eq\("date", dzisStr\)\.or\("status\.is\.null,status\.neq\.excused"\)/);
});

test('(22) bramka reguł domykania zna excused na próbkach (obie kopie dają ten sam wynik)', () => {
  const B = czytaj('tools/bramka-reguly.js');
  assert.match(B, /\['excused nie jest kandydatem',/); assert.match(B, /\['excused \+ planned → ten planned',/);
});

test('(23) tydzień zawodnika (Kalendarz B): wiersz mówi „za zgodą trenera” zamiast „niezrobione”, a przy prośbie jej status; przycisk ekranu dnia od dziś to „Zmień plan”', () => {
  const w = KAL.slice(KAL.indexOf('function _kalBWiersz('), KAL.indexOf('KALENDARZ B · LINIA TRASY'));
  assert.match(w, /var odp = main\.status === 'excused', pk = odp \? '' : \(typeof window !== 'undefined' && window\.BM_PROSBY && window\._prosbyKal && window\._prosbyKal\[main\._id\] \? BM_PROSBY\.plakietka\(window\._prosbyKal\[main\._id\]\)\.toLowerCase\(\) : ''\);/);
  assert.match(w, /\(odp \? '' : isToday \? 'dziś · ' : ds < today \? 'niezrobione · ' : ''\) \+ \(odp \? 'za zgodą trenera' : pk \|\| _kalBZrodlo\(main\)\)/);
  assert.match(w, /\(!odp && !pk && main\.pace \? ' · ' \+ _mPace\(main\.pace\) : ''\)/);
  assert.match(KAL, /_dsEtykieta = \(_dsNieZrobie && ds >= dateStr\(new Date\(\)\) && window\.BM_PROSBY\) \? 'Zmień plan' : 'Nie zrobię'/);
});
