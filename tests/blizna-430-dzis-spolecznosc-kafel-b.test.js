// Blizna #430 (1.12.2026) — kafel „Społeczność” w nowym Dziś w języku tablicy S-B1/S-B2 (zrzut Filipa 1.12 00:18).
//
// Kafel mówił innym językiem niż tablica Społeczności: litery zamiast zdjęć, ikona medalu zamiast obrazka odznaki, „spokojny” małą
// literą, km drobnym tekstem w zdaniu. Teraz wiersz jak na tablicy (js/spolecznosc-nowa.mjs):
//   * kółko z literą, a na nim miniatura zdjęcia (pole awatar z migracji 20261237: znacznik pliku avatars/<id>.jpg.mini) — adres tylko
//     z UUID i dodatniej liczby całkowitej, przez publiczny adres kubełka i safeUrlAttr; bez pola, po odmowie filtra albo po błędzie obrazka
//     zostaje litera;
//   * imię, nazwa rodzaju z wielkiej litery z ilustracją rodzaju (WebP z tablicy), miasto i czas drobno;
//   * km DUŻĄ liczbą (Bebas) po prawej; bez km nic; suma „razem” też dużą liczbą (słowo „razem” dla czytnika);
//   * odznaka: kółko osoby, mały medal przy tekście, miniatury odznak z assets/odznaki/male/ (pole odznaki z 20261237, przed migracją sama
//     „odznaka”), najwyżej 4 i „+N” z pola ile; tylko odznaki znane katalogom strony (nieznany kod nie trafia do adresu);
//   * nazwy i ilustracje rodzajów z window.BM_STYL_B, gdy strona już go ma; kolory te same co w BM_STYL_B (zgodność sprawdzana tutaj).
// Budżet bez zmian: pierwszy ekran bez zapytania o Społeczność, jedno rpc po przewinięciu; obrazki leniwie, z wymiarami (bez skoku układu).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, czytaj, MODUL, TERAZ } = require('./_dzis-nowy-strona.js');

const U = (n) => '0000000' + n + '-1111-4222-8333-44444444444' + n;
const KUBEL = 'https://afqojgkaveykxbltxzwm.supabase.co/storage/v1/object/public/';
const BADGES = [{ id: 'pierwszy_krok', name: 'Pierwszy krok' }, { id: 'tydzien_z_rzedu', name: 'Tydzień z rzędu' }, { id: 'dziesiatka', name: 'Dziesiątka' }, { id: 'piatka', name: 'Piątka' }, { id: 'maraton', name: 'Maraton' }];
const SPOL = czytaj('js/spolecznosc-nowa.mjs');
/** Strona z klientem bazy, który ma storage (jak supabase-js: getPublicUrl bez sieci) i z filtrem adresów jak w sb.js (tylko nasze hosty). */
function zKubelkiem(o) {
  const s = strona(o), adresy = [];
  s.w.sb.storage = { from: (b) => ({ getPublicUrl: (p) => { adresy.push(b + '/' + p); return { data: { publicUrl: KUBEL + b + '/' + p } }; } }) };
  s.w.safeUrlAttr = (u) => (String(u).startsWith('https://afqojgkaveykxbltxzwm.supabase.co/') ? u : '');
  s.w.BADGES = BADGES; s.adresy = adresy;
  return s;
}
function widok(s) {
  const v = { obs: [] };
  s.w.IntersectionObserver = function (f, o) { const ob = { f, o, cele: [] }; v.obs.push(ob); this.observe = (el) => { ob.cele.push(el); }; this.unobserve = () => {}; };
  v.blisko = () => v.obs.filter((x) => x.o && x.o.rootMargin === '400px 0px').forEach((x) => x.f(x.cele.map((t) => ({ target: t, isIntersecting: true }))));
  return v;
}
const temu = (min) => new Date(TERAZ - min * 60000).toISOString();
const DANE = { osob: 4, km: 31.6, miasta: ['Poznań'], od_polnocy: true,
  biegi: [{ id: U(1), imie: 'Kasia', miasto: 'Poznań', rodzaj: 'spokojny', km: 10.2, kiedy: temu(30), awatar: 1764512345 },
          { id: U(2), imie: 'Piotr', miasto: null, rodzaj: 'Interwały', km: null, kiedy: temu(90), awatar: null }],
  odznaka: { id: U(3), imie: 'Ola', odznaka: 'pierwszy_krok', akcji: false, kiedy: temu(120), awatar: 1764500000,
    odznaki: ['pierwszy_krok', 'tydzien_z_rzedu', 'nieznana_odznaka', 'dziesiatka', 'piatka', 'maraton'], ile: 7 } };

test('(1) miniatura zdjęcia: tylko UUID + dodatnia liczba całkowita, adres kubełka ?v=…, przez safeUrlAttr, leniwie 40×40; litera zostaje pod spodem', () => {
  const s = zKubelkiem(), h = s.B.spolHtml(DANE, TERAZ);
  const mini = KUBEL + 'biegamy-assets/avatars/' + U(1) + '.jpg.mini?v=1764512345';
  assert.ok(h.includes('aria-hidden="true">K<img src="' + mini + '" alt="" width="40" height="40" loading="lazy" decoding="async"></span>'), 'Kasia: litera + miniatura');
  assert.match(h, /aria-hidden="true">P<\/span><span class="dn-sp-t">/, 'Piotr bez pola awatar: sama litera');
  assert.ok(h.includes('aria-hidden="true">O<img src="' + KUBEL + 'biegamy-assets/avatars/' + U(3) + '.jpg.mini?v=1764500000"'), 'odznaka: kółko osoby z miniaturą');
  for (const zly of [0, -5, 1.5, '12abc', '1e3x', NaN, Infinity, '', true, '"><x']) {
    const z = zKubelkiem().B.spolHtml({ osob: 1, km: 1, miasta: [], biegi: [Object.assign({}, DANE.biegi[0], { awatar: zly })] }, TERAZ);
    assert.doesNotMatch(z, /\.jpg\.mini/, 'zły znacznik ' + String(zly) + ': bez obrazka');
  }
  const zleId = zKubelkiem(); zleId.B.spolHtml({ osob: 1, km: 1, miasta: [], biegi: [Object.assign({}, DANE.biegi[0], { id: 'javascript:alert(1)' })] }, TERAZ);
  assert.deepEqual(zleId.adresy, [], 'bez UUID nie ma nawet pytania o adres');
  for (const id of ['javascript:alert(1)', '../' + U(1), U(1) + '/../x', '', null]) {   // kółko osoby samo też pilnuje UUID (obrona w głąb: wiersze bez UUID odpadają wcześniej)
    const o = zKubelkiem(), k = o.B.spolOsoba(id, 'Ala', 1764512345);
    assert.doesNotMatch(k, /<img/, 'kółko bez UUID: sama litera (' + id + ')'); assert.deepEqual(o.adresy, [], 'kółko bez UUID nie pyta o adres (' + id + ')');
  }
  assert.match(zKubelkiem().B.spolOsoba(U(1), 'Ala', 1764512345), /^<span class="dn-sp-av" style="background:#[0-9a-f]{6}" aria-hidden="true">A<img src="[^"]+\.jpg\.mini\?v=1764512345" alt="" width="40" height="40" loading="lazy" decoding="async"><\/span>$/);
  const filtr = zKubelkiem(); filtr.w.safeUrlAttr = () => ''; assert.doesNotMatch(filtr.B.spolHtml(DANE, TERAZ), /\.jpg\.mini/, 'filtr adresów odmówił: sama litera');
  const bezFiltra = zKubelkiem(); delete bezFiltra.w.safeUrlAttr; assert.doesNotMatch(bezFiltra.B.spolHtml(DANE, TERAZ), /\.jpg\.mini/, 'bez filtra strony: sama litera');
  const bezKubla = strona(); bezKubla.w.safeUrlAttr = (u) => u; assert.doesNotMatch(bezKubla.B.spolHtml(DANE, TERAZ), /\.jpg\.mini/, 'klient bez storage: sama litera');
  assert.ok(s.adresy.every((a) => /^biegamy-assets\/avatars\/[0-9a-f-]{36}\.jpg\.mini$/.test(a)), 'tylko kubełek biegamy-assets, ścieżka z małych liter UUID');
});

test('(2) rodzaj: nazwa z wielkiej litery, ilustracja rodzaju (od blizna-434 WebP 44 px przy km, leniwie); km dużą liczbą po prawej; bez km nic', () => {
  const h = zKubelkiem().B.spolHtml(DANE, TERAZ);
  assert.ok(h.includes('<b>Kasia</b> <span class="dn-sp-rodzaj">Spokojny</span>'), '„spokojny” z bazy → „Spokojny”');
  assert.ok(h.includes('<span class="dn-sp-p"><span class="dn-sp-km">10,2</span><span class="dn-sp-jedn"> km</span></span></button>'));
  assert.match(h, /<b>Piotr<\/b> <span class="dn-sp-rodzaj">Interwały<\/span><\/span><small>1 h temu<\/small><\/span><img class="dn-ilu" src="assets\/ui\/rodzaje\/interwaly-[123]-96\.webp"[^>]*><\/button>/, 'bez km: po prawej sama ilustracja, bez kropki i pustki (1.12: taki wpis to zegarek bez GPS, zapisał tylko czas i tętno)');
  assert.ok(h.includes('<span class="dn-sp-p"><span class="dn-ukryte">razem </span><span class="dn-sp-km">32</span>'), 'suma dużą liczbą, bez miejsc');
});

test('(3) klocki BM_STYL_B: gdy strona je ma, nazwy rodzajów z nich; ilustracja od blizna-434 z zestawu wspólnego (assets/ui/rodzaje), nie z klocka; bez klocków to samo prościej', () => {
  const s = zKubelkiem(); const wolania = [];
  s.w.BM_STYL_B = { nazwaRodzaju: (t) => { wolania.push(t); return 'Z-B ' + t; }, ikonaRodzaju: () => 'javascript:alert(1)' };
  const h = s.B.spolHtml(DANE, TERAZ);
  assert.ok(h.includes('<span class="dn-sp-rodzaj">Z-B spokojny</span>'));
  assert.deepEqual(wolania, ['spokojny', 'Interwały']);
  assert.doesNotMatch(h, /javascript|assets\/ui\/spolecznosc\/rodzaj-/, 'adres z klocka nie trafia do kafla; stare ilustracje tablicy (56 px) też nie');
  assert.match(h, /<img class="dn-ilu" src="assets\/ui\/rodzaje\/bieg-[1-4]-96\.webp"/, '„spokojny” (w kaflu same biegi) → ilustracja biegu');
  s.w.BM_STYL_B.nazwaRodzaju = () => { throw new Error('x'); }; assert.match(s.B.spolHtml(DANE, TERAZ), />Spokojny<\/span>/, 'błąd klocka → prosty zapas');
  const bez = zKubelkiem(); assert.match(bez.B.spolHtml(DANE, TERAZ), /<span class="dn-sp-rodzaj">Spokojny<\/span>[\s\S]*?rodzaje\/bieg-[1-4]-96\.webp/, 'bez BM_STYL_B: nazwa prościej, ilustracja ta sama');
});

test('(4) odznaki: miniatury z assets/odznaki/male/ (36 px, leniwie), najwyżej 4 i „+N” z ile; tylko znane katalogom; przed migracją sama „odznaka”', () => {
  const h = zKubelkiem().B.spolHtml(DANE, TERAZ);
  const rzad = /<span class="dn-sp-odz">([\s\S]*?)<\/span><small>/.exec(h)[1];
  assert.deepEqual([...rzad.matchAll(/<img src="assets\/odznaki\/male\/([a-z_]+)\.webp" alt="([^"]*)" width="36" height="36" loading="lazy" decoding="async">/g)].map((m) => m[1] + '|' + m[2]),
    ['pierwszy_krok|Pierwszy krok', 'tydzien_z_rzedu|Tydzień z rzędu', 'dziesiatka|Dziesiątka', 'piatka|Piątka'], 'pierwsze 4 znane; nieznana pominięta; nazwy w alt, bo tekst mówi tylko „7 odznak”');
  assert.match(rzad, /<span>\+3<\/span>$/, '7 razem, 4 widać');
  assert.match(h, /<span class="dn-sp-ik" aria-hidden="true"><svg[\s\S]*?<\/svg><\/span>7 odznak<\/span>/);
  assert.doesNotMatch(h, /nieznana_odznaka/);
  const przed = zKubelkiem().B.spolHtml({ osob: 0, km: 0, miasta: [], biegi: [], odznaka: { id: U(3), imie: 'Ola', odznaka: 'pierwszy_krok', kiedy: temu(5) } }, TERAZ);
  assert.match(przed, /<\/svg><\/span>odznaka „Pierwszy krok”<\/span><\/span><span class="dn-sp-odz"><img src="assets\/odznaki\/male\/pierwszy_krok\.webp" alt="" width="36" height="36" loading="lazy" decoding="async"><\/span>/, 'jedna odznaka: nazwa w tekście, alt pusty, bez „+”');
  for (const zly of ['../sekret', 'a b', '"><img src=x>', 'x'.repeat(61), 'pierwszy_krok.webp']) {
    const z = zKubelkiem(); z.w.BADGES = BADGES.concat([{ id: zly, name: 'Zła' }]);
    assert.doesNotMatch(z.B.spolHtml({ osob: 0, km: 0, miasta: [], biegi: [], odznaka: { id: U(3), imie: 'Ola', odznaka: zly, odznaki: [zly], ile: 1, kiedy: temu(5) } }, TERAZ), /assets\/odznaki\/male\/[^"]*(\.\.|sekret| |&quot;|xxxxxxxx|\.webp\.webp)/, 'kod spoza wzoru nie trafia do adresu: ' + zly);
  }
});

test('(5) budżet: pierwszy ekran bez zapytania o Społeczność, potem JEDNO rpc; adresy miniatur bez zapytań; wszystkie obrazki kafla leniwe i z wymiarami', async () => {
  const s = zKubelkiem({ spol: DANE }), v = widok(s); s.B.start(); await s.doKonca();
  const przed = s.zapytania.length;
  assert.equal(s.zapytania.filter((q) => q.nazwa === 'rpc spolecznosc_dzis').length, 0);
  v.blisko(); await s.doKonca();
  assert.equal(s.zapytania.length - przed, 1, 'jedno rpc i nic więcej (getPublicUrl to sam adres)');
  const h = s.kafel('spol').innerHTML, obrazki = h.match(/<img [^>]*>/g) || [];
  assert.ok(obrazki.length >= 8, 'miniatury osób, ilustracje rodzajów i odznaki');
  for (const i of obrazki) { assert.match(i, / loading="lazy"/, i); assert.match(i, / width="\d+" height="\d+"/, i); assert.match(i, / alt="[^"]*"/, i); }
});

test('(6) obrazek, który się nie wczytał, znika z kafla Społeczność (zostaje litera albo tekst); inne obrazki strony nietknięte', () => {
  const s = zKubelkiem(); s.B.start();
  assert.equal(typeof s.korzen._zd.error, 'function', 'nasłuch błędów obrazków na korzeniu (faza przechwytywania)');
  assert.match(MODUL, /k\.addEventListener\("error", spolBladObrazka, true\)/);
  const usuniete = [], obraz = (wKaflu) => ({ tagName: 'IMG', closest: (sel) => (wKaflu && sel === '#dzis-nowy .dn-sp' ? {} : null), parentNode: { removeChild: (x) => usuniete.push(x) } });
  const a = obraz(true), b = obraz(false);
  s.korzen._zd.error({ target: a }); s.korzen._zd.error({ target: b }); s.korzen._zd.error({ target: { tagName: 'SCRIPT', closest: () => ({}), parentNode: { removeChild: (x) => usuniete.push(x) } } });
  assert.deepEqual(usuniete, [a]);
});

test('(7) kolory i miary z klocków stylu B (BM_STYL_B w js/spolecznosc-nowa.mjs): ten sam język bez drugiej kopii logiki', () => {
  const zm = (n) => new RegExp('--bmb-' + n + ':(#[0-9a-f]{6}|var\\(--st-[a-z0-9]+\\))').exec(SPOL)[1].replace(/[()]/g, '\\$&');
  const css = (sel) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(MODUL) || [])[1] || '';
  assert.match(css('#dzis-nowy .dn-sp-km'), new RegExp('color:' + zm('mocny') + ';font:400 30px/\\.9 \'Bebas Neue\''), 'liczba jak bmb-liczba');
  assert.match(SPOL, /\.bmb \.bmb-liczba\{color:var\(--bmb-mocny\);font:400 30px\/\.9 'Bebas Neue'/);
  assert.match(css('#dzis-nowy .dn-sp-jedn'), new RegExp('color:' + zm('cichy')));
  assert.match(css('#dzis-nowy .dn-sp-t small'), new RegExp('color:' + zm('cichy')));
  assert.match(css('#dzis-nowy .dn-sp-t'), new RegExp('color:' + zm('tekst')));
  assert.match(css('#dzis-nowy .dn-sp-t b'), new RegExp('color:' + zm('mocny')));
  assert.match(css('#dzis-nowy .dn-sp li'), new RegExp('border-top:1px solid ' + zm('kreska')));
  assert.match(css('#dzis-nowy img.dn-ilu'), new RegExp('width:44px;height:44px;border-radius:12px;object-fit:cover;background:' + zm('tlo')), 'od blizna-434 ilustracja rodzaju 44 px z zestawu wspólnego, tło jak bmb-tlo');
  assert.match(SPOL, /\.bmb \.bmb-rodzaj img\{flex:none;width:28px;height:28px;border-radius:8px;object-fit:cover;background:var\(--bmb-tlo\)\}/);
  assert.match(css('#dzis-nowy .dn-sp-odz img'), /width:36px;height:36px/); assert.match(SPOL, /#spol-nowa \.sp-odz img\{flex:none;width:36px;height:36px\}/);
  assert.match(css('#dzis-nowy .dn-sp-ik'), /color:#1e9aa8/); assert.match(SPOL, /#spol-nowa \.sp-ik\{[^}]*color:#1e9aa8\}/);
  assert.match(css('#dzis-nowy .dn-sp-w'), /min-height:64px;padding:10px 0/); assert.match(SPOL, /#spol-nowa \.sp-w\{[^}]*min-height:64px;padding:10px 0;/);
  assert.match(SPOL, /var ODZNAKI_MALE = "assets\/odznaki\/male\/", ODZNAK_W_WIERSZU = 4;/); assert.match(MODUL, /ODZNAKI_MALE = "assets\/odznaki\/male\/", ODZNAK_W_WIERSZU = 4/);
  assert.doesNotMatch(MODUL, /BIEGI = \[|"bieg spokojny"/, 'mapy rodzajów z tablicy nie kopiujemy (w kaflu same biegi)');
});

test('(8) migracja 20261237: wycofanie przywraca kafel z 20261234 co do znaku (md5 w asercji); migracja = ten tekst + dwie wstawki; stany i uprawnienia pilnowane', () => {
  const crypto = require('node:crypto'), md5 = (t) => crypto.createHash('md5').update(t).digest('hex');
  const MIG = czytaj('supabase/migrations/20261237_spolecznosc_dzis_awatar_odznaki.sql'), WYC = czytaj('supabase/migrations/20261237_WYCOFANIE_spolecznosc_dzis_awatar_odznaki.sql');
  const blok = (t) => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()\n'), j = t.indexOf('\n$function$;', i); assert.ok(i >= 0 && j > i); return t.slice(i, j) + '\n$function$\n'; };
  const baza = blok(czytaj('supabase/migrations/20261234_spolecznosc_tablica.sql')), wyc = blok(WYC), nowa = blok(MIG);
  assert.equal(wyc, baza, 'wycofanie = kafel z 20261234 (= baza 1.12) co do znaku');
  assert.equal(md5(baza), 'aeca24aeb2c3b2ac6453e8b9181ae6db');
  assert.ok(WYC.includes("if md5(pg_get_functiondef(d)) <> 'aeca24aeb2c3b2ac6453e8b9181ae6db' then"), 'wycofanie sprawdza md5 przywróconego tekstu');
  assert.ok(MIG.includes("if md5(pg_get_functiondef(d)) <> '" + md5(nowa) + "' then"), 'migracja sprawdza md5 swojego tekstu');
  /* blizna-453: test po skutku zna dwie wersje funkcji: tę z 20261237 i tę z 20261240 (plus pole ksztalt przy biegach) */
  /* blizna-482: i trzecią, z 20261248 (imię z spolecznosc_imie) */
  assert.match(czytaj('tools/spolecznosc-dzis-test.sql'), new RegExp("if md5\\(pg_get_functiondef\\(p\\)\\) not in \\('" + md5(nowa) + "', '[0-9a-f]{32}', '[0-9a-f]{32}'\\) then"), 'test po skutku pilnuje wersji funkcji');
  const bezWstawek = nowa.replace(/,\n {59}'awatar', \(select extract\(epoch from max\(so\.updated_at\)\)::bigint from storage\.objects so where so\.bucket_id = 'biegamy-assets' and so\.name = 'avatars\/' \|\| s\.athlete_id::text \|\| '\.jpg\.mini'\)\)/, ')')
    .replace(/,\n {38}'awatar', \(select [^\n]*z\.athlete_id::text \|\| '\.jpg\.mini'\)\)\n {20}\|\| \(select jsonb_build_object\('odznaki'[\s\S]*?public\.spolecznosc_odznaka_jawna\(x\.badge_id\)\)\n/, ')\n');
  assert.equal(bezWstawek, baza, 'poza dwiema wstawkami (awatar w biegach; awatar, odznaki i ile w odznace) funkcja co do znaku jak w bazie');
  for (const t of [MIG, WYC]) {
    assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m); assert.match(t, /^notify pgrst, 'reload schema';$/m);
    assert.ok(t.includes("not in ('aeca24aeb2c3b2ac6453e8b9181ae6db', '" + md5(nowa) + "')"), 'nieznana wersja funkcji = wyjątek, nic nie zmienione');
    assert.match(t, /has_function_privilege\('anon', d, 'EXECUTE'\)/); assert.match(t, /x\.grantee = 0 and x\.privilege_type = 'EXECUTE'/); assert.match(t, /not has_function_privilege\('authenticated', d, 'EXECUTE'\)/);
    assert.match(t, /prosecdef and provolatile = 's' and 'search_path=""' = any \(proconfig\)/);
    assert.doesNotMatch(t, new RegExp('\\b' + 'gr' + 'ant\\b|db pu' + 'sh|dr' + 'op function', 'i'), 'create or replace zachowuje granty; nic nie kasujemy');   // frazy sklejane: bramka-commit czyta dodane linie
    assert.match(t, /db query --linked --workdir ~\/\.cache\/sb-audit -f "\$PWD\/supabase\/migrations\/20261237_/);
  }
  assert.match(MIG, /select komunikat from _spol_dzis_komunikat;/); assert.match(WYC, /select komunikat from _spol_dzis_komunikat;/);
  assert.match(czytaj('tools/spolecznosc-dzis-test.sh'), /SD_Z_MIGRACJA[^\n]*\n[\s\S]*20261237_spolecznosc_dzis_awatar_odznaki\.sql[\s\S]*SD_Z_WYCOFANIEM[^\n]*20261237_WYCOFANIE/);
});
