// Blizna #484 (3.12.2026) — jeden katalog odznak i nowe grafiki.
//
// Do 3.12 lista odznak żyła w DWÓCH kopiach: odznaki.html (144) i zawodnik.html (123). Kopie rozjechały się już raz (12.08:
// wspólnych 64), a 10 pozycji „bez reguły” zawodnik.html dalej pokazywał jako do zdobycia. Teraz lista jest w js/odznaki-katalog.js,
// a strony tylko go dołączają. Ten test pilnuje, żeby druga kopia nie wróciła i żeby obrazy szły przez jedną funkcję:
// nowa grafika (assets/ui/odznaki, 96/144/256) albo stara z biegamy-assets/badges jako zapas (decyzja Filipa 3.12).
// Poziomy: rodziny progów ze WSPÓLNĄ nową grafiką dostają pierścień w kodzie (brąz, srebro, złoto, platyna), powyżej 4 progów kropki.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const KAT = czytaj('js/odznaki-katalog.js');
const STARY = 'https://filipjanczak1989-png.github.io/biegamy-assets/badges/';

/** Katalog w osobnym kontekście: { BADGES, GRAFIKI, RODZINY, w } (w = window z funkcjami). */
function zaladuj() {
  const c = { window: {} };
  vm.createContext(c);
  vm.runInContext(KAT + '\n;this.__k = { BADGES, GRAFIKI: BM_ODZNAKI_GRAFIKI, RODZINY: BM_ODZNAKI_RODZINY };', c);
  return Object.assign(c.__k, { w: c.window });
}

test('(1) jedna lista: tylko js/odznaki-katalog.js definiuje BADGES; strony go dołączają przed swoimi skryptami; SW ma go w precache', () => {
  assert.equal((KAT.match(/const BADGES\s*=\s*\[/g) || []).length, 1);
  const pliki = [];
  const chodz = (d) => { for (const f of fs.readdirSync(path.join(KORZEN, d), { withFileTypes: true })) {
    if (['node_modules', '.git', 'tests', 'supabase', 'tools', 'docs'].includes(f.name)) continue;
    const p = path.join(d, f.name); if (f.isDirectory()) chodz(p); else if (/\.(html|js|mjs)$/.test(f.name)) pliki.push(p.replace(/\\/g, '/'));
  } };
  chodz('.');
  const kopie = pliki.filter((p) => p !== 'js/odznaki-katalog.js' && /\bBADGES\s*=\s*\[/.test(czytaj(p)));
  assert.deepEqual(kopie, [], 'druga lista odznak: ' + kopie.join(', '));
  for (const strona of ['zawodnik.html', 'odznaki.html', 'wyzwania.html']) {
    const h = czytaj(strona), tag = h.indexOf('<script src="js/odznaki-katalog.js"></script>');
    assert.ok(tag > 0, strona + ': nie dołącza katalogu');
    const pierwszyInline = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].find((m) => /\bBADGES\b|bmOdznaka/.test(m[1]));
    assert.ok(pierwszyInline && pierwszyInline.index > tag, strona + ': katalog musi być przed skryptem, który używa BADGES');
  }
  assert.ok(czytaj('sw.js').includes("'/js/odznaki-katalog.js',"), 'katalog w precache SW (strony działają offline)');
});

test('(2) katalog: 144 odznaki, id ASCII i bez dubli, 31 bez_reguly; zawodnik.html i odznaki.html pokazują tylko te z regułą', () => {
  const { BADGES } = zaladuj();
  assert.equal(BADGES.length, 144);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, 144);
  assert.ok(BADGES.every((b) => /^[a-z0-9_]+$/.test(b.id)));
  assert.equal(BADGES.filter((b) => b.bez_reguly).length, 31);
  const z = czytaj('zawodnik.html');
  assert.match(z, /const _WID = BADGES\.filter\(b => !b\.bez_reguly\);/);
  assert.match(z, /\$\{_WID\.length - earned\} pozostało/, 'licznik „pozostało” liczy tylko widoczne');
  assert.doesNotMatch(z, /BADGES\.length - earned/);
  assert.match(czytaj('odznaki.html'), /const KATALOG = \(\) => BADGES\.filter\(b => !b\.bez_reguly\)/);
});

test('(3) grafiki: każda zmapowana ma 96/144/256 w assets/ui/odznaki (WebP, małe), żadnej sieroty, mapowanie wskazuje odznaki z katalogu', () => {
  const { BADGES, GRAFIKI } = zaladuj();
  const ids = new Set(BADGES.map((b) => b.id)), uzyte = new Set(Object.values(GRAFIKI));
  assert.equal(Object.keys(GRAFIKI).length, 40, '31 pewnych (484) + 8 przyjętych 3.12 02:05 + poranek_5 (484b)');
  for (const id of Object.keys(GRAFIKI)) assert.ok(ids.has(id), 'grafika dla odznaki spoza katalogu: ' + id);
  const LIMIT = { 96: 8000, 144: 15000, 256: 36000 };
  for (const p of uzyte) for (const r of [96, 144, 256]) {
    const f = path.join(KORZEN, 'assets/ui/odznaki', p + '-' + r + '.webp');
    assert.ok(fs.existsSync(f), 'brak pliku ' + p + '-' + r);
    const b = fs.readFileSync(f);
    assert.equal(b.slice(0, 4).toString(), 'RIFF'); assert.equal(b.slice(8, 12).toString(), 'WEBP');
    assert.ok(b.length <= LIMIT[r], p + '-' + r + ': ' + b.length + ' B');
  }
  for (const f of fs.readdirSync(path.join(KORZEN, 'assets/ui/odznaki'))) {
    const m = /^(.+)-(96|144|256)\.webp$/.exec(f);
    assert.ok(m && uzyte.has(m[1]), 'sierota w assets/ui/odznaki: ' + f);
  }
});

test('(4) bmOdznakaSrc: nowa grafika wg wyświetlanego boku, reszta stara z biegamy-assets; srcset tylko dla nowych', () => {
  const { w } = zaladuj();
  assert.equal(w.bmOdznakaSrc('pierwsza_5tka', 56), 'assets/ui/odznaki/dystans-5-96.webp');
  assert.equal(w.bmOdznakaSrc('pierwsza_5tka', 96), 'assets/ui/odznaki/dystans-5-96.webp');
  assert.equal(w.bmOdznakaSrc('pierwsza_5tka', 97), 'assets/ui/odznaki/dystans-5-144.webp');
  assert.equal(w.bmOdznakaSrc('pierwsza_5tka', 144), 'assets/ui/odznaki/dystans-5-144.webp');
  assert.equal(w.bmOdznakaSrc('pierwsza_5tka', 145), 'assets/ui/odznaki/dystans-5-256.webp');
  assert.equal(w.bmOdznakaSrc('dystans_50', 56), STARY + 'dystans_50.webp', 'bez nowej grafiki: zapas');
  assert.equal(w.bmOdznakaSrc('a b"<', 56), STARY + 'a%20b%22%3C.webp', 'id kodowane w adresie');
  assert.equal(w.bmOdznakaSrc('__proto__', 56), STARY + '__proto__.webp', 'klucz prototypu nie udaje grafiki');
  assert.equal(w.bmOdznakaSrcset('dystans_50', 56), '');
  assert.equal(w.bmOdznakaSrcset('pierwsza_5tka', 48), 'assets/ui/odznaki/dystans-5-96.webp 2x, assets/ui/odznaki/dystans-5-144.webp 3x, assets/ui/odznaki/dystans-5-256.webp 5.33x');
  assert.equal(w.bmOdznakaSrc('po_kontuzji', 56), 'assets/ui/odznaki/regularnosc-powrot-96.webp', 'próg rodziny bez własnej grafiki bierze grafikę rodziny');
});

test('(5) poziomy (484b): rodziny powrót / tempo / krąg; wstążka z numerem i kolorem metalu; poza rodziną bez wstążki; powyżej 4 progów platyna z kolejnym numerem', () => {
  const { w, RODZINY } = zaladuj();
  assert.equal(JSON.stringify(RODZINY), JSON.stringify({ powrot: ['wracam_do_gry', 'powrot_silniejszy', 'po_kontuzji'], tempo: ['sub_5min_km', 'sub_4min_km', 'sub_3_30_km'], krag: ['pierwszy_kumpel', 'krag_5', 'krag_25', 'krag_50'] }));
  assert.equal(['wracam_do_gry', 'powrot_silniejszy', 'po_kontuzji'].map((id) => w.bmOdznakaPoziom(id).nazwa).join(), 'brąz,srebro,złoto');
  assert.equal(['pierwszy_kumpel', 'krag_5', 'krag_25', 'krag_50'].map((id) => w.bmOdznakaPoziom(id).nazwa).join(), 'brąz,srebro,złoto,platyna');
  assert.match(w.bmOdznakaWstazka('powrot_silniejszy'), /^<span class="bm-odz-wst" role="img" aria-label="poziom 2 z 3, srebro" style="[^"]*clip-path:polygon[^"]*background:#c4cbd3">2<\/span>$/);
  assert.match(w.bmOdznakaWstazka('wracam_do_gry'), /background:#b87333">1<\/span>$/);
  for (const id of ['pierwsza_5tka', 'dwucyfrowy', 'half_marathon', 'maratonczyk', 'streak_7', 'streak_30', 'dystans_50']) assert.equal(w.bmOdznakaWstazka(id), '', id + ': osobna grafika na próg albo bez rodziny — bez wstążki');
  assert.equal(w.bmOdznakaPoziom('pierwsza_5tka'), null);
  assert.equal(w.bmOdznakaKsztalt('pierwsza_5tka'), 'border-radius:50%;', 'nowa grafika jest okrągła: ramka i poświata też');
  assert.equal(w.bmOdznakaKsztalt('dystans_50'), '', 'stara grafika zostaje kwadratowa');
  assert.equal(w.bmOdznakaKsztalt('po_kontuzji'), 'border-radius:50%;', 'próg rodziny z grafiką rodziny');
  assert.equal(w.bmOdznakaSrc('krag_50', 56), 'assets/ui/odznaki/spolecznosc-pierwszy-znajomy-96.webp', 'krąg: grafika rodziny');
  assert.equal(w.bmOdznakaSrc('sub_3_30_km', 56), 'assets/ui/odznaki/teren-szybkosc-96.webp', 'tempo: grafika rodziny');
  RODZINY.proba = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  assert.equal(['p4', 'p5', 'p6'].map((id) => w.bmOdznakaPoziom(id).nazwa).join(), 'platyna,platyna,platyna');
  assert.match(w.bmOdznakaWstazka('p6'), /aria-label="poziom 6 z 6, platyna"[^>]*>6<\/span>$/);
});

test('(6) bmOdznakaUstawPoziom: kształt i wstążka przy obrazku arkusza; zmiana odznaki podmienia, bez rodziny i sekret ZDEJMUJĄ wstążkę', () => {
  const { w } = zaladuj();
  const doc = { el: {}, getElementById(id) { return this.el[id] || null; }, createElement() { return { style: {}, attrs: {}, textContent: '', setAttribute(k, v) { this.attrs[k] = v; } }; } };
  const rodzic = { dzieci: [], insertBefore(e) { this.dzieci.push(e); doc.el[e.id] = e; e.parentNode = rodzic; }, removeChild(e) { this.dzieci = this.dzieci.filter((x) => x !== e); delete doc.el[e.id]; } };
  const img = { id: 'bd-img', style: { borderRadius: '18px' }, dataset: {}, ownerDocument: doc, parentNode: rodzic, nextSibling: null };
  w.bmOdznakaUstawPoziom(img, 'powrot_silniejszy');
  assert.equal(img.style.borderRadius, '50%');
  assert.equal(rodzic.dzieci.length, 1);
  const e = rodzic.dzieci[0];
  assert.equal([e.id, e.textContent, e.attrs['aria-label']].join('|'), 'bd-img-wst|2|poziom 2 z 3, srebro');
  assert.match(e.style.cssText, /background:#c4cbd3$/);
  w.bmOdznakaUstawPoziom(img, 'po_kontuzji');
  assert.equal(rodzic.dzieci.length, 1, 'ten sam węzeł, bez drugiej wstążki');
  assert.equal(rodzic.dzieci[0].textContent, '3');
  w.bmOdznakaUstawPoziom(img, 'pierwsza_5tka');
  assert.equal(rodzic.dzieci.length, 0, 'nowa grafika bez rodziny: bez wstążki');
  assert.equal(img.style.borderRadius, '50%');
  w.bmOdznakaUstawPoziom(img, 'dystans_50');
  assert.equal(img.style.borderRadius, '18px', 'stara grafika: promień wraca do pierwotnego');
  w.bmOdznakaUstawPoziom(img, 'krag_25'); w.bmOdznakaUstawPoziom(img, null);
  assert.equal(rodzic.dzieci.length, 0, 'sekret: bez wstążki');
  assert.equal(img.style.borderRadius, '18px');
  w.bmOdznakaUstawPoziom(null, 'po_kontuzji');   // brak węzła: bez wyjątku
  w.bmOdznakaUstawPoziom({ id: 'x', style: {}, dataset: {}, ownerDocument: doc, parentNode: null }, 'po_kontuzji');   // poza dokumentem: bez wyjątku
});

test('(7) każde miejsce z obrazkiem odznaki idzie przez katalog; arkusz i okienko czyszczą srcset PRZED nowym obrazem', () => {
  const z = czytaj('zawodnik.html'), o = czytaj('odznaki.html'), wy = czytaj('wyzwania.html');
  for (const [n, h] of [['zawodnik.html', z], ['odznaki.html', o], ['wyzwania.html', wy]]) {
    assert.ok(!h.includes('biegamy-assets/badges/'), n + ': adres starej grafiki z pominięciem katalogu');
    assert.ok(!/BASE_URL\s*\+|\$\{BASE_URL\}|\$\{BASE\}\$\{/.test(h), n + ': obraz składany ręcznie');
  }
  const karta = '<img src="${window.bmOdznakaSrc(ch.badge, 48)}" srcset="${window.bmOdznakaSrcset(ch.badge, 48)}"';
  assert.ok(z.includes(karta) && wy.includes(karta), 'karty wyzwań w obu stronach tak samo');
  const przed = (h, a, b) => { const i = h.indexOf(a), j = h.indexOf(b, i); assert.ok(i > 0 && j > i, a + ' przed ' + b); };
  przed(z, "_pi.removeAttribute('srcset');", "_pi.src = window.bmOdznakaSrc(badge.id, 120);");
  przed(z, "document.getElementById('bd-img').removeAttribute('srcset');", "document.getElementById('bd-img').src = '';");
  przed(z, "_bi.removeAttribute('srcset');", "_bi.src = window.bmOdznakaSrc(badge.id, 120);");
  assert.ok(z.includes("window.BM_ODZNAKI_AKCJI.ustawObraz(_pi, badge.id, true)"), 'odznaka akcji też po wyczyszczeniu srcset');
  przed(o, "img.removeAttribute('srcset');", "img.src = '';");
  przed(o, "img.removeAttribute('srcset');", "img.src = window.bmOdznakaSrc(badge.id, 120);");
  assert.ok(o.includes("window.bmOdznakaUstawPoziom(img, isHidden && !earned ? null : badge.id);"));
  assert.ok(z.includes("window.bmOdznakaUstawPoziom(_bi, badge.id);") && z.includes("window.bmOdznakaUstawPoziom(document.getElementById('bd-img'), null);"));
  for (const [n, h] of [['zawodnik.html', z], ['odznaki.html', o]]) assert.ok(!/bmOdznakaPierscien|bmOdznakaKropki|bmOdznakaUstawPierscien|_odzPier/.test(h), n + ': pierścień albo kropki wróciły (484b: wstążka)');
});

test('(8) siatki: nowa grafika z srcset, okrągła, ze wstążką poziomu; odznaki akcji bez zmian (własny moduł)', () => {
  const z = czytaj('zawodnik.html'), o = czytaj('odznaki.html');
  assert.ok(z.includes("window.bmOdznakaSrc(b.id, 60)}\"${_O && _O.czyAkcyjna(b.id) ? '' : ` srcset=\"${window.bmOdznakaSrcset(b.id, 60)}\" style=\"${window.bmOdznakaKsztalt(b.id)}\"`}"));
  assert.ok(z.includes('box-shadow:0 0 12px ${col}55;${window.bmOdznakaKsztalt(badge.id)}" loading="lazy">'), 'wpis w aktywności: okrągła poświata');
  for (const h of [z, czytaj('wyzwania.html')]) assert.ok(h.includes('border-radius:10px;flex-shrink:0;${window.bmOdznakaKsztalt(ch.badge)}${earned?'), 'karta wyzwania: okrągła poświata');
  assert.ok(o.includes('display:block;${_odzKsz(b.id)}"') && o.includes('brightness(0.4);display:block;${_odzKsz(b.id)}"'), 'siatki odznak: okrągły kształt nowych grafik');
  assert.ok(z.includes("window.bmOdznakaUstawPoziom(_pi, window.BM_ODZNAKI_AKCJI && window.BM_ODZNAKI_AKCJI.czyAkcyjna(badge.id) ? null : badge.id);"), 'okienko nowej odznaki: kształt i wstążka');
  assert.ok(z.includes("${_O && _O.czyAkcyjna(b.id) ? '' : window.bmOdznakaWstazka(b.id)}"), 'siatka w zawodniku: wstążka');
  assert.ok(o.includes("${isHidden ? '' : _odzWst(b.id)}<div style=\"font-size:8px;"), 'do zdobycia: wstążka, ale nie przy sekrecie');
  assert.match(o, /const _odzSrc = \(id, bok\) => \(_OA\(\) && _OA\(\)\.czyAkcyjna\(id\)\) \? _OA\(\)\.src\(id\) : window\.bmOdznakaSrc\(id, bok \|\| 56\);/);
  assert.ok(o.includes('srcset="${_odzSet(b.id, 56)}"') && o.includes('srcset="${_odzSet(b.id, 40)}"'));
  assert.ok(o.includes("const _odzSet = (id, bok) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaSrcset(id, bok || 56);"));
  assert.ok(o.includes("const _odzWst = (id) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaWstazka(id);"));
  assert.ok(o.includes("const _odzKsz = (id) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaKsztalt(id);"));
  assert.ok(o.includes('</div>${_odzWst(b.id)}'), 'zdobyte: wstążka pod obrazkiem');
});

test('(9) kopia nazw dla funkcji Edge powstaje z katalogu (tools/kopie-okienka.js) i ma te same pary co katalog', async () => {
  assert.ok(czytaj('tools/kopie-okienka.js').includes("fs.readFileSync(K + '/js/odznaki-katalog.js', 'utf8')"));
  const { BADGES } = zaladuj();
  const N = await import(require('node:url').pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/odznaki-nazwy.mjs')).href);
  assert.deepEqual(N.NAZWY_ODZNAK, Object.fromEntries(BADGES.map((b) => [b.id, b.name])));
});
