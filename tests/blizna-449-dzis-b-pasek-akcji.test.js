// Blizna #449 (1.12.2026) — D-B paczka 5: cienki pasek akcji u góry Dziś; dotknięcie przewija do kafla Ulica.
//
// Polecenie Filipa 1.12: „cienki pasek akcji u góry → przewinięcie do Ulicy”. Pasek stoi w istniejącym miejscu zdarzeń pod nagłówkiem
// (data-dn="zdarzenie"), jako OSTATNI w kolejności: problem z zegarkiem → nowy moment → akcja. Dzięki temu nigdy nie stoją dwa paski naraz,
// a pasek wsuwa się i trzyma przewinięcie tym samym kodem co pozostałe (zdarzenie()). Dane z kafla Ulica (akcja_licznik, które Dziś i tak
// pobiera): zero nowych zapytań. Imię tylko z bazy (akcja_licznik.imie przez BM_AKCJA.dopelniacz), ta sama funkcja co zwinięty pasek Ulicy.
// Paska nie ma, gdy akcja się skończyła, kafel Ulica jest schowany albo zwinięty (zwinięcie = osoba chce mniej Ulicy na ekranie).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, UID, MODUL, czytaj } = require('./_dzis-nowy-strona.js');

const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const AKCJA = czytaj('js/akcja.mjs');
const DOPELNIACZ = new Function('return ' + /  function dopelniacz\(imie\) \{[\s\S]*?\n  \}/.exec(AKCJA)[0].trim())();
const LICZNIK = { wystartowala: true, suma_km: 607, cel_km: 2500, pct: 28.856, nazwa: 'Ulica próbna', imie: 'Jan' };
const ZAPYTANIA = ['athletes', 'rpc akcja_licznik', 'rpc akcja_moj_wklad', 'rpc spolecznosc_dzis', 'trainings', 'training_logs', 'training_logs tydzien', 'messages'];
async function wejdz(o, przed) { const s = strona(Object.assign({ licznik: LICZNIK }, o)); s.w.BM_AKCJA = { dopelniacz: DOPELNIACZ }; if (przed) przed(s); s.B.start(); await s.doKonca(); return s; }
const pasek = (s) => s.cz('zdarzenie');

test('(1) aktywna akcja: w miejscu zdarzeń cienki pasek z imieniem z bazy, km i procentem ulicy; czytnik słyszy, dokąd prowadzi; zero nowych zapytań', async () => {
  const s = await wejdz();
  assert.equal(pasek(s).hidden, false);
  assert.equal(pasek(s).innerHTML, '<button type="button" class="dn-ap" data-dn="do-ulicy" aria-label="Przewiń do Ulicy: Kilometry dla Jana, 607 km, 29%"><span class="dn-ap-o" aria-hidden="true"><img src="assets/ulica/koparka.webp" alt="" width="34" height="24" decoding="async"></span>' +
    '<span class="dn-ap-t"><b>Kilometry dla Jana</b> · 607 km · 29%</span><i aria-hidden="true"></i><span class="dn-ap-p" aria-hidden="true"><i style="width:28.9%"></i></span></button>');
  assert.ok(s.zapytania.every((z) => ZAPYTANIA.includes(z.nazwa)), 'żadnego nowego zapytania: ' + s.zapytania.map((z) => z.nazwa));
  const bez = await wejdz({ licznik: Object.assign({}, LICZNIK, { imie: null }) });
  assert.match(pasek(bez).innerHTML, /<b>Ulica · Ulica próbna<\/b> · 607 km · 29%/, 'bez imienia w danych: nazwa ulicy z bazy, nigdy imię z kodu');
  const zle = await wejdz({ licznik: Object.assign({}, LICZNIK, { imie: '<img src=x>' }) });
  assert.doesNotMatch(pasek(zle).innerHTML, /<img src=x>/); assert.match(pasek(zle).innerHTML, /Kilometry dla &lt;img src=x&gt;/);
  assert.match(KOD, /function ulicaZwinietaHtml\(d, koniec\) \{\n    var u = licznikUlicy\(d\), tytul = tytulUlicy\(d\);/, 'ten sam tytuł co zwinięty pasek Ulicy (jedna funkcja)');
  assert.match(KOD, /var u = licznikUlicy\(o\.dn\), t = tytulUlicy\(o\.dn\)/, 'te same km i procent co kafel (licznikUlicy)');
});

test('(2) jedna rzecz naraz: problem z zegarkiem i nowy moment mają pierwszeństwo przed akcją', async () => {
  const zeg = await wejdz({}, (s) => { s.el['watch-pasek-slot'].innerHTML = '<div class="wc-pasek">Zegarek nie wysyła treningów</div>'; });
  assert.match(pasek(zeg).innerHTML, /wc-pasek/); assert.doesNotMatch(pasek(zeg).innerHTML, /dn-ap/);
  const mom = await wejdz({}, (s) => { s.el['moment-baner'].style.display = 'block'; });
  assert.match(pasek(mom).innerHTML, /data-dn="moment"/); assert.doesNotMatch(pasek(mom).innerHTML, /dn-ap/);
  assert.match(KOD, /if \(!html && momentCzeka\(\)\) html = MOMENT_HTML;\n    if \(!html\) html = pasekAkcjiHtml\(\);/, 'akcja ostatnia w kolejności');
});

test('(3) bez paska: akcja zakończona, kafel schowany (brak akcji, odmowa), kafel zwinięty; zwinięcie i rozwinięcie przelicza pasek od razu', async () => {
  const kon = await wejdz({}, (s) => { s.w.BM_AKCJA.stanKarty = () => 'zamknieta'; });
  assert.equal(pasek(kon).hidden, true, 'akcja zakończona: kafel mówi „razem”, pasek nie zaprasza');
  const brak = await wejdz({ licznik: { wystartowala: false } });
  assert.equal(brak.kafel('ulica').hidden, true); assert.equal(pasek(brak).hidden, true);
  const odm = await wejdz({ awaria: { 'rpc akcja_licznik': 'odmowa' } });
  assert.equal(pasek(odm).hidden, true);
  const zw = await wejdz({ pamiec: new Map([['bm_akcja_ukryta_dla-fabianka_' + UID, '1']]) });
  assert.match(zw.kafel('ulica').innerHTML, /data-dn="ul-rozwin"/); assert.equal(pasek(zw).hidden, true, 'zwinięta Ulica: osoba chce jej mniej, pasek u góry by temu przeczył');
  zw.dotknij('ul-rozwin'); assert.equal(pasek(zw).hidden, false, 'rozwinięcie od razu przywraca pasek');
  zw.dotknij('ul-zwin'); assert.equal(pasek(zw).hidden, true, 'zwinięcie od razu go chowa');
  assert.match(KOD, /if \(!o \|\| !o\.dn \|\| o\.koniec \|\| !k \|\| k\.hidden \|\| ulicaZwinieta\(o\.dn\)\) return "";/);
});

test('(4) dotknięcie przewija do kafla Ulica (płynnie, bez ruchu przy ograniczeniu ruchu) i przenosi tam fokus bez drugiego skoku', async () => {
  const s = await wejdz(), k = s.kafel('ulica'), przew = [], fokus = [];
  k.scrollIntoView = (o) => przew.push(o); k.focus = (o) => fokus.push(o);
  s.dotknij('do-ulicy');
  assert.deepEqual(JSON.parse(JSON.stringify(przew)), [{ behavior: 'smooth', block: 'start' }]);
  assert.equal(k.getAttribute('tabindex'), '-1', 'sekcja może przyjąć fokus'); assert.deepEqual(JSON.parse(JSON.stringify(fokus)), [{ preventScroll: true }]);
  const r = await wejdz({}, (x) => { x.w.matchMedia = (q) => ({ matches: /prefers-reduced-motion: reduce/.test(q) }); });
  const pr = []; r.kafel('ulica').scrollIntoView = (o) => pr.push(o); r.dotknij('do-ulicy');
  assert.equal(pr[0].behavior, 'auto', 'prefers-reduced-motion: od razu, bez animacji');
  const zw = await wejdz({ pamiec: new Map([['bm_akcja_ukryta_dla-fabianka_' + UID, '1']]) }); const pz = []; zw.kafel('ulica').scrollIntoView = (o) => pz.push(o);
  zw.kafel('ulica').hidden = true; zw.dotknij('do-ulicy'); assert.deepEqual(pz, [], 'schowany kafel: nie ma dokąd przewijać');
  const przedZap = s.zapytania.length; s.dotknij('do-ulicy'); await s.tik(); assert.equal(s.zapytania.length, przedZap, 'dotknięcie bez zapytań');
});

test('(5) wygląd: cienki (44 px, cały pasek jest celem dotyku), długi tytuł ucina się wielokropkiem, postęp kreską 3 px, odstęp kafla po przewinięciu', () => {
  assert.match(MODUL, /#dzis-nowy \.dn-ap\{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:44px;/);
  assert.match(MODUL, /#dzis-nowy \.dn-ap-t\{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;/);
  assert.match(MODUL, /#dzis-nowy \.dn-ap-p\{position:absolute;left:0;right:0;bottom:0;height:3px;/);
  assert.match(MODUL, /#dzis-nowy \.dn-ap:focus-visible\{outline:2px solid var\(--st-akcent2\);/);
  assert.match(MODUL, /#dzis-nowy \.dn-kafel\[data-kafel=ulica\]\{scroll-margin-top:12px\}/, 'po przewinięciu kafel nie przykleja się do krawędzi');
  assert.match(MODUL, /#dzis-nowy \.dn-ap-o\{[^}]*box-shadow:0 0 0 1\.5px var\(--st-karta\),0 0 0 2\.5px var\(--st-tekst\)\}/, 'okienko w ramce A, jak zwinięty pasek i scena');
  assert.match(KOD, /if \(n === "ulica"\) zdarzenie\(\); if \(powrot\) kotwica\(\); \}\n  function schowaj/, 'każde narysowanie kafla Ulica przelicza pasek');
  assert.match(KOD, /if \(n === "ulica"\) zdarzenie\(\); if \(powrot\) kotwica\(\); \} \}/, 'każde schowanie kafla Ulica też');
});
