/* BLIZNA 579 (10.12.2026): Jedzenie, ulubione na froncie (tabela przepisy_ulubione), karta „Tydzień startowy”, emblematy startu w Tygodniu, banery dnia.
   1) stałe i tydzienStartowy(): teksty dokładnie wg zlecenia, dystans z celu albo z planu, krótki start, nieznany dystans, granice dni;
   2) ulubione: serduszko na liście, w karcie i w widoku, zapis z cofaniem, zakładka, grupa „Moje”;
   3) karta startowa na ekranie, emblematy w Tygodniu;
   4) banery: 7 plików w assets, bez precache. */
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

test('(1) teksty startowe dokładnie wg zlecenia, bez długich myślników, kcal i gramów; próg 21 km', () => {
  assert.deepEqual(plain(M.START_TEKSTY), {
    trzy: 'Do startu 3 dni. Jedz normalnie, ale do każdego posiłku dołóż porcję węglowodanów: makaron, ryż, ziemniaki albo pieczywo.',
    dwa: 'Do startu 2 dni. Węglowodany w każdym posiłku, mniej surowych warzyw i ostrych przypraw. Pij regularnie.',
    przed: 'Jutro start. Kolacja wcześnie i znana: makaron albo ryż, bez nowości i ciężkich sosów. Przygotuj śniadanie i to, co weźmiesz na trasę.',
    rano: 'Śniadanie 2-3 godziny przed startem, takie jak przed mocnymi treningami. Ostatnie łyki wody do 30 minut przed.',
    trasa: 'Na trasie żel albo coś słodkiego co 30-45 minut, popijane wodą. Tylko to, co sprawdziłeś na treningu.',
    meta: 'Najpierw picie i coś słodkiego, w ciągu 2 godzin normalny posiłek.',
    krotki: 'Krótki start. Nie musisz jeść więcej, liczy się znana kolacja i dobre śniadanie.'
  });
  assert.equal(M.PROG_DLUGI_START_KM, 21);
  const wszystko = JSON.stringify([M.START_TEKSTY, M.START_ETYKIETY]); assert.doesNotMatch(wszystko, /[—–]/); assert.doesNotMatch(wszystko, /kcal|kalori|\d+\s?g\b/i);
  assert.equal(M.GRUPA_MOJE.klucz, 'moje'); assert.equal(M.nazwaGrupy('moje'), 'Moje');
});

const D = '2026-12-10', dp = (n) => new Date(Date.UTC(2026, 11, 10 + n)).toISOString().slice(0, 10);
const klucze = (s) => s.wiersze.map((w) => w.klucz).join(',');
test('(2) tydzienStartowy(): wiersze zależą od dni do startu i dystansu; start poza 3 dniami albo w przeszłości = brak karty', () => {
  const pol = M.tydzienStartowy(D, [{ date: dp(3), distance_km: 21.1 }], []);
  assert.equal(klucze(pol), 'trzy,dwa,przed,rano,trasa,meta'); assert.equal(pol.dniDoStartu, 3); assert.equal(pol.dystansKm, 21.1); assert.deepEqual(plain(pol.wiersze.filter((w) => w.dzis).map((w) => w.klucz)), ['trzy']);
  assert.equal(pol.stopka, M.STOPKA, 'ta sama notka co w Paliwie');
  assert.equal(klucze(M.tydzienStartowy(D, [{ date: dp(2), distance_km: 42.2 }], [])), 'dwa,przed,rano,trasa,meta');
  assert.equal(klucze(M.tydzienStartowy(D, [{ date: dp(1), distance_km: 42.2 }], [])), 'przed,rano,trasa,meta');
  const dzienStartu = M.tydzienStartowy(D, [{ date: D, distance_km: 10 }], []); assert.equal(klucze(dzienStartu), 'rano,meta'); assert.deepEqual(plain(dzienStartu.wiersze.filter((w) => w.dzis).map((w) => w.klucz)), ['rano']);
  assert.equal(klucze(M.tydzienStartowy(D, [{ date: D, distance_km: 21 }], [])), 'rano,trasa,meta', '21 km to już „na trasie”');
  const krotki = M.tydzienStartowy(D, [{ date: dp(3), distance_km: 5 }], []); assert.equal(klucze(krotki), 'krotki,przed,rano,meta', 'krótki: jedno zdanie zamiast 3 i 2 dni, bez trasy'); assert.deepEqual(plain(krotki.wiersze.filter((w) => w.dzis).map((w) => w.klucz)), ['krotki']);
  assert.equal(klucze(M.tydzienStartowy(D, [{ date: dp(1), distance_km: 5 }], [])), 'przed,rano,meta');
  assert.equal(klucze(M.tydzienStartowy(D, [{ date: dp(3) }], [])), 'trzy,dwa,przed,rano,meta', 'dystans nieznany: wersja krótka bez „na trasie”'); assert.equal(M.tydzienStartowy(D, [{ date: dp(3) }], []).dystansKm, null);
  assert.equal(M.tydzienStartowy(D, [{ date: dp(4), distance_km: 42 }], []), null, 'za 4 dni: jeszcze nie'); assert.equal(M.tydzienStartowy(D, [{ date: dp(-1), distance_km: 42 }], []), null, 'wczoraj: już nie');
  assert.equal(M.tydzienStartowy(D, [], []), null); assert.equal(M.tydzienStartowy('zły', [{ date: D }], []), null); assert.equal(M.tydzienStartowy(D, null, null), null);
  const zPlanu = M.tydzienStartowy(D, [{ date: dp(2) }], [{ date: dp(2), type: 'Start', status: 'planned', distance_km: 21.0975 }]); assert.equal(zPlanu.dystansKm, 21.0975, 'dystans z wiersza startu w planie'); assert.match(klucze(zPlanu), /trasa/);
  const zCelu = M.tydzienStartowy(D, [{ date: dp(2), distance_km: 10 }], [{ date: dp(2), type: 'Start', status: 'planned', distance_km: 42 }]); assert.equal(zCelu.dystansKm, 10, 'dystans z celu ma pierwszeństwo');
  const opusz = M.tydzienStartowy(D, [], [{ date: dp(2), type: 'Start', status: 'missed', distance_km: 42 }]); assert.equal(opusz, null, 'opuszczony start się nie liczy');
  const dwa = M.tydzienStartowy(D, [{ date: dp(3), distance_km: 42 }, { date: dp(1), distance_km: 5 }], []); assert.equal(dwa.dniDoStartu, 1, 'najbliższy start'); assert.equal(dwa.dystansKm, 5);
});

test('(3) tydzien(): dzień startu ma emblemat start, 1 do 3 dni przed nim przed-startem; kategorie i teksty bez zmian', () => {
  const w = M.tydzien(D, [], [dp(4)]);
  assert.deepEqual(plain(w.dni.map((d) => d.emblemat)), ['brak-planu', 'przed-startem', 'przed-startem', 'przed-startem', 'start', 'brak-planu', 'brak-planu']);
  assert.deepEqual(plain(w.dni.map((d) => d.kategoria)), ['brak-planu', 'brak-planu', 'brak-planu', 'przed-startem', 'start', 'brak-planu', 'brak-planu'], 'kategoria dnia bez zmian');
  const dlugi = M.tydzien(D, [{ date: dp(1), type: 'Wybieganie', status: 'planned' }], [dp(3)]); assert.equal(dlugi.dni[1].emblemat, 'przed-startem'); assert.equal(dlugi.dni[1].kategoria, 'dlugi');
  const wtp = M.tydzien(D, [{ date: dp(1), type: 'Start', status: 'planned' }], []); assert.deepEqual(plain(wtp.dni.slice(0, 3).map((d) => d.emblemat)), ['przed-startem', 'start', 'brak-planu']);
  assert.match(NUT, /M\.banerPaliwa\(d\.emblemat \|\| d\.kategoria\)/);
});

function elem(id) { return { id, value: '', innerHTML: '', textContent: '', hidden: false, style: {}, children: [], attrs: {}, dataset: {}, classList: { s: new Set(), add(x) { this.s.add(x); }, remove(x) { this.s.delete(x); }, toggle(x, v) { v ? this.s.add(x) : this.s.delete(x); }, contains(x) { return this.s.has(x); } }, appendChild(c) { this.children.push(c); }, removeAttribute() {}, setAttribute(k, v) { this.attrs[k] = v; }, insertAdjacentHTML(_, h) { this.innerHTML += h; }, querySelectorAll() { return []; } }; }
function strona({ reczne = [], biblioteka = [], ulubione = [], kategoria = null, moderator = false, bladZapisu = null } = {}) {
  const dom = {}, get = (id) => dom[id] || (dom[id] = elem(id)); const wywolania = [];
  const sb = { from: (t) => {
    const q = { _t: t, _op: 'select', select() { return q; }, order(k, o) { q._ord = [k, o && o.ascending]; return q; }, eq(k, v) { (q._eq = q._eq || []).push([k, v]); return q; },
      delete() { q._op = 'delete'; return q; }, insert(w) { q._op = 'insert'; q._w = w; return q; },
      then(ok, ko) { wywolania.push({ tab: t, op: q._op, eq: q._eq, w: q._w, ord: q._ord }); const dane = t === 'recipes' ? biblioteka : (t === 'przepisy_ulubione' && q._op === 'select' ? ulubione : []); return Promise.resolve({ data: dane, error: q._op !== 'select' && t === 'przepisy_ulubione' ? bladZapisu : null }).then(ok, ko); } };
    return q; } };
  const ctx = vm.createContext({ console: { warn() {}, log() {}, error() {} }, Promise, Array, Object, Number, String, JSON, Set, Math, URLSearchParams, sb, _athleteId: 'a-1', _paliwoKategoria: kategoria,
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  ctx.window = ctx; ctx.addEventListener = () => {}; ctx.location = { search: '' }; const toasty = []; ctx.showToast = (x) => toasty.push(x);
  ctx.document = { getElementById: get, body: { classList: { add() {}, remove() {} }, style: {} }, createElement: () => ({ className: '', textContent: '', type: '' }), querySelectorAll: () => [] };
  ctx.setTimeout = () => 1; ctx.clearTimeout = () => {};
  for (const p of ['tekst.mjs', 'przepisy-szukaj.mjs', 'jedzenie-paliwo.mjs']) vm.runInContext(fs.readFileSync(path.join(K, 'js', p), 'utf8'), ctx);
  ctx.guessMealType = () => 'lunch'; ctx.MEAL_KEY2RECIPEPL = { lunch: 'obiad' }; ctx._recipeCardHtml = (r) => '<karta>' + r.title + '</karta>'; ctx.proposeMeal = () => {}; ctx.otworzPrzepis = () => {};
  const kod = 'let _przepisy = ' + JSON.stringify(reczne) + '; let _przepisyGotowe = true; let _przepisyAutorzy = {}; function przepisAdresZdjecia() { return Promise.resolve(null); } let _przepisyModerator = ' + moderator + '; let _paliwoKategoria = ' + JSON.stringify(kategoria) + '; function przepisPoId(id) { return _przepisy.find(r => String(r.id) === String(id)) || null; }\n' +
    wytnij('function przepisPaliwoMod()', 'function tekstPorcji') + wytnij('// ── 📚 Przepisy: jedno okno', '/* Pasek Szukaj/Skanuj/Zdjęcie') + '\nthis.f = { przepisyRysuj, przepisyBiblioteka, przepisyGrupa, toggleUlubiony, ulubRysuj, ulubOtworz, _libDane, _loadFavs, _serceHtml, stan: () => _ulubLista };';
  vm.runInContext(kod, ctx);
  return { f: ctx.f, el: get, wywolania, toasty };
}
const BIB = (n) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, title: 'Przepis obiadowy ' + i, kcal: 300, prep_minutes: 20, tags: ['obiad'], ingredients: [{ item: 'x' }] }));
const REC = [{ id: 'r1', tytul: 'Owsianka trenera', skladniki: ['płatki'], pory: ['przed_treningiem'], opublikowany: true, czas_min: 10 }];
const U = (rodzaj, id, at) => ({ rodzaj, przepis_id: id, created_at: at });

test('(4) ulubione: odczyt z przepisy_ulubione, zakładka z listą najnowszych na górze, pusty stan, kafel „Moje” tylko gdy coś zapamiętano, serduszko w wierszu i karcie', async () => {
  const pusta = strona({ reczne: REC, biblioteka: BIB(3) }); await pusta.f._libDane(); pusta.f.ulubRysuj();
  const q = pusta.wywolania.find((w) => w.tab === 'przepisy_ulubione'); assert.equal(q.op, 'select'); assert.deepEqual(plain(q.ord), ['created_at', false], 'najnowsze pierwsze już z bazy'); assert.ok(!pusta.wywolania.some((w) => w.tab === 'recipe_favorites'), 'stara tabela nietknięta');
  assert.match(pusta.el('ulub-lista').textContent || pusta.el('ulub-lista').children.map((c) => c.textContent).join(' '), /Dotknij serduszka przy przepisie, żeby go tu zapisać\./);
  pusta.f.przepisyBiblioteka(); assert.doesNotMatch(pusta.el('przepisy-wyniki').innerHTML, /bib-grupa gr-moje/, 'bez ulubionych: bez kafla Moje');
  const s = strona({ reczne: REC, biblioteka: BIB(3), ulubione: [U('biblioteka', 'b1', '2026-12-10T12:00:00Z'), U('reczny', 'r1', '2026-12-09T12:00:00Z'), U('biblioteka', 'zniknal', '2026-12-08T12:00:00Z')] });
  await s.f._libDane(); s.f.ulubRysuj(); const h = s.el('ulub-lista').innerHTML;
  assert.deepEqual([...h.matchAll(/class="przepis-tytul">([^<]*)</g)].map((m) => m[1]), ['Przepis obiadowy 1', 'Owsianka trenera'], 'najnowsze na górze, martwa pozycja pominięta');
  assert.equal((h.match(/class="serce on"/g) || []).length, 2); assert.match(h, /data-rodzaj="biblioteka" data-rid="b1" aria-pressed="true"/); assert.match(h, /data-rodzaj="reczny" data-rid="r1"/);
  s.f.przepisyBiblioteka(); const g = s.el('przepisy-wyniki').innerHTML;
  assert.match(g, /class="bib-grupa gr-moje"[^>]*><span class="bib-grupa-nazwa">Moje<\/span><span class="bib-grupa-licz">2</); assert.ok(g.indexOf('bib-grupa gr-moje') < g.indexOf('bib-grupa gr-obiady'), 'Moje na początku kafli');
  s.f.przepisyGrupa('moje'); const calosc = s.el('przepisy-wyniki').innerHTML, l = calosc.slice(calosc.indexOf('class="bib-gl"')); assert.match(l, /Moje \(2\)/); assert.deepEqual([...l.matchAll(/class="przepis-tytul">([^<]*)</g)].map((m) => m[1]), ['Przepis obiadowy 1', 'Owsianka trenera']);
  s.f.przepisyGrupa(null); assert.match(s.el('przepisy-wyniki').innerHTML, /class="serce( on)?" data-rodzaj="biblioteka"/, 'serduszko też w podpowiedziach i na liście');
  assert.match(s.f._serceHtml('biblioteka', 'b9', true), /class="serce serce-lg" data-rodzaj="biblioteka" data-rid="b9" aria-pressed="false" aria-label="Dodaj do ulubionych"[^>]*><span class="ik ik-serce" aria-hidden="true"><\/span><\/button>/);
  assert.match(wytnij('function _recipeCardHtml', 'function '), /_serceHtml\('biblioteka', recipe\.id, true\)/, 'serduszko w widoku przepisu z biblioteki');
  assert.match(NUT, /id="pw-serce"/); assert.match(wytnij('async function otworzPrzepis', 'function zamknijPrzepis'), /_ustawSerca\('reczny', r\.id\)/, 'serduszko w widoku przepisu ręcznego');
});

test('(5) zapis serduszka: dodanie = insert (rodzaj i id, bez user_id), usunięcie = delete po rodzaju i id, błąd cofa i daje komunikat, 23505 to nie błąd', async () => {
  const s = strona({ biblioteka: BIB(2), reczne: REC }); await s.f._libDane();
  await s.f.toggleUlubiony('biblioteka', 'b0'); assert.deepEqual(plain(s.f.stan().map((f) => [f.rodzaj, f.przepis_id])), [['biblioteka', 'b0']]);
  const ins = s.wywolania.find((w) => w.op === 'insert'); assert.deepEqual(plain(ins.w), { rodzaj: 'biblioteka', przepis_id: 'b0' }, 'konto wpisuje baza');
  await s.f.toggleUlubiony('reczny', 'r1'); assert.deepEqual(plain(s.f.stan().map((f) => f.przepis_id)), ['r1', 'b0'], 'najnowsze pierwsze');
  await s.f.toggleUlubiony('biblioteka', 'b0'); const del = s.wywolania.find((w) => w.op === 'delete'); assert.deepEqual(plain(del.eq), [['rodzaj', 'biblioteka'], ['przepis_id', 'b0']]); assert.deepEqual(plain(s.f.stan().map((f) => f.przepis_id)), ['r1']);
  await s.f.toggleUlubiony('zly', 'x'); await s.f.toggleUlubiony('biblioteka', ''); assert.equal(s.f.stan().length, 1, 'zły rodzaj albo pusty id: nic');
  const zle = strona({ biblioteka: BIB(1), bladZapisu: { code: '42501', message: 'x' } }); await zle.f._libDane(); await zle.f.toggleUlubiony('biblioteka', 'b0');
  assert.equal(zle.f.stan().length, 0, 'błąd bazy: cofnięte'); assert.deepEqual(plain(zle.toasty), ['Nie udało się zapisać. Spróbuj jeszcze raz.']);
  const dup = strona({ biblioteka: BIB(1), bladZapisu: { code: '23505', message: 'dup' } }); await dup.f._libDane(); await dup.f.toggleUlubiony('biblioteka', 'b0'); assert.equal(dup.f.stan().length, 1, 'już zapisany w bazie: zostaje'); assert.deepEqual(dup.toasty, []);
  assert.doesNotMatch(NUT, /recipe_favorites|_libFavs|toggleFavorite|fav-star/, 'stara tabela i stary kod usunięte z frontu');
});

function ekranStart(plan, widok = true) {
  const dom = {}, get = (id) => dom[id] || (dom[id] = elem(id));
  const ctx = vm.createContext({ console, Math, Date, Number, String, escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), isViewingToday: () => widok });
  ctx.window = ctx; ctx.document = { getElementById: get }; vm.runInContext(MODUL, ctx);
  vm.runInContext('let _paliwoPlan = null;\n' + wytnij('function odswiezStart', 'function odswiezPaliwo') + '\nthis.f = odswiezStart; this.ustaw = (p) => { _paliwoPlan = p; };', ctx); ctx.ustaw(plan);
  return { f: ctx.f, el: get('start-karta') };
}
const dzis = new Date().toLocaleDateString('en-CA'); const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };

test('(6) karta „Tydzień startowy”: nad kartą Paliwa, półmaraton 6 wierszy z dystansem, 5 km krótka wersja, bez startu albo inny dzień = ukryta, notka jak w Paliwie', () => {
  assert.ok(NUT.indexOf('id="start-karta"') > 0 && NUT.indexOf('id="start-karta"') < NUT.indexOf('id="paliwo-karta"'), 'nad kartą Paliwa'); assert.match(NUT, /id="start-karta"[^>]*style="display:none;"/);
  const pol = ekranStart({ treningi: [], starty: [plus(3)], cele: [{ date: plus(3), distance_km: 21.1 }] }); pol.f(); const h = pol.el.innerHTML;
  assert.equal(pol.el.style.display, ''); assert.match(h, /Tydzień startowy · 21,1 km/); assert.equal((h.match(/paliwo-wiersz/g) || []).length, 6); assert.match(h, /paliwo-wiersz dzis"><div class="paliwo-moment">3 dni przed</);
  assert.match(h, /Na trasie żel albo coś słodkiego co 30-45 minut/); assert.match(h, /To ogólne wskazówki, nie dieta\./); assert.doesNotMatch(h, /kcal|[—–]/);
  assert.doesNotMatch(h, /paliwo-grafika|paliwo-przed-startem/, 'karta startowa bez emblematu');
  const krotki = ekranStart({ treningi: [], starty: [plus(2)], cele: [{ date: plus(2), distance_km: 5 }] }); krotki.f(); const k = krotki.el.innerHTML;
  assert.match(k, /Krótki start\. Nie musisz jeść więcej/); assert.doesNotMatch(k, /Do startu 2 dni|Do startu 3 dni|Na trasie/); assert.match(k, /Jutro start\./); assert.match(k, /Tydzień startowy · 5 km/);
  const dzienStartu = ekranStart({ treningi: [], starty: [dzis], cele: [{ date: dzis, distance_km: 42.2 }] }); dzienStartu.f(); assert.match(dzienStartu.el.innerHTML, /paliwo-wiersz dzis"><div class="paliwo-moment">Dzień startu, rano/); assert.doesNotMatch(dzienStartu.el.innerHTML, /paliwo-start\.webp|<img/);
  const nieznany = ekranStart({ treningi: [], starty: [plus(1)], cele: [{ date: plus(1), distance_km: null }] }); nieznany.f(); assert.doesNotMatch(nieznany.el.innerHTML, /Na trasie/); assert.doesNotMatch(nieznany.el.innerHTML, / km</);
  const daleko = ekranStart({ treningi: [], starty: [plus(5)], cele: [{ date: plus(5), distance_km: 42 }] }); daleko.el.style.display = ''; daleko.f(); assert.equal(daleko.el.style.display, 'none'); assert.equal(daleko.el.innerHTML, '');
  const innyDzien = ekranStart({ treningi: [], starty: [plus(1)], cele: [{ date: plus(1), distance_km: 42 }] }, false); innyDzien.el.style.display = ''; innyDzien.f(); assert.equal(innyDzien.el.style.display, 'none');
  const brakPlanu = ekranStart(null); brakPlanu.el.style.display = ''; brakPlanu.f(); assert.equal(brakPlanu.el.style.display, 'none');
  const kod = wytnij('async function zaladujPaliwo', '/* blizna-577'); assert.match(kod, /\.select\('date, type, status, distance_km'\)/); assert.match(kod, /distance_km: Number\(g && g\.distance_km\) > 0/); assert.match(kod, /cele: cele/);
  assert.match(wytnij('function odswiezPaliwo', 'async function zaladujPaliwo'), /odswiezStart\(\);/);
});

test('(7) banery dnia: siedem plików w assets/ui/jedzenie pod nazwami baner-<typ>.webp, tło zastępcze zostaje, bez precache', () => {
  for (const k of Object.values(M.KATEGORIE)) { const f = path.join(K, M.banerPaliwa(k)); assert.ok(fs.existsSync(f), 'plik: ' + M.banerPaliwa(k)); assert.ok(fs.statSync(f).size > 5000 && fs.statSync(f).size < 150000, 'rozsądny rozmiar: ' + k); }
  assert.deepEqual(Object.values(M.KATEGORIE).sort(), ['brak-planu', 'dlugi', 'jakosci', 'lekki', 'przed-startem', 'start', 'wolny']);
  for (const k of ['dlugi', 'jakosci', 'start', 'przed-startem', 'wolny']) assert.ok(NUT.includes('[data-baner="' + k + '"]'), 'tło zastępcze zostaje: ' + k);
  assert.match(NUT, /img\.onerror = function \(\) \{ img\.classList\.remove\('on'\)/, 'błąd ładowania: tło zastępcze');
  const sw = fs.readFileSync(path.join(K, 'sw.js'), 'utf8'); assert.doesNotMatch(sw, /assets\/ui\/jedzenie\/baner-/); assert.doesNotMatch(sw, /przepisy_ulubione/);
});
