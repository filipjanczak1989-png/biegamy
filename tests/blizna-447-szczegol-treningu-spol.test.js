// Blizna #447 (1.12.2026) — szczegół treningu i Społeczność: rzeczy, które ludzie widzieli i które myliły.
//
//   a) „Wstecz” wyrzucało ze strony. Arkusz treningu, ekran dnia i powiększony wykres to warstwy na tej samej stronie; systemowe „wstecz” ma zamykać
//      wierzchnią warstwę (window.bmWarstwa), a strona pod spodem zostaje w tym samym miejscu przewijania.
//   b) Wykres 180 px był za mały: dotknięcie otwiera go na pełny ekran, z „Zamknij” 44 px.
//   c) Tabela kilometrów pokazywała samo podejście („+X m”), a niżej stało „Spadek −7 m” obok min/max wysokości. Teraz „+X / −Y m” na kilometr
//      i „W górę” / „W dół” w podsumowaniu.
//   d) Sekcja trasy (T4a): tylko gdy kształt jest zapisany i wolno go czytać; żadnej pustej ramki.
//   e) Karta w Społeczności: osoba → profil, reszta karty treningu → szczegół. Cudzy trening pokazuje tylko to, co publiczne; funkcja Edge oddaje
//      obcemu odpowiedź bez kadencji, kroku, oddechu i temperatury (tętno tylko przy hr_public). Baza: tools/szczegol-obcy-test.sh.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const WSPOLNY = czytaj('s' + 'b.js'), MODUL = czytaj('js/spolecznosc-nowa.mjs'), EF = czytaj('supabase/functions/intervals-activity-detail/index.ts');
const PROFIL = czytaj('profil.html'), KAL = czytaj('kalendarz.html');
const wytnij = (od, doT) => { const a = WSPOLNY.indexOf(od), b = WSPOLNY.indexOf(doT, a); assert.ok(a >= 0 && b > a, 'blok: ' + od); return WSPOLNY.slice(a, b); };
const WARSTWA = wytnij('window.bmWarstwa = (function () {', '// ═══ intervals.icu drill-down'), ICU = wytnij('let _icuChart = null', '// Soft confirm 2-przyciskowy');
const goly = (x) => JSON.parse(JSON.stringify(x));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };

class Wezel { constructor() { this.parentNode = null; } }
class Kom extends Wezel { constructor(t) { super(); this.nodeType = 8; this.data = t; } }
class El extends Wezel {
  constructor(tag) { super(); this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.dataset = {}; this.className = ''; this.id = ''; this._ls = {}; this._html = ''; this.textContent = ''; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  insertBefore(c, przed) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.childNodes.indexOf(przed); this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  set innerHTML(v) { this._html = String(v); this.childNodes = []; } get innerHTML() { return this._html; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  focus() { this._fokus = (this._fokus || 0) + 1; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };

/** Strona: wspólny plik (warstwy + szczegół z zegarka) w atrapie przeglądarki. historia = lista wpisów pushState; wstecz() = systemowe „wstecz”. */
function strona(opcje = {}) {
  const body = new El('body'), historia = [], sluchacze = [], zapytania = [], tosty = [];
  const zaslepki = {};
  const doc = { body, createElement: (t) => new El(t), createComment: (t) => new Kom(t),
    getElementById(id) { const z = wszystkie(body).find((x) => x.id === id); if (z) return z; if (opcje.zaslepki && opcje.zaslepki.includes(id)) return (zaslepki[id] = zaslepki[id] || Object.assign(new El('div'), { id })); return null; } };
  const ctx = vm.createContext({ console, setTimeout, Promise });
  ctx.window = ctx; ctx.document = doc;
  ctx.addEventListener = (t, f) => { if (t === 'popstate') sluchacze.push(f); };
  ctx.history = { pushState(s) { if (opcje.bezHistorii) throw new Error('brak'); historia.push(goly(s)); }, back() { ctx._cofniec = (ctx._cofniec || 0) + 1; Promise.resolve().then(wstecz); } };
  const wstecz = () => { historia.pop(); const stan = historia.length ? historia[historia.length - 1] : null; sluchacze.forEach((f) => f({ state: stan })); };
  ctx.escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ctx.isRunType = () => true; ctx.kadencjaSpm = (v) => v; ctx.toast = (t) => tosty.push(t);
  ctx.sb = { from(t) { const q = { t, filtry: [] }; const l = { select(k) { q.select = k; return l; }, eq(k, v) { q.filtry.push([k, v]); return l; },
    maybeSingle() { zapytania.push(q); return Promise.resolve().then(() => (opcje.baza ? opcje.baza(q) : { data: null, error: null })); } }; return l; } };
  vm.runInContext(WARSTWA.replace(/^\s*window\.bmWarstwa/, 'window.bmWarstwa') + '\n' + ICU, ctx);
  return { ctx, body, doc, historia, wstecz, zapytania, tosty, zaslepki };
}
const LOG = '11111111-2222-4333-8444-555555555555';

test('(1) odcinki co kilometr: podejście i zejście osobno, obie liczby nieujemne; bez wysokości null; suma odcinków = cała trasa', async () => {
  const { splityKm } = await mjs('supabase/functions/_shared/szczegol-treningu.mjs');
  const dist = [], time = [], alt = [];
  for (let i = 0; i <= 250; i++) { dist.push(i * 10); time.push(i * 3); alt.push(100 + (i < 100 ? i * 0.2 : 20 - (i - 100) * 0.1)); }
  const s = splityKm(time, dist, null, alt);
  assert.deepEqual(s.map((x) => [x.km, x.pace_s, x.elev_gain_m, x.elev_loss_m, !!x.partial]), [[1, 300, 20, 0, false], [2, 300, 0, 10, false], [2.5, 300, 0, 5, true]]);
  const fala = dist.map((_, i) => 50 + (i % 20 < 10 ? i % 20 : 20 - (i % 20)));   // 10 m w górę, 10 m w dół co 200 m
  const f = splityKm(time, dist, null, fala);
  assert.deepEqual(f.slice(0, 2).map((x) => [x.elev_gain_m, x.elev_loss_m]), [[50, 50], [50, 50]], 'pagórki: podejście i zejście się nie znoszą');
  for (const x of f) assert.ok(x.elev_gain_m >= 0 && x.elev_loss_m >= 0);
  assert.deepEqual(splityKm(time, dist, null, null).map((x) => [x.elev_gain_m, x.elev_loss_m]), [[null, null], [null, null], [null, null]]);
  assert.deepEqual(splityKm(time, dist, null, alt.map(() => null))[0].elev_loss_m, null, 'strumień z samych pustych = brak wysokości');
  const zDziura = alt.slice(); zDziura[50] = null; zDziura[51] = null;
  assert.deepEqual(splityKm(time, dist, null, zDziura).map((x) => [x.elev_gain_m, x.elev_loss_m]), [[20, 0], [0, 10], [0, 5]], 'dziura w strumieniu nie gubi różnicy');
  const hr = dist.map(() => 150);
  assert.equal(splityKm(time, dist, hr, alt)[0].hr_avg, 150); assert.deepEqual(splityKm([], [], null, null), []);
});

test('(2) obcy widz: bez kadencji, kroku, oddechu, temperatury i tętna; z hr_public zostaje samo tętno; zapis nietknięty', async () => {
  const { dlaObcego, bezZejsc } = await mjs('supabase/functions/_shared/szczegol-treningu.mjs');
  const p = { ok: true, v: 3, has_hr: true, distance_km: 8, series: { dist_km: [1], pace_s: [300], hr: [150], alt_m: [100], cad: [86], resp: [30], temp: [12] },
    splits: [{ km: 1, pace_s: 300, hr_avg: 150, elev_gain_m: 5, elev_loss_m: 2 }], hr_zones: { time_s: [1] },
    stats: { gap_pace_s: 290, avg_cadence: 86, avg_stride_m: 1.1, elev_gain_m: 5, elev_loss_m: 2, min_alt_m: 90, max_alt_m: 110, avg_temp_c: 12, max_temp_c: 14, max_hr: 180, load: 60, intensity: 80 } };
  const kopia = goly(p), o = dlaObcego(p);
  assert.deepEqual(p, kopia, 'oryginał (zapis w bazie) bez zmian');
  assert.deepEqual(o.series, { dist_km: [1], pace_s: [300], hr: null, alt_m: [100], cad: null, resp: null, temp: null });
  assert.deepEqual(o.splits, [{ km: 1, pace_s: 300, hr_avg: null, elev_gain_m: 5, elev_loss_m: 2 }]);
  assert.deepEqual(o.stats, { gap_pace_s: 290, avg_cadence: null, avg_stride_m: null, elev_gain_m: 5, elev_loss_m: 2, min_alt_m: 90, max_alt_m: 110, avg_temp_c: null, max_temp_c: null, max_hr: null, load: null, intensity: null });
  assert.equal(o.has_hr, false); assert.equal(o.hr_zones, null); assert.equal(o.publiczny, true); assert.equal(o.distance_km, 8);
  const t = dlaObcego(p, true);
  assert.deepEqual([t.series.hr, t.series.cad, t.series.resp, t.series.temp, t.has_hr, t.splits[0].hr_avg, t.stats.max_hr, t.stats.avg_cadence, t.stats.avg_stride_m], [[150], null, null, null, true, 150, 180, null, null]);
  for (const nie of ['tak', 1, {}, null, undefined]) assert.equal(dlaObcego(p, nie).has_hr, false, 'tętno tylko przy dokładnym true');
  assert.equal(dlaObcego(null), null); assert.deepEqual(dlaObcego({ ok: false }), { ok: false, publiczny: true, has_hr: false, hr_zones: null });
  assert.equal(bezZejsc({ splits: [{ km: 1, elev_gain_m: 3 }] }), true); assert.equal(bezZejsc({ splits: [{ km: 1, elev_gain_m: 3, elev_loss_m: 0 }] }), false);
  assert.equal(bezZejsc({ splits: [] }), false); assert.equal(bezZejsc(null), false);
});

test('(3) funkcja Edge: każda odpowiedź z danymi idzie przez okrojenie dla obcego; uzupełnienie zejść nie wywołuje intervals cudzym tokenem', async () => {
  assert.match(EF, /import \{ splityKm, bezZejsc, dlaObcego, sladMapy \} from '\.\.\/_shared\/szczegol-treningu\.mjs';/);
  assert.match(EF, /const swoj = isOwner \|\| isCoach;\n\s*const wyjscie = \(p: any\) => \(swoj \? p : dlaObcego\(p, !!ath\.hr_public\)\);/);
  assert.equal(EF.split('return J(200, wyjscie(').length - 1, 3, 'trzy odpowiedzi z danymi: zapis, ostrzeżenie zapisu, świeże');
  /* 627a: 429 z intervals.icu (warunki API: bez ponowień) kończy się odpowiedzią bladPrzerwy z _shared/intervals-zapytanie.mjs. To sam błąd
     z czasem czekania, bez danych treningu, więc nie idzie przez okrojenie: dopuszczony dokładnie jeden taki return, a kształt odpowiedzi
     sprawdzany wprost na module (każde dodatkowe pole wywraca test). */
  for (const m of EF.matchAll(/return J\(200,\s*([^)]*)\)/g)) assert.ok(/^wyjscie\(|^\{ok:false|^bladPrzerwy\(/.test(m[1].trim()), 'odpowiedź 200 obok okrojenia: ' + m[0]);
  assert.equal((EF.match(/return J\(200,\s*bladPrzerwy\(/g) || []).length, 1, 'jedna odpowiedź na 429');
  assert.match(EF, /import \{ ICU_API, naglowekIntervals, zapytajIntervals, oznaczMartwyToken, bladPrzerwy \} from '\.\.\/_shared\/intervals-zapytanie\.mjs';/);
  const { bladPrzerwy } = await mjs('supabase/functions/_shared/intervals-zapytanie.mjs');
  for (const s of [undefined, null, 0, 1, 900, 86400]) assert.deepEqual(bladPrzerwy(s), { ok: false, error: 'intervals_429', czekaj_s: s || 900 }, 'odpowiedź na 429 bez danych: ' + s);
  assert.doesNotMatch(EF, /stripHr|canSeeHr|computeSplits/);
  assert.match(EF, /const refreshOk = refresh && \(isOwner \|\| isCoach\);/, 'odświeżenie z intervals (cudzy token) tylko dla właściciela i jego trenera');
  assert.match(EF, /const doUzupelnienia = swoj && bezZejsc\(cached\?\.raw_data\);/);
  assert.match(EF, /const splits=splityKm\(time, dist, has_hr\?hrS:null, altS\);/);
  assert.match(EF, /if\(!ath \|\| \(!isOwner && !isCoach && !ath\.is_public\)\) return J\(403/, 'profil prywatny dalej zamknięty');
  /* 627b (decyzja Filipa 18.12): obcy widz dostaje wyłącznie zapis z bazy. Bez zapisu w bieżącej wersji: odpowiedź bez danych, zanim funkcja
     przeczyta poświadczenia właściciela i zapyta intervals.icu. Gałąź mapy zamyka obcemu drogę pierwszą linią (blizna-465). Poza nią każde
     czytanie poświadczeń, każdy nagłówek i każde zapytanie do intervals stoi za wyjściem obcego. Zachowanie: blizna-627b-obcy-tylko-zapis. */
  const OBCY = "if(!swoj) return J(200,{ok:false,error:'brak_zapisu'});";
  assert.equal(EF.split(OBCY).length - 1, 1, 'jedno wyjście obcego bez zapisu');
  const iObcy = EF.indexOf(OBCY), iZapis = EF.indexOf('return J(200, wyjscie(out));'), iMapa = EF.indexOf('if (body.mapa === true) {'), iCache = EF.indexOf("const { data: cached }=await svc.from('intervals_activities')");
  assert.ok(iMapa > 0 && iMapa < iCache && iCache < iZapis && iZapis < iObcy, 'kolejność: mapa, odczyt zapisu, zwrot zapisu, wyjście obcego');
  assert.match(EF.slice(iMapa), /^if \(body\.mapa === true\) \{\n\s*if \(!swoj\) return JBezZapisu\(403,\{ok:false,error:'forbidden'\}\);\n/, 'mapa: obcy odpada pierwszą linią');
  assert.doesNotMatch(EF.slice(0, iMapa) + EF.slice(iCache, iObcy), /intervals_credentials|naglowekIntervals\(|zapytajIntervals\(|oznaczMartwyToken\(/, 'przed wyjściem obcego (poza mapą) bez poświadczeń i bez intervals');
  assert.match(EF.slice(iObcy), /^if\(!swoj\) return J\(200,\{ok:false,error:'brak_zapisu'\}\);\n\n\s*const \{ data: cred \}=await svc\.from\('intervals_credentials'\)/, 'zaraz za wyjściem obcego dopiero poświadczenia');
});

test('(4) warstwy: „wstecz” zamyka wierzchnią warstwę; zamknięcie ręczne idzie przez historię; bez historii też działa', async () => {
  const s = strona(), W = s.ctx.bmWarstwa, zamkniete = [];
  const z1 = W.otworz(() => zamkniete.push('arkusz')); W.otworz(() => zamkniete.push('wykres'));
  assert.deepEqual(s.historia, [{ bmWarstwa: 1 }, { bmWarstwa: 2 }]); assert.equal(W.ile(), 2);
  s.wstecz(); assert.deepEqual(zamkniete, ['wykres'], 'pierwsze „wstecz”: tylko wykres'); assert.equal(W.ile(), 1);
  z1(); assert.deepEqual(zamkniete, ['wykres'], 'ręcznie: najpierw cofnięcie historii'); assert.equal(s.ctx._cofniec, 1);
  await plukanie(); assert.deepEqual(zamkniete, ['wykres', 'arkusz']); assert.equal(W.ile(), 0); assert.deepEqual(s.historia, []);
  z1(); await plukanie(); assert.equal(s.ctx._cofniec, 1, 'drugie zamknięcie tej samej warstwy nic nie robi');
  s.wstecz(); assert.equal(zamkniete.length, 2, '„wstecz” bez warstw nic nie zamyka');
  const a = W.otworz(() => zamkniete.push('a')); W.otworz(() => zamkniete.push('b'));
  a(); assert.deepEqual(zamkniete.slice(2), ['a'], 'warstwa spod spodu zamyka się od razu, wierzchnia zostaje'); assert.equal(W.ile(), 1);
  const b = strona({ bezHistorii: true }), zb = [];
  const r = b.ctx.bmWarstwa.otworz(() => zb.push(1)); r(); assert.deepEqual(zb, [1], 'gdy pushState się nie uda, zamknięcie działa wprost');
  assert.equal(typeof s.ctx.bmWarstwa.otworz(null), 'function');
});

function zWykresem(s) {
  const karta = new El('div'); karta.id = 'ds-icu-card'; const tabs = new El('div'); tabs.id = 'ds-icu-tabs'; const wrap = new El('div'); wrap.id = 'ds-icu-chart-wrap';
  wrap.style.height = '180px'; wrap.style.marginBottom = '12px'; const po = new El('div'); po.id = 'ds-icu-splits';
  karta.appendChild(tabs); karta.appendChild(wrap); karta.appendChild(po); s.body.appendChild(karta);
  vm.runInContext('var _zmiany = 0; _icuChart = { resize() { _zmiany++; }, destroy() {} };', s.ctx);
  return { karta, tabs, wrap, po };
}

test('(5) wykres na pełny ekran: dotknięcie przenosi wykres i metryki do warstwy; „Zamknij” 44 px i „wstecz” oddają je na miejsce', async () => {
  const s = strona(), e = zWykresem(s);
  s.ctx._icuUzbrojPowiekszenie(e.wrap);
  const pow = e.wrap.childNodes.find((c) => c.id === 'ds-icu-pow');
  assert.ok(pow); assert.equal(pow.getAttribute('aria-label'), 'Powiększ wykres na pełny ekran'); assert.match(pow.style.cssText, /width:44px;height:44px/);
  assert.equal(typeof e.wrap.onclick, 'function');
  e.wrap.onclick();
  const ov = s.body.childNodes.find((c) => c.id === 'ds-icu-pelny');
  assert.ok(ov, 'warstwa na ekranie'); assert.equal(ov.getAttribute('role'), 'dialog'); assert.match(ov.style.cssText, /position:fixed;inset:0;z-index:10050/);
  assert.equal(e.wrap.parentNode, ov); assert.equal(e.tabs.parentNode.parentNode.parentNode, ov, 'przełącznik metryk też w warstwie');
  assert.deepEqual([e.wrap.style.height, e.wrap.style.flex, e.wrap.style.minHeight], ['auto', '1 1 auto', '0']); assert.equal(pow.style.display, 'none');
  assert.deepEqual(e.karta.childNodes.map((c) => c.nodeType), [8, 8, 1], 'w karcie zostały znaczniki miejsca');
  assert.deepEqual(s.historia, [{ bmWarstwa: 1 }]); assert.equal(vm.runInContext('_zmiany', s.ctx), 1);
  const zam = wszystkie(ov).find((c) => c.id === 'ds-icu-pelny-zamknij');
  assert.equal(zam.textContent, 'Zamknij'); assert.match(zam.style.cssText, /min-width:44px;min-height:44px/); assert.equal(zam._fokus, 1);
  e.wrap.onclick(); assert.equal(s.body.childNodes.filter((c) => c.id === 'ds-icu-pelny').length, 1, 'drugie dotknięcie nie otwiera drugiej warstwy');
  s.wstecz();
  assert.equal(s.body.childNodes.filter((c) => c.id === 'ds-icu-pelny').length, 0);
  assert.deepEqual(e.karta.childNodes, [e.tabs, e.wrap, e.po], 'wykres i metryki z powrotem, w tej samej kolejności');
  assert.deepEqual([e.wrap.style.height, e.wrap.style.marginBottom, e.wrap.style.cursor], ['180px', '12px', 'zoom-in']); assert.equal(pow.style.display, 'flex');
  assert.equal(vm.runInContext('_zmiany', s.ctx), 2, 'wykres przeliczony po powrocie');
  e.wrap.onclick(); wszystkie(s.body).find((c) => c.id === 'ds-icu-pelny-zamknij').onclick(); await plukanie();
  assert.equal(s.body.childNodes.filter((c) => c.id === 'ds-icu-pelny').length, 0, '„Zamknij” zamyka'); assert.equal(e.wrap.parentNode, e.karta); assert.deepEqual(s.historia, []);
  vm.runInContext('_icuChart = null;', s.ctx); e.wrap.onclick(); assert.equal(s.body.childNodes.length, 1, 'bez wykresu nic się nie otwiera');
});

test('(6) kilometry „+X / −Y m”, podsumowanie „W górę” i „W dół”; starsza zapisana odpowiedź dalej z samym podejściem', () => {
  const s = strona(), el = new El('div');
  s.ctx._icuRenderSplits({ splits: [{ km: 1, pace_s: 300, hr_avg: null, elev_gain_m: 12, elev_loss_m: 7 }, { km: 2, pace_s: 310, hr_avg: null, elev_gain_m: 0, elev_loss_m: 0 }] }, el);
  const kom = [...el.innerHTML.matchAll(/class="ds-icu-wys"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(kom, ['+12 / −7 m', '+0 / −0 m']); assert.match(el.innerHTML, /class="ds-icu-wys" style="width:84px;[^"]*white-space:nowrap;"/);
  s.ctx._icuRenderSplits({ splits: [{ km: 1, pace_s: 300, elev_gain_m: 12 }, { km: 2, pace_s: 310, elev_gain_m: 0 }] }, el);
  assert.deepEqual([...el.innerHTML.matchAll(/class="ds-icu-wys"[^>]*>([^<]*)</g)].map((m) => m[1]), ['+12 m', ''], 'zapis sprzed zmiany');
  s.ctx._icuRenderSplits({ splits: [{ km: 1, pace_s: 300, elev_gain_m: null, elev_loss_m: null }] }, el);
  assert.doesNotMatch(el.innerHTML, /ds-icu-wys/, 'bez wysokości nie ma kolumny');
  const st = new El('div'); st.id = 'ds-icu-stats'; s.body.appendChild(st);
  s.ctx._icuRenderStats({ has_hr: false, stats: { elev_gain_m: 54.4, elev_loss_m: 61.2, min_alt_m: 90, max_alt_m: 120 } });
  const pary = [...st.innerHTML.matchAll(/ds-stat-label">([^<]*)<\/div>\s*<div[^>]*><span class="ds-stat-val">([^<]*)<\/span>(?:<span class="ds-stat-unit">([^<]*)<)?/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(pary, [['W górę', '54', 'm'], ['W dół', '61', 'm'], ['Min wys.', '90', 'm'], ['Max wys.', '120', 'm']]);
  assert.doesNotMatch(WSPOLNY, /cell\('Spadek'/);
  s.ctx._icuRenderStats({ has_hr: false, stats: { elev_gain_m: null, elev_loss_m: -7, min_alt_m: null, max_alt_m: null } });
  assert.match(st.innerHTML, /W dół<\/div>\s*<div[^>]*><span class="ds-stat-val">7</); assert.doesNotMatch(st.innerHTML, /W górę/);
});

test('(7) trasa: linia w kolorze akcentu bez znaczników startu i mety; dekoder zgodny z zapisem importu; bez kształtu albo dostępu sekcji nie ma', async () => {
  const { koduj, dekoduj } = await mjs('supabase/functions/_shared/trasa-ksztalt.mjs');
  const odc = [[[0, 0], [300, 120], [1000, 640], [512, 1000], [3, 7]], [[10, 10], [20, 400]]], napis = koduj(odc);
  const s = strona({ baza: (q) => (q.filtry[0][1] === LOG ? { data: { ksztalt: napis }, error: null } : { data: null, error: null }) });
  assert.deepEqual(goly(s.ctx._icuDekodujKsztalt(napis)), odc); assert.deepEqual(goly(s.ctx._icuDekodujKsztalt(napis)), dekoduj(napis));
  const svg = s.ctx._icuTrasaSvg(napis);
  assert.match(svg, /^<svg viewBox="0 0 1060 1060" role="img" aria-label="Kształt trasy treningu"/); assert.match(svg, /fill="none" stroke="var\(--accent\)" stroke-width="14"/);
  assert.equal(svg.split('<polyline').length - 1, 2); assert.match(svg, /<polyline points="30,30 330,150 1030,670 542,1030 33,37"\/>/);
  assert.doesNotMatch(svg, /<circle|<image|<text|marker|href|http/i, 'bez mapy, bez znaczników startu i mety');
  for (const zle of ['', null, 42, 'x'.repeat(4001), '??', '~~~~~~~~']) assert.equal(s.ctx._icuTrasaSvg(zle), '', String(zle).slice(0, 12));
  const kawalek = napis.split(' ')[0], ileNa4000 = Math.floor(4000 / (kawalek.length + 1));
  const dlugi = Array(ileNa4000 + 2).fill(kawalek).join(' '), wLimicie = Array(ileNa4000 - 1).fill(kawalek).join(' ');
  assert.ok(dlugi.length > 4000 && wLimicie.length <= 4000 && s.ctx._icuTrasaSvg(wLimicie) !== ''); assert.equal(s.ctx._icuTrasaSvg(dlugi), '', 'napis dłuższy niż limit kolumny: to nie jest nasz kształt');
  assert.equal(s.ctx._icuTrasaSvg(koduj([[[0, 0], [5000, 300]]])), '', 'punkty spoza pudełka 0–1000 (np. surowe współrzędne): nie rysujemy');
  assert.match(s.ctx._icuTrasaSvg(koduj([[[0, 0], [5000, 300]], [[0, 0], [400, 300]]])), /^<svg viewBox="0 0 460 360"/, 'zły odcinek odpada, dobry zostaje');
  const karta = new El('div'); s.body.appendChild(karta);
  await s.ctx._icuTrasa({ id: LOG }, karta);
  /* blizna-462: sekcja jest osobną kartą tuż NAD kartą wykresów (rodzeństwo), nie jej dzieckiem */
  const sek = s.body.childNodes.filter((c) => c.id === 'ds-icu-trasa');
  assert.equal(karta.childNodes.filter((c) => c.id === 'ds-icu-trasa').length, 0); assert.equal(s.body.childNodes.indexOf(sek[0]), s.body.childNodes.indexOf(karta) - 1);
  assert.equal(sek.length, 1); assert.match(sek[0].innerHTML, /<div class="ds-label"[^>]*>Trasa<\/div>/); assert.match(sek[0].innerHTML, /<polyline/);
  assert.deepEqual(goly(s.zapytania[0]), { t: 'trasy', filtry: [['log_id', LOG]], select: 'ksztalt' });
  await s.ctx._icuTrasa({ id: LOG }, karta); assert.equal(s.body.childNodes.filter((c) => c.id === 'ds-icu-trasa').length, 1, 'bez drugiej sekcji');
  for (const baza of [() => ({ data: null, error: null }), () => ({ data: null, error: { code: '42501' } }), () => ({ data: { ksztalt: napis }, error: { message: 'częściowy błąd' } }), () => ({ data: { ksztalt: '' }, error: null }), () => { throw new Error('sieć'); }]) {
    const p = strona({ baza }), k = new El('div'); p.body.appendChild(k);
    await p.ctx._icuTrasa({ id: LOG }, k); assert.equal(k.childNodes.length, 0, 'żadnej pustej ramki'); assert.equal(p.body.childNodes.filter((c) => c.id === 'ds-icu-trasa').length, 0, 'ani obok karty');
  }
  const z = strona(), k2 = new El('div'); z.body.appendChild(k2);
  await z.ctx._icuTrasa({ id: 'zly' }, k2); await z.ctx._icuTrasa(null, k2); assert.equal(z.zapytania.length, 0, 'zły identyfikator: bez zapytania');
  let odp; const wolna = strona({ baza: () => new Promise((ok) => { odp = ok; }) }), k3 = new El('div'); wolna.body.appendChild(k3);
  const czeka = wolna.ctx._icuTrasa({ id: LOG }, k3); await plukanie(); k3.dataset.icuTrasa = 'inny'; odp({ data: { ksztalt: napis }, error: null }); await czeka;
  assert.equal(k3.childNodes.length, 0, 'spóźniona odpowiedź nie trafia do innego treningu'); assert.equal(wolna.body.childNodes.filter((c) => c.id === 'ds-icu-trasa').length, 0);
  assert.match(WSPOLNY, /window\._icuTrasa\(icuLogs\[0\], card\);/); assert.match(WSPOLNY, /const st = document\.getElementById\('ds-icu-trasa'\); if \(st && st\.parentNode\) st\.parentNode\.removeChild\(st\);/);
});

test('(8) arkusz cudzego treningu: tylko pola jawne z widoku publicznego, imię bezpiecznie, „wstecz” i „Zamknij” zamykają', async () => {
  const wiersz = { id: LOG, athlete_id: 'a', training_type: 'Wybieganie <b>', distance_km: 12.4, duration: '1:02:10', pace: '5:01', logged_at: '2026-11-30T10:00:00Z', elevation_gain: 54, external_id: null, source: 'manual' };
  const s = strona({ zaslepki: ['bm-szczegol-zamknij'], baza: (q) => ({ data: q.filtry[0][1] === LOG ? wiersz : null, error: null }) });
  assert.equal(await s.ctx.bmSzczegolTreningu(LOG, { imie: '<img src=x onerror=1>', brawa: 3 }), true);
  assert.deepEqual(goly(s.zapytania[0]), { t: 'public_training_logs', filtry: [['id', LOG]], select: 'id,athlete_id,training_type,distance_km,duration,pace,logged_at,elevation_gain,external_id,source' });
  assert.doesNotMatch(s.zapytania[0].select, /heart|comment|cadence|feel|calories|icu_|attachment|\*/, 'żadnych pól prywatnych w zapytaniu');
  const ov = s.body.childNodes.find((c) => c.id === 'bm-szczegol'), h = ov.innerHTML;
  assert.equal(ov.getAttribute('role'), 'dialog'); assert.equal(s.body.style.overflow, 'hidden'); s.body.style.overflow = 'hidden'; 
  assert.ok(!h.includes('<img src=x') && h.includes('&lt;img src=x onerror=1&gt;'), 'imię po escapeHtml'); assert.ok(h.includes('Wybieganie &lt;b&gt;') && !h.includes('Wybieganie <b>'));
  const pary = [...h.matchAll(/ds-stat-label">([^<]*)<\/div><div[^>]*><span class="ds-stat-val">([^<]*)<\/span>(?:<span class="ds-stat-unit">([^<]*)<)?/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(pary, [['Dystans', '12,4', 'km'], ['Czas', '1:02:10', undefined], ['Tempo', '5:01', '/km'], ['Przewyższenie', '+54', 'm'], ['Brawa', '3', undefined]]);
  assert.match(h, /id="bm-szczegol-zamknij" type="button" style="flex:none;min-width:44px;min-height:44px;/);
  assert.deepEqual(s.historia, [{ bmWarstwa: 1 }]);
  assert.equal(await s.ctx.bmSzczegolTreningu(LOG, {}), false, 'drugi arkusz na otwartym się nie otwiera'); assert.equal(s.zapytania.length, 1);
  s.wstecz(); assert.equal(s.body.childNodes.length, 0, '„wstecz” zamyka arkusz'); assert.ok(!s.body.style.overflow, 'przewijanie strony odblokowane');
  await s.ctx.bmSzczegolTreningu(LOG, {}); s.zaslepki['bm-szczegol-zamknij'].onclick(); await plukanie(); assert.equal(s.body.childNodes.length, 0, '„Zamknij” zamyka'); assert.deepEqual(s.historia, []);
  const brak = strona({ zaslepki: ['bm-szczegol-zamknij'] });
  assert.equal(await brak.ctx.bmSzczegolTreningu(LOG, {}), false); assert.deepEqual(goly(brak.tosty), ['Ten trening nie jest już dostępny.']); assert.equal(brak.body.childNodes.length, 0);
  for (const zly of ['abc', null, LOG + "' or 1=1", 12]) assert.equal(await brak.ctx.bmSzczegolTreningu(zly, {}), false);
  assert.equal(brak.zapytania.length, 1, 'zły identyfikator: bez zapytania');
  const blok = WSPOLNY.slice(WSPOLNY.indexOf('window.bmSzczegolTreningu = async'), WSPOLNY.indexOf('// Soft confirm 2-przyciskowy'));
  assert.doesNotMatch(blok, /from\('training_logs'\)|heart_rate|\.comment|coach_comment|attachment_url/, 'arkusz obcego nie sięga do tabeli treningów ani pól prywatnych');
});

// ── karta w Społeczności ──
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class ElS {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  klik(cel) { let stop = false; (this._ls.click || []).forEach((f) => f({ target: cel || this, stopPropagation() { stop = true; } })); return stop; }
}
const wsz = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wsz(c, w)); } return w; };
const zKlasa = (e, k) => wsz(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime(), os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;
async function tablica(zdarzenia, zArkuszem = true) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new ElS('head'), korzen = new ElS('div'), otwarte = [];
  const doc = { head, createElement: (t) => new ElS(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wsz(head).find((x) => x.id === id) || null };
  const win = { isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  if (zArkuszem) win.bmSzczegolTreningu = (id, info) => { otwarte.push([id, info.imie, info.brawa, info.wroc && info.wroc.className]); return Promise.resolve(true); };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  await win.BM_SPOL.start(korzen, { rpc: () => Promise.resolve({ data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) }); await plukanie();
  return { korzen, otwarte };
}
const ZD = [
  { rodzaj: 'trening', klucz: 't:' + LOG, id: os(1), imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: new Date(2026, 11, 2, 18).toISOString(), typ: 'Wybieganie', km: 12.4, awatar: null, brawa: 3, moje: false },
  { rodzaj: 'odznaki', klucz: 'o:' + os(2) + ':2026-12-02', id: os(2), imie: 'Marta', miasto: 'Sopot', kiedy: new Date(2026, 11, 2, 17).toISOString(), odznaki: [], ile: 2, awatar: null, brawa: 0, moje: false },
  { rodzaj: 'trening', klucz: 't:zly-klucz', id: os(3), imie: 'Tomek', miasto: null, kiedy: new Date(2026, 11, 2, 16).toISOString(), typ: 'Spokojny', km: 6, awatar: null, brawa: 0, moje: false },
];

test('(9) karta Społeczności: osoba → profil, reszta karty treningu → szczegół; brawa i linki nie otwierają szczegółu; bez zagnieżdżonych celów', async () => {
  const s = await tablica(ZD), karty = zKlasa(s.korzen, 'sp-w'), k = karty[0];
  const osoba = zKlasa(k, 'sp-osoba')[0], imie = zKlasa(k, 'sp-imie')[0], otw = zKlasa(k, 'sp-otw')[0], brawo = zKlasa(k, 'sp-brawo')[0];
  assert.equal(osoba.tagName, 'A'); assert.equal(osoba.getAttribute('href'), 'profil.html?id=' + os(1)); assert.equal(zKlasa(osoba, 'sp-av').length, 1, 'awatar w linku do profilu');
  assert.deepEqual([osoba.getAttribute('tabindex'), osoba.getAttribute('aria-hidden')], ['-1', 'true'], 'drugi link do tego samego profilu pominięty przez czytnik');
  assert.equal(imie.tagName, 'A'); assert.equal(imie.getAttribute('href'), 'profil.html?id=' + os(1));
  assert.equal(otw.tagName, 'BUTTON'); assert.equal(otw.getAttribute('type'), 'button'); assert.equal(otw.getAttribute('aria-label'), 'Szczegół treningu: Wybieganie 12,4 km, Zuzanna');
  assert.equal(zKlasa(otw, 'sp-ilu').length, 1); assert.equal(k.getAttribute('data-otw'), '1'); assert.equal(k.className, 'sp-w bmb-karta');
  for (const x of wsz(k)) if (x.tagName === 'A' || x.tagName === 'BUTTON') for (let p = x.parentNode; p && p !== k; p = p.parentNode) assert.ok(p.tagName !== 'A' && p.tagName !== 'BUTTON', 'zagnieżdżony cel: ' + x.className + ' w ' + p.className);
  k.klik(zKlasa(k, 'sp-m')[0]); assert.deepEqual(s.otwarte, [[LOG, 'Zuzanna', 3, 'sp-otw']], 'klik w kartę otwiera szczegół tego treningu');
  k.klik(k); assert.equal(s.otwarte.length, 2);
  assert.equal(otw.klik(), true, 'przycisk zatrzymuje zdarzenie (karta nie otwiera drugi raz)'); assert.equal(s.otwarte.length, 3);
  for (const cel of [imie, osoba, zKlasa(osoba, 'sp-av')[0], brawo, zKlasa(brawo, 'sp-brawo-c')[0], imie.childNodes[0]]) k.klik(cel);
  assert.equal(s.otwarte.length, 3, 'profil i brawa nie otwierają szczegółu');
  assert.equal(zKlasa(karty[1], 'sp-otw').length, 0, 'odznaki: bez szczegółu treningu'); assert.equal((karty[1]._ls.click || []).length, 0);
  assert.equal(zKlasa(karty[2], 'sp-otw').length, 0, 'zły klucz: sama ilustracja'); assert.equal(zKlasa(karty[2], 'sp-ilu').length, 1); assert.equal((karty[2]._ls.click || []).length, 0);
  const bez = await tablica(ZD, false);
  assert.equal(zKlasa(bez.korzen, 'sp-otw').length, 0, 'strona bez arkusza: karta jak dotąd'); assert.equal(zKlasa(bez.korzen, 'sp-ilu').length, 2);
  const reg = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };
  assert.match(reg('#spol-nowa .sp-otw'), /width:44px;height:44px/); assert.match(reg('#spol-nowa a.sp-osoba'), /min-width:44px;min-height:44px/);
  assert.match(reg('#spol-nowa a.sp-imie'), /padding:13px 0;margin:-13px 0/, 'imię: cel 44 px (18 px tekstu + 2 × 13)');
});

test('(10) profil i kalendarz: arkusz treningu i ekran dnia są warstwami; wejście z adresu nie dokłada warstwy', () => {
  assert.match(PROFIL, /var _zamknijArkusz = window\.bmWarstwa \? window\.bmWarstwa\.otworz\(function\(\)\{ ov\.remove\(\); \}\) : function\(\)\{ ov\.remove\(\); \};\n\s*ov\.onclick = function\(e\)\{ if\(e\.target===ov\) _zamknijArkusz\(\); \};/);
  assert.match(PROFIL, /id="td-zamknij" style="min-width:44px;min-height:44px;/); assert.match(PROFIL, /if \(_tz\) _tz\.onclick = _zamknijArkusz;/);
  assert.match(KAL, /function _openDayScreen\(ds, zAdresu\) \{/);
  assert.match(KAL, /if \(!zAdresu && !screen\._wstecz && screen\.style\.display !== 'block' && window\.bmWarstwa\) \{\n\s*screen\._wstecz = window\.bmWarstwa\.otworz\(function \(\) \{ screen\._wstecz = null; _closeDayScreen\(\); \}\);/);
  assert.match(KAL, /if \(screen\._wstecz\) \{ const w = screen\._wstecz; screen\._wstecz = null; w\(\); return; \}/);
  assert.match(KAL, /setTimeout\(\(\) => \{ _openDayScreen\(_od, true\); \}, 250\);/, 'wejście z Dziś albo z Formy: „wstecz” wraca prosto do źródła');
  assert.match(KAL, /_openDayScreen\(nds\);/, 'sąsiedni dzień rysuje się w tym samym ekranie');
});
