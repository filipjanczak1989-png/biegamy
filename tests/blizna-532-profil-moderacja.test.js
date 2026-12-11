/* blizna-532 (Filip 8.12): „Usuń (moderacja)” także na profilu (profil.html) przy cudzych wpisach, na zasadach blizny 531 ze Społeczności:
   flaga wpisy_uprawnienia().moderator (jedno wywołanie na stronę, nie na wpis), powód opcjonalny do 200 znaków, brak przycisku w DOM przy false,
   własne wpisy bez zmian. Kontrakt bazy z migracji 20261257 (blizna 529). Wycinek zakładki Wpisy wykonywany w atrapie jak w teście 508 (11b). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PROFIL = czytaj('profil.html'), MIG = czytaj('supabase/migrations/20261257_moderacja_spolecznosci.sql'), SAM = czytaj('tests/blizna-532-profil-moderacja.test.js');

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.className = ''; this._ls = {}; this.parentNode = null; this.value = ''; this.disabled = false; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  klik() { (this._ls.click || []).forEach((f) => f({ target: this })); }
  querySelector(sel) { const k = sel.replace(/^\./, ''); return wszystkie(this).slice(1).find((x) => (' ' + x.className + ' ').includes(' ' + k + ' ')) || null; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const zTekstem = (e, t) => wszystkie(e).filter((x) => x.childNodes.some((c) => c.nodeType === 3 && c.data === t));
const plukanie = async () => { for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok)); };
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);   /* uuid składany w locie, bez literału w pliku */
const JA = U('1'), ONA = U('2'), P1 = U('3'), P2 = U('4');
const ok = (data) => ({ data, error: null }), blad = (msg) => ({ data: null, error: { message: msg } });
const MOD = 'Usuń (moderacja)';
const UPR = (m) => ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: true, moderator: m });
const OK_MOD = ok({ ok: true, moderacja: true, zdjecie_w_kolejce: false });
const BEZ_KODU = /[A-Z]{3,}_[A-Z_]+/;

const KOD = PROFIL.slice(PROFIL.indexOf('var _wpisyLista = []'), PROFIL.indexOf('/* blizna-500 (Profil B paczka 4)'));
function profil({ wlasny = false, zalogowany = true, odp = {} } = {}) {
  const kontener = new El('div'); const wolania = [], dymki = [];
  const ctx = { document: { getElementById: (id) => (id === 'posts-container' ? kontener : null), createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t) }, location: { href: '' },
    Promise, Array, Math, Number, String, isNaN, Date, encodeURIComponent,
    _targetId: wlasny ? JA : ONA, _myId: zalogowany ? JA : null, _isOwnProfile: wlasny, _feedFilter: 'wpisy', showToast: (t) => dymki.push(t), potwierdz: async () => true, window: {},
    sb: { rpc: async (n, a) => { wolania.push([n, JSON.parse(JSON.stringify(a || {}))]); const o = odp[n]; return typeof o === 'function' ? o(a) : o; } } };
  vm.runInNewContext(KOD, ctx);
  return { kontener, wolania, dymki, ctx, rpc: (n) => wolania.filter((w) => w[0] === n), karty: () => zKlasa(kontener, 'pb-wpis') };
}
const w = (id, d = {}) => Object.assign({ id, klucz: 'p:' + id, tresc: 'Tekst', zdjecie_sciezka: null, kiedy: '2026-12-05T10:00:00Z', brawa: 0, ja: false, ukryty: false, komentarze: 0 }, d);
const przycisk = (k, t) => zKlasa(k, 'pb-wpis-usun').concat(zKlasa(k, 'pb-wpis-kom')).find((x) => x.textContent === t);
async function wczytaj(opcje) { const s = profil(opcje); await s.ctx.loadWpisy(false); await plukanie(); return s; }

test('(1) kontrakt z 20261257 i jedno wywołanie uprawnień: wpisy_uprawnienia raz na stronę (także po „Pokaż starsze” i ponownym wczytaniu), nie na wpis', async () => {
  assert.match(MIG, /function public\.wpis_usun\(p_wpis_id uuid, p_powod text default null\)/);
  assert.match(MIG, /'moderator', public\.wpisy_moderator_dla\(p_uid\)/);
  assert.match(MIG, /MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków/);
  assert.equal((PROFIL.match(/rpc\('wpisy_uprawnienia'\)/g) || []).length, 1, 'jedno miejsce wywołania w profilu');
  const s = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: async (a) => ok({ wpisy: a.p_przed ? [w(P2)] : [w(P1)], dalej: a.p_przed ? null : '2026-12-05T09:00:00Z' }) } });
  zKlasa(s.kontener, 'pb-wpisy-wiecej')[0].klik(); await plukanie();
  await s.ctx.loadWpisy(false); await plukanie();
  assert.equal(s.rpc('wpisy_uprawnienia').length, 1); assert.equal(s.rpc('wpisy_osoby').length, 3);
  assert.deepEqual(s.rpc('wpisy_uprawnienia')[0], ['wpisy_uprawnienia', {}]);
});

test('(2) bez wywołania uprawnień na własnym profilu i bez zalogowanego konta; tam nie ma też przycisku moderacji', async () => {
  for (const o of [{ wlasny: true }, { zalogowany: false }]) {
    const s = await wczytaj(Object.assign({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1, { ja: !!o.wlasny })], dalej: null }) } }, o));
    assert.equal(s.rpc('wpisy_uprawnienia').length, 0, JSON.stringify(o)); assert.equal(zTekstem(s.kontener, MOD).length, 0);
  }
  const moj = await wczytaj({ wlasny: true, odp: { wpisy_osoby: ok({ wpisy: [w(P1, { ja: true })], dalej: null }) } });
  assert.deepEqual(zKlasa(moj.kontener, 'pb-wpis-usun').map((x) => x.textContent), ['Usuń'], 'własny wpis: zwykłe Usuń bez zmian');
  /* nawet z flagą moderatora w pamięci strony: własny profil i własny wpis nigdy nie dostają przycisku moderacji */
  const mojZFlaga = profil({ wlasny: true, odp: { wpisy_osoby: ok({ wpisy: [w(P1, { ja: true }), w(P2, { ja: false })], dalej: null }) } });
  mojZFlaga.ctx._wpisyModerator = true; await mojZFlaga.ctx.loadWpisy(false); await plukanie();
  assert.equal(zTekstem(mojZFlaga.kontener, MOD).length, 0, 'własny profil');
  const mojNaCudzym = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1, { ja: true }), w(P2)], dalej: null }) } });
  assert.equal(zTekstem(mojNaCudzym.karty()[0], MOD).length, 0, 'wpis oznaczony przez bazę jako mój'); assert.equal(zTekstem(mojNaCudzym.karty()[1], MOD).length, 1);
});

test('(3) cudzy profil: moderator widzi „Usuń (moderacja)”; moderator false, brak pola albo błąd uprawnień = przycisku nie ma w DOM', async () => {
  const s = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1), w(P2)], dalej: null }) } });
  assert.equal(zTekstem(s.kontener, MOD).length, 2); assert.equal(zTekstem(s.kontener, 'Usuń').length, 0, 'bez zwykłego Usuń przy cudzych');
  for (const u of [UPR(false), UPR('true'), UPR(1), ok({ moze_tekst: true }), blad('coś'), { data: { moderator: true }, error: { message: 'coś' } }, undefined]) {
    const z = await wczytaj({ odp: { wpisy_uprawnienia: u, wpisy_osoby: ok({ wpisy: [w(P1)], dalej: null }) } });
    assert.equal(z.karty().length, 1); assert.equal(zTekstem(z.kontener, MOD).length, 0, JSON.stringify(u)); assert.equal(zKlasa(z.kontener, 'pb-wpis-usun').length, 0);
  }
  const rzucone = await wczytaj({ odp: { wpisy_uprawnienia: () => { throw new Error('sieć'); }, wpisy_osoby: ok({ wpisy: [w(P1)], dalej: null }) } });
  assert.equal(rzucone.karty().length, 1, 'błąd uprawnień nie psuje listy'); assert.equal(zTekstem(rzucone.kontener, MOD).length, 0);
});

test('(4) potwierdzenie z jednym polem powodu (tekst, maxlength 200, nieobowiązkowe); bez powodu rpc tylko z id; wpis znika, „Usunięto (moderacja).”', async () => {
  const s = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1), w(P2)], dalej: null }), wpis_usun: OK_MOD } });
  const k = s.karty()[0]; przycisk(k, MOD).klik(); przycisk(k, MOD).klik();
  const p = zKlasa(k, 'pb-wpis-modp'); assert.equal(p.length, 1, 'drugie dotknięcie nie dubluje panelu');
  assert.match(p[0].textContent, /Usunąć ten wpis jako moderator\? Zniknie na stałe dla wszystkich\./);
  const pola = zKlasa(p[0], 'pb-wpis-mod-powod'); assert.equal(pola.length, 1); assert.equal(pola[0].tagName, 'INPUT');
  assert.equal(pola[0].getAttribute('type'), 'text'); assert.equal(pola[0].getAttribute('maxlength'), '200'); assert.equal(pola[0].getAttribute('required'), null);
  assert.match(zKlasa(p[0], 'pb-wpis-mod-l')[0].textContent, /nieobowiązkowy, do 200 znaków/);
  assert.equal(s.rpc('wpis_usun').length, 0, 'najpierw potwierdzenie');
  przycisk(p[0], 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1 }]]); assert.equal(s.karty().length, 1); assert.deepEqual(s.dymki, ['Usunięto (moderacja).']);
});

test('(5) z powodem: p_powod bez spacji na brzegach; 200 znaków przechodzi, 201 bez rpc z komunikatem; „Anuluj” zamyka panel bez rpc', async () => {
  const s = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1), w(P2)], dalej: null }), wpis_usun: OK_MOD } });
  let k = s.karty()[0]; przycisk(k, MOD).klik(); let p = zKlasa(k, 'pb-wpis-modp')[0];
  przycisk(p, 'Anuluj').klik(); assert.equal(zKlasa(k, 'pb-wpis-modp').length, 0); assert.equal(s.rpc('wpis_usun').length, 0);
  przycisk(k, MOD).klik(); p = zKlasa(k, 'pb-wpis-modp')[0];
  zKlasa(p, 'pb-wpis-mod-powod')[0].value = 'ą'.repeat(201); przycisk(p, 'Tak, usuń').klik(); await plukanie();
  assert.equal(s.rpc('wpis_usun').length, 0); assert.match(s.dymki.at(-1), /najwyżej 200 znaków\. Nic nie zostało usunięte/); assert.equal(s.karty().length, 2);
  zKlasa(p, 'pb-wpis-mod-powod')[0].value = '  ' + 'ą'.repeat(200) + ' '; przycisk(p, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1, p_powod: 'ą'.repeat(200) }]]);
  k = s.karty()[0]; przycisk(k, MOD).klik(); p = zKlasa(k, 'pb-wpis-modp')[0]; zKlasa(p, 'pb-wpis-mod-powod')[0].value = ' spam '; przycisk(p, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun')[1], ['wpis_usun', { p_wpis_id: P2, p_powod: 'spam' }]); assert.equal(s.karty().length, 0);
});

test('(6) błędy po ludzku, bez kodów: powód za długi, sieć i inne zostawiają wpis; brak wpisu = znika z profilu', async () => {
  const przypadki = [
    [blad('MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków'), /najwyżej 200 znaków\. Nic nie zostało usunięte/, 1],
    [blad('TypeError: Failed to fetch'), /Bez internetu\. Wpis nie został usunięty/, 1],
    [() => { throw new Error('przerwane'); }, /Bez internetu/, 1],
    [blad('coś innego'), /Nie udało się usunąć wpisu/, 1],
    [blad('WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój'), /Tego wpisu nie ma już na profilu/, 0],
  ];
  for (const [odp, re, zostaje] of przypadki) {
    const s = await wczytaj({ odp: { wpisy_uprawnienia: UPR(true), wpisy_osoby: ok({ wpisy: [w(P1)], dalej: null }), wpis_usun: odp } });
    const k = s.karty()[0]; przycisk(k, MOD).klik(); const tak = przycisk(zKlasa(k, 'pb-wpis-modp')[0], 'Tak, usuń'); tak.klik(); await plukanie();
    assert.match(s.dymki.at(-1), re); assert.equal(s.karty().length, zostaje); for (const d of s.dymki) assert.doesNotMatch(d, BEZ_KODU, d);
    if (zostaje) assert.equal(tak.disabled, false, 'po błędzie można spróbować jeszcze raz');
  }
});

test('(7) autor na własnym profilu bez zmian: confirm, rpc tylko z id, „Wpis usunięty”; treść i pola tylko przez textContent / setAttribute', async () => {
  const s = await wczytaj({ wlasny: true, odp: { wpisy_osoby: ok({ wpisy: [w(P1, { ja: true })], dalej: null }), wpis_usun: ok({ ok: true, zdjecie_sciezka: null }) } });
  przycisk(s.karty()[0], 'Usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1 }]]); assert.deepEqual(s.dymki, ['Wpis usunięty']);
  const blok = PROFIL.slice(PROFIL.indexOf('/* blizna-532'), PROFIL.indexOf('function _wpisyRysuj('));
  assert.ok(blok.length > 500); assert.doesNotMatch(blok, /innerHTML|insertAdjacentHTML|outerHTML/);
  assert.match(PROFIL, /\.pb-wpis-modp\{/); assert.match(PROFIL, /\.pb-wpis-mod-powod\{min-height:44px/);
});

test('(8) bez id i e-maili: wycinek profilu i ten test nie zawierają literału uuid ani adresu e-mail', () => {
  const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, MAIL = /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i;
  for (const [n, t] of [['wycinek', KOD], ['test', SAM]]) { assert.doesNotMatch(t, UUID, n); assert.doesNotMatch(t, MAIL, n); }
});
