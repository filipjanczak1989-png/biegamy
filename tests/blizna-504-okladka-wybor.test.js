/* BLIZNA 504 (Filip 4.12, Profil B paczka B2): wybór okładki profilu. Arkusz „Wybierz tło” jako warstwa bmWarstwa (wejście: przycisk na okładce własnego profilu
   i wiersz w Ustawieniach → Wygląd), Automat + sceny katalogu 491 w zakładkach pór roku (obrazy zakładki dopiero po otwarciu), zapis do athletes.okladka_scena
   (optymistyczny, błąd cofa i daje jeden komunikat), odczyt u siebie, u trenera i na cudzym publicznym profilu. zawodnik.html (hash 336) i baza bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const P = czytaj('profil.html'), KAT = czytaj('js/sceny-katalog.js');
const fn = (n) => { let a = P.indexOf('\nasync function ' + n + '(') + 1; if (a <= 0) a = P.indexOf('\nfunction ' + n + '(') + 1; assert.ok(a > 0, n); return P.slice(a, P.indexOf('\n}', a) + 2); };
const js = (x) => JSON.parse(JSON.stringify(x));
const katalog = () => { const w = {}; vm.runInNewContext(KAT, { window: w, Date, Math }); return w.BM_SCENY; };

function swiat(opcje) {
  const o = Object.assign({ wlasny: true, wynik: { data: [{ id: 'a' }], error: null } }, opcje || {});
  const S = katalog();
  const el = (id) => ({ id, style: {}, dataset: {}, attrs: {}, classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, removeAttribute(k) { delete this[k]; }, innerHTML: '', textContent: '' });
  const E = { 'pb-scena': el('pb-scena'), 'okl-auto': el('okl-auto'), 'okladka-overlay': el('okladka-overlay'), 'settings-overlay': el('settings-overlay'), 'okl-wiersz-wart': el('okl-wiersz-wart') };
  E['pb-scena'].complete = false; E['pb-scena'].naturalWidth = 0;
  const boxy = ['zima', 'wiosna', 'lato', 'jesien'].map((p) => Object.assign(el('b-' + p), { dataset: { sc: p }, hidden: true }));
  const taby = ['zima', 'wiosna', 'lato', 'jesien'].map((p) => Object.assign(el('t-' + p), { dataset: { pora: p } }));
  const wywolania = { update: [], toast: [], zgloszenia: [], warstwy: [], zamkniecie: 0 };
  const sb = { from(t) { const c = { t, dane: null, filtry: [] }; const q = { update(d) { c.dane = d; return q; }, eq(k, v) { c.filtry.push([k, v]); return q; }, select() { wywolania.update.push(c); return typeof o.wynik === 'function' ? o.wynik() : Promise.resolve(o.wynik); } }; return q; } };
  const ctx = vm.createContext({
    window: { BM_SCENY: S, bmWarstwa: { otworz(f) { wywolania.warstwy.push(f); return () => { wywolania.zamkniecie++; f(); }; } }, zglosNieudanyZapis: (...a) => wywolania.zgloszenia.push(a) },
    document: { body: { style: {} }, getElementById: (id) => E[id] || null,
      querySelectorAll(s) { return s === '#okl-siatka [data-sc]' ? boxy : s === '#okladka-overlay .okl-taby button' ? taby : []; } },
    sb, Date, Math, _isOwnProfile: o.wlasny, _myId: 'moje-id', _profileData: {}, showToast: (m) => wywolania.toast.push(m), escAttr: (s) => (s || '').replace(/"/g, '&quot;'),
  });
  const nazwy = ['_okNazwaOk', '_okAutomat', '_pbScena', '_okZProfilu', '_okOznacz', '_okPokazPore', 'openOkladka', 'closeOkladka', '_zamknijOkladka', 'wybierzOkladke'];
  vm.runInContext('var _okladkaScena = null, _okWarstwa = null, _okPora = null;\n' + nazwy.map(fn).join('\n'), ctx);
  return { S, E, boxy, taby, wywolania, ctx, img: E['pb-scena'], stan: () => vm.runInContext('_okladkaScena', ctx), uruchom: (k) => vm.runInContext(k, ctx) };
}
const obrazy = (b) => (b.innerHTML.match(/<img /g) || []).length;

test('(1) katalog: poNazwie oddaje te same dane co wybierz; nazwa spoza listy, zły format i nie-tekst = null; wybierz i krok 11 bez zmian', () => {
  const S = katalog();
  const n = S.SCENY.lato[3], o = S.poNazwie(n);
  assert.deepEqual(js(o), { nazwa: n, src: 'assets/ui/sceny/' + n + '.webp', srcset: 'assets/ui/sceny/' + n + '-480.webp 480w, assets/ui/sceny/' + n + '.webp 714w', szer: 714, wys: 458 });
  const z = S.wybierz('2026-12-03', 'Wybieganie'); assert.deepEqual(js(S.poNazwie(z.nazwa)), js(z), 'te same dane co wybierz');
  for (const zle of [null, undefined, '', 42, {}, 'lato-nie-ma-takiej', 'zima-', 'Lato-' + S.SCENY.lato[0].slice(5), '../' + n, n + '.webp', 'x'.repeat(41), 'jesien-' + 'a'.repeat(40)]) assert.equal(S.poNazwie(zle), null, String(zle));
  for (const nazwa of S.lista()) assert.ok(S.poNazwie(nazwa), nazwa);
  assert.equal(S.wybierz('2026-12-03', 'Start').nazwa, 'zima-race'); assert.match(KAT, /KROK = 11/);
});

test('(2) wejścia: przycisk na okładce tylko w trybie A (własny profil), wiersz w Wygląd; arkusz jako warstwa bmWarstwa; odczyt okladka_scena w obu zapytaniach', () => {
  assert.equal(P.split('p-tile-okladka').length - 1, 3, 'przycisk: znacznik, odsłonięcie u siebie, ukrycie dla wylogowanego');
  assert.ok(P.includes('<button type="button" id="p-tile-okladka" class="pb-okl-btn" aria-label="Zmień tło okładki" onclick="openOkladka()" style="display:none;">Zmień tło</button>'), 'domyślnie ukryty');
  const wlasny = P.slice(P.indexOf("  if (_isOwnProfile) {\n    ['add-goal-btn'"), P.indexOf('  // Sprawdź prywatność cudzego profilu'));
  assert.ok(wlasny.includes("getElementById('p-tile-okladka')"), 'odsłaniany tylko w bloku własnego profilu');
  assert.ok(P.slice(P.indexOf('id="wyglad-section"'), P.indexOf('id="haslo-section"')).includes('onclick="openOkladka()"'), 'wiersz w Ustawienia → Wygląd');
  assert.match(fn('openOkladka'), /bmWarstwa\.otworz\(function \(\) \{ _okWarstwa = null; _zamknijOkladka\(\); \}\)/); assert.match(fn('closeOkladka'), /var z = _okWarstwa; _okWarstwa = null; z\(\);/);
  assert.ok(P.includes('id="okladka-overlay"') && P.includes('id="okl-auto"'));
  assert.ok(P.includes("gender,okladka_scena')"), 'tabela (własny, trener)'); assert.ok(P.includes("hr_public,city,okladka_scena')"), 'widok public_athletes (cudzy publiczny)');
  assert.ok(P.indexOf('_okZProfilu(ath);') > P.indexOf('_profileData = ath;') && P.indexOf('_okZProfilu(ath);') < P.indexOf('// Data urodzenia'), 'okładka ustawiana po wczytaniu wiersza');
  assert.ok(!P.includes('#feed-tabs,#add-post-btn{display:none!important;}') && !P.includes('id="add-post-btn"'), 'schowane posty usunięte razem z kodem (blizna-508)');
});

test('(3) arkusz: otwiera się przez bmWarstwa, wstecz zamyka; zakładka pory dociąga obrazy dopiero po otwarciu (nie wszystkie 106 naraz), miniatury -480, lazy, stałe wymiary', () => {
  const w = swiat(); w.uruchom('openOkladka()');
  assert.equal(w.wywolania.warstwy.length, 1, 'jedna warstwa historii'); assert.ok(w.E['okladka-overlay'].classList.contains('open'));
  const otwarte = w.boxy.filter((b) => obrazy(b) > 0); assert.equal(otwarte.length, 1, 'tylko zakładka bieżącej pory');
  const p = otwarte[0].dataset.sc; assert.equal(obrazy(otwarte[0]), w.S.SCENY[p].length); assert.ok(obrazy(otwarte[0]) < 106);
  const html = otwarte[0].innerHTML, ile = w.S.SCENY[p].length;
  assert.equal((html.match(/loading="lazy"/g) || []).length, ile, 'lazy'); assert.equal((html.match(/width="480" height="308"/g) || []).length, ile, 'stałe wymiary');
  assert.equal((html.match(/-480\.webp/g) || []).length, ile, 'miniatury 480');
  assert.equal(w.boxy.filter((b) => !b.hidden).length, 1);
  w.uruchom("_okPokazPore('" + (p === 'zima' ? 'lato' : 'zima') + "')");
  assert.equal(w.boxy.filter((b) => obrazy(b) > 0).length, 2, 'druga zakładka dopiero po jej otwarciu'); assert.ok(w.boxy.reduce((a, b) => a + obrazy(b), 0) < 106);
  w.uruchom('closeOkladka()'); assert.equal(w.wywolania.zamkniecie, 1); assert.ok(!w.E['okladka-overlay'].classList.contains('open'), 'wstecz zamyka arkusz');
  const obcy = swiat({ wlasny: false }); obcy.uruchom('openOkladka()'); assert.equal(obcy.wywolania.warstwy.length, 0, 'cudzy profil: arkusz się nie otwiera');
});

test('(4) zapis: okładka zmienia się od razu, update tylko własnego wiersza; null = powrót do automatu; nazwa spoza katalogu nie jest wysyłana', async () => {
  const w = swiat(); const n = w.S.SCENY.wiosna[2];
  const p = w.uruchom("wybierzOkladke('" + n + "')");
  assert.equal(w.stan(), n); assert.ok(w.img.src.endsWith(n + '.webp'), 'zmiana przed odpowiedzią bazy'); assert.ok(w.img.srcset.includes(n + '-480.webp 480w'));
  await p;
  const c = w.wywolania.update[0]; assert.equal(c.t, 'athletes'); assert.deepEqual(js(c.dane), { okladka_scena: n }); assert.deepEqual(js(c.filtry), [['id', 'moje-id']]);
  assert.equal(w.wywolania.toast.length, 0);
  await w.uruchom('wybierzOkladke(null)');
  assert.equal(w.stan(), null); assert.deepEqual(js(w.wywolania.update[1].dane), { okladka_scena: null });
  const dzis = w.uruchom('(function(){var d=new Date(),p=function(n){return (n<10?"0":"")+n};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())})()');
  assert.equal(w.img.src, w.S.wybierz(dzis, '').src, 'automat = scena z daty');
  const przed = w.wywolania.update.length;
  for (const zla of ['lato-nie-ma-takiej', '../x', 'zima-long.webp', 42]) await w.uruchom('wybierzOkladke(' + JSON.stringify(zla) + ')');
  assert.equal(w.wywolania.update.length, przed, 'nazwa spoza BM_SCENY.lista() nie wychodzi do bazy'); assert.equal(w.stan(), null);
  const ten = swiat(); await ten.uruchom('wybierzOkladke(null)'); assert.equal(ten.wywolania.update.length, 0, 'bez zmiany: brak zapisu');
  const cudzy = swiat({ wlasny: false }); await cudzy.uruchom("wybierzOkladke('" + cudzy.S.SCENY.lato[0] + "')"); assert.equal(cudzy.wywolania.update.length, 0, 'cudzy profil nic nie zapisuje');
});

test('(5) błąd zapisu (błąd bazy, brak zmienionego wiersza, wyjątek) cofa do poprzedniej okładki, jeden komunikat i zgłoszenie', async () => {
  for (const wynik of [{ data: null, error: { message: 'x' } }, { data: [], error: null }, () => Promise.reject(new Error('sieć'))]) {
    const w = swiat({ wynik }); const a = w.S.SCENY.zima[0], b = w.S.SCENY.jesien[1];
    w.uruchom('_okZProfilu({ okladka_scena: ' + JSON.stringify(a) + ' })'); const przed = w.img.src;
    const p = w.uruchom("wybierzOkladke('" + b + "')"); assert.ok(w.img.src.endsWith(b + '.webp')); await p;
    assert.equal(w.stan(), a, 'wrócił poprzedni wybór'); assert.equal(w.img.src, przed); assert.equal(w.wywolania.toast.length, 1, 'jeden komunikat'); assert.match(w.wywolania.toast[0], /Nie udało się/);
    assert.equal(w.wywolania.zgloszenia.length, 1);
  }
  const w = swiat({ wynik: { data: null, error: { message: 'x' } } }); await w.uruchom("wybierzOkladke('" + w.S.SCENY.lato[1] + "')"); assert.equal(w.stan(), null, 'poprzednio był automat: wraca do automatu');
});

test('(6) odczyt: zapisana scena (własny, trener, cudzy publiczny); nieznana nazwa, null i brak pola = automat; nic nie trzyma starej okładki', () => {
  const w = swiat(); const n = w.S.SCENY.jesien[7];
  w.uruchom('_okZProfilu({ okladka_scena: ' + JSON.stringify(n) + ' })'); assert.ok(w.img.src.endsWith(n + '.webp')); assert.equal(w.stan(), n);
  w.uruchom('_okZProfilu({})'); const auto = w.img.src; assert.ok(auto, 'automat ma scenę'); assert.ok(!auto.endsWith(n + '.webp') || w.S.wybierz('2000-01-01', '') !== null);
  for (const zle of ['{ okladka_scena: "lato-nie-ma-takiej" }', '{ okladka_scena: null }', '{ okladka_scena: 7 }', '{}', 'null', 'undefined']) {
    w.uruchom('_okZProfilu({ okladka_scena: ' + JSON.stringify(n) + ' })'); w.uruchom('_okZProfilu(' + zle + ')');
    assert.equal(w.stan(), null, zle); assert.equal(w.img.src, auto, zle);
  }
  assert.deepEqual(js(w.boxy.map(obrazy)), [0, 0, 0, 0], 'odczyt nie dociąga miniatur arkusza');
  assert.doesNotMatch(P.slice(P.indexOf('function _okZProfilu'), P.indexOf('function _okOznacz')), /localStorage|sessionStorage/, 'bez pamięci podręcznej okładki');
});

test('(7) zakres: zawodnik.html, sw.js i migracje nietknięte (test 336), bez UUID i adresów w kodzie testu', () => {
  /* CI klonuje płytko (bez origin/main): porównanie z main tylko gdy ref istnieje (lokalnie i w łańcuchu), inaczej git dawałby pustkę i asercja byłaby pusta; treść sprawdzamy zawsze */
  const git = (...a) => spawnSync('git', a, { cwd: KORZEN, encoding: 'utf8' });
  if (git('rev-parse', '--verify', '-q', 'origin/main').status === 0) {
    const g = (...a) => git('diff', '-U0', 'origin/main', '--', ...a).stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)).join('\n');   // MODUL_V i SPOL_V: skróty modułów przeliczane przy zmianie dzis-nowy.mjs i spolecznosc-nowa.mjs
    const bezKlikuPush = (t) => require('./_zakres-karta-km.js').swBezKartyKm(String(t).replace(/\r\n/g, '\n')).replace(/const CACHE_VERSION = '[^']*';/, '').replace(/\/\/ Klik w powiadomienie[\s\S]*?\/\/ ─── MESSAGE CHANNEL/, '');   /* blizna-522: obsługa kliknięcia w push to osobny zakres; reszta sw.js (precache, fetch) porównywana znak w znak */
    assert.equal(g('zawodnik.html'), ''); assert.equal(bezKlikuPush(fs.readFileSync(path.join(KORZEN, 'sw.js'), 'utf8')), bezKlikuPush(git('show', 'origin/main:sw.js').stdout), 'sw.js nietknięty poza kliknięciem w push');   /* migracji tu nie liczymy: różnica względem main zależy od gałęzi (blizna-508); treść migracji sprawdza niżej */
  }
  const MIG = path.join(KORZEN, 'supabase/migrations');
  assert.ok(fs.readdirSync(MIG).some((f) => /okladka_scena/.test(f)), 'migracja okładki (502) jest w repo'); assert.ok(!fs.readdirSync(MIG).some((f) => /blizna-504|504_/.test(f) || /blizna-504/.test(fs.readFileSync(path.join(MIG, f), 'utf8'))), 'ta paczka nie dodaje migracji');
  const sam = czytaj('tests/blizna-504-okladka-wybor.test.js').replace(/[a-z0-9._-]+@[a-z0-9.-]+/gi, 'X');
  assert.doesNotMatch(sam, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
});
