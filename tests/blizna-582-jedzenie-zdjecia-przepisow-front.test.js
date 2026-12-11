/* BLIZNA 582 (10.12.2026): Jedzenie, zdjęcia przepisów na froncie.
   recipes.zdjecie_sciezka (migracja 20261266, publiczny kubełek przepisy-zdjecia-pub, biblioteka/<uuid>.jpg|webp) na kartach, listach, Ulubionych i w widoku przepisu;
   ramka o stałych proporcjach z grafiką grupy pod spodem; po „Wygeneruj przepis” odczyt po 15 s i po 40 s; ręczne (prywatny kubełek) jak dotąd. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const SCIEZKA = 'biblioteka/0a1b2c3d-1111-4222-8333-444455556666.jpg';

function elem(id) { return { id, value: '', innerHTML: '', textContent: '', hidden: false, style: {}, children: [], attrs: {}, dataset: {}, className: '', classList: { s: new Set(), add(x) { this.s.add(x); }, remove(x) { this.s.delete(x); }, toggle(x, v) { v ? this.s.add(x) : this.s.delete(x); }, contains(x) { return this.s.has(x); } }, appendChild(c) { this.children.push(c); }, removeAttribute() {}, setAttribute(k, v) { this.attrs[k] = v; }, insertAdjacentHTML(_, h) { this.innerHTML += h; }, querySelector(s) { return s === 'img' && /<img/.test(this.innerHTML) ? {} : null; }, querySelectorAll() { return []; } }; }
function strona({ reczne = [], biblioteka = [], odczyt = null, ulubione = [] } = {}) {
  const dom = {}, get = (id) => dom[id] || (dom[id] = elem(id)); const wywolania = [], timery = [], publiczne = [], podpisane = [];
  const sb = {
    storage: { from: (k) => ({ getPublicUrl: (s) => { publiczne.push([k, s]); return { data: { publicUrl: 'https://abc.supabase.co/storage/v1/object/public/' + k + '/' + s } }; }, createSignedUrl: (s) => { podpisane.push([k, s]); return Promise.resolve({ data: { signedUrl: 'https://abc.supabase.co/storage/v1/object/sign/' + k + '/' + s + '?token=t' }, error: null }); } }) },
    from: (t) => { const q = { _t: t, select(w) { q._sel = w; return q; }, order() { return q; }, eq(k, v) { q._eq = [k, v]; return q; }, maybeSingle() { q._jeden = true; return q;  },
      then(ok, ko) { wywolania.push({ tab: t, sel: q._sel, eq: q._eq }); let wynik; if (t === 'recipes' && q._jeden) wynik = { data: odczyt ? odczyt() : null, error: null }; else if (t === 'recipes') wynik = { data: biblioteka, error: null }; else if (t === 'przepisy_ulubione') wynik = { data: ulubione, error: null }; else wynik = { data: [], error: null }; return Promise.resolve(wynik).then(ok, ko); } }; return q; } };
  const ctx = vm.createContext({ console: { warn() {}, log() {}, error() {} }, Promise, Array, Object, Number, String, JSON, Set, Math, Date, RegExp, URLSearchParams, sb, _athleteId: 'a-1',
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), safeUrlAttr: (u) => (/^https:\/\/[a-z0-9.-]+\.supabase\.co\//.test(u) ? u : '') });
  ctx.window = ctx; ctx.addEventListener = () => {}; ctx.location = { search: '' };
  ctx.document = { getElementById: get, body: { classList: { add() {}, remove() {} }, style: {} }, createElement: () => ({ className: '', textContent: '', type: '' }), querySelectorAll: () => [] };
  ctx.setTimeout = (f, ms) => { timery.push({ f, ms }); return timery.length; }; ctx.clearTimeout = () => {};
  for (const p of ['tekst.mjs', 'przepisy-szukaj.mjs', 'jedzenie-paliwo.mjs']) vm.runInContext(fs.readFileSync(path.join(K, 'js', p), 'utf8'), ctx);
  ctx.guessMealType = () => 'lunch'; ctx.MEAL_KEY2RECIPEPL = { lunch: 'obiad' }; ctx._recipeMealTypeFromTags = () => 'lunch'; ctx._serceHtml = () => '<serce>'; ctx.proposeMeal = () => {}; ctx.otworzPrzepis = () => {};
  const kod = 'let _przepisy = ' + JSON.stringify(reczne) + '; let _przepisyGotowe = true; let _przepisyAutorzy = {}; let _przepisyModerator = false; let _paliwoKategoria = null; const PRZEPISY_KUBELEK = "przepisy-zdjecia";\n' +
    wytnij('/* adresy podpisane prywatnego kubełka', 'async function otworzPrzepis') + wytnij('function _recipeCardHtml', 'function _recipeMealTypeFromTags') + wytnij('function przepisPaliwoMod()', 'function tekstPorcji') + wytnij('// ── 📚 Przepisy: jedno okno', '/* Pasek Szukaj/Skanuj/Zdjęcie') + '\nthis.f = { przepisyRysuj, przepisyBiblioteka, przepisyGrupa, ulubRysuj, _libDane, _renderRecipeCard, pokazPrzepisKarta, przepisyOdczytajZdjecie, _przepisyDolozZdjecia, przepisAdresZdjecia, zamknij: () => { _widokPrzepisId = null; }, lib: () => _libRecipes };';
  vm.runInContext(kod, ctx);
  return { f: ctx.f, el: get, wywolania, timery, publiczne, podpisane, ctx };
}
const BIB = (n, z) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, title: 'Przepis obiadowy ' + i, kcal: 300, prep_minutes: 20, tags: ['obiad'], ingredients: [{ item: 'x' }], zdjecie_sciezka: z && i === 0 ? SCIEZKA : null }));

test('(1) odczyt: biblioteka pobiera zdjecie_sciezka; adres publiczny tylko dla poprawnej ścieżki z kubełka przepisy-zdjecia-pub', async () => {
  const s = strona({ biblioteka: BIB(2, true) }); await s.f._libDane();
  const q = s.wywolania.find((w) => w.tab === 'recipes'); assert.match(q.sel, /,zdjecie_sciezka,created_at$/);
  assert.equal(s.ctx.przepisZdjeciePub(SCIEZKA), 'https://abc.supabase.co/storage/v1/object/public/przepisy-zdjecia-pub/' + SCIEZKA); assert.deepEqual(plain(s.publiczne[0]), ['przepisy-zdjecia-pub', SCIEZKA]);
  for (const zla of [null, undefined, '', 'biblioteka/../x.jpg', 'inne/0a1b2c3d-1111-4222-8333-444455556666.jpg', 'biblioteka/0a1b2c3d-1111-4222-8333-444455556666.png', '<img src=x>', 42]) assert.equal(s.ctx.przepisZdjeciePub(zla), '', 'odrzucona: ' + String(zla));
  assert.equal(s.ctx.przepisZdjeciePub('biblioteka/0a1b2c3d-1111-4222-8333-444455556666.webp') !== '', true, 'webp też');
  assert.doesNotMatch(wytnij('function przepisZdjeciePub', 'const _przepisyTytul'), /createSignedUrl/, 'biblioteka: kubełek publiczny, bez podpisów');
});

test('(2) karty i listy: zdjęcie w ramce o stałych proporcjach z grafiką grupy, lazy, błąd ładowania zdejmuje obraz; bez zdjęcia sama grafika', async () => {
  const s = strona({ biblioteka: BIB(3, true) }); await s.f._libDane(); s.f.przepisyRysuj();
  let h = s.el('przepisy-wyniki').innerHTML;
  const karty = h.slice(h.indexOf('pod-rz'), h.indexOf('bib-kafel'));
  assert.match(karty, /<span class="pod-zdjecie zdj-ramka zdj-zapas"><img class="zdj-img" src="https:\/\/abc\.supabase\.co\/storage\/v1\/object\/public\/przepisy-zdjecia-pub\/biblioteka\/0a1b2c3d[^"]*\.jpg" alt="" loading="lazy" decoding="async" onerror="this\.remove\(\)"><\/span>/);
  assert.equal((karty.match(/class="zdj-img"/g) || []).length, 1, 'tylko przepis ze zdjęciem; reszta: sama grafika grupy'); assert.equal((karty.match(/class="pod-zdjecie zdj-ramka/g) || []).length, 3);
  s.f.przepisyBiblioteka(); s.f.przepisyGrupa('obiady'); h = s.el('przepisy-wyniki').innerHTML; const lista = h.slice(h.indexOf('class="bib-gl"'));
  assert.match(lista, /class="przepis-miniatura zdj-ramka zdj-zapas"><img class="zdj-img"/); assert.equal((lista.match(/class="zdj-img"/g) || []).length, 1); assert.equal((lista.match(/class="przepis-miniatura zdj-ramka/g) || []).length, 3);
  assert.match(NUT, /\.pod-zdjecie \{ display:block; aspect-ratio:3\/2;/); assert.match(fs.readFileSync(path.join(K, 'css', 'styl-biegamy.css'), 'utf8'), /\.st-przepis-glowa:has\(\.zdj-img\), \.st-przepis-glowa\.st-oczekuje \{ aspect-ratio: 3 \/ 2; \}/); assert.match(NUT, /\.przepis-miniatura \{ flex:0 0 52px; height:52px;/, 'stałe wymiary: nic nie skacze');
  assert.match(NUT, /\.zdj-img \{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; \}/);
  assert.doesNotMatch(h, /kcal/, 'listy dalej bez kcal');
});

test('(3) Ulubione: zdjęcia jak na liście', async () => {
  const s = strona({ biblioteka: BIB(2, true), ulubione: [{ rodzaj: 'biblioteka', przepis_id: 'b0', created_at: '2026-12-10T10:00:00Z' }, { rodzaj: 'biblioteka', przepis_id: 'b1', created_at: '2026-12-09T10:00:00Z' }] });
  await s.f._libDane(); s.f.ulubRysuj(); const h = s.el('ulub-lista').innerHTML;
  assert.equal((h.match(/class="zdj-img"/g) || []).length, 1); assert.match(h, /przepis-miniatura zdj-ramka zdj-zapas"><img class="zdj-img"/);
});

test('(4) widok przepisu z biblioteki: ramka 3:2 z grafiką grupy, zdjęcie gdy jest, bez zdjęcia sama grafika; przepis ręczny: ramka na istniejące zdjęcie z prywatnego kubełka', () => {
  const s = strona({ biblioteka: BIB(1, true) }); const k = s.el('pw-karta'), rz = s.el('pw-reczny'); s.ctx.document.getElementById('przepis-widok'); s.ctx.document.getElementById('pw-akcje'); s.ctx.document.getElementById('pw-zamknij-rz');
  s.f.pokazPrzepisKarta({ id: 'b0', title: 'Zupa', tags: ['obiad'], zdjecie_sciezka: SCIEZKA }); assert.match(k.innerHTML, /^<div class="recipe-scope"[^>]*><div class="st-przepis-glowa zdj-ramka" id="pw-karta-ramka"><img class="zdj-img" src="https:[^"]*przepisy-zdjecia-pub\/biblioteka\/[^"]*"[^>]*><div class="st-przepis-tytul">Zupa<\/div>/); assert.equal((k.innerHTML.match(/st-przepis-tytul/g) || []).length, 1, 'jeden nagłówek'); assert.doesNotMatch(k.innerHTML, /recipe-head|recipe-emoji/, 'bez pomarańczowego pasa z emoji');
  s.f.pokazPrzepisKarta({ id: 'b1', title: 'Zupa', tags: ['obiad'], zdjecie_sciezka: null }); assert.match(k.innerHTML, /^<div class="recipe-scope"[^>]*><div class="st-przepis-glowa zdj-ramka" id="pw-karta-ramka"><div class="st-przepis-tytul">Zupa<\/div>/, 'bez zdjęcia: ciemne tło z tytułem'); assert.doesNotMatch(k.innerHTML, /gr-obiady|zdj-img/, 'bez dużego emblematu grupy');
  assert.match(NUT, /<div class="st-przepis-glowa zdj-ramka" id="pw-ramka"><img id="pw-zdj" class="przepis-zdj" alt="" style="display:none;"><div class="st-przepis-tytul" id="pw-tytul"><\/div>\s*<button type="button" class="serce serce-lg" id="pw-serce"/);
  assert.match(wytnij('async function otworzPrzepis', 'function zamknijPrzepis'), /ramka\.className = 'st-przepis-glowa zdj-ramka' \+ \(r\.zdjecie_sciezka \? ' st-oczekuje' : ''\)/); assert.match(wytnij('async function otworzPrzepis', 'function zamknijPrzepis'), /zdj\.onerror = function/);
  assert.match(wytnij('async function otworzPrzepis', 'function zamknijPrzepis'), /przepisAdresZdjecia\(r\.zdjecie_sciezka\)/, 'ręczne: prywatny kubełek jak dotąd');
});

test('(5) ręczne: adres podpisany z pamięcią 50 min (jedno podpisanie na zdjęcie), zdjęcie dokładane do ramki po narysowaniu', async () => {
  const s = strona({}); const a1 = await s.f.przepisAdresZdjecia('r.jpg'), a2 = await s.f.przepisAdresZdjecia('r.jpg');
  assert.equal(a1, a2); assert.equal(s.podpisane.length, 1, 'drugi raz z pamięci'); assert.deepEqual(plain(s.podpisane[0]), ['przepisy-zdjecia', 'r.jpg']);
  assert.match(NUT, /_zdjPodpisy\[sciezka\] = \{ adres: adres, do: Date\.now\(\) \+ 50 \* 60 \* 1000 \}/);
  const ramka = elem('r'); ramka.dataset.zdj = 'r.jpg'; ramka.isConnected = true; const el = { querySelectorAll: () => [ramka] };
  return s.f._przepisyDolozZdjecia(el).then(() => { assert.match(ramka.innerHTML, /<img class="zdj-img" src="https:\/\/abc\.supabase\.co\/storage\/v1\/object\/sign\/przepisy-zdjecia\/r\.jpg\?token=t"/); });
});

test('(6) po „Wygeneruj przepis”: widok od razu z grafiką, odczyt po 15 s i po 40 s (tylko dwa, bez odpytywania); znalezione zdjęcie podmienia grafikę i kończy czekanie', async () => {
  let wynik = null; const s = strona({ biblioteka: BIB(1, false), odczyt: () => wynik }); await s.f._libDane();
  const nowy = { id: 'n1', title: 'Nowa zupa', tags: ['obiad'], ingredients: [] };
  s.f._renderRecipeCard(nowy); assert.match(s.el('pw-karta').innerHTML, /id="pw-karta-ramka"><span class="zdj-zapas-tekst">Zdjęcie w drodze<\/span><div class="st-przepis-tytul">Nowa zupa<\/div>/, 'otwiera się od razu, bez zdjęcia, z napisem Zdjęcie w drodze (602)'); assert.ok(s.el('pw-karta-ramka').classList.contains('st-oczekuje'), 'miejsce 3:2 zarezerwowane, zdjęcie nie przesunie tekstu');
  assert.deepEqual(plain(s.timery.map((t) => t.ms)), [15000, 40000], 'dwa odczyty, nic więcej'); assert.equal(s.wywolania.filter((w) => w.tab === 'recipes' && w.eq).length, 0, 'nic nie czyta przed czasem');
  await s.timery[0].f(); assert.equal(s.wywolania.filter((w) => w.tab === 'recipes' && w.eq).length, 1); assert.deepEqual(plain(s.wywolania.filter((w) => w.eq).pop().eq), ['id', 'n1']);
  assert.doesNotMatch(s.el('pw-karta').innerHTML, /<img/, 'po 15 s jeszcze nie ma zdjęcia');
  wynik = { zdjecie_sciezka: SCIEZKA }; await s.timery[1].f();
  assert.equal(s.wywolania.filter((w) => w.tab === 'recipes' && w.eq).length, 2); assert.match(s.el('pw-karta-ramka').innerHTML, /<img class="zdj-img" src="https:[^"]*przepisy-zdjecia-pub\/biblioteka\//, 'zdjęcie podmienia grafikę w otwartym widoku');
  assert.equal(s.f.lib().find((r) => r.id === 'n1').zdjecie_sciezka, SCIEZKA); assert.match(s.el('przepisy-wyniki').innerHTML, /zdj-img/, 'i na liście');
  const s2 = strona({ biblioteka: [], odczyt: () => ({ zdjecie_sciezka: SCIEZKA }) }); s2.f._renderRecipeCard({ id: 'n2', title: 'Inna', tags: [], ingredients: [] }); return s2.timery[0].f().then(() => s2.timery[1].f()).then(() => { assert.equal(s2.wywolania.filter((w) => w.tab === 'recipes' && w.eq).length, 1, 'znalezione za pierwszym razem: drugiego odczytu nie ma'); });
});

test('(7) odczyt po czasie: zamknięty widok nie dostaje zdjęcia, przepis ze zdjęciem od razu nie czeka, ten sam przepis nie dubluje czasomierzy, błąd odczytu jest cichy', async () => {
  const s = strona({ biblioteka: [], odczyt: () => ({ zdjecie_sciezka: SCIEZKA }) }); await s.f._libDane();
  s.f._renderRecipeCard({ id: 'n3', title: 'A', tags: ['obiad'], ingredients: [] }); s.f.zamknij(); s.el('pw-karta-ramka').innerHTML = ''; await s.timery[0].f(); assert.equal(s.el('pw-karta-ramka').innerHTML, '', 'widok zamknięty: ramki nie ruszamy');
  assert.match(s.el('przepisy-wyniki').innerHTML, /zdj-img/, 'lista dostała zdjęcie');
  const jest = strona({}); jest.f._renderRecipeCard({ id: 'n4', title: 'B', tags: [], ingredients: [], zdjecie_sciezka: SCIEZKA }); assert.equal(jest.timery.length, 0, 'zdjęcie już jest: bez czekania');
  const dubel = strona({}); dubel.f._renderRecipeCard({ id: 'n5', title: 'C', tags: [], ingredients: [] }); dubel.f._renderRecipeCard({ id: 'n5', title: 'C', tags: [], ingredients: [] }); assert.equal(dubel.timery.length, 2, 'dwa czasomierze na przepis');
  const blad = strona({ odczyt: () => { throw new Error('sieć'); } }); blad.f._renderRecipeCard({ id: 'n6', title: 'D', tags: [], ingredients: [] }); await blad.timery[0].f(); assert.equal(blad.f.lib().find((r) => r.id === 'n6').zdjecie_sciezka, undefined);
  const sw = fs.readFileSync(path.join(K, 'sw.js'), 'utf8'); assert.doesNotMatch(sw, /przepisy-zdjecia/, 'sw.js bez zmian');
});

test('(8) znalezione zdjęcie nowego przepisu trafia też do zakładki Ulubione', async () => {
  const s = strona({ biblioteka: [], odczyt: () => ({ zdjecie_sciezka: SCIEZKA }), ulubione: [{ rodzaj: 'biblioteka', przepis_id: 'n1', created_at: '2026-12-10T10:00:00Z' }] }); await s.f._libDane();
  s.f._renderRecipeCard({ id: 'n1', title: 'Nowa', tags: ['obiad'], ingredients: [] }); s.f.ulubRysuj(); assert.doesNotMatch(s.el('ulub-lista').innerHTML, /zdj-img/);
  await s.timery[0].f(); assert.match(s.el('ulub-lista').innerHTML, /zdj-img/);
});
