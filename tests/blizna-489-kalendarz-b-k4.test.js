/* BLIZNA 489 (Filip 3.12 01:40, zgłoszenia z telefonu — Kalendarz B na produkcji): K4.
   1) nagłówek niższy: „Plan” + cel (pigułka, nazwa ucinana wielokropkiem; jeden, najbliższy) + „+ Cel” w JEDNYM wierszu;
   2) podsumowanie tygodnia (dystans, czas, treningi, obciążenie) w karcie „Ten tydzień” pod km i słupkami; dolny pasek podsumowania u zawodnika znika
      (wjeżdżał pod dolne menu, napisy nachodziły); liczby z jednej funkcji _mPodsumowanie (pasek trenera z tych samych); szkielet karty ma te miejsca;
   3) pływający „+” w Kalendarzu zawodnika schowany (dodawanie przez B albo dotknięcie dnia).
   Taśma klatek z CLS i zrzuty: Downloads\biegamy-podglady\kalendarz\k4\. Trener bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KAL = fs.readFileSync(path.join(__dirname, '..', 'kalendarz.html'), 'utf8').replace(/\r\n/g, '\n');
const MODUL = fs.readFileSync(path.join(__dirname, '..', 'js', 'dzis-nowy.mjs'), 'utf8').replace(/\r\n/g, '\n');
function fn(nazwa) {
  let a = KAL.indexOf('\nfunction ' + nazwa + '(') + 1; if (a <= 0) a = KAL.indexOf('\nasync function ' + nazwa + '(') + 1; assert.ok(a > 0, 'funkcja ' + nazwa);
  const l1 = KAL.slice(a, KAL.indexOf('\n', a));
  if (/\}\s*$/.test(l1) && (l1.match(/\{/g) || []).length === (l1.match(/\}/g) || []).length) return l1;
  return KAL.slice(a, KAL.indexOf('\n}', a) + 2);
}
const linia = (p) => { const a = KAL.indexOf(p); assert.ok(a >= 0, p); return KAL.slice(a, KAL.indexOf('\n', a)); };
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }
const BIEGI = new Set(['spokojny', 'bieg spokojny', 'tempo', 'interwały', 'wybieganie', 'regeneracja', 'bieg']);
const SZK = KAL.slice(KAL.indexOf('<div id="mobile-days-container"></div>')).match(/<script>([\s\S]*?)<\/script>/)[1];
const K4 = KAL.slice(KAL.indexOf('/* ── KALENDARZ B · K4'), KAL.indexOf('/* ── BACKGROUND PHOTO '));
function modul(dzis) {
  const w = { isRunType: (t) => BIEGI.has(String(t || '').toLowerCase().trim()), _dzienWaw: (iso) => String(iso).slice(0, 10),
    _parseTimeToSecs: (t) => { const p = String(t).split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; } };
  vm.runInNewContext(MODUL, { window: w, document: { getElementById: () => null, documentElement: { classList: { contains: () => false } } }, Date: zegar(dzis), console });
  return w.BM_DZIS;
}
function tydzien({ dzis, trainings = {}, logi = {}, gotowe = true, klasy = ['kal-b'] }) {
  const el = {}; const getEl = (id) => (el[id] = el[id] || { id, innerHTML: '', textContent: '', style: {} });
  const okno = { _calLogs: logi, _calDaneGotowe: gotowe, _raceDays: [], _calWeatherMap: null, _calOffline: null, BM_DZIS: modul(dzis), formaTRIMP: (l) => Math.round((parseFloat(l.distance_km) || 0) * 10) };
  const ctx = { window: okno, document: { getElementById: getEl, documentElement: { classList: { contains: (c) => klasy.includes(c) }, getAttribute: () => 'tiles' } }, Date: zegar(dzis), location: { search: '' }, URLSearchParams,
    Math, JSON, Map, Set, Promise, parseFloat, isNaN, Number, String, trainings, _initialDate: null, _tileMonth: null, _urlRole: 'athlete', _calView: 'mobile',
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) };
  vm.runInNewContext(SZK, ctx);
  const kod = ['getWeekStart', 'dateStr', 'addDays', '_miesiacTygodnia', '_matchDayLogs', '_calDzienNieznany', '_mIsKey', '_mDayState', '_mRing', '_mSpine', '_mCheckDisc', '_mPace', '_mVol', '_mRowParts', '_durMin', '_mFmtH',
    '_mPodsumowanie', '_kalB', '_kalBZrodlo', '_kalBPasek', '_kalBWiersz', '_kalBLogWiersza', '_kalBTrasyIdTygodnia', '_kalBTrasyPobierz', '_kalBTrasyDociagnij', '_kalBTresc', 'renderMobile']
    .filter((f) => KAL.includes('function ' + f + '(')).map(fn).join('\n')
    + '\n' + linia('const _matchNorm = ') + '\n' + linia('var _M_KEY = ') + '\n' + linia('const _CAL_OFFLINE_TXT = ') + '\n' + linia('const _KAL_DNI = ')
    + (KAL.includes('var _calTrasyBlad = ') ? '\n' + linia('var _calTrasyBlad = ') : '');
  vm.runInNewContext(kod + '\nvar currentWeekStart = getWeekStart(new Date());\nrenderMobile();\nthis.podsum = _mPodsumowanie; this.dni = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));', ctx);
  return { html: el['mobile-days-container'].innerHTML, ctx };
}
const log = (id, typ, km, dzien, duration = '40:00') => ({ id, training_type: typ, distance_km: km, pace: '5:30', duration, logged_at: dzien + 'T07:00:00Z' });
const tekst = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('(1) nagłówek w jednym wierszu: bez zawijania, cel jako pigułka z nazwą ucinaną wielokropkiem, „+ Cel” stałej szerokości', () => {
  for (const r of ['html.kal-b nav{flex-wrap:nowrap;padding:10px 16px 4px}', 'html.kal-b .nav-right{flex-wrap:nowrap!important}', 'html.kal-b #nav-goals-wrap{flex:1 1 auto;min-width:0;flex-wrap:nowrap!important}',
    'html.kal-b #nav-goals-wrap>button{flex:none}', 'html.kal-b #nav-goals-list{flex:0 1 auto;min-width:0;flex-wrap:nowrap!important;overflow:hidden}',
    'html.kal-b #nav-goals-list>div{max-width:100%;min-width:0;overflow:hidden;white-space:nowrap}', 'html.kal-b #nav-goals-list>div>span:nth-child(2){flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}'])
    assert.ok(K4.includes(r), r);
  assert.match(KAL, /<div class="nav-right" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">/, 'zawijanie z atrybutu stylu przebija dopiero !important (jest wyżej)');
  /* zawodnik ma jeden cel główny (athletes.goal + target_date): renderGoals bez zmian; CSS ucina DRUGI span = nazwę (u zawodnika bez athleteStr trenera) */
  assert.match(fn('loadGoals'), /query = query\.eq\('user_id', session\.user\.id\)/, 'zawodnik: jeden wiersz athletes = jeden cel');
  const rysuj = (goals) => { const list = { innerHTML: '' };
    vm.runInNewContext(fn('renderGoals') + '\nrenderGoals();', { window: { _goals: goals, _calSelectedAthleteId: null }, document: { getElementById: () => list, documentElement: { classList: { contains: (c) => c === 'kal-b' } } },
      _urlRole: 'athlete', Date: zegar('2026-12-03'), escapeHtml: (x) => String(x), openGoalModal: () => {} }); return list.innerHTML; };
  const b = rysuj([{ id: 'b', name: 'Półmaraton Warszawski bardzo długa nazwa', date: '2027-03-29' }]);
  assert.match(b, /^<div [^>]*>\s*<span style="font-size:13px;line-height:1;color:var\(--st-ok\);"><span class="ik ik-flaga" aria-hidden="true"><\/span><\/span>\s*<span style="font-size:11px;font-weight:600;color:var\(--st-tekst\);">Półmaraton Warszawski bardzo długa nazwa<\/span>\s*<span [^>]*>[^<]+<\/span>\s*<span [^>]*>116d<\/span>\s*<\/div>$/,'pigułka: flaga, NAZWA (drugi span), data, dni');
  assert.match(rysuj([]), /Brak celów/, 'bez celu: „Brak celów” jak dotąd');
});

test('(2) podsumowanie w karcie „Ten tydzień”: te same liczby co dawny pasek (jedna funkcja), dolny pasek u zawodnika znika, szkielet ma te miejsca', () => {
  const tr = { '2026-11-30': [{ _id: 'p1', type: 'Tempo', dist: 9, status: 'done', _coachId: 'tr' }], '2026-12-02': [{ _id: 'p2', type: 'Interwały', dist: 8, status: 'planned', _coachId: 'tr' }],
    '2026-12-04': [{ _id: 'p3', type: 'Spokojny', dist: 6, status: 'planned' }] };
  const lg = { '2026-11-30': [log('l1', 'Tempo', 6.4, '2026-11-30', '35:02')], '2026-12-01': [log('l2', 'Spokojny', 8.2, '2026-12-01', '44:36')] };
  const w = tydzien({ dzis: '2026-12-02', trainings: tr, logi: lg });
  assert.doesNotMatch(w.html, /mweek-sum/, 'u zawodnika bez dolnego paska (wjeżdżał pod menu)');
  const ps = w.ctx.podsum(w.ctx.dni);
  assert.equal(ps.km.toFixed(1), '14.6', 'km ze wszystkich wpisów'); assert.equal(Math.round(ps.czas * 100) / 100, 79.63, 'czas 35:02 + 44:36 w minutach');
  assert.equal(ps.treningi, '1/3', 'zrobione/zaplanowane'); assert.equal(ps.obciazenie, 146, 'obciążenie = suma formaTRIMP wpisów tygodnia');
  assert.match(w.html, /<div class="kal-tp-sum" aria-hidden="true"><span><small>dystans<\/small><b>15 km<\/b><\/span><span><small>czas<\/small><b>1:20 h<\/b><\/span><span><small>treningi<\/small><b>1\/3<\/b><\/span><span><small>obciążenie<\/small><b>146<\/b><\/span><\/div><\/div><div class="kal-lista">/, 'cztery liczby w karcie, pod km i słupkami');
  assert.match(w.html, /<span class="dn-ukryte">Ten tydzień: [^<]*<b>15<\/b>[^]*?łącznie 15 km, czas 1:20 h, treningi 1\/3, obciążenie 146<\/span>/, 'zdanie dla czytnika z podsumowaniem');
  const trener = tydzien({ dzis: '2026-12-02', trainings: tr, logi: lg, klasy: [] });
  assert.match(trener.html, /<div class="mweek-sum"><div class="mws-cell"><div class="mws-lbl">DYSTANS<\/div><div class="mws-val">15 km<\/div><\/div><div class="mws-cell"><div class="mws-lbl">CZAS<\/div><div class="mws-val">1:20 h<\/div><\/div><div class="mws-cell"><div class="mws-lbl">TRENINGI<\/div><div class="mws-val">1\/3<\/div><\/div><div class="mws-cell"><div class="mws-lbl">OBCIĄŻENIE<\/div><div class="mws-val">146<\/div><\/div><\/div>/, 'trener: pasek jak dotąd, te same liczby');
  const bezPlanu = tydzien({ dzis: '2026-12-02', logi: lg }); assert.match(bezPlanu.html, /<small>treningi<\/small><b>2<\/b>/, 'bez planu: liczba treningów');
  const szk = tydzien({ dzis: '2026-12-02', gotowe: false }).html;
  assert.match(szk, /<div class="kal-tp-sum" aria-hidden="true"><span><small>dystans<\/small><b><\/b><\/span><span><small>czas<\/small><b><\/b><\/span><span><small>treningi<\/small><b><\/b><\/span><span><small>obciążenie<\/small><b><\/b><\/span><\/div><\/div><div class="kal-lista">/, 'szkielet: te same miejsca, puste (bez skoku)');
  for (const r of ['html.kal-b #mobile-view .kal-tp{flex-wrap:wrap;row-gap:4px;padding-bottom:6px}', 'html.kal-b #mobile-view .kal-tp-sum{flex:1 1 100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px 0 0;border-top:1px solid var(--st-karta2)}'])
    assert.ok(K4.includes(r), r);
  assert.match(K4, /\.kal-tp-sum b\{display:block;min-height:17px;/,'wartość ma stałą wysokość, także pusta w szkielecie');
  const px = [...K4.matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g)].map((m) => Number(m[1])); assert.ok(px.length >= 2 && px.every((x) => x >= 12), 'napisy ≥ 12 px: ' + px.join(','));
});

test('(3) bez pływającego „+” u zawodnika (oba widoki); dół listy nad dolnym menu; trener jak dotąd', () => {
  assert.ok(K4.includes('html.kal-b #mobile-new-btn{display:none!important}'));
  assert.doesNotMatch(fn('setView'), /if\(mBtn && document\.documentElement\.classList\.contains\('kal-b'\)\) mBtn\.style\.display = 'flex';/, 'miesiąc nie pokazuje już „+”');
  assert.match(fn('setView'), /if\(mBtn && _urlRole !== 'athlete'\) mBtn\.style\.display = 'block';/, 'trener w tygodniu: „+” jak dotąd');
  assert.ok(K4.includes('html.kal-b #mobile-view{padding-top:4px!important;padding-bottom:calc(env(safe-area-inset-bottom, 0px) + 96px)!important}'), 'ostatni dzień nad dolnym menu z przyciskiem B');
  /* gęściej (zmierzone 3.12 w Chromium: przewijanie przy 360×640 z 221 do 113 px, 390×844 bez przewijania): wiersz 52 = ilustracja 44 + 2 × 4 */
  for (const r of ['html.kal-b #mobile-view .kal-w{min-height:52px;padding:4px 0}', 'html.kal-b #mobile-view .kal-w:first-child{min-height:48px;padding-top:0}', 'html.kal-b #mobile-view .kal-lista{padding:8px 12px}'])
    assert.ok(K4.includes(r), r);
  assert.ok(52 >= 44 + 2 * 4, 'ilustracja 44 px mieści się w wierszu');
  const sel = K4.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^}]*\}/g, ',').split(',').map((x) => x.trim()).filter(Boolean);
  for (const x of sel) assert.ok(x.startsWith('html.kal-b'), 'reguła poza kal-b (rusza trenera): ' + x);
});
