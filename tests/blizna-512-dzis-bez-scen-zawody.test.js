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
const KOMB = (d, o) => MODUL.replace('var BANER_SCEN_DZIS = false, BANER_SCEN_OSTATNI = true;', 'var BANER_SCEN_DZIS = ' + d + ', BANER_SCEN_OSTATNI = ' + o + ';');   /* kopia kodu z podmienionymi flagami */
const PLAN = [{ id: 'p1', type: 'Tempo', coach_id: 'c', distance_km: 8, status: 'planned' }];
const LOG = () => wpis('l9', 12, { training_type: 'Wybieganie', logged_at: '2026-11-24T07:30:00Z' });
const OST = new Date('2026-11-25T12:00:00Z');
const skladnia = (d, o) => { const s = strona({ modul: KOMB(d, o) }); s.w.BM_SCENY = katalog(); return s; };

test('(1) dwie flagi: jedna deklaracja, domyślnie „Trening na dziś” bez banera, „Ostatni trening” z banerem; stara stała BANER_SCEN zniknęła', () => {
  assert.equal((MODUL.match(/var BANER_SCEN_DZIS = (true|false), BANER_SCEN_OSTATNI = (true|false);/g) || []).length, 1); assert.ok(MODUL.includes('var BANER_SCEN_DZIS = false, BANER_SCEN_OSTATNI = true;'));
  assert.doesNotMatch(MODUL, /\bBANER_SCEN\b/); assert.notEqual(KOMB('true', 'true'), MODUL); assert.equal(KOMB('false', 'true'), MODUL);
});

test('(2) każda kombinacja flag: baner tylko tam, gdzie flaga true; baner „Ostatni” to scena po dacie i rodzaju wpisu, lazy, 714×458', () => {
  for (const [d, o] of [['false', 'true'], ['false', 'false'], ['true', 'true'], ['true', 'false']]) {
    const s = skladnia(d, o), tr = s.B.treningHtml(PLAN, '', 'trener', []), os = s.B.ostatniHtml(LOG(), OST, false), opis = 'dzis ' + d + ', ostatni ' + o;
    if (d === 'true') { assert.match(tr, /^<div class="dn-baner"[^>]*><img /, opis); assert.ok(tr.includes('fetchpriority="high"'), opis); } else { assert.doesNotMatch(tr, /dn-baner|<img [^>]*sceny/, opis); assert.match(tr, /^<div class="dn-gora">/, opis); }
    if (o === 'true') {
      const sc = s.w.BM_SCENY.wybierz('2026-11-24', 'Wybieganie'); assert.match(os, /^<div class="dn-baner"[^>]*data-sc-typ="Wybieganie" data-sc-pilne="0"><img /, opis);
      assert.ok(os.includes('src="' + sc.src + '"') && os.includes('srcset="' + sc.srcset + '"') && os.includes('width="714" height="458"') && os.slice(0, os.indexOf('<div class="dn-gora">')).includes('loading="lazy"'), opis);
    } else { assert.doesNotMatch(os, /dn-baner|assets\/ui\/sceny|dn-pas-karty/, opis); assert.match(os, /^<div class="dn-gora">/, opis); }
    assert.match(os, /<div class="dn-liczby">/, opis); assert.doesNotMatch(os, /dn-pas-karty|karty\/ostatni/, 'cienki pasek z G usunięty');
  }
});

test('(3) cały kafel „Trening na dziś” nie ma obrazu banera, „Ostatni trening” ma, a układ z 505 zostaje: liczby, „Pokaż mapę”, linia trasy ≤ 100 px', async () => {
  const s = strona(); s.w.BM_SCENY = katalog(); s.B.start(); await s.doKonca();
  const t = s.kafel('trening').innerHTML, o = s.kafel('ostatni').innerHTML;
  assert.doesNotMatch(t, /dn-baner|<img [^>]*assets\/ui\/sceny/, 'Trening na dziś bez banera'); assert.match(o, /^<div class="dn-baner"[^>]*><img [^>]*assets\/ui\/sceny\/[^"]+\.webp"/, 'Ostatni trening z banerem sceny');
  assert.match(o, /<div class="dn-liczby">/); assert.match(MODUL, /data-dn="ost-mapa">Pokaż mapę<\/button>/);
  const lin = /\.dn-ost-linia svg\{max-height:(\d+)px!important\}/.exec(MODUL); assert.ok(lin && Number(lin[1]) <= 100, 'linia trasy ≤ 100 px');
  assert.doesNotMatch(MODUL, /dn-pas-karty|pasOstatniegoHtml/, 'cienki pasek z G usunięty z kodu i CSS'); assert.equal(s.B.banerHtml('2026-12-05', 'Tempo', true), '', 'wywołanie bez rodzaju = kafel „Trening na dziś” (wyłączony)');
});

test('(4) katalog scen: dociągany tylko gdy którakolwiek flaga true (jeden skrypt, raz), przy obu false wcale; kolejność kafli bez zmian; bez katalogu baner to sam gradient', () => {
  for (const [d, o, ile] of [['false', 'true', 1], ['true', 'false', 1], ['true', 'true', 1], ['false', 'false', 0]]) {
    const zd = [], s = strona({ modul: KOMB(d, o) }); s.d.head.appendChild = (e) => zd.push(e); s.B.start(); s.B.start();
    assert.equal(zd.filter((x) => x && x.src === 'js/sceny-katalog.js').length, ile, 'dzis ' + d + ', ostatni ' + o);
    if (!ile) assert.ok(!s.korzen.innerHTML.includes('sceny-katalog'));
    assert.deepEqual([...s.korzen.innerHTML.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]), ['trening', 'ostatni', 'trasy', 'ulica', 'spol', 'skroty', 'tydzien', 'lista']);
  }
  const bez = strona(); assert.match(bez.B.ostatniHtml(LOG(), OST, false), /^<div class="dn-baner"[^>]*><\/div><div class="dn-gora">/, 'bez katalogu: sam gradient, jak w 505');
});

test('(5) profil.html: „Masz za sobą zawody?” tylko u siebie i gdy są już jakieś starty; przy pustej liście zostaje przycisk w pustym stanie', () => {
  const a = PROFIL.indexOf('function _pbZawody() {'), kodZ = PROFIL.slice(a, PROFIL.indexOf('function renderPBs(', a));
  const b = PROFIL.indexOf('function renderGoals(ath) {'), kodC = PROFIL.slice(b, PROFIL.indexOf('// Otwórz autocomplete modal', b));
  const bieg = (wlasny, race_goals) => {
    const el = { 'goals-list': { innerHTML: '' }, 'add-goal-btn': { style: {} }, 'pb-zawody': { style: { display: 'none' } } };
    const ctx = { window: { parseRaceGoals: (x) => x || [], icHtml: () => '' }, ikHtml: (n) => '<ik ' + n + '>', document: { getElementById: (id) => el[id] || null }, _isOwnProfile: wlasny, escHtml: (x) => String(x), Date, String, Math };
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
