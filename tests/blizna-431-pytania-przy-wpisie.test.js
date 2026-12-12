// Blizna #431 (1.12.2026) — pytania przy wpisie treningu, po audycie odznak (decyzje Filipa 1.12).
//
//   Audyt znalazł konto z dwoma treningami wpisanymi podwójnie (ręcznie i ze zrzutu z zegarka), zrzuty z chodem po 14–15 min/km zapisane
//   jako „Spokojny” (bieg, liczony do odznak i wyzwań) oraz „Spacer” 14 km w godzinę. Trzy pytania, ŻADNEJ blokady:
//   1. ten sam dzień i ten sam dystans (±0,05 km) przy dowolnym typie i źródle → „Masz już taki trening”;
//   2. zrzut z tempem 10:00/km lub wolniej przy typie biegowym → typ „Spacer”;
//   3. bieg szybszy niż rekord świata na tym dystansie → „Sprawdź dystans i czas”; chód szybszy niż 5:00/km → „To wygląda na bieg”.
//   Progi biegu nie mogą łapać szybkich amatorów (biegacz na 15 min / 5 km, treningi po 3:53–4:52/km).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ZAW = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const OD = ZAW.indexOf('window.BM_WPIS = (function () {'), DO = ZAW.indexOf('async function saveLog() {');
const ZAPIS = ZAW.slice(DO, ZAW.indexOf('\nasync function ', DO + 10));
const BIEGOWE = ['spokojny', 'bieg spokojny', 'wybieganie', 'długi', 'tempo', 'progresja', 'interwały', 'start', 'wyścig', 'regeneracja'];

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.dzieci = []; this.style = {}; this.attrs = {}; this.id = ''; this._t = ''; this._ls = {}; this.rodzic = null; this._html = false; }
  appendChild(c) { this.dzieci.push(c); c.rodzic = this; return c; }
  remove() { if (this.rodzic) this.rodzic.dzieci = this.rodzic.dzieci.filter((x) => x !== this); this.rodzic = null; }
  set textContent(v) { this._t = String(v); } get textContent() { return this._t + this.dzieci.map((d) => d.textContent).join(''); }
  set innerHTML(v) { this._html = true; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(t, f) { this._ls[t] = f; }
}
const wszystkie = (e, w = []) => { w.push(e); e.dzieci.forEach((d) => wszystkie(d, w)); return w; };
function modul() {
  assert.ok(OD > 0 && DO > OD, 'BM_WPIS stoi tuż przed saveLog');
  const body = new El('body');
  const doc = { body, createElement: (t) => new El(t), getElementById: (id) => wszystkie(body).find((x) => x.id === id) || null };
  const win = { isRunType: (t) => BIEGOWE.includes(String(t || '').toLowerCase().trim()) };
  vm.runInNewContext(ZAW.slice(OD, DO), { window: win, document: doc });
  return { W: win.BM_WPIS, body, doc };
}

test('(1) progi biegu = rekordy świata: szybki amator bez pytania, tempo ponad rekord z pytaniem; tempo liczone też z czasu', () => {
  const { W } = modul();
  assert.deepEqual(JSON.parse(JSON.stringify(W.PROGI_SWIAT)), [[3, 130], [10, 150], [21.1, 160], [42.2, 170], [null, 210]]);
  assert.deepEqual([1, 3, 3.01, 10, 10.5, 21.1, 21.2, 42.2, 50, 100].map((k) => W.progSwiat(k)), [130, 130, 150, 150, 160, 160, 170, 170, 210, 210]);
  // wpisy konta z audytu (biegacz ok. 15 min na 5 km): żaden nie może dać pytania
  for (const [km, czas, tempo] of [[15, '1:00:00', '4:00'], [13, '1:00:00', '4:37'], [21, '1:24:00', '4:00'], [20, '1:18:50', '3:57'], [18, '1:10:02', '3:53'], [16, '1:13:00', '4:34'], [5, '15:00', '3:00'], [10, '31:00', '3:06']]) {
    assert.equal(W.ocen('Spokojny', km, tempo, czas), null, km + ' km po ' + tempo);
    assert.equal(W.ocen('Bieg spokojny', km, '', czas), null, km + ' km z samego czasu');
  }
  assert.equal(W.ocen('Start', 5, '2:31', ''), null, 'tempo rekordu świata na 5 km przechodzi');
  assert.equal(W.ocen('Start', 5, '2:29', ''), 'za-szybko');
  assert.equal(W.ocen('Spokojny', 1, '2:10', ''), null); assert.equal(W.ocen('Spokojny', 1, '2:09', ''), 'za-szybko');
  assert.equal(W.ocen('Spokojny', 21.1, '2:40', ''), null); assert.equal(W.ocen('Spokojny', 21.1, '2:39', ''), 'za-szybko');
  assert.equal(W.ocen('Wybieganie', 42.2, '2:50', ''), null); assert.equal(W.ocen('Wybieganie', 42.2, '2:49', ''), 'za-szybko');
  assert.equal(W.ocen('Wybieganie', 100, '3:30', ''), null); assert.equal(W.ocen('Wybieganie', 100, '3:29', ''), 'za-szybko');
  assert.equal(W.ocen('Spokojny', 10, '', '20:00'), 'za-szybko', 'm zamiast km albo zły czas: 10 km w 20 minut');
  assert.equal(W.ocen('Spokojny', 10, '', '1:15:00'), null);
  assert.equal(W.ocen('Spokojny', 10, '', ''), null, 'bez tempa i czasu nie zgadujemy');
  assert.equal(W.ocen('Spokojny', 0, '2:00', ''), null); assert.equal(W.ocen('Spokojny', 10, 'abc', '45'), null);
  for (const typ of ['Rower', 'Zastępczy', 'Siłownia', 'Pływanie']) assert.equal(W.ocen(typ, 40, '1:30', '1:00:00'), null, typ + ': nie bieg i nie chód');
});

test('(2) chód szybszy niż 5:00/km wygląda na bieg; zwykły spacer nie', () => {
  const { W } = modul();
  assert.equal(W.CHOD_SZYBKI_S, 300);
  assert.equal(W.ocen('Spacer', 14, '', '1:00:00'), 'chod-jak-bieg', 'wpis z audytu: „Spacer” 14 km w godzinę');
  assert.equal(W.ocen('Spacer', 5, '', '24:59'), 'chod-jak-bieg'); assert.equal(W.ocen('Spacer', 5, '', '25:00'), null, 'równo 5:00/km jeszcze nie');
  assert.equal(W.ocen('Spacer', 3.82, '', '58:00'), null); assert.equal(W.ocen('Spacer', 6, '', '1:00:00'), null);
  for (const typ of ['Marsz', 'nordic walking', 'Wędrówka', ' spacer ']) assert.equal(W.ocen(typ, 10, '4:30', ''), 'chod-jak-bieg', typ);
  assert.equal(W.ocen('Spacer', 14, '', ''), null, 'spacer bez czasu: bez pytania');
});

test('(3) ten sam trening: ten sam dzień i dystans ±0,05 km przy dowolnym typie; inny dystans to nie to samo', () => {
  const { W } = modul();
  const dnia = [{ training_type: 'Bieg spokojny', distance_km: 12.59, duration: '3:08:51' }, { training_type: 'Siłownia', distance_km: null }, { training_type: 'Rower', distance_km: 5.36 }];
  assert.equal(W.tenSam(dnia, 12.59), dnia[0]); assert.equal(W.tenSam(dnia, 12.64), dnia[0]); assert.equal(W.tenSam(dnia, 12.54), dnia[0]);
  assert.equal(W.tenSam(dnia, 12.65), null); assert.equal(W.tenSam(dnia, 12.5), null);
  assert.equal(W.tenSam(dnia, '5.4'), dnia[2], 'dystans z pola formularza jako tekst');
  for (const zle of [0, null, NaN, -1]) assert.equal(W.tenSam(dnia, zle), null);
  assert.equal(W.tenSam(null, 5), null); assert.equal(W.tenSam([{ distance_km: 0 }, { distance_km: null }, null], 0.03), null, 'wpis bez dystansu nie jest „tym samym”');
});

test('(4) zrzut z tempem chodu przy typie biegowym: od 10:00/km; wpisy z audytu (14–15 min/km) złapane', () => {
  const { W } = modul();
  assert.equal(W.ZRZUT_CHOD_S, 600);
  for (const [km, czas, tempo] of [[12.59, '3:01:00', '14:23'], [14.84, '3:32:00', '14:20'], [13.19, '3:09:00', '14:20'], [3.82, '0:58:00', '15:11']]) {
    assert.equal(W.zrzutToChod('Spokojny', km, tempo, czas), true); assert.equal(W.zrzutToChod('Spokojny', km, null, czas), true, 'z samego czasu');
  }
  assert.equal(W.zrzutToChod('Spokojny', 5, '10:00', null), true); assert.equal(W.zrzutToChod('Spokojny', 5, '9:59', null), false, 'wolny bieg zostaje biegiem');
  assert.equal(W.zrzutToChod('Spokojny', 7.22, '6:32', '47:20'), false);
  assert.equal(W.zrzutToChod('Spacer', 5, '14:00', null), false); assert.equal(W.zrzutToChod('Rower', 5, '14:00', null), false);
  assert.equal(W.zrzutToChod('Spokojny', 5, null, null), false, 'bez tempa i czasu typ zostaje');
});

test('(5) pytanie: treść tylko jako tekst, dwa przyciski, klik w tło = „nie”; jedno okno naraz', async () => {
  const { W, body } = modul();
  const ZLE = '<img src=x onerror=1>';
  const p1 = W.pytaj({ ikona: 'i', tytul: 'Masz już taki trening', opis: ZLE, tekst: 'Ten sam dzień i ten sam dystans. Dodać mimo to?', nie: 'Anuluj', tak: 'Dodaj mimo to' });
  const okno = body.dzieci[0];
  assert.equal(okno.id, '_wpisAsk'); assert.equal(okno.attrs.role, 'dialog'); assert.equal(okno.attrs['aria-label'], 'Masz już taki trening');
  assert.ok(okno.textContent.includes(ZLE)); for (const e of wszystkie(okno)) assert.equal(e._html, false, 'bez innerHTML');
  const guziki = wszystkie(okno).filter((e) => e.tagName === 'BUTTON');
  assert.deepEqual(guziki.map((g) => [g.id, g.textContent]), [['_wpisNie', 'Anuluj'], ['_wpisTak', 'Dodaj mimo to']]);
  for (const g of guziki) assert.match(g.style.cssText, /min-height:44px/);
  guziki[1].onclick(); assert.equal(await p1, true); assert.equal(body.dzieci.length, 0);
  const p2 = W.pytaj({ tytul: 'a', tekst: 'b', nie: 'n', tak: 't' }); wszystkie(body.dzieci[0]).find((e) => e.id === '_wpisNie').onclick(); assert.equal(await p2, false);
  const p3 = W.pytaj({ tytul: 'a', tekst: 'b', nie: 'n', tak: 't' }); const o3 = body.dzieci[0]; o3._ls.click({ target: o3 }); assert.equal(await p3, false, 'klik w tło');
  W.pytaj({ tytul: 'pierwsze', tekst: 'b', nie: 'n', tak: 't' }); W.pytaj({ tytul: 'drugie', tekst: 'b', nie: 'n', tak: 't' });
  assert.equal(body.dzieci.length, 1); assert.equal(body.dzieci[0].attrs['aria-label'], 'drugie');
});

test('(6) saveLog: pytania tylko przy nowym wpisie, przed zapisem i przed wgraniem plików; odmowa wraca do formularza, zgoda zapisuje', () => {
  const iRower = ZAPIS.indexOf('window.looksLikeBike(_logType, dist, pace)'), iTempo = ZAPIS.indexOf('window.BM_WPIS.ocen(_logType, dist, pace, time)'), iDuzy = ZAPIS.indexOf('window.pytajDuzyDystans('),
    iZajety = ZAPIS.indexOf('_savingLog = true;'), iTenSam = ZAPIS.indexOf('window.BM_WPIS.tenSam(_juz, dist)'), iPliki = ZAPIS.indexOf('const filesToUpload');
  assert.ok(iRower > 0 && iRower < iTempo && iTempo < iDuzy && iDuzy < iZajety && iZajety < iTenSam && iTenSam < iPliki, 'kolejność: rower, tempo, duży dystans, ten sam trening, pliki');
  assert.ok(ZAPIS.includes('if (!_editingLogId && !_pytanoORower && window.BM_WPIS) {'), 'tylko nowy wpis i nie drugi raz po pytaniu o rower');
  assert.ok(ZAPIS.includes("    _pytanoORower = true;\n    if (await window.askBikeOrRun(dist, pace) === 'bike') _logType = 'Zastępczy';"));
  assert.ok(ZAPIS.includes("tytul: 'Sprawdź dystans i czas'") && ZAPIS.includes("tekst: 'To szybciej niż rekord świata na tym dystansie. Zapisać mimo to?', nie: 'Popraw', tak: 'Zapisz mimo to' });"));
  assert.ok(ZAPIS.includes("      if (!_mimo) { try { document.getElementById('l-dist').focus(); } catch (_) {} return; }"), '„Popraw” wraca do formularza, nic nie zapisuje');
  assert.ok(ZAPIS.includes("tytul: 'To wygląda na bieg'") && ZAPIS.includes("tekst: 'To tempo biegu, nie chodu. Zmienić typ?', nie: 'Zostaw ' + _logType, tak: 'Zmień na bieg' });"));
  assert.ok(ZAPIS.includes("if (_pb && typeof selType === 'function') selType(_pb, 'Spokojny'); else _logType = 'Spokojny';"));
  const tempoBlok = ZAPIS.slice(iTempo, iDuzy);
  assert.equal((tempoBlok.match(/\breturn;/g) || []).length, 1, 'jedyne wyjście bez zapisu: „Popraw”; „Zostaw Spacer” i „Zmień na bieg” zapisują dalej');
  // ten sam trening
  const zap = ZAPIS.slice(ZAPIS.indexOf("const { data: _juz } = await sb.from('training_logs')"), iTenSam);
  assert.doesNotMatch(zap, /\.eq\('training_type'/, 'zapytanie o wpisy dnia bez zawężenia do typu');
  assert.match(zap, /\.eq\('athlete_id', _athleteId\)\n\s+\.gte\('logged_at', logDate \+ 'T00:00:00'\)\n\s+\.lte\('logged_at', logDate \+ 'T23:59:59'\)\n\s+\.not\('training_type', 'like', '__badge__%'\)\n\s+\.limit\(20\);/);
  assert.ok(ZAPIS.includes('const p = _tenSam || (_juz || []).find(x => x.training_type === _logType);'), 'bez tego samego dystansu zostaje dawne pytanie o drugi trening tego samego typu');
  assert.ok(ZAPIS.includes("? await window.BM_WPIS.pytaj({ ikona: 'kalendarz', tytul: 'Masz już taki trening', opis: opis, tekst: 'Ten sam dzień i ten sam dystans. Dodać mimo to?', nie: 'Anuluj', tak: 'Dodaj mimo to' })\n          : await window.pytajODrugiTrening(opis);"));
  assert.ok(ZAPIS.includes("        if (!_dalej) {\n          window.ikonyWTekscie(btn, 'Zapisz log →'); btn.disabled = false; _savingLog = false;\n          return;"), 'odmowa odblokowuje przycisk i formularz');
  assert.ok(ZAPIS.slice(0, iTenSam).includes('if (!_editingLogId && _athleteId) {'), 'przy edycji nie pytamy');
  assert.doesNotMatch(ZAW.slice(OD, DO) + ZAPIS.slice(iTempo, iDuzy), /toast\(|alert\(/, 'pytanie, nie komunikat-blokada');
});

test('(7) zrzut: po ustawieniu typu z odczytu tempo chodu przestawia typ na „Spacer” i mówi o tym w statusie', () => {
  const i = ZAW.indexOf("if (pill.textContent.includes(json.training_type)) { window.selType(pill, json.training_type); break; }");
  const j = ZAW.indexOf('window.BM_WPIS.zrzutToChod(_logType, json.distance_km, json.pace, json.duration)'), k = ZAW.indexOf("if (filled > 0) window._logSource = 'ocr';");
  assert.ok(i > 0 && j > i && k > j, 'po typie z odczytu, przed końcem wypełniania');
  assert.ok(ZAW.includes("if (_sp && typeof window.selType === 'function') { window.selType(_sp, 'Spacer'); _ocrChod = ' · tempo spaceru: typ Spacer'; }"));
  assert.ok(ZAW.includes('${sourceText}${_ocrDateInfo}${_ocrChod}`'));
  assert.equal((ZAW.match(/onclick="selType\(this,'Spacer'\)"/g) || []).length, 1, 'przycisk typu „Spacer” istnieje w formularzu');
  assert.equal((ZAW.match(/onclick="selType\(this,'Spokojny'\)"/g) || []).length, 1);
});
