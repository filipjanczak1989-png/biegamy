// Blizna #474 (2.12.2026) — nowe Dziś: tokeny „wyraźnie” (paczka 2 wariantu „zwarty”, wybór Filipa 2.12 11:49) i ogonki Ś/Ć w powitaniu.
//
// Plansza gęstości 2.12 (prawdziwa strona, atrapa bazy): na 360×640 nad dolnym menu jest 551 px treści; nagłówek ze zdjęciem (184 px), Zapytaj,
// pasek Ulicy i karta treningu razem się nie mieściły, a etykiety miały 11 px (granica Filipa: ≥ 12). Tokeny: nagłówek −30 % (128 px), odstępy 8,
// wnętrze kart 12, etykiety 12 px, przyciski i Zapytaj ≥ 44 px, ilustracja stanu 64, tło karty 104, pas „Ostatniego treningu” 56.
// Ogonki (zrzut z telefonu Filipa, „CZEŚĆ, FILIP”): pole powitania na kadrze miało line-height 34 px przy czcionce 34 px i overflow:hidden
// (wielokropek długiego imienia), więc ucinało górę akcentu Ś/Ć. Czcionka jest w porządku (18 polskich liter jako własne glify) — liczymy
// z metryk pliku TTF z repo (ta sama wersja 2.000 co woff2 w biegamy-assets).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { MODUL } = require('./_dzis-nowy-strona.js');

const N = '#dzis-nowy ';
const ma = (s, opis) => assert.ok(MODUL.includes(s), opis || s.slice(0, 90));
/** CSS modułu (sklejone napisy reguł) → { selektor: deklaracje } dla reguł spoza @media. */
const CSS = [...MODUL.matchAll(/"((?:#dzis-nowy|@media|html\.)[^"]*)"\s*\+?/g)].map((m) => m[1]).join('');
const reguly = [...CSS.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), dekl: m[2] }));
const px = (d, wl) => { const m = new RegExp('(?:^|;)' + wl + ':([^;]*)').exec(d); return m ? m[1] : null; };

test('(1) nagłówek ze zdjęciem −30 % (184 → 128 px), chip „Trener” dalej 10 px od góry ramki', () => {
  ma(N + '.dn-naglowek.dn-kadr{position:relative;box-sizing:border-box;height:128px;margin:0 -16px 8px;padding:0 16px 10px;');
  assert.equal(Math.round(184 * 0.7), 129); assert.ok(128 <= 184 * 0.7 && 128 >= 184 * 0.69, '−30 %');
  ma(N + '.dn-kadr .dn-trener{position:absolute;left:0;bottom:60px;'); assert.equal(128 - 10 - 60 - 48, 10);
});

test('(2) odstępy 8: między kartami, pod Zapytaj, pod linią tygodnia, pod nagłówkiem kart', () => {
  ma(N + '.dn-kafle{display:flex;flex-direction:column;gap:8px}');
  ma(N + '.dn-rzad{display:flex;align-items:center;gap:8px;margin:0 0 8px}');
  ma(N + '.dn-zapytaj{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;margin:0 0 8px;');
  ma(N + '.dn-tp{position:relative;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:52px;margin:0 0 8px;');   // od blizna-475 pasek tygodnia zamiast linii
  ma(N + '.dn-gora{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:0 0 8px}');
  assert.match(px(reguly.find((r) => r.sel === N + '.dn-etykieta').dekl, 'margin'), /^0 0 8px$/);
});

test('(3) wnętrze kart 12; elementy dosunięte do krawędzi karty liczą się od 12, nie od dawnych 16', () => {
  ma(N + '.dn-kafel{background:var(--st-karta);border:1px solid var(--st-karta2);border-radius:18px;padding:12px}');
  ma(N + '.dn-baner{position:relative;height:128px;margin:-12px -12px 10px;');
  ma(N + '.dn-ul-mur{margin:-14px -12px 8px}');   // góra −14 znosi 14 px pod oknem sceny (blizna-400), boki od wnętrza 12
  /* tło karty (104 px w 474) usunięte w blizna-475: zwarta karta z ikoną 64 px */
  ma(N + '.dn-stan-i{display:block;flex:none;width:64px;height:64px}');
  for (const r of reguly) assert.doesNotMatch(r.dekl, /margin:-16px -16px/, r.sel + ': ujemny margines od dawnego wnętrza 16 px');
});

test('(4) etykiety ≥ 12 px w całym module (wyjątek: data na ekranach węższych niż 360 px, @media max-width:359px)', () => {
  const male = reguly.map((r) => { const m = /font:[^;]*?(\d+(?:\.\d+)?)px|font-size:(\d+(?:\.\d+)?)px/.exec(r.dekl); return m ? [r.sel, Number(m[1] || m[2])] : null; }).filter((x) => x && x[1] < 12);
  assert.deepEqual(male, []);
  assert.match(CSS, /@media \(max-width:359px\)\{#dzis-nowy \.dn-kadr \.dn-data\{font-size:10px;/, 'wyjątek tylko poniżej 360 px');
  ma(N + ".dn-etykieta{font:500 12px/1.4 'DM Sans',sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.16em;");
  ma(N + ".dn-data{font:500 12px/1.4 'DM Sans',sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.14em;");
});

test('(5) przyciski ≥ 44 px: główne i drugie, Zapytaj, ciche, chip trenera, kółka nagłówka', () => {
  const minWys = (sel) => { const r = reguly.find((x) => x.sel === sel); assert.ok(r, sel); const m = /min-height:(\d+)px|(?:^|;)height:(\d+)px/.exec(r.dekl); return Number(m[1] || m[2]); };
  for (const sel of [N + '.dn-glowny,' + N + '.dn-drugi', N + '.dn-zapytaj', N + '.dn-cichy', N + '.dn-trener', N + '.dn-okr']) assert.ok(minWys(sel) >= 44, sel + ': ' + minWys(sel));
  ma(N + ".dn-glowny,#dzis-nowy .dn-drugi{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;margin:10px 0 0;");
});

/* Bebas Neue z repo: hhea, unitsPerEm i yMax/yMin glifów (nagłówek glifu, także złożonego) — bez bibliotek. */
function metryki() {
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fonty', 'BebasNeue-Regular.ttf')), t = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const o = 12 + 16 * i; t[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
  const upem = b.readUInt16BE(t.head + 18), dlugi = b.readInt16BE(t.head + 50) === 1, asc = b.readInt16BE(t.hhea + 4), desc = b.readInt16BE(t.hhea + 6);
  const cm = t.cmap, nt = b.readUInt16BE(cm + 2); let f4 = null;
  for (let i = 0; i < nt; i++) { const pid = b.readUInt16BE(cm + 4 + 8 * i), eid = b.readUInt16BE(cm + 6 + 8 * i), off = cm + b.readUInt32BE(cm + 8 + 8 * i); if (pid === 3 && eid === 1 && b.readUInt16BE(off) === 4) f4 = off; }
  const glif = (c) => { const sc = b.readUInt16BE(f4 + 6) / 2, e = f4 + 14, s = e + sc * 2 + 2, d = s + sc * 2, r = d + sc * 2;
    for (let k = 0; k < sc; k++) if (c <= b.readUInt16BE(e + 2 * k) && c >= b.readUInt16BE(s + 2 * k)) { const ro = b.readUInt16BE(r + 2 * k), dl = b.readInt16BE(d + 2 * k);
      if (!ro) return (c + dl) & 0xffff; const g = b.readUInt16BE(r + 2 * k + ro + 2 * (c - b.readUInt16BE(s + 2 * k))); return g ? (g + dl) & 0xffff : 0; } return 0; };
  const loca = (g) => (dlugi ? b.readUInt32BE(t.loca + 4 * g) : 2 * b.readUInt16BE(t.loca + 2 * g));
  const ramka = (ch) => { const g = glif(ch.codePointAt(0)); assert.ok(g > 0, ch + ': brak glifu'); const o = t.glyf + loca(g); return { yMin: b.readInt16BE(o + 4), yMax: b.readInt16BE(o + 8) }; };
  return { upem, asc, desc, ramka };
}

test('(6) ogonki Ś/Ć: pole powitania na kadrze mieści akcenty i ogonki przy 34, 28 i 24 px, a linia pisma i wysokość kolumny są te same co przed 474', () => {
  ma(N + '.dn-kadr .dn-powitanie{line-height:40px;margin:-1px 0 -3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}');
  ma(N + '.dn-kadr .dn-pow-m{font-size:28px}'); ma(N + '.dn-kadr .dn-pow-s{font-size:24px}');
  ma(N + ".dn-powitanie{margin:2px 0 0;font:400 34px/1 'Bebas Neue','DM Sans',sans-serif;");
  const { upem, asc, desc, ramka } = metryki();
  const gora = Math.max(...'ŚĆŹÓŃŻ'.split('').map((c) => ramka(c).yMax)), dol = Math.min(...'ĄĘ,'.split('').map((c) => ramka(c).yMin));
  assert.ok(gora > 800 && gora < asc, 'akcent wyżej niż 800/1000 em (dlatego 34 px ucinało): ' + gora);
  const pole = (fs2, L) => ({ nad: (asc / upem) * fs2 + (L - ((asc - desc) / upem) * fs2) / 2, pod: (-desc / upem) * fs2 + (L - ((asc - desc) / upem) * fs2) / 2 });
  assert.ok(pole(34, 34).nad < (gora / upem) * 34, 'przed 474 (34 px) góra akcentu poza polem — tak wyglądało na telefonie');
  for (const fs2 of [34, 28, 24]) {
    const p = pole(fs2, 40);
    assert.ok(p.nad >= (gora / upem) * fs2 + 0.5, fs2 + ' px: akcent ' + ((gora / upem) * fs2).toFixed(1) + ' nad linią pisma, pole ' + p.nad.toFixed(1));
    assert.ok(p.pod >= (-dol / upem) * fs2 + 0.5, fs2 + ' px: ogonek / przecinek pod linią pisma mieści się');
    // linia pisma od góry kolumny: margines górny + połowa nadmiaru wysokości linii + wznoszenie — ta sama co przy 2 px + 34 px
    const linia = (mt, L) => mt + (L - ((asc - desc) / upem) * fs2) / 2 + (asc / upem) * fs2;
    assert.equal(linia(-1, 40).toFixed(3), linia(2, 34).toFixed(3), fs2 + ' px: linia pisma w tym samym miejscu');
  }
  assert.equal(-1 + 40 - 3, 2 + 34, 'wysokość kolumny tekstu bez zmian (chip trenera liczony od jej dołu)');
});
