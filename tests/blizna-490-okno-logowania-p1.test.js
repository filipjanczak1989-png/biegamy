/* BLIZNA 490 (plansza „jedno okno logowania” przyjęta przez Filipa 3.12 10:55; zgłoszenie z telefonu 01:38: okno z B chowa się pod dolnym menu): P1 w Dziś.
   Okno #modal-bg w zawodnik.html: nagłówek (tytuł, data ‹ ›, ×), „Skanuj trening” na górze, rodzaj chipami TEKSTEM (bez emoji), dystans + czas, tempo liczone
   samo (to samo pole l-pace), samopoczucie, komentarz; tętno, przewyższenie, kalorie, link, zdjęcie pod „Więcej”; „Usuń wpis” na końcu (edycja); „Zapisz”
   przyklejony. Menu dolne schowane TYLKO przy oknie logowania (reguła „PASEK ZAWSZE” z theme.css zostaje dla innych okien). saveLog bez zmian: pola i ich id te same.
   Zmierzone przed: przy 360×640 okno 487 px, treść 1369 px, „Zapisz” na 1362 px (Downloads\biegamy-podglady\logowanie\dzis-360.json). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Z = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const THEME = fs.readFileSync(path.join(__dirname, '..', 'theme.css'), 'utf8').replace(/\r\n/g, '\n');
const OKNO = Z.slice(Z.indexOf('<div class="modal-bg" id="modal-bg"'), Z.indexOf('\n<div class="toast" id="toast"></div>'));
const CSS = Z.slice(Z.indexOf('/* ── OKNO LOGOWANIA · P1'), Z.indexOf('\n', Z.indexOf('#modal-bg #save-btn{')));
const fn = (nazwa) => { const a = Z.indexOf('\nfunction ' + nazwa + '(') + 1; assert.ok(a > 0, nazwa); return Z.slice(a, Z.indexOf('\n}', a) + 2); };
const afn = (nazwa) => { const a = Z.indexOf('\nasync function ' + nazwa + '(') + 1; assert.ok(a > 0, nazwa); return Z.slice(a, Z.indexOf('\n}', a) + 2); };
const pozycja = (x) => { const i = OKNO.indexOf(x); assert.ok(i >= 0, 'w oknie: ' + x); assert.equal(OKNO.indexOf(x, i + 1), -1, 'raz: ' + x); return i; };
const RODZAJE = ['Spokojny', 'Spacer', 'Interwały', 'Tempo', 'Wybieganie', 'Regeneracja', 'Wzmacniający', 'Start', 'Rower', 'Pływanie', 'Siłownia', 'Zastępczy'];   // kolejność sprzed P1 (blizna-105: Spacer zaraz po Spokojny), bez emoji

test('(1) kolejność z planszy: nagłówek z datą i ×, Skanuj, rodzaj, dystans + czas, tempo, samopoczucie, komentarz, Więcej (reszta), Usuń wpis; stopka = sam Zapisz', () => {
  const kolej = ['id="log-tytul"', 'id="l-date-display"', 'class="log-zamknij"', 'id="ocr-row"', 'id="type-pills"', 'id="start-luzny-section"', 'id="intervals-section"', 'id="log-form"',
    'class="log-tempo"', 'class="feel-grid"', 'id="l-comment"', 'id="log-wiecej-btn"', '<div id="log-wiecej" hidden>', 'id="l-hr"', 'id="l-elevation"', 'id="l-calories"', 'id="l-strava"',
    'id="upload-area"', 'id="delete-log-btn"', 'class="modal-footer"', 'id="save-btn"'].map(pozycja);
  for (let i = 1; i < kolej.length; i++) assert.ok(kolej[i] > kolej[i - 1], 'kolejność, pozycja ' + i);
  assert.match(OKNO, /<button type="button" onclick="shiftLogDate\(-1\)" aria-label="Dzień wcześniej"><span class="ik ik-lewo" aria-hidden="true"><\/span><\/button>\s*<span id="l-date-display" aria-live="polite"><\/span>\s*<button type="button" onclick="shiftLogDate\(1\)" aria-label="Dzień później"><span class="ik ik-prawo" aria-hidden="true"><\/span><\/button>/, 'data w nagłówku: ta sama shiftLogDate');
  assert.match(OKNO, /<button type="button" class="log-zamknij" onclick="closeModal\(\)" aria-label="Zamknij"><span class="ik ik-zamknij" aria-hidden="true"><\/span><\/button>/);
  assert.match(OKNO, /<div class="modal-sub" id="modal-sub" hidden>/, 'stary podpis z datą schowany (pisały go openModal i editLog; nie nadążał za ‹ ›)');
  const stopka = OKNO.slice(OKNO.indexOf('class="modal-footer"'));
  assert.equal((stopka.match(/<button /g) || []).length, 1, 'w stopce tylko Zapisz'); assert.doesNotMatch(OKNO, /← Wstecz/, 'zamykanie: × i dotknięcie tła');
  assert.match(OKNO, /<button type="button" class="log-usun" id="delete-log-btn" style="display:none;" onclick="deleteLogFromModal\(\)">Usuń wpis<\/button>/, 'editLog pokazuje go przez style.display jak dotąd');
  assert.match(OKNO, /^<div class="modal-bg" id="modal-bg" onclick="closeMBg\(event\)" role="dialog" aria-modal="true" aria-labelledby="log-tytul">/);
});

test('(2) rodzaj: 12 chipów tekstem bez emoji; edycja i skan dopasowują chip po textContent.includes — każdy typ trafia w swój chip', () => {
  const chipy = [...OKNO.matchAll(/<button class="type-pill" onclick="selType\(this,'([^']+)'\)">([^<]*)<\/button>/g)];
  assert.deepEqual(chipy.map((m) => m[1]), RODZAJE); assert.deepEqual(chipy.map((m) => m[2]), RODZAJE, 'napis = nazwa typu, bez emoji');
  for (const t of RODZAJE) assert.deepEqual(chipy.filter((m) => m[2].trim().includes(t)).map((m) => m[1]), [t], 'includes(„' + t + '”) trafia jeden chip');
  assert.ok(Z.includes("if (p.textContent.trim().includes(typeName)) p.classList.add('on');") && Z.includes('if (pill.textContent.includes(json.training_type))'), 'dopasowanie po tekście (plan, skan) bez zmian');
  assert.ok(Z.includes(`.indexOf("selType(this,'Spacer')") >= 0`), 'chip Spacer szukany po onclick (zrzut z tempem chodu)');
});

test('(3) pola przeniesione dosłownie: każde id raz, ta sama obsługa zdarzeń; tempo to dalej pole l-pace (OCR, plan i ręczna zmiana jak dotąd)', () => {
  for (const id of ['l-dist', 'l-time', 'l-pace', 'l-hr', 'l-elevation', 'l-calories', 'l-comment', 'l-strava', 'l-file', 'ocr-file', 'ocr-btn', 'ocr-status', 'log-watch-slot', 'l-luzny',
    'intervals-list', 'iv-summary', 'l-date-display', 'modal-sub', 'save-btn', 'delete-log-btn', 'pace-auto', 'time-auto', 'l-kcal-suggest', 'upload-area', 'file-preview-list', 'l-time-uwaga'])
    assert.equal((Z.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  assert.ok(OKNO.includes('<input type="number" id="l-dist" placeholder="10.0" step="0.1" inputmode="decimal" oninput="calcBothAuto();uwagaCzasu(\'l-time\',\'l-time-uwaga\',\'l-dist\',false)">'));
  assert.ok(OKNO.includes('<input type="text" id="l-time" placeholder="1:05:00" maxlength="8" oninput="autoColonTime(this);calcPaceAuto();calcKcalAuto();uwagaCzasu(\'l-time\',\'l-time-uwaga\',\'l-dist\',false)" inputmode="numeric">'));
  assert.match(OKNO, /<div class="log-tempo"><label for="l-pace">tempo<\/label><input type="text" id="l-pace" placeholder="5:30" maxlength="5" oninput="autoColonPace\(this\);calcTimeAuto\(\)"><span>\/km · liczone samo<\/span>/);
  assert.match(OKNO, /<input type="file" id="ocr-file" accept="image\/\*" multiple style="display:none;">/);
  assert.match(OKNO, /<button type="button" id="ocr-btn" onclick="var f=document\.getElementById\('ocr-file'\);f\.value='';f\.click\(\)">/);
  assert.match(afn('saveLog'), /document\.getElementById\('l-hr'\)/, 'saveLog czyta po id (pola spod „Więcej” są w DOM)');
});

test('(4) menu dolne schowane TYLKO przy oknie logowania; okno na całą wysokość, treść przewijana, Zapisz przyklejony; „PASEK ZAWSZE” z theme.css dla innych okien', () => {
  for (const r of ['body:has(#modal-bg.open) #nav-mount{display:none}', '#modal-bg,body:has(#nav-mount .bottom-nav) #modal-bg{bottom:0}',
    '#modal-bg .modal,body:has(#nav-mount .bottom-nav) #modal-bg .modal{display:flex;flex-direction:column;max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px);overflow:hidden;padding-bottom:0}',
    '#modal-bg .modal-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 20px 12px}', '#modal-bg .modal-footer{flex:none;'])
    assert.ok(CSS.includes(r), r);
  assert.match(THEME, /body:has\(#nav-mount \.bottom-nav\) \.modal-bg,\nbody:has\(#nav-mount \.bottom-nav\) \.add-overlay\{ bottom:calc\(89px/, 'theme.css bez zmian (arkusze i inne okna)');
  /* przebicie: (2,1,1) > (1,2,1) dla bottom; (2,2,1) > (1,3,1) dla max-height — selektor z #modal-bg i tym samym :has() */
  assert.match(THEME, /body:has\(#nav-mount \.bottom-nav\) \.modal-bg \.modal\{ max-height:/);
  const sel = CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^}]*\}/g, ',').split(',').map((x) => x.trim()).filter(Boolean);
  for (const x of sel) assert.ok(x.startsWith('#modal-bg') || x.startsWith('body:has(#modal-bg.open)') || x.startsWith('body:has(#nav-mount .bottom-nav) #modal-bg'), 'tylko okno logowania: ' + x);
});

test('(5) cele dotyku ≥ 44 px, napisy ≥ 12 px', () => {
  for (const r of ['#modal-bg .type-pill{position:relative;height:40px;', '#modal-bg .type-pill::after{content:\'\';position:absolute;left:0;right:0;top:-2px;bottom:-2px}',
    '#modal-bg .log-data button{width:36px;height:44px;', '#modal-bg .log-zamknij{flex:none;width:44px;height:44px;', '#modal-bg .log-tempo input{width:72px;height:44px;',
    '#modal-bg .feel-btn{min-height:44px;', '#modal-bg .log-wiecej{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;', '#modal-bg .log-usun{display:flex;align-items:center;min-height:44px;',
    '#modal-bg #save-btn{width:100%;min-height:52px}', '#modal-bg #ocr-btn{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;'])
    assert.ok(CSS.includes(r), r);
  assert.ok(40 + 2 + 2 >= 44, 'chip 40 + pole 2 nad i 2 pod; odstęp rzędów 4');
  const px = [...CSS.matchAll(/(?:font-size:|font:\d+ )(\d+)px/g)].map((m) => Number(m[1])); assert.ok(px.length >= 8 && px.every((x) => x >= 12), 'napisy: ' + px.join(','));
});

test('(6) „Więcej”: jedna funkcja; zwinięte przy zamknięciu, otwarte przy edycji wpisu z tymi polami i po skanie, który je wypełnił', () => {
  const el = { 'log-wiecej': { hidden: true }, 'log-wiecej-btn': { a: {}, setAttribute(k, v) { this.a[k] = v; } } };
  const ctx = { window: {}, document: { getElementById: (id) => el[id] || null } };
  vm.runInNewContext(fn('_logWiecej') + '\n_logWiecej(true);', ctx);
  assert.equal(el['log-wiecej'].hidden, false); assert.equal(el['log-wiecej-btn'].a['aria-expanded'], 'true');
  vm.runInNewContext(fn('_logWiecej') + '\n_logWiecej(false);', ctx);
  assert.equal(el['log-wiecej'].hidden, true); assert.equal(el['log-wiecej-btn'].a['aria-expanded'], 'false');
  assert.match(OKNO, /onclick="_logWiecej\(this\.getAttribute\('aria-expanded'\) !== 'true'\)"/);
  assert.match(fn('_logZamknij'), /_logWiecej\(false\);/, 'sprzątanie przy zamknięciu (każdą drogą: ×, tło, wstecz, gest, zapis)');
  assert.match(fn('editLog'), /_logWiecej\(!!\(l\.heart_rate \|\| l\.elevation_gain \|\| l\.calories \|\| l\.strava_link \|\| \(window\._existingAttachments \|\| \[\]\)\.length\)\);/);
  assert.ok(Z.includes("if (ocrFields.some(function (id) { return id === 'l-hr' || id === 'l-elevation' || id === 'l-calories'; })) _logWiecej(true);"), 'skan');
});

/* Decyzja Filipa 3.12 13:15: wstecz i gest w dół zamykają okno; warstwa przez window.bmWarstwa.otworz z sb.js (blizna-447), bez własnej obsługi historii. */
const SB = fs.readFileSync(path.join(__dirname, '..', 'sb.js'), 'utf8').replace(/\r\n/g, '\n');
const WARSTWA = (() => { const a = SB.indexOf('  window.bmWarstwa = (function () {'); assert.ok(a > 0, 'bmWarstwa w sb.js'); return SB.slice(a, SB.indexOf('\n  })();', a) + 7); })();
function strona(zWarstwa = true) {
  const wpisy = [{ state: null }]; let poz = 0; const nasluch = [], log = [];
  const history = { pushState(st) { wpisy.splice(poz + 1); wpisy.push({ state: st }); poz++; }, back() { if (poz > 0) { poz--; const ev = { state: wpisy[poz].state }; nasluch.forEach((f) => f(ev)); } } };
  const klasy = new Set(), bg = { classList: { add: (c) => klasy.add(c), remove: (c) => klasy.delete(c), contains: (c) => klasy.has(c) } };
  const ctx = { window: { addEventListener: (t, f) => { if (t === 'popstate') nasluch.push(f); } }, history, log, document: { getElementById: (id) => (id === 'modal-bg' ? bg : null) } };
  if (zWarstwa) vm.runInNewContext(WARSTWA, ctx);
  assert.ok(Z.includes('\nvar _logWarstwa = null;\n'), 'jedna zmienna warstwy okna');
  vm.runInNewContext('var _logWarstwa = null;\n' + fn('_logOtworz') + '\n' + fn('closeModal') + '\nfunction _logZamknij(){ document.getElementById("modal-bg").classList.remove("open"); log.push("zamknij"); }\nthis.otworz = _logOtworz; this.zamknij = closeModal;', ctx);
  return { ctx, poz: () => poz, otwarte: () => klasy.has('open'), log, wstecz: () => history.back(), warstw: () => (ctx.window.bmWarstwa ? ctx.window.bmWarstwa.ile() : 0) };
}

test('(7) wstecz zamyka okno zamiast wychodzić ze strony; ×, tło, Escape, gest, zapis i usunięcie cofają wpis okna — w historii nic po oknie nie zostaje', () => {
  let s = strona(); s.ctx.otworz();
  assert.equal(s.otwarte(), true); assert.equal(s.poz(), 1, 'otwarcie = jeden wpis historii');
  s.wstecz(); assert.equal(s.otwarte(), false, 'wstecz zamyka okno'); assert.equal(s.poz(), 0, 'strona zostaje (pozycja startowa, nie wyjście)'); assert.deepEqual(s.log, ['zamknij']); assert.equal(s.warstw(), 0);
  s = strona(); s.ctx.otworz(); s.ctx.zamknij();
  assert.equal(s.otwarte(), false); assert.equal(s.poz(), 0, '× / tło / zapis cofają wpis okna'); assert.deepEqual(s.log, ['zamknij'], 'sprzątanie raz'); assert.equal(s.warstw(), 0);
  s = strona(); s.ctx.otworz(); s.ctx.otworz(); assert.equal(s.poz(), 1, 'ponowne otwarcie otwartego okna nie dokłada wpisu'); s.ctx.zamknij(); assert.equal(s.poz(), 0);
  s = strona(); s.ctx.zamknij(); assert.equal(s.poz(), 0); assert.deepEqual(s.log, ['zamknij'], 'Escape przy zamkniętym oknie: samo sprzątanie, historia nietknięta');
  s = strona(false); s.ctx.otworz(); assert.equal(s.poz(), 0, 'bez bmWarstwa bez historii'); s.ctx.zamknij(); assert.equal(s.otwarte(), false, 'i zamyka jak dotąd');
  /* wszystkie drogi otwarcia i zamknięcia idą przez te funkcje */
  for (const [f, k] of [[afn('openModal'), 'openModal'], [fn('openModalForDate'), 'openModalForDate'], [fn('editLog'), 'editLog']]) assert.match(f, /\n  _logOtworz\(\);/, k + ' otwiera przez warstwę');
  assert.equal((Z.match(/getElementById\('modal-bg'\)\.classList\.add\('open'\)/g) || []).length, 1, 'jedyne add(open) jest w _logOtworz');
  assert.match(fn('_logOtworz'), /getElementById\('modal-bg'\)\.classList\.add\('open'\)/);
  assert.equal((Z.match(/getElementById\('modal-bg'\)\.classList\.remove\('open'\)/g) || []).length, 1, 'jedyne remove(open) jest w _logZamknij');
  assert.match(fn('_logZamknij'), /getElementById\('modal-bg'\)\.classList\.remove\('open'\)/);
  assert.ok(Z.includes("function closeMBg(e){if(e.target===document.getElementById('modal-bg'))closeModal();}"), 'tło');
  assert.match(afn('saveLog'), /const _isNewLog = !_editingLogId;\n  closeModal\(\);/, 'zapis zamyka przez closeModal (przed przejściem do Kalendarza po 200 ms)');
});

test('(8) gest w dół: przeciągnięcie uchwytu albo nagłówka o > 90 px zamyka okno, mniej — okno wraca na miejsce; treść przewija się normalnie', () => {
  const a = Z.indexOf("(function () {\n  var bg = document.getElementById('modal-bg'), m = bg && bg.querySelector('.modal'); if (!m) return;"); assert.ok(a > 0);
  const GEST = Z.slice(a, Z.indexOf('\n})();\n', a) + 6);
  const sluch = { handle: {}, gora: {} }, el = (k) => ({ addEventListener: (t, f) => { sluch[k][t] = f; } });
  const m = { style: {} }; let zamkniete = 0;
  const bg = { querySelector: (q) => (q === '.modal' ? m : q === '.modal-handle' ? el('handle') : q === '.log-gora' ? el('gora') : null) };
  vm.runInNewContext(GEST, { document: { getElementById: () => bg }, closeModal: () => { zamkniete++; } });
  for (const k of ['handle', 'gora']) for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) assert.equal(typeof sluch[k][t], 'function', k + ' ' + t);
  const przeciagnij = (k, dy) => { sluch[k].touchstart({ touches: [{ clientY: 100 }] }); sluch[k].touchmove({ touches: [{ clientY: 100 + dy }] }); const w = m.style.transform; sluch[k].touchend({}); return w; };
  assert.equal(przeciagnij('gora', 40), 'translateY(40px)', 'okno jedzie za palcem'); assert.equal(zamkniete, 0, '40 px: zostaje'); assert.equal(m.style.transform, '', 'wraca na miejsce');
  przeciagnij('handle', 120); assert.equal(zamkniete, 1, '120 px na uchwycie: zamyka przez closeModal (warstwa)');
  przeciagnij('gora', -150); assert.equal(zamkniete, 1, 'w górę (nawet 150 px) nic');
  assert.ok(!/modal-body/.test(GEST), 'gest nie siedzi na przewijanej treści');
  assert.ok(CSS.includes("#modal-bg .modal-handle::after{content:'';position:absolute;left:-40px;right:-40px;top:-8px;bottom:-8px}"), 'uchwyt z większym polem chwytu');
});
