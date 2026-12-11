'use strict';
/* blizna-602 (12.12.2026): uwagi Filipa z ekranu Jedzenia.
   (1) desery po nazwie (crème brûlée, tiramisu, sernik, mus, lody…) do „Słodkich”, nie do „Kolacji”; słodki tytuł przesądza nad tagiem „kolacja”;
   (2) zapas zdjęcia przepisu: ciemna karta z poświatą (--st-zapas), nigdy grafika grupy; „Zdjęcie w drodze” tylko dla przepisu z biblioteki młodszego niż 30 minut;
   (3) „Co widzi trener” w oknie ustawień pod zębatką (te same przełączniki i logika), notka o dzienniku na dole rozwiniętego Dziennika;
   (4) poziomy pasek pod kartami „Na dziś” schowany, przewijanie zostaje. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const NUT = czytaj('nutrition.html');
const g = {}; vm.runInNewContext(czytaj('js/jedzenie-paliwo.mjs'), { globalThis: g });
const M = g.BM_JEDZENIE_PALIWO;
const grupy = (tytul, tagi, skl) => Array.from(M.grupyPrzepisu({ title: tytul, tags: tagi || [], ingredients: (skl || []).map((item) => ({ item })) }, 'biblioteka'));
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };

test('(1) desery po nazwie trafiają do Słodkich, bez Kolacji i Obiadów, także z akcentami i bez', () => {
  for (const t of ['Crème brûlée', 'Creme brulee z wanilią', 'CRÈME BRÛLÉE', 'Tiramisu', 'Panna cotta z malinami', 'Mus czekoladowy', 'Lody domowe', 'Sernik na zimno', 'Budyń ryżowy', 'Pudding chia', 'Brownie', 'Muffinki bananowe', 'Tarta słodka z owocami', 'Deser jogurtowy', 'Ciasto marchewkowe', 'Szarlotka']) {
    const gr = grupy(t, ['kolacja', 'obiad']);
    assert.ok(gr.includes('slodkie'), t + ' → Słodkie: ' + gr);
    assert.ok(!gr.includes('kolacje') && !gr.includes('obiady'), t + ' nie jest kolacją ani obiadem: ' + gr);
  }
  assert.deepEqual(grupy('Crème brûlée', ['kolacja']), ['slodkie'], 'dokładnie przepis z ekranu Filipa');
});

test('(1) wyjątki: śniadania z musem w składzie, musli, pizza z ciastem i danie wytrawne zostają jak były', () => {
  assert.deepEqual(grupy('Owsianka z musem jabłkowym', ['śniadanie']), ['sniadania']);
  assert.ok(!grupy('Musli z jogurtem', ['śniadanie']).includes('slodkie'));
  assert.ok(grupy('Tarta z warzywami', ['kolacja']).includes('kolacje') && !grupy('Tarta z warzywami', ['kolacja']).includes('slodkie'));
  assert.ok(grupy('Pizza z ciastem drożdżowym', ['obiad']).includes('obiady'), 'danie główne w tytule nie jest deserem');
  assert.ok(grupy('Sałatka z kurczakiem', ['kolacja']).includes('kolacje'));
  assert.ok(grupy('Pierogi ruskie', ['obiad']).includes('obiady'));
  assert.ok(grupy('Drożdżowe ciasto z owocami', ['śniadanie']).includes('slodkie'), 'słodki tytuł dalej w Słodkich');
});

test('(2) listy i karty przepisów bez grafiki grupy: zapas to ciemna karta z poświatą (--st-zapas), grafiki grup tylko na kaflach grup', () => {
  const lista = wytnij(NUT, 'function _przepisyWiersz(x) {', 'async function _przepisyDolozZdjecia');
  assert.match(lista, /class="przepis-miniatura zdj-ramka zdj-zapas"/);
  assert.match(lista, /class="pod-zdjecie zdj-ramka zdj-zapas"/);
  assert.doesNotMatch(lista, /przepis-miniatura[^"]*gr-|pod-zdjecie[^"]*gr-|x\.grupy\[0\] \+ '"'/);
  assert.match(NUT, /\.zdj-zapas \{ background:var\(--st-zapas\); \}/);
  assert.match(czytaj('css/styl-biegamy.css'), /--st-zapas: radial-gradient\([^;]*rgba\(var\(--st-akcent-rgb\)/);
  assert.match(NUT, /class="bib-kafel gr-biblioteka"/); assert.match(NUT, /class="bib-grupa gr-' \+ k \+ '"/);
  assert.match(NUT, /\.gr-obiady \{ background-image:url\(assets\/ui\/jedzenie\/grupa-obiady\.webp\)/);
});

test('(2) „Zdjęcie w drodze”: tylko przepis z biblioteki bez zdjęcia i młodszy niż 30 min; starszy bez zdjęcia to sama karta bez napisu', () => {
  const T0 = Date.parse('2026-12-12T10:00:00Z');
  const ctx = vm.createContext({ Date: class extends Date { static now() { return T0; } } });
  vm.runInContext(wytnij(NUT, 'const ZDJ_MLODY_MS', 'function _zdjImgHtml(adres) {') + '\nthis.t = _przepisyZapasTekst; this.m = _przepisMlody;', ctx);
  const min = (n) => new Date(T0 - n * 60000).toISOString();
  const NAPIS = '<span class="zdj-zapas-tekst">Zdjęcie w drodze</span>';
  assert.equal(ctx.t({ created_at: min(5) }), NAPIS);
  assert.equal(ctx.t({ created_at: min(29) }), NAPIS);
  assert.equal(ctx.t({ created_at: min(31) }), '', 'starszy: sama karta');
  assert.equal(ctx.t({ created_at: min(5), zdjecie_sciezka: 'biblioteka/x.jpg' }), '', 'ze zdjęciem bez napisu');
  assert.equal(ctx.t({ id: 'n1', _swiezy: true }), NAPIS, 'wygenerowany przed chwilą (bez created_at)');
  assert.equal(ctx.t({}), ''); assert.equal(ctx.t(null), ''); assert.equal(ctx.t({ created_at: 'nie-data' }), '');
  assert.equal(ctx.t({ created_at: new Date(T0 + 3600000).toISOString() }), '', 'data z przyszłości nie liczy się jako młody');
  assert.match(NUT, /_przepisyZapasTekst\(x\.z === 'b' \? x\.r : null\)/, 'ręczne przepisy (własne zdjęcia) bez napisu');
  assert.match(NUT, /\.select\('id,emoji,title,[^']*zdjecie_sciezka,created_at'\)/, 'wiek przepisu z bazy');
  assert.match(NUT, /recipe\._swiezy = true/); assert.match(NUT, /\.zdj-zapas-tekst \{ position:absolute;/);
  assert.match(NUT, /const nap = ramka\.querySelector\('\.zdj-zapas-tekst'\); if \(nap\) nap\.remove\(\);/, 'znalezione zdjęcie zdejmuje napis');
});

test('(3) „Co widzi trener” w oknie ustawień pod zębatką: te same przełączniki i funkcje, na stronie nic po nim nie zostaje', () => {
  const m0 = NUT.indexOf('<div id="profile-modal"'), m1 = NUT.indexOf('<div class="btn-row">', m0);
  const modal = NUT.slice(m0, m1);
  assert.match(NUT, /<button class="back-btn" onclick="openProfileModal\(\)" title="Profil">/, 'zębatka otwiera to okno');
  assert.match(modal, /<div class="zw-blok" id="zgoda-trenera" style="display:none;">/);
  assert.match(modal, /id="zt-posilki" onchange="zapiszZgodeTrenera\('udostepnia_trenerowi_posilki', this\)"/);
  assert.match(modal, /id="zt-waga" onchange="zapiszZgodeTrenera\('udostepnia_trenerowi_wage', this\)"/);
  assert.match(modal, /onclick="przelaczZgodyTrenera\(\)"/); assert.match(modal, /id="zt-podsumowanie"/);
  for (const m of modal.match(/<input[^>]*id="zt-(posilki|waga)"[^>]*>/g)) assert.doesNotMatch(m, /checked/);
  for (const id of ['zgoda-trenera', 'zt-gl', 'zt-tresc', 'zt-posilki', 'zt-waga', 'zt-podsumowanie']) assert.equal((NUT.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id + ' dokładnie raz');
  const strona = wytnij(NUT, '<div id="view-today"', '</div><!-- /view-today -->');
  assert.ok(!strona.includes('zgoda-trenera') && !strona.includes('zt-posilki'), 'na stronie nic po nim nie zostaje');
  assert.ok(NUT.includes('zaladujPaliwo(); zaladujPrzepisyReczne(); zaladujZgodyTrenera();'), 'ta sama logika ładowania zgód');
  assert.match(NUT, /async function zapiszZgodeTrenera\(kolumna, pole\) \{[\s\S]*nutrition_profiles[\s\S]*pole\.checked = !wlaczona;/, 'zapis i cofnięcie przy błędzie bez zmian');
});

test('(3) notka „Dziennik pokazuje, co zjadłeś…” na dole rozwiniętego Dziennika posiłków, nie na dole strony', () => {
  const dz = wytnij(NUT, 'id="dz-zwij-tresc" hidden>', '<!-- blizna-572: Często jadane');
  assert.match(dz, /<div class="disclaimer">\s*Dziennik pokazuje, co zjadłeś\. Nie ocenia i nie układa diety\. Nie zastępuje dietetyka ani lekarza\./);
  assert.ok(dz.lastIndexOf('class="disclaimer"') > dz.indexOf('exportCSV()'), 'na dole Dziennika, pod eksportem');
  assert.equal((NUT.match(/class="disclaimer"/g) || []).length, 1);
  assert.equal((NUT.match(/id="ai-quota-info"/g) || []).length, 1);
  const koniec = NUT.slice(NUT.indexOf('</div><!-- /view-ulubione -->'), NUT.indexOf('<!-- FAB row -->'));
  assert.ok(!koniec.includes('disclaimer') && !koniec.includes('Dziennik pokazuje'), 'na dole strony po Ulubionych już nic');
});

test('(4) pasek przewijania pod kartami „Na dziś” schowany we wszystkich przeglądarkach; przewijanie i przyciąganie zostają', () => {
  const css = NUT.match(/\.pod-rz \{[^}]*\}/)[0];
  assert.match(css, /overflow-x:auto/); assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /scrollbar-width:none/); assert.match(css, /-ms-overflow-style:none/);
  assert.match(NUT, /\.pod-rz::-webkit-scrollbar \{ display:none; width:0; height:0; \}/);
});
