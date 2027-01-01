#!/usr/bin/env python3
# Niezależny wzorzec analizy jednego biegu. Liczy od zera z surowych próbek, bez żadnego pliku One. Definicje: METODA w SPORTS-BRAIN-ANALIZA-BIEGU.md.
# Inna budowa niż w silniku: ruch jest zbiorem sekund, a nie listą przerw; dystans i czas z bisekcji; okresy z kalendarza Pythona.
# Uruchomienie: python3 -I biegi-wzorzec.py dane.jsonl
import json, sys, math
from bisect import bisect_right, bisect_left
from datetime import date, timedelta

LATWE = {'Spokojny', 'Regeneracja', 'Długi'}
def sr(l): return math.fsum(l) / len(l)

class Bieg:
    def __init__(s, w):
        s.q = w['probki']; s.T = [x['t'] for x in s.q]; s.D = []
        d = 0.0
        for x in s.q: d = max(d, x['d'] - s.q[0]['d']); s.D.append(d)
        s.koniec = s.T[-1]; s.metry = s.D[-1]
        stoi = set()
        for a, b in w['stopy']: stoi.update(range(a, b))
        seria = []
        for i in range(1, len(s.T)):
            if (s.D[i] - s.D[i-1]) / (s.T[i] - s.T[i-1]) < .5: seria.append(i); ost = i == len(s.T) - 1
            else: ost = True
            if seria and (ost):
                a, b = s.T[seria[0]-1], s.T[seria[-1]]
                if b - a >= 10: stoi.update(range(a, b))
                seria = []
        s.stoi = sorted(stoi)
        s.ile = sum(1 for i, x in enumerate(s.stoi) if i == 0 or s.stoi[i-1] != x - 1)
    def dyst(s, t):
        if t <= 0: return 0.0
        if t >= s.koniec: return s.metry
        i = bisect_right(s.T, t) - 1
        return s.D[i] + (s.D[i+1] - s.D[i]) * (t - s.T[i]) / (s.T[i+1] - s.T[i])
    def czas(s, d):
        if d <= 0: return 0.0
        if d >= s.metry: return float(s.koniec)
        i = bisect_left(s.D, d)
        return s.T[i-1] + (s.T[i] - s.T[i-1]) * (d - s.D[i-1]) / (s.D[i] - s.D[i-1])
    def postoj(s, a, b):  # sekundy postoju w [a,b), także ułamkowe
        i, j = bisect_left(s.stoi, math.floor(a)), bisect_left(s.stoi, math.ceil(b))
        return math.fsum(max(0, min(b, x + 1) - max(a, x)) for x in s.stoi[i:j])
    def tempo(s, a, b):
        m = s.dyst(b) - s.dyst(a)
        return (b - a - s.postoj(a, b)) / m * 1000 if m > 0 else None
    def srednia(s, pole, a=0, b=None):
        b = s.koniec if b is None else b; L = M = 0.0
        for i, t in enumerate(s.T[:-1]):
            if pole not in s.q[i]: continue
            dt = min(b, s.T[i+1], t + 10) - max(a, t)
            if dt > 0: L += s.q[i][pole] * dt; M += dt
        return L / M if M >= 5 else None

def zmiana(l, minimum=2):
    n = len(l)
    if n < minimum * 2: return None
    naj = None
    for k in range(minimum, n - minimum + 1):
        a, b = l[:k], l[k:]
        e = sum((x - sr(a)) ** 2 for x in a) + sum((x - sr(b)) ** 2 for x in b)
        if naj is None or e < naj[0] - 1e-9: naj = (e, k, sr(a), sr(b))
    return naj

def minusrok(d):
    try: return d.replace(year=d.year - 1)
    except ValueError: return date(d.year - 1, 2, 28)

def policz(w):
    o, b, W = {}, Bieg(w), w['wpis']
    ruch = b.koniec - len(b.stoi)
    o['dystans-urzadzenia'] = b.metry; o['czas-pliku'] = b.koniec; o['postoje'] = len(b.stoi); o['postoje-ile'] = b.ile
    o['dystans'] = W['metry']; o['czas'] = b.koniec; o['ruch'] = ruch
    o['tempo'] = ruch / math.floor(b.metry + .5) * 1000; o['tempo-calkowite'] = b.koniec / math.floor(b.metry + .5) * 1000; o['predkosc'] = 3600 / o['tempo']
    # ślad: haversine
    pkt = [(math.radians(x['lat']), math.radians(x['lon'])) for x in b.q if 'lat' in x]
    if len(pkt) > 1: o['dystans-gps'] = math.fsum(2 * 6371008.8 * math.asin(math.sqrt(math.sin((c[0]-a[0])/2)**2 + math.cos(a[0]) * math.cos(c[0]) * math.sin((c[1]-a[1])/2)**2)) for a, c in zip(pkt, pkt[1:]))
    if any('tetno' in x for x in b.q): o['tetno-srednie'] = b.srednia('tetno'); o['tetno-maks'] = max(x['tetno'] for x in b.q if 'tetno' in x)
    wys = [x['wys'] for x in b.q if 'wys' in x]
    if wys:
        g = dl = 0.0; p = wys[0]
        for z in wys[1:]:
            if abs(z - p) >= 2 - 1e-9:
                if z > p: g += z - p
                else: dl += p - z
                p = z
        o['w-gore'] = g; o['w-dol'] = dl
    krok = 1000 if b.metry >= 4500 else 500 if b.metry >= 1500 else 200
    gr = []; k = 0
    while k * krok < b.metry - 1: gr.append((b.czas(k * krok), b.czas(min(b.metry, (k + 1) * krok)), (k + 1) * krok <= b.metry + 1)); k += 1
    # Niepełny kilometr kończy się na ostatnim przebiegniętym metrze. Krótkie stanie na mecie (poniżej 10 s) należy do całości, a nie do kilometra.
    gr[-1] = (gr[-1][0], min(gr[-1][1], b.T[bisect_left(b.D, b.metry)]), gr[-1][2])
    tm = [b.tempo(x, y) for x, y, _ in gr]; cale = [t for t, g in zip(tm, gr) if g[2]]
    for i, t in enumerate(tm): o['tempo-odcinek-%d' % (i + 1)] = t
    if len(cale) >= 2:
        o['najszybszy-nr'] = cale.index(min(cale)) + 1; o['najwolniejszy-nr'] = cale.index(max(cale)) + 1; o['rozrzut-tempa'] = max(cale) - min(cale)
        if len(cale) >= 3: m = sr(cale); o['zmiennosc-tempa'] = math.sqrt(sr([(t - m) ** 2 for t in cale])) / m * 100
        t = lambda x, y: b.tempo(b.czas(b.metry * x), b.czas(b.metry * y))
        o['tempo-polowa-1'], o['tempo-polowa-2'] = t(0, .5), t(.5, 1); o['roznica-polowy'] = o['tempo-polowa-2'] - o['tempo-polowa-1']
        o['tempo-cwiartka-1'], o['tempo-cwiartka-4'] = t(0, .25), t(.75, 1); o['roznica-cwiartki'] = o['tempo-cwiartka-4'] - o['tempo-cwiartka-1']
        if len(cale) >= 3: o['roznica-koncowka'] = cale[-1] - sr(cale[:-1])
        z = zmiana(cale)
        if len(cale) >= 5 and z and z[3] >= z[2] * 1.03 and min(cale[z[1]:]) > z[2] * 1.01: o['zwolnienie-nr'] = z[1] + 1; o['tempo-przed-zwolnieniem'] = z[2]; o['tempo-po-zwolnieniu'] = z[3]; o['roznica-zwolnienie'] = z[3] - z[2]
    pr = [x for x in w['lapy'] if x.get('praca')]
    if len(pr) >= 2:
        o['powtorzenia-ile'] = len(pr); T = []; RT = RM = 0
        for i, x in enumerate(pr):
            m = b.dyst(x['do']) - b.dyst(x['od']); r = x['do'] - x['od'] - b.postoj(x['od'], x['do']); T.append(r / m * 1000); RT += r; RM += m
            o['powt-czas-%d' % (i+1)] = r; o['powt-metry-%d' % (i+1)] = m; o['powt-tempo-%d' % (i+1)] = T[-1]; o['powt-tetno-%d' % (i+1)] = b.srednia('tetno', x['od'], x['do']) if any('tetno' in y for y in b.q) else None
        o['powt-tempo'] = RT / RM * 1000
        o['powt-najlepsze'] = T.index(min(T)) + 1; o['powt-najslabsze'] = T.index(max(T)) + 1; o['powt-rozrzut'] = (max(T) - min(T)) / sr(T) * 100; o['roznica-powt'] = T[-1] - T[0]; o['roznica-powt-start'] = T[0] - sr(T[1:])
        if len(T) >= 4: o['roznica-powt-dwa'] = sr(T[-2:]) - sr(T[:-2])
        p = [y['od'] - x['do'] for x, y in zip(pr, pr[1:])]; o['przerwa'] = sr(p); o['przerwa-min'] = min(p); o['przerwa-maks'] = max(p)
        o['rozgrzewka-metry'] = b.dyst(pr[0]['od']); o['rozgrzewka-czas'] = pr[0]['od']; o['schlodzenie-czas'] = b.koniec - pr[-1]['do']; o['schlodzenie-metry'] = b.metry - b.dyst(pr[-1]['do'])
    # Historia: kalendarz Pythona
    d = date.fromisoformat(W['dzien']); H = [x for x in w['dziennik'] if x['grupa'] == 'bieg' and x['utc'] <= W['utc']]; DZ = lambda x: date.fromisoformat(x['dzien'])
    pm = d.replace(day=1) - timedelta(days=1); okr = {'7': (d - timedelta(6), d), '28': (d - timedelta(27), d), '90': (d - timedelta(89), d), 'miesiac': (d.replace(day=1), d), 'miesiacTemu': (pm.replace(day=1), pm.replace(day=min(d.day, pm.day))), 'rok': (date(d.year, 1, 1), d), 'rokTemu': (date(d.year - 1, 1, 1), minusrok(d)), '28rokTemu': (minusrok(d - timedelta(27)), minusrok(d))}
    for k, (a, c) in okr.items():
        l = [x for x in H if a <= DZ(x) <= c]; o['okres-%s-biegow' % k] = len(l); o['okres-%s-dystans' % k] = sum(x['metry'] for x in l) if l else None
    def spok(a, c):
        l = [x for x in H if a <= DZ(x) <= c and x['rodzaj'] in LATWE]
        return (sum(x['ruch'] for x in l) / sum(x['metry'] for x in l) * 1000) if len(l) >= 4 else None
    a, c, e = spok(*okr['28']), spok(*okr['28rokTemu']), spok(d - timedelta(55), d - timedelta(28))
    if a and c: o['teraz-tempo'] = a; o['rok-temu-tempo'] = c; o['roznica-rok-temu'] = a - c
    if a and e: o['miesiac-teraz'] = a; o['miesiac-wtedy'] = e; o['roznica-miesiac'] = a - e
    # Podobne biegi: dystans do 15%, bez pary spokojny i mocny; kolejność: bliskość dystansu, ten sam rodzaj, świeżość
    R = w['rodzajTla']; MOC = {'Start', 'Tempo', 'Interwały', 'Rytmy', 'Podbiegi', 'Progresja', 'Fartlek'}; c = []
    for x in H:
        if x['utc'] >= W['utc']: continue
        r = abs(x['metry'] - W['metry']) / W['metry']
        if r > .15 or (R and x['rodzaj'] != R): continue
        c.append((2 * (1 - r / .15) + (2 if R else 0) - (W['utc'] - x['utc']) / 864e5 / 365, x))
    c = [x for _, x in sorted(c, key=lambda y: -y[0])][:5]
    if c:
        ja = W['ruch'] / W['metry'] * 1000; t = sum(x['ruch'] for x in c) / sum(x['metry'] for x in c) * 1000; n = max(c, key=lambda x: x['dzien']); nt = n['ruch'] / n['metry'] * 1000
        o['podobne-ile'] = len(c); o['podobne-tempo'] = t; o['roznica-podobne'] = ja - t; o['ostatni-podobny-tempo'] = nt; o['roznica-ostatni-podobny'] = ja - nt
    return o

# Tolerancja na postać FIT: dystans ma centymetry, więc tempo odcinka różni się najwyżej o setne. Ślad ma rozdzielczość półokręgów.
TOL = lambda k: 15 if k == 'dystans-gps' else .5 if k in ('w-gore', 'w-dol') else .06 if k.startswith('powt-tetno') or k == 'tetno-srednie' else .02
# Tych liczb silnik w niektórych biegach świadomie nie podaje (seria, zbyt mała zmiana, niepewny pomiar). Ich brak nie jest różnicą, ale go liczymy.
def main(plik):
    ok = zle = milczy = 0; rodz = {}; brak = {}; nie = {}; pokaz = []
    for w in open(plik, encoding='utf-8'):
        x = json.loads(w); o = policz(x['wejscie']); s = x['silnik']
        for k, v in s.items():
            if v is None: continue
            kk = ''.join(c for c in k if not c.isdigit() or k.startswith('okres')).rstrip('-')
            if k not in o: nie[kk] = nie.get(kk, 0) + 1; continue
            if o[k] is None or abs(o[k] - v) > TOL(k): zle += 1; rodz[kk] = rodz.get(kk, 0) + 1; pokaz.append((x['nr'], k, v, o[k]))
            else: ok += 1
        for k, v in o.items():
            if v is not None and s.get(k) is None: milczy += 1; kk = ''.join(c for c in k if not c.isdigit()).rstrip('-'); brak[kk] = brak.get(kk, 0) + 1
    print(json.dumps({'zgodne': ok, 'rozne': zle, 'silnik_nie_podaje': milczy, 'wzorzec_nie_liczy': sum(nie.values())}, ensure_ascii=False))
    print('różne:', rodz); print('silnik nie podaje:', brak); print('bez niezależnego sprawdzenia:', nie)
    for p in pokaz[:int(sys.argv[2]) if len(sys.argv) > 2 else 15]: print(p)
    return zle
if __name__ == '__main__': sys.exit(1 if main(sys.argv[1]) else 0)
