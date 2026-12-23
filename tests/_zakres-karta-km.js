/* blizna-535: wydzielenie karty „Kilometry” do js/karta-km.mjs to osobny zakres zmian w zawodnik.html i sw.js.
   Testy zakresu starszych paczek (498–522) porównują te pliki z origin/main; tu jest jedno miejsce, które mówi im, co należy do 535.
   Co dokładnie zostało w zawodnik.html, sprawdza tests/blizna-535-karta-km.test.js (treść, nie różnica). */
'use strict';

/* blizna-543: zakładka Forma w wariancie B to kolejny osobny zakres w zawodnik.html: znaczniki sekcji #section-forma, wejście zakładki
   (od komentarza nad _renderKmLongterm do odprawy) i jedna linia w _renderPredykcje. Zakresy liczone z bieżącego pliku, po numerach linii nowej strony.
   Co dokładnie jest w tych miejscach, sprawdza tests/blizna-543-forma-zakladka.test.js (treść, nie różnica). */
function zakresyFormy() {
  const linie = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'zawodnik.html'), 'utf8').split('\n');
  const nr = (pocz) => linie.findIndex((l) => l.startsWith(pocz)) + 1, out = [];
  const para = (a, b) => { if (a > 0 && b > a) out.push([a, b - 1]); };
  /* blizna-548: blok „Twoja gotowość” (odprawa) zdjęty, w jego miejscu kontekst konta do karty formy; zakres sięga do predyktora czasów.
     Treść sprawdza tests/blizna-548-forma-karta.test.js. */
  para(nr('/* FORMA-B (blizna-543): karta Kilometry bierze'), nr('/* ═══ E1c PREDYKTOR CZASOW'));
  para(nr('<div id="section-forma"'), nr('(function resolveDataIc(){'));
  return out;
}

/** Filtr linii wyniku `git diff -U0`: odrzuca kawałki z wnętrza _renderKmLongterm, z zakresów zakładki Forma i linię dołączenia modułów. Stanowy: nowy na każde porównanie. */
/* blizna-560: porządki po rozpoznaniu „Jedzenia” w zawodnik.html: widżet „Odżywianie dziś” usunięty w całości (styl, znaczniki, funkcja,
   wywołania) i waga do kalorii pytana przez _wagaSwoja. Trzy wycięte bloki rozpoznawane po miejscu, w którym zniknęły (linia tuż przed
   kotwicą w nowym pliku), kawałki z _wagaSwoja po nowej stronie różnicy. Co zostało i czego nie ma, sprawdza tests/blizna-560-jedzenie-porzadki.test.js. */
function zakres560() {
  const linie = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'zawodnik.html'), 'utf8').split('\n');
  const nr = (pocz) => linie.findIndex((l) => l.startsWith(pocz)) + 1;
  const wyciete = [nr('/* ── COACH BOX ') - 1, nr('  <div class="sec-title"><span style="color:var(--accent)">SPOŁE</span>') - 2, nr('async function loadWeekPlan() {') - 1].filter((n) => n > 0);
  const waga = [nr('/* blizna-560: własna waga z profilu żywieniowego'), nr('async function calcKcalAuto() {') - 1];
  return (a, ile, b) => (ile === 0 && wyciete.includes(a)) || (waga[0] > 0 && a >= waga[0] && b <= waga[1]) || (ile === 1 && /^\s+await _wagaSwoja\(\);   \/\* blizna-560 \*\/$/.test(linie[a - 1] || ''));
}
const LINIE_560 = /^[+-]html(\.dzis-nowy\.dzis-(gotowy|czeka)|\[data-start-tab="social"\]) body > (#nut-widget, html\S* body > )?#home-social-preview, |^-\s+document\.getElementById\('nut-widget'\)\?\.style\.setProperty\('display','none'\);$|^-\s+loadNutritionWidget\(\);( \/\/ widget kcal dziś)?$|^[+-]\s+document\.querySelectorAll\('\.week-sum,(\.nut-widget,)?\.coach-box'\)\.forEach\(|^[+-]\s+const kcal = \(window\.formaCalories\) \? window\.formaCalories\(\{ training_type: 'Wzmacniający', duration: dur \}, window\._athleteWeight( \|\| 0)?\) : 0;$/;

/* blizna-594b: zawodnik.html na klockach wzornika to zmiana rozproszona po całej stronie (okna, ikony, czcionki, kolory). Dopóki paczki nie ma na origin/main, różnica względem main jest jej zakresem, a treść pilnuje tests/blizna-594b-*.test.js; po wejściu na main filtr wraca do zwykłych reguł. */
/* blizna-608: status excused w zawodnik.html (pierścień tygodnia, „Wczoraj nie zrobiłem”) i skrót modułu Dziś; treść pilnuje tests/blizna-608-*.test.js. */
/* blizna-606: Generał w zawodnik.html (pytania o objętość i ciągły bieg, ekran wyniku, telemetria) to zmiana w kilku miejscach; treść pilnuje tests/blizna-606-*.test.js. */
/* blizna-606g: blok „Twój poziom” w formularzu Generała (zawodnik.html: znaczniki okna, funkcje bloku, ściany przy polach, teksty bez długich myślników); treść pilnuje tests/blizna-606g-twoj-poziom.test.js. */
/* blizna-622: skład i opis programów, strony ćwiczeń i ustawienia obwodu przeniesione z zawodnik.html do js/cwiczenia-nazwy.mjs (PROGRAMS bez desc i exerciseIds, EXERCISES bez strony, CIRCUIT_CFG i zakresy _czytajCfg z pliku, dwie linie w bloku M3c), bo tę samą listę czyta trening Czesława na stanowisku; treść pilnuje tests/blizna-622-czeslaw-trening-stanowisko.test.js. */
/* blizna-622b: obrazki ćwiczeń (img, frames) przeniesione z EXERCISES w zawodnik.html do js/cwiczenia-nazwy.mjs (obrazy; jedna linia w bloku M3c, komentarze nad słownikiem i blokiem), bo tę samą listę czyta trening Czesława na stanowisku; treść pilnuje tests/blizna-622b-czeslaw-obrazki-stanowisko.test.js. */
/* blizna-633: okna Ciała w zawodnik.html na klockach wzornika (arkusz <style id="cialo-c2">, znaczniki #breath-modal, #wim-disclaimer i #circuit-modal, klasa linii pod licznikiem w _podNormalnie i _zmianaStrony, reguła #toast bez dotknięć); treść pilnuje tests/blizna-633-cialo-c2-okna.test.js. */
/* blizna-632: lista Ciała w zawodnik.html na klockach wzornika (arkusz <style id="cialo-c">, znaczniki #section-cwiczenia, switchCwiczeniaTab z aria-pressed, cwBrakZdjecia z hantlą, karty w renderExerciseCard i _progCard, przyciski w openProgram); treść pilnuje tests/blizna-632-cialo-c1-lista.test.js. */
/* blizna-631: obwód w zawodnik.html (partie mięśni zamiast dawki w słowniku ćwiczeń i na karcie, przycisk obwodu z ustawień, przerwa szara, zmiana strony w połowie pracy: _cwPartie, _obwodOpis, CIRCUIT._czytajCfg, _podNormalnie, _zmianaStrony); treść pilnuje tests/blizna-631-cialo-obwod.test.js. */
/* blizna-628b: uwagi do stron ćwiczeń w zawodnik.html (Brzuszki, kąty słowami, podpis Box z nazwami faz, przycisk obwodu, tło wstępu Oddechu, nazwa „Oddech mocy”, zaślepka zdjęcia cwBrakZdjecia); treść pilnuje tests/blizna-628b-cialo-uwagi.test.js. */
/* blizna-628: teksty stron ćwiczeń w zawodnik.html (Ciało: zdania bez długich myślników, „Zaczynamy?”, liczby i nazwy kart oddechu z danych techniki: _oddechDawka, _oddechKartyZDanych, jedna linia w switchCwiczeniaTab); treść pilnuje tests/blizna-628-cialo-teksty.test.js. */
/* blizna-606i: ocena adaptacji #plan-ocena przeniesiona z karty #today-card na poziom strony nad Dziś (zawodnik.html: kontener, jedna linia w showSection, widoczność tylko w sekcji głównej); treść pilnuje tests/blizna-606i-ocena-widoczna.test.js. */
/* blizna-606h: „Przelicz tempa” po biegu kontrolnym (zawodnik.html: panel #plan-kontrolny nad Dziś, funkcje panelu, jedna linia w showSection, bieg kontrolny w danych adaptacji); treść pilnuje tests/blizna-606h-przelicz-tempa.test.js. */
/* blizna-598/600: to samo dla Społeczności i Formy (kolory na tokeny w zawodnik.html); wyjątek trwa, dopóki któregoś z testów (594b, 598, 600) nie ma na origin/main. */
const paczka594bNieNaMain = () => ['blizna-594b-zawodnik-klocki-wzornika', 'blizna-598-spolecznosc-klocki-wzornika', 'blizna-600-forma-klocki-wzornika', 'blizna-594c-znaczki-na-ikony', 'blizna-598b-zakladki-spolecznosci', 'blizna-606-zamiast-odmowy', 'blizna-606b-formularz-poprawki', 'blizna-606c-twoj-start', 'blizna-608-prosby-zmiany', 'blizna-609-ikona-nie-w-tekscie', 'blizna-606d-wynik-dystans-celu', 'blizna-606g-twoj-poziom', 'blizna-606h-przelicz-tempa', 'blizna-606i-ocena-widoczna', 'blizna-628-cialo-teksty', 'blizna-628b-cialo-uwagi', 'blizna-631-cialo-obwod', 'blizna-632-cialo-c1-lista', 'blizna-633-cialo-c2-okna', 'blizna-622-czeslaw-trening-stanowisko', 'blizna-622b-czeslaw-obrazki-stanowisko'].some((n) => require('node:child_process').spawnSync('git', ['cat-file', '-e', 'origin/main:tests/' + n + '.test.js'], { cwd: require('node:path').join(__dirname, '..') }).status !== 0);

function pozaKartaKm(opcje) {
  if (!(opcje && opcje.bezWyjatku) && paczka594bNieNaMain()) return (l) => /^@@ /.test(l);
  let wKarcie = false;
  const formy = zakresyFormy(), w560 = zakres560();
  return (l) => {
    if (/^@@ /.test(l)) {
      const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l), a = m ? Number(m[1]) : 0, ile = m && m[2] !== undefined ? Number(m[2]) : 1, b = a + Math.max(ile, 1) - 1;
      wKarcie = /@@ window\._renderKmLongterm = async function\(tryb\) \{/.test(l) || formy.some(([od, doo]) => a >= od - (ile === 0 ? 1 : 0) && b <= doo) || w560(a, ile, b);
      return true;
    }
    if (wKarcie && /^[+-]/.test(l)) return false;
    if (LINIE_560.test(l)) return false;
    /* blizna-594: Dziś na tokenach wzornika: zawodnik.html wczytuje css/styl-biegamy.css (tokeny --st-* i maski ikon); treść pilnuje tests/blizna-594-*.test.js */
    if (/^\+<link rel="stylesheet" href="css\/styl-biegamy\.css">$/.test(l) || /^[+-]#dzis-nowy \.dn-rama |^[+-]<style id="spol-b-sekcja">/.test(l)) return false;   /* + rama szkieletu i style Społeczności na tokenach */
    /* blizna-556: etykiety w tabeli przewidywanych czasów (rok przy rekordzie, słowo „rekordy” zamiast „PB” i „życiówki”); treść sprawdza test 556 */
    if (/^[+-]\s+const (rokRek|etykieta|podwiersz) = /.test(l) || /^[+-]\s+: \(sprzecznosc \? 'sprawdź /.test(l)) return false;
    /* blizna-552: kolory tła przełączników wykresu trendu (jedna linia w applyToggleVisualState, poza sekcją Formy); treść sprawdza test 552 */
    if (/^[+-]\s+const accentByMetric = \{ tsb: 'rgba\(/.test(l)) return false;
    return !/^[+-].*<script src="js\/riegel\.js"><\/script>/.test(l) && !/^[+-]\s+if \(window\.BM_FORMA_ZAKLADKA\) window\.BM_FORMA_ZAKLADKA\.predykcje\(/.test(l);   /* blizna-554: ta linia się zmienia (dochodzi rok rekordu) */
  };
}

/** sw.js bez linii precache modułu karty, modułu zakładki Forma i modułu karty „Paliwo na dziś”. */
/* blizna-638: druga prośba o wpuszczenie nowej wersji na końcu instalacji (dwie linie komentarza i jeden .then); treść pilnuje tests/blizna-638-sw-druga-prosba.test.js. */
const swBezKartyKm = (t) => String(t).replace(/\n {6}\/\/ blizna-638: [^\n]*\n {6}\/\/ [^\n]*\n {6}\.then\(\(\) => \{ setTimeout\(\(\) => self\.skipWaiting\(\), 3000\); return self\.skipWaiting\(\); \}\)/, '\n      .then(() => self.skipWaiting())').replace(/\n {2}'\/css\/styl-biegamy\.css',/g, '').replace(/\n {2}'\/js\/dialogi\.js',/g, '').replace(/\n {2}'\/css\/plan\.css',[^\n]*blizna-597b[^\n]*/g, '').replace(/\n {2}'\/css\/trener\.css',[^\n]*blizna-601b[^\n]*/g, '').replace(/\n {2}'\/js\/karta-km\.mjs',[^\n]*/, '').replace(/\n {2}'\/js\/forma-zakladka\.mjs',[^\n]*/, '').replace(/\n {2}'\/js\/forma-zdanie\.mjs',[^\n]*/, '').replace(/\n {2}'\/js\/jedzenie-paliwo\.mjs',[^\n]*/, '')   /* blizna-568: moduł karty „Paliwo na dziś” */
  /* blizna-558: emblematy Formy: siedem wpisów opcjonalnego precache i jedna linia w isStaticAsset */
  .replace(/\n {2}'\/assets\/ui\/forma\/forma-[a-z-]+\.webp',[^\n]*blizna-558[^\n]*/g, '').replace(/\n {6}\|\| \/\^\\\/assets\\\/ui\\\/forma\\\/[^\n]*blizna-558[^\n]*/, '').replace(/\n {2}'\/js\/plan-prosby\.mjs',[^\n]*/g, '');

module.exports = { pozaKartaKm, swBezKartyKm };
