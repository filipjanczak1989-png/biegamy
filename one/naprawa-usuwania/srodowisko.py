"""Syntetyczna baza do prób usuwania konta w starej aplikacji: pusty Postgres na tym komputerze, bez danych i bez sieci.

Tabele wpisów, komentarzy, braw i zgłoszeń powstają z tych samych poleceń, które są w migracjach repozytorium. Pozostałe
tabele mają tylko kolumny używane przez delete_my_account. Funkcja przechodzi przez te same migracje co na produkcji,
a jedna z nich sprawdza jej skrót md5: jeżeli przejdzie, badamy tę samą funkcję, która działa u użytkowników.
"""
import os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
MIG = REPO / 'supabase' / 'migrations'
PG = next((Path(p) for p in ('/usr/lib/postgresql/16/bin', '/usr/lib/postgresql/17/bin', '/usr/lib/postgresql/15/bin') if Path(p, 'initdb').exists()), None)

# Skąd biorą się prawdziwe definicje tabel.
ZRODLA = {
    'wpisy': '20261250_wpisy_dane_i_bezpieczenstwo.sql', 'blokady': '20261250_wpisy_dane_i_bezpieczenstwo.sql', 'zgloszenia': '20261250_wpisy_dane_i_bezpieczenstwo.sql',
    'wpisy_komentarze': '20261253_wpisy_komentarze.sql', 'komentarze_zgloszenia': '20261253_wpisy_komentarze.sql',
    'wpisy_zdjecia_log': '20261254_wpisy_zdjecia_baza.sql', 'pliki_do_usuniecia': '20261254_wpisy_zdjecia_baza.sql',
    'moderatorzy': '20261257_moderacja_spolecznosci.sql', 'moderacja_dziennik': '20261257_moderacja_spolecznosci.sql',
    'konkursy': '20261263_konkurs_zdjecie_biegowe.sql', 'konkurs_zgloszenia': '20261263_konkurs_zdjecie_biegowe.sql',
    'prosby_trenera': '20261221_prosby_trenera.sql', 'spolecznosc_brawa': '20261236_spolecznosc_brawa.sql',
    'czeslaw_testerzy': '20261279_czeslaw_tester_zgloszenia.sql', 'czeslaw_zgloszenia': '20261279_czeslaw_tester_zgloszenia.sql',
}


def czytaj(p):
    return Path(p).read_text(encoding='utf8').replace('\r\n', '\n')


def tabela(nazwa):
    m = re.search(r'create table (?:if not exists )?public\.' + nazwa + r' \(.*?\n\);', czytaj(MIG / ZRODLA[nazwa]), re.S)
    if not m:
        sys.exit('Nie znajduję definicji tabeli ' + nazwa)
    return m.group(0)


def kolumny_z_funkcji(tresc):
    """Kolumny, których dotyka delete_my_account, dla tabel spoza ZRODLA."""
    t = {}
    for nazwa, warunek in re.findall(r'(?:DELETE FROM|UPDATE) public\.(\w+)(.*?);', tresc, re.S):
        k = t.setdefault(nazwa, set())
        if 'SET' in warunek:
            k |= set(re.findall(r'(\w+)\s*=\s*(?:NULL|false|\')', warunek))
        k |= set(re.findall(r'(\w+)\s*=\s*v_', warunek))
    return t


class Baza:
    def __init__(self):
        if not PG:
            sys.exit('Brak Postgresa (initdb)')
        self.dir = Path(tempfile.mkdtemp(prefix='usuwanie-'))
        shutil.chown(self.dir, 'postgres') if os.geteuid() == 0 else None
        self.jako = ['runuser', '-u', 'postgres', '--'] if os.geteuid() == 0 else []
        self._p(PG / 'initdb', '-D', self.dir / 'd', '-U', 'postgres', '--auth=trust', '--locale=C.UTF-8', '-E', 'UTF8')
        # Bez gniazda sieciowego: baza jest dostępna wyłącznie przez plik w swoim katalogu.
        self._p(PG / 'pg_ctl', '-D', self.dir / 'd', '-o', f"-c listen_addresses='' -c unix_socket_directories='{self.dir}' -c fsync=off", '-l', self.dir / 'log', '-w', 'start')

    def _p(self, *a):
        w = subprocess.run([*self.jako, *map(str, a)], capture_output=True, text=True, cwd='/')
        if w.returncode:
            sys.exit(w.stdout + w.stderr)

    def sql(self, tresc, blad=False):
        """Wykonuje SQL. Zwraca wynik albo, przy blad=True, treść oczekiwanego błędu."""
        w = subprocess.run([*self.jako, str(PG / 'psql'), '-h', str(self.dir), '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'],
                           input=tresc, capture_output=True, text=True, cwd='/')
        if blad:
            if not w.returncode:
                raise AssertionError('Miał być błąd, a polecenie przeszło')
            return w.stderr
        if w.returncode:
            raise RuntimeError(w.stderr)
        return w.stdout.strip()

    def migracja(self, plik, **k):
        return self.sql(czytaj(plik), **k)

    def md5(self):
        return self.sql("select md5(pg_get_functiondef('public.delete_my_account()'::regprocedure))")

    def zamknij(self):
        subprocess.run([*self.jako, str(PG / 'pg_ctl'), '-D', str(self.dir / 'd'), '-m', 'immediate', 'stop'], capture_output=True, cwd='/')
        shutil.rmtree(self.dir, ignore_errors=True)


def zbuduj():
    b = Baza()
    snapshot = czytaj(REPO / 'supabase' / 'schema' / 'funkcje' / 'delete_my_account.sql')
    b.sql('''
      create role anon; create role authenticated; create role service_role;
      create schema auth; create schema storage;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid', true), '')::uuid$$;
      create table auth.users (id uuid primary key default gen_random_uuid(), email text, phone text, raw_user_meta_data jsonb, banned_until timestamptz, updated_at timestamptz);
      create table auth.refresh_tokens (user_id text);
    ''')
    for t in ('identities', 'sessions', 'one_time_tokens', 'mfa_factors', 'oauth_authorizations', 'oauth_consents', 'webauthn_challenges', 'webauthn_credentials'):
        b.sql(f'create table auth.{t} (user_id uuid)')
    kol = kolumny_z_funkcji(snapshot)
    daty = {'date_of_birth', 'coach_message_at', 'strava_connected_at', 'intervals_connected_at', 'intervals_token_dead_at'}
    logiczne = {'is_public', 'active', 'email_reports_enabled', 'auto_report_enabled', 'auto_monthly_enabled', 'intervals_can_write', 'intervals_can_wellness'}
    typ = lambda k: 'timestamptz' if k in daty else 'boolean' if k in logiczne else 'text'
    kol['athletes'] |= {'intervals_athlete_id', 'intervals_connected_at', 'intervals_can_write', 'intervals_can_wellness', 'intervals_token_dead_at'}
    b.sql('create table public.coaches (id uuid primary key references auth.users(id));'
          'create table public.athletes (id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users(id), '
          + ', '.join(f'{k} {"uuid" if k == "coach_id" else typ(k)}' for k in sorted(kol.pop('athletes') - {'id', 'user_id'})) + ');'
          'create table public.profiles (id uuid primary key, full_name text, avatar_url text);'
          'create table public.account_deletions_audit (uid uuid, deleted_at timestamptz);')
    kol.pop('profiles')
    kol.pop('notifications')
    b.sql('create table public.notifications (id bigint generated always as identity primary key, athlete_id uuid, from_athlete_id uuid, type text, message text, read boolean, klucz text)')
    for t, k in sorted(kol.items()):
        if t not in ZRODLA:
            b.sql(f'create table public.{t} (' + ', '.join(f'{x} {"text" if x == "email" else "uuid"}' for x in sorted(k)) + ')')
    for t in ZRODLA:
        b.sql(tabela(t))
    zdjecia = czytaj(MIG / ZRODLA['wpisy_zdjecia_log'])
    # Kolumny zdjęć, które 20261254 dodaje do wpisów, oraz prawdziwy wyzwalacz kolejki plików.
    b.sql('\n'.join(re.findall(r'^alter table public\.wpisy add column [^\n]*;$', zdjecia, re.M)))
    b.sql(re.search(r'create or replace function public\.wpisy_zdjecie_do_kolejki\(\).*?end \$\$;', zdjecia, re.S).group(0))
    b.sql(re.search(r'create trigger wpisy_zdjecie_do_kolejki.*?;', zdjecia, re.S).group(0))
    komentarze = czytaj(MIG / ZRODLA['wpisy_komentarze'])
    b.sql(re.search(r'create or replace function public\.wpisy_komentarze_kasuj_powiadomienia\(\).*?end \$\$;', komentarze, re.S).group(0))
    b.sql(re.search(r'create trigger wpisy_komentarze_kasuj_powiadomienia.*?;', komentarze, re.S).group(0))
    # Tabele, których wymagają późniejsze migracje samej funkcji.
    b.sql('''create table public.przepisy_ulubione (user_id uuid); create table public.akcja_filmy_obejrzane (user_id uuid);
             create table public.akcja_ukryte (user_id uuid); create table public.dzis_nowe_konta (user_id uuid);
             create table public.zgody (konto uuid); create table public.plan_prosby (athlete_id uuid); create table public.plan_zmiany (athlete_id uuid);''')
    b.sql(snapshot + ';')
    return b


def po_migracjach(b):
    """Te same zmiany funkcji, które przeszły na produkcji. 20261267 i 20261268 odmawiają, gdy skrót funkcji jest inny."""
    b.migracja(MIG / '20261267_usuwanie_konta_ulubione.sql')
    b.migracja(MIG / '20261268_usuwanie_konta_reszta.sql')
    blok = re.search(r"  -- delete_my_account: prośby i historia zmian planu.*?(?=\nend \$pp\$;)", czytaj(MIG / '20261274_plan_prosby.sql'), re.S).group(0)
    b.sql('do $pp$ declare def text; kotwica text; nowa text; ile integer; begin\n' + blok + '\nend $pp$;')
    b.migracja(MIG / '20261281_usuwanie_konta_zgody_intervals.sql')
    return b


if __name__ == '__main__':
    b = zbuduj()
    try:
        print(b.md5())
        print(po_migracjach(b).md5())
    finally:
        b.zamknij()
