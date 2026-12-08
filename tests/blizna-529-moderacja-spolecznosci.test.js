// Blizna #529 (8.12.2026) — moderacja Społeczności, część bazy (migracja 20261257): moderator (tabela moderatorzy) usuwa cudzy wpis
// albo komentarz przez wpis_usun / wpis_komentarz_usun z opcjonalnym p_powod, usunięcie zapisuje się w moderacja_dziennik, autor jak dotąd;
// wpisy_uprawnienia oddaje pole moderator; raport zgłoszeń z 7 dni (tools/wpisy-zgloszenia-raport.sh) bez id kont.
// Bez sieci i bez bazy: skutki w bazie sprawdzają tools/moderacja-test.sh i tools/wpisy-zgloszenia-raport-test.sh (transakcje wycofane).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = 'supabase/migrations/20261257_moderacja_spolecznosci.sql', WYC = 'supabase/migrations/20261257_WYCOFANIE_moderacja_spolecznosci.sql';
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, EMAIL = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;
const GR = 'gr' + 'ant', RV = 're' + 'voke', DR = 'dr' + 'op';
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const funkcja = (t, naglowek) => { const i = t.indexOf(naglowek); assert.ok(i >= 0, 'brak: ' + naglowek); return t.slice(i, t.indexOf('end $$;', i)); };
const { wyjmij, formatuj, bezpieczny } = require(path.join(KORZEN, 'tools/wpisy-zgloszenia-raport.cjs'));

test('(1) tabele moderatorzy i moderacja_dziennik: puste, RLS bez polityk, bez uprawnień dla przeglądarki i EF; w repo żadnego id ani e-maila', () => {
  const m = kod(czytaj(MIG));
  assert.match(m, /create table if not exists public\.moderatorzy \(\n  athlete_id uuid primary key references public\.athletes \(id\) on delete cascade,/);
  assert.match(m, /moderator_id uuid references public\.athletes \(id\) on delete set null,/);
  assert.match(m, /check \(powod is null or char_length\(powod\) between 1 and 200\)/);
  assert.match(m, /check \(rodzaj in \('wpis', 'komentarz'\)\)/);
  for (const t of ['moderatorzy', 'moderacja_dziennik']) {
    assert.ok(m.includes('alter table public.' + t + ' enable ' + 'row level security;'), t + ': RLS');
    assert.ok(m.includes(RV + ' all on table public.' + t + ' from public, anon, authenticated, service_role;'), t + ': bez uprawnień');
  }
  assert.doesNotMatch(m, new RegExp('create ' + 'policy|insert into public[.]moderatorzy', 'i'), 'bez polityk i bez dopisanych moderatorów');
  assert.doesNotMatch(m, new RegExp(GR + '[^;]*\\banon\\b', 'i'), 'żadnego uprawnienia dla anon');
  for (const p of [MIG, WYC, 'tools/moderacja-test.sql', 'tools/moderacja-test.sh', 'tools/wpisy-zgloszenia-raport.sql', 'tools/wpisy-zgloszenia-raport-test.sql',
    'tools/wpisy-zgloszenia-raport-test-asercje.sql', 'tools/wpisy-zgloszenia-raport.cjs', 'tools/wpisy-zgloszenia-raport.sh']) {
    const t = czytaj(p); assert.doesNotMatch(t, UUID, p + ': UUID'); assert.doesNotMatch(t, EMAIL, p + ': e-mail');
  }
});

test('(2) wpis_usun i wpis_komentarz_usun: jedna wersja z p_powod default null, autor jak dotąd, moderator z dziennikiem; zdjęcie istniejącym wyzwalaczem', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes(DR + ' function if exists public.wpis_usun(uuid);\ncreate or replace function public.wpis_usun(p_wpis_id uuid, p_powod text default null)'));
  assert.ok(m.includes(DR + ' function if exists public.wpis_komentarz_usun(uuid);\ncreate or replace function public.wpis_komentarz_usun(p_komentarz_id uuid, p_powod text default null)'));
  for (const f of ['wpis_usun(uuid, text)', 'wpis_komentarz_usun(uuid, text)']) {
    assert.ok(m.includes(RV + ' all on function public.' + f + ' from public, anon;'), f);
    assert.ok(m.includes(GR + ' execute on function public.' + f + ' to authenticated, service_role;'), f);
  }
  const u = funkcja(m, 'create or replace function public.wpis_usun(');
  assert.match(u, /security definer\nset search_path = ''/);
  assert.match(u, /if v_autor is null or \(v_autor <> v_ja and not public\.wpisy_moderator_dla\(auth\.uid\(\)\)\) then\n\s+raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';/);
  assert.match(u, /if v_autor = v_ja then\n\s+return jsonb_build_object\('ok', true, 'zdjecie_sciezka', v_zdj\);\n\s+end if;\n\s+insert into public\.moderacja_dziennik/, 'autor: wynik bez zmian i bez dziennika');
  assert.match(u, /return jsonb_build_object\('ok', true, 'moderacja', true, 'zdjecie_w_kolejce', v_zdj is not null\);/);
  assert.match(u, /delete from public\.spolecznosc_brawa b where b\.klucz = 'p:' \|\| p_wpis_id::text;/);
  assert.match(u, /for update;/);
  assert.doesNotMatch(u, /pliki_do_usuniecia/, 'zdjęcie do kolejki robi wyzwalacz z 20261254, nie funkcja');
  assert.match(m, /t\.tgname = 'wpisy_zdjecie_do_kolejki'/, 'migracja wymaga wyzwalacza');
  const k = funkcja(m, 'create or replace function public.wpis_komentarz_usun(');
  assert.match(k, /v_ja <> v_autor and v_ja <> v_autor_wpisu and not public\.wpisy_moderator_dla\(auth\.uid\(\)\)/);
  assert.match(k, /if v_ja = v_autor or v_ja = v_autor_wpisu then\n\s+delete from public\.wpisy_komentarze c where c\.id = p_komentarz_id;\n\s+return jsonb_build_object\('ok', true\);/);
  for (const f of [u, k]) {
    assert.match(f, /v_powod := nullif\(btrim\(p_powod\), ''\);\n\s+if char_length\(v_powod\) > 200 then\n\s+raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';/);
  }
  assert.match(m, /notify pgrst, 'reload schema';/);
});

test('(3) wpisy_uprawnienia: pole moderator przez wpisy_uprawnienia_dla (wpisy_uprawnienia nietknięta, znacznik 20261254 zostaje); wpisy_moderator_dla tylko dla funkcji', () => {
  const m = kod(czytaj(MIG));
  const d = funkcja(m, 'create or replace function public.wpisy_uprawnienia_dla(p_uid uuid)');
  assert.match(d, /'moze_zdjecie', v_dni >= 3 and v_wiek >= 3,\n\s+'moderator', public\.wpisy_moderator_dla\(p_uid\)\);/);
  assert.doesNotMatch(m, /function public\.wpisy_uprawnienia\(\)/, 'wpisy_uprawnienia() bez zmian (E1 X1, R2)');
  assert.ok(m.includes(RV + ' all on function public.wpisy_moderator_dla(uuid) from public, anon, authenticated, service_role;'));
  assert.match(funkcja(m.replace('as $$\n  select', 'as $$\n  select'), 'create or replace function public.wpisy_moderator_dla') + '', /join public\.athletes a on a\.id = m\.athlete_id where a\.user_id = p_uid/);
});

test('(4) WYCOFANIE: stare wersje jednoargumentowe z tymi samymi uprawnieniami, uprawnienia bez pola moderator; dziennik z wierszami zostaje', () => {
  const w = kod(czytaj(WYC));
  assert.ok(w.includes(DR + ' function if exists public.wpis_usun(uuid, text);\ncreate or replace function public.wpis_usun(p_wpis_id uuid)'));
  assert.ok(w.includes(DR + ' function if exists public.wpis_komentarz_usun(uuid, text);\ncreate or replace function public.wpis_komentarz_usun(p_komentarz_id uuid)'));
  assert.ok(w.includes(GR + ' execute on function public.wpis_usun(uuid) to authenticated, service_role;') && w.includes(GR + ' execute on function public.wpis_komentarz_usun(uuid) to authenticated, service_role;'));
  assert.match(w, /'moze_zdjecie', v_dni >= 3 and v_wiek >= 3\);/);
  assert.doesNotMatch(w, /moderator_dla\(p_uid\)|'moderator'/);
  assert.match(w, /if to_regclass\('public\.moderacja_dziennik'\) is not null and not exists \(select 1 from public\.moderacja_dziennik\) then/);
  assert.doesNotMatch(w, /delete from public.(moderacja_dziennik|moderatorzy)|truncate/i, 'wycofanie nie kasuje zapisu decyzji');
});

test('(5) testy bazy: runner moderacji z flagami jak E2, c4 przyjmuje obie sygnatury wpis_komentarz_usun', () => {
  const sh = czytaj('tools/moderacja-test.sh'), sql = czytaj('tools/moderacja-test.sql');
  for (const f of ['MOD_Z_MIGRACJA', 'MOD_Z_WYCOFANIEM', 'MOD_CYKL', 'MOD_MIGRACJA_PLIK']) assert.ok(sh.includes(f), f);
  assert.match(sh, /echo 'rollback;'; \} > "\$TMP"/);
  assert.match(sql, /raise exception 'FAIL 0: brak funkcji wpis_usun\(uuid, text\)/);
  for (const s of ['S5: nikt nie dopisze się sam do moderatorów', 'D3: moderator usuwa cudzy wpis', 'D4b: zdjęcie w kolejce istniejącym wyzwalaczem', 'D7: autor jak dotąd',
    'D11: blokada autora nie zatrzymuje moderatora', 'K2: moderator usuwa cudzy komentarz', 'R2: po skreśleniu z moderatorów nie usuwa cudzego', 'U4: wpisy_uprawnienia = wpisy_uprawnienia_dla']) assert.ok(sql.includes(s), s);
  assert.ok(czytaj('tools/wpisy-c4-test.sql').includes("coalesce(to_regprocedure('public.wpis_komentarz_usun(uuid,text)'), to_regprocedure('public.wpis_komentarz_usun(uuid)'))::text"));
});

const RAPORT = {
  od: '2026-12-01T11:00:00+00:00',
  pozycje: [
    { rodzaj: 'wpis', wpis: 'a1b2c3d4', komentarz: null, tresc: 'Treść\u001b[2J z \u202eodwróceniem', powody: { spam: 2, inne: 1 }, zgloszen_7_dni: 3, zgloszen_lacznie: 4, ukryty: true, zdjecie: true, ostatnie: '2026-12-08 10:15' },
    { rodzaj: 'komentarz', wpis: 'deadbeef', komentarz: '0badf00d', tresc: 'komentarz', powody: { prywatnosc: 1 }, zgloszen_7_dni: 1, zgloszen_lacznie: 1, ukryty: false, zdjecie: false, ostatnie: '2026-12-07 09:00' },
    { rodzaj: 'wpis', wpis: 'NIE-ID; rm', komentarz: null, tresc: 'x', powody: { obraza: 22 }, zgloszen_7_dni: 22, zgloszen_lacznie: 22, ukryty: false, zdjecie: false, ostatnie: '2026-12-06 08:00' },
  ],
};

test('(6) raport zgłoszeń: tekst pozycji, skrócone id, liczby, bez znaków sterujących z treści użytkowników, komendy do pełnego id i zdjęcia', () => {
  assert.deepEqual(wyjmij('Using workdir C:/x\n' + JSON.stringify([{ raport: RAPORT }])), RAPORT);
  assert.equal(wyjmij('unexpected status 400'), null);
  const t = formatuj(RAPORT);
  assert.ok(t.includes('[wpis a1b2c3d4] UKRYTY, zdjęcie: tak · 3 zgłoszenia w 7 dni (łącznie 4): inne 1, spam 2 · ostatnie 2026-12-08 10:15'));
  assert.ok(t.includes('[komentarz 0badf00d pod wpisem deadbeef] widoczny · 1 zgłoszenie w 7 dni (łącznie 1): prywatnosc 1'));
  assert.ok(t.includes('[wpis ????????] widoczny, zdjęcie: nie · 22 zgłoszenia'), 'id spoza wzorca nie trafia do komendy; 22 zgłoszenia');
  assert.ok(formatuj({ pozycje: [{ ...RAPORT.pozycje[1], zgloszen_7_dni: 12 }] }).includes('12 zgłoszeń'));
  assert.ok(formatuj({ pozycje: [{ ...RAPORT.pozycje[1], zgloszen_7_dni: 5 }] }).includes('5 zgłoszeń'));
  assert.ok(t.includes('„Treść [2J z  odwróceniem”'), 'ESC i znak kierunkowy zamienione na spację');
  for (let k = 0; k < t.length; k++) { const c = t.charCodeAt(k); assert.ok(c === 10 || (c >= 32 && c !== 127 && !(c >= 0x202a && c <= 0x202e)), 'znak sterujący w wyjściu: ' + c); }
  assert.equal(bezpieczny('ę🏃\u2028\u0007'), 'ę🏃  ');
  assert.ok(t.includes('"select id from public.wpisy where id::text like \'<początek>%\'"'));
  assert.ok(t.includes('"select public.wpis_zdjecie_zdejmij(\'<pełne id>\')"'));
  assert.ok(formatuj({ pozycje: [] }).includes('Brak zgłoszeń.'));
  assert.doesNotMatch(t, UUID);
});

test('(7) raport zgłoszeń: tylko odczyt, bez id kont i e-maili w wyniku, test bazy wycina to samo zapytanie', () => {
  const sql = czytaj('tools/wpisy-zgloszenia-raport.sql'), sh = czytaj('tools/wpisy-zgloszenia-raport.sh'), tsh = czytaj('tools/wpisy-zgloszenia-raport-test.sh');
  assert.match(sql, /^begin;\nset transaction read only;\n/m); assert.match(sql, /\nrollback;\n$/);
  assert.doesNotMatch(kod(sql), new RegExp('\\b(insert|update|de' + 'lete|' + DR + '|alter|create|' + GR + '|' + RV + '|truncate|commit)\\b', 'i'));
  const wynik = sql.slice(sql.indexOf('select jsonb_build_object('));
  assert.doesNotMatch(wynik, /athlete_id|zglaszajacy_id|email|user_id/, 'id kont i e-maile nie trafiają do wyniku');
  assert.match(wynik, /'wpis', left\(p\.wpis_id::text, 8\)/); assert.match(wynik, /'komentarz', left\(p\.komentarz_id::text, 8\)/);
  assert.match(wynik, /case when char_length\(t\.tekst\) > 140 then left\(t\.tekst, 139\) \|\| '…' else t\.tekst end/);
  assert.match(sql, /now\(\) - interval '7 days' as od/);
  assert.match(sh, /-f "\$\(pwd -W 2>\/dev\/null \|\| pwd\)\/tools\/wpisy-zgloszenia-raport\.sql"/);
  assert.ok(tsh.includes("sed -n '/^with$/,/^) as raport;$/p'") && sql.includes('\nwith\n') && sql.includes('\n) as raport;\n'));
  assert.match(czytaj('tools/wpisy-zgloszenia-raport-test-asercje.sql'), /TESTY RAPORTU ZGLOSZEN ZIELONE: 22 asercji/);
});
