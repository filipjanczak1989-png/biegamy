/* BLIZNA 576 (10.12.2026): Jedzenie, biblioteka zwinięta z grupami, grafiki, pasek chowany przy przewijaniu.
   1) grupy przepisów: tagi (recipes), pory (przepisy_reczne), słowa w tytule i składnikach (stała, testowana); kilka grup naraz; reszta = „inne”;
   2) widok sekcji: podpowiedzi z kartami, kafel „Biblioteka przepisów (N)” zwinięty, po rozwinięciu „+ Dodaj przepis” i kafle grup (puste ukryte), lista grupy po 10;
   3) listy bez kcal, tytuł do 2 linii, informacja = czas albo nazwa grupy, miniatury bez emoji;
   4) grafiki: karta Paliwa (7 kategorii), nagłówek, pusta sekcja, pliki istnieją; miejsce na grupa-<klucz>.webp z tłem zastępczym;
   5) pasek chowa się przy przewijaniu w dół, wraca w górę i na końcu strony. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const MODUL = fs.readFileSync(path.join(K, 'js', 'jedzenie-paliwo.mjs'), 'utf8');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const mc = vm.createContext({}); vm.runInContext(MODUL, mc); const M = mc.BM_JEDZENIE_PALIWO;

test('(1) grupy: tagi, pory i słowa; kilka grup naraz; bez dopasowania „inne”; ręczne zawsze też „od trenerów”; stała bez polskich znaków', () => {
  assert.deepEqual(plain(M.GRUPY.map((g) => g.klucz)), ['sniadania', 'obiady', 'kolacje', 'przekaski', 'przed', 'po', 'slodkie', 'trenerzy']);
  assert.deepEqual(plain(M.GRUPY.map((g) => g.nazwa)), ['Śniadania', 'Obiady', 'Kolacje', 'Przekąski', 'Przed treningiem', 'Po treningu', 'Słodkie', 'Od trenerów']);
  for (const g of M.GRUPY) for (const w of g.slowa || []) assert.match(w, /^[a-z0-9 ]+$/, 'słowo bez polskich znaków i wielkich liter: ' + w);
  const g = (p, z) => plain(M.grupyPrzepisu(p, z));
  assert.deepEqual(g({ title: 'Coś', tags: ['śniadanie', 'zbalansowane'] }, 'biblioteka'), ['sniadania'], 'tag pory posiłku');
  assert.deepEqual(g({ title: 'Makaron z sosem', tags: ['obiad', 'wysokowęglowe'], ingredients: [{ item: 'passata' }] }, 'biblioteka'), ['obiady', 'przed'], 'dwa tagi, dwie grupy');
  assert.deepEqual(g({ title: 'Ciasto marchewkowe', tags: [] }, 'biblioteka'), ['slodkie'], 'słowo w tytule');
  assert.deepEqual(g({ title: 'Placek', tags: [], ingredients: [{ item: 'owsianka błyskawiczna' }] }, 'biblioteka'), ['sniadania', 'slodkie'], 'słowo w składnikach, dwie grupy');
  assert.deepEqual(g({ title: 'Coś dziwnego', tags: ['zbalansowane'] }, 'biblioteka'), ['inne']);
  assert.deepEqual(g({ title: null }, 'biblioteka'), ['inne'], 'brak tytułu i składników: bez wyjątku'); assert.deepEqual(g(null, 'reczny'), ['trenerzy']);
  assert.deepEqual(g({ tytul: 'Banan z masłem orzechowym', skladniki: ['banan'], pory: ['przed_treningiem'] }, 'reczny'), ['przekaski', 'przed', 'trenerzy'], 'pora przed treningiem + słowo + od trenerów');
  assert.deepEqual(g({ tytul: 'Zupa', skladniki: [], pory: ['po_dlugim_biegu'] }, 'reczny'), ['obiady', 'po', 'trenerzy']);
  assert.ok(g({ tytul: 'Zupa', skladniki: [], pory: [] }, 'reczny').includes('trenerzy') && !g({ tytul: 'Zupa', skladniki: [], pory: [] }, 'reczny').includes('inne'), 'ręczny nigdy w „inne”');
  assert.equal(M.nazwaGrupy('inne'), 'Inne'); assert.equal(M.nazwaGrupy('po'), 'Po treningu'); assert.equal(M.nazwaGrupy('x'), '');
  assert.deepEqual(g({ title: 'Ryzyko', tags: [] }, 'biblioteka'), ['inne'], 'słowo „ryz” nie łapie „ryzyka” (cały wyraz)'); assert.deepEqual(g({ title: 'Ryż z jabłkami', tags: [] }, 'biblioteka').includes('obiady'), true);
});

test('(4) grafiki: nagłówek i pusta sekcja istnieją; ścieżki do grup w stałej; tło zastępcze w CSS', () => {
  for (const k of Object.values(M.KATEGORIE)) { const s = M.banerPaliwa(k); assert.ok(s && s.startsWith('assets/ui/jedzenie/baner-'), k); assert.ok(fs.existsSync(path.join(K, s)), 'plik istnieje: ' + s); }
  assert.equal(M.banerPaliwa('nieistnieje'), null);
  for (const f of [M.GRAFIKI.naglowek, M.GRAFIKI.pustaSekcja]) assert.ok(fs.existsSync(path.join(K, M.KATALOG_GRAFIK + f)), f);
  const PLIK = { sniadania: 'sniadania', obiady: 'obiady', kolacje: 'kolacje', przekaski: 'przekaski', przed: 'przed-treningiem', po: 'po-treningu', slodkie: 'slodkie', trenerzy: 'od-trenerow', inne: 'biblioteka', biblioteka: 'biblioteka' };
  for (const g of M.GRUPY.concat([M.GRUPA_INNE, { klucz: 'biblioteka' }])) {
    assert.match(NUT, new RegExp('\\.gr-' + g.klucz + ' \\{ background-image:url\\(assets/ui/jedzenie/grupa-' + PLIK[g.klucz] + '\\.webp\\), linear-gradient'), 'grafika grupy z tłem zastępczym: ' + g.klucz);
    const f = path.join(K, 'assets/ui/jedzenie/grupa-' + PLIK[g.klucz] + '.webp'); assert.ok(fs.existsSync(f) && fs.statSync(f).size < 60000, 'plik grupy < 60 KB: ' + g.klucz);
  }
  assert.match(NUT, /<img class="bm-hero-grafika" src="assets\/ui\/jedzenie\/naglowek\.webp"/); assert.doesNotMatch(NUT, /paliwo-grafika/);
  assert.match(NUT, /\.przepisy-szkielet \{ min-height: 360px;/);
});

function strona({ reczne = [], biblioteka = [], kategoria = 'dlugi', pora = 'lunch', moderator = false } = {}) {
  const el = {}, zegar = [];
  const nowy = (id) => ({ id, value: '', innerHTML: '', textContent: '', style: {}, children: [], classList: { dodane: new Set(), add(x) { this.dodane.add(x); }, remove(x) { this.dodane.delete(x); }, contains(x) { return this.dodane.has(x); } }, appendChild(c) { this.children.push(c); }, removeAttribute() {}, insertAdjacentHTML(_, h) { this.innerHTML += h; }, querySelectorAll() { return []; }, scrollIntoView() {} });
  const get = (id) => el[id] || (el[id] = nowy(id));
  const ctx = vm.createContext({ console, Promise, Array, Object, Number, String, JSON, Set, Math, URLSearchParams, escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  ctx.window = ctx; ctx.addEventListener = () => {}; ctx.location = { search: '' };
  ctx.document = { getElementById: get, body: { classList: { add() {}, remove() {} }, style: {} }, createElement: () => ({ className: '', textContent: '', type: '' }) };
  ctx.setTimeout = (f, ms) => { zegar.push({ f, ms }); return zegar.length; }; ctx.clearTimeout = () => {};
  for (const p of ['tekst.mjs', 'przepisy-szukaj.mjs', 'jedzenie-paliwo.mjs']) vm.runInContext(fs.readFileSync(path.join(K, 'js', p), 'utf8'), ctx);
  ctx.sb = { from: (t) => { const q = { select: () => q, order: () => q, eq: () => q, then: (ok) => ok({ data: t === 'recipes' ? biblioteka : [], error: null }) }; return q; } };
  ctx._athleteId = 'a-1'; ctx.guessMealType = () => pora; ctx.MEAL_KEY2RECIPEPL = { breakfast: 'śniadanie', lunch: 'obiad', dinner: 'obiad', snack: 'przekąska', evening: 'kolacja' };
  ctx._recipeCardHtml = (r) => '<karta>' + r.title + '</karta>'; ctx.proposeMeal = () => {}; ctx.otworzPrzepis = () => {};
  const kod = 'let _przepisy = ' + JSON.stringify(reczne) + '; let _przepisyGotowe = true; let _przepisyAutorzy = {}; function przepisAdresZdjecia() { return Promise.resolve(null); } let _przepisyModerator = ' + moderator + '; let _paliwoKategoria = ' + JSON.stringify(kategoria) + '; function przepisPoId(id) { return _przepisy.find(r => String(r.id) === String(id)) || null; }\n' +
    wytnij('function przepisPaliwoMod()', 'function tekstPorcji') + wytnij('// ── 📚 Przepisy: jedno okno', '/* Pasek Szukaj/Skanuj/Zdjęcie') + '\nthis.f = { przepisyRysuj, przepisyBiblioteka, przepisyGrupa, przepisyWiecej, _libDane };';
  vm.runInContext(kod, ctx);
  return { f: ctx.f, el: get, ctx };
}
const BIB = (n, tagi = ['obiad']) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, title: 'Przepis obiadowy ' + i, emoji: '🍲', kcal: 300 + i, prep_minutes: i % 2 ? 20 : null, tags: tagi, ingredients: [{ item: 'x' }] }));
const REC = [{ id: 'r1', tytul: 'Pizza domowa', skladniki: ['mąka', 'ser'], pory: ['dzien_przed_startem'], opublikowany: true, czas_min: 40, zdjecie_sciezka: 'a.jpg' }, { id: 'r3', tytul: 'Szkic pizzy', skladniki: ['mąka'], pory: [], opublikowany: false }];
const wiersze = (h) => (h.match(/class="przepisy-wyn-rz"/g) || []).length;

test('(2) strona sekcji: podpowiedzi z kartami, kafel biblioteki zwinięty; po rozwinięciu „+ Dodaj przepis” i kafle grup bez pustych; lista grupy po 10 z „Pokaż więcej”', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB(25), kategoria: 'przed-startem', moderator: true });
  await s.f._libDane(); s.f.przepisyRysuj();
  let h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Na dziś i o tej porze/); assert.equal((h.match(/class="pod-karta"/g) || []).length, 3, 'trzy karty podpowiedzi'); assert.match(h, /data-zdj="a\.jpg"/, 'ręczny przepis ze zdjęciem niesie ścieżkę do podpisania');
  assert.match(h, /Biblioteka przepisów \(27\)/, '25 + 1 opublikowany + 1 szkic (moderator)'); assert.match(h, /aria-expanded="false"/);
  assert.equal(wiersze(h), 0, 'zwinięta: żadnych wierszy'); assert.doesNotMatch(h, /bib-grupa |Dodaj przepis/);
  s.f.przepisyBiblioteka(); h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /aria-expanded="true"/); assert.ok(h.indexOf('+ Dodaj przepis') > h.indexOf('Biblioteka przepisów (27)') && h.indexOf('+ Dodaj przepis') < h.indexOf('bib-grupy'), '„+ Dodaj przepis” na górze rozwiniętej biblioteki, nad kaflami');
  const grupy = [...h.matchAll(/class="bib-grupa gr-([a-z]+)"[^>]*><span class="bib-grupa-nazwa">([^<]*)<\/span><span class="bib-grupa-licz">(\d+)</g)].map((m) => [m[1], m[2], Number(m[3])]);
  assert.deepEqual(grupy.map((x) => x[0]), ['obiady', 'przed', 'trenerzy'], 'puste grupy (śniadania, kolacje, przekąski, po, inne) ukryte; kolejność jak w zleceniu');
  assert.equal(grupy.find((x) => x[0] === 'obiady')[2], 25 + 1, 'pizza ręczna też w obiadach (słowo „pizza”)');
  s.f.przepisyGrupa('obiady'); h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Obiady \(26\)/); assert.equal(wiersze(h), 10); assert.match(h, /Pokaż więcej/); assert.match(h, /ik-lewo" aria-hidden="true"><\/span>Grupy/);
  s.f.przepisyWiecej(); assert.equal(wiersze(s.el('przepisy-wyniki').innerHTML), 20); s.f.przepisyWiecej(); h = s.el('przepisy-wyniki').innerHTML; assert.equal(wiersze(h), 26); assert.doesNotMatch(h, /Pokaż więcej/);
  s.f.przepisyGrupa(null); assert.match(s.el('przepisy-wyniki').innerHTML, /bib-grupy/, 'wstecz wraca do kafli'); s.f.przepisyBiblioteka(); assert.doesNotMatch(s.el('przepisy-wyniki').innerHTML, /bib-grupy/, 'ponowny klik zwija');
  const zw = strona({ reczne: REC, biblioteka: BIB(2), moderator: false }); await zw.f._libDane(); zw.f.przepisyBiblioteka(); assert.doesNotMatch(zw.el('przepisy-wyniki').innerHTML, /Dodaj przepis/, 'tylko moderator');
});

test('(3) listy: bez kcal, bez emoji, tytuł do 2 linii, informacja = czas albo nazwa grupy; kcal zostają w widoku przepisu', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB(4, ['obiad']) }); await s.f._libDane(); s.f.przepisyBiblioteka(); s.f.przepisyGrupa('obiady');
  const h = s.el('przepisy-wyniki').innerHTML;
  assert.doesNotMatch(h, /kcal|🍲|🍽/); assert.match(h, /class="przepis-tytul">Przepis obiadowy 0</); assert.match(h, /<span class="przepis-info">Obiady</, 'bez czasu: nazwa grupy'); assert.match(h, /<span class="przepis-info">20 min</, 'z czasem: czas'); assert.match(h, /40 min/);
  assert.match(h, /przepis-miniatura zdj-ramka zdj-zapas/, 'miniatura = ciemna karta zapasowa (od 602 bez grafiki grupy)'); assert.doesNotMatch(h, /przepis-miniatura[^"]*gr-/); assert.match(h, /od trenerów/);
  assert.match(NUT, /\.przepis-tytul \{ display:-webkit-box; -webkit-line-clamp:2;/); assert.ok(!/\.przepis-tytul \{[^}]*white-space:\s*nowrap/.test(NUT), 'tytuł nie jest ucinany po jednej linii');
  const karta = wytnij('function _przepisyKarta', 'async function _przepisyDolozZdjecia'); assert.doesNotMatch(karta + wytnij('function _przepisyWiersz', 'function _przepisyKarta'), /kcal|emoji/);
  assert.match(NUT, /const wynik = _recipeCardHtml|recipe\.kcal|mv\(recipe\.kcal\)/, 'kcal w widoku przepisu');
});

test('(5) pasek: chowa się przy przewijaniu w dół, wraca przy przewijaniu w górę, blisko góry i na końcu strony', () => {
  assert.match(NUT, /body\.pasek-schowany \.fab-row \{ transform:translate\(-50%, 170%\); opacity:0; pointer-events:none; \}/); assert.match(NUT, /body\.klawiatura-otwarta \.fab-row \{ display:none !important; \}/, 'ukrywanie przy fokusie z 575 zostaje');
  const kl = new Set(); let y = 0; const ctx = vm.createContext({ Math, requestAnimationFrame: (f) => f() });
  ctx.window = { get scrollY() { return y; }, innerHeight: 800, addEventListener: () => {} };
  ctx.document = { documentElement: { scrollHeight: 3000 }, body: { classList: { add: (c) => kl.add(c), remove: (c) => kl.delete(c) } } };
  vm.runInContext(wytnij('let _pasekOstatnieY', "window.addEventListener('scroll'") + '\nthis.f = _pasekPrzewijanie;', ctx);
  const idz = (nowe) => { y = nowe; ctx.f(); return kl.has('pasek-schowany'); };
  assert.equal(idz(50), false, 'przy górze widoczny'); assert.equal(idz(300), true, 'w dół: schowany'); assert.equal(idz(303), true, 'drobny ruch nie zmienia stanu'); assert.equal(idz(500), true);
  assert.equal(idz(450), false, 'w górę: wraca'); assert.equal(idz(900), true); assert.equal(idz(2200), false, 'na końcu strony (3000 − 800): wraca'); assert.equal(idz(2150), false);
  assert.match(wytnij("window.addEventListener('scroll'", '\n'), /passive: true/);
});
