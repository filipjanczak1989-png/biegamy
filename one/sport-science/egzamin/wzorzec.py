#!/usr/bin/env python3
# Niezależny kalkulator referencyjny egzaminu The Science of Running. Napisany od zera z opisu wzorów w METODY.md, w innym języku
# i bez żadnego pliku One: sumy na liczbach całkowitych i ułamkach, własne granice okresów, własna forma, własny Riegel.
# Uruchomienie: python3 -I wzorzec.py dane.json > wzorzec.json
import json, sys, math
from datetime import date, timedelta, datetime, timezone
from fractions import Fraction as F
from zoneinfo import ZoneInfo

WAGI = {'odpoczynek': 0, 'spacer': .5, 'joga': .6, 'regeneracja': 1, 'rower': 1, 'pływanie': 1, 'orbitrek': 1, 'siłownia': 1.2, 'ergometr': 1.2, 'narty': 1.3,
        'spokojny': 1.5, 'zastępczy': 1.5, 'wybieganie': 2, 'długi': 2.5, 'progresja': 3, 'tempo': 3.5, 'interwały': 4.5, 'start': 5, 'wyścig': 5}
INACZEJ = {'Rytmy': 'interwały', 'Podbiegi': 'interwały', 'Fartlek': 'progresja', 'Trening mieszany': 'progresja', 'Trening siłowy': 'siłownia', 'Joga i mobilność': 'joga', 'Inna aktywność': 'zastępczy',
           'Spokojny bieg': 'spokojny', 'Długi bieg': 'długi', 'Bieg ciągły': 'tempo'}
KOTWICE = [('1 km', 1000), ('1500 m', 1500), ('mila', 1609.344), ('3 km', 3000), ('5 km', 5000), ('10 km', 10000), ('półmaraton', 21097.5), ('maraton', 42195)]
CZTERY = ['5 km', '10 km', 'półmaraton', 'maraton']
M = dict(KOTWICE)

def zaokr(x, n=0):  # zaokrąglenie jak w arkuszu: połówki w górę
    k = 10 ** n
    v = math.floor(x * k + 0.5) / k
    return int(v) if n == 0 else v
def dz(s): return date.fromisoformat(s)
def plus(s, n): return (dz(s) + timedelta(days=n)).isoformat()
def dni(a, b): return (dz(b) - dz(a)).days
def liczba(x): return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and x > 0
def metry(w): return w['metry'] if liczba(w.get('metry')) else None
def czas(w): return w['czas'] if liczba(w.get('czas')) else None
def ruch(w):
    r = w.get('ruch')
    return r if liczba(r) and not (czas(w) is not None and r > czas(w)) else None
def sek(w): return ruch(w) if ruch(w) is not None else czas(w)
def dzien_lokalny(w): return datetime.fromtimestamp(w['utc'] / 1000, timezone.utc).astimezone(ZoneInfo(w.get('strefa') or 'Europe/Warsaw')).date().isoformat()

def aktywne(zapisy):
    ost, pom = {}, dict(starszeWersje=0, usuniete=0, duplikaty=0, tenSamBieg=0)
    for z in zapisy:
        k = (z['dostawca'], z['id'])
        if k in ost: pom['starszeWersje'] += 1
        if k not in ost or z.get('wersja', 1) > ost[k].get('wersja', 1): ost[k] = z
    l = []
    for z in ost.values():
        if z.get('aktywny') is False: pom['usuniete'] += 1; continue
        if z.get('duplikatOd'): pom['duplikaty'] += 1; continue
        l.append(dict(z, dzien=z.get('dzien') or dzien_lokalny(z)))
    l.sort(key=lambda w: (w['dzien'], w.get('utc', 0)))
    # Ten sam bieg z dwóch źródeł: start w odstępie do 2 minut i dystans zgodny do 300 m albo 5%. Zostaje wcześniejszy zapis.
    wynik = []
    for w in l:
        blizniak = any(v['dostawca'] != w['dostawca'] and abs(v['utc'] - w['utc']) <= 120000 and metry(v) and metry(w) and abs(metry(v) - metry(w)) <= max(300, .05 * max(metry(v), metry(w))) for v in wynik)
        if blizniak: pom['tenSamBieg'] += 1
        else: wynik.append(w)
    return wynik, pom

def srodowisko(w):
    s = w.get('szczegoly') or {}
    if w.get('zrodlo') in ('gra', 'symulacja') or s.get('world'): return 'world'
    if w.get('rodzaj') == 'Spacer': return 'spacer'
    if w.get('grupa') != 'bieg': return 'inne'
    if s.get('teren') == 'Bieżnia mechaniczna': return 'bieżnia'
    if w.get('rodzaj') == 'Start' or s.get('zawody'): return 'zawody'
    if s.get('teren') == 'Stadion': return 'stadion'
    return 'bieg'
def biegowe(w): return w.get('grupa') == 'bieg' and srodowisko(w) != 'world'
def waga(w):
    r = w.get('rodzaj')
    if not r: return None
    k = INACZEJ.get(r, r).lower().strip()
    return WAGI.get(k)
def punkty(w):
    g, s = waga(w), sek(w)
    return None if g is None or not s else zaokr(s / 60 * g)

def tempo_z_sum(cs, mm): return None if not mm else int((2 * cs * 10000 + mm) // (2 * mm))
def okres(wpisy, od, do):
    w = [x for x in wpisy if od <= x['dzien'] <= do]; b = [x for x in w if biegowe(x)]
    pelne = [x for x in b if metry(x) is not None and czas(x) is not None]; zr = [x for x in pelne if ruch(x) is not None]
    cs = lambda l, f: sum(round(F(str(f(x))) * 100) for x in l); mm = lambda l: sum(round(F(str(metry(x))) * 1000) for x in l)
    zt = [x for x in b if liczba((x.get('pomiary') or {}).get('tetno')) and sek(x)]
    pk = [punkty(x) for x in w]
    return dict(od=od, do=do, treningow=len(w), biegow=len(b), dniAktywnych=len({x['dzien'] for x in w}),
                dystans=float(sum(F(str(metry(x))) for x in b if metry(x) is not None)) if b else None,
                czasCalkowity=float(sum(F(str(czas(x))) for x in b if czas(x) is not None)) if any(czas(x) is not None for x in b) else None,
                czasRuchu=float(sum(F(str(ruch(x))) for x in b if ruch(x) is not None)) if any(ruch(x) is not None for x in b) else None,
                tempoCalkowite=tempo_z_sum(cs(pelne, czas), mm(pelne)), tempoWRuchu=tempo_z_sum(cs(zr, ruch), mm(zr)),
                tetnoSrednie=zaokr(sum(x['pomiary']['tetno'] * sek(x) for x in zt) / sum(sek(x) for x in zt)) if zt else None,
                obciazenie=sum(p or 0 for p in pk) if w else None,
                srodowiska={s: len([x for x in w if srodowisko(x) == s]) for s in ['bieg', 'zawody', 'bieżnia', 'stadion', 'spacer', 'world', 'inne']})

def sezon_od(d): return (d[:4] if d[5:] >= '11-01' else str(int(d[:4]) - 1)) + '-11-01'
def poniedzialek(d): return plus(d, -dz(d).weekday())
def koniec_miesiaca(d):
    x = dz(d).replace(day=28) + timedelta(days=4)
    return (x - timedelta(days=x.day)).isoformat()

def forma(wpisy, dzis):
    l = sorted([w for w in wpisy if w['dzien'] <= dzis], key=lambda w: w['dzien'])
    if not l: return dict(stan='brak wpisów')
    if dni(l[-1]['dzien'], dzis) > 14: return dict(stan='cisza')
    blok = l[0]['dzien']
    for a, b in zip(l, l[1:]):
        if dni(a['dzien'], b['dzien']) > 21: blok = b['dzien']
    if dni(blok, dzis) + 1 < 42: return dict(stan='za krótko')
    if any(punkty(w) is None and w['dzien'] >= plus(dzis, -41) for w in l): return dict(stan='braki')
    dzienne = {}
    for w in l:
        if punkty(w) is not None: dzienne[w['dzien']] = dzienne.get(w['dzien'], 0) + punkty(w)
    klucze = sorted(dzienne); bs = klucze[0]
    for a, b in zip(klucze, klucze[1:]):
        if dni(a, b) > 21: bs = b
    bs = next((k for k in klucze if k >= bs and dzienne[k] > 0), bs)
    okno = [dzienne[k] for k in klucze if bs <= k < plus(bs, 14)]
    ziarno = min(sum(okno) / 14, (sum(okno) - max(okno)) / 13 * 2.5 + 20)
    if dni(bs, dzis) + 1 < 42: return dict(stan='za krótko')
    ctl = atl = ziarno; trimp = []; d = bs
    while d <= dzis:
        t = dzienne.get(d, 0); ctl += (t - ctl) / 42; atl += (t - atl) / 7; trimp.append(t); d = plus(d, 1)
    t7 = trimp[-7:]; sr = sum(t7) / 7; sd = math.sqrt(sum((x - sr) ** 2 for x in t7) / 7); mono = 0 if sr <= 0 else (min(sr / sd, 4) if sd > 0 else 4)
    return dict(stan='policzona', ctl=zaokr(ctl, 1), atl=zaokr(atl, 1), tsb=zaokr(ctl - atl, 1), monotonia=zaokr(mono, 1), strain=zaokr(sum(t7) * mono))

def wyniki(wpisy):
    l = []
    for w in wpisy:
        if not biegowe(w) or srodowisko(w) not in ('bieg', 'zawody', 'stadion') or (w.get('szczegoly') or {}).get('luzno') or metry(w) is None or czas(w) is None: continue
        for n, m in KOTWICE:
            if math.floor(m) <= w['metry'] <= m * 1.02: l.append(dict(dystans=n, czas=w['czas'], dzien=w['dzien'], zawody=srodowisko(w) == 'zawody')); break
    return l
def najlepsze(l, dzis):
    naj = {}
    for w in l:
        if w['dzien'] <= dzis and dni(w['dzien'], dzis) <= 183 and (w['dystans'] not in naj or w['czas'] < naj[w['dystans']]['czas']): naj[w['dystans']] = w
    return list(naj.values())
def prognoza(cel, baza):
    dlugie = cel in CZTERY; kand = []
    for w in baza:
        if w['dystans'] == cel or (dlugie and w['dystans'] not in CZTERY): continue
        razy = max(M[w['dystans']] / M[cel], M[cel] / M[w['dystans']])
        if razy <= (2.2 if dlugie else 5): kand.append((razy, w['czas'], w))
    if not kand: return None
    razy, _, z = min(kand, key=lambda k: (k[0], k[1])); k = M[cel] / M[z['dystans']]
    t = sorted(zaokr(z['czas'] * k ** e) for e in (1.06, 1.091 if razy <= 2.2 else 1.15))
    return dict(od=t[0], do=t[1], srodek=zaokr((t[0] + t[1]) / 2), zDystansu=z['dystans'], zDnia=z['dzien'])
def prognozy(wpisy, dzis):
    # Najpierw najlepsze świeże starty; trening dopiero, gdy żaden start nie sięga dystansu, i tylko gdy nie daje czasu gorszego od świeżego wyniku.
    l = wyniki(wpisy); zaw = najlepsze([w for w in l if w['zawody']], dzis); tren = najlepsze([w for w in l if not w['zawody']], dzis); wynik = {}
    for cel in ['1 km', '3 km'] + CZTERY:
        p = prognoza(cel, zaw)
        if p is None:
            p = prognoza(cel, tren); wlasny = [w['czas'] for w in najlepsze([w for w in l if w['dystans'] == cel], dzis)]
            if p and wlasny and wlasny[0] < p['od']: p = None
        wynik[cel] = p
    return wynik
def progowe(wpisy, dzis):
    l = [w for w in wyniki(wpisy) if w['dystans'] in CZTERY]; zaw = najlepsze([w for w in l if w['zawody']], dzis); baza = zaw or najlepsze(l, dzis)
    if not baza: return None
    z = min(baza, key=lambda w: (abs(math.log(w['czas'] / 3600)), w['czas']))
    t = sorted(3600000 / (M[z['dystans']] * (3600 / z['czas']) ** (1 / e)) for e in (1.06, 1.091))
    return dict(od=zaokr(t[0]), do=zaokr(t[1]), tempo=zaokr((t[0] + t[1]) / 2))
def trend_ef(wpisy, dzis):
    od = plus(dzis, -89); p = []
    for w in wpisy:
        if not biegowe(w) or srodowisko(w) == 'bieżnia' or not od <= w['dzien'] <= dzis or INACZEJ.get(w.get('rodzaj'), (w.get('rodzaj') or '').lower()) not in ('spokojny', 'regeneracja', 'długi'): continue
        h = (w.get('pomiary') or {}).get('tetno')
        if metry(w) is None or sek(w) is None or not liczba(h): continue
        t = sek(w) * 1000 / metry(w)
        if 80 <= h <= 200 and 150 <= t <= 720: p.append((dni(od, w['dzien']), zaokr(1000 / t / h * 1000, 2)))
    if len(p) < 5: return dict(punktow=len(p), trend=None)
    n = len(p); sx = sum(x for x, _ in p); sy = sum(y for _, y in p); sxy = sum(x * y for x, y in p); sxx = sum(x * x for x, _ in p)
    return dict(punktow=n, trend=zaokr((n * sxy - sx * sy) / (n * sxx - sx * sx) * 90 / (sy / n) * 100, 1))
def dryf(lapy):
    l = [x for x in lapy if x['metry'] > 0 and x['sekundy'] > 0 and x.get('tetno', 0) > 0]; T = sum(x['sekundy'] for x in l)
    if len(l) < 4 or len(l) < len(lapy) or T < 1200 or any(x['sekundy'] > T / 3 for x in l): return None
    p = [[0, 0, 0], [0, 0, 0]]; przed = 0
    for x in l:
        c = min(1, max(0, (T / 2 - przed) / x['sekundy']))
        for i, k in ((0, c), (1, 1 - c)):
            p[i][0] += x['metry'] * k; p[i][1] += x['sekundy'] * k; p[i][2] += x['tetno'] * x['sekundy'] * k
        przed += x['sekundy']
    a, b = [(m / t) / (h / t) for m, t, h in p]
    return zaokr((a - b) / a * 100, 1)
def interwaly(t):
    pr = [o for o in t['odcinki'] if o['rodzaj'] == 'praca']; tempa = [o['czas'] * 1000 / o['metry'] for o in pr]; plan = t.get('plan') or {}
    cel = plan.get('tempo'); n = len(pr)
    if n < 2: return dict(powtorzen=n)
    sr = sum(tempa) / n
    return dict(powtorzen=n, tempo=zaokr(sum(o['czas'] for o in pr) / sum(o['metry'] for o in pr) * 1000, 1), rozrzut=zaokr((max(tempa) - min(tempa)) / sr * 100, 1), ostatnieDoPierwszego=zaokr(tempa[-1] - tempa[0], 1),
                wCelu=len([x for x in tempa if cel and cel['od'] <= x <= cel['do']]) if cel else None,
                plan=('zgodny' if n == plan['powtorzen'] else 'niedokończony' if n < plan['powtorzen'] else 'więcej niż w planie') if plan.get('powtorzen') else None, brakuje=max(0, plan.get('powtorzen', n) - n))

def zawodnik(z):
    dzis = z['dzis']; w, pom = aktywne(z['zapisy']); so = sezon_od(dzis); pso = sezon_od(plus(so, -1)); pon = poniedzialek(dzis)
    okresy = {'dzien': (dzis, dzis), '7dni': (plus(dzis, -6), dzis), '30dni': (plus(dzis, -29), dzis), 'poprzednie30': (plus(dzis, -59), plus(dzis, -30)), 'tydzien': (pon, plus(pon, 6)),
              'miesiac': (dzis[:7] + '-01', koniec_miesiaca(dzis)), 'sezon': (so, plus(so[:4] and str(int(so[:4]) + 1) + '-11-01', -1)), 'poprzedniSezon': (pso, plus(so, -1)), 'rok': (dzis[:4] + '-01-01', dzis[:4] + '-12-31'),
              'nocZmianyCzasu': ('2026-10-25', '2026-10-25'), 'ostatniDzienSezonu': ('2026-10-31', '2026-10-31'), 'pierwszyDzienSezonu': ('2026-11-01', '2026-11-01')}
    dlugie = [x for x in w if (x.get('pomiary') or {}).get('okrazenia') and x.get('rodzaj') == 'Długi']
    return dict(dziennik=dict(wAnalizie=len(w), **pom), dniNiezgodne=len([x for x in z['zapisy'] if x.get('dzien') and x.get('utc') and x['dzien'] != dzien_lokalny(x)]),
                dzienZagraniczny=next((x['dzien'] for x in w if x['id'] == 'ny'), None),
                okresy={n: okres(w, a, b) for n, (a, b) in okresy.items()}, forma=forma(w, dzis), prognozy=prognozy(w, dzis), progowe=progowe(w, dzis), efektywnosc=trend_ef(w, dzis),
                dryfOstatniegoDlugiego=dryf(dlugie[-1]['pomiary']['okrazenia']) if dlugie else None,
                interwaly={t['dzien']: interwaly(t) for t in z.get('treningi', [])[-6:]})
dane = json.load(open(sys.argv[1], encoding='utf-8'))
json.dump({k: zawodnik(z) for k, z in dane.items()}, sys.stdout, ensure_ascii=False, indent=1, sort_keys=True)
