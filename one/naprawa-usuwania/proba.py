"""Próba naprawy na syntetycznej bazie: najpierw pokazuje problem, potem sprawdza naprawę, zaległości i wycofanie."""
import sys, uuid
sys.dont_write_bytecode = True
from srodowisko import zbuduj, po_migracjach
from pathlib import Path

TU = Path(__file__).resolve().parent
NAPRAWA, WYCOFANIE, KONTROLA, ZALEGLOSCI = (TU / n for n in ('usuwanie_konta_wpisy.sql', 'usuwanie_konta_wpisy_WYCOFANIE.sql', 'kontrola.sql', 'zaleglosci.sql'))
I = lambda n: str(uuid.uuid5(uuid.NAMESPACE_URL, n))
OSOBY = ('ania', 'ewa', 'jan', 'trener')
SLADY = {
    'wpisy Ani': "select count(*) from wpisy where athlete_id='{a}'",
    'treść Ani gdziekolwiek we wpisach': "select count(*) from wpisy where tresc like '%ANIA-TRESC%'",
    'komentarze pod wpisami Ani': "select count(*) from wpisy_komentarze k join wpisy w on w.id=k.wpis_id where w.athlete_id='{a}'",
    'imię Ani w dzwonkach innych': "select count(*) from notifications where message like '%Ania%'",
    'brawa': "select count(*) from spolecznosc_brawa where kto='{a}' or komu='{a}'",
    'blokady': "select count(*) from blokady where '{a}' in (blokujacy_id, zablokowany_id)",
    'prośby do trenera': "select count(*) from prosby_trenera where athlete_id='{a}'",
    'moderator': "select count(*) from moderatorzy where athlete_id='{a}'",
    'dziennik zdjęć': "select count(*) from wpisy_zdjecia_log where athlete_id='{a}'",
    'konkurs': "select count(*) from konkurs_zgloszenia where athlete_id='{a}'",
    'pytania do Wiesława': "select count(*) from czeslaw_zgloszenia where kto='{u}'",
    'tester Wiesława': "select count(*) from czeslaw_testerzy where user_id='{u}'",
}
INNI = {
    'wpis Ewy': "select count(*) from wpisy where athlete_id='{e}'",
    'komentarz Ani pod wpisem Ewy': "select count(*) from wpisy_komentarze where athlete_id='{a}'",
    'komentarz Jana pod wpisem Ewy': "select count(*) from wpisy_komentarze where athlete_id='{j}'",
    'zgłoszenie złożone przez Anię': "select count(*) from zgloszenia where zglaszajacy_id='{a}'",
    'dzwonek Ewy od Jana': "select count(*) from notifications where athlete_id='{e}' and message like 'Jan:%'",
    'brawo Jana dla Ewy': "select count(*) from spolecznosc_brawa where kto='{j}' and komu='{e}'",
    'blokada Ewy na Jana': "select count(*) from blokady where blokujacy_id='{e}' and zablokowany_id='{j}'",
    'prośba Jana': "select count(*) from prosby_trenera where athlete_id='{j}'",
}
ID = {'a': I('a-ania'), 'u': I('u-ania'), 'e': I('a-ewa'), 'j': I('a-jan')}


def dane(b):
    u, a = (lambda n: I('u-' + n)), (lambda n: I('a-' + n))
    s = [f"insert into auth.users(id,email) values ('{u(n)}','{n}@example.test');" for n in OSOBY]
    s.append(f"insert into coaches values ('{u('trener')}');")
    s += [f"insert into athletes(id,user_id,full_name,is_public,active) values ('{a(n)}','{u(n)}','{n.capitalize()} Próbna',true,true); insert into profiles values ('{u(n)}','{n.capitalize()} Próbna',null);" for n in OSOBY[:3]]
    zdjecie = f"{u('ania')}/{I('plik')}.jpg"
    s.append(f"""
      insert into wpisy(id,athlete_id,tresc,zdjecie_sciezka,zdjecie_status,zdjecie_ocenil,zdjecie_ocena_at) values
        ('{I('w-ania')}','{a('ania')}','ANIA-TRESC bieg po lesie','{zdjecie}','zatwierdzone','admin',now());
      insert into wpisy(id,athlete_id,tresc) values ('{I('w-ania2')}','{a('ania')}','ANIA-TRESC drugi'),('{I('w-ewa')}','{a('ewa')}','Wpis Ewy');
      insert into wpisy_komentarze(id,wpis_id,athlete_id,tresc) values
        ('{I('k1')}','{I('w-ania')}','{a('ewa')}','Komentarz Ewy u Ani'),('{I('k2')}','{I('w-ewa')}','{a('ania')}','Komentarz Ani u Ewy'),('{I('k3')}','{I('w-ewa')}','{a('jan')}','Komentarz Jana u Ewy');
      insert into zgloszenia(zglaszajacy_id,wpis_id,powod) values ('{a('ania')}','{I('w-ewa')}','spam'),('{a('ewa')}','{I('w-ania')}','spam');
      insert into komentarze_zgloszenia(zglaszajacy_id,komentarz_id,powod) values ('{a('jan')}','{I('k1')}','inne');
      insert into spolecznosc_brawa(kto,komu,klucz) values
        ('{a('ania')}','{a('ewa')}','p:{I('w-ewa')}'),('{a('jan')}','{a('ewa')}','p:{I('w-ewa')}'),('{a('ewa')}','{a('ania')}','p:{I('w-ania')}');
      insert into notifications(athlete_id,from_athlete_id,type,message,klucz) values
        ('{a('ewa')}','{a('jan')}','brawa','Jan i Ania — brawa za Twój wpis','p:{I('w-ewa')}'),
        ('{a('ewa')}','{a('ania')}','wpis_komentarz','Ania: Komentarz Ani u Ewy','p:{I('w-ewa')}:k:{I('k2')}'),
        ('{a('ewa')}','{a('jan')}','wpis_komentarz','Jan: Komentarz Jana u Ewy','p:{I('w-ewa')}:k:{I('k3')}'),
        ('{a('ania')}','{a('ewa')}','brawa','Ewa — brawa za Twój wpis','p:{I('w-ania')}');
      insert into blokady(blokujacy_id,zablokowany_id) values ('{a('ania')}','{a('jan')}'),('{a('ewa')}','{a('jan')}');
      insert into prosby_trenera(athlete_id,coach_id) values ('{a('ania')}','{u('trener')}'),('{a('jan')}','{u('trener')}');
      insert into moderatorzy(athlete_id) values ('{a('ania')}');
      insert into moderacja_dziennik(moderator_id,rodzaj,obiekt_id,wpis_id) values ('{a('ania')}','wpis','{I('x')}','{I('x')}');
      insert into wpisy_zdjecia_log(athlete_id,wynik) values ('{a('ania')}','zatwierdzone');
      insert into konkursy(slug,tytul,koniec_at,odznaka) values ('proba','Próba',now()+interval '1 day','konkurs-proba-2026');
      insert into konkurs_zgloszenia(wpis_id,konkurs,athlete_id,zgoda_at) values ('{I('w-ania')}','proba','{a('ania')}',now());
      insert into czeslaw_testerzy(user_id) values ('{u('ania')}');
      insert into czeslaw_zgloszenia(kto,rola,tryb,zrodlo,pytanie,odpowiedz) values ('{u('ania')}','tester','ogolny','mozg','Pytanie Ani','Odpowiedź');
    """)
    b.sql('set search_path=public;' + '\n'.join(s))


policz = lambda b, co: {n: int(b.sql('set search_path=public;' + q.format(**ID))) for n, q in co.items()}
usun = lambda b: b.sql(f"set test.uid='{ID['u']}'; select public.delete_my_account();")
kroki = []


def krok(nazwa, warunek, szczegoly=''):
    print(('ok   ' if warunek else 'BŁĄD ') + nazwa + (' · ' + str(szczegoly) if szczegoly else ''))
    kroki.append(bool(warunek))


b = zbuduj()
try:
    krok('funkcja identyczna z produkcyjną z 10.12.2026 (md5 z migracji 20261267)', b.md5() == 'a72c401b22cbe5d5839084e4fe59474c')
    po_migracjach(b)
    przed = b.md5()
    dane(b)
    usun(b)
    zostalo = {k: v for k, v in policz(b, SLADY).items() if v}
    krok('dzisiaj: po usunięciu konta zostają ślady', len(zostalo) == len(SLADY), zostalo)
    k = b.migracja(KONTROLA)
    krok('kontrola tylko do odczytu widzi zaległości i tabele bez obsługi', 'wpisy|2' in k and 'konta usunięte|1' in k and 'bez obsługi: wpisy|' in k and 'ANIA' not in k)

    krok('zaległości przed naprawą odmawiają', 'najpierw usuwanie_konta_wpisy' in b.migracja(ZALEGLOSCI, blad=True))
    b.migracja(NAPRAWA)
    po = b.md5()
    b.migracja(NAPRAWA)
    krok('naprawa działa, a drugie uruchomienie nic nie zmienia', po != przed and b.md5() == po)
    wzor = policz(b, INNI)
    b.migracja(ZALEGLOSCI)
    krok('zaległości: konto usunięte wcześniej traci wszystkie ślady', not any(policz(b, SLADY).values()), policz(b, SLADY))
    krok('cudze dane i obiecane komentarze zostają', policz(b, INNI) == wzor and all(wzor.values()), wzor)
    k = b.migracja(KONTROLA)
    krok('kontrola po naprawie: zostają tylko komentarze i zgłoszenia, które mają zostać',
         'wpisy|0' in k and [x for x in k.split('\n') if x.startswith('bez obsługi')] == ['bez obsługi: komentarze_zgloszenia|', 'bez obsługi: konkurs_zgloszenia|', 'bez obsługi: wpisy_komentarze|', 'bez obsługi: zgloszenia|'],
         [x for x in k.split('\n') if x.startswith('bez obsługi')])
    for rola in ('anon', 'authenticated', 'service_role'):
        krok(f'{rola} nie wywoła funkcji wewnętrznej', 'permission denied' in b.sql(f"set role {rola}; select public.usun_slady_spolecznosci('{ID['e']}', null);", blad=True))
finally:
    b.zamknij()

b = po_migracjach(zbuduj())
try:
    b.migracja(NAPRAWA)
    dane(b)
    wzor = policz(b, INNI)
    usun(b)
    krok('po naprawie zwykłe usunięcie konta nie zostawia śladów', not any(policz(b, SLADY).values()), policz(b, SLADY))
    krok('i nie rusza cudzych danych', policz(b, INNI) == wzor)
    krok('plik zdjęcia czeka na skasowanie', b.sql("select count(*) from public.pliki_do_usuniecia where powod='wpis_usuniety'") == '1')
    b.migracja(WYCOFANIE)
    krok('wycofanie przywraca dokładnie poprzednią funkcję', b.md5() == przed)
    krok('drugie wycofanie odmawia', 'nie ma dokładnie jednego wywołania' in b.migracja(WYCOFANIE, blad=True))
    kotwica = 'UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;'
    b.sql(f"do $z$ begin execute replace(pg_get_functiondef('public.delete_my_account()'::regprocedure), '{kotwica}', '{kotwica} {kotwica}'); end $z$;")
    krok('inna funkcja niż znana zatrzymuje naprawę', 'inną treść niż znana' in b.migracja(NAPRAWA, blad=True) and b.sql("select to_regprocedure('public.usun_slady_spolecznosci(uuid, uuid)') is null") == 't')
finally:
    b.zamknij()

print(f'Naprawa usuwania konta: {sum(kroki)} z {len(kroki)}')
raise SystemExit(0 if all(kroki) else 1)
