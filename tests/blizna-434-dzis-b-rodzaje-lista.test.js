// Blizna #434 (1.12.2026) — nowe Dziś, D-B paczka 1: ilustracje rodzajów, lista w stylu tablicy, Społeczność pod Ulicą, „Jak poszło?” w jednym miejscu.
//
// Lista „Twoje ostatnie treningi” była samym tekstem (5× „Spokojny” pod rząd, km drobno). Decyzje Filipa i szefa z 1.12:
//  - zestaw ilustracji rodzajów w stylu B (Nano Banana 2.1, wzorzec = obecne ikony tablicy), KAŻDY rodzaj z własnym motywem rozpoznawalnym po sylwetce
//    (plansza czytelności: sześć rodzajów biegu odróżnialnych bez podpisu przy 44 px), 3 warianty na rodzaj = różne sceny tego samego motywu;
//    „bieg” (najczęstszy) ma 4 warianty o różnych kolorach koła: dzień krem, zachód pomarańcz, noc morski, deszcz jasny pomarańcz (Filip 1.12 12:21:
//    „jak ktoś ma ciągle spokojny, żeby się nie powielało”; trzy pierwsze buty były przy 44 px nie do odróżnienia);
//  - wariant z id wpisu, a dwa SĄSIEDNIE wpisy tego samego rodzaju nigdy z tym samym obrazkiem (także na styku „Ostatni trening” → lista);
//  - 44 px w liście, w „Trening na dziś”, w „Ostatni trening” i w kaflu Społeczność; eksport WebP 96 (1×) i 144 (2×);
//  - a) Społeczność zaraz pod Ulicą (zapytanie dalej leniwe); c) wpis bez km: zegarek bez GPS zapisał tylko czas i tętno (sprawdzone w bazie 1.12),
//    funkcja spolecznosc_dzis czasu nie oddaje, więc po prawej sama ilustracja, bez liczby; d) „4 osoby biegały w ostatniej dobie” łamało się przy 390 px:
//    „w ostatniej dobie” idzie do małej linii; e) „16 z 8 km” przy przekroczonym planie → „16 km (plan 8)”;
//  - „Jak poszło?” było dwa razy (pasek u góry + karta z minami): zostaje tylko w kaflu „Ostatni trening”, który na czas pytania stoi pod treningiem;
//  - link „stare Dziś” pod kaflami przechodzi do menu konta jako „Poprzedni wygląd Dziś”.
// Mapowanie rodzaju nie przepisuje listy typów biegowych (blizna-376): słowa podtypów, a każdy inny bieg z isRunType (lista pod bramką reguł).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, wpis, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const RODZAJE = ['bieg', 'wybieganie', 'interwaly', 'tempo', 'regeneracja', 'start', 'spacer', 'rower', 'silownia', 'plywanie', 'inne'];
const BIEGOWE = RODZAJE.slice(0, 6);
const ilu = (h) => [...h.matchAll(/<img class="dn-ilu" src="assets\/ui\/rodzaje\/([a-z]+)-([1-4])-96\.webp" srcset="assets\/ui\/rodzaje\/\1-\2-96\.webp 1x, assets\/ui\/rodzaje\/\1-\2-144\.webp 2x" width="(?:44|64)" height="(?:44|64)" alt="" loading="lazy" decoding="async">/g)].map((m) => m[1] + '-' + m[2]);
/** Szerokość i wysokość WebP z nagłówka (VP8, VP8L, VP8X) — bez bibliotek. */
function wymiaryWebp(b) {
  assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const typ = b.toString('ascii', 12, 16);
  if (typ === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (typ === 'VP8L') { const x = b.readUInt32LE(21); return [(x & 0x3fff) + 1, ((x >> 14) & 0x3fff) + 1]; }
  if (typ === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error('nieznany WebP ' + typ);
}
const ID4 = (() => { const B = strona().B, po = [[], [], [], []]; for (let i = 0; i < 400; i++) po[B.wariantZId('w' + i, 4)].push('w' + i); return po; })();   // id z tym samym wariantem bazowym biegu (4 warianty)

const NUMERY = (r) => (r === 'bieg' ? [1, 2, 3, 4] : [1, 2, 3]);
test('(1) zestaw: 11 rodzajów × 3 warianty (bieg × 4), WebP 96 i 144 px, lekkie; wspólny katalog assets/ui/rodzaje', () => {
  const B = strona().B;
  assert.equal(B.RODZAJE_KAT, 'assets/ui/rodzaje/'); assert.equal(B.WARIANTOW, 3);
  for (const r of RODZAJE) assert.equal(B.ileWariantow(r), NUMERY(r).length, r);
  for (const x of ['__proto__', 'constructor', 'toString', '']) assert.equal(B.ileWariantow(x), 3, 'nieznany rodzaj: domyślnie 3 (' + x + ')');
  let razem = 0;
  for (const r of RODZAJE) for (const n of NUMERY(r)) for (const bok of [96, 144]) {
    const p = path.join(KORZEN, 'assets/ui/rodzaje', r + '-' + n + '-' + bok + '.webp'), b = fs.readFileSync(p);
    assert.deepEqual(wymiaryWebp(b), [bok, bok], p);
    assert.ok(b.length > 800 && b.length < (bok === 96 ? 6000 : 11000), p + ': ' + b.length + ' B');
    razem += b.length;
  }
  assert.ok(razem < 300 * 1024, 'cały zestaw < 300 kB: ' + Math.round(razem / 1024) + ' kB');
  assert.deepEqual(fs.readdirSync(path.join(KORZEN, 'assets/ui/rodzaje')).sort(), RODZAJE.flatMap((r) => NUMERY(r).flatMap((n) => [r + '-' + n + '-144.webp', r + '-' + n + '-96.webp'])).sort(), 'żadnych plików poza zestawem');
});

test('(2) rodzaj z typu: podtypy słowem, każdy inny bieg z isRunType = „bieg”, reszta = „inne”; listy typów biegowych moduł nie przepisuje', () => {
  const s = strona(), B = s.B;
  const oczek = { Spokojny: 'bieg', 'Bieg spokojny': 'bieg', spokojny: 'bieg', Bieg: 'bieg', Wybieganie: 'wybieganie', 'Długi': 'wybieganie', 'Interwały': 'interwaly', Tempo: 'tempo',
    Progresja: 'tempo', Regeneracja: 'regeneracja', Start: 'start', 'Wyścig': 'start', Spacer: 'spacer', Marsz: 'spacer', 'Nordic walking': 'spacer', Rower: 'rower',
    'Siłownia': 'silownia', 'Wzmacniający': 'silownia', 'Pływanie': 'plywanie', 'Zastępczy': 'inne', Joga: 'inne', Odpoczynek: 'inne', Ergometr: 'inne', Trening: 'inne', '': 'inne' };
  for (const [t, r] of Object.entries(oczek)) assert.equal(B.rodzajIlu(t), r, t);
  for (const x of [null, undefined, '__proto__', 'constructor', '<img src=x>', 42]) assert.equal(B.rodzajIlu(x), 'inne', String(x));
  for (const t of s.w.RUN_TYPES) assert.ok(BIEGOWE.includes(B.rodzajIlu(t)), 'typ biegowy ' + t + ' ma ilustrację biegu, nie „inne”');
  assert.equal(B.rodzajIlu('Coś biegowego', true), 'bieg', 'wpis na pewno biegowy (kafel Społeczność): bez isRunType też bieg');
  assert.equal(B.rodzajIlu('Interwały', true), 'interwaly');
  delete s.w.isRunType; assert.equal(B.rodzajIlu('Spokojny'), 'inne', 'bez isRunType (stary klient) bez wyjątku'); assert.equal(B.rodzajIlu('Spokojny', true), 'bieg');
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(kod, /RUN_TYPES|'spokojny'|"spokojny"|"bieg spokojny"/, 'bez kopii listy typów (blizna-376)');
});

test('(3) wariant z id: stały, 0–2 (bieg 0–3), wszystkie w użyciu; adres zawsze z zestawu', () => {
  const B = strona().B;
  assert.equal(B.wariantZId('abc'), B.wariantZId('abc'));
  const ile = [0, 0, 0]; for (let i = 0; i < 600; i++) ile[B.wariantZId('00000000-0000-4000-8000-' + String(i).padStart(12, '0'))]++;
  for (const n of ile) assert.ok(n > 120, 'rozkład wariantów: ' + ile.join('/'));
  for (const x of [null, undefined, '', 0]) assert.ok([0, 1, 2].includes(B.wariantZId(x)), String(x));
  assert.deepEqual(ilu(B.ilustracjaRodzaju('Tempo', 2, 44)), ['tempo-3']);
  for (const v of [-1, 3, 7, NaN, 'x', null, undefined, 1.9]) assert.match(B.ilustracjaRodzaju('Tempo', v, 44), /tempo-[123]-96\.webp/, 'wariant spoza zakresu → pierwszy: ' + v);
  assert.match(B.ilustracjaRodzaju('Tempo', 5, 44), /tempo-1-96/);
  assert.doesNotMatch(B.ilustracjaRodzaju('"><img src=x onerror=1>', 0, 44), /onerror/, 'typ od ludzi nigdy nie trafia do adresu');
  const ile4 = [0, 0, 0, 0]; for (let i = 0; i < 800; i++) ile4[B.wariantZId('00000000-0000-4000-8000-' + String(i).padStart(12, '0'), 4)]++;
  for (const n of ile4) assert.ok(n > 140, 'rozkład czterech wariantów biegu: ' + ile4.join('/'));
  assert.deepEqual(ilu(B.ilustracjaRodzaju('Spokojny', 3, 44)), ['bieg-4'], 'czwarty wariant tylko dla biegu');
  assert.deepEqual(ilu(B.ilustracjaRodzaju('Tempo', 3, 44)), ['tempo-1'], 'inny rodzaj nie ma czwartego: pierwszy');
  for (const v of [-1, 4, 9, NaN]) assert.deepEqual(ilu(B.ilustracjaRodzaju('Spokojny', v, 44)), ['bieg-1'], 'bieg spoza zakresu → pierwszy: ' + v);
  assert.equal(B.wariantWpisu({ id: 'abc', training_type: 'Spokojny' }), B.wariantZId('abc', 4));
  assert.equal(B.wariantWpisu({ id: 'abc', training_type: 'Tempo' }), B.wariantZId('abc', 3));
  assert.equal(B.wariantWpisu({ id: 'abc', training_type: 'Coś', bieg: true }), B.wariantZId('abc', 4), 'wpis z kafla Społeczność (zawsze bieg)');
  for (const x of [null, undefined, {}]) assert.ok([0, 1, 2].includes(B.wariantWpisu(x)), 'pusty wpis bez wyjątku');
});

test('(4) dwa sąsiednie wpisy tego samego rodzaju nigdy z tym samym obrazkiem; inny rodzaj nie zmienia wariantu bez potrzeby', () => {
  const B = strona().B, TYPY = ['Spokojny', 'Spokojny', 'Spokojny', 'Wybieganie', 'Interwały', 'Spacer', 'Zastępczy'];
  let los = 7; const bieg = new Set(); const rnd = (n) => { los = (los * 1103515245 + 12345) % 2147483648; return los % n; };
  for (let proba = 0; proba < 3000; proba++) {
    const l = Array.from({ length: 2 + rnd(7) }, () => ({ id: 'x' + rnd(50), training_type: TYPY[rnd(TYPY.length)] })), v = B.wariantyWpisow(l);
    assert.equal(v.length, l.length);
    for (let i = 0; i < l.length; i++) {
      assert.ok(v[i] >= 0 && v[i] < B.ileWariantow(B.rodzajIlu(l[i].training_type)), 'wariant w zakresie rodzaju');
      if (B.rodzajIlu(l[i].training_type) === 'bieg') bieg.add(v[i]);
      if (i && B.rodzajIlu(l[i].training_type) === B.rodzajIlu(l[i - 1].training_type)) assert.notEqual(v[i], v[i - 1], JSON.stringify(l));
      else assert.equal(v[i], B.wariantWpisu(l[i]), 'pierwszy wpis i wpis po innym rodzaju: wariant z id');
    }
  }
  assert.deepEqual([...bieg].sort(), [0, 1, 2, 3], 'bieg używa wszystkich czterech scen');
  const same = ID4[0].slice(0, 6).map((id) => ({ id, training_type: 'Spokojny' }));
  assert.deepEqual(Array.from(B.wariantyWpisow(same)), [0, 1, 0, 1, 0, 1], 'sześć „Spokojnych” o tym samym wariancie z id: na przemian');
  const czwarte = ID4[3].slice(0, 4).map((id) => ({ id, training_type: 'Spokojny' }));
  assert.deepEqual(Array.from(B.wariantyWpisow(czwarte)), [3, 0, 3, 0], 'po czwartej scenie biegu następna to pierwsza (modulo 4, nie 3)');
  assert.deepEqual(Array.from(B.wariantyWpisow([])), []); assert.deepEqual(Array.from(B.wariantyWpisow(null)), []);
});

test('(5) „Ostatni trening” + lista: sąsiedzi bez powtórek także na styku kafli; wiersz listy jak na tablicy', async () => {
  const ids = ID4[1].slice(0, 6), wpisy = ids.map((id, i) => wpis(id, 20 + i * 24, { feel: 'good', training_type: 'Spokojny', distance_km: i === 3 ? null : 8.21 }));
  const s = strona({ wpisy }); s.B.start(); await s.doKonca();
  const o = s.kafel('ostatni').innerHTML, l = s.kafel('lista').innerHTML;
  assert.deepEqual(ilu(o), ['bieg-2'], 'najnowszy: wariant z id');
  assert.deepEqual(ilu(l), ['bieg-3', 'bieg-2', 'bieg-3', 'bieg-2', 'bieg-3'], 'lista liczona razem z kaflem wyżej: pierwszy wiersz ≠ „Ostatni trening”');
  const w = [...l.matchAll(/<li class="dn-wiersz dn-wiersz-link"><a class="dn-w-a" href="kalendarz\.html\?role=athlete&amp;openDay=\d{4}-\d{2}-\d{2}" data-dn="wiersz" data-log="[^"]+" aria-label="[^"]+">([\s\S]*?)<\/a><\/li>/g)].map((m) => m[1]);   // od blizna-439 cały wiersz to link do ekranu dnia
  assert.equal(w.length, 5);
  assert.match(w[0], /^<img class="dn-ilu" [^>]*><span class="dn-w-co">Spokojny<small>[a-zś]{2,3} \d{1,2}\.\d{2} · 55:10 · 5:31 \/km<\/small><\/span><span class="dn-w-ile"><span class="dn-ukryte">dystans <\/span><b>8,2<\/b><span class="dn-w-jedn"> km<\/span><\/span>$/);
  assert.match(w[2], /<\/small><\/span>$/, 'bez km: po prawej nic (czas jest już w małej linii)');
  const css = (sel) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(MODUL) || [])[1] || '';
  assert.match(css('#dzis-nowy img.dn-ilu'), /width:44px;height:44px;border-radius:12px;object-fit:cover;background:var\(--st-karta\)/);
  assert.match(css('#dzis-nowy .dn-wiersz'), /display:flex;align-items:center;gap:12px;min-height:64px/);
  assert.match(css('#dzis-nowy .dn-w-ile b'), /font:400 30px\/\.9 'Bebas Neue'/, 'km dużą liczbą jak na tablicy');
  assert.match(css('#dzis-nowy .dn-w-co'), /flex:1;min-width:0;[^}]*text-overflow:ellipsis;white-space:nowrap/, 'długa nazwa nie rozpycha wiersza przy 360 px');
  const zle = strona().B.listaHtml([{ id: 'z', training_type: '<img src=x onerror=1>', logged_at: new Date().toISOString(), distance_km: 5 }]);
  assert.doesNotMatch(zle, /<img src=x/); assert.match(zle, /inne-[123]-96\.webp/);
});

test('(6) „Trening na dziś” i „Ostatni trening”: ilustracja rodzaju 44 px przy pigułce i przy etykiecie; dzień wolny bez ilustracji', async () => {
  const s = strona(); s.B.start(); await s.doKonca();
  assert.match(s.kafel('trening').innerHTML, /<div class="dn-plan-g"><img class="dn-ilu" src="assets\/ui\/rodzaje\/interwaly-[123]-96\.webp"[^>]*><span class="dn-typ dn-typ-b">Interwały<\/span>/);   // od blizna-439 chip bez ikony (ilustracja rodzaju stoi obok)
  assert.match(s.kafel('ostatni').innerHTML, /^(?:<div class="dn-baner"[^>]*><\/div>|<div class="dn-pas-karty"[^>]*><img [^>]*><\/div>)?<div class="dn-gora"><div class="dn-gora-z"><img class="dn-ilu" src="assets\/ui\/rodzaje\/bieg-[1-4]-96\.webp"[^>]*><div><h2 class="dn-etykieta">Ostatni trening<\/h2>/);
  assert.doesNotMatch(s.B.treningHtml([{ id: 't', type: 'Odpoczynek', description: '' }], ''), /dn-ilu/, 'dzień wolny: ilustracje stanów w paczce 3');
  assert.deepEqual(ilu(s.B.treningHtml([{ id: ID4[3][0], type: 'Spokojny', distance_km: 8, description: '' }], '')), ['bieg-4'], 'plan biegu: wariant z id modulo 4 (czwarta scena też w „Treningu na dziś”)');
  assert.deepEqual(ilu(s.B.ostatniHtml({ id: ID4[3][0], training_type: 'Spokojny', logged_at: new Date().toISOString(), distance_km: 5 })), ['bieg-4'], '„Ostatni trening” bez listy: wariant z id modulo 4');
  assert.doesNotMatch(s.B.ostatniHtml(null), /dn-ilu/, 'pusto: bez ilustracji rodzaju');
  assert.match(MODUL, /#dzis-nowy \.dn-gora-z\{display:flex;align-items:center;gap:12px;min-width:0\}/);
  const usuniete = [], obraz = (sel) => ({ tagName: 'IMG', closest: (x) => (x === sel ? {} : null), parentNode: { removeChild: (el) => usuniete.push(el) } });
  const a = obraz('#dzis-nowy img.dn-ilu'), b = obraz('#dzis-nowy .dn-inne');
  s.korzen._zd.error({ target: a }); s.korzen._zd.error({ target: b });
  assert.deepEqual(usuniete, [a], 'ilustracja rodzaju, która się nie wczytała, znika w każdym kaflu (zostaje tekst); inne obrazki nietknięte');
});

test('(7) a) Społeczność zaraz pod Ulicą; pierwszy ekran nadal bez zapytania o nią (rpc dopiero, gdy kafel jest blisko ekranu)', async () => {
  const s = strona(); s.B.start();
  assert.deepEqual([...s.korzen.innerHTML.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]), ['trening', 'ostatni', 'trasy', 'ulica', 'spol', 'skroty', 'tydzien', 'lista'] /* od blizna-505: Ostatni trening zaraz pod Treningiem na dziś */);
  await s.doKonca();
  assert.equal(s.zapytania.filter((q) => q.nazwa === 'rpc spolecznosc_dzis').length, 0, 'bez obserwatora i przewinięcia: zero zapytań o Społeczność');
});

test('(8) c) bieg bez km w kaflu: ilustracja, bez liczby; d) „N osób biegało” w jednej linii, kiedy i miasta drobno; e) ponad planem „16 km (plan 8)”', () => {
  const B = strona().B, U = (n) => '0000000' + n + '-1111-4222-8333-44444444444' + n, teraz = Date.now();
  const h = B.spolHtml({ osob: 4, km: 21.3, od_polnocy: false, miasta: ['Poznań', 'Gniezno'], biegi: [{ id: U(1), imie: 'Ala', miasto: null, rodzaj: 'Spokojny', km: null, kiedy: new Date(teraz - 3600e3).toISOString() }] }, teraz);
  assert.match(h, /<b>4 osoby biegały<\/b><\/span><small>w ostatniej dobie · Poznań, Gniezno<\/small><\/span><span class="dn-sp-p">/, 'krótki pogrubiony tekst mieści się w jednej linii przy 360 px');
  assert.match(B.spolHtml({ osob: 1, km: 3, od_polnocy: true, miasta: [], biegi: [] }), /<b>1 osoba biegała<\/b><\/span><small>dziś<\/small>/);
  assert.match(h, /<b>Ala<\/b> <span class="dn-sp-rodzaj">Spokojny<\/span><\/span><small>1 h temu<\/small><\/span><img class="dn-ilu" src="assets\/ui\/rodzaje\/bieg-[1-4]-96\.webp"[^>]*><\/button>/, 'bez km: sama ilustracja, bez kreski i pustej liczby');
  assert.match(MODUL, /"#dzis-nowy \.dn-sp-p\{flex:none;min-width:68px;white-space:nowrap;text-align:right\}/, 'prawa strona wiersza ma stałą minimalną szerokość: ilustracje rodzaju w jednej kolumnie do 99,9 km (decyzja Filipa 1.12)');
  const st = strona(); delete st.w.isRunType;
  assert.match(st.B.spolHtml({ osob: 1, km: 5, miasta: [], biegi: [{ id: U(2), imie: 'Ola', miasto: null, rodzaj: 'Spokojny', km: 5, kiedy: new Date(teraz).toISOString() }] }, teraz), /rodzaje\/bieg-[1-4]-96\.webp/, 'w kaflu same biegi: ilustracja biegu także bez isRunType (stary klient w pamięci telefonu)');
  const L = (o) => B.tydzienLinia(Object.assign({ km: 0, planKm: 0, zaplanowane: 3, zrobione: 1, wpisow: 1, dniZRuchem: 1 }, o));
  assert.equal(L({ km: 16, planKm: 8 }), 'Ten tydzień: <b>16</b> km (plan 8) · <b>1</b> z 3 treningów');
  assert.equal(L({ km: 8.04, planKm: 8 }), 'Ten tydzień: <b>8</b> z 8 km · <b>1</b> z 3 treningów', 'po zaokrągleniu równo: zwykłe „z”');
  assert.equal(L({ km: 5, planKm: 8 }), 'Ten tydzień: <b>5</b> z 8 km · <b>1</b> z 3 treningów');
  assert.equal(L({ km: 12, planKm: 0 }), 'Ten tydzień: <b>12</b> km · <b>1</b> z 3 treningów');
});

test('(9) „Jak poszło?” w jednym miejscu: pasek pusty, kafel „Ostatni trening” przeniesiony pod „Trening na dziś”, tylko gdy pytanie czeka', async () => {
  const uklad = (s) => { const r = { ruchy: [] }, t = s.kafel('trening'), o = s.kafel('ostatni');
    r.rodzic = { insertBefore: (a, b) => { r.ruchy.push([a === o ? 'ostatni' : '?', b === s.kafel('ulica') ? 'ulica' : b === o ? 'ostatni' : '?']); t.nextSibling = a; } };
    o.parentNode = r.rodzic; t.nextSibling = s.kafel('ulica'); return r; };
  const czeka = strona({ wpisy: [wpis('l1', 5, { feel: null }), wpis('l2', 30, { feel: 'good' })] }), r = uklad(czeka); czeka.B.start(); await czeka.doKonca();
  assert.match(czeka.kafel('ostatni').innerHTML, /class="dn-jp" data-dn="jp"/);
  assert.deepEqual(r.ruchy, [['ostatni', 'ulica']], 'jeden ruch: przed Ulicę, czyli zaraz pod trening');
  assert.doesNotMatch(czeka.cz('zdarzenie').innerHTML, /dn-jp|data-dn="jp"|Jak poszło/);   // od blizna-449 w pasku stoi akcja (data-dn="do-ulicy"), nigdy „Jak poszło?”
  assert.match(czeka.cz('zdarzenie').innerHTML, /^<button type="button" class="dn-ap" data-dn="do-ulicy"/);
  czeka.B.wczytaj(true); await czeka.doKonca(); assert.equal(r.ruchy.length, 1, 'już stoi pod treningiem: drugi raz nie ruszamy');
  const bez = strona(), rb = uklad(bez); bez.B.start(); await bez.doKonca();
  assert.doesNotMatch(bez.kafel('ostatni').innerHTML, /dn-jp"/); assert.deepEqual(rb.ruchy, [], 'bez pytania kafel stoi na swoim miejscu');
  const bezRodzica = strona({ wpisy: [wpis('l1', 5, { feel: null })] }); bezRodzica.B.start(); await bezRodzica.doKonca();
  assert.match(bezRodzica.kafel('ostatni').innerHTML, /class="dn-jp"/, 'bez rodzica w DOM (atrapa, stara przeglądarka) bez wyjątku');
});

test('(10) bez linku do starego ekranu (od blizna-476, tytuł poprawiony w blizna-485); pod kaflami nic', () => {
  const s = strona(); s.B.start(); const h = s.korzen.innerHTML;
  assert.doesNotMatch(h, /Poprzedni wygląd Dziś/, 'od blizna-476 bez linku do starego ekranu (nowe Dziś dla wszystkich)');
  assert.doesNotMatch(h, /dn-stare|stare Dziś/);
  assert.doesNotMatch(MODUL, /\.dn-stare\{/, 'styl linku usunięty razem z nim');
  assert.ok(h.endsWith('</section></div>'), 'ostatni element ekranu to kafel listy');
});
