#!/usr/bin/env python3
"""Niezależny wzorzec narzędzi wieloletnich (lata.mjs): rok do roku, regularność, strata, wolniej, rekord, postęp, skrócenie.
Liczy wprost z definicji w metody.mjs; wczytywanie dziennika wspólne z wzorzec-sb3.py. python3 -I wzorzec-sb3-lata.py lata.json > wzorzec-sb3-lata.json"""
import json, sys, math, datetime, importlib.util, pathlib, re, statistics
sys.dont_write_bytecode = True  # wzorzec nie zostawia plików .pyc w repozytorium
def mod(n):
    s = importlib.util.spec_from_file_location(n.replace('-', '_'), pathlib.Path(__file__).with_name(n + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
W = mod('wzorzec-sb3')
D = datetime.date.fromisoformat; day = datetime.timedelta(days=1)
REK = {'5 km': 5000, '10 km': 10000, 'półmaraton': 21097.5, 'maraton': 42195}
def rok(r): return datetime.date(r, 1, 1), datetime.date(r, 12, 31)
def sezon(d):
    p = d.year if (d.month, d.day) >= (11, 1) else d.year - 1
    return datetime.date(p, 11, 1), datetime.date(p + 1, 10, 31)
def mies(d):
    od = d.replace(day=1); return od, (od + day * 32).replace(day=1) - day
def tyg(d): y, n, _ = d.isocalendar(); return (y, n)
def wok(q, od, do): return [x for x in q['biegi'] if od <= x['d'] <= do]
def para(skala, dzis):
    if skala == 'ostatnie365': b = (dzis - day * 364, dzis); return b, (b[0] - day * 365, b[0] - day), (b[0] - day * 365, b[0] - day)
    c = sezon(dzis) if skala == 'sezon' else rok(dzis.year); pc = sezon(c[0] - day) if skala == 'sezon' else rok(dzis.year - 1)
    return (c[0], dzis), (pc[0], min(pc[0] + (dzis - c[0]), pc[1])), pc
def miary(q, od, do):
    b = wok(q, od, do); n = (do - od).days + 1; dn = sorted({x['d'] for x in b}); M = sum(x['m'] or 0 for x in b)
    tz = {tyg(x['d']) for x in b}; wsz = {tyg(od + day * i) for i in range(n)}
    prz = n if not dn else max([(dn[0] - od).days, (do - dn[-1]).days] + [(dn[i] - dn[i - 1]).days - 1 for i in range(1, len(dn))])
    pon = od - day * od.weekday(); t = []
    while pon <= do: t.append(sum(x['m'] or 0 for x in b if pon <= x['d'] <= pon + day * 6)); pon += day * 7
    sr = sum(t) / len(t); sp = [x for x in b if W.tsp(x) is not None]; tt = lambda x: x['r'] or x['c']; hr = [x for x in sp if x['hr'] is not None]
    T = [x['T'] for x in b if x['T'] is not None]; up = [x for x in b if x['up'] is not None and x['m']]; zm = [x for x in b if x['m']]
    j = [x for x in q['jedn'] if od <= x['d'] <= do and x['typ'] != 'Start']
    return {'biegi': len(b), 'metry': M, 'dni': len(dn), 'tygZ': len(tz), 'udzial': len(tz) / len(wsz) * 100, 'naTydzien': len(b) / n * 7, 'mNaTydzien': M / n * 7, 'przerwa': prz, 'najdl': max(x['m'] or 0 for x in b) if b else None,
            'starty': sum(1 for x in b if x['start']), 'zmiennosc': math.sqrt(sum((v - sr) ** 2 for v in t) / len(t)) / sr * 100 if sr > 0 else None, 'tsp': sum(tt(x) for x in sp) * 1000 / sum(x['m'] for x in sp) if sp else None, 'nsp': len(sp),
            'hr': sum(x['hr'] * tt(x) for x in hr) / sum(tt(x) for x in hr) if hr else None, 'T': sum(T) / len(T) if T else None, 'up': sum(x['up'] for x in up) / sum(x['m'] for x in up) * 1000 if up else None,
            'srBieg': M / len(zm) if zm else None, 'bieznia': sum(1 for x in b if x['bieznia']) / len(b) * 100 if b else None, 'dost': ', '.join(sorted({x['dostawca'] for x in b})),
            'real': sum(1 for x in j if W.klasa(x, q)[0] != 'niewykonana') / len(j) * 100 if j else None}
def naj(q, od, do, m):
    l = sorted([x for x in q['biegi'] if od <= x['d'] <= do and x['start'] and x['m'] and x['c'] and not x['luzno'] and int(m) <= x['m'] <= m * 1.02], key=lambda x: (x['c'], x['d']))
    return l[0] if l else None
def roz(a, b): return None if a is None or b is None else a - b

def porownanie(q, skala):
    B, A, PC = para(skala, q['dzis']); b, a = miary(q, *B), miary(q, *A)
    if not b['biegi'] and not a['biegi']: return None
    o = {}
    for n, k in (('dystans', 'metry'), ('biegi', 'biegi'), ('dni z biegiem', 'dni'), ('tygodnie z biegiem', 'tygZ'), ('najdłuższa przerwa', 'przerwa'), ('najdłuższy bieg', 'najdl'), ('starty', 'starty'), ('realizacja jednostek planu', 'real')):
        o['teraz: ' + n] = b[k]; o['wcześniej: ' + n] = a[k]
        if b[k] is not None and a[k] is not None: o['różnica: ' + n] = b[k] - a[k]
    if skala != 'ostatnie365': o['wcześniej, cały okres: dystans'] = miary(q, *PC)['metry']
    for n, m in REK.items():
        x, y = naj(q, *B, m), naj(q, *PC, m)
        if x: o['teraz: najlepszy start ' + n] = x['c']
        if y: o['wcześniej: najlepszy start ' + n] = y['c']
        if x and y: o['różnica: najlepszy start ' + n] = x['c'] - y['c']
    return o
def regularnosc(q, skala):
    B, A, _ = para(skala, q['dzis']); b, a = miary(q, *B), miary(q, *A)
    if not b['biegi'] and not a['biegi']: return None
    o = {}
    for n, k in (('udział tygodni z biegiem', 'udzial'), ('biegi na tydzień', 'naTydzien'), ('najdłuższa przerwa', 'przerwa'), ('zmienność tygodni', 'zmiennosc')):
        o['teraz: ' + n] = b[k] if b['biegi'] or k in ('naTydzien', 'przerwa', 'udzial') else None; o['wcześniej: ' + n] = a[k] if a['biegi'] or k in ('naTydzien', 'przerwa', 'udzial') else None
        if o['teraz: ' + n] is not None and o['wcześniej: ' + n] is not None: o['zmiana: ' + n] = b[k] - a[k]
    return o
def strata(q, skala='ostatnie365'):
    od, do = para(skala, q['dzis'])[0]; b = wok(q, od, do)
    if not b: return None
    M = []; d = od.replace(day=1)
    while d <= do:
        m0, m1 = mies(d)
        if m0 >= od and m1 <= do:
            j = [x for x in q['jedn'] if m0 <= x['d'] <= m1 and x['typ'] != 'Start']
            M.append((m0.isoformat()[:7], sum(x['m'] or 0 for x in wok(q, m0, m1)), sum(x['cel'] or 0 for x in j) if j else None))
        d = m1 + day
    med = statistics.median([m[1] for m in M]) if M else None; zp = [m for m in M if m[2] is not None]
    wp = None
    for m in zp:
        if wp is None or m[2] - m[1] > wp[2] - wp[1]: wp = m
    wm = None
    for m in M:
        if wm is None or m[1] < wm[1]: wm = m
    dn = sorted({x['d'] for x in b}); pr = [(dn[i] - dn[i - 1]).days - 1 for i in range(1, len(dn)) if (dn[i] - dn[i - 1]).days - 1 > 14]
    if (do - dn[-1]).days > 14: pr.append((do - dn[-1]).days)
    o = {'typowy miesiąc: dystans': med, 'przerwy dłuższe niż 14 dni': len(pr), 'dni w przerwach dłuższych niż 14 dni': sum(pr)}
    if wp: o.update({'największy niedobór wobec planu: dystans wykonany': wp[1], 'największy niedobór wobec planu: dystans planu': wp[2], 'największy niedobór wobec planu': wp[2] - wp[1], '_miesiacPlanu': wp[0]})
    if wm and med is not None: o.update({'najsłabszy miesiąc: dystans': wm[1], 'najsłabszy miesiąc wobec typowego': med - wm[1], '_miesiacNajslabszy': wm[0]})
    if pr: o['najdłuższa przerwa'] = max(pr)
    return o
def wolniej(q, n=28):
    dz = q['dzis']; B = (dz - day * (n - 1), dz); A = (B[0] - day * n, B[0] - day); R = (B[0] - day * 364, B[1] - day * 364); b, a, r = miary(q, *B), miary(q, *A), miary(q, *R)
    if not b['biegi'] or b['nsp'] < 3 or a['nsp'] < 3: return None
    d = b['tsp'] - a['tsp']; kier = 'wolniej' if d >= 3 else 'szybciej' if d <= -3 else 'bez wyraźnej zmiany'
    o = {'teraz: tempo biegów spokojnych': b['tsp'], 'wcześniej: tempo biegów spokojnych': a['tsp'], 'zmiana tempa biegów spokojnych': d, '_werdykt': 'biegi spokojne: ' + kier}
    if r['nsp'] >= 3: o.update({'rok wcześniej: tempo biegów spokojnych': r['tsp'], 'zmiana wobec roku wcześniej': b['tsp'] - r['tsp']})
    for nz, k in (('temperatura biegów', 'T'), ('podejścia na kilometr', 'up'), ('tętno biegów spokojnych', 'hr'), ('dystans na tydzień', 'mNaTydzien'), ('średni dystans biegu', 'srBieg'), ('udział biegów na bieżni', 'bieznia')):
        o['teraz: ' + nz] = b[k]; o['wcześniej: ' + nz] = a[k]
    h = []
    if kier == 'wolniej':
        dT, dP, dH = roz(b['T'], a['T']), roz(b['up'], a['up']), roz(b['hr'], a['hr'])
        if dT is not None and dT > 5: h.append('cieplej')
        if dP is not None and dP > 5: h.append('podejść')
        if a['mNaTydzien'] > 0 and (b['mNaTydzien'] - a['mNaTydzien']) / a['mNaTydzien'] * 100 > 20: h.append('dystans na tydzień')
        if b['srBieg'] and a['srBieg'] and (b['srBieg'] - a['srBieg']) / a['srBieg'] * 100 > 20: h.append('dłuższe')
        if abs(b['bieznia'] - a['bieznia']) > 20: h.append('bieżni')
        if b['dost'] != a['dost']: h.append('urządzenie')
        if miary(q, A[0], B[1])['przerwa'] > 14: h.append('przerwa')
        if dH is not None and dH <= -3: h.append('tętno')
    o['_hipotezy'] = h
    return o
def ten_sam(a, b):
    f = lambda s: re.sub(r'\d+', '', s).strip().lower()
    return bool(a['nazwa'] and b['nazwa'] and f(a['nazwa']) == f(b['nazwa']))
def rekord(q):
    st = [x for x in q['biegi'] if x['start'] and x['m'] and x['c'] and not x['luzno']]
    if not st: return None
    S = st[-1]; wcz = [x for x in st if x['d'] < S['d']]; o = {'start: czas': S['c'], 'start: dystans zmierzony': S['m']}
    D_ = next(((n, m) for n, m in REK.items() if int(m) <= S['m'] <= m * 1.02), None)
    tr = [x for x in wcz if ten_sam(x, S) and abs(x['m'] - S['m']) <= S['m'] * .02]; nt = min(tr, key=lambda x: x['c']) if tr else None
    if not D_: w = ('najlepszy wynik na tej trasie, poza listą rekordów' if S['c'] < nt['c'] else 'bez poprawy na tej trasie') if nt else 'poza listą rekordów'
    else:
        n, m = D_; nd = [x for x in wcz if int(m) <= x['m'] <= m * 1.02]; best = lambda l: min(l, key=lambda x: x['c']) if l else None
        z = best(nd); r = best([x for x in nd if x['d'].year == S['d'].year]); s = best([x for x in nd if sezon(x['d']) == sezon(S['d'])])
        if z: o['poprzedni najlepszy start na ' + n + ': czas'] = z['c']; o['różnica wobec poprzedniego najlepszego'] = S['c'] - z['c']
        w = 'pierwszy start na dystansie w dzienniku' if not z else 'rekord życiowy w dzienniku' if S['c'] < z['c'] else 'najlepszy start roku, nie rekord życiowy' if not r or S['c'] < r['c'] else 'najlepszy start sezonu, nie rekord życiowy' if not s or S['c'] < s['c'] else 'bez rekordu'
    if nt: o['najlepszy wcześniejszy wynik na tej trasie: czas'] = nt['c']; o['różnica wobec najlepszego na tej trasie'] = S['c'] - nt['c']
    o['_werdykt'] = w; o['_start'] = S['d'].isoformat()
    return o
def postep(q):
    dz = q['dzis']; o1 = (dz - day * 364, dz); o0 = (o1[0] - day * 365, o1[0] - day); b90 = (dz - day * 89, dz); a90 = (b90[0] - day * 364, b90[1] - day * 364)
    if not wok(q, *o1): return None
    o = {}; syg = []; lep = gor = 0
    for n, m in REK.items():
        x, y = naj(q, *o1, m), naj(q, datetime.date(1900, 1, 1), o0[1], m)
        if x and y:
            o['różnica: najlepszy start ' + n] = x['c'] - y['c']
            if x['c'] < y['c']: lep += 1
            else: gor += 1
    if lep or gor: syg.append(1 if lep and not gor else -1 if gor and not lep else 0)
    B, A = miary(q, *b90), miary(q, *a90)
    if B['nsp'] >= 3 and A['nsp'] >= 3:
        d = B['tsp'] - A['tsp']; dh = roz(B['hr'], A['hr']); o['zmiana tempa biegów spokojnych'] = d
        if dh is not None: o['zmiana tętna biegów spokojnych'] = dh
        syg.append(1 if d <= -3 and (dh is None or dh < 3) else -1 if d >= 3 and (dh is None or dh > -3) else 0)
    M1, M0 = miary(q, *o1), miary(q, *o0); o['ostatnie 365 dni: dystans'] = M1['metry']; o['poprzednie 365 dni: dystans'] = M0['metry'] if M0['biegi'] else None
    if M0['biegi']: o['zmiana dystansu'] = M1['metry'] - M0['metry']
    p, m = sum(1 for x in syg if x > 0), sum(1 for x in syg if x < 0)
    o['_werdykt'] = 'brak sygnałów do porównania' if not syg else 'sygnały wskazują postęp' if p and not m else 'sygnały nie wskazują postępu' if m and not p else 'sygnały są rozbieżne' if p and m else 'bez wyraźnej zmiany'
    return o
def skrocenie(q, proc=None, cap=None):
    od, do = W.okno(q); b = [x for x in wok(q, od, do) if x['m'] and x['c']]; d = (do - od).days + 1
    if not b: return None
    f = (lambda x: x['m'] * (1 - proc / 100)) if proc else (lambda x: min(x['m'], cap)); m0 = sum(x['m'] for x in b); m1 = sum(f(x) for x in b); c0 = sum(x['c'] for x in b); c1 = sum(x['c'] * f(x) / x['m'] for x in b)
    return {'dystans na tydzień teraz': m0 / d * 7, 'dystans na tydzień po skróceniu': m1 / d * 7, 'różnica dystansu na tydzień': (m1 - m0) / d * 7, 'czas biegu na tydzień teraz': c0 / d * 7, 'czas biegu na tydzień po skróceniu': c1 / d * 7,
            'różnica czasu na tydzień': (c1 - c0) / d * 7, 'najdłuższy bieg teraz': max(x['m'] for x in b), 'najdłuższy bieg po skróceniu': max(f(x) for x in b), 'biegi, które by się skróciły': sum(1 for x in b if f(x) < x['m'])}
out = {}
for p in json.load(open(sys.argv[1])):
    q = W.przygotuj(p)
    out[p['klucz']] = {'lata_porownanie rok': porownanie(q, 'rok'), 'lata_porownanie sezon': porownanie(q, 'sezon'), 'lata_porownanie ostatnie365': porownanie(q, 'ostatnie365'), 'lata_regularnosc rok': regularnosc(q, 'rok'), 'lata_regularnosc sezon': regularnosc(q, 'sezon'),
                       'lata_strata ostatnie365': strata(q), 'lata_strata rok': strata(q, 'rok'), 'lata_wolniej 28': wolniej(q), 'lata_wolniej 60': wolniej(q, 60), 'lata_wolniej 120': wolniej(q, 120), 'lata_rekord': rekord(q), 'lata_postep': postep(q),
                       'sezon_gdyby skrocenie 20': skrocenie(q, proc=20), 'sezon_gdyby skrocenie 12km': skrocenie(q, cap=12000)}
json.dump({'opis': 'Niezależny wzorzec narzędzi wieloletnich. null: narzędzie nie ma liczb (brak danych). Pola z podkreśleniem to etykiety, nie liczby.', 'osoby': out}, sys.stdout, ensure_ascii=False, indent=0); print()
