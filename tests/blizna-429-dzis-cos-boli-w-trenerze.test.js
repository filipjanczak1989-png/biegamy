// Blizna #429 (1.12.2026) — nowe Dziś: „Coś boli” stało pod „Napisz do trenera”, tuż nad kaflem akcji dla chorego dziecka (Ulica).
//
// Zrzut Filipa: na dole kafla „Trening na dziś” cichy rząd „Coś boli · Napisz do trenera” (albo samo „Coś boli” pod dużym
// „Napisz do trenera”), a zaraz pod nim kafel Ulicy o chorym dziecku. „Wygląda słabo.”
// Decyzja Filipa 1.12: „Napisz do trenera” otwiera mały wybór w stylu nowego Dziś: „Wiadomość do trenera” (dotychczasowe działanie:
// sekcja wiadomości, wątek trenera) i „Coś boli — zgłoś dolegliwość” (dotychczasowe „Coś boli”, w środku bez zmian: klik starego
// #today-bol-btn). Pod dużym przyciskiem zostaje tylko „Dodaj trening”.
// Konto BEZ trenera nie ma „Napisz do trenera”, a „Coś boli” nie może zniknąć (jedyne wejście do zgłoszenia bólu w aplikacji):
// stoi w nagłówku kafla, obok „Plan ›”, czyli na górze kafla, nie nad Ulicą.
// Dostępność: wybór to zwykły przycisk z aria-expanded/aria-controls (wzorzec disclosure); pozycje są zaraz za przyciskiem (Tab),
// Escape zamyka i wraca na przycisk; cele ≥ 44 px. Gdy zgłoszenia nie da się zrobić (aktywne zgłoszenie, stary kod jeszcze nie
// ustalił stanu), przycisk nie udaje rozwijanego i od razu otwiera wiadomości.
// Pilnuje każdego stanu kafla: plan od trenera, brak planu, konto bez trenera (plan, brak planu, „Dziś wolne”), plan zrobiony,
// reguła planu nieznana, aktywne zgłoszenie, akcja zamknięta, konto próby, wejście bez sieci (kafel z telefonu).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, PROFIL, TRENING, TERAZ, MODUL } = require('./_dzis-nowy-strona.js');

const BEZ_TRENERA = Object.assign({}, PROFIL, { coach_id: null });
const PLAN_BEZ_TRENERA = TRENING.map((t) => Object.assign({}, t, { plan_source: 'generator', coach_id: null }));
const ZROBIONY = TRENING.map((t) => Object.assign({}, t, { status: 'done' }));
const LICZNIK = { wystartowala: true, km: 3607, cel_km: 12500, nazwa: 'Ulica próbna' };
const H = 3600e3;

/** Stara karta bólu jak po _odswiezBol(): pudełko z przyciskami o stałych id; „Napisz do trenera” (#today-bol-czat) tylko u konta z trenerem. */
function zKarta(o, { czat = true, bol = null } = {}) {
  const s = strona(o), klik = [];
  s.el['today-bol'] = { innerHTML: bol ? '<button id="today-bol-koniec">Już nie boli</button>' : '<button id="today-bol-btn">Coś boli</button>' };
  if (bol) { s.el['today-bol-koniec'] = { click() { klik.push('today-bol-koniec'); } }; s.w._aktywnaKontuzja = bol; }
  else { s.el['today-bol-btn'] = { click() { klik.push('today-bol-btn'); } }; s.w._aktywnaKontuzja = null; if (czat) s.el['today-bol-czat'] = { click() { klik.push('today-bol-czat'); } }; }
  s.klik = klik;
  return s;
}
async function wejdz(o, k) { const s = zKarta(o, k); s.B.start(); await s.doKonca(); return s; }
const pas = (s) => s.cz('dzialania').innerHTML, gora = (s) => s.cz('bol-gora').innerHTML, kafel = (s) => s.kafel('trening').innerHTML;
const ile = (h, t) => h.split(t).length - 1;
/** „Coś boli” widoczne na dole kafla (nad Ulicą): w pasie działań poza zamkniętym wyborem. */
const cosBoliNaDole = (s) => /Coś boli/.test(pas(s).replace(/<div class="dn-wybor"[^>]*>[\s\S]*?<\/div>/g, ''));
const wybor = (h) => /<div class="dn-wybor" id="dn-tr-wybor" data-dn="tr-wybor" hidden><button type="button" data-dn="napisz">Wiadomość do trenera<\/button><button type="button" data-dn="stary" data-stary="today-bol-btn">Coś boli — zgłoś dolegliwość<\/button><\/div>/.test(h);

test('(1) z trenerem, plan od trenera: dolny rząd = sam cichy „Napisz do trenera” z wyborem; „Coś boli” tylko w wyborze', async () => {
  const s = await wejdz({});
  assert.match(kafel(s), /<span class="dn-kto-obok"> · od trenera<\/span>/);
  assert.match(pas(s), /^<div class="dn-ciche"><button type="button" class="dn-cichy dn-tr-wybor" data-dn="trener-wybor" aria-controls="dn-tr-wybor">Napisz do trenera<svg [^>]*>[\s\S]*?<\/svg><\/button><div class="dn-wybor"/);
  assert.ok(wybor(pas(s)), 'wybór zaraz za przyciskiem, zamknięty, dwie pozycje');
  assert.equal(s.cz('trener-wybor').getAttribute('aria-expanded'), 'false'); assert.equal(s.cz('tr-wybor').hidden, true);
  assert.equal(gora(s), '', 'nagłówek bez „Coś boli”'); assert.equal(cosBoliNaDole(s), false);
  assert.equal(ile(kafel(s) + pas(s), 'Napisz do trenera'), 1);
});

test('(2) z trenerem, dziś bez planu: duży „Napisz do trenera” z wyborem, pod nim tylko „Dodaj trening”; dolny rząd pusty', async () => {
  const s = await wejdz({ trening: [], wiadomosc: [] });
  const h = kafel(s);
  assert.match(h, /Trener jeszcze nie wysłał planu na dziś\.<\/p><\/div><\/div><button type="button" class="dn-glowny dn-tr-wybor" data-dn="trener-wybor" aria-controls="dn-tr-wybor">Napisz do trenera<svg [^>]*>[\s\S]*?<\/svg><\/button><div class="dn-wybor"[\s\S]*?<\/div><button type="button" class="dn-cichy dn-pod" data-dn="zaloguj">Dodaj trening<\/button><div class="dn-dzialania"/);
  assert.ok(wybor(h)); assert.equal(pas(s), ''); assert.equal(gora(s), '');
  assert.equal(s.cz('trener-wybor').getAttribute('aria-expanded'), 'false');
  assert.equal(ile(h + pas(s), 'Napisz do trenera'), 1); assert.equal(cosBoliNaDole(s), false);
});

test('(3) z trenerem, plan zrobiony („Dodaj trening”) i reguła planu nieznana: cichy „Napisz do trenera” z wyborem, nic o bólu na dole', async () => {
  const z = await wejdz({ trening: ZROBIONY });
  assert.match(kafel(z), /<span class="dn-zrobione">zrobione<\/span>[\s\S]*<button type="button" class="dn-drugi" data-dn="zaloguj">Dodaj trening<\/button>/);
  assert.ok(wybor(pas(z))); assert.equal(cosBoliNaDole(z), false); assert.equal(gora(z), '');
  const n = await wejdz({ trening: [], wiadomosc: [], bezReguly: true });
  assert.doesNotMatch(kafel(n), /data-dn="trener-wybor"/, 'bez reguły nie ma dużego przycisku');
  assert.ok(wybor(pas(n)), 'jedyna droga do trenera zostaje, z wyborem'); assert.equal(cosBoliNaDole(n), false); assert.equal(gora(n), '');
});

test('(4) konto bez trenera (plan z generatora, dziś bez planu, „Dziś wolne”): „Coś boli” w nagłówku obok „Plan ›”, dolny rząd pusty, zero „Napisz do trenera”', async () => {
  const stany = [await wejdz({ profil: BEZ_TRENERA, trening: PLAN_BEZ_TRENERA, wiadomosc: [] }, { czat: false }),
    await wejdz({ profil: BEZ_TRENERA, trening: [], wiadomosc: [] }, { czat: false })];
  const wolne = zKarta({ profil: BEZ_TRENERA, trening: [], wiadomosc: [] }, { czat: false }); wolne.w._maPlanGeneratora = true; wolne.B.start(); await wolne.doKonca(); stany.push(wolne);
  assert.match(kafel(stany[1]), /Ułóż plan/); assert.match(kafel(stany[2]), /Dziś wolne/);
  for (const s of stany) {
    assert.match(kafel(s), /^(?:<div class="dn-baner"[^>]*><\/div>|<div class="dn-pas-karty"[^>]*><img [^>]*><\/div>)?<div class="dn-gora"><div><h2 class="dn-etykieta">Trening na dziś(<span class="dn-kto-obok"> · [^<]*<\/span>)?<\/h2><\/div><div class="dn-gora-p"><span class="dn-bol-slot" data-dn="bol-gora"><\/span><a class="dn-link" href="kalendarz\.html\?role=athlete">Plan ›<\/a><\/div><\/div>/, 'miejsce w nagłówku, przed „Plan ›”');
    assert.equal(gora(s), '<button type="button" class="dn-bol-gora" data-dn="stary" data-stary="today-bol-btn">Coś boli</button>');
    assert.equal(pas(s), ''); assert.equal(cosBoliNaDole(s), false);
    assert.equal(ile(kafel(s) + pas(s) + gora(s), 'Napisz do trenera'), 0);
  }
  const s = stany[0]; s.korzen._zd.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'data-dn' ? 'stary' : k === 'data-stary' ? 'today-bol-btn' : null) }) } });
  assert.deepEqual(s.klik, ['today-bol-btn'], '„Coś boli” w nagłówku klika stary przycisk, w środku bez zmian');
});

test('(5) wybór: dotknięcie otwiera i zamyka (aria-expanded), pozycje robią dotychczasowe działania i zamykają wybór; Escape zamyka i wraca na przycisk', async () => {
  const s = await wejdz({ trening: [], wiadomosc: [] });
  const b = s.cz('trener-wybor'), p = s.cz('tr-wybor'); let fokus = 0; b.focus = () => { fokus++; };
  s.dotknij('trener-wybor'); assert.equal(b.getAttribute('aria-expanded'), 'true'); assert.equal(p.hidden, false);
  assert.deepEqual(s.stare, [], 'samo otwarcie niczego nie robi');
  s.dotknij('tr-wybor'); assert.equal(p.hidden, false, 'dotknięcie tła wyboru go nie zamyka');
  s.dotknij('trener-wybor'); assert.equal(b.getAttribute('aria-expanded'), 'false'); assert.equal(p.hidden, true, 'drugie dotknięcie zamyka');
  s.dotknij('trener-wybor'); s.dotknij('napisz');
  assert.equal(p.hidden, true); assert.deepEqual(s.stare, ['showSection msgs']);
  s.czasomierze.filter((c) => c.zywy && c.ms === 400).forEach((c) => c.f());
  assert.deepEqual(s.stare, ['showSection msgs', 'openChatThread coach,,'], '„Wiadomość do trenera”: sekcja wiadomości, potem wątek trenera, jak dotąd');
  s.dotknij('trener-wybor');
  s.korzen._zd.click({ target: { closest: () => ({ getAttribute: (k) => (k === 'data-dn' ? 'stary' : k === 'data-stary' ? 'today-bol-btn' : null) }) } });
  assert.deepEqual(s.klik, ['today-bol-btn'], '„Coś boli — zgłoś dolegliwość” klika stary „Coś boli”'); assert.equal(p.hidden, true);
  s.dotknij('trener-wybor'); assert.equal(p.hidden, false);
  s.korzen._zd.keydown({ key: 'Tab' }); assert.equal(p.hidden, false, 'Tab nie zamyka: prowadzi do pozycji');
  s.korzen._zd.keydown({ key: 'Escape' }); assert.equal(p.hidden, true); assert.equal(b.getAttribute('aria-expanded'), 'false'); assert.equal(fokus, 1, 'Escape wraca na przycisk');
  s.korzen._zd.keydown({ key: 'Escape' }); assert.equal(fokus, 1, 'zamknięty wybór: Escape nic nie robi');
  s.dotknij('trener-wybor'); s.dotknij('konto'); assert.equal(p.hidden, false, 'menu konta to osobna rzecz');
  s.dotknij('dzwonek'); assert.equal(p.hidden, true, 'inne dotknięcie w nowym Dziś zamyka wybór');
});

test('(6) aktywne zgłoszenie: ramka z „Już nie boli” jak dotąd; „Napisz do trenera” bez udawania rozwijanego (bez aria-expanded) i od razu do wiadomości', async () => {
  const bol = { id: 'i-1', poziom: 2, miejsce: 'kolano', created_at: new Date(TERAZ - 864e5).toISOString() };
  const s = await wejdz({ trening: [], wiadomosc: [] }, { bol });
  assert.match(pas(s), /data-stary="today-bol-koniec">Już nie boli</); assert.equal(gora(s), '');
  const b = s.cz('trener-wybor'); assert.equal(b.getAttribute('aria-expanded'), null, 'bez aria-expanded: nie ma czego rozwijać'); assert.equal(s.cz('tr-wybor').hidden, true);
  s.dotknij('trener-wybor'); assert.deepEqual(s.stare, ['showSection msgs'], 'od razu wiadomości'); assert.equal(s.cz('tr-wybor').hidden, true);
  const bezT = await wejdz({ profil: BEZ_TRENERA, trening: [], wiadomosc: [] }, { czat: false, bol });
  assert.equal(gora(bezT), '', 'bez trenera: nagłówek bez „Coś boli”, zgłoszenie widać w ramce'); assert.match(pas(bezT), /Już nie boli/);
  const nieustalony = strona({ trening: [], wiadomosc: [] }); nieustalony.B.start(); await nieustalony.doKonca();
  assert.equal(nieustalony.cz('trener-wybor').getAttribute('aria-expanded'), null, 'stary kod jeszcze nie ustalił stanu: przycisk działa jak dawniej');
});

test('(7) akcja zamknięta, konto próby i wejście bez sieci (kafel z telefonu): ten sam układ, „Coś boli” nigdy na dole kafla nad Ulicą', async () => {
  for (const licznik of [Object.assign({}, LICZNIK, { zamknieta: true, aktywna: false, koniec: '2026-11-20' }), Object.assign({}, LICZNIK, { testowa: true, nazwa: 'Licznik próby' })]) {
    const z = await wejdz({ licznik }); assert.ok(wybor(pas(z))); assert.equal(cosBoliNaDole(z), false);
    const b = await wejdz({ licznik, profil: BEZ_TRENERA, trening: PLAN_BEZ_TRENERA }, { czat: false }); assert.match(gora(b), />Coś boli</); assert.equal(cosBoliNaDole(b), false);
  }
  const pierwsze = strona({ licznik: LICZNIK }); pierwsze.B.start(); await pierwsze.doKonca();
  const off = zKarta({ pamiec: pierwsze.tel.mapa, online: false, awaria: { '*': 'siec' }, teraz: TERAZ + H, licznik: LICZNIK }); off.B.start(); await off.doKonca();
  assert.match(kafel(off), /Rozgrzewka 2 km, potem 4 × 1 km\./, 'trening z telefonu');
  assert.ok(wybor(pas(off)), 'bez sieci wybór działa tak samo (stary kod też rysuje kartę z telefonu)'); assert.equal(cosBoliNaDole(off), false);
});

test('(8) dostępność i styl: cele ≥ 44 px, strzałka tylko przy rozwijanym, bez animacji przy ograniczonym ruchu, wszystko pod #dzis-nowy', () => {
  assert.match(MODUL, /#dzis-nowy \.dn-wybor button\{display:flex;align-items:center;box-sizing:border-box;width:100%;min-height:48px;/);
  assert.match(MODUL, /#dzis-nowy \.dn-bol-gora\{display:inline-flex;align-items:center;min-height:44px;margin:-14px 0;/, '44 px bez rozpychania nagłówka (jak „Plan ›”)');
  assert.match(MODUL, /#dzis-nowy \.dn-cichy\{min-height:44px/); assert.match(MODUL, /#dzis-nowy \.dn-glowny,#dzis-nowy \.dn-drugi\{[^}]*min-height:44px/);   // 48 → 44 od blizna-474
  assert.match(MODUL, /#dzis-nowy \.dn-tr-wybor:not\(\[aria-expanded\]\) \.dn-svg\{display:none\}/);
  assert.match(MODUL, /#dzis-nowy \.dn-tr-wybor\[aria-expanded=true\] \.dn-svg\{transform:rotate\(180deg\)\}/);
  assert.match(MODUL, /@media \(prefers-reduced-motion:reduce\)\{[^"]*#dzis-nowy \.dn-tr-wybor \.dn-svg\{transition:none\}/);
  assert.match(MODUL, /#dzis-nowy \.dn-wybor\[hidden\]\{display:none\}/, '[hidden] wygrywa z własnym display');
  for (const sel of MODUL.match(/[^"{}]*\.dn-(wybor|tr-wybor|bol-gora|bol-slot|gora-p)[^{]*\{/g)) for (const jeden of sel.replace(/\{$/, '').split(',')) assert.match(jeden.trim().replace(/^@media[^{]*\{/, ''), /^#dzis-nowy /, 'selektor poza nowym Dziś: ' + jeden);
  assert.match(MODUL, /rozwin: '<path d="m6 9 6 6 6-6"\/>'/, 'strzałka = Lucide 1.72.0 chevron-down bez zmian');
  assert.match(MODUL, /k\.addEventListener\("keydown", klawisz\)/);
  assert.match(MODUL, /if \(kk && e && e\.target && !\(kk\.contains && kk\.contains\(e\.target\)\)\) \{ menuKonta\(false\); wyborTrenera\(false\); \}/, 'dotknięcie poza nowym Dziś zamyka wybór');
});

test('(9) źródło: jedna droga „Napisz do trenera” (napisz()), #today-bol-czat już nie do klikania, moduł nie pisze do injuries, stary pomocnik cichy() usunięty', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.match(kod, /var STARE_PRZYCISKI = \["today-bol-btn", "today-bol-koniec", "today-bol-nadal", "today-nie-zrobilem"\];/);
  assert.match(kod, /else if \(co === "rada" \|\| co === "napisz"\) napisz\(\);/);
  assert.match(kod, /if \(co === "trener-wybor"\) \{ menuKonta\(false\); if \(jestStary\("today-bol-btn"\)\) wyborTrenera\(czesc\("trener-wybor"\)\.getAttribute\("aria-expanded"\) !== "true"\); else napisz\(\); return; \}/);
  assert.doesNotMatch(kod, /function cichy\(|injuries|BOL\.(zglos|zamknij)/);
  assert.equal((kod.match(/id="dn-tr-wybor"/g) || []).length, 1, 'jedno miejsce z identyfikatorem wyboru');
});

/** Stara ścieżka jak na produkcji (uwaga Filipa 1.12, 01:16): pudełko #today-bol stoi w stronie od początku PUSTE, a _odswiezBol() wypełnia je
    PÓŹNIEJ (po loadCoachMessage i loadTodayTraining), czasem dwa razy, czasem najpierw bez „Napisz do trenera” (trener jeszcze nieznany:
    window._brakTrenera = null). Nowy moduł widzi to przez MutationObserver. */
function zPozna(o) {
  const s = strona(o), klik = [], obs = [];
  s.w.MutationObserver = function (f) { this.observe = (cel, opcje) => obs.push([cel, f, opcje]); };
  s.el['today-bol'] = { innerHTML: '' };
  s.w._aktywnaKontuzja = null;
  s.dorysuj = (czat) => {   // to, co robi stary _odswiezBol() bez zgłoszenia: nowe przyciski o stałych id, potem mutacja pudełka
    for (const id of ['today-bol-btn', 'today-bol-czat', 'today-bol-koniec']) delete s.el[id];
    s.el['today-bol-btn'] = { click() { klik.push('today-bol-btn'); } };
    if (czat) s.el['today-bol-czat'] = { click() { klik.push('today-bol-czat'); } };
    s.el['today-bol'].innerHTML = (czat ? '<button id="today-bol-czat">Napisz do trenera</button>' : '') + '<button id="today-bol-btn">' + (czat ? 'Albo zgłoś tutaj' : 'Coś boli') + '</button>';
    obs.filter(([cel]) => cel === s.el['today-bol']).forEach(([, f]) => f());
  };
  s.klik = klik; s.obs = obs;
  return s;
}
const ileCosBoli = (s) => (pas(s) + kafel(s) + gora(s)).split('Coś boli').length - 1;

test('(10) późne dorysowanie przez starą ścieżkę: „Coś boli” nie wychodzi poza „Napisz do trenera” (z trenerem) ani poza nagłówek (bez trenera); nic przed wypełnieniem pudełka', async () => {
  // z trenerem, plan na dziś: najpierw puste pudełko, potem karta BEZ czatu (stary kod nie zna jeszcze trenera), potem z czatem, potem jeszcze raz
  const s = zPozna({}); s.B.start(); await s.doKonca();
  assert.ok(s.obs.some(([cel, , o]) => cel === s.el['today-bol'] && o.childList && o.subtree), 'nasłuch na stare pudełko od startu');
  assert.equal(pas(s), '', 'puste pudełko: stary kod nie ustalił stanu, w dolnym rzędzie nic');
  assert.equal(gora(s), ''); assert.equal(ileCosBoli(s), 0);
  for (const czat of [false, true, true]) {
    s.dorysuj(czat);
    assert.ok(wybor(pas(s)), 'z trenerem (czat w starej karcie: ' + czat + '): „Coś boli” tylko w wyborze pod „Napisz do trenera”');
    assert.equal(cosBoliNaDole(s), false); assert.equal(gora(s), '', 'nigdy w nagłówku u konta z trenerem');
    assert.equal(ileCosBoli(s), 1, 'jedno „Coś boli” (pozycja wyboru), bez dubli po ponownym dorysowaniu');
    assert.equal(s.cz('trener-wybor').getAttribute('aria-expanded'), 'false', 'po wypełnieniu pudełka wybór działa');
  }
  // z trenerem, dziś bez planu (duży przycisk): późna karta bez czatu nie dokłada nic do dolnego rzędu ani nagłówka
  const b = zPozna({ trening: [], wiadomosc: [] }); b.B.start(); await b.doKonca();
  assert.equal(b.cz('trener-wybor').getAttribute('aria-expanded'), null, 'przed wypełnieniem pudełka duży przycisk od razu otwiera wiadomości');
  for (const czat of [false, true]) {
    b.dorysuj(czat);
    assert.equal(pas(b), ''); assert.equal(gora(b), ''); assert.ok(wybor(kafel(b)));
    assert.equal(ileCosBoli(b), 1); assert.equal(b.cz('trener-wybor').getAttribute('aria-expanded'), 'false');
  }
  // bez trenera: późna karta (dwa razy) → jedno „Coś boli”, w nagłówku; dolny rząd pusty
  const n = zPozna({ profil: BEZ_TRENERA, trening: PLAN_BEZ_TRENERA, wiadomosc: [] }); n.B.start(); await n.doKonca();
  assert.equal(gora(n), ''); assert.equal(pas(n), '');
  for (let i = 0; i < 2; i++) {
    n.dorysuj(false);
    assert.equal(gora(n), '<button type="button" class="dn-bol-gora" data-dn="stary" data-stary="today-bol-btn">Coś boli</button>');
    assert.equal(pas(n), ''); assert.equal(ileCosBoli(n), 1); assert.equal(cosBoliNaDole(n), false);
  }
  // stara karta widoczna nigdy nie jest: siedzi w #today-card, który nowy ekran chowa (DZIS-E0 2)
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(html, /html\.dzis-nowy\.dzis-gotowy body > #today-card[,{]/);
  const karta = html.indexOf('id="today-card"'), pudelko = html.indexOf('<div id="today-bol"></div>');
  assert.ok(karta > 0 && pudelko > karta, 'pudełko „Coś boli” jest wewnątrz #today-card');
  assert.doesNotMatch(MODUL.replace(/\/\*[\s\S]*?\*\//g, ''), /today-card[^\n]*(display|hidden)|getElementById\("today-bol"\)\.(innerHTML|style|hidden) *=/, 'moduł nie odsłania starej karty');
});
