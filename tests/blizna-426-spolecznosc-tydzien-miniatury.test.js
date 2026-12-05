// Blizna #426 (30.11.2026) — S-B2: suma tygodnia i miniatury zdjęć profilowych na tablicy Społeczności (migracja 20261235, decyzje Filipa 30.11).
//
//   * BAZA: spolecznosc_tablica() = tekst z bazy + pole tydzien (pierwsza strona; te same osoby co zdarzenia PLUS własne treningi pytającego)
//     i pole awatar (znacznik czasu pliku avatars/<id>.jpg.mini w Storage albo null). BEZ nowych kolumn i tabel. Test po skutku:
//     tools/spolecznosc-tablica-test.sh (SPT_Z_MIGRACJA=1 przed wdrożeniem).
//   * MINIATURA: przeglądarka wgrywa ją obok zdjęcia 400 px we WSZYSTKICH trzech miejscach wgrywania; nazwa przechodzi przez politykę
//     wgrywania (id.jpg…) i jest kasowana z kontem (delete-account: avatars/<id>.*). Porażka miniatury niczego nie psuje.
//   * FRONT: zdjęcie na kółku z literą tylko z UUID i dodatniej liczby z bazy, przez safeUrlAttr; kafel tygodnia tylko z pola tydzien
//     (liczy baza, nigdy bieżąca strona), bez pola schowany.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261235_spolecznosc_tydzien_i_miniatury.sql');
const WYC = czytaj('supabase/migrations/20261235_WYCOFANIE_spolecznosc_tydzien_i_miniatury.sql');
const MODUL = czytaj('js/spolecznosc-nowa.mjs');
const KLIENT = czytaj('s' + 'b.js');
const ZAW = czytaj('zawodnik.html'), PROF = czytaj('profil.html');
const funkcja = (t) => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_tablica('), j = t.indexOf('$function$;', i); assert.ok(i >= 0 && j > i); return t.slice(i, j + '$function$'.length); };

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this._html != null ? '' : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; this._html = null; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; this._html = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarzenie(t) { (this._ls[t] || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const obrazy = (e) => wszystkie(e).filter((x) => x.tagName === 'IMG');
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 10, 30, 12, 0, 0).getTime();
const A = '11111111-2222-4333-8444-555555555555', B = '22222222-3333-4444-8555-666666666666';
const BAZA = 'https://projekt.supabase.co/storage/v1/object/public/biegamy-assets/';

function strona(odpowiedzi, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') },
    navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, _logKlienta() {} };
  if (!opcje.bezSafe) win.safeUrlAttr = opcje.safe || ((u) => (u.startsWith('https://projekt.supabase.co/') ? u : ''));
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const kolejka = odpowiedzi.slice(), wywolania = [];
  const sb = { rpc: (n, arg) => { if (n === 'wpisy_uprawnienia') return Promise.resolve({ data: null, error: null }); wywolania.push(arg); return Promise.resolve({ data: kolejka.shift(), error: null }); } };
  if (!opcje.bezStorage) sb.storage = { from: (kubelek) => ({ getPublicUrl: (p) => ({ data: { publicUrl: 'https://projekt.supabase.co/storage/v1/object/public/' + kubelek + '/' + p } }) }) };
  return { win, korzen, wywolania, start: () => win.BM_SPOL.start(korzen, sb) };
}
const z = (id, awatar, h = 10) => ({ rodzaj: 'trening', klucz: 't' + h + String(awatar), id, imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: new Date(2026, 10, 30, h, 0, 0).toISOString(), typ: 'Spokojny', km: 5, awatar });
const dane = (zd, tydzien, dla) => ({ zdarzenia: zd, dalej: null, dla_ciebie: dla || [], tydzien });

test('(1) migracja 20261235: funkcja z bazy + tydzień (z własnymi) + znacznik miniatury; bez nowych kolumn; wycofanie co do znaku', () => {
  const nowa = funkcja(MIG), stara = funkcja(WYC);
  const md5 = crypto.createHash('md5').update(stara + '\n').digest('hex');
  assert.ok(WYC.includes("if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure)) <> '" + md5 + "' then"), 'md5 w wycofaniu = md5 przywracanego tekstu');
  const KTO = '(a.id = v_ja or (a.is_public is true and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))))';
  assert.equal(nowa.split(KTO).length - 1, 2, 'tydzień (treningi i odznaki): własne ALBO publiczni wg filtra');
  assert.ok(nowa.includes("  if p_przed is null then\n    -- km razem: tylko aktywności na nogach"), 'tydzień tylko na pierwszej stronie');
  assert.ok(nowa.includes("'osob', count(distinct l.athlete_id), 'treningow', count(*))"));
  // km razem tylko na nogach (decyzja Filipa 30.11): rodzaje biegowe z is_run_type + spacer, marsz, nordic walking; rower i reszta liczą się do treningów, nie do km
  assert.ok(nowa.includes("sum(l.distance_km) filter (where l.distance_km > 0\n                                and (public.is_run_type(l.training_type) or lower(btrim(l.training_type)) in ('spacer', 'marsz', 'nordic walking')))"), 'km razem: tylko na nogach');
  assert.equal(nowa.split('sum(l.distance_km)').length - 1, 1, 'jedna suma km, ta z filtrem');
  assert.ok(nowa.includes("         and public.spolecznosc_odznaka_jawna(ac.badge_id)\n         and ac.badge_id not like 'bieg-%'\n         and " + KTO), 'odznaki tygodnia: ta sama reguła co na tablicy');
  const MINI = "(select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini')";
  assert.equal(nowa.split(MINI).length - 1, 2, 'miniatura: sam znacznik czasu, w zdarzeniach i w „dla Ciebie”');
  assert.ok(nowa.includes("'dla_ciebie', v_dla, 'tydzien', v_tydz);"));
  // reszta funkcji bez zmian: po zdjęciu wstawek zostaje tekst z bazy
  let bez = nowa.replace('  v_tydz jsonb;\n', '').split(',\n           ' + MINI + ' as awatar').join('').replace(',\n                     ' + MINI + ' as awatar', '')
    .replace("'awatar', o.awatar, ", '').replace("'awatar', x.awatar, ", '').replace(", 'tydzien', v_tydz);", ');');
  const i = bez.indexOf('  -- tydzień (20261235'), j = bez.indexOf("  return jsonb_build_object('zdarzenia'");
  bez = bez.slice(0, i) + bez.slice(j);
  assert.equal(bez, stara, 'poza wstawkami funkcja jest tekstem z bazy (20261234)');
  const SYG = 'spolecznosc_tablica(timestamptz, text, integer, text)', R = 'rev' + 'oke all on function public.', G = 'gr' + 'ant execute on function public.';
  for (const t of [MIG, WYC]) assert.ok(t.includes(R + SYG + ' from public, anon;\n' + G + SYG + ' to authenticated;\n'));
  assert.doesNotMatch(MIG + WYC, new RegExp('alter\\s+table|add\\s+column|cre' + 'ate\\s+table|cre' + 'ate\\s+pol' + 'icy', 'i'), 'bez zmian w tabelach i politykach');
  assert.doesNotMatch(MIG + WYC, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.match(MIG, /select komunikat from _spol_tydzien_komunikat;\ncommit;\n$/); assert.match(MIG, /najpierw 20261234; nic nie zmienione/);
  const runner = czytaj('tools/spolecznosc-tablica-test.sh'), sql = czytaj('tools/spolecznosc-tablica-test.sql');
  assert.match(runner, /SPT_Z_MIGRACJA/);   // od S-B3 runner dokłada kolejną migrację (20261236, blizna-427); asercje 11 i 12 zostają w tym samym teście
  for (const e of ['FAIL 11b', 'FAIL 11c', 'FAIL 11d', 'FAIL 11e', 'FAIL 11f', 'FAIL 11g', 'FAIL 11h', 'FAIL 11j', 'FAIL 11k', 'FAIL 12a', 'FAIL 12b', 'FAIL 12d']) assert.ok(sql.includes("raise exception '" + e), 'test po skutku: ' + e);
});

test('(2) pomocnik wgrywania miniatury: mały plik pod stałą nazwą, upsert, roczna pamięć; za duży, zły id, błąd i wyjątek = false bez szkody', async () => {
  const i = KLIENT.indexOf('  window.AWATAR_MINI = {'), j = KLIENT.indexOf('\n  };\n', KLIENT.indexOf('window.wgrajMiniatureAwatara = async function', i));
  assert.ok(i > 0 && j > i, 'pomocnik w kliencie');
  const srodowisko = (maly, wynik) => {
    const wgrane = [], win = { downscaleImage: async (plik, bok, jakosc) => { win.prosba = [bok, jakosc]; if (maly === 'wyjatek') throw new Error('x'); return maly === 'ten-sam' ? plik : maly; } };
    const sb = { storage: { from: (k) => ({ upload: async (sciezka, dane, opcje) => { wgrane.push({ k, sciezka, dane, opcje }); return wynik || { data: {}, error: null }; } }) } };
    new Function('window', 'sb', KLIENT.slice(i, j + 5))(win, sb);
    return { win, wgrane };
  };
  const plik = { size: 900000, type: 'image/png' }, maly = { size: 3500 };
  let s = srodowisko(maly);
  assert.equal(await s.win.wgrajMiniatureAwatara(A, plik), true);
  assert.deepEqual(s.win.prosba, [120, 0.8]);
  assert.deepEqual(s.wgrane, [{ k: 'biegamy-assets', sciezka: 'avatars/' + A + '.jpg.mini', dane: maly, opcje: { upsert: true, contentType: 'image/jpeg', cacheControl: '31536000' } }]);
  s = srodowisko({ size: 41 * 1024 }); assert.equal(await s.win.wgrajMiniatureAwatara(A, plik), false); assert.equal(s.wgrane.length, 0, 'za duży po zmniejszeniu: nie wgrywamy');
  s = srodowisko(maly); for (const zly of ['', null, 'abc', A + '/../x', "x' or '1'='1"]) assert.equal(await s.win.wgrajMiniatureAwatara(zly, plik), false); assert.equal(s.wgrane.length, 0, 'zły identyfikator');
  s = srodowisko(maly, { data: null, error: { message: 'not authorized' } }); assert.equal(await s.win.wgrajMiniatureAwatara(A, plik), false);
  s = srodowisko('wyjatek'); assert.equal(await s.win.wgrajMiniatureAwatara(A, plik), false, 'wyjątek nie wychodzi na zewnątrz');
  s = srodowisko('ten-sam'); const drobny = { size: 2000, type: 'image/webp' };
  assert.equal(await s.win.wgrajMiniatureAwatara(A, drobny), true); assert.equal(s.wgrane[0].opcje.contentType, 'image/webp', 'plik już mały idzie ze swoim typem');
});

test('(3) nazwa miniatury zgodna z polityką wgrywania i kasowaniem konta; wołana we wszystkich trzech miejscach wgrywania zdjęcia', () => {
  const nazwa = A + '.jpg.mini', czlony = nazwa.split('.');
  assert.equal(czlony[0], A, 'pierwszy człon nazwy = id profilu (polityka biegamy_avatars_insert)');
  assert.ok(['jpg', 'jpeg', 'png', 'webp'].includes(czlony[1]), 'drugi człon = dozwolone rozszerzenie');
  const ef = czytaj('supabase/functions/delete-account/index.ts');
  assert.ok(ef.includes("const av = 'avatars/' + athleteId + '.';"), 'delete-account kasuje każde avatars/<id>.*');
  assert.ok(('avatars/' + nazwa).startsWith('avatars/' + A + '.'));
  const wZaw = [...ZAW.matchAll(/window\.wgrajMiniatureAwatara\(([^)]*)\)/g)].map((m) => m[1]), wProf = [...PROF.matchAll(/window\.wgrajMiniatureAwatara\(([^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(wZaw, ['_athleteId, file', '_athleteId, _obAvatarFile']); assert.deepEqual(wProf, ['_myId, file']);
  const wgrywan = (ZAW + PROF).split("'avatars/' + _athleteId + '.' + ").length - 1 + (PROF.split('`avatars/${_myId}.${prep.ext}`').length - 1);
  assert.equal(wgrywan, 3, 'miejsc wgrywania zdjęcia jest trzy; czwarte musi też wołać miniaturę');
  assert.ok(ZAW.includes("  if (error) { toast('Błąd uploadu: '+error.message); return; }\n  if (window.wgrajMiniatureAwatara) window.wgrajMiniatureAwatara(_athleteId, file);"), 'profil w aplikacji: po udanym wgraniu');
  assert.ok(ZAW.includes("        if (!upErr) {\n          if (window.wgrajMiniatureAwatara) window.wgrajMiniatureAwatara(_athleteId, _obAvatarFile);"), 'pierwsze uruchomienie: po udanym wgraniu');
  assert.ok(PROF.includes("  if (upErr) { showToast('Błąd uploadu: ' + upErr.message); return; }\n  if (window.wgrajMiniatureAwatara) window.wgrajMiniatureAwatara(_myId, file);"), 'strona profilu: po udanym wgraniu');
});

test('(4) zdjęcie na kółku: tylko UUID + dodatnia liczba całkowita z bazy, adres z kubełka przez safeUrlAttr; litera zostaje jako zapas', async () => {
  const s = strona([dane([z(A, 1796077453, 11), z(B, null, 10), z(A, 'x', 9), z(A, -5, 8), z(A, 12.5, 7), z('nie-uuid', 1796077453, 6), z(A, '1796077453"><img', 5)], null, [{ rodzaj: 'obserwuje', id: B, imie: 'Ola', awatar: 77, kiedy: new Date(2026, 10, 30, 11).toISOString() }])]);
  await s.start(); await plukanie();
  const kolka = zKlasa(s.korzen, 'sp-av');
  assert.equal(kolka.length, 8);
  assert.deepEqual(kolka.map((k) => obrazy(k).map((o) => o.getAttribute('src'))[0] || null), [BAZA + 'avatars/' + B + '.jpg.mini?v=77', BAZA + 'avatars/' + A + '.jpg.mini?v=1796077453', null, null, null, null, null, null]);
  const o = obrazy(kolka[1])[0];
  assert.equal(o.getAttribute('loading'), 'lazy'); assert.equal(o.getAttribute('width'), '40'); assert.equal(o.getAttribute('alt'), '');
  assert.equal(kolka[1].textContent, 'Z', 'litera pod zdjęciem');
  o.zdarzenie('error'); assert.equal(obrazy(kolka[1]).length, 0, 'zdjęcie się nie wczytało: zostaje litera');
  for (const opcje of [{ bezSafe: true }, { safe: () => '' }, { bezStorage: true }, { safe: () => { throw new Error('x'); } }]) {
    const b = strona([dane([z(A, 1796077453)], null)], opcje); await b.start(); await plukanie();
    assert.equal(obrazy(zKlasa(b.korzen, 'sp-av')[0]).length, 0, 'bez safeUrlAttr, przy odmowie, bez Storage albo wyjątku: sama litera');
    assert.equal(zKlasa(b.korzen, 'sp-w').length, 1, 'wiersz i tak jest');
  }
});

test('(5) kafel tygodnia: tylko z pola tydzien z bazy; liczby, odmiana, etykieta filtra; bez pola albo przy złych danych schowany', async () => {
  const s = strona([dane([z(A, null)], { km: 1219.2, osob: 31, treningow: 58, odznak: 9 }), dane([], { km: 4.4, osob: 1, treningow: 1, odznak: 0 }), dane([z(A, null)], null)]);
  await s.start(); await plukanie();
  const k = zKlasa(s.korzen, 'sp-tydz')[0];
  assert.equal(k.hidden, false);
  assert.equal(zKlasa(k, 'bmb-etykieta')[0].textContent, 'Społeczność w tym tygodniu');
  assert.equal(zKlasa(k, 'bmb-liczba')[0].textContent, '1 219'); assert.equal(zKlasa(k, 'bmb-jedn')[0].textContent, '\u00a0km razem');
  assert.equal(zKlasa(k, 'sp-tydz-o')[0].textContent, '31 osób · 58 treningów · 9 odznak');
  zKlasa(s.korzen, 'sp-chip')[1].zdarzenie('click'); await plukanie();
  assert.equal(zKlasa(k, 'bmb-etykieta')[0].textContent, 'Obserwowani w tym tygodniu');
  assert.equal(zKlasa(k, 'sp-tydz-o')[0].textContent, '1 osoba · 1 trening', 'odmiana; zero odznak pominięte'); assert.equal(zKlasa(k, 'bmb-liczba')[0].textContent, '4');
  assert.equal(k.hidden, false, 'kafel tygodnia zostaje także przy pustej liście');
  zKlasa(s.korzen, 'sp-chip')[0].zdarzenie('click'); await plukanie();
  assert.equal(k.hidden, true, 'bez pola tydzien (stara baza) kafla nie ma'); assert.equal(k.textContent, '');
  for (const zle of [{ km: 10, osob: 0, treningow: 0, odznak: 0 }, { km: -1, osob: 2, treningow: 2 }, { km: 'x', osob: 2, treningow: 2 }, { osob: 2 }, 'tekst', [1, 2], { km: 5, osob: 2, treningow: -3 }]) {
    const b = strona([dane([z(A, null), z(B, null, 9)], zle, [{ rodzaj: 'obserwuje', id: B, imie: 'Ola', kiedy: new Date(2026, 10, 30, 11).toISOString() }])]); await b.start(); await plukanie();
    assert.equal(zKlasa(b.korzen, 'sp-tydz')[0].hidden, true, 'złe dane tygodnia: ' + JSON.stringify(zle));
    assert.doesNotMatch(b.korzen.textContent, /razem/, 'nigdy suma z bieżącej strony');
  }
});

test('(6) tydzień zostaje po „Pokaż starsze” (druga strona go nie niesie) i wraca z pamięci karty bez sieci', async () => {
  const pierwsza = Object.assign(dane([z(A, null, 11)], { km: 100, osob: 5, treningow: 7, odznak: 1 }), { dalej: { kiedy: new Date(2026, 10, 29, 10).toISOString(), klucz: 'k' } });
  const s = strona([pierwsza, { zdarzenia: [z(B, null, 3)], dalej: null, dla_ciebie: null, tydzien: null }]);
  await s.start(); await plukanie();
  zKlasa(s.korzen, 'sp-starsze')[0].zdarzenie('click'); await plukanie();
  const k = zKlasa(s.korzen, 'sp-tydz')[0];
  assert.equal(zKlasa(s.korzen, 'sp-w').length, 2); assert.equal(k.hidden, false); assert.equal(zKlasa(k, 'bmb-liczba')[0].textContent, '100');
  s.win.navigator.onLine = false; s.win.BM_SPOL._stan().wczytano = 0;
  await s.start(); await plukanie();
  assert.equal(k.hidden, false); assert.equal(zKlasa(k, 'sp-tydz-o')[0].textContent, '5 osób · 7 treningów · 1 odznaka');
  assert.equal(s.wywolania.length, 2, 'bez sieci bez zapytania');
});
