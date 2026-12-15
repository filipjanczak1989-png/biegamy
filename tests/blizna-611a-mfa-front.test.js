/* BLIZNA 611a (15.12.2026): logowanie dwuskładnikowe (TOTP) dla trenerów, tylko FRONT (baza niczego nie wymaga do 611b).
   js/mfa.mjs (czyste funkcje, wywołania sb.auth.mfa.*, krok kodu, karta „Bezpieczeństwo”), css/mfa.css, krok kodu na login.html i index.html (bramka w redirectUser),
   strażnik w trener.html (sesja aal1 konta z TOTP wraca do kroku kodu), karta w Ustawieniach trener.html i profil.html.
   Test treści + zachowanie na atrapie klienta Supabase i atrapie DOM. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MOD = czytaj('js/mfa.mjs');
const MOD_KOD = MOD.replace(/^\/\/.*\n/gm, '');
const CSS = czytaj('css/mfa.css');
const LOGIN = czytaj('login.html');
const INDEX = czytaj('index.html');
const TRENER = czytaj('trener.html');
const PROFIL = czytaj('profil.html');

/* ── atrapa DOM ───────────────────────────────────────────────────────── */
function wezel(tag) {
  return {
    tag, className: '', children: [], attrs: {}, listeners: {}, _tekst: '', hidden: false, disabled: false, value: '', type: '', style: {}, src: '', alt: '',
    get firstChild() { return this.children[0] || null; },
    get textContent() { return this._tekst + this.children.map((c) => c.textContent).join(''); },
    set textContent(t) { this._tekst = String(t); this.children = []; },
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
    zdarzenie(n, ev) { (this.listeners[n] || []).forEach((f) => f(ev || { key: '' })); },
    klik() { if (!this.disabled) this.zdarzenie('click'); },
    focus() { this.sfokusowany = true; },
    wszystkie(fn) { let w = []; if (fn(this)) w.push(this); for (const c of this.children) w = w.concat(c.wszystkie(fn)); return w; }
  };
}
const przyciski = (kor, t) => kor.wszystkie((e) => e.tag === 'button' && e.textContent === t);
const maKlase = (e, k) => String(e.className).split(/\s+/).includes(k);
const czekaj = () => new Promise((r) => setImmediate(r));
const ustal = async () => { for (let i = 0; i < 12; i++) await czekaj(); };

function zaladuj(opt) {
  const o = opt || {};
  const wywolania = [];
  let poziom = o.poziom || { currentLevel: 'aal1', nextLevel: 'aal1' };
  let czynniki = (o.czynniki || []).slice();
  const mfa = {
    getAuthenticatorAssuranceLevel: async () => { wywolania.push(['aal']); return o.bladAal ? { data: null, error: { message: 'x' } } : { data: poziom, error: null }; },
    listFactors: async () => { wywolania.push(['lista']); return { data: { all: czynniki, totp: czynniki.filter((f) => f.status === 'verified') }, error: null }; },
    challenge: async (a) => { wywolania.push(['challenge', a]); return o.bladChallenge ? { data: null, error: o.bladChallenge } : { data: { id: 'ch-1' }, error: null }; },
    verify: async (a) => {
      wywolania.push(['verify', a]);
      if (o.bladVerify) return { data: null, error: o.bladVerify };
      czynniki = czynniki.map((f) => (f.id === a.factorId ? Object.assign({}, f, { status: 'verified' }) : f));
      return { data: {}, error: null };
    },
    enroll: async (a) => {
      wywolania.push(['enroll', a]);
      if (o.bladEnroll) return { data: null, error: o.bladEnroll };
      czynniki.push({ id: 'nowy-1', friendly_name: a.friendlyName, factor_type: 'totp', status: 'unverified', created_at: '2026-12-15T10:00:00Z' });
      return { data: { id: 'nowy-1', type: 'totp', totp: { qr_code: o.qr !== undefined ? o.qr : 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg"></svg>', secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://x' } }, error: null };
    },
    unenroll: async (a) => { wywolania.push(['unenroll', a]); czynniki = czynniki.filter((f) => f.id !== a.factorId); return { data: {}, error: null }; }
  };
  const sb = { auth: { mfa } };
  const g = { document: { createElement: wezel } };
  new Function('globalThis', MOD)(g);
  return { BM: g.BM_MFA, sb, wywolania, ustawPoziom: (p) => { poziom = p; }, czynniki: () => czynniki };
}
const F = (id, nazwa, status) => ({ id, friendly_name: nazwa, factor_type: 'totp', status: status || 'verified', created_at: '2026-12-10T10:00:00Z' });

/* ── 1. treść ─────────────────────────────────────────────────────────── */
test('(1) moduł: tylko sb.auth.mfa.*, bez innerHTML, bez alert/confirm/prompt i bez emoji; QR tylko przez img.src po walidacji', () => {
  const uzyte = new Set([...MOD_KOD.matchAll(/sb\.auth\.mfa\.([a-zA-Z]+)\(/g)].map((m) => m[1]));
  assert.deepStrictEqual([...uzyte].sort(), ['challenge', 'enroll', 'getAuthenticatorAssuranceLevel', 'listFactors', 'unenroll', 'verify']);
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(MOD_KOD));
  assert.ok(!/\b(alert|confirm|prompt)\s*\(/.test(MOD_KOD.replace(/g\.potwierdz/g, '')));
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(MOD + CSS));
  assert.ok(!/console\.(log|info|debug)/.test(MOD_KOD), 'kod ani klucz nie trafiają do konsoli');
  assert.ok(!/localStorage|sessionStorage/.test(MOD_KOD), 'sekret nie jest nigdzie zapisywany');
  assert.match(MOD_KOD, /img\.src = z\.qr/);
});
test('(2) CSS: bez literałów kolorów poza białym tłem kodu QR i tekstem na przycisku głównym; 360 px w jednej kolumnie', () => {
  const hexy = (CSS.match(/#[0-9a-fA-F]{3,8}\b/g) || []).filter((h) => h.toLowerCase() !== '#fff');
  assert.deepStrictEqual(hexy, []);
  assert.ok(!/rgba?\(\s*\d/.test(CSS));
  assert.match(CSS, /\.mfa-przycisk \{ display: flex; align-items: center; justify-content: center; width: 100%; min-height: 44px;/);
});
test('(3) login.html i index.html: kontener kroku kodu, moduł, CSS, bramka w redirectUser, powrót do przejdzDalej po kodzie, wylogowanie przy „Użyj innego konta”', () => {
  for (const [nazwa, h] of [['login', LOGIN], ['index', INDEX]]) {
    assert.match(h, /<div id="mfa-krok" style="display:none;"><\/div>/, nazwa);
    assert.match(h, /<script src="js\/mfa\.mjs"><\/script>/, nazwa);
    assert.match(h, /<link rel="stylesheet" href="css\/mfa\.css">/, nazwa);
    assert.match(h, /function pokazKrokMfa\(factorId, user\)/, nazwa);
    assert.match(h, /async function redirectUser\(user\) \{\n  if \(window\.BM_MFA && await mfaZatrzymuje\(user\)\) return;/, nazwa + ': bramka jest PIERWSZĄ linią redirectUser');
    assert.match(h, /naSukces: \(\) => redirectUser\(user\)/, nazwa);
    assert.match(h, /naAnuluj: async \(\) => \{ try \{ await logoutSession\(\); \} catch \(e\) \{\} location\.reload\(\); \}/, nazwa + ': wylogowanie tą samą drogą co baner sesji (czyści stan Formy, blizna 545)');
    assert.strictEqual((h.match(/function redirectUser\(/g) || []).length, 1, nazwa);
    assert.strictEqual((h.match(/signInWithPassword\(\{ email, password \}\)/g) || []).length, 1, nazwa + ': logowanie hasłem bez zmian');
  }
  assert.match(LOGIN, /get\('mfa'\) === '1'\) \{ window\._activeSession = session; redirectUser\(session\.user\); return; \}/);
});
test('(4) trener.html: strażnik w obu gałęziach wejścia, karta Bezpieczeństwo w Ustawieniach, moduł i CSS', () => {
  assert.strictEqual((TRENER.match(/window\.location\.replace\('login\.html\?mfa=1'\)/g) || []).length, 2);
  assert.match(TRENER, /<script src="sb\.js"><\/script><script src="js\/dialogi\.js"><\/script><script src="js\/mfa\.mjs"><\/script>/);
  assert.match(TRENER, /<link rel="stylesheet" href="css\/mfa\.css">/);
  assert.match(TRENER, /<div id="mfa-panel" class="mfa-panel"/);
  assert.match(TRENER, /window\.BM_MFA\.panelBezpieczenstwa\(mp, sb, \{ komunikat:/);
});
test('(5) profil.html: grupa Bezpieczeństwo tylko dla konta trenera na własnym profilu', () => {
  assert.match(PROFIL, /<div class="st-group" id="grupa-bezpieczenstwo" style="display:none;">/);
  assert.match(PROFIL, /_isCoach && _isOwnProfile && window\.BM_MFA/);
  assert.match(PROFIL, /if \(typeof pokazBezpieczenstwo === 'function'\) pokazBezpieczenstwo\(\);/); assert.match(PROFIL, /\nfunction pokazBezpieczenstwo\(\) \{/);
  assert.match(PROFIL, /<script src="js\/mfa\.mjs"><\/script>/);
  assert.match(PROFIL, /<link rel="stylesheet" href="css\/mfa\.css">/);
});

/* ── 2. czyste funkcje ────────────────────────────────────────────────── */
test('(6) kodWazny, qrBezpieczny, komunikatBledu', () => {
  const { BM } = zaladuj();
  assert.strictEqual(BM.kodWazny('123 456'), '123456');
  assert.strictEqual(BM.kodWazny(' 123456 '), '123456');
  for (const z of ['12345', '1234567', '12a456', '', null, undefined]) assert.strictEqual(BM.kodWazny(z), '', String(z));
  assert.ok(BM.qrBezpieczny('data:image/svg+xml;utf-8,<svg></svg>'));
  assert.ok(BM.qrBezpieczny('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='));
  for (const z of ['javascript:alert(1)', 'https://x.pl/a.svg', 'data:text/html,<script>alert(1)</script>', 'data:image/png;base64,AAAA', '', null, 'data:image/svg+xml;utf-8,' + 'a'.repeat(50000)]) assert.strictEqual(BM.qrBezpieczny(z), '', String(z).slice(0, 30));
  assert.match(BM.komunikatBledu({ code: 'mfa_verification_failed', message: 'Invalid TOTP code entered' }), /Zły kod/);
  assert.match(BM.komunikatBledu({ status: 429, message: 'x' }), /Za dużo prób/);
  assert.match(BM.komunikatBledu({ code: 'insufficient_aal', message: 'AAL2 required' }), /wymaga zalogowania kodem/);
  assert.strictEqual(BM.komunikatBledu({ message: 'relation "auth.mfa_factors" does not exist' }), 'Nie udało się. Spróbuj ponownie.');
  assert.strictEqual(BM.komunikatBledu(null), 'Nie udało się. Spróbuj ponownie.');
});
test('(7) czyWymagaKodu: tylko aal1 z możliwym aal2 i zweryfikowanym czynnikiem; błąd odczytu nie blokuje strony', async () => {
  const a = zaladuj({ poziom: { currentLevel: 'aal1', nextLevel: 'aal2' }, czynniki: [F('f1', 'Telefon')] });
  assert.deepStrictEqual(await a.BM.czyWymagaKodu(a.sb), { wymaga: true, factorId: 'f1' });
  const b = zaladuj({ poziom: { currentLevel: 'aal2', nextLevel: 'aal2' }, czynniki: [F('f1', 'Telefon')] });
  assert.strictEqual((await b.BM.czyWymagaKodu(b.sb)).wymaga, false);
  const c = zaladuj({ poziom: { currentLevel: 'aal1', nextLevel: 'aal1' }, czynniki: [] });
  assert.strictEqual((await c.BM.czyWymagaKodu(c.sb)).wymaga, false, 'zawodnik bez czynnika nie widzi kroku kodu');
  const d = zaladuj({ poziom: { currentLevel: 'aal1', nextLevel: 'aal2' }, czynniki: [F('f9', 'Niedokończone', 'unverified')] });
  assert.strictEqual((await d.BM.czyWymagaKodu(d.sb)).wymaga, false, 'niedokończony zapis nie wymusza kodu');
  const e = zaladuj({ bladAal: true });
  assert.strictEqual((await e.BM.czyWymagaKodu(e.sb)).wymaga, false);
});

/* ── 3. wywołania Supabase ────────────────────────────────────────────── */
test('(8) zweryfikuj: zły format = brak wywołań; dobry = challenge potem verify z id wyzwania i kodem; błąd jako polski komunikat', async () => {
  const t = zaladuj({ czynniki: [F('f1', 'Telefon')] });
  assert.deepStrictEqual(await t.BM.zweryfikuj(t.sb, 'f1', '12'), { ok: false, blad: 'Wpisz 6 cyfr z aplikacji.' });
  assert.strictEqual(t.wywolania.length, 0);
  assert.deepStrictEqual(await t.BM.zweryfikuj(t.sb, 'f1', '123 456'), { ok: true });
  assert.deepStrictEqual(t.wywolania, [['challenge', { factorId: 'f1' }], ['verify', { factorId: 'f1', challengeId: 'ch-1', code: '123456' }]]);
  const z = zaladuj({ czynniki: [F('f1', 'Telefon')], bladVerify: { code: 'mfa_verification_failed', message: 'Invalid TOTP code entered' } });
  const r = await z.BM.zweryfikuj(z.sb, 'f1', '000000');
  assert.strictEqual(r.ok, false); assert.match(r.blad, /Zły kod/); assert.ok(!/Invalid TOTP/.test(r.blad));
});
test('(9) rozpocznijZapis: porzucone zapisy usuwane, enroll z nazwą, wynik z QR i kluczem; nieprawidłowy QR = odmowa; błąd Supabase = komunikat', async () => {
  const t = zaladuj({ czynniki: [F('f1', 'Telefon'), F('stary', 'Porzucone', 'unverified')] });
  const r = await t.BM.rozpocznijZapis(t.sb, '');
  assert.strictEqual(r.ok, true); assert.strictEqual(r.id, 'nowy-1'); assert.strictEqual(r.sekret, 'JBSWY3DPEHPK3PXP'); assert.match(r.qr, /^data:image\/svg\+xml/);
  assert.ok(t.wywolania.some((w) => w[0] === 'unenroll' && w[1].factorId === 'stary'));
  assert.deepStrictEqual(t.wywolania.find((w) => w[0] === 'enroll')[1], { factorType: 'totp', friendlyName: 'Urządzenie 2' });
  assert.ok(t.wywolania.findIndex((w) => w[0] === 'unenroll') < t.wywolania.findIndex((w) => w[0] === 'enroll'), 'najpierw sprzątanie');
  const zly = zaladuj({ qr: 'javascript:alert(1)' });
  const rz = await zly.BM.rozpocznijZapis(zly.sb, 'Telefon');
  assert.strictEqual(rz.ok, false); assert.strictEqual(rz.blad, 'Nie udało się. Spróbuj ponownie.');
  const bl = zaladuj({ bladEnroll: { message: 'x', status: 429 } });
  assert.match((await bl.BM.rozpocznijZapis(bl.sb, 'T')).blad, /Za dużo prób/);
});
test('(10) usunCzynnik woła unenroll z id', async () => {
  const t = zaladuj({ czynniki: [F('f1', 'Telefon')] });
  assert.deepStrictEqual(await t.BM.usunCzynnik(t.sb, 'f1'), { ok: true });
  assert.deepStrictEqual(t.wywolania.filter((w) => w[0] === 'unenroll'), [['unenroll', { factorId: 'f1' }]]);
});

/* ── 4. krok kodu na stronach logowania ───────────────────────────────── */
test('(11) krokKodu: Enter i „Zatwierdź” weryfikują; sukces woła naSukces; błąd pokazuje komunikat i czyści pole; „Użyj innego konta” woła naAnuluj', async () => {
  const t = zaladuj({ czynniki: [F('f1', 'Telefon')], bladVerify: null });
  const kont = wezel('div'); let sukces = 0, anuluj = 0;
  const k = t.BM.krokKodu(kont, t.sb, 'f1', { naSukces: () => sukces++, naAnuluj: () => anuluj++ });
  assert.match(kont.textContent, /Kod z aplikacji/);
  assert.strictEqual(k.pole.attrs.autocomplete, 'one-time-code');
  assert.strictEqual(k.pole.inputMode, 'numeric');
  k.pole.value = '12'; przyciski(kont, 'Zatwierdź')[0].klik(); await ustal();
  assert.strictEqual(sukces, 0); assert.match(k.blad.textContent, /6 cyfr/);
  k.pole.value = '123456'; k.pole.zdarzenie('keydown', { key: 'Enter', preventDefault() {} }); await ustal();
  assert.strictEqual(sukces, 1);
  przyciski(kont, 'Użyj innego konta')[0].klik(); assert.strictEqual(anuluj, 1);
  const z = zaladuj({ czynniki: [F('f1', 'Telefon')], bladVerify: { code: 'mfa_verification_failed', message: 'Invalid TOTP code entered' } });
  const kont2 = wezel('div'); let s2 = 0;
  const k2 = z.BM.krokKodu(kont2, z.sb, 'f1', { naSukces: () => s2++ });
  k2.pole.value = '999999'; przyciski(kont2, 'Zatwierdź')[0].klik(); await ustal();
  assert.strictEqual(s2, 0); assert.match(k2.blad.textContent, /Zły kod/); assert.strictEqual(k2.pole.value, '');
});
function bramkaZStrony(html) {
  const a = html.indexOf('// ── DRUGI SKŁADNIK (blizna-611a'), b = html.indexOf('// ── POTWIERDZENIE E-MAILA (blizna-573)');
  assert.ok(a > 0 && b > a);
  return html.slice(a, b);
}
for (const [nazwa, html] of [['login.html', LOGIN], ['index.html', INDEX]]) {
  test('(12) ' + nazwa + ': bramka redirectUser na atrapach: wymagany kod = ukryte formularze i krok kodu, po kodzie przejście; bez wymogu albo bez modułu: przejście od razu', async () => {
    const kod = bramkaZStrony(html);
    function srodowisko(mfa) {
      const el = {}; const id = (i) => (el[i] = el[i] || { style: {}, className: '' });
      const klasy = new Set(['loading', 'show-hero']);
      const dok = { getElementById: id, querySelector: () => id('tabs'), body: { classList: { remove: (k) => klasy.delete(k) } } };
      const przejscia = []; let alert = 0, wylogowano = 0, przeladowano = 0;
      const okno = { BM_MFA: mfa };
      const linia = html.match(/async function redirectUser\(user\) \{\n(  if \(window\.BM_MFA && await mfaZatrzymuje\(user\)\) return;)/)[1];
      const fn = new Function('window', 'document', 'sb', 'przejdzDalej', 'hideAlert', 'location', 'logoutSession', kod + '\nasync function redirectUser(user) {\n' + linia + '\n  return przejdzDalej(user);\n}\nreturn { redirectUser, pokazKrokMfa };');
      const api = fn(okno, dok, {}, (u) => przejscia.push(u), () => { alert++; }, { reload: () => { przeladowano++; } }, async () => { wylogowano++; });
      return { api, el, przejscia, klasy, stan: () => ({ wylogowano, przeladowano }) };
    }
    let przekazane = null;
    const mfaWymaga = { czyWymagaKodu: async () => ({ wymaga: true, factorId: 'f1' }), krokKodu: (k, sb, f, o) => { przekazane = { f, o }; } };
    const a = srodowisko(mfaWymaga);
    await a.api.redirectUser({ id: 'u1' });
    assert.deepStrictEqual(a.przejscia, [], 'przed kodem nie przechodzi dalej');
    assert.strictEqual(przekazane.f, 'f1');
    for (const i of ['form-login', 'form-register', 'form-reset', 'success-state', 'session-banner']) assert.strictEqual(a.el[i].style.display, 'none', i);
    assert.strictEqual(a.el['mfa-krok'].style.display, 'block');
    assert.ok(!a.klasy.has('loading') && !a.klasy.has('show-hero'));
    mfaWymaga.czyWymagaKodu = async () => ({ wymaga: false, factorId: 'f1' });   /* po poprawnym kodzie sesja ma aal2 */
    await przekazane.o.naSukces(); assert.deepStrictEqual(a.przejscia, [{ id: 'u1' }]);
    await przekazane.o.naAnuluj(); assert.deepStrictEqual(a.stan(), { wylogowano: 1, przeladowano: 1 });
    const b = srodowisko({ czyWymagaKodu: async () => ({ wymaga: false, factorId: null }), krokKodu: () => assert.fail('bez wymogu nie pokazuje kroku') });
    await b.api.redirectUser({ id: 'u2' }); assert.deepStrictEqual(b.przejscia, [{ id: 'u2' }]);
    const c = srodowisko(undefined);
    await c.api.redirectUser({ id: 'u3' }); assert.deepStrictEqual(c.przejscia, [{ id: 'u3' }], 'bez modułu strona działa jak dotąd');
  });
}

/* ── 5. karta Bezpieczeństwo ──────────────────────────────────────────── */
test('(13) karta: status 0, 1 i 2 urządzeń; lista zweryfikowanych z datą; niedokończone niewidoczne', async () => {
  const stany = [[[], /Wyłączone/], [[F('a', 'Telefon')], /Włączone na 1 urządzeniu/], [[F('a', 'Telefon'), F('b', 'Komputer'), F('c', 'Niedokończone', 'unverified')], /włączone, 2 urządzenia/]];
  for (const [cz, wzor] of stany) {
    const t = zaladuj({ czynniki: cz }); const kont = wezel('div');
    await t.BM.panelBezpieczenstwa(kont, t.sb, {}).odswiez();
    assert.match(kont.textContent, wzor);
    assert.ok(!/Niedokończone/.test(kont.textContent));
    assert.strictEqual(kont.wszystkie((e) => maKlase(e, 'mfa-wiersz')).length, cz.filter((f) => f.status === 'verified').length);
  }
  const t = zaladuj({ czynniki: [F('a', 'Telefon')] }); const kont = wezel('div');
  await t.BM.panelBezpieczenstwa(kont, t.sb, {}).odswiez();
  assert.match(kont.textContent, /dodane 10\.12\.2026/);
  assert.match(kont.textContent, /Kodów zapasowych system nie ma/);
});
test('(14) karta: Dodaj urządzenie pokazuje QR (img.src), klucz tekstem i pole; poprawny kod dodaje urządzenie i odświeża listę; Anuluj usuwa niedokończony zapis', async () => {
  const t = zaladuj({ czynniki: [F('a', 'Telefon')] }); const kont = wezel('div'); const kom = [];
  const p = t.BM.panelBezpieczenstwa(kont, t.sb, { komunikat: (x) => kom.push(x) });
  await p.odswiez();
  przyciski(kont, 'Dodaj urządzenie')[0].klik(); await ustal();
  const img = kont.wszystkie((e) => e.tag === 'img')[0];
  assert.match(img.src, /^data:image\/svg\+xml/); assert.ok(img.alt);
  assert.match(kont.textContent, /JBSWY3DPEHPK3PXP/);
  const wej = kont.wszystkie((e) => e.tag === 'input')[0];
  wej.value = '123456'; przyciski(kont, 'Potwierdź')[0].klik(); await ustal();
  assert.deepStrictEqual(t.wywolania.find((w) => w[0] === 'verify')[1], { factorId: 'nowy-1', challengeId: 'ch-1', code: '123456' });
  assert.deepStrictEqual(kom, ['Urządzenie dodane']);
  assert.match(kont.textContent, /włączone, 2 urządzenia/);
  const t2 = zaladuj({ czynniki: [F('a', 'Telefon')] }); const kont2 = wezel('div');
  await t2.BM.panelBezpieczenstwa(kont2, t2.sb, {}).odswiez();
  przyciski(kont2, 'Dodaj urządzenie')[0].klik(); await ustal();
  przyciski(kont2, 'Anuluj')[0].klik(); await ustal();
  assert.ok(t2.wywolania.some((w) => w[0] === 'unenroll' && w[1].factorId === 'nowy-1'));
  assert.ok(!t2.czynniki().some((f) => f.id === 'nowy-1'));
});
test('(15) karta: zły kod przy dodawaniu = komunikat i pole puste, urządzenie nie dodane; Usuń pyta (czerwone) i dopiero potem woła unenroll', async () => {
  const t = zaladuj({ czynniki: [F('a', 'Telefon')], bladVerify: { code: 'mfa_verification_failed', message: 'Invalid TOTP code entered' } }); const kont = wezel('div');
  await t.BM.panelBezpieczenstwa(kont, t.sb, {}).odswiez();
  przyciski(kont, 'Dodaj urządzenie')[0].klik(); await ustal();
  const wej = kont.wszystkie((e) => e.tag === 'input')[0]; wej.value = '000000'; przyciski(kont, 'Potwierdź')[0].klik(); await ustal();
  assert.match(kont.textContent, /Zły kod/); assert.strictEqual(wej.value, '');
  const pytania = []; const u = zaladuj({ czynniki: [F('a', 'Telefon'), F('b', 'Komputer')] }); const kont2 = wezel('div');
  const odp = { v: false };
  await u.BM.panelBezpieczenstwa(kont2, u.sb, { potwierdz: (tekst, o) => { pytania.push([tekst, o]); return Promise.resolve(odp.v); } }).odswiez();
  przyciski(kont2, 'Usuń')[0].klik(); await ustal();
  assert.strictEqual(u.wywolania.filter((w) => w[0] === 'unenroll').length, 0, 'Anuluj w pytaniu nic nie usuwa');
  assert.deepStrictEqual(pytania[0][1], { tak: 'Usuń', niebezpieczne: true });
  assert.match(pytania[0][0], /Telefon/);
  odp.v = true; przyciski(kont2, 'Usuń')[0].klik(); await ustal();
  assert.deepStrictEqual(u.wywolania.filter((w) => w[0] === 'unenroll'), [['unenroll', { factorId: 'a' }]]);
});
