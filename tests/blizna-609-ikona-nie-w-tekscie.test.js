/* BLIZNA 609 (14.12.2026): zgłoszenie testera. W oknie „Wybierz trenera” (Profil) zamiast ikon widać było tekst „serce-pelne” i „serce”:
   nazwa ikony ze stałej COACHES (icon: 'serce-pelne') trafiała do HTML jako zwykły tekst zamiast <span class="ik ik-...">.
   Teraz: trenerzy, imiona i zdjęcia z bazy (funkcja lista_trenerow, migracja 20261275: avatar KONTA trenera, który ustawia sam w Profilu; jedno źródło)
   w profilu, onboardingu i zmianie trenera, zdjęcie okrągłe albo inicjały, a test niżej pilnuje
   w CAŁEJ aplikacji, że nazwa ikony z zestawu (css/*.css) nie jest wstawiana do widocznego tekstu. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const PROFIL = czytaj('profil.html');
const MIG = czytaj('supabase/migrations/20261275_lista_trenerow.sql');
const WYC = czytaj('supabase/migrations/20261275_WYCOFANIE_lista_trenerow.sql');

/* ── nazwy ikon z zestawu i skan całej aplikacji ─────────────────────── */
function nazwyIkon() {
  const n = new Set();
  for (const f of fs.readdirSync(path.join(KORZEN, 'css'))) {
    if (!f.endsWith('.css')) continue;
    for (const m of czytaj('css/' + f).matchAll(/\.ik-([a-z0-9-]+)/g)) n.add(m[1]);
  }
  return n;
}
function plikiZrodel() {
  const w = [];
  (function skan(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (['node_modules', '.git', 'tests', 'tools', 'docs', 'supabase'].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) skan(p); else if (/\.(html|js|mjs)$/.test(e.name)) w.push(p);
    }
  })(KORZEN);
  return w;
}
/* Linie, w których wartość właściwości niosącej NAZWĘ ikony (icon: 'serce') jest użyta bez klasy ik-, bez ikHtml i bez ik(...). */
function nazwaIkonyWTekscie() {
  const nazwy = nazwyIkon();
  const KLUCZ = /\b(icon|ikona|ikon|ico|ik|ic|iconName|ikonaNazwa)\s*:\s*(['"])([a-z0-9-]+)\2/g;
  const wynik = [];
  for (const f of plikiZrodel()) {
    const lines = fs.readFileSync(f, 'utf8').replace(/\r/g, '').split('\n');
    const props = new Set();
    lines.forEach((l) => { for (const m of l.matchAll(KLUCZ)) if (nazwy.has(m[3])) props.add(m[1]); });
    lines.forEach((l, i) => {
      for (const p of props) {
        const uzycie = new RegExp('[.\\]]' + p + '\\b(?!\\s*[:=(]\\s*[\'"])|\\$\\{[^}]*\\.' + p + '\\b[^}]*\\}');
        if (!uzycie.test(l)) continue;
        if (/ik-|ikHtml|\bik\(|ikonka\(|ikona\(/.test(l)) continue;
        if (/wxImg\(|assetUrl\(/.test(l)) continue;   // ikona pogody z API (emoji) i pliki icon-*.webp: to nie nazwy z zestawu .ik
        wynik.push(path.relative(KORZEN, f).replace(/\\/g, '/') + ':' + (i + 1) + ' [' + p + '] ' + l.trim().slice(0, 140));
      }
    });
  }
  return wynik;
}
/* Literał równy nazwie ikony (z myślnikiem albo w linii z textContent/innerText/toast/alert) poza ik-, ikHtml i class=. */
function literalIkonyWTekscie() {
  const nazwy = [...nazwyIkon()].filter((n) => n.includes('-'));   // krótkie nazwy (ok, osoba, obiad) są zwykłymi słowami, np. typ toasta 'ok'
  const wynik = [];
  for (const f of plikiZrodel()) {
    const lines = fs.readFileSync(f, 'utf8').replace(/\r/g, '').split('\n');
    lines.forEach((l, i) => {
      if (/ikHtml\(|ik-|\bik\(|ikonka\(|class=|\bI\(/.test(l)) return;
      for (const n of nazwy) {
        if (!new RegExp('([\'"])' + n.replace(/-/g, '\\-') + '\\1').test(l)) continue;
        if (/\b(textContent|innerText)\s*=|\balert\(|\btoast\(|\bshowToast\(/.test(l)) wynik.push(path.relative(KORZEN, f).replace(/\\/g, '/') + ':' + (i + 1) + ' [' + n + '] ' + l.trim().slice(0, 140));
      }
    });
  }
  return wynik;
}

test('(1) w całej aplikacji nazwa ikony z zestawu nie trafia do widocznego tekstu (właściwość icon/ikona/... użyta bez klasy ik-)', () => {
  assert.deepEqual(nazwaIkonyWTekscie(), []);
});

test('(2) w całej aplikacji żaden textContent, innerText, alert ani toast nie dostaje gołej nazwy ikony', () => {
  assert.deepEqual(literalIkonyWTekscie(), []);
});

test('(3) skaner naprawdę łapie błąd z 609 (stary kod profil.html daje trafienie)', () => {
  const stary = "const COACHES = { 'x': { name: 'A', icon: 'serce-pelne' } };\nhtml += '<div>' + c.icon + '</div>';";
  const nazwy = nazwyIkon();
  assert.ok(nazwy.has('serce-pelne') && nazwy.has('serce'));
  const KLUCZ = /\b(icon)\s*:\s*(['"])([a-z0-9-]+)\2/g;
  assert.ok([...stary.matchAll(KLUCZ)].some((m) => nazwy.has(m[3])));
  const uzycie = new RegExp('[.\\]]icon\\b(?!\\s*[:=(]\\s*[\'"])');
  assert.ok(stary.split('\n').some((l) => uzycie.test(l) && !/ik-|ikHtml/.test(l)));
});

/* ── okno „Wybierz trenera” uruchomione na atrapach ────────────────────── */
function funkcja(nazwa, zrodlo) {
  const a = zrodlo.indexOf((nazwa.startsWith('async ') ? '' : '') + nazwa + '(');
  assert.ok(a >= 0, 'brak ' + nazwa);
  const start = zrodlo.indexOf('{', zrodlo.indexOf(')', a));
  let g = 0, i = start;
  for (; i < zrodlo.length; i++) { if (zrodlo[i] === '{') g++; else if (zrodlo[i] === '}') { g--; if (!g) break; } }
  return zrodlo.slice(zrodlo.lastIndexOf('\n', a) + 1, i + 1);
}
const BLOK_TRENEROW = PROFIL.slice(PROFIL.indexOf('const COACHES = {};'), PROFIL.indexOf('function renderCoach(ath)'));

function otworzPicker(trenerzy, coachId) {
  const kod = BLOK_TRENEROW + '\n' + funkcja('async function openCoachPicker', PROFIL) + '\nreturn openCoachPicker;';
  const overlay = { style: {}, innerHTML: '' };
  const document = { createElement: () => overlay, body: { appendChild: () => {} }, getElementById: () => null };
  const sb = null;
  const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const okno = sbTrenerzy({ data: trenerzy, error: null });
  const f = new Function('sb', 'document', 'window', '_myId', '_isOwnProfile', '_profileData', 'escHtml', 'ikHtml', 'safeUrlAttr', 'pokazProsbeOTrenera', 'closeCoachPicker', 'let _trenerzyGotowi;' + kod.replace('let _trenerzyObietnica = null, _trenerzyGotowi = false;', 'let _trenerzyObietnica = null; _trenerzyGotowi = false;'))
    (sb, document, okno, 'ja', true, { coach_id: coachId || null }, escHtml, (n) => '<span class="ik ik-' + n + '" aria-hidden="true"></span>', okno.safeUrlAttr, () => {}, () => {});
  return f().then(() => overlay.innerHTML);
}

const TRENERZY = [
  { id: 'id-a', full_name: 'Trener Alfa', avatar_url: 'https://assety.example/alfa.webp' },
  { id: 'id-b', full_name: 'Trenerka Beta', avatar_url: null },
  { id: 'id-c', full_name: 'Gamma <b>x</b>', avatar_url: 'javascript:alert(1)' },
];

test('(4) okno wyboru: zdjęcia trenerów z bazy w okrągłej ramce, imiona z bazy, nigdzie nazwa ikony w tekście', async () => {
  const h = await otworzPicker(TRENERZY, 'id-a');
  assert.match(h, /<img class="pr-trener-zdj" src="https:\/\/assety\.example\/alfa\.webp"/);
  assert.match(h, /Trener Alfa/);
  assert.match(h, /Trenerka Beta/);
  assert.ok(!/serce|icon|ikona/i.test(h.replace(/class="ik ik-[a-z-]+"/g, '')), 'w widocznym HTML nie ma nazw ikon');
  const widoczny = h.replace(/<[^>]*>/g, ' ');
  assert.ok(!/serce/.test(widoczny));
});

test('(5) trener bez zdjęcia albo ze złym adresem dostaje inicjały, nie ikonę i nie surowy adres', async () => {
  const h = await otworzPicker(TRENERZY, null);
  assert.match(h, /<span class="pr-trener-zdj pr-trener-zdj--ini" aria-hidden="true"[^>]*>TB<\/span>/);
  assert.ok(!/javascript:/.test(h), 'zły adres nie trafia do HTML');
  assert.match(h, /Gamma &lt;b&gt;x&lt;\/b&gt;/, 'imię z bazy jest escapowane');
});

test('(6) opcja „Bez trenera” zostaje z ikoną; wybór trenera idzie przez data-coach, nie przez id w napisie onclick', async () => {
  const h = await otworzPicker(TRENERZY, 'id-b');
  assert.match(h, /Bez trenera/);
  assert.match(h, /onclick="selectCoach\(null\)"[^>]*>[\s\S]*?<span class="ik ik-bieg" aria-hidden="true"><\/span>[\s\S]*?Bez trenera/);
  assert.match(h, /data-coach="id-a" onclick="selectCoach\(this\.dataset\.coach\)"/);
  assert.ok(!/selectCoach\('id-/.test(h));
});

test('(7) profil.html nie ma UUID, imion ani nazw ikon trenerów na sztywno', () => {
  assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(PROFIL), 'brak UUID w profil.html');
  assert.ok(!/Filip Jańczak|Katarzyna Chojnacka/.test(PROFIL));
  assert.match(PROFIL, /const COACHES = \{\};/);
  assert.match(PROFIL, /window\.pobierzTrenerow\(\)\.then/);
  assert.ok(!/c\.icon\b/.test(PROFIL));
});

test('(8) karta „Trener” pokazuje zdjęcie obecnego trenera; do czasu odpowiedzi bazy samo „Trener”, potem imię; błąd sieci nie psuje karty', () => {
  assert.match(PROFIL, /iconEl\.innerHTML = zdjecieTrenera\(c, 40\);/);
  assert.match(PROFIL, /_trenerzyGotowi \? 'Trener \(nieznany\)' : 'Trener'/);
  assert.match(PROFIL, /if \(!lista\) \{ _trenerzyObietnica = null; return COACHES; \}/);
});

test('(9) migracja 20261275: funkcja lista_trenerow zwraca tylko id, imię, specjalizację i avatar konta trenera; bez UUID, bez zdjęć w kodzie, anon bez dostępu', () => {
  const kod = MIG.replace(/--.*$/gm, '');
  assert.match(kod, /create or replace function public\.lista_trenerow\(\)/);
  assert.match(kod, /returns table \(id uuid, full_name text, specialization text, avatar_url text\)/);
  assert.match(kod, /security definer/);
  assert.match(kod, /set search_path = ''/);
  assert.match(kod, /from public\.athletes a where a\.user_id = c\.id/);
  assert.match(kod, /revoke all on function public\.lista_trenerow\(\) from public, anon;/);
  assert.match(kod, /grant execute on function public\.lista_trenerow\(\) to authenticated;/);
  assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i.test(MIG), 'bez UUID');
  assert.ok(!/https?:\/\//.test(kod), 'zdjęć nie wpisujemy: trenerzy ustawiają je sami w Profilu');
  assert.ok(!/\bpolicy\b|alter table|add column/i.test(kod), 'bez zmian tabel i polityk');
  assert.ok(!MIG.includes(String.fromCharCode(64)), 'bez adresów e-mail');
  const wk = WYC.replace(/--.*$/gm, '');
  assert.match(wk, /drop function if exists public\.lista_trenerow\(\)/);
  assert.ok(!/delete from|drop table|truncate/i.test(wk));
});

/* ── współdzielone funkcje z sb.js uruchomione na atrapach ───────────── */
const SB = czytaj('sb.js');
const BLOK_SB = SB.slice(SB.indexOf('window.pobierzTrenerow = function'), SB.indexOf('// ─── PACE'));
function sbTrenerzy(rpcOdp, tabelaOdp) {
  const okno = { safeUrlAttr: (u) => (/^https:\/\/[a-z0-9.-]+\//i.test(u) ? u : ''), escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
  const sb = { rpc: () => Promise.resolve(rpcOdp), from: () => ({ select: () => ({ order: () => Promise.resolve(tabelaOdp || { data: null, error: { message: 'x' } }) }) }) };
  new Function('window', 'sb', BLOK_SB)(okno, sb);
  return okno;
}

test('(10) sb.js: pobierzTrenerow bierze listę z lista_trenerow, a gdy funkcji nie ma, z tabeli coaches bez zdjęć; błąd daje null', async () => {
  const ok = sbTrenerzy({ data: [{ id: 'a', full_name: 'Ala K', specialization: null, avatar_url: 'https://x.example/a.webp' }], error: null });
  assert.deepEqual(await ok.pobierzTrenerow(), [{ id: 'a', full_name: 'Ala K', specialization: '', avatar_url: 'https://x.example/a.webp' }]);
  const zapas = sbTrenerzy({ data: null, error: { message: 'brak funkcji' } }, { data: [{ id: 'b', full_name: 'Bob', specialization: 'x' }], error: null });
  assert.deepEqual(await zapas.pobierzTrenerow(), [{ id: 'b', full_name: 'Bob', specialization: 'x', avatar_url: null }]);
  const zle = sbTrenerzy({ data: null, error: { message: 'x' } });
  assert.equal(await zle.pobierzTrenerow(), null);
});

test('(11) sb.js: trenerZdjecieHtml daje zdjęcie albo inicjały w kółku; zły adres i nazwa ikony nigdy w tekście', () => {
  const o = sbTrenerzy({ data: [], error: null });
  assert.match(o.trenerZdjecieHtml({ full_name: 'Ala K', avatar_url: 'https://x.example/a.webp' }, 40), /^<img src="https:\/\/x\.example\/a\.webp" alt="" loading="lazy" style="width:40px;height:40px;border-radius:50%/);
  const ini = o.trenerZdjecieHtml({ full_name: 'Ala Kowalska', avatar_url: null }, 40, 'transparent');
  assert.match(ini, /border-radius:50%;[^"]*background:transparent;[^>]*>AK<\/div>$/);
  const zly = o.trenerZdjecieHtml({ full_name: 'Bob', avatar_url: 'javascript:alert(1)' }, 40);
  assert.ok(!/javascript:/.test(zly) && />B<\/div>$/.test(zly));
  assert.match(o.trenerZdjecieHtml({ full_name: '<b>', avatar_url: null }, 40), />&lt;<\/div>$/, 'inicjał escapowany');
  assert.ok(!/serce/.test(ini + zly));
});

test('(12) zawodnik.html (onboarding i zmiana trenera): zdjęcia przez wspólne funkcje, bez UUID i bez list zapasowych w kodzie, wybór przez data-coach', () => {
  const Z = czytaj('zawodnik.html');
  assert.ok(!/bd9cbbac|33dfd590/.test(Z), 'bez UUID trenerów');
  assert.ok(!/(Filip|Kasia) — BiegaMy Coaching/.test(Z), 'bez imion trenerów na sztywno');
  assert.ok(!/from\('coaches'\)\.select\('id, full_name/.test(Z), 'lista trenerów tylko przez pobierzTrenerow');
  assert.equal((Z.match(/window\.pobierzTrenerow\(\)/g) || []).length, 2);
  assert.match(Z, /window\.trenerZdjecieHtml\(c, 40, 'transparent'\)/);
  assert.match(Z, /window\.trenerZdjecieHtml\(\{ full_name: nazwa, avatar_url: avatar \}, 38, 'transparent'\)/);
  assert.match(Z, /data-coach="\$\{escapeHtml\(c\.id\)\}" onclick="selectCoach\(this\.dataset\.coach, this\)"/);
  assert.match(Z, /data-coach="\$\{escapeHtml\(id\)\}" onclick="selectChangeCoach\(this\.dataset\.coach, this\)"/);
  assert.ok(!/selectCoach\('\$\{|selectChangeCoach\('\$\{/.test(Z), 'bez id w napisie onclick');
});

test('(13) UUID kont trenerów nie występują w kodzie strony (html, js, mjs); imiona w regulaminach i polityce prywatności to nie lista wyboru', () => {
  const zle = [];
  for (const f of plikiZrodel()) {
    const t = fs.readFileSync(f, 'utf8');
    if (/bd9cbbac-c98d|33dfd590-603e/.test(t)) zle.push(path.relative(KORZEN, f).replace(/\\/g, '/'));
  }
  assert.deepEqual(zle.filter((p) => !/^(o-nas|regulamin|polityka|index|admin)/.test(p)), []);
});

test('(14) css: okrągłe zdjęcie i inicjały na tokenach wzornika', () => {
  const css = czytaj('css/profil-trener.css');
  assert.match(css, /\.pr-trener-zdj \{[^}]*border-radius: 50%[^}]*object-fit: cover[^}]*var\(--st-linia\)/);
  assert.match(css, /\.pr-trener-zdj--ini \{[^}]*var\(--st-akcent\)/);
  assert.ok(!/#[0-9a-f]{3,6}\b/i.test(css.slice(css.indexOf('blizna-609'))), 'bez kolorów na sztywno');
});

test('(15) w widocznym tekście nowego kodu nie ma słowa „AI”', () => {
  assert.ok(!/\bAI\b/.test(BLOK_TRENEROW + BLOK_SB));
});
