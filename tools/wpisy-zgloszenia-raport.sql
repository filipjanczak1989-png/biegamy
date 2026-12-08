-- Wpisy: raport zgłoszeń z ostatnich 7 dni (runner: tools/wpisy-zgloszenia-raport.sh). TYLKO ODCZYT: transakcja read only, na końcu rollback.
-- Jedna pozycja na zgłoszony wpis albo komentarz: treść skrócona do 140 znaków (białe znaki zwinięte), powody z liczbami, liczba zgłoszeń
-- z 7 dni i łącznie, status ukryty / widoczny (ukryty_at, 3 zgłoszenia), czy wpis ma zdjęcie, ostatnie zgłoszenie (czas Warszawy).
-- Bez id kont (zgłaszających i autorów) i bez e-maili: id wpisu i komentarza skrócone do 8 znaków; pełne id pobiera osobna komenda z raportu.
begin;
set transaction read only;

with
granica as (select now() - interval '7 days' as od),
zgl as (
  select 'wpis'::text as rodzaj, z.wpis_id, null::uuid as komentarz_id, z.powod, z.created_at
    from public.zgloszenia z
  union all
  select 'komentarz', c.wpis_id, z.komentarz_id, z.powod, z.created_at
    from public.komentarze_zgloszenia z join public.wpisy_komentarze c on c.id = z.komentarz_id
),
pozycje as (
  select g.rodzaj, g.wpis_id, g.komentarz_id,
         count(*) filter (where g.created_at >= (select od from granica)) as zgloszen_7_dni,
         count(*) as zgloszen_lacznie,
         max(g.created_at) as ostatnie
    from zgl g
   group by g.rodzaj, g.wpis_id, g.komentarz_id
  having count(*) filter (where g.created_at >= (select od from granica)) > 0
),
powody as (
  select g.rodzaj, g.wpis_id, g.komentarz_id, jsonb_object_agg(g.powod, g.n order by g.powod) as powody
    from (select rodzaj, wpis_id, komentarz_id, powod, count(*) as n from zgl where created_at >= (select od from granica)
           group by rodzaj, wpis_id, komentarz_id, powod) g
   group by g.rodzaj, g.wpis_id, g.komentarz_id
)
select jsonb_build_object(
  'od', (select od from granica),
  'pozycje', coalesce((
    select jsonb_agg(jsonb_build_object(
             'rodzaj', p.rodzaj,
             'wpis', left(p.wpis_id::text, 8),
             'komentarz', left(p.komentarz_id::text, 8),
             'tresc', case when char_length(t.tekst) > 140 then left(t.tekst, 139) || '…' else t.tekst end,
             'powody', r.powody,
             'zgloszen_7_dni', p.zgloszen_7_dni,
             'zgloszen_lacznie', p.zgloszen_lacznie,
             'ukryty', t.ukryty,
             'zdjecie', w.zdjecie_sciezka is not null,
             'ostatnie', to_char(p.ostatnie at time zone 'Europe/Warsaw', 'YYYY-MM-DD HH24:MI'))
           order by p.zgloszen_7_dni desc, p.ostatnie desc)
      from pozycje p
      join public.wpisy w on w.id = p.wpis_id
      left join public.wpisy_komentarze c on c.id = p.komentarz_id
      join powody r on r.rodzaj = p.rodzaj and r.wpis_id = p.wpis_id and r.komentarz_id is not distinct from p.komentarz_id
      cross join lateral (select btrim(regexp_replace(case when p.rodzaj = 'wpis' then w.tresc else c.tresc end, '\s+', ' ', 'g')) as tekst,
                                 (case when p.rodzaj = 'wpis' then w.ukryty_at else c.ukryty_at end) is not null as ukryty) t
  ), '[]'::jsonb)
) as raport;

rollback;
