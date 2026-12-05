/* BLIZNA 512 (Filip 5.12): (1) Dziś bez banerów scen: stała BANER_SCEN = false w js/dzis-nowy.mjs wyłącza baner w „Trening na dziś” i „Ostatni trening”
   (źródła scen mają natywnie ok. 714 px, na telefonie z DPR 3 są powiększane 1,5–1,65×); „Ostatni trening” wraca do cienkiego paska, katalog scen nie jest dociągany na Dziś.
   Sceny zostają w Kalendarzu, kartach treningu w profilu i okładce profilu. (2) profil.html: wiersz „Masz za sobą zawody?” tylko gdy są już jakieś starty. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { strona, MODUL, wpis } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PROFIL = czytaj('profil.html'), SAM = czytaj('tests/blizna-512-dzis-bez-scen-zawody.test.js');
const KAT = czytaj('js/sceny-katalog.js');
const katalog = () => { const w = {}; vm.runInNewContext(KAT, { window: w, Date, Math }); return w.BM_SCENY; };
const WLACZONY = MODUL.replace('var BANER_SCEN = false;', 'var BANER_SCEN = true;');
const PLAN = [{ id: 'p1', type: 'Tempo', coach_id: 'c', distance_km: 8, status: 'planned' }];
const LOG = () => wpis('l9', 12, { training_type: 'Wybieganie', logged_at: '2026-11-24T07:30:00Z' });

test('(1) stała: jedna, na górze sekcji banerów, domyślnie false; z true kod z 505 działa jak dotąd', () => {
  assert.equal((MODUL.match(/var BANER_SCEN = (true|false);/g) || []).length, 1); assert.ok(MODUL.includes('var BANER_SCEN = false;'));
  assert.notEqual(WLACZONY, MODUL);
  const s = strona({ modul: WLACZONY }); s.w.BM_SCENY = katalog();
  assert.match(s.B.treningHtml(PLAN, '', 'trener', []), /^<div class="dn-baner"[^>]*><img /); assert.match(s.B.ostatniHtml(LOG(), new Date('2026-11-25T12:00:00Z'), false), /^<div class="dn-baner"[^>]*><img /);
});

test('(2) false: „Trening na dziś” bez banera i bez obrazu sceny, także gdy katalog jest w stronie', () => {
  const s = strona(); s.w.BM_SCENY = katalog();
  for (const h of [s.B.treningHtml(PLAN, '', 'trener', []), s.B.treningHtml([], '', 'generator', []), s.B.treningHtml([{ id: 'w', type: 'Wolne', status: 'planned' }], '', 'trener', [])]) {
    assert.doesNotMatch(h, /dn-baner|assets\/ui\/sceny|<img [^>]*sceny/); assert.match(h, /^<div class="dn-gora">|^<[a-z]/);
  }
  assert.equal(s.B.banerHtml('2026-12-05', 'Tempo', true), '');
});

test('(3) false: „Ostatni trening” z cienkim paskiem jak przed 505 (bez banera sceny), liczby i mapa za „Pokaż mapę” bez zmian', () => {
  const s = strona(); s.w.BM_SCENY = katalog();
  const h = s.B.ostatniHtml(LOG(), new Date('2026-11-25T12:00:00Z'), false);
  assert.match(h, /^<div class="dn-pas-karty" aria-hidden="true"><img src="assets\/ui\/dzis\/karty\/ostatni-390\.webp"/); assert.doesNotMatch(h, /dn-baner|assets\/ui\/sceny/);
  assert.match(h, /<div class="dn-liczby">/); assert.match(h, /Ostatni trening/);
  assert.match(MODUL, /data-dn="ost-mapa">Pokaż mapę<\/button>/); const lin = /\.dn-ost-linia svg\{max-height:(\d+)px!important\}/.exec(MODUL); assert.ok(lin && Number(lin[1]) <= 100, 'linia trasy ≤ 100 px');
  assert.match(MODUL, /#dzis-nowy \.dn-pas-karty\{position:relative;height:56px;/); assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ui/dzis/karty/ostatni-390.webp')) && fs.existsSync(path.join(KORZEN, 'assets/ui/dzis/karty/ostatni-780.webp')));
  assert.doesNotMatch(s.B.ostatniHtml(null), /dn-pas-karty|dn-baner/, 'pusty kafel bez paska');
});

test('(4) false: katalog scen nie jest dociągany na Dziś (żadnego skryptu), także po wielokrotnym start(); kolejność kafli bez zmian', () => {
  const dodane = [], s = strona(); s.d.head.appendChild = (e) => dodane.push(e); s.B.start(); s.B.start();
  assert.equal(dodane.filter((x) => x && x.src).length, 0, 'żadnego dociągniętego skryptu'); assert.ok(!s.korzen.innerHTML.includes('sceny-katalog'));
  assert.deepEqual([...s.korzen.innerHTML.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]), ['trening', 'ostatni', 'trasy', 'ulica', 'spol', 'skroty', 'tydzien', 'lista']);
  const w = strona({ modul: WLACZONY }), zd = []; w.d.head.appendChild = (e) => zd.push(e); w.B.start(); assert.equal(zd.filter((x) => x && x.src === 'js/sceny-katalog.js').length, 1, 'z true katalog dociągany jak dotąd');
});

test('(5) profil.html: „Masz za sobą zawody?” tylko u siebie i gdy są już jakieś starty; przy pustej liście zostaje przycisk w pustym stanie', () => {
  const a = PROFIL.indexOf('function _pbZawody() {'), kodZ = PROFIL.slice(a, PROFIL.indexOf('function renderPBs(', a));
  const b = PROFIL.indexOf('function renderGoals(ath) {'), kodC = PROFIL.slice(b, PROFIL.indexOf('// Otwórz autocomplete modal', b));
  const bieg = (wlasny, race_goals) => {
    const el = { 'goals-list': { innerHTML: '' }, 'add-goal-btn': { style: {} }, 'pb-zawody': { style: { display: 'none' } } };
    const ctx = { window: { parseRaceGoals: (x) => x || [], icHtml: () => '' }, document: { getElementById: (id) => el[id] || null }, _isOwnProfile: wlasny, escHtml: (x) => String(x), Date, String, Math };
    vm.runInNewContext(kodZ + '\n' + kodC + '\n;globalThis.__r = renderGoals; globalThis.__z = _pbZawody;', ctx);
    ctx.__r({ race_goals }); const po = el['pb-zawody'].style.display; ctx.__z(); return { po, potem: el['pb-zawody'].style.display, lista: el['goals-list'].innerHTML };
  };
  const przyszly = [{ name: 'Maraton Testowy', date: '2099-05-05' }], przeszly = [{ name: 'Stary start', date: '2001-01-01' }];
  assert.equal(bieg(true, przyszly).po, 'flex', 'są starty: wiersz widoczny'); assert.equal(bieg(true, przyszly).potem, 'flex');
  const pusto = bieg(true, []); assert.equal(pusto.po, 'none', 'brak startów: ukryty'); assert.equal(pusto.potem, 'none'); assert.match(pusto.lista, /Nie masz zaplanowanych startów\.[\s\S]*\+ Dodaj start/, 'przycisk w pustym stanie zostaje');
  assert.equal(bieg(true, przeszly).po, 'none', 'same minione starty: ukryty'); assert.equal(bieg(false, przyszly).po, 'none', 'cudzy profil: ukryty'); assert.equal(bieg(false, przyszly).potem, 'none');
  const rp = PROFIL.indexOf('function renderPBs(ath) {'); assert.ok(PROFIL.slice(rp, PROFIL.indexOf('\nfunction ', rp + 10)).includes('_pbZawody();'), 'renderPBs odświeża wiersz'); assert.ok(PROFIL.includes('id="pb-zawody" style="display:none;"'));
  assert.doesNotMatch(PROFIL, /zaw\.style\.display = canEdit/);
});

test('(6) zawodnik.html: MODUL_V = skrót modułu; w teście brak UUID', () => {
  const V = require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/dzis-nowy.mjs'))).digest('hex').slice(0, 10);
  assert.ok(czytaj('zawodnik.html').includes("MODUL_V = '" + V + "'")); assert.doesNotMatch(SAM, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
});
