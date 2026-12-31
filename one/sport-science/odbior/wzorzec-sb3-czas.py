#!/usr/bin/env python3
"""Niezależny wzorzec czasu i statystyki (Sports Brain III, etap I): rok kalendarzowy, sezon od 1 listopada, tydzień ISO, ostatnie 7/28/90/365 dni,
lata przestępne, biegi przez północ, późne importy i korekty. Kalendarz liczy biblioteka standardowa Pythona (datetime, zoneinfo), a nie moduł.
Wczytywanie dziennika (wersje, usunięcia, duplikaty, wiarygodność) jest wspólne z wzorzec-sb3.py i tak samo niezależne od kodu JavaScript.
python3 -I wzorzec-sb3-czas.py lata.json > wzorzec-sb3-czas.json"""
import json, sys, datetime, zoneinfo, importlib.util, pathlib
sys.dont_write_bytecode = True  # wzorzec nie zostawia plików .pyc w repozytorium
spec = importlib.util.spec_from_file_location('wzorzec_sb3', pathlib.Path(__file__).with_name('wzorzec-sb3.py'))
W = importlib.util.module_from_spec(spec); spec.loader.exec_module(W)
D = datetime.date.fromisoformat
day = datetime.timedelta(days=1)
WAW = zoneinfo.ZoneInfo('Europe/Warsaw')

def rok(r): return ('rok', str(r), datetime.date(r, 1, 1), datetime.date(r, 12, 31))
def sezon(d):
    p = d.year if (d.month, d.day) >= (11, 1) else d.year - 1
    return ('sezon', '%d/%d' % (p, p + 1), datetime.date(p, 11, 1), datetime.date(p + 1, 10, 31))
def tydzien(d):
    y, n, wd = d.isocalendar(); pon = d - day * (wd - 1)
    return ('tydzien', '%d-W%02d' % (y, n), pon, pon + day * 6)
def miesiac(d):
    od = d.replace(day=1); nast = (od + day * 32).replace(day=1)
    return ('miesiac', od.isoformat()[:7], od, nast - day)
def ostatnie(dzis, n): return ('ostatnie', 'ostatnie %d dni' % n, dzis - day * (n - 1), dzis)
def zamkniecie(d):
    n = d + day
    return int(datetime.datetime(n.year, n.month, n.day, tzinfo=WAW).timestamp() * 1000)

def podsumowanie(q, p, o, stan_na=None):
    _, nazwa, od, do = o
    b = [x for x in q['biegi'] if od <= x['d'] <= do]; zr = [x for x in b if x['r'] is not None]; dni = {x['d'] for x in b}
    j = [x for x in q['jedn'] if od <= x['d'] <= do and x['typ'] != 'Start']
    wsz = W.przygotuj(p, stan_na=stan_na, bez_flag=True)
    wa = [x for x in wsz if od <= x['d'] <= do]
    return {'nazwa': nazwa, 'od': od.isoformat(), 'do': do.isoformat(), 'dni': (do - od).days + 1, 'biegi': len(b), 'metry': sum(x['m'] or 0 for x in b), 'sekundy': sum(x['c'] or 0 for x in b),
            'biegowZRuchem': len(zr), 'ruchSekundy': sum(x['r'] for x in zr) if zr else None, 'dniAktywne': len(dni), 'najdluzszy': max(x['m'] or 0 for x in b) if b else None, 'starty': sum(1 for x in b if x['start']),
            'przezPolnoc': sum(1 for x in b if x['c'] and W.dzien_lokalny(x['utc'] + x['c'] * 1000, x['strefa']) != x['d']),
            'bezProbek': sum(1 for x in b if x['hr'] is None and x['up'] is None and x['T'] is None and x['r'] is None), 'wykluczone': sum(1 for x in q['wykl'] if od <= D(x['dzien']) <= do),
            'wszystkieAktywne': {'biegi': len(wa), 'metry': sum(x['m'] or 0 for x in wa), 'sekundy': sum(x['c'] or 0 for x in wa)},
            'plan': {'jednostki': len(j), 'metry': sum(x['cel'] or 0 for x in j), 'zBiegiem': sum(1 for x in j if x['d'] in dni)}}

REKORDY = {'5 km': 5000, '10 km': 10000, 'półmaraton': 21097.5, 'maraton': 42195}
def najlepsze(q, o):
    out = {}
    for n, m in REKORDY.items():
        tu = [x for x in q['biegi'] if (o is None or o[2] <= x['d'] <= o[3]) and x['m'] and x['c'] and not x['bieznia'] and not x['luzno'] and int(m) <= x['m'] <= m * 1.02]
        def naj(l):
            l = sorted(l, key=lambda x: (x['c'], x['d']))
            return {'dzien': l[0]['d'].isoformat(), 'czas': l[0]['c'], 'metry': l[0]['m'], 'nazwa': l[0]['nazwa']} if l else None
        out[n] = {'zawody': naj([x for x in tu if x['start']]), 'trening': naj([x for x in tu if not x['start']])}
    return out

def po_zamknieciu(q, p, o):
    k = zamkniecie(o[3])
    if k > zamkniecie(q['dzis']): return {'zamkniety': False}
    qw = W.przygotuj(p, stan_na=k); wtedy = podsumowanie(qw, p, o, k); teraz = podsumowanie(q, p, o)
    pozne = [x for x in p['zapisy'] if x['grupa'] == 'bieg' and o[2] <= D(x['dzien'] or W.dzien_lokalny(x['utc'], x.get('strefa', 'Europe/Warsaw')).isoformat()) <= o[3] and W.zapisano(x) > k]
    return {'zamkniety': True, 'chwila': k, 'wtedyMetry': wtedy['metry'], 'wtedyBiegi': wtedy['biegi'], 'roznicaMetry': teraz['metry'] - wtedy['metry'], 'roznicaBiegi': teraz['biegi'] - wtedy['biegi'], 'roznicaSekundy': teraz['sekundy'] - wtedy['sekundy'],
            'poznychWpisow': sum(1 for x in pozne if x.get('wersja', 1) == 1), 'korekt': sum(1 for x in pozne if x.get('wersja', 1) > 1)}

def osoba(p):
    q = W.przygotuj(p); dzis = q['dzis']; pierwszy = q['pierwszy'] or dzis
    okresy = [rok(r) for r in range(pierwszy.year, dzis.year + 1)]
    s = sezon(pierwszy)
    while s[2] <= dzis: okresy.append(s); s = sezon(s[3] + day)
    okresy += [ostatnie(dzis, n) for n in (7, 28, 90, 365)]
    m = miesiac(dzis)
    for _ in range(13): okresy.append(m); m = miesiac(m[2] - day)
    tyg = []; t = tydzien(pierwszy)
    while t[2] <= dzis:
        b = [x for x in q['biegi'] if t[2] <= x['d'] <= t[3]]
        tyg.append([t[1], t[2].isoformat(), len(b), sum(x['m'] or 0 for x in b), sum(x['c'] or 0 for x in b)]); t = tydzien(t[3] + day)
    return {'okresy': {o[0] + ' ' + o[1]: podsumowanie(q, p, o) for o in okresy}, 'tygodnie': tyg,
            'zamkniecie': {n: po_zamknieciu(q, p, o) for n, o in (('poprzedni rok', rok(dzis.year - 1)), ('poprzedni sezon', sezon(sezon(dzis)[2] - day)), ('poprzedni miesiac', miesiac(miesiac(dzis)[2] - day)))},
            'najlepsze': {'rok': najlepsze(q, rok(dzis.year)), 'sezon': najlepsze(q, sezon(dzis)), 'calosc': najlepsze(q, None)},
            'dni': sorted(([x['d'].isoformat(), x['m']] for x in q['biegi']), key=lambda t: t[0] + '|' + (str(t[1]) if t[1] is not None else '-'))[-12:]}

DATY = ['1999-12-31', '2000-02-29', '2004-12-31', '2008-12-29', '2010-01-03', '2015-12-31', '2016-01-03', '2020-12-31', '2021-01-01', '2021-01-03', '2021-01-04', '2024-02-29', '2024-12-29', '2024-12-30', '2024-12-31', '2025-01-01',
        '2025-10-31', '2025-11-01', '2025-12-28', '2025-12-29', '2026-01-01', '2026-03-29', '2026-10-25', '2026-10-31', '2026-11-01', '2026-12-27', '2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03', '2027-01-04', '2028-02-29', '2032-12-31', '2100-02-28', '2100-03-01']
kalendarz = {'daty': {d: {'tydzien': [tydzien(D(d))[1], tydzien(D(d))[2].isoformat(), tydzien(D(d))[3].isoformat()], 'sezon': [sezon(D(d))[1], sezon(D(d))[2].isoformat(), sezon(D(d))[3].isoformat(), (sezon(D(d))[3] - sezon(D(d))[2]).days + 1],
                          'miesiac': [miesiac(D(d))[2].isoformat(), miesiac(D(d))[3].isoformat()], 'zamkniecie': zamkniecie(D(d))} for d in DATY},
             'lata': {str(r): {'dni': (datetime.date(r, 12, 31) - datetime.date(r, 1, 1)).days + 1, 'tygodni': datetime.date(r, 12, 28).isocalendar()[1]} for r in list(range(1996, 2041)) + [1900, 2100, 2200]}}
json.dump({'opis': 'Niezależny wzorzec czasu i statystyki (Sports Brain III). Metry i sekundy są sumami dokładnymi: porównanie bez tolerancji dla liczb całkowitych, 0,001 dla sekund z dziesiątymi.',
           'kalendarz': kalendarz, 'osoby': {p['klucz']: osoba(p) for p in json.load(open(sys.argv[1]))}}, sys.stdout, ensure_ascii=False, indent=0)
print()
