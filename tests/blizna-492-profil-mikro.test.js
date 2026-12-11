/* BLIZNA 492 (Filip 4.12, mikropaczka błędów z zwiadu profilu B): profil.html.
   (a) loadBadges nie rzuca, gdy w HTML nie ma #badges-section (nigdy nie było: odznaki żyją w odznaki.html);
   (b) „+ Znajomy” na liście znajomych: warunek `a.id !== _myId` (było `!a.id === _myId`, zawsze fałsz);
   (c) sendFriendRequest i acceptFriendRequest wstawiają powiadomienie friend_request / friend_accepted jak quickAddFriend i zawodnik.html — PO udanym zapisie
       znajomości (polityka notifications_insert_relacja z 20261231 wymaga wiersza friendships). Bez zmian w zawodnik.html. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const P = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8').replace(/\r\n/g, '\n');
const fn = (n) => { let a = P.indexOf('\nasync function ' + n + '(') + 1; if (a <= 0) a = P.indexOf('\nfunction ' + n + '(') + 1; assert.ok(a > 0, n); return P.slice(a, P.indexOf('\n}', a) + 2); };
const tyle = () => new Promise((r) => setImmediate(r));

function baza(zapisy, { friendshipsBlad = null, imie = 'Ola K.' } = {}) {
  const z = (t) => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { full_name: imie } }) }) }),
    insert: async (w) => { zapisy.push([t, 'insert', w]); return { error: t === 'friendships' ? friendshipsBlad : null }; },
    update: () => ({ eq: () => ({ eq: async () => { zapisy.push([t, 'update']); return { error: t === 'friendships' ? friendshipsBlad : null }; } }) }),
  });
  return { from: z };
}
function strona(zapisy, opcje) {
  const toasty = [], e = { 'ps-friends': { textContent: '2' } };
  const ctx = vm.createContext({ sb: baza(zapisy, opcje), _myId: 'ja-id', _targetId: 'on-id', _friendStatus: null, renderActionBtns: () => {}, showToast: (t) => toasty.push(t), parseInt, ikHtml: (n) => '<ik ' + n + '>',
    document: { getElementById: (id) => e[id] || null } });
  vm.runInContext(fn('_powiadomRelacje') + '\n' + fn('sendFriendRequest') + '\n' + fn('acceptFriendRequest'), ctx);
  return { ctx, toasty };
}

test('(a) loadBadges: bez #badges-section wychodzi cicho (nie rzuca), z sekcją i listą działa jak dotąd', async () => {
  const kod = fn('loadBadges');
  const wiersze = [{ training_type: '__badge__first_log' }, { training_type: '__badge__nieznana' }];
  const sb = { from: () => ({ select: () => ({ like: () => ({ eq: async () => ({ data: wiersze }) }) }) }) };
  await assert.doesNotReject(vm.runInNewContext(kod + '\nloadBadges();', { sb, _canSeeFull: true, _targetId: 'x', document: { getElementById: () => null }, escHtml: (s) => s, ikHtml: (n) => '<ik ' + n + '>' }));
  await assert.doesNotReject(vm.runInNewContext(kod + '\nloadBadges();', { sb, _canSeeFull: true, _targetId: 'x', document: { getElementById: (id) => (id === 'badges-section' ? { style: {} } : null) }, escHtml: (s) => s, ikHtml: (n) => '<ik ' + n + '>' }), 'jest sekcja, brak listy');
  const sekcja = { style: {} }, lista = { innerHTML: '' };
  await vm.runInNewContext(kod + '\nloadBadges();', { sb, _canSeeFull: true, _targetId: 'x', document: { getElementById: (id) => (id === 'badges-section' ? sekcja : id === 'badges-list' ? lista : null) }, escHtml: (s) => s, ikHtml: (n) => '<ik ' + n + '>' });
  assert.equal(sekcja.style.display, 'block'); assert.match(lista.innerHTML, /Pierwsza trasa/); assert.match(lista.innerHTML, /nieznana/);
  assert.doesNotMatch(P, /id="badges-section"/, 'sekcji nadal nie ma w HTML (odznaki: odznaki.html)');
});

test('(b) lista znajomych: „+ Znajomy” przy cudzym koncie, nie przy własnym; warunek nie jest już zawsze fałszywy', () => {
  assert.ok(!/if \(!a\.id === _myId/.test(P), 'stary warunek zniknął (komentarz może go cytować)');
  assert.ok(P.includes('if (a.id !== _myId && _myId) {'), 'nowy warunek');
  const blok = P.slice(P.indexOf('if (a.id !== _myId && _myId) {'), P.indexOf('row.appendChild(avWrap); row.appendChild(info); row.appendChild(actionEl);'));
  assert.match(blok, /btn\.textContent = '\+ Znajomy';/); assert.match(blok, /quickAddFriend\(a\.id, btn\)/);
  const ocen = (aId, myId) => vm.runInNewContext('a.id !== _myId && _myId', { a: { id: aId }, _myId: myId });
  assert.ok(ocen('inny', 'ja')); assert.ok(!ocen('ja', 'ja')); assert.ok(!ocen('inny', null));
});

test('(c) zaproszenie: insert friendships, potem powiadomienie friend_request do adresata z imieniem nadawcy', async () => {
  const zapisy = [], { ctx, toasty } = strona(zapisy);
  await vm.runInContext('sendFriendRequest()', ctx); await tyle();
  assert.deepEqual(zapisy.map((x) => x[0] + ':' + x[1]), ['friendships:insert', 'notifications:insert']);
  const n = zapisy[1][2]; assert.equal(n.type, 'friend_request'); assert.equal(n.athlete_id, 'on-id'); assert.equal(n.from_athlete_id, 'ja-id'); assert.equal(n.message, 'Ola K. chce zostać Twoim znajomym'); assert.equal(n.read, false);
  assert.ok(toasty.includes('Zaproszenie wysłane ✓'));
});

test('(c) akceptacja: update friendships, potem powiadomienie friend_accepted do zapraszającego', async () => {
  const zapisy = [], { ctx, toasty } = strona(zapisy);
  await vm.runInContext('acceptFriendRequest()', ctx); await tyle();
  assert.deepEqual(zapisy.map((x) => x[0] + ':' + x[1]), ['friendships:update', 'notifications:insert']);
  const n = zapisy[1][2]; assert.equal(n.type, 'friend_accepted'); assert.equal(n.athlete_id, 'on-id'); assert.equal(n.message, 'Ola K. zaakceptował(a) Twoje zaproszenie');
  assert.ok(toasty.includes('Jesteście znajomymi!'));
});

test('(c) błąd zapisu znajomości: brak powiadomienia; brak imienia: „Ktoś”; błąd powiadomienia nie psuje akcji', async () => {
  let zapisy = [], u = strona(zapisy, { friendshipsBlad: { message: 'x' } });
  await vm.runInContext('sendFriendRequest()', u.ctx); await tyle();
  assert.deepEqual(zapisy.map((x) => x[0] + ':' + x[1]), ['friendships:insert'], 'bez powiadomienia po błędzie'); assert.ok(u.toasty[0].startsWith('Błąd:'));
  zapisy = []; u = strona(zapisy, { imie: '' });
  await vm.runInContext('sendFriendRequest()', u.ctx); await tyle();
  assert.equal(zapisy[1][2].message, 'Ktoś chce zostać Twoim znajomym');
  const wybuch = { from: (t) => (t === 'friendships' ? { insert: async () => ({ error: null }) } : { select: () => { throw new Error('boom'); } }) };
  const c = vm.createContext({ sb: wybuch, _myId: 'ja', _targetId: 'on', _friendStatus: null, renderActionBtns: () => {}, showToast: () => {}, document: { getElementById: () => null } });
  vm.runInContext(fn('_powiadomRelacje') + '\n' + fn('sendFriendRequest'), c);
  await assert.doesNotReject(async () => { await vm.runInContext('sendFriendRequest()', c); await tyle(); });
});

test('zakres: uprawnienia powiadomień z 20261231 wymagają wiersza friendships, więc powiadomienie idzie PO zapisie znajomości', () => {
  const MIG = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261231_obserwacje_i_powiadomienia_relacje.sql'), 'utf8');
  assert.match(MIG, /when 'friend_request' then exists \(select 1 from public\.friendships/); assert.match(MIG, /when 'friend_accepted' then exists \(select 1 from public\.friendships/);
  const sf = P.slice(P.indexOf('async function sendFriendRequest('), P.indexOf('async function cancelFriendRequest('));
  assert.ok(sf.indexOf(".from('friendships').insert") < sf.indexOf("_powiadomRelacje(_targetId, 'friend_request'"));
});
