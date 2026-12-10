/* BLIZNA 575 (10.12.2026): Jedzenie, sekcja Przepisy jako jedno okno.
   1) puste pole: 3 podpowiedzi do dnia + cała biblioteka (ręczne „od trenerów” + wygenerowane), po 10, „Pokaż więcej” dociąga kolejne 10;
   2) wpisana fraza: oba źródła na jednej liście, filtr po 250 ms, SZUKAJ od razu; brak wyników: zdanie z frazą przez textContent i „Wygeneruj przepis”;
   3) wygenerowany przepis: od razu na liście, otwarty w tym samym arkuszu co przepis z listy; zamknięcie nie rusza listy ani frazy;
   4) stary widok biblioteki usunięty, link ?przepis= prowadzi do sekcji i otwiera przepis (nieznany id: sama sekcja);
   5) pasek Szukaj/Skanuj/Zdjęcie: znika przy fokusie w polu tekstowym, dolny odstęp mierzony. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };

function strona({ reczne = [], biblioteka = [], kategoria = 'dlugi', pora = 'lunch', szukaj = '', moderator = false } = {}) {
  const el = {}, zegar = [];
  const nowy = (id) => ({ id, value: '', innerHTML: '', textContent: '', style: {}, children: [], classList: { dodane: new Set(), add(x) { this.dodane.add(x); }, remove(x) { this.dodane.delete(x); }, contains(x) { return this.dodane.has(x); } }, appendChild(c) { this.children.push(c); }, scrollIntoView() { this.przewiniete = true; } });
  const get = (id) => el[id] || (el[id] = nowy(id));
  const ctx = vm.createContext({ console, Promise, Array, Object, Number, String, JSON, Set, Math, URLSearchParams, escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  ctx.window = ctx; ctx.addEventListener = () => {};
  ctx.location = { search: szukaj };
  ctx.document = { getElementById: get, body: { classList: { add() {}, remove() {} }, style: {} }, createElement: () => ({ className: '', textContent: '', type: '' }) };
  ctx.setTimeout = (f, ms) => { zegar.push({ f, ms }); return zegar.length; }; ctx.clearTimeout = (id) => { if (zegar[id - 1]) zegar[id - 1].anulowany = true; };
  for (const p of ['tekst.mjs', 'przepisy-szukaj.mjs', 'jedzenie-paliwo.mjs']) vm.runInContext(fs.readFileSync(path.join(K, 'js', p), 'utf8'), ctx);
  const zapytania = [];
  ctx.sb = { from: (t) => { zapytania.push(t); const q = { select: () => q, order: () => q, eq: () => q, then: (ok) => ok({ data: t === 'recipes' ? biblioteka : [], error: null }) }; return q; } };
  ctx._athleteId = 'a-1'; ctx.guessMealType = () => pora; ctx.MEAL_KEY2RECIPEPL = { breakfast: 'śniadanie', lunch: 'obiad', dinner: 'obiad', snack: 'przekąska', evening: 'kolacja' };
  ctx._recipeCardHtml = (r) => '<karta>' + r.title + '</karta>'; ctx.proposeMeal = (b) => { ctx.__generuj = b; };
  ctx.otworzPrzepis = (id) => { ctx.__reczny = id; };
  const kod = 'let _przepisy = ' + JSON.stringify(reczne) + '; let _przepisyModerator = ' + moderator + '; let _paliwoKategoria = ' + JSON.stringify(kategoria) + '; function przepisPoId(id) { return _przepisy.find(r => String(r.id) === String(id)) || null; }\n' +
    wytnij('function przepisPaliwoMod()', 'function tekstPorcji') + wytnij('// ── 📚 Przepisy: jedno okno', '/* Pasek Szukaj/Skanuj/Zdjęcie') + '\nthis.f = { przepisyRysuj, przepisySzukajWpis, przepisySzukajWyslij, przepisyWiecej, _renderRecipeCard, _przepisZAdresu, pokazPrzepisKarta, _libDane, przepisyPokazZBiblioteki, dane: () => _libRecipes };';
  vm.runInContext(kod, ctx);
  return { f: ctx.f, el: get, zapytania, ctx, zegar, uplyw: async () => { for (const z of zegar.splice(0)) if (!z.anulowany) await z.f(); } };
}
const BIB = (n) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, title: 'Przepis ' + i, emoji: '🍽️', kcal: 300 + i, tags: i % 2 ? ['obiad', 'wysokowęglowe'] : ['śniadanie'], ingredients: [{ item: 'x' + i }] }));
const REC = [{ id: 'r1', tytul: 'Pizza domowa', skladniki: ['mąka', 'ser'], pory: ['dzien_przed_startem'], opublikowany: true, czas_min: 40 }, { id: 'r2', tytul: 'Zupa', skladniki: ['marchew'], pory: ['dzien_odpoczynku'], opublikowany: true }, { id: 'r3', tytul: 'Szkic pizzy', skladniki: ['mąka'], pory: [], opublikowany: false }];
const wiersze = (h) => (h.match(/class="przepisy-wyn-rz"/g) || []).length;

test('(1) puste pole: 3 podpowiedzi, pod nimi cała biblioteka po 10; „Pokaż więcej” dociąga kolejne 10; szkice tylko dla moderatora', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB(25), kategoria: 'przed-startem' });
  await s.f._libDane(); s.f.przepisyRysuj();
  let h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Na dziś i o tej porze/); assert.match(h, /Biblioteka przepisów: 27/, '2 ręczne opublikowane + 25 z biblioteki (szkic ukryty)');
  assert.equal(wiersze(h), 3 + 10, '3 podpowiedzi + pierwsze 10'); assert.match(h, /Pokaż więcej/); assert.doesNotMatch(h, /Szkic pizzy/);
  assert.ok(h.indexOf('Pizza domowa') < h.indexOf('Przepis 0'), 'ręczne na górze listy'); assert.match(h, /od trenerów/);
  s.f.przepisyWiecej(); assert.equal(wiersze(s.el('przepisy-wyniki').innerHTML), 3 + 20);
  s.f.przepisyWiecej(); h = s.el('przepisy-wyniki').innerHTML; assert.equal(wiersze(h), 3 + 27); assert.doesNotMatch(h, /Pokaż więcej/);
  const m = strona({ reczne: REC, biblioteka: [], moderator: true }); await m.f._libDane(); m.f.przepisyRysuj(); assert.match(m.el('przepisy-wyniki').innerHTML, /Szkic pizzy/);
});

test('(2) fraza: filtr po 250 ms na jednej liście z obu źródeł; SZUKAJ od razu; biblioteka pobrana raz', async () => {
  const bib = BIB(3).concat([{ id: 'p1', title: 'Pizza z patelni', tags: ['obiad'], ingredients: [{ item: 'mąka' }], kcal: 600, emoji: '🍕' }]);
  const s = strona({ reczne: REC, biblioteka: bib }); await s.f._libDane();
  s.el('fridge-input').value = 'pizza'; s.f.przepisySzukajWpis();
  assert.equal(s.zegar.length, 1); assert.equal(s.zegar[0].ms, 250, 'odczekanie 250 ms'); assert.equal(s.el('przepisy-wyniki').innerHTML, '', 'przed upływem czasu nic nie rysowane');
  await s.uplyw();
  let h = s.el('przepisy-wyniki').innerHTML;
  assert.match(h, /Znaleziono: 2/); assert.ok(h.indexOf('Pizza domowa') < h.indexOf('Pizza z patelni')); assert.doesNotMatch(h, /Szkic pizzy|Zupa/);
  s.el('fridge-input').value = 'zupa'; await s.f.przepisySzukajWyslij({ preventDefault() {} });
  assert.match(s.el('przepisy-wyniki').innerHTML, /Znaleziono: 1/); assert.ok(s.el('przepisy-szukaj').przewiniete, 'SZUKAJ przewija sekcję na górę');
  assert.equal(s.zapytania.filter((t) => t === 'recipes').length, 1);
});

test('(2b) brak wyników: zdanie z frazą wstawioną przez textContent (bez HTML) i „Wygeneruj przepis” w tym samym miejscu', async () => {
  const s = strona({ reczne: REC, biblioteka: BIB(3) }); await s.f._libDane();
  s.el('fridge-input').value = '<img src=x onerror=1> kotlet'; await s.f.przepisySzukajWyslij();
  const w = s.el('przepisy-wyniki');
  assert.equal(w.innerHTML, '', 'nic nie wstawione jako HTML');
  assert.equal(w.children[0].textContent, 'Nie mamy jeszcze przepisu na: <img src=x onerror=1> kotlet. Wygeneruj go, trafi do biblioteki dla wszystkich.');
  assert.equal(w.children[1].textContent, 'Wygeneruj przepis'); w.children[1].onclick(); assert.equal(s.ctx.__generuj, w.children[1], 'woła proposeMeal (generate-recipe bez zmian)');
});

test('(3) wygenerowany przepis: na liście od razu i otwarty w arkuszu jak przepis z listy; zamknięcie zostawia listę i frazę; błąd to komunikat nad listą', async () => {
  const s = strona({ reczne: [], biblioteka: BIB(2) }); await s.f._libDane();
  s.el('fridge-input').value = 'kotlet schabowy'; await s.f.przepisySzukajWyslij();
  s.f._renderRecipeCard({ id: 'nowy', title: 'Kotlet schabowy z ziemniakami', emoji: '🍖', kcal: 700, tags: ['obiad'], ingredients: [{ item: 'schab' }] });
  assert.equal(s.f.dane()[0].id, 'nowy', 'dopisany na początek biblioteki');
  assert.match(s.el('przepisy-wyniki').innerHTML, /Znaleziono: 1/); assert.match(s.el('przepisy-wyniki').innerHTML, /Kotlet schabowy z ziemniakami/);
  assert.match(s.el('pw-karta').innerHTML, /<karta>Kotlet schabowy z ziemniakami/); assert.equal(s.el('pw-karta').style.display, ''); assert.equal(s.el('pw-reczny').style.display, 'none');
  assert.equal(s.el('fridge-input').value, 'kotlet schabowy', 'fraza zachowana');
  s.f.przepisyPokazZBiblioteki('b1'); assert.match(s.el('pw-karta').innerHTML, /Przepis 1/, 'ten sam arkusz dla przepisu z listy');
  s.f._renderRecipeCard(null, 'Limit 10 przepisów / 24h osiągnięty — wróć później 🍳'); assert.equal(s.el('przepisy-komunikat').textContent, 'Limit 10 przepisów / 24h osiągnięty — wróć później 🍳');
});

test('(4) stary widok biblioteki usunięty; link ?przepis= (karta okienka) otwiera sekcję i przepis, nieznany id = sama sekcja', async () => {
  for (const x of ['recipe-library-modal', 'openRecipeLibrary', 'closeRecipeLibrary', 'loadRecipeLibrary', '_renderRecipeLibrary', 'toggleLibRow', 'id="recipe-card"']) assert.ok(!NUT.includes(x), 'usunięte: ' + x);
  assert.ok(!NUT.includes('Biblioteka przepisów</button>') && !/onclick="open[A-Za-z]*Library/.test(NUT), 'żadnego przycisku otwierającego osobny widok');
  const U = '11111111-2222-3333-4444-555555555555';
  const s = strona({ biblioteka: [{ id: U, title: 'Link z okienka', tags: [], ingredients: [], kcal: 1 }], szukaj: '?przepis=' + U });
  await s.f._przepisZAdresu(); assert.ok(s.el('przepisy-szukaj').przewiniete); assert.match(s.el('pw-karta').innerHTML, /Link z okienka/);
  const n = strona({ biblioteka: BIB(1), szukaj: '?przepis=99999999-2222-3333-4444-555555555555' }); await n.f._przepisZAdresu(); assert.ok(n.el('przepisy-szukaj').przewiniete); assert.equal(n.el('pw-karta').innerHTML, '', 'nieznany id: bez błędu i bez arkusza');
  const z = strona({ biblioteka: BIB(1), szukaj: '?przepis=nie-uuid' }); await z.f._przepisZAdresu(); assert.ok(!z.el('przepisy-szukaj').przewiniete, 'nie-UUID ignorowany');
  const o = fs.readFileSync(path.join(K, 'js', 'okienko.js'), 'utf8'); assert.match(o, /'nutrition\.html\?przepis=' \+ encodeURIComponent\(id\)/);
});

test('(5) pasek: ukryty przy otwartej klawiaturze (fokus w polu tekstowym), dolny odstęp liczony z prawdziwego paska; arkusz ma pole karty obok pól ręcznych', () => {
  assert.match(NUT, /body\.klawiatura-otwarta \.fab-row \{ display:none !important; \}/);
  assert.match(NUT, /padding-bottom: max\(240px, var\(--dolny-odstep, 0px\)\)/);
  const pole = new Function(wytnij('function _poleTekstowe', 'function ustawDolnyOdstep') + '\nreturn _poleTekstowe;')();
  for (const ok of [{ tagName: 'INPUT', type: 'text' }, { tagName: 'INPUT', type: 'search' }, { tagName: 'INPUT', type: 'number' }, { tagName: 'TEXTAREA' }, { tagName: 'DIV', isContentEditable: true }]) assert.equal(pole(ok), true, JSON.stringify(ok));
  for (const nie of [{ tagName: 'INPUT', type: 'checkbox' }, { tagName: 'INPUT', type: 'file' }, { tagName: 'BUTTON' }, { tagName: 'INPUT', type: 'submit' }, null]) assert.equal(!!pole(nie), false);
  const f = wytnij('function ustawDolnyOdstep', 'document.addEventListener(\'focusin\'');
  assert.match(f, /window\.innerHeight - gora \+ 16/); assert.match(NUT, /id="pw-karta"/); assert.match(NUT, /id="pw-reczny"/);
  const widok = wytnij('<div id="przepis-widok"', '<div id="przepis-form"'); assert.ok(widok.indexOf('id="pw-karta"') < widok.indexOf('id="pw-reczny"') && widok.indexOf('id="pw-zamknij-rz"') > widok.indexOf('id="pw-reczny"'));
});

test('(5b) nasłuch fokusu: pole tekstowe dodaje klasę ukrywającą pasek, zejście z pola ją zdejmuje, przycisk jej nie dodaje', () => {
  const kl = new Set(), nas = {}, odstep = [];
  const ctx = vm.createContext({ setTimeout: (f) => f(), ustawDolnyOdstep: () => odstep.push(1) });
  ctx.document = { body: { classList: { add: (x) => kl.add(x), remove: (x) => kl.delete(x) } }, addEventListener: (n, f) => { nas[n] = f; }, activeElement: null };
  const kod = wytnij('function _poleTekstowe', 'function ustawDolnyOdstep') + wytnij("document.addEventListener('focusin'", "window.addEventListener('load', function () { setTimeout(ustawDolnyOdstep");
  vm.runInContext(kod, ctx);
  nas.focusin({ target: { tagName: 'BUTTON' } }); assert.equal(kl.has('klawiatura-otwarta'), false);
  nas.focusin({ target: { tagName: 'INPUT', type: 'search' } }); assert.equal(kl.has('klawiatura-otwarta'), true);
  ctx.document.activeElement = { tagName: 'TEXTAREA' }; nas.focusout(); assert.equal(kl.has('klawiatura-otwarta'), true, 'fokus przeszedł na inne pole: pasek nadal ukryty');
  ctx.document.activeElement = { tagName: 'BODY' }; nas.focusout(); assert.equal(kl.has('klawiatura-otwarta'), false); assert.ok(odstep.length >= 1, 'po zamknięciu klawiatury odstęp przeliczony');
});
