// Blizna #571 (10.12.2026) — konkurs „Najlepsze zdjęcie biegowe 2026” (migracja 20261263). Skutki w bazie: tools/konkurs-test.sh (wycofana transakcja).
// Tu: kształt plików, którego test bazy nie widzi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const MIG = 'supabase/migrations/20261263_konkurs_zdjecie_biegowe.sql';
const WYC = 'supabase/migrations/20261263_WYCOFANIE_konkurs_zdjecie_biegowe.sql';
const PUBLICZNE = ['konkurs_zglos(uuid, boolean, text)', 'konkurs_lista(text)', 'konkurs_wynik(text)', 'konkurs_wybierz(uuid, text)'];
const WEWNETRZNE = ['konkurs_wpis_otwarty(uuid)', 'konkurs_glosy(text)', 'konkurs_zdejmij_zgloszenie(uuid, boolean)'];

test('tabele: RLS włączone, zero uprawnień i polityk, konkurs nierozpoczęty, koniec 31.12.2026 23:59 czasu warszawskiego', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes('alter table public.konkursy enable row level security;'));
  assert.ok(m.includes('alter table public.konkurs_zgloszenia enable row level security;'));
  assert.ok(m.includes('re' + 'voke all on table public.konkursy, public.konkurs_zgloszenia from public, anon, authenticated, service_role;'));
  assert.doesNotMatch(m, /create policy/);
  assert.match(m, /values \('najlepsze-zdjecie-2026', 'Najlepsze zdjęcie biegowe 2026', null, timestamptz '2026-12-31 23:59:59\+01', 'konkurs-zdjecie-2026'\)/);
  assert.ok(m.includes('unique (konkurs, athlete_id)'));
  assert.ok(m.includes('where wybor_trenera_at is not null;'));
});

test('funkcje: security definer z pustym search_path; wewnętrzne bez EXECUTE dla nikogo, publiczne tylko dla authenticated', () => {
  const m = kod(czytaj(MIG));
  const nowe = m.match(/create or replace function public\.konkurs_\w+\(/g) || [];
  assert.equal(nowe.length, 7);
  const ciala = m.split('create or replace function public.konkurs_').slice(1);
  for (const c of ciala) {
    const glowa = c.slice(0, c.indexOf('$$'));
    assert.match(glowa, /security definer\nset search_path = ''/);
  }
  for (const f of WEWNETRZNE) assert.ok(m.includes('re' + 'voke all on function public.' + f + ' from public, anon, authenticated, service_role;'), f);
  for (const f of PUBLICZNE) {
    assert.ok(m.includes('re' + 'voke all on function public.' + f + ' from public, anon;'), f);
    assert.ok(m.includes('gr' + 'ant execute on function public.' + f + ' to authenticated;'), f);
  }
  assert.doesNotMatch(m, new RegExp('gr' + 'ant [^;]*to [^;]*(anon|public)\\b'));
});

test('sześć zmienianych funkcji ma kontrolę md5 przed zmianą i znacznik 20261263', () => {
  const m = czytaj(MIG);
  const w = czytaj(WYC);
  for (const sig of ['achievements_chronione()', 'spolecznosc_zdarzenie(text)', 'spolecznosc_brawo(text)', 'wpis_zdjecie_widoczne(text)', 'wpis_usun(uuid,text)', 'wpis_zdjecie_zdejmij(uuid)']) {
    assert.ok(m.includes("('public." + sig + "', '"), 'skrót w migracji: ' + sig);
    assert.ok(w.includes("('public." + sig + "', '"), 'skrót w wycofaniu: ' + sig);
  }
  assert.equal((m.match(/20261263: /g) || []).length >= 8, true);
});

test('wynik liczy tylko konta z potwierdzonym mailem i treningiem, przed terminem, bez blokad', () => {
  const m = kod(czytaj(MIG));
  const g = m.slice(m.indexOf('create or replace function public.konkurs_glosy'), m.indexOf('create or replace function public.konkurs_zdejmij_zgloszenie'));
  for (const fragment of ['u.email_confirmed_at is not null', "b.utworzono <= k.koniec_at", 'b.kto <> z.athlete_id', 't.distance_km >= 1', "<> 'odpoczynek'", 'from public.blokady bl', 'w.ukryty_at is null', "w.zdjecie_status = 'zatwierdzone'"]) {
    assert.ok(g.includes(fragment), fragment);
  }
});

test('brawo: zamrożenie po terminie i brak kasowania brawa zgłoszeń; zdarzenie: wyjątek zamiast profilu publicznego', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("return jsonb_build_object('blad', 'zamkniete');"));
  assert.ok(m.includes("and not exists (select 1 from public.konkurs_zgloszenia z where 'p:' || z.wpis_id::text = b.klucz);"));
  assert.ok(m.includes('or public.konkurs_wpis_otwarty(w.id));'));
});

test('odznaka: chroniona, przyznawana w konkurs_zglos, zabierana przy usunięciu przez moderatora i zdjęciu zdjęcia', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("new.badge_id like 'konkurs-%' or"));
  assert.ok(m.includes('values (v_ja, k.odznaka) on conflict (athlete_id, badge_id) do nothing;'));
  assert.ok(m.includes('perform public.konkurs_zdejmij_zgloszenie(p_wpis_id, true);'));
  assert.equal((m.match(/perform public\.konkurs_zdejmij_zgloszenie\(p_wpis_id, true\);/g) || []).length, 2);
});

test('wybór trenerów: tylko moderator, nie własne zdjęcie, wpis do dziennika; konkurs startuje ręcznie (start_at null)', () => {
  const m = kod(czytaj(MIG));
  assert.ok(m.includes("raise exception 'KONKURS_WYBOR_WLASNE"));
  assert.ok(m.includes("values (v_ja, 'konkurs', p_wpis_id, p_wpis_id, true, v_powod);"));
  assert.ok(czytaj(MIG).includes("update public.konkursy set start_at = now() where slug = 'najlepsze-zdjecie-2026';"));
});

test('wycofanie odmawia przy zgłoszeniach i wpisach dziennika, nie kasuje po cichu, przywraca md5', () => {
  const w = kod(czytaj(WYC));
  assert.ok(w.indexOf('raise exception') < w.indexOf('drop table if exists public.konkurs_zgloszenia;'));
  assert.ok(w.includes("rodzaj = 'konkurs'"));
  assert.doesNotMatch(w, /delete from public.(konkurs|moderacja_dziennik)|truncate/i);
  assert.ok(w.includes('nie wrócił do wersji sprzed migracji'));
});
