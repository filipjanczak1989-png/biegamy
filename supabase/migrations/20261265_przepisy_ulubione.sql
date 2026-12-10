-- 20261265_przepisy_ulubione.sql: ulubione przepisy (paczka 578, okno 1; blizna 578).
--
-- Tabela public.przepisy_ulubione: jedna pozycja = jeden zapamiętany przepis jednego konta.
--   user_id    konto (auth.uid()), domyślnie ustawiane przez bazę; FK do auth.users z kaskadą (konto znika = ulubione znikają)
--   rodzaj     'biblioteka' (przepisy generowane, tabela recipes) albo 'reczny' (przepisy ręczne, tabela przepisy_reczne)
--   przepis_id uuid przepisu we wskazanej tabeli (bez FK: to dwie różne tabele; przepis, który zniknął, zostawia martwą pozycję, front ją pomija)
--   created_at kiedy zapamiętano
--   unikalność (user_id, rodzaj, przepis_id): ten sam przepis nie wejdzie dwa razy
-- RLS: każdy widzi, dodaje i usuwa TYLKO swoje (user_id = auth.uid()); zmiany pozycji nie ma (UPDATE bez uprawnienia: pozycję się dodaje albo usuwa).
-- Uprawnienia: anon i public nic; authenticated tylko select, insert, delete.
-- Nie rusza istniejącej tabeli recipe_favorites (0 wierszy, klucz athlete_id; nutrition.html jeszcze z niej korzysta).
-- Test po skutku (wycofana transakcja): tools/ulubione-test.sh (przed wdrożeniem z ULU_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-ulubione/supabase/migrations/20261265_przepisy_ulubione.sql" ; echo "kod: $?"
-- Wycofanie: 20261265_WYCOFANIE_przepisy_ulubione.sql (odmawia, gdy w tabeli są pozycje; nic nie kasuje po cichu).

begin;

create table public.przepisy_ulubione (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rodzaj text not null,
  przepis_id uuid not null,
  created_at timestamptz not null default now(),
  constraint przepisy_ulubione_rodzaj_ck check (rodzaj in ('biblioteka', 'reczny')),
  constraint przepisy_ulubione_unikalne unique (user_id, rodzaj, przepis_id)
);
comment on table public.przepisy_ulubione is 'Jedzenie (20261265): ulubione przepisy konta; rodzaj biblioteka (recipes) albo reczny (przepisy_reczne); RLS: tylko swoje.';

alter table public.przepisy_ulubione enable row level security;

revoke all on table public.przepisy_ulubione from public, anon, authenticated;
grant select, insert, delete on table public.przepisy_ulubione to authenticated;

create policy przepisy_ulubione_odczyt on public.przepisy_ulubione
  for select to authenticated using (user_id = (select auth.uid()));
create policy przepisy_ulubione_dodaj on public.przepisy_ulubione
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy przepisy_ulubione_usun on public.przepisy_ulubione
  for delete to authenticated using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
commit;
