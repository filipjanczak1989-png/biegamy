-- 20261261_przepisy_reczne.sql — Jedzenie: przepisy pisane ręcznie (Filip i Kasia), osobno od przepisów generowanych przez AI.
--
-- 1. przepisy_reczne: tytuł, krótki opis, składniki (po jednej pozycji w elemencie), kroki, czas przygotowania (min), porcje, pory
--    (przed_treningiem, po_treningu, po_dlugim_biegu, dzien_przed_startem, dzien_odpoczynku, na_co_dzien), ścieżka zdjęcia
--    (względem kubełka, który powstanie osobno), opublikowany tak/nie, autor (athletes.id), daty. Bez kalorii i makro.
--    Opublikować można tylko przepis ze składnikami i krokami.
-- 2. Odczyt: zalogowani widzą tylko opublikowane; moderator widzi też szkice. Zapis (dodanie, zmiana, usunięcie): wyłącznie osoby
--    z tabeli moderatorzy. Anon: nic. Autor ustawia się sam z konta piszącego; daty ustawia baza.
-- 3. przepisy_czy_moderator(): funkcja pomocnicza polityk (security definer), bo wpisy_moderator_dla nie jest dostępna dla przeglądarki.
-- Test po skutku (wycofana transakcja): tools/przepisy-reczne-test.sh (przed wdrożeniem z JPRZ_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261261_przepisy_reczne.sql" ; echo "kod: $?"
-- 4. Limity: do 60 składników (po 1 do 400 znaków), do 40 kroków (po 1 do 1000 znaków), bez pustych pozycji i bez null; tytuł do 120,
--    opis do 400 znaków. zdjecie_sciezka musi pasować do nazwy pliku w kubełku przepisy-zdjecia (migracja 20261262):
--    ^[a-z0-9][a-z0-9_-]{0,80}\.jpg$. Funkcja przepisy_lista_ok służy tym CHECK-om (CHECK nie może mieć podzapytania).
-- Wycofanie: 20261261_WYCOFANIE_przepisy_reczne.sql (odmawia, gdy w tabeli są przepisy; nic nie kasuje po cichu).

begin;

do $$
begin
  if to_regclass('public.moderatorzy') is null or to_regprocedure('public.wpisy_moderator_dla(uuid)') is null or to_regclass('public.athletes') is null then
    raise exception '20261261: brak tabeli moderatorzy albo funkcji wpisy_moderator_dla (migracja 20261257); nic nie zmienione';
  end if;
end $$;

create or replace function public.przepisy_czy_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and public.wpisy_moderator_dla(auth.uid());
$$;
comment on function public.przepisy_czy_moderator() is 'Jedzenie (20261261): czy wołający jest moderatorem (tabela moderatorzy). Dla polityk przepisy_reczne.';
revoke all on function public.przepisy_czy_moderator() from public, anon;
grant execute on function public.przepisy_czy_moderator() to authenticated, service_role;

create or replace function public.przepisy_lista_ok(p text[], p_max_pozycji integer, p_max_znakow integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is not null and cardinality(p) <= p_max_pozycji
     and not exists (select 1 from unnest(p) x where x is null or char_length(x) not between 1 and p_max_znakow);
$$;
comment on function public.przepisy_lista_ok(text[], integer, integer) is 'Jedzenie (20261261): lista tekstów bez null, do p_max_pozycji pozycji po 1 do p_max_znakow znaków. Dla CHECK w przepisy_reczne.';
revoke all on function public.przepisy_lista_ok(text[], integer, integer) from public, anon;
grant execute on function public.przepisy_lista_ok(text[], integer, integer) to authenticated, service_role;

create table public.przepisy_reczne (
  id uuid primary key default gen_random_uuid(),
  tytul text not null,
  opis text,
  skladniki text[] not null default '{}',
  kroki text[] not null default '{}',
  czas_min integer,
  porcje integer,
  pory text[] not null default '{}',
  zdjecie_sciezka text,
  opublikowany boolean not null default false,
  autor_id uuid references public.athletes (id) on delete set null,
  utworzono_at timestamptz not null default now(),
  zmieniono_at timestamptz not null default now(),
  constraint przepisy_reczne_tytul_check check (char_length(tytul) between 1 and 120),
  constraint przepisy_reczne_opis_check check (opis is null or char_length(opis) <= 400),
  constraint przepisy_reczne_czas_check check (czas_min is null or czas_min between 0 and 1440),
  constraint przepisy_reczne_porcje_check check (porcje is null or porcje between 1 and 50),
  constraint przepisy_reczne_pory_check check (pory <@ array['przed_treningiem', 'po_treningu', 'po_dlugim_biegu', 'dzien_przed_startem', 'dzien_odpoczynku', 'na_co_dzien']::text[]),
  constraint przepisy_reczne_sciezka_check check (zdjecie_sciezka is null or zdjecie_sciezka ~ '^[a-z0-9][a-z0-9_-]{0,80}\.jpg$'),
  constraint przepisy_reczne_skladniki_check check (public.przepisy_lista_ok(skladniki, 60, 400)),
  constraint przepisy_reczne_kroki_check check (public.przepisy_lista_ok(kroki, 40, 1000)),
  constraint przepisy_reczne_publikacja_check check (not opublikowany or (cardinality(skladniki) > 0 and cardinality(kroki) > 0))
);
create index przepisy_reczne_opublikowane_idx on public.przepisy_reczne (utworzono_at desc) where opublikowany;
comment on table public.przepisy_reczne is 'Jedzenie (20261261): przepisy pisane ręcznie przez moderatorów. Czytają zalogowani (opublikowane), piszą moderatorzy.';

create or replace function public.przepisy_reczne_ustaw()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.utworzono_at := now();
    new.autor_id := (select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1);
  else
    new.utworzono_at := old.utworzono_at;
    new.autor_id := old.autor_id;
  end if;
  new.zmieniono_at := now();
  return new;
end;
$$;
revoke all on function public.przepisy_reczne_ustaw() from public, anon, authenticated;
create trigger przepisy_reczne_ustaw before insert or update on public.przepisy_reczne
  for each row execute function public.przepisy_reczne_ustaw();

alter table public.przepisy_reczne enable row level security;
revoke all on table public.przepisy_reczne from public, anon;
grant select, insert, update, delete on table public.przepisy_reczne to authenticated;
grant all on table public.przepisy_reczne to service_role;

create policy przepisy_odczyt on public.przepisy_reczne for select to authenticated
  using (opublikowany or public.przepisy_czy_moderator());
create policy przepisy_dodaj on public.przepisy_reczne for insert to authenticated
  with check (public.przepisy_czy_moderator());
create policy przepisy_zmien on public.przepisy_reczne for update to authenticated
  using (public.przepisy_czy_moderator()) with check (public.przepisy_czy_moderator());
create policy przepisy_usun on public.przepisy_reczne for delete to authenticated
  using (public.przepisy_czy_moderator());

notify pgrst, 'reload schema';

commit;
