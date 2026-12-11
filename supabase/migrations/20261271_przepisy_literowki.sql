-- 20261271_przepisy_literowki.sql (paczka 599, blizna 599): poprawki literówek i dziwnych słów w tytule i opisie 13 przepisów biblioteki (recipes), UPDATE po id.
-- Każdy UPDATE ma w WHERE stary tytuł i stary opis: przepis zmieniony w międzyczasie (ręcznie) zostaje nietknięty, a końcowy sprawdzian odmówi.
-- Dotyka tylko title i description; zdjęcia, tagi, składniki, kroki i makra bez zmian.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-599/supabase/migrations/20261271_przepisy_literowki.sql"
begin;

do $$
begin
  if (select count(*) from public.recipes where id in ('ae5ead87-3c1f-41fa-9607-0d337bc3d695', '6f1b88af-8ac3-4c1b-9443-638fde26e411', '5ca8e1c5-b343-476b-b46f-e3ee71708e96', '9200c2f8-1ced-4ffc-a280-537e7b3845cf', 'de923baa-7c56-4fd8-aadf-a4fedc536a5c', '1f990f1d-8176-4090-84be-0707af502912', '58f2c908-f7ad-46db-908a-383acd61d7d6', '2281579b-711f-4766-a3b3-01d6787136cb', 'd3b6f602-f533-4af8-a278-b493d4a4dcbf', '8d440b35-ad2f-470b-977c-3ea49fcb693d', 'f2318221-4de9-407e-8c35-ccc215a1f903', '796587f0-7c8c-469d-bbf9-8f4bbfde6172', '66ddc295-5ecf-436b-9e9f-84f08e4e2e19')) <> 13 then
    raise exception '20261271: brakuje przepisów biblioteki do poprawy; nic nie zmienione';
  end if;
end $$;

update public.recipes set title = $t$Ciepła sałatka z jajkiem, kaszą jaglaną i burakiem$t$, description = $t$Lekka, energetyzująca sałatka na ciepło z pieczonymi warzywami, kaszą jaglaną i jajkiem ugotowanym na miękko. Idealna przed 10 km wybieganiem — dostarczy węglowodanów, białka i minerałów bez przesycenia żołądka.$t$
 where id = 'ae5ead87-3c1f-41fa-9607-0d337bc3d695' and title = $t$Ciepła sałatka z jajkiem, kaszą jaglaną i burakiem$t$ and description = $t$Lekka, energetyzująca sałatka na ciepło z pieczonymi warzywami, kaszą jaglaną i jajkiem ugotowanym na miękko. Idealna przeklopa przed 10 km wybieganiem — dostarczy węglowodanów, białka i minerałów bez przesycenia żołądka.$t$;
update public.recipes set title = $t$Drożdżowe ciasto z owocami$t$, description = $t$Miękkie, puszyste ciasto drożdżowe z dodatkiem świeżych owoców. Idealne na śniadanie lub podwieczorek.$t$
 where id = '6f1b88af-8ac3-4c1b-9443-638fde26e411' and title = $t$Drożdżowe ciasto z owocami$t$ and description = $t$Miękkie, puszystego ciasto drożdżowe z dodatkiem świeżych owoców. Idealne na śniadanie lub podwieczorek.$t$;
update public.recipes set title = $t$Drożdżowe placki z owocami$t$, description = $t$Miękkie, puszyste drożdżowe placki ze świeżymi owocami – doskonałe śniadanie$t$
 where id = '5ca8e1c5-b343-476b-b46f-e3ee71708e96' and title = $t$Drożdżowe placki z owocami$t$ and description = $t$Miękkie, puszysty drożdżowy placek ze świeżymi owocami - doskonałe śniadanie$t$;
update public.recipes set title = $t$Filet z dorsza z warzywami i kaszą jaglaną$t$, description = $t$Lekki, pełnowartościowy obiad z białą rybą bogatą w białko, kaszą jaglaną z pełnym zestawem aminokwasów i warzywami bogatymi w błonnik. Idealny do diety redukcyjnej bez rezygnacji z sytości.$t$
 where id = '9200c2f8-1ced-4ffc-a280-537e7b3845cf' and title = $t$Filet z dorsza z warzywami i kaszy jaglanej$t$ and description = $t$Lekki, pełnowartościowy obiad z białą rybą bogatą w białko, jaglaną zawierającą pełne aminokwasy i warzywami bogatymi w błonnik. Idealny do diety redukcyjnej bez rezygnacji z sytości.$t$;
update public.recipes set title = $t$Jajecznica z indykiem i pieczarkami na żytnim pieczywie$t$, description = $t$Lekkie śniadanie przed spokojnym biegiem 4 km. Jajecznica z indykiem mielonym i pieczarkami, podana na grzance z chleba żytniego z masłem. Zbalansowana proporcja białka, węglowodanów i tłuszczu dla utrzymania energii bez obciążenia żołądka.$t$
 where id = 'de923baa-7c56-4fd8-aadf-a4fedc536a5c' and title = $t$Jajecznica z indykiem i pieczarkami na żytnim pieczywie$t$ and description = $t$Lekkowiątkowe śniadanie przed spokojnym biegiem 4 km. Jajecznica z indykiem mielonym i pieczarkami, podana na grzance z chleba żytniego z masłem. Zbalansowana proporcja białka, węglowodanów i tłuszczu dla utrzymania i energii bez obciążenia żołądka.$t$;
update public.recipes set title = $t$Jajecznica z kurczakiem, mozzarellą i pomidorem$t$, description = $t$Szybka, pożywna przekąska bogata w białko. Jajka smażone z posiekanego kurczaka, świeżej mozzarelli i pomidora. Idealna na śniadanie lub lekką kolację.$t$
 where id = '1f990f1d-8176-4090-84be-0707af502912' and title = $t$Jajecznica z kurczakiem, mozzarellą i pomidorem$t$ and description = $t$Szybka, pożywna przekąska bogata w białko. Jajka smażone z drobionego kurczaka, świeżej mozzarelli i pomidora. Idealna na śniadanie lub lekką kolację.$t$;
update public.recipes set title = $t$Jajecznica z podsmażaną wołowiną i pieczarkami$t$, description = $t$Szybkie, syte śniadanie z chudą wołowiną, jajkami i pieczarkami. Wysoka zawartość białka przy umiarkowanej kaloryczności — idealne do deficytu. Przygotowanie < 15 minut.$t$
 where id = '58f2c908-f7ad-46db-908a-383acd61d7d6' and title = $t$Jajecznica ze skanalizoną wołowiną i pieczarkami$t$ and description = $t$Szybkie, syte śniadanie z chudą wołowiną, jajkami i pieczarkami. Wysoka zawartość białka przy umiarkowaniu kalorii — idealne do deficytu. Przygotowanie < 15 minut.$t$;
update public.recipes set title = $t$Makaron z tuńczykiem, brokułem i pomidorami$t$, description = $t$Pełnowartościowy obiad dla biegacza – zbalansowana mieszanka węglowodanów z makaronu, białka z tuńczyka i świeżych warzyw. Lekko strawny posiłek 2–3 godziny przed spokojną trasą 8 km.$t$
 where id = '2281579b-711f-4766-a3b3-01d6787136cb' and title = $t$Makaron z tuńczykiem, brokułem i pomidorami$t$ and description = $t$Pełnowartościowy obiad dla biegacza – zbalansowana mieszanka węglowodanów z makaronu, białka z tuńczyka i świeżych warzyw. Lekki, trawienny posiłek 2–3 godziny przed spokojoną trasą 8 km.$t$;
update public.recipes set title = $t$Omlet z mozzarellą i pomidorem$t$, description = $t$Lekki, proteinowy omlet na kolację z roztopioną mozzarellą i świeżym pomidorem. Szybki w przygotowaniu, sycący i pełen białka.$t$
 where id = 'd3b6f602-f533-4af8-a278-b493d4a4dcbf' and title = $t$Omlet z mozzarellą i pomidorem$t$ and description = $t$Lekki, proteinowy omlet na kolację z topliwą mozzarellą i świeżym pomidorem. Szybki w przygotowaniu, sycący i pełen białka.$t$;
update public.recipes set title = $t$Pasta z tuńczykiem, pomidorami i oliwkami$t$, description = $t$Leciutka, śródziemnomorska pasta z tuńczykiem w naturalnym oleju, świeżymi pomidorami, czarnymi oliwkami i bazylią. Idealny obiad przed spokojnym biegiem – zbalansowana proporcja węglowodanów, białka i zdrowych tłuszczów. Łatwo strawna, energetyczna.$t$
 where id = '8d440b35-ad2f-470b-977c-3ea49fcb693d' and title = $t$Pasta z tuńczykiem, pomidorami i oliwkami$t$ and description = $t$Leciutka, śródziemnomorska pasta z tuńczykiem w naturalnym oleju, świeżymi pomidorami, czarnymi oliwkami i bazylią. Idealny obiad przed spokojnym biegiem – zbalansowana proporacja węglowodanów, białka i zdowych tłuszczów. Łatwo strawna, energetyczna.$t$;
update public.recipes set title = $t$Proteinowe Pancakes$t$, description = $t$Puchate pancakes ze składników, które masz — jaja, mąka, odżywka białkowa i przyprawy. Idealne na śniadanie, bogate w białko.$t$
 where id = 'f2318221-4de9-407e-8c35-ccc215a1f903' and title = $t$Proteinowe Pancakes$t$ and description = $t$Puchate pancakes ze składników, które masz — jaja, mąka, odżywka białkowa i przyprawy. Idealne na śniadanie, bogatej białku.$t$;
update public.recipes set title = $t$Sałatka z łososiem i kaszą$t$, description = $t$Lekka i pożywna sałatka łącząca łososia bogatego w omega-3, kaszę pełną węglowodanów oraz świeże strączki. Idealna jako przekąska pełna białka i energii.$t$
 where id = '796587f0-7c8c-469d-bbf9-8f4bbfde6172' and title = $t$Sałatka z łososiem i kaszą$t$ and description = $t$Lekka i pożywna sałatka łącząca łosos bogatą w omega-3, kasję pełnę węglowodanów oraz świeże strączki. Idealna jako przekąska pełna białka i energii.$t$;
update public.recipes set title = $t$Sushi rolki (Maki)$t$, description = $t$Klasyczne sushi rolki z rybą, warzywami i ryżem sushi. Porcja: 6 kawałków (1 rolka).$t$
 where id = '66ddc295-5ecf-436b-9e9f-84f08e4e2e19' and title = $t$Sushi rolki (Maki)$t$ and description = $t$Klasyczne sushi rolki z rybą, warzywami i ryżem sushi. Porcja: 6 kawałków (1 rolek).$t$;

do $$
begin
  if exists (select 1 from public.recipes where title like '%skanalizon%' or description like '%przeklopa%' or description like '%Lekkowiątkowe%' or description like '%zdowych%' or description like '%proporacja%') then
    raise exception '20261271: zostały poprawiane słowa';
  end if;
  if (select count(*) from public.recipes where id = '58f2c908-f7ad-46db-908a-383acd61d7d6' and title = $t$Jajecznica z podsmażaną wołowiną i pieczarkami$t$) <> 1 then
    raise exception '20261271: tytuł pierwszego przepisu nie jest poprawiony';
  end if;
end $$;

commit;
