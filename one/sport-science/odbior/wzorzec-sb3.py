#!/usr/bin/env python3
"""Niezależny wzorzec analizy sezonu (Sports Brain III). Liczy z opisu definicji (nagłówek sezon.mjs), nie czyta żadnego pliku One ani modułu.
Wejście: zrzut samych danych profili (zrzut-sb3.mjs). Wyjście: dla każdego profilu i narzędzia nazwy liczb z wartościami (None = brak liczby).
python3 -I wzorzec-sb3.py sezony.json > wzorzec-sb3.json"""
import json, sys, math, datetime, zoneinfo
D = datetime.date.fromisoformat
day = datetime.timedelta(days=1)
JAKOSC = {'Tempo', 'Interwały', 'Rytmy', 'Podbiegi', 'Progresja'}

def dzien_lokalny(ms, strefa='Europe/Warsaw'):
    return (datetime.datetime(1970, 1, 1, tzinfo=datetime.timezone.utc) + datetime.timedelta(milliseconds=ms)).astimezone(zoneinfo.ZoneInfo(strefa)).date()

def zapisano(x):
    return x['zapisano'] if x.get('zapisano') is not None else x['utc'] + (x['czas'] * 1000 if x['czas'] and x['czas'] > 0 else 0)

def przygotuj(p, trener=False, stan_na=None, bez_flag=False):
    dzis = D(p['dzis'])
    # poprawka jest wersją tego samego zapisu: zostaje najwyższa; usunięcie to wersja nieaktywna; dzień to lokalny dzień startu
    ost = {}
    for x in p['zapisy']:
        if stan_na is not None and zapisano(x) > stan_na: continue
        k = (x['dostawca'], x['id'])
        if k not in ost or x.get('wersja', 1) > ost[k].get('wersja', 1): ost[k] = x
    wersje = [dict(x, dzien=(x['dzien'] or dzien_lokalny(x['utc'], x.get('strefa', 'Europe/Warsaw')).isoformat())) for x in ost.values() if x.get('aktywny', True)]
    oznaczone = sum(1 for x in wersje if x['duplikat'])
    z = [x for x in wersje if not x['duplikat']]
    z.sort(key=lambda x: (x['dzien'], x['utc']))
    wszystkie = len(z)
    # ten sam bieg z dwóch urządzeń: start do 2 minut, dystans do 3%; zostaje wcześniejszy
    akt = []
    for x in z:
        if any(y['dostawca'] != x['dostawca'] and abs(y['utc'] - x['utc']) <= 120000 and x['metry'] and y['metry'] and abs(y['metry'] - x['metry']) <= 0.03 * y['metry'] for y in akt): continue
        akt.append(x)
    dup = oznaczone + wszystkie - len(akt)
    akt = [x for x in akt if D(x['dzien']) <= dzis]
    if bez_flag: return [{'d': D(x['dzien']), 'm': x['metry'] if x['metry'] and x['metry'] > 0 else None, 'c': x['czas'] if x['czas'] and x['czas'] > 0 else None} for x in akt if x['grupa'] == 'bieg']
    poza = [x for x in akt if x['sprzedZgody']] if trener else []
    wid = [x for x in akt if not (trener and x['sprzedZgody'])]
    biegi, wykl, ozn, ost = [], [], [], {}
    for w in [x for x in wid if x['grupa'] == 'bieg']:
        f, m, c = [], w['metry'], w['czas']
        if (m is not None and m <= 0) or (c is not None and c <= 0): f.append('zero')
        else:
            if m and c:
                t = c * 1000 / m
                if t < (90 if m <= 400 else 120) or t > 1200: f.append('tempo')
            if w['ruch'] and c and w['ruch'] > c + 1: f.append('ruch')
        pop = ost.get(w['dostawca'])
        if pop and w['utc'] < pop['utc'] + (pop['czas'] or 0) * 1000: f.append('naklad')
        if w['tetno'] is not None and (w['tetno'] < 30 or w['tetno'] > 230): f.append('tetno')
        if w['podejscia'] is not None and m and m > 0 and w['podejscia'] / m * 1000 > 300: f.append('podejscia')
        if w['zrodlo'] == 'recznie': f.append('reczny')
        if w['zapisano'] is not None and w['zapisano'] - w['utc'] >= 172800000: f.append('opozniony')
        if m is None: f.append('bezDystansu')
        if any(x in ('zero', 'tempo', 'ruch', 'naklad') for x in f): wykl.append({'dzien': w['dzien'], 'flagi': f}); continue
        ost[w['dostawca']] = w
        if f: ozn.append({'dzien': w['dzien'], 'flagi': f})
        biegi.append({'d': D(w['dzien']), 'm': m if m and m > 0 else None, 'c': c if c and c > 0 else None, 'r': w['ruch'] if w['ruch'] and w['ruch'] > 0 else None, 'rodzaj': w['rodzaj'], 'start': (w['zawody'] or w['rodzaj'] == 'Start') and not w.get('bieznia', False), 'nazwa': w['nazwa'], 'teren': w['teren'], 'dostawca': w['dostawca'], 'bieznia': w.get('bieznia', False), 'luzno': w.get('luzno', False), 'utc': w['utc'], 'strefa': w.get('strefa', 'Europe/Warsaw'),
                      'hr': None if 'tetno' in f else w['tetno'], 'up': None if 'podejscia' in f else w['podejscia'], 'T': w['temperatura'], 'f': f})
    return {'dzis': dzis, 'biegi': biegi, 'wykl': wykl, 'ozn': ozn, 'inne': [D(x['dzien']) for x in wid if x['grupa'] != 'bieg'], 'poza': len(poza), 'dup': dup,
            'jedn': [dict(j, d=D(j['data'])) for j in p['jednostki'] if D(j['data']) <= dzis], 'nied': [(D(n['od']), D(n['do'])) for n in p['niedostepnosci']], 'zgl': [D(x['dzien']) for x in p['zgloszenia']], 'pierwszy': biegi[0]['d'] if biegi else None}

pon = lambda d: d - day * d.weekday()
def okno(q): return pon(q['dzis'] - day * 357), q['dzis']
def nach(x, y):
    n = len(x); mx, my = sum(x) / n, sum(y) / n; sxx = sum((v - mx) ** 2 for v in x)
    return sum((v - mx) * (y[i] - my) for i, v in enumerate(x)) / sxx if sxx else None
def tsp(b): return (b['r'] or b['c']) * 1000 / b['m'] if b['rodzaj'] == 'Spokojny' and b['m'] and b['c'] and not b['bieznia'] else None

def przeglad(q):
    od, do = okno(q); b = [x for x in q['biegi'] if od <= x['d'] <= do]
    if not b: return None
    n = (do - od).days // 7 + 1; m = [0] * n; ile = [0] * n
    for x in b: k = (x['d'] - od).days // 7; m[k] += x['m'] or 0; ile[k] += 1
    sr = sum(m) / n; dn = sorted({x['d'] for x in b}); seria = biez = 0
    for v in ile: biez = biez + 1 if v else 0; seria = max(seria, biez)
    przerwa = (do - dn[-1]).days
    for i in range(1, len(dn)): przerwa = max(przerwa, (dn[i] - dn[i - 1]).days - 1)
    k = n // 3; sp = [((x['d'] - od).days, tsp(x)) for x in b if tsp(x) is not None]
    dosc = len(sp) >= 8 and sp[-1][0] - sp[0][0] >= 56
    return {'tygodnie w okresie': n, 'biegi': len(b), 'dystans': sum(m), 'średnio na tydzień': sr, 'tygodnie z biegiem': sum(1 for v in ile if v), 'najdłuższa seria tygodni z biegiem': seria, 'najdłuższa przerwa': przerwa,
            'zmienność tygodni': math.sqrt(sum((v - sr) ** 2 for v in m) / n) / sr * 100 if sr > 0 else None, 'trend tygodniowego dystansu': nach(list(range(n)), m) if n >= 8 else None,
            'pierwsza część okresu: średnio na tydzień': sum(m[:k]) / k, 'ostatnia część okresu: średnio na tydzień': sum(m[-k:]) / k,
            'zmiana tempa biegów spokojnych na 4 tygodnie': nach([a for a, _ in sp], [t for _, t in sp]) * 28 if dosc else None, 'starty': sum(1 for x in b if x['start'])}

def klasa(j, q):
    t = [b for b in q['biegi'] if b['d'] == j['d']]
    if not t: return 'niewykonana', 0
    m = sum(b['m'] or 0 for b in t)
    if not m or not j['cel']: return 'bez dystansu', m
    pr = m / j['cel'] * 100
    return ('częściowo' if pr <= 70 else 'ponad plan' if pr >= 130 else 'zgodnie'), m

def blok(q, s):
    od, do = s['d'] - day * 84, s['d'] - day; b = [x for x in q['biegi'] if od <= x['d'] <= do]; m = [0] * 12; ile = [0] * 12
    for x in b: k = math.ceil((s['d'] - x['d']).days / 7) - 1; m[k] += x['m'] or 0; ile[k] += 1
    top = sorted(m[2:], reverse=True)[:3]; sz = sum(top) / 3; j = [x for x in q['jedn'] if od <= x['d'] <= do and x['typ'] != 'Start']
    return {'dystans': sum(m), 'najdłuższy bieg': max([x['m'] or 0 for x in b] + [0]), 'tydzień szczytowy': max(m), 'biegi długie': sum(1 for x in b if x['rodzaj'] == 'Długi'), 'treningi jakościowe': sum(1 for x in b if x['rodzaj'] in JAKOSC),
            'tygodnie bez biegu': sum(1 for v in ile if not v), 'ostatnie dwa tygodnie wobec szczytu': (m[0] + m[1]) / 2 / sz * 100 if sz else None,
            'realizacja jednostek planu': sum(1 for x in j if klasa(x, q)[0] != 'niewykonana') / len(j) * 100 if j else None, 'pelny': q['pierwszy'] is not None and q['pierwszy'] <= od}

def wybierz(q):
    st = [x for x in q['biegi'] if x['start'] and x['m'] and x['c']]
    if not st: return None, None, False
    s = st[-1]; wcz = st[:-1]; ten = [x for x in wcz if abs(x['m'] - s['m']) <= 0.02 * max(x['m'], s['m'])]
    return s, (ten[-1] if ten else wcz[-1] if wcz else None), bool(ten)

def przygotowania(q):
    s, a, _ = wybierz(q)
    if not s: return None
    B = blok(q, s); A = blok(q, a) if a else None; w = {'_pelne': B['pelny'] and (A is None or A['pelny'])}
    for k in B:
        if k == 'pelny': continue
        w['przygotowanie: ' + k] = B[k]
        if A:
            w['poprzednie przygotowanie: ' + k] = A[k]
            if B[k] is not None and A[k] is not None: w['różnica: ' + k] = B[k] - A[k]
    return w

def starty(q):
    B, A, ten = wybierz(q)
    if not B or not ten: return None
    tempo = lambda s: s['c'] * 1000 / s['m']; pk = lambda s: None if s['up'] is None else s['up'] / s['m'] * 1000; pl = lambda s: None if s['up'] is None else s['c'] * 1000 / (s['m'] + 10 * s['up'])
    roz, nie = [], []
    if abs(B['m'] - A['m']) / A['m'] > 0.01: roz.append('dystans zmierzony')
    if pk(A) is None or pk(B) is None: nie.append('podejścia')
    elif abs(pk(B) - pk(A)) > 5: roz.append('podejścia')
    if A['T'] is None or B['T'] is None: nie.append('temperatura')
    elif abs(B['T'] - A['T']) > 5: roz.append('temperatura')
    if (A['teren'] or 'brak') != (B['teren'] or 'brak'): roz.append('teren')
    w = {'wcześniejszy start: czas': A['c'], 'późniejszy start: czas': B['c'], 'różnica czasu': B['c'] - A['c'], 'wcześniejszy start: tempo': tempo(A), 'późniejszy start: tempo': tempo(B), 'różnica tempa': tempo(B) - tempo(A),
         'wcześniejszy start: dystans zmierzony': A['m'], 'późniejszy start: dystans zmierzony': B['m'], 'wcześniejszy start: podejścia na kilometr': pk(A), 'późniejszy start: podejścia na kilometr': pk(B),
         'wcześniejszy start: temperatura': A['T'], 'późniejszy start: temperatura': B['T'],
         '_werdykt': 'warunki różne' if roz else 'warunki nieznane' if len(nie) == 2 else 'warunki częściowo znane, bez różnic w tym, co znane' if nie else 'warunki porównywalne', '_roznice': roz, '_nieznane': nie}
    if 'podejścia' in roz: w.update({'wcześniejszy start: tempo równoważne po płaskim': pl(A), 'późniejszy start: tempo równoważne po płaskim': pl(B), 'różnica tempa równoważnego po płaskim': pl(B) - pl(A)})
    return w

OPIS = {'niedostepnosc': 'zgłoszona niedostępność w tym dniu', 'zgloszenie': 'zgłoszenie w dzienniku odczuć tego dnia albo do dwóch dni wcześniej', 'przesuniecie': 'bieg o podobnym dystansie dzień wcześniej albo później, w dniu bez jednostki planu',
        'start': 'start w odstępie do dwóch dni', 'innaAktywnosc': 'inna aktywność zapisana tego dnia', 'zapisNiewiarygodny': 'tego dnia jest zapis biegu wykluczony jako niewiarygodny', 'brak': 'brak przyczyny w danych'}
def odch(q, od, do, zdrowie=False):
    j = [x for x in q['jedn'] if od <= x['d'] <= do and x['typ'] != 'Start']; plan = {x['d'] for x in q['jedn']}; sd = [b['d'] for b in q['biegi'] if b['start']]; bd = sorted({b['d'] for b in q['biegi']}); out = []
    for x in j:
        k, m = klasa(x, q); pr = []; wp = False
        if k not in ('zgodnie', 'bez dystansu'):
            if any(a <= x['d'] <= b for a, b in q['nied']): pr.append('niedostepnosc')
            if zdrowie and any(0 <= (x['d'] - z).days <= 2 for z in q['zgl']): pr.append('zgloszenie')
            if k == 'niewykonana' and any((x['d'] + day * o) not in plan and any(b['d'] == x['d'] + day * o and b['m'] and x['cel'] and 70 < b['m'] / x['cel'] * 100 < 130 for b in q['biegi']) for o in (1, -1)): pr.append('przesuniecie')
            if any(1 <= abs((s - x['d']).days) <= 2 for s in sd): pr.append('start')
            if x['d'] in q['inne']: pr.append('innaAktywnosc')
            if k == 'niewykonana':
                wcz = [b for b in bd if b < x['d']]; poz = [b for b in bd if b > x['d']]
                if ((poz[0] if poz else q['dzis'] + day) - (wcz[-1] if wcz else x['d'] - day * 400)).days - 1 > 14: wp = True
            if k == 'niewykonana' and any(D(w['dzien']) == x['d'] for w in q['wykl']): pr.append('zapisNiewiarygodny')
            pr = pr or ['brak']
        out.append({'d': x['d'], 'k': k, 'm': m, 'cel': x['cel'] or 0, 'pr': pr, 'wp': wp})
    return out
def odchylenia(q, zdrowie=False):
    od, do = okno(q); l = odch(q, od, do, zdrowie and bool(q['zgl']))
    if not l: return None
    ile = lambda k: sum(1 for x in l if x['k'] == k); cel = sum(x['cel'] for x in l); dni = {x['d'] for x in l}
    w = {'jednostki planu': len(l), 'wykonane zgodnie': ile('zgodnie'), 'wykonane częściowo': ile('częściowo'), 'wykonane ponad plan': ile('ponad plan'), 'wykonane bez dystansu': ile('bez dystansu'), 'niewykonane': ile('niewykonana'),
         'realizacja jednostek': (len(l) - ile('niewykonana')) / len(l) * 100, 'realizacja dystansu': sum(x['m'] for x in l) / cel * 100 if cel else None,
         'niewykonane w przerwie w bieganiu dłuższej niż 14 dni': sum(1 for x in l if x['wp']),
         'biegi dopisane po czasie': sum(1 for b in q['biegi'] if od <= b['d'] <= do and 'opozniony' in b['f'] and b['d'] in dni)}
    for k, o in OPIS.items():
        if k == 'zgloszenie' and not (zdrowie and q['zgl']): continue
        w['odchylenia: ' + o] = sum(1 for x in l if k in x['pr'])
    return w

def miary(q, od, do):
    b = [x for x in q['biegi'] if od <= x['d'] <= do]; d = (do - od).days + 1; sp = [x for x in b if tsp(x) is not None]; t = lambda x: x['r'] or x['c']; hr = [x for x in sp if x['hr'] is not None]; up = [x for x in b if x['up'] is not None and x['m']]
    j = [x for x in q['jedn'] if od <= x['d'] <= do and x['typ'] != 'Start']; M = sum(x['m'] or 0 for x in b)
    return {'dystans na tydzień': M / d * 7, 'biegi na tydzień': len(b) / d * 7, 'najdłuższy bieg': max(x['m'] or 0 for x in b) if b else None, 'udział treningów jakościowych': sum(1 for x in b if x['rodzaj'] in JAKOSC) / len(b) * 100 if b else None,
            'tempo biegów spokojnych': sum(t(x) for x in sp) * 1000 / sum(x['m'] for x in sp) if sp else None, 'tętno biegów spokojnych': sum(x['hr'] * t(x) for x in hr) / sum(t(x) for x in hr) if hr else None,
            'podejścia na kilometr': sum(x['up'] for x in up) / sum(x['m'] for x in up) * 1000 if up else None, 'realizacja jednostek planu': sum(1 for x in j if klasa(x, q)[0] != 'niewykonana') / len(j) * 100 if j else None, '_biegi': len(b)}
def zmiana(q, A=None, B=None):
    if B is None: B = (q['dzis'] - day * 27, q['dzis'])
    if A is None: A = (B[0] - day * ((B[1] - B[0]).days + 1), B[0] - day)
    a, b = miary(q, *A), miary(q, *B)
    if not a['_biegi'] and not b['_biegi']: return None
    w = {}
    for k in a:
        if k[0] == '_': continue
        w['wcześniej: ' + k] = a[k]; w['teraz: ' + k] = b[k]
        if a[k] is not None and b[k] is not None: w['zmiana: ' + k] = b[k] - a[k]
    return w

def gdyby_wykonane(q):
    od, do = okno(q); l = odch(q, od, do)
    if not l: return None
    br = [x for x in l if x['k'] == 'niewykonana' and 'niedostepnosc' not in x['pr']]; cel = sum(x['cel'] for x in l); wyk = sum(x['m'] for x in l); dod = sum(x['cel'] for x in br); nie = sum(1 for x in l if x['k'] == 'niewykonana')
    return {'jednostki niewykonane poza zgłoszoną niedostępnością': len(br), 'dystans tych jednostek': dod, 'dystans wykonany': wyk, 'dystans, gdyby je wykonano': wyk + dod, 'realizacja dystansu teraz': wyk / cel * 100 if cel else None,
            'realizacja dystansu, gdyby je wykonano': (wyk + dod) / cel * 100 if cel else None, 'realizacja jednostek teraz': (len(l) - nie) / len(l) * 100, 'realizacja jednostek, gdyby je wykonano': (len(l) - nie + len(br)) / len(l) * 100}
def gdyby_czestosc(q, n):
    od, do = okno(q); b = [x for x in q['biegi'] if od <= x['d'] <= do and x['m']]; d = (do - od).days + 1
    if not b: return None
    sr = sum(x['m'] for x in b) / len(b); teraz = sum(x['m'] for x in b) / d * 7
    return {'biegi na tydzień teraz': len(b) / d * 7, 'średni dystans biegu': sr, 'dystans na tydzień teraz': teraz, 'dystans na tydzień przy podanej liczbie biegów': n * sr, 'różnica na tydzień': n * sr - teraz}

FL = {'tempo': 'wykluczone: tempo poza zakresem biegu', 'ruch': 'wykluczone: czas ruchu dłuższy od czasu całkowitego', 'zero': 'wykluczone: zerowy albo ujemny dystans lub czas', 'naklad': 'wykluczone: zapis nakłada się w czasie na wcześniejszy zapis z tego samego urządzenia',
      'tetno': 'oznaczone: tętno poza zakresem 30–230: pomiar tętna pominięty', 'podejscia': 'oznaczone: ponad 300 m podejść na kilometr: przewyższenie pominięte', 'reczny': 'oznaczone: wpis ręczny: bez śladu GPS', 'opozniony': 'oznaczone: wpis dopisany co najmniej dwie doby po biegu', 'bezDystansu': 'oznaczone: bieg bez dystansu'}
def dane(q, trener=False):
    od, do = okno(q); b = [x for x in q['biegi'] if od <= x['d'] <= do]; wy = [x for x in q['wykl'] if od <= D(x['dzien']) <= do]; oz = [x for x in q['ozn'] if od <= D(x['dzien']) <= do]
    if not b and not wy: return None
    w = {'zapisy biegów': len(b) + len(wy), 'zapisy wykluczone': len(wy), 'duplikaty odrzucone w dzienniku': q['dup']}
    for k, o in FL.items(): w[o] = sum(1 for x in wy + oz if k in x['flagi'])
    for k, o in (('m', 'dystans'), ('r', 'czas ruchu'), ('hr', 'tętno'), ('up', 'przewyższenia'), ('T', 'temperatura')): w['biegi z pomiarem: ' + o] = sum(1 for x in b if x[k] is not None)
    if trener: w['biegi sprzed zgody dla obecnego trenera'] = q['poza']
    return w

def glowny(plik):
    clean = lambda w: None if w is None else {k: (v.isoformat() if isinstance(v, datetime.date) else v) for k, v in w.items()}
    out = {}
    for p in json.load(open(plik)):
        q = przygotuj(p); od, do = okno(q); A = (od, od + day * 83); B = (do - day * 83, do)
        o = {'sezon_przeglad': przeglad(q), 'sezon_przygotowania': przygotowania(q), 'sezon_starty': starty(q), 'sezon_odchylenia': odchylenia(q), 'sezon_odchylenia+zdrowie': odchylenia(q, True), 'sezon_zmiana': zmiana(q),
             'sezon_zmiana+okresy': zmiana(q, A, B), 'sezon_gdyby+wykonane': gdyby_wykonane(q), 'sezon_gdyby+czestosc': gdyby_czestosc(q, 5), 'sezon_dane': dane(q)}
        if any(x['sprzedZgody'] for x in p['zapisy']):
            t = przygotuj(p, True); o.update({'trener:sezon_przeglad': przeglad(t), 'trener:sezon_dane': dane(t, True), 'trener:sezon_starty': starty(t)})
        out[p['klucz']] = {k: clean(v) for k, v in o.items()}
        out[p['klucz']]['_okresy'] = {'a': [A[0].isoformat(), A[1].isoformat()], 'b': [B[0].isoformat(), B[1].isoformat()]}
    json.dump({'opis': 'Niezależny wzorzec analizy sezonu (Sports Brain III). Klucze z podkreśleniem to cechy wyniku, pozostałe to liczby po nazwie. Tolerancja 0,002.', 'profile': out}, sys.stdout, ensure_ascii=False, indent=1)
    print()

if __name__ == '__main__': glowny(sys.argv[1])
