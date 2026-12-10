// Blizna #573 (10.12.2026) — rejestracja gotowa na potwierdzenie maila (przełącznik „Confirm email” w Supabase włącza Filip po wdrożeniu tej paczki).
//   1. signUp w index.html i login.html z emailRedirectTo na index.html (strona z sesją sama przeprowadza dalej, jak po rejestracji bez potwierdzenia);
//   2. bez sesji po rejestracji: ekran „Sprawdź skrzynkę” z adresem i „Wyślij link jeszcze raz” (auth.resend, odliczanie 60 s);
//   3. logowanie przy niepotwierdzonym mailu: zwykłe zdanie i ten sam przycisk zamiast surowego błędu;
//   4. przy wyłączonym potwierdzaniu (jest sesja) wszystko jak dotąd.
// Testy biorą prawdziwy kod stron (wycięty ze źródła) i prawdziwy js/potwierdzenie-maila.js; podstawione tylko klient bazy, DOM i zegar.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/potwierdzenie-maila.js');
const STRONY = { 'index.html': czytaj('index.html'), 'login.html': czytaj('login.html') };
const plain = (x) => JSON.parse(JSON.stringify(x));
const ORIGIN = 'https://biegamy.run';

/** Atrapa świata: DOM z elementami na żądanie, zegar ręczny, klient bazy z zapisem wywołań. */
function swiat(plik, { signUp, signIn, resend, hash = '' } = {}) {
  const zrodlo = STRONY[plik];
  const od = zrodlo.indexOf('// ── POTWIERDZENIE E-MAILA (blizna-573)'), doo = zrodlo.indexOf('// ── FORGOT PASSWORD');
  assert.ok(od > 0 && doo > od, plik + ': fragment kodu');
  const kod = zrodlo.slice(od, zrodlo.indexOf('// ── TAB SWITCH', od)) + zrodlo.slice(zrodlo.indexOf('// ── TAB SWITCH', od), doo);
  const el = {}; const zegar = { t: 1e12, kolejka: [], id: 0 }; const wywolania = { signUp: [], signIn: [], resend: [] }; const log = { replace: [], redirect: [], pamiec: new Map() };
  const dom = (id) => el[id] || (el[id] = { id, style: { display: '' }, textContent: '', className: '', value: '', checked: false, disabled: false, innerHTML: '', focus() {}, classList: { add() {}, remove() {}, contains: () => false } });
  const ctx = vm.createContext({ console, Promise, JSON, Math, Array, String, Number, Object, RegExp, Error, Set, Map, isNaN });
  ctx.Date = class extends Date { static now() { return zegar.t; } constructor(...a) { super(...(a.length ? a : [zegar.t])); } };
  ctx.setTimeout = (f, ms) => { const id = ++zegar.id; zegar.kolejka.push({ id, f, do: zegar.t + ms }); return id; };
  ctx.clearTimeout = (id) => { zegar.kolejka = zegar.kolejka.filter((x) => x.id !== id); };
  ctx.window = ctx; ctx.globalThis = ctx;
  ctx.location = { origin: ORIGIN, hash, search: '', replace: (u) => log.replace.push(u) }; ctx.window.location = ctx.location;
  ctx.localStorage = { setItem: (k, v) => log.pamiec.set(k, String(v)), getItem: (k) => (log.pamiec.has(k) ? log.pamiec.get(k) : null), removeItem: (k) => log.pamiec.delete(k) };
  ctx.document = { getElementById: dom, querySelector: (s) => (/success-title/.test(s) ? dom('tytul') : dom(s)), querySelectorAll: () => [] };
  ctx.sb = { auth: {
    signUp: async (a) => { wywolania.signUp.push(plain(a)); return signUp ? signUp(a) : { data: { session: null, user: { identities: [{}] } }, error: null }; },
    signInWithPassword: async (a) => { wywolania.signIn.push(plain(a)); return signIn ? signIn(a) : { data: { user: { id: 'u', user_metadata: { role: 'athlete' } } }, error: null }; },
    resend: async (a) => { wywolania.resend.push(plain(a)); return resend ? resend(a) : { data: {}, error: null }; } } };
  ctx.selectedRole = 'athlete'; ctx.currentTab = 'register';
  ctx.redirectUser = (u) => log.redirect.push(u && u.id); ctx.celZawodnika = (ob) => (ob ? 'zawodnik.html?onboarding=1' : 'zawodnik.html');
  ctx.event = { target: { classList: { add() {} } } };
  vm.runInContext(MODUL, ctx);
  vm.runInContext(kod + '\nthis.f = { register, login, wyslijLinkPonownie, wrocDoRejestracji, switchTab, _wysylkaRejestracji, _wysylkaLogowania };', ctx);
  const pole = (id, v) => { dom(id).value = v; };
  pole('reg-name', 'Jan Kowalski'); pole('reg-email', 'jan@kowalski.pl'); pole('reg-password', 'haslo1234'); dom('reg-terms').checked = true; pole('login-email', 'jan@kowalski.pl'); pole('login-password', 'haslo1234');
  const uplyw = (ms) => { const cel = zegar.t + ms; for (;;) { const nast = zegar.kolejka.filter((x) => x.do <= cel).sort((a, b) => a.do - b.do)[0]; if (!nast) break; zegar.t = Math.max(zegar.t, nast.do); zegar.kolejka = zegar.kolejka.filter((x) => x !== nast); nast.f(); } zegar.t = cel; };
  return { ctx, f: ctx.f, dom, wywolania, log, uplyw, zegar };
}
const TEKST_SKRZYNKA = 'Wysłaliśmy link potwierdzający na adres jan@kowalski.pl. Kliknij go, a zalogujemy Cię i przeniesiemy dalej.';

test('(1) moduł: adres powrotu, błędy rejestracji, logowania i wysyłki po polsku; surowy angielski nie wycieka', () => {
  const s = swiat('index.html'); const M = s.ctx.BM_POTWIERDZENIE;
  assert.equal(M.adresPowrotu('https://biegamy.run'), 'https://biegamy.run/index.html'); assert.equal(M.adresPowrotu('https://biegamy.run/'), 'https://biegamy.run/index.html'); assert.equal(M.ODSTEP_S, 60);
  assert.equal(M.adresZajety({ user: { identities: [] } }), true); assert.equal(M.adresZajety({ user: { identities: [{}] } }), false); assert.equal(M.adresZajety({ user: {} }), false); assert.equal(M.adresZajety(null), false);
  assert.match(M.bladRejestracji({ message: 'User already registered' }), /już zarejestrowany/); assert.match(M.bladRejestracji({ code: 'user_already_exists', message: 'x' }), /już zarejestrowany/);
  assert.match(M.bladRejestracji({ message: 'Password should be at least 6 characters' }), /co najmniej 6 znaków/); assert.match(M.bladRejestracji({ message: 'Email rate limit exceeded' }), /Za dużo prób/); assert.match(M.bladRejestracji({ status: 429, message: '' }), /Za dużo prób/);
  const nie = M.bladLogowania({ message: 'Email not confirmed' });
  assert.deepEqual(plain(nie), { tekst: 'Ten adres e-mail nie został jeszcze potwierdzony. Kliknij link w wiadomości, którą wysłaliśmy, albo wyślij go jeszcze raz.', ponownie: true });
  assert.equal(M.bladLogowania({ code: 'email_not_confirmed', message: 'cokolwiek' }).ponownie, true);
  assert.deepEqual(plain(M.bladLogowania({ message: 'Invalid login credentials' })), { tekst: 'Nieprawidłowy e-mail lub hasło', ponownie: false });
  assert.deepEqual(plain(M.bladLogowania({ message: 'Too many requests' })), { tekst: 'Za dużo prób — poczekaj chwilę', ponownie: false });
  assert.equal(M.bladLogowania({ message: 'Inny błąd' }).ponownie, false);
  assert.match(M.bladWysylki({ message: 'For security purposes, you can only request this after 45 seconds.' }), /Za dużo prób/); assert.match(M.bladWysylki({ message: 'TypeError: Failed to fetch' }), /Brak połączenia/);
  assert.match(M.bladWysylki({ message: 'Email already confirmed' }), /już potwierdzony/); assert.equal(M.bladWysylki({ message: 'coś dziwnego po angielsku' }), 'Nie udało się wysłać linku. Spróbuj za chwilę.');
  assert.equal(M.tekstPrzycisku(0), 'Wyślij link jeszcze raz'); assert.equal(M.tekstPrzycisku(45), 'Wyślij ponownie (45 s)');
});

test('(2) przycisk „Wyślij link jeszcze raz”: po rejestracji czeka 60 s, odlicza co sekundę, wysyła auth.resend z adresem powrotu, po wysłaniu znów odlicza; bez dubli', async () => {
  const p = { disabled: false, textContent: '' }; const info = []; const wyw = []; let t = 1e12; const zegar = []; let n = 0;
  const M = swiat('index.html').ctx.BM_POTWIERDZENIE;
  const w = M.wysylka({ sb: { auth: { resend: async (a) => { wyw.push(plain(a)); return { error: null }; } } }, email: () => ' jan@kowalski.pl ', powrot: ORIGIN + '/index.html', przycisk: p, info: (x, r) => info.push([x, r]),
    teraz: () => t, ustaw: (f, ms) => { zegar.push({ id: ++n, f, do: t + ms }); return n; }, zdejmij: (id) => { const i = zegar.findIndex((z) => z.id === id); if (i >= 0) zegar.splice(i, 1); } });
  const uplyw = (ms) => { const cel = t + ms; for (;;) { zegar.sort((a, b) => a.do - b.do); const z = zegar[0]; if (!z || z.do > cel) break; zegar.shift(); t = z.do; z.f(); } t = cel; };
  w.start(); assert.equal(p.disabled, true); assert.equal(p.textContent, 'Wyślij ponownie (60 s)');
  await w.klik(); assert.equal(wyw.length, 0, 'w trakcie odliczania klik nic nie wysyła');
  uplyw(15000); assert.equal(p.textContent, 'Wyślij ponownie (45 s)'); uplyw(44000); assert.equal(p.disabled, true); assert.equal(p.textContent, 'Wyślij ponownie (1 s)');
  uplyw(1000); assert.equal(p.disabled, false); assert.equal(p.textContent, 'Wyślij link jeszcze raz'); assert.equal(zegar.length, 0, 'po odliczeniu zegar się zatrzymuje');
  const a = w.klik(), b = w.klik(); const [ra, rb] = await Promise.all([a, b]);
  assert.deepEqual(wyw, [{ type: 'signup', email: 'jan@kowalski.pl', options: { emailRedirectTo: ORIGIN + '/index.html' } }], 'jedno wysłanie, adres bez spacji, ten sam adres powrotu co przy rejestracji'); assert.equal(ra, true); assert.equal(rb, false);
  assert.deepEqual(info.at(-1), ['Wysłaliśmy link jeszcze raz na adres jan@kowalski.pl. Zajrzyj też do SPAM-u.', 'success']); assert.equal(p.disabled, true); assert.match(p.textContent, /60 s/);
});

test('(3) przycisk bez start() (logowanie): pierwsze kliknięcie działa od razu; błąd limitu daje zdanie i odliczanie, inny błąd tylko zdanie; pusty adres nie woła bazy', async () => {
  const p = { disabled: false, textContent: '' }; const info = []; let t = 1e12; let wyw = 0; let odp = { error: { message: 'For security purposes, you can only request this after 30 seconds.', status: 429 } };
  const M = swiat('index.html').ctx.BM_POTWIERDZENIE; let adres = '';
  const w = M.wysylka({ sb: { auth: { resend: async () => { wyw++; return odp; } } }, email: () => adres, powrot: 'x', przycisk: p, info: (x, r) => info.push([x, r]), teraz: () => t, ustaw: () => 1, zdejmij: () => {} });
  assert.equal(await w.klik(), false); assert.equal(wyw, 0); assert.deepEqual(info.at(-1), ['Wpisz adres e-mail.', 'error']);
  adres = 'a@b.pl'; assert.equal(await w.klik(), false); assert.equal(wyw, 1); assert.deepEqual(info.at(-1), ['Za dużo prób. Poczekaj chwilę i spróbuj jeszcze raz.', 'error']); assert.equal(p.disabled, true, 'po limicie odliczanie');
  t += 61000; w.rysuj(); assert.equal(p.disabled, false);
  odp = { error: { message: 'Failed to fetch' } }; assert.equal(await w.klik(), false); assert.deepEqual(info.at(-1), ['Brak połączenia z internetem. Spróbuj jeszcze raz.', 'error']); assert.equal(p.disabled, false, 'błąd sieci: bez blokady, można ponowić');
  const rzuca = M.wysylka({ sb: { auth: { resend: () => { throw new Error('boom'); } } }, email: () => 'a@b.pl', powrot: 'x', przycisk: { disabled: false, textContent: '' }, info: (x) => info.push(x), teraz: () => t, ustaw: () => 1, zdejmij: () => {} });
  assert.equal(await rzuca.klik(), false); assert.equal(info.at(-1), 'Brak połączenia z internetem. Spróbuj jeszcze raz.');
});

for (const plik of ['index.html', 'login.html']) {
  test('(4) ' + plik + ' — potwierdzanie WŁĄCZONE (brak sesji po signUp): ekran „Sprawdź skrzynkę” z adresem, przycisk z odliczaniem, emailRedirectTo na index.html, bez przekierowania', async () => {
    const s = swiat(plik); await s.f.register();
    assert.equal(s.wywolania.signUp.length, 1);
    assert.deepEqual(s.wywolania.signUp[0], { email: 'jan@kowalski.pl', password: 'haslo1234', options: { data: { full_name: 'Jan Kowalski', role: 'athlete' }, emailRedirectTo: ORIGIN + '/index.html' } });
    assert.equal(s.dom('tytul').textContent, 'Sprawdź skrzynkę'); assert.equal(s.dom('success-msg').textContent, TEKST_SKRZYNKA); assert.equal(s.dom('success-state').style.display, 'block'); assert.equal(s.dom('form-register').style.display, 'none');
    assert.equal(s.dom('sk-wysylka').style.display, 'block'); assert.equal(s.dom('btn-resend').disabled, true); assert.equal(s.dom('btn-resend').textContent, 'Wyślij ponownie (60 s)');
    s.uplyw(1500); assert.deepEqual(s.log.replace, [], 'bez sesji nie ma przekierowania'); assert.equal(s.log.pamiec.get('biegamy_needs_onboarding'), '1', 'onboarding po linku rozpozna flaga w localStorage');
    assert.ok(s.log.pamiec.has('terms_accepted_at_pending'), 'zgoda na regulamin przeżywa round-trip przez maila');
    s.uplyw(60000); assert.equal(s.dom('btn-resend').disabled, false);
    await s.f.wyslijLinkPonownie('rejestracja');
    assert.deepEqual(s.wywolania.resend, [{ type: 'signup', email: 'jan@kowalski.pl', options: { emailRedirectTo: ORIGIN + '/index.html' } }]);
    assert.match(s.dom('sk-info').textContent, /Wysłaliśmy link jeszcze raz na adres jan@kowalski.pl/); assert.equal(s.dom('btn-resend').disabled, true);
    s.f.wrocDoRejestracji(); assert.equal(s.dom('form-register').style.display, 'block'); assert.equal(s.dom('success-state').style.display, 'none'); assert.equal(s.dom('sk-wysylka').style.display, 'none', 'zły adres: powrót do formularza');
  });

  test('(5) ' + plik + ' — potwierdzanie WYŁĄCZONE (jest sesja po signUp): jak dotąd, „Gotowe!”, przekierowanie po 1,5 s, bez ekranu skrzynki i bez przycisku', async () => {
    const s = swiat(plik, { signUp: async () => ({ data: { session: { access_token: 't' }, user: { identities: [{}] } }, error: null }) }); await s.f.register();
    assert.equal(s.wywolania.signUp[0].options.emailRedirectTo, ORIGIN + '/index.html', 'adres powrotu jest też przy wyłączonym potwierdzaniu (nic nie szkodzi)');
    assert.equal(s.dom('tytul').textContent, 'Gotowe!'); assert.equal(s.dom('success-msg').textContent, 'Witaj, Jan Kowalski! Konto zawodnika zostało utworzone.'); assert.equal(s.dom('success-redirect').textContent, 'Przekierowuję...');
    assert.equal(s.dom('sk-wysylka').style.display, 'none'); assert.deepEqual(s.log.replace, []); assert.equal(s.zegar.kolejka.length, 1, 'jeden zegar: przekierowanie');
    s.uplyw(1500); assert.deepEqual(s.log.replace.length ? s.log.replace : plain(s.log.replace), s.log.replace);
    if (plik === 'index.html') assert.deepEqual(s.log.replace, ['zawodnik.html?onboarding=1']);
    assert.equal(s.wywolania.resend.length, 0);
  });

  test('(6) ' + plik + ' — adres już zarejestrowany przy włączonym potwierdzaniu (Supabase oddaje użytkownika bez tożsamości, bez maila): zdanie zamiast ekranu skrzynki', async () => {
    const s = swiat(plik, { signUp: async () => ({ data: { session: null, user: { identities: [] } }, error: null }) }); await s.f.register();
    assert.match(s.dom('alert-box').textContent, /już zarejestrowany/); assert.notEqual(s.dom('success-state').style.display, 'block'); assert.equal(s.dom('sk-wysylka').style.display, ''); assert.equal(s.log.pamiec.has('biegamy_needs_onboarding'), false);
    const blad = swiat(plik, { signUp: async () => ({ data: {}, error: { message: 'User already registered' } }) }); await blad.f.register(); assert.match(blad.dom('alert-box').textContent, /już zarejestrowany/);
  });

  test('(7) ' + plik + ' — logowanie: niepotwierdzony mail = zwykłe zdanie i przycisk ponownego wysłania (z adresu z pola logowania); inne błędy bez przycisku; udane logowanie jak dotąd', async () => {
    const s = swiat(plik, { signIn: async () => ({ data: {}, error: { message: 'Email not confirmed', code: 'email_not_confirmed' } }) }); await s.f.login();
    assert.equal(s.dom('alert-box').textContent, 'Ten adres e-mail nie został jeszcze potwierdzony. Kliknij link w wiadomości, którą wysłaliśmy, albo wyślij go jeszcze raz.'); assert.doesNotMatch(s.dom('alert-box').textContent, /Email not confirmed/);
    assert.equal(s.dom('login-ponownie').style.display, 'block'); assert.equal(s.dom('btn-resend-login').disabled, false, 'pierwsze wysłanie od razu');
    await s.f.wyslijLinkPonownie('logowanie');
    assert.deepEqual(s.wywolania.resend, [{ type: 'signup', email: 'jan@kowalski.pl', options: { emailRedirectTo: ORIGIN + '/index.html' } }]); assert.match(s.dom('alert-box').textContent, /Wysłaliśmy link jeszcze raz na adres jan@kowalski.pl/);
    assert.equal(s.dom('btn-resend-login').disabled, true); assert.match(s.dom('btn-resend-login').textContent, /60 s/);
    await s.f.login(); assert.equal(s.dom('login-ponownie').style.display, 'block', 'kolejna nieudana próba: przycisk znów pokazany');
    const zle = swiat(plik, { signIn: async () => ({ data: {}, error: { message: 'Invalid login credentials' } }) }); await zle.f.login();
    assert.equal(zle.dom('alert-box').textContent, 'Nieprawidłowy e-mail lub hasło'); assert.notEqual(zle.dom('login-ponownie').style.display, 'block');
    const ok = swiat(plik); await ok.f.login(); assert.deepEqual(ok.log.redirect, ['u'], 'udane logowanie: przekierowanie jak dotąd'); assert.notEqual(ok.dom('login-ponownie').style.display, 'block');
    ok.f.switchTab('login'); assert.equal(ok.dom('login-ponownie').style.display, 'none');
  });
}

test('(8) kształt stron i plików: moduł ładowany przed kodem strony, przyciski i napisy w znacznikach, sw.js nietknięty, bez surowego „Potwierdź e-mail przed logowaniem”', () => {
  const idx = STRONY['index.html'], log = STRONY['login.html'];
  assert.ok(idx.indexOf('<script src="sb.js"></script>\n<script src="js/potwierdzenie-maila.js"></script>') > 0, 'index.html: po sb.js, przed kodem strony');
  assert.ok(log.indexOf('<script src="js/potwierdzenie-maila.js"></script>\n<script>\n// ── SUPABASE INIT') > 0, 'login.html: przed kodem strony');
  for (const [p, h] of [['index.html', idx], ['login.html', log]]) {
    assert.match(h, /id="btn-resend" type="button" onclick="wyslijLinkPonownie\('rejestracja'\)">Wyślij link jeszcze raz</, p); assert.match(h, /id="btn-resend-login" type="button" onclick="wyslijLinkPonownie\('logowanie'\)">Wyślij link jeszcze raz</, p);
    assert.match(h, /id="sk-wysylka" style="display:none;"/, p); assert.match(h, /id="login-ponownie" style="display:none;"/, p); assert.match(h, /Wpisałem zły adres/, p);
    assert.doesNotMatch(h, /Potwierdź e-mail przed logowaniem/, p); assert.doesNotMatch(h, /kliknij link aktywacyjny/, p); assert.match(h, /emailRedirectTo: _powrot\(\)/, p);
    assert.match(h, /\.btn:disabled\{opacity:0\.6/, p + ': wyłączony przycisk widać jako wyłączony');
  }
  assert.match(idx, /window\.wyslijLinkPonownie = wyslijLinkPonownie;/); assert.match(idx, /window\.wrocDoRejestracji = wrocDoRejestracji;/);
  assert.match(idx, /error_code=otp_expired\|error=access_denied/, 'wygasły link z maila: zdanie zamiast pustej strony');
  assert.doesNotMatch(czytaj('sw.js'), /potwierdzenie-maila/, 'sw.js nietknięty: skrypt ładuje się jak każdy podzasób'); assert.ok(!MODUL.includes('import ') && !MODUL.includes('export '));
});

test('(9) wygasły albo zużyty link z maila na index.html: hash z błędem daje zdanie, hash znika, formularz logowania jest dostępny', () => {
  const kod = (() => { const a = STRONY['index.html'].indexOf("if (/error_code=otp_expired"), b = STRONY['index.html'].indexOf('checkSession(); // od razu', a); assert.ok(a > 0 && b > a); return STRONY['index.html'].slice(a, b); })();
  const wyniki = [];
  for (const hash of ['#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', '#access_token=abc&type=signup', '']) {
    const al = { textContent: '', className: '' }; const zam = []; let zastap = null;
    const ctx = vm.createContext({ location: { hash, pathname: '/index.html', search: '' }, history: { replaceState: (a, b, u) => { zastap = u; } }, localStorage: { setItem() {} }, document: { body: { classList: { remove: (c) => zam.push(c) } } }, showAlert: (m) => { al.textContent = m; } });
    vm.runInContext(kod, ctx); wyniki.push({ hash: hash.slice(0, 12), alert: al.textContent, zastap, zam });
  }
  assert.match(wyniki[0].alert, /wygasł albo został już użyty/); assert.equal(wyniki[0].zastap, '/index.html'); assert.deepEqual(wyniki[0].zam, ['show-hero']);
  assert.equal(wyniki[1].alert, '', 'poprawny link z tokenem: bez komunikatu, sesję przeprowadza checkSession'); assert.equal(wyniki[2].alert, '');
});
