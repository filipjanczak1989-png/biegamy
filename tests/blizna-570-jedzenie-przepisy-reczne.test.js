/* BLIZNA 570 (10.12.2026): Jedzenie, przepisy pisane ręcznie (front do tabeli przepisy_reczne z 563 i kubełka przepisy-zdjecia z 564).
   1) formularz tylko dla moderatorów: listy z dodawaniem i usuwaniem pozycji, pory, zdjęcie zmniejszane do limitu kubełka, publikacja; limity z migracji, błędy bazy po ludzku;
   2) widok przepisu po dotknięciu karty, bez kalorii i makro;
   3) karty pod „Paliwem”: najpierw pasujące do kategorii dnia (stała w js/jedzenie-paliwo.mjs), nagłówek „Przepisy”, autor małym drukiem;
   4) podtytuł nagłówka i stopka strony. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(KORZEN, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const MODUL = fs.readFileSync(path.join(KORZEN, 'js', 'jedzenie-paliwo.mjs'), 'utf8');
const MIGRACJA = path.join(KORZEN, 'supabase', 'migrations', '20261261_przepisy_reczne.sql');
const MIGRACJA_KUBELEK = path.join(KORZEN, 'supabase', 'migrations', '20261262_przepisy_zdjecia_kubelek.sql');
const plain = (x) => JSON.parse(JSON.stringify(x));
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };

const ctxModulu = vm.createContext({ console, Math, Promise, Array, Object, Number, String, JSON });
vm.runInContext(MODUL, ctxModulu);
const M = ctxModulu.BM_JEDZENIE_PALIWO;

/* ═════ moduł ═════ */
test('(1) stałe zgodne z migracjami: pory z CHECK, limity pól, limit kubełka, wzór nazwy pliku', () => {
  const kluczePor = Object.keys(M.PORY);
  assert.deepEqual(kluczePor, ['przed_treningiem', 'po_treningu', 'po_dlugim_biegu', 'dzien_przed_startem', 'dzien_odpoczynku', 'na_co_dzien']);
  assert.deepEqual(plain(M.LIMITY), { tytul: 120, opis: 400, skladniki: 60, skladnikZnakow: 400, kroki: 40, krokZnakow: 1000, czasMax: 1440, porcjeMin: 1, porcjeMax: 50, zdjecieBajty: 1048576 });
  for (const etykieta of Object.values(M.PORY)) assert.match(etykieta, /^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż ]+$/, 'etykieta po polsku: ' + etykieta);
  if (fs.existsSync(MIGRACJA)) {
    const m = fs.readFileSync(MIGRACJA, 'utf8');
    const lista = /pory <@ array\[([^\]]+)\]/.exec(m)[1].split(',').map((x) => x.replace(/['\s]/g, ''));
    assert.deepEqual(lista.slice().sort(), kluczePor.slice().sort(), 'pory frontu = pory z CHECK w bazie');
    assert.ok(m.includes('przepisy_lista_ok(skladniki, 60, 400)') && m.includes('przepisy_lista_ok(kroki, 40, 1000)') && m.includes('char_length(tytul) between 1 and 120') && m.includes('char_length(opis) <= 400'));
    assert.ok(m.includes('czas_min between 0 and 1440') && m.includes('porcje between 1 and 50'));
    const wzor = /zdjecie_sciezka ~ '([^']+)'/.exec(m)[1];
    const re = new RegExp(wzor);
    for (const los of [undefined, '', 'ABC', 'x'.repeat(200), 'ą ę 12', '---', 'a_b-c']) assert.match(M.nazwaZdjecia(los), re, 'nazwa pliku pasuje do CHECK: ' + los);
  }
  if (fs.existsSync(MIGRACJA_KUBELEK)) assert.ok(fs.readFileSync(MIGRACJA_KUBELEK, 'utf8').includes('1048576') && fs.readFileSync(MIGRACJA_KUBELEK, 'utf8').includes("array['image/jpeg']"));
  const wzorLokalny = /^[a-z0-9][a-z0-9_-]{0,80}\.jpg$/;
  for (const los of [undefined, '', 'ABC', 'x'.repeat(200), 'ą ę 12', '---', 'a_b-c', null]) assert.match(M.nazwaZdjecia(los), wzorLokalny, 'nazwa pliku: ' + los);
  assert.notEqual(M.nazwaZdjecia(), M.nazwaZdjecia(), 'kolejne nazwy się różnią');
});

test('(2) dobór do dnia: mapowanie jako stała, pasujące pierwsze, reszta za nimi, kolejność stabilna', () => {
  const kat = Object.values(M.KATEGORIE);
  assert.deepEqual(plain(Object.keys(M.PORY_DNIA).sort()), kat.slice().sort(), 'każda kategoria dnia ma mapowanie');
  for (const k of kat) for (const p of M.PORY_DNIA[k]) assert.ok(M.PORY[p], 'pora istnieje: ' + k + ' → ' + p);
  assert.deepEqual(plain(M.PORY_DNIA['przed-startem']), ['dzien_przed_startem']); assert.ok(M.PORY_DNIA['dlugi'].includes('po_dlugim_biegu')); assert.ok(M.PORY_DNIA['wolny'].includes('dzien_odpoczynku'));
  const L = [{ id: 1, pory: ['na_co_dzien'] }, { id: 2, pory: ['po_dlugim_biegu'] }, { id: 3, pory: [] }, { id: 4, pory: ['przed_treningiem', 'dzien_odpoczynku'] }, { id: 5, pory: ['po_treningu'] }, { id: 6 }];
  const wej = JSON.stringify(L);
  assert.deepEqual(plain(M.uporzadkujPrzepisy(L, 'dlugi').map((r) => r.id)), [2, 4, 5, 1, 3, 6]);
  assert.deepEqual(plain(M.uporzadkujPrzepisy(L, 'przed-startem').map((r) => r.id)), [1, 2, 3, 4, 5, 6], 'nic nie pasuje: kolejność bez zmian');
  assert.deepEqual(plain(M.uporzadkujPrzepisy(L, 'wolny').map((r) => r.id)), [1, 4, 2, 3, 5, 6]);
  assert.deepEqual(plain(M.uporzadkujPrzepisy(L, null).map((r) => r.id)), [1, 2, 3, 4, 5, 6], 'kategoria nieznana: bez zmian');
  assert.deepEqual(plain(M.uporzadkujPrzepisy(L, 'nieistnieje').map((r) => r.id)), [1, 2, 3, 4, 5, 6]);
  assert.equal(JSON.stringify(L), wej, 'lista wejściowa nietknięta'); assert.deepEqual(plain(M.uporzadkujPrzepisy(null, 'lekki')), []);
  assert.equal(M.przepisPasuje({ pory: ['po_dlugim_biegu'] }, 'dlugi'), true); assert.equal(M.przepisPasuje({ pory: ['po_dlugim_biegu'] }, 'lekki'), false); assert.equal(M.przepisPasuje(null, 'lekki'), false);
});

test('(3) sprawdzFormularz: oczyszcza listy, pilnuje limitów i publikacji, zdania po polsku', () => {
  const ok = M.sprawdzFormularz({ tytul: '  Owsianka  ', opis: '  ', skladniki: [' płatki ', '', '  ', 'mleko'], kroki: ['Ugotuj'], czas: '10', porcje: '2', pory: ['przed_treningiem', 'przed_treningiem'], opublikowany: true });
  assert.equal(ok.ok, true); assert.deepEqual(plain(ok.wiersz), { tytul: 'Owsianka', opis: null, skladniki: ['płatki', 'mleko'], kroki: ['Ugotuj'], czas_min: 10, porcje: 2, pory: ['przed_treningiem'], opublikowany: true });
  assert.equal(M.sprawdzFormularz({ tytul: 'x' }).ok, true, 'szkic: sam tytuł wystarczy'); assert.deepEqual(plain(M.sprawdzFormularz({ tytul: 'x' }).wiersz.skladniki), []);
  const bl = (f) => M.sprawdzFormularz(f).bledy.join(' | ');
  assert.match(bl({ tytul: '  ' }), /Wpisz tytuł/); assert.match(bl({ tytul: 'a'.repeat(121) }), /do 120 znaków/); assert.equal(M.sprawdzFormularz({ tytul: 'a'.repeat(120) }).ok, true);
  assert.match(bl({ tytul: 'x', opis: 'a'.repeat(401) }), /Opis może mieć do 400/); assert.equal(M.sprawdzFormularz({ tytul: 'x', opis: 'a'.repeat(400) }).ok, true);
  assert.match(bl({ tytul: 'x', skladniki: Array(61).fill('a') }), /Składników może być do 60/); assert.equal(M.sprawdzFormularz({ tytul: 'x', skladniki: Array(60).fill('a') }).ok, true);
  assert.match(bl({ tytul: 'x', skladniki: ['a'.repeat(401)] }), /składnik może mieć do 400/); assert.equal(M.sprawdzFormularz({ tytul: 'x', skladniki: ['a'.repeat(400)] }).ok, true);
  assert.match(bl({ tytul: 'x', kroki: Array(41).fill('a') }), /Kroków może być do 40/); assert.equal(M.sprawdzFormularz({ tytul: 'x', kroki: Array(40).fill('a') }).ok, true);
  assert.match(bl({ tytul: 'x', kroki: ['a'.repeat(1001)] }), /krok może mieć do 1000/); assert.equal(M.sprawdzFormularz({ tytul: 'x', kroki: ['a'.repeat(1000)] }).ok, true);
  assert.match(bl({ tytul: 'x', czas: '1441' }), /od 0 do 1440/); assert.match(bl({ tytul: 'x', czas: '-1' }), /od 0 do 1440/); assert.match(bl({ tytul: 'x', czas: '2,5' }), /od 0 do 1440/); assert.equal(M.sprawdzFormularz({ tytul: 'x', czas: '0' }).ok, true); assert.equal(M.sprawdzFormularz({ tytul: 'x', czas: '1440' }).ok, true);
  assert.match(bl({ tytul: 'x', porcje: '0' }), /od 1 do 50/); assert.match(bl({ tytul: 'x', porcje: '51' }), /od 1 do 50/); assert.equal(M.sprawdzFormularz({ tytul: 'x', porcje: '50' }).ok, true); assert.equal(M.sprawdzFormularz({ tytul: 'x', porcje: '1' }).ok, true);
  assert.match(bl({ tytul: 'x', pory: ['obiad'] }), /pora jest nieznana/);
  assert.match(bl({ tytul: 'x', opublikowany: true, skladniki: ['a'] }), /co najmniej jeden składnik i jeden krok/); assert.match(bl({ tytul: 'x', opublikowany: true, kroki: ['a'] }), /co najmniej jeden składnik i jeden krok/);
  assert.match(bl({ tytul: 'x', opublikowany: true, skladniki: ['  '], kroki: ['a'] }), /co najmniej jeden składnik/, 'puste pozycje się nie liczą');
  assert.equal(M.sprawdzFormularz(undefined).ok, false);
  assert.deepEqual(plain(Object.keys(ok.wiersz).sort()), ['czas_min', 'kroki', 'opis', 'opublikowany', 'porcje', 'pory', 'skladniki', 'tytul'], 'do bazy idą tylko pola przepisu, bez kalorii i makro');
});

test('(4) zdanieBledu: ograniczenia z migracji, brak uprawnień, rozmiar i format zdjęcia, sieć; zawsze po polsku', () => {
  const z = (m) => M.zdanieBledu(typeof m === 'string' ? { message: m } : m);
  assert.match(z('new row for relation "przepisy_reczne" violates check constraint "przepisy_reczne_tytul_check"'), /Tytuł musi mieć od 1 do 120/);
  assert.match(z('violates check constraint "przepisy_reczne_opis_check"'), /Opis może mieć do 400/);
  assert.match(z('violates check constraint "przepisy_reczne_czas_check"'), /od 0 do 1440/);
  assert.match(z('violates check constraint "przepisy_reczne_porcje_check"'), /od 1 do 50/);
  assert.match(z('violates check constraint "przepisy_reczne_pory_check"'), /pora jest nieznana/);
  assert.match(z('violates check constraint "przepisy_reczne_sciezka_check"'), /Nazwa pliku ze zdjęciem/);
  assert.match(z('violates check constraint "przepisy_reczne_skladniki_check"'), /do 60 pozycji.*do 400/);
  assert.match(z('violates check constraint "przepisy_reczne_kroki_check"'), /do 40 pozycji.*do 1000/);
  assert.match(z('violates check constraint "przepisy_reczne_publikacja_check"'), /co najmniej jeden składnik i jeden krok/);
  assert.match(z('new row violates row-level security policy for table "przepisy_reczne"'), /tylko moderatorzy/); assert.match(z({ code: '42501', message: 'x' }), /tylko moderatorzy/);
  assert.match(z({ message: 'The object exceeded the maximum allowed size', statusCode: '413' }), /Zdjęcie jest za duże/); assert.match(z('mime type image/png is not supported'), /nieobsługiwany format/);
  assert.match(z({ message: 'The resource already exists', statusCode: '409' }), /zdjęcie już istnieje/); assert.match(z('TypeError: Failed to fetch'), /Brak połączenia/);
  assert.equal(z('coś zupełnie innego'), 'Nie udało się zapisać przepisu. Spróbuj jeszcze raz.'); assert.equal(M.zdanieBledu(null), 'Nie udało się zapisać przepisu. Spróbuj jeszcze raz.'); assert.equal(M.zdanieBledu(undefined).length > 10, true);
  for (const e of ['przepisy_reczne_tytul_check', 'row-level security', 'exceeded the maximum', 'mime', 'Failed to fetch', 'inne']) assert.doesNotMatch(z(e), /violates|constraint|policy|relation|row-level|exceeded|storage|bucket/i, 'bez żargonu bazy: ' + e);
});

test('(5) zmniejszDoLimitu: pierwszy wynik w limicie kubełka, kolejne próby coraz mniejsze, null gdy żaden się nie mieści', async () => {
  assert.equal(M.DRABINA.length >= 6, true);
  for (let i = 1; i < M.DRABINA.length; i++) assert.ok(M.DRABINA[i][0] <= M.DRABINA[i - 1][0] && (M.DRABINA[i][0] < M.DRABINA[i - 1][0] || M.DRABINA[i][1] < M.DRABINA[i - 1][1]), 'drabina maleje: ' + i);
  const wolane = [];
  const wynik = await M.zmniejszDoLimitu((b, q) => { wolane.push([b, q]); return Promise.resolve({ size: wolane.length < 3 ? 2000000 : 900000 }); });
  assert.equal(wynik.size, 900000); assert.equal(wolane.length, 3); assert.deepEqual(plain(wolane[0]), plain(M.DRABINA[0]));
  const od1 = await M.zmniejszDoLimitu(() => ({ size: 1048576 })); assert.equal(od1.size, 1048576, 'dokładnie 1 MB jeszcze przechodzi');
  assert.equal(await M.zmniejszDoLimitu(() => ({ size: 1048577 })), null, 'o bajt za dużo: null');
  let n = 0; assert.equal(await M.zmniejszDoLimitu(() => { n++; return null; }), null); assert.equal(n, M.DRABINA.length, 'pusty wynik rysowania: wszystkie próby, potem null');
  assert.equal(await M.zmniejszDoLimitu(() => ({ size: 0 })), null, 'pusty blob nie przechodzi');
  assert.equal((await M.zmniejszDoLimitu(() => ({ size: 600 }), 500)), null, 'własny limit'); assert.equal((await M.zmniejszDoLimitu(() => ({ size: 400 }), 500)).size, 400);
});

/* ═════ ekran ═════ */
function el(id) {
  const klasy = new Set(['hidden']);
  return { id, style: {}, dataset: {}, value: '', checked: false, textContent: '', innerHTML: '', disabled: false, hidden: false, attrs: {}, children: [], dzieci: 0,
    classList: { add: (k) => klasy.add(k), remove: (k) => klasy.delete(k), contains: (k) => klasy.has(k) },
    setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; }, appendChild(c) { this.children.push(c); }, remove() {}, focus() {} };
}
function baza({ przepisy = [], moderator = false, bladLista = null, autorzy = [], uploadBlad = null, zapisBlad = null, zapisWiersze = [{ id: 'nowy' }] } = {}) {
  const wywolania = [];
  const sb = {
    wywolania,
    rpc(n) { wywolania.push(['rpc', n]); return Promise.resolve({ data: moderator ? true : null, error: null }); },
    from(tab) {
      let operacja = 'select', ladunek = null; const filtry = [];
      const wynik = () => {
        if (tab === 'athletes') return { data: autorzy, error: null };
        if (operacja === 'select') { wywolania.push(['lista']); }
        if (operacja === 'select') return bladLista ? { data: null, error: bladLista } : { data: przepisy, error: null };
        wywolania.push([operacja, plain(ladunek), plain(filtry)]);
        return zapisBlad ? { data: null, error: zapisBlad } : { data: zapisWiersze, error: null };
      };
      const q = { select() { return q; }, order() { return q; }, limit() { return q; }, in() { return q; }, eq(k, v) { filtry.push([k, v]); return q; },
        insert(x) { operacja = 'insert'; ladunek = x; return q; }, update(x) { operacja = 'update'; ladunek = x; return q; }, delete() { operacja = 'delete'; return q; },
        then(res, rej) { return Promise.resolve(wynik()).then(res, rej); } };
      return q;
    },
    storage: { from(kubelek) { return {
      upload(nazwa, blob, opcje) { wywolania.push(['upload', kubelek, nazwa, blob.size, plain(opcje)]); return Promise.resolve({ data: uploadBlad ? null : { path: nazwa }, error: uploadBlad }); },
      remove(lista) { wywolania.push(['remove', kubelek, plain(lista)]); return Promise.resolve({ data: [], error: null }); },
      createSignedUrl(sciezka) { wywolania.push(['podpis', kubelek, sciezka]); return Promise.resolve({ data: { signedUrl: 'https://abc.supabase.co/storage/v1/object/sign/' + kubelek + '/' + sciezka + '?token=t' }, error: null }); } }; } }
  };
  return sb;
}
function ekran(opcje = {}) {
  const dom = {}, listy = {};
  const pobierz = (id) => dom[id] || (dom[id] = el(id));
  const sb = baza(opcje); const toasty = []; let potwierdzenie = true;
  const ctx = vm.createContext({ sb, console: { warn() {}, log() {}, error() {} }, Promise, Array, Number, String, JSON, Object, Set, Math, Date, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    document: { getElementById: pobierz, body: { style: {} }, querySelectorAll: (s) => listy[s] || [], createElement: (t) => el(t) },
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    safeUrlAttr: (u) => (/^https:\/\/[a-z0-9.-]+\.supabase\.co\//.test(u) ? u : ''), showToast: (t) => toasty.push(t), confirm: () => potwierdzenie });
  ctx.window = ctx; vm.runInContext(MODUL, ctx);
  vm.runInContext(wytnij(NUT, 'const PRZEPISY_KOLUMNY', 'function goToToday') + '\nthis.f = { rysujPrzepisy, zaladujPrzepisyReczne, otworzPrzepis, zamknijPrzepis, otworzFormularzPrzepisu, zapiszPrzepis, usunPrzepis, przepisWybierzZdjecie, przepisUsunZdjecie, przepisDodajPozycje, przepisZbierzFormularz, tekstPorcji, stan: () => ({ przepisy: _przepisy, moderator: _przepisyModerator, formId: _przepisFormId, zdj: _przepisFormZdjecie }), ustaw: (k, m) => { _paliwoKategoria = k; if (m !== undefined) _przepisyModerator = m; } };', ctx);
  return { f: ctx.f, ctx, sb, el: pobierz, listy, toasty, potwierdz: (v) => { potwierdzenie = v; } };
}
const R = (id, tytul, extra) => Object.assign({ id, tytul, czas_min: null, porcje: null, pory: [], skladniki: ['a'], kroki: ['b'], opublikowany: true, autor_id: 'a1', zdjecie_sciezka: null }, extra || {});

test('(6) karty: nagłówek „Przepisy” bez imienia, pasujące do dnia pierwsze, autor małym drukiem (samo imię), szkice i przycisk dodawania tylko dla moderatora', async () => {
  const lista = [R('r1', 'Zupa', { pory: ['na_co_dzien'] }), R('r2', 'Ryż <i>z kurczakiem</i>', { pory: ['po_dlugim_biegu'], czas_min: 30 }), R('r3', 'Banan', { pory: ['przed_treningiem'] }), R('r4', 'Szkic', { opublikowany: false })];
  const s = ekran({ przepisy: lista, moderator: false, autorzy: [{ id: 'a1', full_name: 'Anna Kowalska' }] });
  s.f.ustaw('dlugi'); await s.f.zaladujPrzepisyReczne();
  const h = s.el('paliwo-przepisy').innerHTML;
  assert.equal(s.el('paliwo-przepisy').style.display, ''); assert.match(h, /<div class="paliwo-nazwa">Przepisy<\/div>/); assert.doesNotMatch(h, /Filip|Kasi/);
  assert.deepEqual([...h.matchAll(/class="paliwo-przepis-t">([^<]*)</g)].map((m) => m[1]), ['Ryż &lt;i&gt;z kurczakiem&lt;/i&gt;', 'Banan', 'Zupa', 'Szkic'], 'dzień długi: po długim biegu i przed treningiem pierwsze, reszta za nimi');
  assert.match(h, /<div class="paliwo-przepis-a">Anna<\/div>/); assert.doesNotMatch(h, /Kowalska/); assert.doesNotMatch(h, /<i>/); assert.match(h, /30 min/);
  assert.doesNotMatch(h, /przepis-dodaj/, 'zwykły użytkownik: bez przycisku dodawania'); assert.match(h, /data-id="r2" onclick="otworzPrzepis\(this\.dataset\.id\)"/);
  assert.ok(s.sb.wywolania.some((w) => w[0] === 'rpc' && w[1] === 'przepisy_czy_moderator'), 'moderator rozpoznany przez funkcję bazy');
  const mod = ekran({ przepisy: lista, moderator: true }); mod.f.ustaw('wolny'); await mod.f.zaladujPrzepisyReczne();
  const hm = mod.el('paliwo-przepisy').innerHTML;
  assert.match(hm, /przepis-dodaj" onclick="otworzFormularzPrzepisu\(null\)">\+ Dodaj przepis/); assert.match(hm, /przepis-szkic">Szkic/); assert.equal((hm.match(/przepis-szkic/g) || []).length, 1, 'tylko szkic ma znacznik');
  assert.doesNotMatch(hm, /paliwo-przepis-a/, 'bez imion, gdy nie dało się ich odczytać');
  const brak = ekran({ przepisy: [], moderator: false }); await brak.f.zaladujPrzepisyReczne(); assert.equal(brak.el('paliwo-przepisy').style.display, 'none');
  const modPusty = ekran({ przepisy: [], moderator: true }); await modPusty.f.zaladujPrzepisyReczne(); assert.equal(modPusty.el('paliwo-przepisy').style.display, ''); assert.match(modPusty.el('paliwo-przepisy').innerHTML, /Dodaj przepis/); assert.doesNotMatch(modPusty.el('paliwo-przepisy').innerHTML, /paliwo-przepis"/);
  const bladTabeli = ekran({ bladLista: { code: 'PGRST205', message: 'x' }, moderator: false }); await bladTabeli.f.zaladujPrzepisyReczne(); assert.equal(bladTabeli.el('paliwo-przepisy').style.display, 'none'); assert.equal(bladTabeli.el('paliwo-przepisy').innerHTML, '');
  const sieć = ekran({}); sieć.ctx.sb.from = () => { throw new Error('sieć'); }; await sieć.f.zaladujPrzepisyReczne(); assert.equal(sieć.el('paliwo-przepisy').style.display, 'none');
  s.f.ustaw('przed-startem'); s.f.rysujPrzepisy(); assert.deepEqual([...s.el('paliwo-przepisy').innerHTML.matchAll(/class="paliwo-przepis-t">([^<]*)</g)].map((m) => m[1])[0], 'Zupa', 'inna kategoria: ta sama lista bez przestawiania');
  s.f.ustaw(null); s.f.rysujPrzepisy(); assert.match(s.el('paliwo-przepisy').innerHTML, /Zupa/);
  assert.equal(s.f.tekstPorcji(1), '1 porcja'); assert.equal(s.f.tekstPorcji(3), '3 porcje'); assert.equal(s.f.tekstPorcji(5), '5 porcji'); assert.equal(s.f.tekstPorcji(12), '12 porcji'); assert.equal(s.f.tekstPorcji(22), '22 porcje');
});

test('(7) widok przepisu: zdjęcie z podpisanego adresu, składniki i kroki jako listy, czas, porcje, pory, bez kalorii; przyciski edycji tylko dla moderatora', async () => {
  const r = R('r1', 'Makaron', { opis: 'Szybki obiad <b>x</b>', czas_min: 25, porcje: 2, pory: ['po_treningu', 'na_co_dzien'], skladniki: ['makaron', 'pesto <script>'], kroki: ['Ugotuj <b>x</b>', 'Wymieszaj'], zdjecie_sciezka: 'pabc123.jpg' });
  const s = ekran({ przepisy: [r], moderator: false, autorzy: [{ id: 'a1', full_name: 'Jan Nowak' }] }); await s.f.zaladujPrzepisyReczne();
  await s.f.otworzPrzepis('r1');
  assert.equal(s.el('przepis-widok').classList.contains('hidden'), false); assert.equal(s.el('pw-tytul').textContent, 'Makaron'); assert.equal(s.el('pw-meta').textContent, '25 min · 2 porcje · Po treningu · Na co dzień');
  assert.equal(s.el('pw-opis').textContent, 'Szybki obiad <b>x</b>', 'opis jako tekst, nie HTML'); assert.equal(s.el('pw-autor').textContent, 'Autor: Jan');
  assert.equal(s.el('pw-skladniki').innerHTML, '<li>makaron</li><li>pesto &lt;script&gt;</li>'); assert.equal(s.el('pw-kroki').innerHTML, '<li>Ugotuj &lt;b&gt;x&lt;/b&gt;</li><li>Wymieszaj</li>');
  assert.equal(s.el('pw-zdj').style.display, ''); assert.match(s.el('pw-zdj').attrs.src || s.el('pw-zdj').src || '', /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/sign\/przepisy-zdjecia\/pabc123\.jpg/);
  assert.ok(s.sb.wywolania.some((w) => w[0] === 'podpis' && w[1] === 'przepisy-zdjecia' && w[2] === 'pabc123.jpg'));
  assert.equal(s.el('pw-akcje').style.display, 'none'); assert.equal(s.el('pw-zamknij-rz').style.display, '');
  const razem = ['pw-tytul', 'pw-meta', 'pw-opis', 'pw-skladniki', 'pw-kroki'].map((i) => s.el(i).textContent + s.el(i).innerHTML).join(' '); assert.doesNotMatch(razem, /kcal|kalori|białk|węgl|tłuszcz|makro/i);
  const bez = R('r2', 'Prosty', { skladniki: [], kroki: [], zdjecie_sciezka: null, opublikowany: false }); const s2 = ekran({ przepisy: [bez], moderator: true }); await s2.f.zaladujPrzepisyReczne(); await s2.f.otworzPrzepis('r2');
  assert.equal(s2.el('pw-zdj').style.display, 'none'); assert.equal(s2.el('pw-skladniki-sek').style.display, 'none'); assert.equal(s2.el('pw-kroki-sek').style.display, 'none'); assert.equal(s2.el('pw-meta').textContent, 'Szkic');
  assert.equal(s2.el('pw-akcje').style.display, ''); assert.equal(s2.el('pw-akcje').dataset.id, 'r2'); assert.equal(s2.el('pw-zamknij-rz').style.display, 'none');
  s2.f.zamknijPrzepis(); assert.equal(s2.el('przepis-widok').classList.contains('hidden'), true);
  await s2.f.otworzPrzepis('nieistnieje'); assert.equal(s2.el('przepis-widok').classList.contains('hidden'), true, 'nieznany przepis: nic się nie otwiera');
});

function wypelnij(s, d) {
  const ustaw = (id, v) => { s.el(id).value = v; };
  ustaw('pf2-tytul', d.tytul); ustaw('pf2-opis', d.opis || ''); ustaw('pf2-czas', d.czas || ''); ustaw('pf2-porcje', d.porcje || ''); s.el('pf2-publ').checked = !!d.publ;
  s.listy['#pf2-skladniki .przepis-poz input'] = (d.skladniki || []).map((v) => ({ value: v }));
  s.listy['#pf2-kroki .przepis-poz textarea'] = (d.kroki || []).map((v) => ({ value: v }));
  s.listy['#pf2-pory input:checked'] = (d.pory || []).map((v) => ({ value: v }));
}
const blob = (n) => ({ size: n });

test('(8) zapis: zdjęcie wgrane PRZED wierszem (jpeg, nazwa z wzoru), ścieżka w wierszu, po błędzie bazy plik sprzątany; zwykły użytkownik nic nie zapisze', async () => {
  const s = ekran({ moderator: true }); await s.f.zaladujPrzepisyReczne();
  await s.f.otworzFormularzPrzepisu(null);
  assert.equal(s.el('przepis-form').classList.contains('hidden'), false); assert.equal(s.el('pf2-naglowek').textContent, 'Nowy przepis'); assert.equal(s.el('pf2-usun-przepis').style.display, 'none');
  assert.equal((s.el('pf2-pory').innerHTML.match(/type="checkbox"/g) || []).length, 6, 'sześć pór z tabeli'); assert.match(s.el('pf2-pory').innerHTML, /Po długim biegu/);
  s.f.stan().zdj.blob = blob(800000); wypelnij(s, { tytul: ' Owsianka ', opis: 'Na mleku', czas: '10', porcje: '2', skladniki: ['płatki', ' ', 'mleko'], kroki: ['Ugotuj'], pory: ['przed_treningiem'], publ: true });
  await s.f.zapiszPrzepis();
  const w = s.sb.wywolania.filter((x) => x[0] !== 'rpc' && x[0] !== 'podpis' && x[0] !== 'lista');
  assert.equal(w[0][0], 'upload'); assert.equal(w[0][1], 'przepisy-zdjecia'); assert.match(w[0][2], /^[a-z0-9][a-z0-9_-]{0,80}\.jpg$/); assert.deepEqual(w[0][4], { contentType: 'image/jpeg', upsert: false });
  assert.equal(w[1][0], 'insert'); assert.deepEqual(w[1][1], { tytul: 'Owsianka', opis: 'Na mleku', skladniki: ['płatki', 'mleko'], kroki: ['Ugotuj'], czas_min: 10, porcje: 2, pory: ['przed_treningiem'], opublikowany: true, zdjecie_sciezka: w[0][2] });
  assert.deepEqual(s.toasty, ['Przepis zapisany']); assert.equal(s.sb.wywolania.filter((x) => x[0] === 'lista').length, 2, 'po zapisie lista wczytana ponownie'); assert.equal(s.el('przepis-form').classList.contains('hidden'), true); assert.equal(s.el('pf2-zapisz').disabled, false);
  assert.equal(w.filter((x) => x[0] === 'remove').length, 0, 'sukces: nic nie sprzątamy');

  const zly = ekran({ moderator: true, zapisBlad: { message: 'violates check constraint "przepisy_reczne_publikacja_check"' } }); await zly.f.zaladujPrzepisyReczne(); await zly.f.otworzFormularzPrzepisu(null);
  zly.f.stan().zdj.blob = blob(500000); wypelnij(zly, { tytul: 'X', skladniki: ['a'], kroki: ['b'], publ: true }); await zly.f.zapiszPrzepis();
  const wz = zly.sb.wywolania.filter((x) => x[0] === 'upload' || x[0] === 'remove');
  assert.equal(wz.length, 2); assert.deepEqual(wz[1], ['remove', 'przepisy-zdjecia', [wz[0][2]]], 'po błędzie bazy wgrany plik jest usuwany');
  assert.equal(zly.el('pf2-blad').textContent, 'Żeby opublikować przepis, dodaj co najmniej jeden składnik i jeden krok.'); assert.equal(zly.el('pf2-blad').style.display, ''); assert.equal(zly.el('przepis-form').classList.contains('hidden'), false, 'formularz zostaje otwarty'); assert.equal(zly.toasty.length, 0);

  const upBlad = ekran({ moderator: true, uploadBlad: { message: 'The object exceeded the maximum allowed size', statusCode: '413' } }); await upBlad.f.zaladujPrzepisyReczne(); await upBlad.f.otworzFormularzPrzepisu(null);
  upBlad.f.stan().zdj.blob = blob(100); wypelnij(upBlad, { tytul: 'X' }); await upBlad.f.zapiszPrzepis();
  assert.equal(upBlad.sb.wywolania.filter((x) => x[0] === 'insert').length, 0, 'zdjęcie nie weszło: wiersza nie zapisujemy'); assert.equal(upBlad.el('pf2-blad').textContent, 'Zdjęcie jest za duże. Wybierz mniejsze.');

  const walid = ekran({ moderator: true }); await walid.f.zaladujPrzepisyReczne(); await walid.f.otworzFormularzPrzepisu(null); wypelnij(walid, { tytul: '' }); await walid.f.zapiszPrzepis();
  assert.equal(walid.sb.wywolania.filter((x) => ['upload', 'insert', 'update'].includes(x[0])).length, 0); assert.equal(walid.el('pf2-blad').textContent, 'Wpisz tytuł przepisu.');

  const zwykly = ekran({ moderator: false, przepisy: [R('r1', 'A')] }); await zwykly.f.zaladujPrzepisyReczne(); await zwykly.f.otworzFormularzPrzepisu(null);
  assert.equal(zwykly.el('przepis-form').classList.contains('hidden'), true, 'zwykły użytkownik nie otworzy formularza'); wypelnij(zwykly, { tytul: 'X' }); await zwykly.f.zapiszPrzepis();
  assert.equal(zwykly.sb.wywolania.filter((x) => ['upload', 'insert', 'update', 'delete'].includes(x[0])).length, 0);
});

test('(9) edycja i usuwanie: update po id, stare zdjęcie sprzątane po udanym zapisie, 0 zmienionych wierszy = brak uprawnień, usunięcie z potwierdzeniem i plikiem', async () => {
  const r = R('r1', 'Stary', { zdjecie_sciezka: 'pstare.jpg', skladniki: ['a'], kroki: ['b'], pory: ['po_treningu'] });
  const s = ekran({ moderator: true, przepisy: [r], zapisWiersze: [{ id: 'r1' }] }); await s.f.zaladujPrzepisyReczne(); await s.f.otworzFormularzPrzepisu('r1');
  assert.equal(s.el('pf2-naglowek').textContent, 'Edytuj przepis'); assert.equal(s.el('pf2-tytul').value, 'Stary'); assert.equal(s.el('pf2-usun-przepis').style.display, ''); assert.match(s.el('pf2-pory').innerHTML, /value="po_treningu" checked/);
  assert.equal(s.f.stan().formId, 'r1'); assert.equal(s.f.stan().zdj.staraSciezka, 'pstare.jpg');
  s.f.stan().zdj.blob = blob(700000); wypelnij(s, { tytul: 'Nowy', skladniki: ['a'], kroki: ['b'], pory: ['po_treningu'] }); await s.f.zapiszPrzepis();
  const w = s.sb.wywolania.filter((x) => ['upload', 'insert', 'update', 'remove', 'delete'].includes(x[0]));
  assert.deepEqual(w.map((x) => x[0]), ['upload', 'update', 'remove'], 'wgraj nowe, zapisz, dopiero potem usuń stare'); assert.deepEqual(w[1][2], [['id', 'r1']]); assert.equal(w[1][1].zdjecie_sciezka, w[0][2]); assert.deepEqual(w[2], ['remove', 'przepisy-zdjecia', ['pstare.jpg']]);

  const bez = ekran({ moderator: true, przepisy: [r], zapisWiersze: [{ id: 'r1' }] }); await bez.f.zaladujPrzepisyReczne(); await bez.f.otworzFormularzPrzepisu('r1'); bez.f.przepisUsunZdjecie();
  wypelnij(bez, { tytul: 'Bez zdjęcia', skladniki: ['a'], kroki: ['b'] }); await bez.f.zapiszPrzepis();
  const wb = bez.sb.wywolania.filter((x) => ['upload', 'update', 'remove'].includes(x[0])); assert.deepEqual(wb.map((x) => x[0]), ['update', 'remove']); assert.equal(wb[0][1].zdjecie_sciezka, null); assert.deepEqual(wb[1][2], ['pstare.jpg']);

  const zostaje = ekran({ moderator: true, przepisy: [r], zapisWiersze: [{ id: 'r1' }] }); await zostaje.f.zaladujPrzepisyReczne(); await zostaje.f.otworzFormularzPrzepisu('r1'); wypelnij(zostaje, { tytul: 'Tylko tytuł', skladniki: ['a'], kroki: ['b'] }); await zostaje.f.zapiszPrzepis();
  const wzo = zostaje.sb.wywolania.filter((x) => ['upload', 'update', 'remove'].includes(x[0])); assert.deepEqual(wzo.map((x) => x[0]), ['update']); assert.equal(wzo[0][1].zdjecie_sciezka, 'pstare.jpg', 'zdjęcie bez zmian zostaje przy przepisie');

  const zero = ekran({ moderator: true, przepisy: [r], zapisWiersze: [] }); await zero.f.zaladujPrzepisyReczne(); await zero.f.otworzFormularzPrzepisu('r1'); zero.f.stan().zdj.blob = blob(10); wypelnij(zero, { tytul: 'X' }); await zero.f.zapiszPrzepis();
  assert.equal(zero.el('pf2-blad').textContent, 'Przepisy mogą zapisywać tylko moderatorzy.'); assert.deepEqual(zero.sb.wywolania.filter((x) => x[0] === 'remove').map((x) => x[2]), [[zero.sb.wywolania.find((x) => x[0] === 'upload')[2]]], 'nowy plik sprzątnięty, stary nietknięty');

  const d = ekran({ moderator: true, przepisy: [r], zapisWiersze: [{ id: 'r1' }] }); await d.f.zaladujPrzepisyReczne(); d.potwierdz(false);
  await d.f.usunPrzepis('r1'); assert.equal(d.sb.wywolania.filter((x) => x[0] === 'delete' || x[0] === 'remove').length, 0, 'bez potwierdzenia nic się nie dzieje');
  d.potwierdz(true); await d.f.usunPrzepis('r1'); const wd = d.sb.wywolania.filter((x) => x[0] === 'delete' || x[0] === 'remove');
  assert.deepEqual(wd.map((x) => x[0]), ['delete', 'remove']); assert.deepEqual(wd[0][2], [['id', 'r1']]); assert.deepEqual(wd[1][2], ['pstare.jpg']); assert.deepEqual(d.toasty, ['Przepis usunięty']);
  const dz = ekran({ moderator: true, przepisy: [r], zapisWiersze: [] }); await dz.f.zaladujPrzepisyReczne(); await dz.f.otworzFormularzPrzepisu('r1'); await dz.f.usunPrzepis('r1');
  assert.equal(dz.el('pf2-blad').textContent, 'Przepisy mogą zapisywać tylko moderatorzy.'); assert.equal(dz.sb.wywolania.filter((x) => x[0] === 'remove').length, 0, 'usunięcie nie przeszło: pliku nie ruszamy');
  const zw = ekran({ moderator: false, przepisy: [r] }); await zw.f.zaladujPrzepisyReczne(); await zw.f.usunPrzepis('r1'); assert.equal(zw.sb.wywolania.filter((x) => x[0] === 'delete').length, 0);
});

test('(10) kształt strony: dwa modale z polami i limitami przy polach, przycisk dodawania tylko z moderatora, dwa teksty Filipa, bez kalorii w przepisach', () => {
  const widok = wytnij(NUT, '<div id="przepis-widok"', '<div id="recipe-library-modal"');
  for (const id of ['pw-zdj', 'pw-tytul', 'pw-meta', 'pw-opis', 'pw-skladniki', 'pw-kroki', 'pw-autor', 'pw-akcje', 'pw-zamknij-rz', 'pf2-tytul', 'pf2-opis', 'pf2-skladniki', 'pf2-kroki', 'pf2-czas', 'pf2-porcje', 'pf2-pory', 'pf2-plik', 'pf2-podglad', 'pf2-zdj-usun', 'pf2-publ', 'pf2-blad', 'pf2-zapisz', 'pf2-usun-przepis', 'pf2-naglowek']) assert.ok(widok.includes('id="' + id + '"'), 'element ' + id);
  const kod = wytnij(NUT, 'const PRZEPISY_KOLUMNY', 'function goToToday');
  for (const m of kod.matchAll(/getElementById\('([a-z0-9-]+)'\)/g)) assert.ok(NUT.includes('id="' + m[1] + '"'), 'id użyte w kodzie istnieje w stronie: ' + m[1]);
  for (const z of ['Tytuł (do 120 znaków)', 'Krótki opis (do 400 znaków)', 'Składniki (do 60, każdy do 400 znaków)', 'Kroki (do 40, każdy do 1000 znaków)', 'Czas (minuty, 0 do 1440)', 'Porcje (1 do 50)', 'zmniejszymy je do 1 MB, jpeg']) assert.ok(widok.includes(z), 'limit przy polu: ' + z);
  assert.match(widok, /id="pf2-tytul" type="text" maxlength="120"/); assert.match(widok, /id="pf2-opis" rows="2" maxlength="400"/); assert.match(widok, /id="pf2-czas" type="number"[^>]*min="0" max="1440"/); assert.match(widok, /id="pf2-porcje" type="number"[^>]*min="1" max="50"/); assert.match(widok, /accept="image\/\*"/);
  assert.match(NUT, /\.przepis-pora input \{[^}]*appearance: auto;[^}]*accent-color/, 'pola wyboru pór widać (ogólny styl pól je wygasza)');
  assert.match(widok, /<div class="field-row" style="align-items:end;">\s*<div class="field"><label class="field-label" for="pf2-czas">/, 'czas i porcje w jednej linii mimo różnej długości etykiet');
  assert.match(kod, /pole\.maxLength = M\.LIMITY\.skladnikZnakow/); assert.match(kod, /pole\.maxLength = M\.LIMITY\.krokZnakow/);
  assert.equal((NUT.match(/otworzFormularzPrzepisu\(null\)/g) || []).length, 1, 'jedyny przycisk dodawania'); assert.ok(kod.includes("'<button type=\"button\" class=\"przepis-dodaj\" onclick=\"otworzFormularzPrzepisu(null)\">+ Dodaj przepis</button>' : ''"));
  assert.ok(kod.includes('const dodaj = _przepisyModerator ?'), 'przycisk tylko dla moderatora'); assert.ok(kod.includes("sb.rpc('przepisy_czy_moderator')") && kod.includes('mod.data === true'));
  assert.ok(kod.includes("if (!_przepisyModerator) return;") && kod.includes('if (_przepisZapis || !_przepisyModerator) return;'), 'formularz i zapis też zamknięte dla niemoderatora');
  assert.doesNotMatch(widok + kod, /kcal|kalori|białk|węglowodan|tłuszcz|makroskładn|protein|carbs|\bfat_g/i, 'przepisy bez kalorii i makro');
  assert.doesNotMatch(kod, /innerHTML\s*=\s*[^;]*\br\.(tytul|opis)\b(?![^;]*escapeHtml)/, 'tytuł i opis tylko przez escapeHtml'); assert.ok(kod.includes('safeUrlAttr(r.data.signedUrl)'), 'adres zdjęcia przez safeUrlAttr');
  assert.ok(kod.includes("createSignedUrl(sciezka, 3600)") && !kod.includes('getPublicUrl'), 'kubełek prywatny: podpisane adresy');
  assert.ok(NUT.includes('<p class="bm-hero-opis">Co zjeść przed treningiem, w trakcie i po.</p>')); assert.doesNotMatch(NUT, /Posiłki i makroskładniki dnia/);
  assert.ok(NUT.includes('Dziennik pokazuje, co zjadłeś. Nie ocenia i nie układa diety. Nie zastępuje dietetyka ani lekarza.')); assert.doesNotMatch(NUT, /tracker faktów/);
  assert.ok(!/Przepisy Filipa/.test(NUT), 'nagłówek bez imienia');
  const sw = fs.readFileSync(path.join(KORZEN, 'sw.js'), 'utf8'); assert.ok(sw.includes("'/js/jedzenie-paliwo.mjs'"), 'moduł zostaje w precache (nowego pliku nie ma)');
});

test('(11) przewodowanie: karta „Paliwo na dziś” ustawia kategorię dnia, według której karty przepisów się układają; inny dzień i nieznany plan: kolejność bez zmian', async () => {
  const DZIS = '2026-12-10';
  const s = ekran({ moderator: false, przepisy: [R('r1', 'Zupa', { pory: ['na_co_dzien'] }), R('r2', 'Ryż', { pory: ['po_dlugim_biegu'] })] });
  const dom = { 'paliwo-karta': el('paliwo-karta') }; let dzisiaj = true;
  const ctx = s.ctx; ctx._paliwoPlan = null; ctx.isViewingToday = () => dzisiaj; ctx.document.getElementById = ((stare) => (id) => dom[id] || stare(id))(ctx.document.getElementById);
  vm.runInContext(wytnij(NUT, 'let _paliwoPlan', 'async function zaladujPaliwo') + '\nthis.odswiez = odswiezPaliwo; this.ustawPlan = (p) => { _paliwoPlan = p; _paliwoPlanProba = true; };', ctx);
  await s.f.zaladujPrzepisyReczne();
  const kolej = () => [...s.el('paliwo-przepisy').innerHTML.matchAll(/class="paliwo-przepis-t">([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(kolej(), ['Zupa', 'Ryż'], 'plan nieznany: kolejność z bazy');
  ctx.ustawPlan({ treningi: [{ date: DZIS, type: 'Wybieganie', status: 'planned' }], starty: [] }); const dataDzis = new Date().toLocaleDateString('en-CA');
  ctx.ustawPlan({ treningi: [{ date: dataDzis, type: 'Wybieganie', status: 'planned' }], starty: [] }); ctx.odswiez();
  assert.deepEqual(kolej(), ['Ryż', 'Zupa'], 'dzień długi: przepis na po długim biegu idzie pierwszy'); assert.match(dom['paliwo-karta'].innerHTML, /data-kategoria="dlugi"/);
  ctx.ustawPlan({ treningi: [{ date: dataDzis, type: 'Odpoczynek', status: 'planned' }], starty: [] }); ctx.odswiez(); assert.deepEqual(kolej(), ['Zupa', 'Ryż'], 'dzień wolny: na co dzień pierwsze');
  ctx.ustawPlan({ treningi: [{ date: dataDzis, type: 'Wybieganie', status: 'planned' }], starty: [] }); ctx.odswiez(); dzisiaj = false; ctx.odswiez();
  assert.deepEqual(kolej(), ['Zupa', 'Ryż'], 'oglądany inny dzień: bez układania według dzisiejszego planu'); assert.equal(dom['paliwo-karta'].style.display, 'none');
});

/* ═════ 570b: bez cytatu dnia i oceny dni, profil odżywczy, neutralne teksty ═════ */
test('(12) bez „Cytatu dnia” i bez „Oceny dni”: ani HTML, ani CSS, ani kod, ani zapytanie do nutrition_quotes; tydzień i makro zostają', () => {
  for (const slad of ['quote-card', 'quote-text', 'quote-dots', 'loadQuoteOfDay', 'renderQuoteCard', 'pickQuoteImages', 'startQuoteAutoRotate', 'nutrition_quotes', 'Cytat dnia', 'quote_of_day', 'quoteFade']) assert.ok(!NUT.includes(slad), 'cytat usunięty: ' + slad);
  for (const slad of ['gradeDay', 'renderDayGrading', 'day-grading', 'dg-grid', 'dg-dot', 'dg-summary', 'Ocena dni', 'dobrych</span>', 'średnich</span>', 'słabych</span>', '>dobry<', '>średni<', '>słaby<']) assert.ok(!NUT.includes(slad), 'ocena dni usunięta: ' + slad);
  assert.ok(NUT.includes('id="range-week"') && NUT.includes('function setWeekRange') && NUT.includes('function renderMacroCards') && NUT.includes('const PROTEIN_GKG = { maintain: 1.6, surplus: 1.4 };'), 'tydzień i karty makro zostają');
  assert.ok(NUT.indexOf('<!-- 7 wykresów per makro -->') > NUT.indexOf('id="range-month"'), 'po przełączniku 7/30 dni od razu wykresy makro');
  assert.ok(NUT.includes('</div><!-- /view-today -->') && NUT.includes('id="zgoda-trenera"'), 'wiersz trenera i koniec widoku Dzisiaj na miejscu');
});

test('(13) profil odżywczy: podtytuł, cele „Utrzymanie” i „Budowanie masy” (wartości w bazie bez zmian), aktywność w całej szerokości (360 px bez ucinania)', () => {
  const modal = wytnij(NUT, '<div id="profile-modal"', 'MODAL: SEARCH');
  assert.ok(modal.includes('<div class="modal-sub">Potrzebne tylko do kalorii w dzienniku. Możesz to pominąć.</div>')); assert.ok(!NUT.includes('Twoje dane do liczenia'));
  assert.match(modal, /<select id="pf-goal">\s*<option value="maintain">Utrzymanie<\/option>\s*<option value="surplus">Budowanie masy<\/option>\s*<\/select>/);
  assert.match(NUT, /<select id="ob-goal">\s*<option value="maintain" selected>Utrzymanie<\/option>\s*<option value="surplus">Budowanie masy<\/option>/, 'ten sam cel w kreatorze');
  assert.doesNotMatch(NUT, /Utrzymanie wagi|Lekki przyrost|\+300 kcal/);
  for (const id of ['pf-sex', 'pf-age', 'pf-weight', 'pf-height', 'pf-activity', 'pf-goal']) assert.ok(modal.includes('id="' + id + '"'), 'pole zostaje: ' + id);
  assert.match(modal, /<\/div>\s*<div class="field">\s*<label class="field-label" for="pf-activity">Aktywność<\/label>\s*<select id="pf-activity">/, 'aktywność jest polem w pełnej szerokości, nie w połowie wiersza');
  assert.doesNotMatch(modal, /<div class="field-row">(?:(?!<\/div>\s*<\/div>)[\s\S])*id="pf-activity"/, 'aktywność poza dwukolumnowym wierszem');
  const opcje = [...wytnij(modal, '<select id="pf-activity">', '</select>').matchAll(/<option value="([\d.]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(opcje.map((o) => o[0]), ['1.2', '1.4', '1.55', '1.75'], 'wartości aktywności bez zmian'); for (const o of opcje) assert.ok(o[1].length <= 48, 'tekst opcji mieści się w jednej linii na 360 px: ' + o[1]);
  assert.match(NUT, /\.field select \{ text-overflow: ellipsis;/, 'długa opcja w razie czego z wielokropkiem, nie ucięta w pół litery');
  const dwaPola = [...modal.matchAll(/<div class="field-row">([\s\S]*?)<\/div>\s*<\/div>\s*(?=<div class="field-row">|<div class="field">)/g)].map((m) => (m[1].match(/<(input|select)/g) || []).length);
  assert.ok(dwaPola.every((n) => n === 2), 'wiersze dwukolumnowe tylko z krótkimi polami (płeć, wiek, waga, wzrost)');
});

test('(14) słowo „pułap” i teksty oceniające jedzenie: zamienione na neutralne (cel, wartość odniesienia, „względem celu”), bez zielono-czerwonych ocen', () => {
  assert.doesNotMatch(NUT, /pułap/i);
  for (const zly of ['zaleca dziennie', 'dziennego limitu', '✓ poniżej', '⚠ ponad', '✓ powyżej', '✓ przy celu', '% ponad cel', '% poniżej celu', 'Masz już pełny', '~zgodnie', 'tracker faktów', 'ponad</span>', ' pod</span>']) assert.ok(!NUT.includes(zly), 'usunięte: ' + zly);
  assert.doesNotMatch(NUT, /<span class="ctx-neg">/, 'różnica względem celu bez czerwonego znacznika'); assert.doesNotMatch(NUT, /pc-detail-pct warn/);
  for (const dobry of ['Do celu: ${Math.round(target - eatenKcal)} kcal', 'Powyżej celu o ${Math.abs(Math.round(remaining))}', 'blisko celu', '+${Math.round(diff)} kcal względem celu', '${Math.round(diff)} kcal względem celu', '% względem celu', '(${pct}% wartości odniesienia)', 'Wartości odniesienia WHO na dobę: błonnik 25 g, cukier 50 g, sól 5 g', 'Zapisane posiłki pokrywają już dzienny cel. Wpisz składniki, a przygotujemy przepis mimo to.', 'Bez profilu pokazujemy tylko sumy. Profil jest opcjonalny i potrzebny tylko do kalorii w dzienniku.', 'Z tymi danymi pokażemy w dzienniku cel dnia.']) assert.ok(NUT.includes(dobry), 'jest neutralny tekst: ' + dobry);
  const status = wytnij(NUT, "    if (m.target) {\n      if (m.compare === 'max') {", '    return `\n      <div class="macro-week-card">');
  assert.doesNotMatch(status, /targetCls = /, 'status makro nie koloruje'); assert.doesNotMatch(status, /[✓⚠]/);
  assert.match(NUT, /whoLabel: 'WHO 50g'/); assert.match(NUT, /whoLabel: 'WHO 5g'/); assert.doesNotMatch(NUT, /whoLabel: 'limit/); assert.doesNotMatch(NUT, /content: 'limit'/);
});
