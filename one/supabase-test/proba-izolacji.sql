-- Próba na chwilę: dwie organizacje, po jednym członku. Sprawdza, że żeton tego projektu i RLS rozdzielają organizacje także w bazie.
-- Znikają obie tabele, a schemat zostaje z powrotem zamknięty (odbior.mjs, blok finally).
begin;
create table public.one_proba_czlonkowie (org text not null, konto uuid not null, primary key (org, konto));
create table public.one_proba_notatki (org text not null, tresc text not null);
insert into public.one_proba_czlonkowie values ('las', '%A%'), ('rzeka', '%B%');
insert into public.one_proba_notatki values ('las', 'notatka lasu'), ('rzeka', 'notatka rzeki');
create policy wlasne_czlonkostwo on public.one_proba_czlonkowie for select to authenticated using (konto = auth.uid());
create policy wlasna_organizacja on public.one_proba_notatki for select to authenticated
  using (org in (select c.org from public.one_proba_czlonkowie c where c.konto = auth.uid()));
grant usage on schema public to anon, authenticated;
grant select on public.one_proba_czlonkowie, public.one_proba_notatki to authenticated;
commit;
notify pgrst, 'reload schema';
