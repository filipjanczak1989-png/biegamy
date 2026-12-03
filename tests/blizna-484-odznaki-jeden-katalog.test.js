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
  assert.equal(Object.keys(GRAFIKI).length, 31, 'tylko mapowania PEWNE z planszy 3.12 (prawdopodobne czekają na OK Filipa)');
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

test('(5) poziomy: rodzina „powrót” brąz → srebro → złoto; poza rodziną bez pierścienia; ponad 4 progi kropki, od 4. progu platyna', () => {
  const { w, RODZINY } = zaladuj();
  assert.equal(JSON.stringify(RODZINY), JSON.stringify({ powrot: ['wracam_do_gry', 'powrot_silniejszy', 'po_kontuzji'] }));
  assert.equal(['wracam_do_gry', 'powrot_silniejszy', 'po_kontuzji'].map((id) => w.bmOdznakaPoziom(id).nazwa).join(), 'brąz,srebro,złoto');
  assert.equal(w.bmOdznakaPierscien('wracam_do_gry'), 'outline:3px solid #b87333;outline-offset:2px;border-radius:50%;');
  assert.equal(w.bmOdznakaPierscien('pierwsza_5tka'), '', 'rodzina z osobną grafiką na próg (albo bez rodziny): bez pierścienia');
  assert.equal(w.bmOdznakaKsztalt('pierwsza_5tka'), 'border-radius:50%;', 'nowa grafika jest okrągła: ramka i poświata też');
  assert.equal(w.bmOdznakaKsztalt('dystans_50'), '', 'stara grafika zostaje kwadratowa');
  assert.equal(w.bmOdznakaKsztalt('po_kontuzji'), 'border-radius:50%;', 'próg rodziny z grafiką rodziny');
  assert.equal(w.bmOdznakaPoziom('pierwsza_5tka'), null);
  assert.equal(w.bmOdznakaKropki('po_kontuzji'), '', '3 progi: bez kropek');
  RODZINY.cztery = ['c1', 'c2', 'c3', 'c4'];
  assert.equal(w.bmOdznakaKropki('c4'), '', '4 progi: sam pierścień, bez kropek');
  RODZINY.proba = ['p1', 'p2', 'p3', 'p4', 'p5'];
  assert.equal([w.bmOdznakaPoziom('p4').nazwa, w.bmOdznakaPoziom('p5').nazwa].join(), 'platyna,platyna');
  const k = w.bmOdznakaKropki('p2');
  assert.equal((k.match(/<i /g) || []).length, 5);
  assert.equal((k.match(/background:#c4cbd3/g) || []).length, 2, 'dwie pełne kropki w kolorze poziomu');
  assert.match(k, /aria-label="poziom 2 z 5"/);
});

test('(6) bmOdznakaUstawPierscien: ustawia na rodzinie i ZDEJMUJE po przejściu na inną odznakę (jeden węzeł arkusza)', () => {
  const { w } = zaladuj();
  const img = { style: { borderRadius: '18px' }, dataset: {} };
  w.bmOdznakaUstawPierscien(img, 'powrot_silniejszy');
  assert.equal([img.style.outline, img.style.outlineOffset, img.style.borderRadius].join('|'), '3px solid #c4cbd3|2px|50%');
  w.bmOdznakaUstawPierscien(img, 'pierwsza_5tka');
  assert.equal([img.style.outline, img.style.outlineOffset, img.style.borderRadius].join('|'), '||50%', 'nowa grafika bez rodziny: okrągła, bez pierścienia');
  w.bmOdznakaUstawPierscien(img, 'dystans_50');
  assert.equal([img.style.outline, img.style.outlineOffset, img.style.borderRadius].join('|'), '||18px', 'stara grafika: promień wraca do pierwotnego');
  w.bmOdznakaUstawPierscien(img, 'po_kontuzji'); w.bmOdznakaUstawPierscien(img, null);
  assert.equal(img.style.outline, '', 'sekret: bez pierścienia');
  w.bmOdznakaUstawPierscien(null, 'po_kontuzji');   // brak węzła: bez wyjątku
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
  assert.ok(o.includes("window.bmOdznakaUstawPierscien(img, isHidden && !earned ? null : badge.id);"));
  assert.ok(z.includes("window.bmOdznakaUstawPierscien(_bi, badge.id);") && z.includes("window.bmOdznakaUstawPierscien(document.getElementById('bd-img'), null);"));
});

test('(8) siatki: nowa grafika z srcset i pierścieniem; odznaki akcji bez zmian (własny moduł)', () => {
  const z = czytaj('zawodnik.html'), o = czytaj('odznaki.html');
  assert.ok(z.includes("window.bmOdznakaSrc(b.id, 60)}\"${_O && _O.czyAkcyjna(b.id) ? '' : ` srcset=\"${window.bmOdznakaSrcset(b.id, 60)}\" style=\"${window.bmOdznakaKsztalt(b.id)}${window.bmOdznakaPierscien(b.id)}\"`}"));
  assert.ok(z.includes('box-shadow:0 0 12px ${col}55;${window.bmOdznakaKsztalt(badge.id)}" loading="lazy">'), 'wpis w aktywności: okrągła poświata');
  for (const h of [z, czytaj('wyzwania.html')]) assert.ok(h.includes('border-radius:10px;flex-shrink:0;${window.bmOdznakaKsztalt(ch.badge)}${earned?'), 'karta wyzwania: okrągła poświata');
  assert.ok(o.includes('display:block;${_odzKsz(b.id)}${_odzPier(b.id)}"') && o.includes('brightness(0.4);display:block;${_odzKsz(b.id)}"'), 'siatki odznak: kształt (i pierścień tylko w zdobytych)');
  assert.ok(z.includes("window.bmOdznakaUstawPierscien(_pi, window.BM_ODZNAKI_AKCJI && window.BM_ODZNAKI_AKCJI.czyAkcyjna(badge.id) ? null : badge.id);"), 'okienko nowej odznaki: kształt i pierścień');
  assert.ok(z.includes("${_O && _O.czyAkcyjna(b.id) ? '' : window.bmOdznakaKropki(b.id)}"));
  assert.match(o, /const _odzSrc = \(id, bok\) => \(_OA\(\) && _OA\(\)\.czyAkcyjna\(id\)\) \? _OA\(\)\.src\(id\) : window\.bmOdznakaSrc\(id, bok \|\| 56\);/);
  assert.ok(o.includes('srcset="${_odzSet(b.id, 56)}"') && o.includes('srcset="${_odzSet(b.id, 40)}"'));
  assert.ok(o.includes("const _odzSet = (id, bok) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaSrcset(id, bok || 56);"));
  assert.ok(o.includes("const _odzPier = (id) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaPierscien(id);"));
  assert.ok(o.includes("const _odzKsz = (id) => (_OA() && _OA().czyAkcyjna(id)) ? '' : window.bmOdznakaKsztalt(id);"));
  assert.ok(o.includes("</div>${_odzPier(b.id) ? window.bmOdznakaKropki(b.id) : ''}"));
});

test('(9) kopia nazw dla funkcji Edge powstaje z katalogu (tools/kopie-okienka.js) i ma te same pary co katalog', async () => {
  assert.ok(czytaj('tools/kopie-okienka.js').includes("fs.readFileSync(K + '/js/odznaki-katalog.js', 'utf8')"));
  const { BADGES } = zaladuj();
  const N = await import(require('node:url').pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/odznaki-nazwy.mjs')).href);
  assert.deepEqual(N.NAZWY_ODZNAK, Object.fromEntries(BADGES.map((b) => [b.id, b.name])));
});
