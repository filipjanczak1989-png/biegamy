// Blizna #506 (4.12.2026) — migracja 20261250 (Wpisy C1): indeks, wpisy_uprawnienia, tabele wpisy/blokady/zgloszenia, wpis_dodaj, blokady, zgłoszenia, kubełek profile-posts.
// Skutki w bazie sprawdza tools/wpisy-c1-test.sh (transakcja wycofana na połączonej bazie, uruchamiana ręcznie). Tu: treść migracji i wycofania oraz to, że nikt w repo
// nie zapisuje do profile-posts z przeglądarki poza schowanym kodem. Test czyta tylko pliki z katalogu roboczego (bez git i bez refów).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const MIG = czytaj('supabase/migrations/20261250_wpisy_dane_i_bezpieczenstwo.sql'), WYC = czytaj('supabase/migrations/20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql');
const TSQL = czytaj('tools/wpisy-c1-test.sql'), TSH = czytaj('tools/wpisy-c1-test.sh');
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const FUNKCJE = ['wpisy_uprawnienia()', 'wpis_dodaj(text, text)', 'uzytkownik_zablokuj(uuid)', 'uzytkownik_odblokuj(uuid)', 'wpis_zglos(uuid, text)'];

test('(1) indeks training_logs (athlete_id, logged_at desc) zwykły, bez WHERE', () => {
  const k = kod(MIG);
  assert.match(k, /create index if not exists training_logs_athlete_logged_at_idx on public\.training_logs \(athlete_id, logged_at desc\);/);
});

test('(2) wpisy_uprawnienia: dzień w Europe/Warsaw, od 1 km, bez odpoczynku i odznak, progi 1 i 3 dni, konto 3 doby', () => {
  const k = kod(MIG), f = k.slice(k.indexOf('function public.wpisy_uprawnienia()'), k.indexOf('function public.wpis_dodaj'));
  assert.match(f, /count\(distinct \(t\.logged_at at time zone 'Europe\/Warsaw'\)::date\)/);
  assert.match(f, /t\.distance_km >= 1\b/); assert.match(f, /<> 'odpoczynek'/); assert.match(f, /not like '\\_\\_badge\\_\\_%'/);
  assert.doesNotMatch(f, /source|\bin \('intervals'/, 'liczą się wszystkie źródła');
  assert.match(f, /'moze_tekst', v_dni >= 1/); assert.match(f, /'moze_zdjecie', v_dni >= 3 and v_wiek >= 3/);
  assert.match(f, /jsonb_build_object\('dni_treningowe', v_dni, 'wiek_konta_dni', v_wiek,/);
});

test('(3) tabele: RLS włączone, bez uprawnień i bez polityk dla przeglądarki, klucze obce kaskadowo (usuwanie konta), CHECK-i', () => {
  const k = kod(MIG);
  for (const t of ['wpisy', 'blokady', 'zgloszenia']) assert.match(k, new RegExp('alter table public\\.' + t + ' enable row level security;'));
  assert.match(k, /revoke all on table public\.wpisy, public\.blokady, public\.zgloszenia from public, anon, authenticated;/);
  assert.doesNotMatch(k, /create policy|alter policy/i, 'żadnych polityk na tabelach publicznych (storage tylko drop)');
  assert.equal((k.match(/references public\.(athletes|wpisy) \(id\) on delete cascade/g) || []).length, 5);
  assert.match(k, /char_length\(btrim\(tresc, E' \\t\\r\\n'\)\) between 1 and 280 and tresc = btrim\(tresc, E' \\t\\r\\n'\)/);
  assert.match(k, /check \(blokujacy_id <> zablokowany_id\)/); assert.match(k, /unique \(zglaszajacy_id, wpis_id\)/);
  assert.match(k, /powod text not null check \(powod in \('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne'\)\)/);
  assert.match(k, /primary key \(blokujacy_id, zablokowany_id\)/);
});

test('(4) funkcje: security definer, pusty search_path, EXECUTE tylko dla zalogowanych; żaden dostęp dla anon nigdzie w migracji', () => {
  const k = kod(MIG);
  for (const f of FUNKCJE) {
    assert.ok(k.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), 'odebranie ' + f);
    assert.ok(k.includes('execute on function public.' + f + ' to authenticated;'), 'nadanie zalogowanym ' + f);
  }
  assert.equal((k.match(/security definer\s+set search_path = ''/g) || []).length, 5);
  for (const l of k.split('\n').filter((x) => /\banon\b/.test(x))) assert.match(l, /\brevoke\b|raise exception|has_(table|function|column)_privilege|column_privileges|grantee in/i, 'anon tylko jako odebranie albo kontrola: ' + l.trim().slice(0, 80));
  assert.doesNotMatch(k, /\bon (function|table|schema)\b[^;]*\bto (public|anon)\b/i);
});

test('(5) wpis_dodaj: kolejność kontroli, limit 10 na dobę w Warszawie, ścieżka zdjęcia z identyfikatorem konta, kody błędów', () => {
  const k = kod(MIG), f = k.slice(k.indexOf('function public.wpis_dodaj'), k.indexOf('function public.uzytkownik_zablokuj'));
  const kolejnosc = ['WPIS_NIEZALOGOWANY', 'WPIS_BRAK_KONTA', 'WPIS_TRESC_PUSTA', 'WPIS_TRESC_ZA_DLUGA', 'WPIS_ZA_MALO_TRENINGOW', 'WPIS_ZDJECIE_NIEDOSTEPNE', 'WPIS_ZDJECIE_SCIEZKA', 'WPIS_LIMIT_DOBOWY'].map((c) => f.indexOf(c));
  assert.ok(kolejnosc.every((i) => i > 0) && kolejnosc.every((v, i) => i === 0 || v > kolejnosc[i - 1]), 'kody i ich kolejność: ' + kolejnosc);
  assert.match(f, /char_length\(v_tresc\) > 280/); assert.match(f, /v_dzis >= 10/);
  assert.match(f, /\(w\.created_at at time zone 'Europe\/Warsaw'\)::date = \(now\(\) at time zone 'Europe\/Warsaw'\)::date/);
  assert.match(f, /left\(v_zdj, char_length\(v_uid::text\) \+ 1\) is distinct from \(v_uid::text \|\| '\/'\)/);
  assert.match(f, /pg_advisory_xact_lock\(hashtextextended\(v_ath::text, 0\)\)/, 'limit odporny na równoległe wywołania');
  assert.match(f, /returns uuid/);
});

test('(6) blokady i zgłoszenia: kody, lista powodów, auto-ukrycie przy 3 zgłoszeniach, brak samo-zgłoszenia', () => {
  const k = kod(MIG);
  for (const c of ['BLOKADA_SAMEGO_SIEBIE', 'BLOKADA_NIE_ISTNIEJE', 'BLOKADA_BRAK_KONTA', 'ZGLOSZENIE_POWOD', 'ZGLOSZENIE_NIE_ISTNIEJE', 'ZGLOSZENIE_WLASNY_WPIS', 'ZGLOSZENIE_JUZ_ISTNIEJE', 'ZGLOSZENIE_BRAK_KONTA']) assert.ok(k.includes(c), c);
  assert.match(k, /if n >= 3 then\s+update public\.wpisy set ukryty_at = now\(\) where id = p_wpis_id and ukryty_at is null;/);
  assert.match(k, /on conflict do nothing/);
});

test('(7) kubełek profile-posts: limit 1 MB, image/jpeg, polityka zapisu usunięta, odczyt zostaje, obiekty nietknięte', () => {
  const k = kod(MIG);
  assert.match(k, /update storage\.buckets set file_size_limit = 1048576, allowed_mime_types = array\['image\/jpeg'\] where id = 'profile-posts';/);
  assert.match(k, /drop policy if exists "profile-posts owner upload" on storage\.objects;/);
  assert.doesNotMatch(k, /(insert|update|delete)\s+(into|from)?\s*storage\.objects|drop policy[^;]*public read/i);
  assert.match(k, /profile-posts public read/);
});

test('(8) wycofanie: funkcje i tabele w dobrej kolejności, komunikat z liczbami, kubełek i polityka jak przed, indeks zostaje, bez cascade', () => {
  const w = kod(WYC);
  const poz = ['drop function if exists public.wpis_zglos', 'drop table if exists public.zgloszenia', 'drop table if exists public.blokady', 'drop table if exists public.wpisy;'].map((s) => w.indexOf(s));
  assert.ok(poz.every((i) => i > 0) && poz[0] < poz[1] && poz[1] < poz[2] && poz[2] < poz[3], 'kolejność: ' + poz);
  for (const f of FUNKCJE) assert.ok(w.includes('drop function if exists public.' + f.replace('text, text', 'text, text')), f);
  assert.match(w, /przepadło wpisów ' \|\| w \|\| ', blokad ' \|\| b \|\| ', zgłoszeń ' \|\| z/);
  assert.match(w, /update storage\.buckets set file_size_limit = null, allowed_mime_types = null where id = 'profile-posts';/);
  assert.match(w, /create policy "profile-posts owner upload" on storage\.objects for insert to authenticated\s+with check \(bucket_id = 'profile-posts' and \(storage\.foldername\(name\)\)\[1\] = \(auth\.uid\(\)\)::text\);/);
  assert.doesNotMatch(w, /drop index|cascade/i); assert.match(WYC, /ndeks training_logs_athlete_logged_at_idx ZOSTAJE/);
  assert.ok(MIG.includes('; echo "kod: $?"') && WYC.includes('; echo "kod: $?"') && MIG.includes('20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql'), 'komendy uruchomienia i wycofania');
});

test('(9) wyrażenie na ścieżkę zdjęcia (CHECK i funkcja to samo): dobre przechodzą, obce, z .., innego typu i wielkie litery nie', () => {
  const wz = [...MIG.matchAll(/'(\^\[0-9a-f\]\{8\}[^']*\\\.jpg\$)'/g)].map((m) => m[1]);
  assert.equal(wz.length, 2, 'to samo wyrażenie w CHECK i w funkcji'); assert.equal(wz[0], wz[1]);
  const re = new RegExp(wz[0]), u = () => crypto.randomUUID();
  assert.ok(re.test(u() + '/' + u() + '.jpg'));
  for (const zle of [u() + '/' + u() + '.png', u() + '/../' + u() + '.jpg', u() + '/abc.jpg', (u() + '/' + u() + '.jpg').toUpperCase(), 'x/' + u() + '/' + u() + '.jpg', u() + '/' + u() + '.jpg/', u() + '/' + u() + '.jpg\n..']) assert.ok(!re.test(zle), zle);
  assert.match(kod(MIG), /zdjecie_sciezka !~ '\\\.\\\.'/);
});

test('(10) test bazy i runner: wszystkie grupy asercji, warianty z migracją i z wycofaniem, bez refów gita; w repo brak UUID i e-maili', () => {
  for (const id of ['FAIL 0', 'S1:', 'S8:', 'P1:', 'P9:', 'P10:', 'T1:', 'T10:', 'Z1:', 'Z3:', 'L0:', 'L4:', 'D1:', 'D4:', 'B1:', 'B10:', 'Zg1:', 'Zg12:', 'W1:', 'W5:']) assert.ok(TSQL.includes(id), id);
  assert.match(TSQL, /TESTY WPISOW C1 ZIELONE: ' \|\| current_setting\('test\.n'\)/);
  assert.match(TSH, /WC_Z_MIGRACJA/); assert.match(TSH, /WC_Z_WYCOFANIEM/); assert.match(TSH, /echo 'rollback;'/); assert.match(TSH, /_wc_przed/);
  for (const [nazwa, tresc] of [['migracja', MIG], ['wycofanie', WYC], ['test sql', TSQL], ['runner', TSH]]) {
    assert.doesNotMatch(tresc, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'UUID w pliku: ' + nazwa);
    assert.doesNotMatch(tresc, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail w pliku: ' + nazwa);
  }
  assert.doesNotMatch(TSH + TSQL + MIG, /origin\/main|git /, 'narzędzia testu nie zależą od refów ani od git');
});

test('(11) kto pisze do profile-posts z przeglądarki: tylko schowany kod w profil.html (przed włączeniem wpisów zastąpić go zapisem przez funkcję serwerową)', () => {
  const pisarze = [];
  const przejdz = (d) => { for (const e of fs.readdirSync(path.join(KORZEN, d), { withFileTypes: true })) {
    if (e.isDirectory()) { if (!/^(node_modules|\.git|tests|tools|supabase|assets)$/.test(e.name) && !e.name.startsWith('.')) przejdz(path.join(d, e.name)); continue; }
    if (!/\.(html|js|mjs)$/.test(e.name)) continue;
    const t = fs.readFileSync(path.join(KORZEN, d, e.name), 'utf8');
    if (/from\(\s*['"`]profile-posts['"`]\s*\)\s*\.upload\(/.test(t)) pisarze.push(path.join(d, e.name).replace(/\\/g, '/').replace(/^\.\//, ''));
  } };
  przejdz('.');
  assert.deepEqual(pisarze, ['profil.html'], 'zapis do profile-posts z przeglądarki: ' + pisarze.join(', '));
  const p = czytaj('profil.html');
  assert.match(p, /#feed-tabs,#add-post-btn\{display:none!important;\}/, 'przycisk dodawania posta musi zostać schowany, dopóki kod zapisuje wprost do kubełka');
});
