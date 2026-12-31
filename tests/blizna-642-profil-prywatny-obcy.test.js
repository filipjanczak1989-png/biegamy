// Blizna #642 (28.12.2026) — profil prywatny OBCEJ osoby + zaproszenia od prywatnych profili.
//
//   Stan sprzed poprawki: zaproszenie od osoby z is_public = false pokazywało adresatowi pusty profil („?”, kreski, 0 treningów),
//   bo cudzy prywatny profil (nie podopieczny) dawał privCheck = null i warunek kłódki go nie łapał; w zakładce Znajomi wiersz
//   takiego zaproszenia znikał, bo public_athletes nie oddaje prywatnych. Teraz: kłódka, imię i awatar z wizytowka_relacji
//   (tylko gdy jest wiersz friendships), bez funkcji „Biegacz”, wiersz zaproszenia zawsze.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8').replace(/\r\n/g, '\n');
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const funkcja = (nazwa, async_) => { const i = P.indexOf((async_ ? 'async function ' : 'function ') + nazwa + '('); assert.ok(i >= 0, nazwa); return P.slice(i, P.indexOf('\n}\n', i) + 3); };

const blokPrywatnosci = () => {
  const i = P.indexOf('const [{ data: pubRow }, { data: podRow }]'), j = P.indexOf("      await loadFriendStatus();\n      renderActionBtns();\n      return;\n    }\n", i);
  assert.ok(i > 0 && j > i, 'blok sprawdzenia prywatności cudzego profilu');
  return P.slice(i, j) + "      await loadFriendStatus();\n      renderActionBtns();\n      return;\n    }\n";
};

const atrapaStrony = () => {
  const el = {}, zapis = { wstawiono: [], wywolania: [] };
  const element = (id) => (el[id] = el[id] || { style: {}, textContent: '', src: '', insertAdjacentHTML(_, h) { zapis.wstawiono.push(h); } });
  const document = {
    title: '',
    getElementById: element,
    querySelector: (s) => element(s),
    querySelectorAll: () => [],
  };
  return { el, zapis, document };
};

const uruchomPrywatnosc = async (rpc) => {
  const { el, zapis, document } = atrapaStrony();
  const sb = {
    from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }), maybeSingle: async () => ({ data: null }) }) }) }),
    rpc: async (nazwa, arg) => { zapis.wywolania.push([nazwa, arg]); return rpc(nazwa, arg); },
  };
  const f = new AsyncFunction('sb', '_targetId', '_myUserId', 'document', 'ikHtml', 'loadFriendStatus', 'renderActionBtns', 'var _canSeeFull;\n' + blokPrywatnosci() + '\nreturn "dalej";');
  const wynik = await f(sb, 'OBCY', 'JA', document, () => '[klodka]', async () => { zapis.status = true; }, () => { zapis.przyciski = true; });
  return { el, zapis, document, wynik };
};

test('(a) prywatny obcy bez wiersza w public_athletes i bez podRow: kłódka, imię z wizytowka_relacji, bez liczb, przyciski zaproszenia', async () => {
  const { el, zapis, document, wynik } = await uruchomPrywatnosc(async () => ({ data: [{ id: 'OBCY', full_name: 'Anna Nowak', avatar_url: 'https://x.test/a.jpg' }], error: null }));
  assert.equal(wynik, undefined, 'kończy ścieżkę przez return, nie ładuje pustego szkieletu');
  assert.deepEqual(zapis.wywolania, [['wizytowka_relacji', { p_ids: ['OBCY'] }]]);
  assert.equal(el['profile-name'].textContent, 'Anna Nowak');
  assert.equal(document.title, 'Anna Nowak · BiegaMy');
  assert.equal(el['av-initials'].textContent, 'AN');
  assert.equal(el['av-img'].src, 'https://x.test/a.jpg');
  assert.equal(el['av-img'].style.display, 'block');
  assert.equal(el['.profile-stats'].style.display, 'none', 'kreski zamiast liczb ukryte');
  assert.equal(el['ps-followers-item'].style.display, 'none');
  assert.ok(zapis.wstawiono.join('').includes('Profil prywatny') && zapis.wstawiono.join('').includes('[klodka]'));
  assert.ok(zapis.status && zapis.przyciski, 'status znajomości i przyciski rysowane');
  const rysuj = (status) => { const w = { innerHTML: null }; new Function('document', '_isOwnProfile', '_friendStatus', '_isFollowing', 'function ikHtml(n) { return ""; }\n' + funkcja('renderActionBtns') + 'renderActionBtns();')({ getElementById: () => w }, false, status, false); return w.innerHTML; };
  assert.match(rysuj('pending_received'), /Akceptuj zaproszenie/);
  assert.match(rysuj('pending_received'), /Odrzuć/);
});

test('(b) bez funkcji RPC (błąd, brak, wyjątek): „Biegacz”, kłódka i bez wyjątku', async () => {
  for (const rpc of [async () => ({ data: null, error: { message: 'function does not exist' } }), async () => ({ data: [], error: null }), async () => { throw new Error('404'); }]) {
    const { el, zapis, wynik } = await uruchomPrywatnosc(rpc);
    assert.equal(wynik, undefined);
    assert.equal(el['profile-name'].textContent, 'Biegacz');
    assert.equal(el['av-initials'].textContent, 'B');
    assert.ok(!el['av-img'] || el['av-img'].src === '', 'bez awatara');
    assert.ok(zapis.wstawiono.join('').includes('Profil prywatny'));
  }
});

test('(c) loadProfileFriends: zaproszenie od prywatnego profilu ma wiersz (imię z wizytowka_relacji albo „Biegacz”)', async () => {
  const uruchom = async (rpc) => {
    const el = (tag) => ({ tag, style: {}, dzieci: [], textContent: '', innerHTML: '', appendChild(c) { this.dzieci.push(c); return c; }, addEventListener() {}, setAttribute() {} });
    const kontener = el('div');
    const document = { getElementById: (id) => (id === 'profile-friends-content' ? kontener : el('x')), createElement: el };
    const zakolejka = (dane) => { const c = { select: () => c, eq: (k, v) => { if (k === 'status') c.status = v; return c; }, or: () => c, in: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (r) => r({ data: dane(c), error: null }) }; return c; };
    const sb = {
      from: (t) => zakolejka((c) => (t === 'friendships' && c.status === 'pending' ? [{ id: 'f1', requester_id: 'PRYW', addressee_id: 'JA', created_at: '2026-12-28' }] : [])),
      rpc: async (n, a) => rpc(n, a),
    };
    const window = { bmOfflineGdy: () => false, ikonyWTekscie: (b, t) => { b.textContent = t; } };
    const f = new AsyncFunction('document', 'sb', 'window', '_myId', '_targetId', 'openAthleteProfile', funkcja('loadProfileFriends', true) + '\nawait loadProfileFriends();');
    await f(document, sb, window, 'JA', 'JA', () => {});
    const teksty = []; const chodz = (n) => { if (n.textContent) teksty.push(n.textContent); (n.dzieci || []).forEach(chodz); }; chodz(kontener);
    return teksty;
  };
  const zFunkcja = await uruchom(async () => ({ data: [{ id: 'PRYW', full_name: 'Jan Prywatny', avatar_url: null }], error: null }));
  assert.ok(zFunkcja.includes('Jan Prywatny') && zFunkcja.some((t) => /Akceptuj/.test(t)), 'wiersz z imieniem i przyciskiem Akceptuj');
  const bezFunkcji = await uruchom(async () => ({ data: null, error: { message: 'brak funkcji' } }));
  assert.ok(bezFunkcji.includes('Biegacz') && bezFunkcji.some((t) => /Akceptuj/.test(t)), 'bez funkcji wiersz i tak jest, jako „Biegacz”');
});

test('(d) migracja: tylko id, full_name, avatar_url; tylko pending/accepted w friendships; bez blokad; pusty search_path; kontrola na początku; bez anon', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261285_wizytowka_relacji.sql'), 'utf8');
  const cialo = sql.slice(sql.indexOf('create or replace function public.wizytowka_relacji'), sql.indexOf('revoke all'));
  assert.match(cialo, /returns table \(id uuid, full_name text, avatar_url text\)/);
  assert.match(cialo, /language sql\nstable\nsecurity definer\nset search_path = ''\n/);
  assert.match(cialo, /from public\.friendships f/);
  assert.match(cialo, /where f\.status in \('pending', 'accepted'\)/, 'tylko zaproszenie oczekujące i znajomość');
  assert.match(cialo, /and not \(a\.id = any \(\(select public\.kontakt_zablokowani_moje\(\)\)::uuid\[\]\)\)/, 'blokada w którąkolwiek stronę');
  assert.match(cialo, /join public\.athletes ja on ja\.user_id = \(select auth\.uid\(\)\)/);
  assert.doesNotMatch(cialo, /search_path = public/, 'bez search_path z public (jak w C3)');
  const kontrola = sql.slice(sql.indexOf('begin;'), sql.indexOf('create or replace function'));
  assert.match(kontrola, /to_regprocedure\('public\.kontakt_zablokowani_moje\(\)'\) is null or to_regclass\('public\.friendships'\) is null/);
  assert.match(kontrola, /raise exception '20261285: .*nic nie zmienione'/, 'brak zależności = wyjątek przed jakąkolwiek zmianą');
  assert.ok(sql.indexOf('raise exception') < sql.indexOf('create or replace function'), 'kontrola przed funkcją');
  assert.match(sql, /revoke all on function public\.wizytowka_relacji\(uuid\[\]\) from public, anon;/);
  assert.match(sql, /grant execute on function public\.wizytowka_relacji\(uuid\[\]\) to authenticated;/);
});
