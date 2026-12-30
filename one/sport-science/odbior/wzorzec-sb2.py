#!/usr/bin/env python3
# Niezależny wzorzec matematyczny Sports Brain II. Napisany z definicji, w innym języku i bez żadnego pliku One ani kalkulatora:
# ułamki zwykłe zamiast liczb zmiennoprzecinkowych, zaokrąglenie raz, na końcu, połówki w górę. Każdy przypadek niesie wejście i oczekiwanie;
# odbior-sb2.mjs podaje to samo wejście mechanizmom One oraz kalkulatorowi i porównuje. Rozjazd jest znaleziskiem audytu, a nie błędem wzorca,
# dopóki definicja z METODY.md i WIARYGODNOSC.md mówi to samo co wzorzec.
# Uruchomienie: python3 -I wzorzec-sb2.py > wzorzec-sb2.json
import json, math, sys
from fractions import Fraction as F
from datetime import date, timedelta

MILA = F(1609344, 1000)
POL = F(210975, 10)
MAR = F(42195)
P = []


def hu(x, n=0):
    q = F(10) ** n
    return F(math.floor(F(x) * q + F(1, 2)), q)


def mmss(x):
    s = int(hu(x))
    h, m, r = s // 3600, s % 3600 // 60, s % 60
    return f"{h}:{m:02d}:{r:02d}" if h else f"{m}:{r:02d}"


def pl(x, n):
    v = hu(x, n)
    num = int(v * 10 ** n)
    s = str(abs(num)).zfill(n + 1)
    ip, fp = (s[:-n], s[-n:].rstrip('0')) if n else (s, '')
    return ('−' if num < 0 else '') + ip + (',' + fp if fp else '')


def fl(x):
    return None if x is None else float(x)


def K(grupa, nazwa, cel, wejscie, oczekiwane, **inne):
    P.append({'id': f"{grupa}{sum(1 for p in P if p['grupa'] == grupa) + 1:02d}", 'grupa': grupa, 'nazwa': nazwa, 'cel': cel, 'wejscie': wejscie,
              'oczekiwane': {k: (fl(v) if isinstance(v, F) else [fl(v[0]) if isinstance(v[0], F) else v[0], v[1]] if isinstance(v, tuple) else v) for k, v in oczekiwane.items()}, **inne})


km = lambda n: {'wartosc': n, 'jednostka': 'km'}
m_ = lambda n: {'wartosc': n, 'jednostka': 'm'}
mi = lambda n: {'wartosc': n, 'jednostka': 'mi'}
Tk = lambda z: {'zapis': z, 'jednostka': 'min/km'}
Tm = lambda z: {'zapis': z, 'jednostka': 'min/mi'}
V = lambda n, j: {'wartosc': n, 'jednostka': j}
cz = lambda z: {'zapis': z}
sek = lambda s: {'sekundy': s}


def zs(z):
    p = [int(x) for x in z.split(':')]
    return p[0] * 3600 + p[1] * 60 + p[2] if len(p) == 3 else p[0] * 60 + p[1]


def kalk(grupa, nazwa, funkcja, argumenty, liczby, stan='policzone', **inne):
    K(grupa, nazwa, 'kalk', {'funkcja': funkcja, 'argumenty': argumenty}, {'stan': stan, **liczby}, **inne)


# ── TP. Tempo i prędkość: wynik z dokładnego ilorazu, zapis zaokrąglony raz ──
def tempo(nazwa, dyst, metry, czas, s, **inne):
    t = F(s) * 1000 / F(metry)
    v = 3600 / t
    kalk('TP', nazwa, 'tempo', {'dystans': dyst, 'czas': czas}, {
        'tempo': (t, mmss(t) + '/km'), 'tempo na milę': (t * MILA / 1000, mmss(t * MILA / 1000) + '/milę'),
        'prędkość': (v, pl(v, 1) + ' km/h'), 'prędkość w milach': (v * 1000 / MILA, pl(v * 1000 / MILA, 1) + ' mph')}, **inne)


tempo('10 km w 46:36', km(10), 10000, cz('46:36'), 2796)
tempo('połówka sekundy w zapisie tempa: 299,5 s/km to 5:00', km(10), 10000, cz('49:55'), 2995)
tempo('tuż pod połówką: 299,4 s/km to 4:59', km(5), 5000, cz('24:57'), 1497)
tempo('połówka z ułamkowego czasu', km(7), 7000, sek(2096.5), F(20965, 10))
tempo('przeniesienie 59,5 s do pełnej minuty', km(1), 1000, sek(239.5), F(2395, 10))
tempo('maraton 2:59:59', {'nazwa': 'maraton'}, MAR, cz('2:59:59'), 10799)
tempo('półmaraton 1:29:59', {'nazwa': 'półmaraton'}, POL, cz('1:29:59'), 5399)
tempo('sprint 100 m w 9,58 s', m_(100), 100, sek(9.58), F(958, 100))
tempo('prędkość dokładnie na połówce: 12,35 km/h', m_(2470), 2470, cz('12:00'), 720)
tempo('prędkość 12,25 km/h', m_(2450), 2450, cz('12:00'), 720)
tempo('mila w 4:00: tempo na milę bez zaokrąglenia', mi(1), MILA, cz('4:00'), 240)
tempo('5 mil w 40:00', mi(5), 5 * MILA, cz('40:00'), 2400)
tempo('26,2 mili to nie maraton', mi(26.2), F(262, 10) * MILA, cz('3:30:00'), 12600)
tempo('25 okrążeń po 400 m', {'wartosc': 25, 'jednostka': 'okrazenie'}, 10000, cz('40:00'), 2400)
tempo('okrążenie hali 200 m', {'wartosc': 15, 'jednostka': 'okrazenie', 'okrazenie': 200}, 3000, cz('9:00'), 540)
tempo('czas w częściach: 1 h 0 min 30 s', km(10), 10000, {'godziny': 1, 'minuty': 0, 'sekundy': 30}, 3630)
tempo('bardzo wolno, 19:59/km', km(1), 1000, cz('19:59'), 1199)
tempo('100 km w 9:59:59', km(100), 100000, cz('9:59:59'), 35999)
kalk('TP', 'dystans bez jednostki: pytanie zamiast liczby', 'tempo', {'dystans': {'wartosc': 10}, 'czas': cz('46:40')}, {}, 'dopytaj')
kalk('TP', 'sekundy powyżej 59', 'tempo', {'dystans': km(10), 'czas': cz('46:75')}, {}, 'dopytaj')
kalk('TP', 'stopy nie są jednostką dystansu biegu', 'tempo', {'dystans': V(300, 'ft'), 'czas': sek(60)}, {}, 'dopytaj')
kalk('TP', 'tempo szybsze niż 2:00/km jest poza zakresem', 'tempo', {'dystans': km(1), 'czas': sek(100)}, {}, 'dopytaj')
kalk('TP', 'tempo wolniejsze niż 20:00/km jest poza zakresem', 'tempo', {'dystans': km(1), 'czas': cz('20:01')}, {}, 'dopytaj')

# ── CZ. Czas z dystansu i tempa, dystans z czasu i tempa ──
def czas(nazwa, dyst, metry, tm, t, **inne):
    c = F(metry) * F(t) / 1000
    kalk('CZ', nazwa, 'czas', {'dystans': dyst, 'tempo': tm}, {'czas': (c, mmss(c)), 'tempo': (F(t), mmss(t) + '/km')}, **inne)


czas('12 km po 5:00 to równa godzina', km(12), 12000, Tk('5:00'), 300)
czas('półmaraton po 4:59', {'nazwa': 'półmaraton'}, POL, Tk('4:59'), 299)
czas('maraton po 4:15', {'nazwa': 'maraton'}, MAR, Tk('4:15'), 255)
czas('7 km przy 12 km/h', km(7), 7000, V(12, 'km/h'), 300)
czas('10 km przy 12,35 km/h', km(10), 10000, V(12.35, 'km/h'), F(3600 * 100, 1235))
czas('5 km po 8:00 na milę', km(5), 5000, Tm('8:00'), F(480 * 1000) / MILA)
czas('100 km po 6:00 to 10 godzin', km(100), 100000, Tk('6:00'), 360)
czas('400 m po 3:20/km', m_(400), 400, Tk('3:20'), 200)
czas('mila po 6:00 na milę', mi(1), MILA, Tm('6:00'), F(360 * 1000) / MILA)
czas('10 km przy 3 m/s', km(10), 10000, V(3, 'm/s'), F(1000, 3))
czas('przeniesienie do pełnej godziny: 59:59,6', m_(11998.667), F(11998667, 1000), Tk('5:00'), 300)
czas('3 km przy 10 mph', km(3), 3000, V(10, 'mph'), F(3600 * 1000) / (10 * MILA))
kalk('CZ', 'tempo bez jednostki: pytanie', 'czas', {'dystans': km(10), 'tempo': {'wartosc': 12}}, {}, 'dopytaj')


def dystans(nazwa, c, s, tm, t):
    d = F(s) * 1000 / F(t)
    kalk('CZ', nazwa, 'dystans', {'czas': c, 'tempo': tm}, {'dystans': (d, None), 'dystans w milach': (d / MILA, None)})


dystans('45 minut po 5:30', {'minuty': 45}, 2700, Tk('5:30'), 330)
dystans('godzina przy 12 km/h', cz('1:00:00'), 3600, V(12, 'km/h'), 300)
dystans('test 12 minut po 4:00', {'minuty': 12}, 720, Tk('4:00'), 240)
dystans('30 minut po 8:00 na milę', {'minuty': 30}, 1800, Tm('8:00'), F(480 * 1000) / MILA)
dystans('3:30 po 4:00/km', cz('3:30'), 210, Tk('4:00'), 240)
dystans('24 godziny po 6:00/km', {'godziny': 24, 'minuty': 0}, 86400, Tk('6:00'), 360)
dystans('12 sekund przy 10 m/s', sek(12), 12, V(10, 'm/s'), 100)

# ── IM. Jednostki imperialne i stadion ──
kalk('IM', '5 mil w metrach i okrążeniach', 'przelicz', {'dystans': mi(5)}, {'dystans': (5 * MILA, None), 'dystans w milach': (F(5), None), 'okrążenia 400 m': (5 * MILA / 400, None)})
kalk('IM', '10 km w milach', 'przelicz', {'dystans': km(10)}, {'dystans w milach': (10000 / MILA, None), 'okrążenia 400 m': (F(25), None)})
kalk('IM', 'maraton w milach', 'przelicz', {'dystans': {'nazwa': 'maraton'}}, {'dystans': (MAR, None), 'dystans w milach': (MAR / MILA, None)})
kalk('IM', '13,1 mili to nie półmaraton', 'przelicz', {'dystans': mi(13.1)}, {'dystans': (F(131, 10) * MILA, None)})


def przel(nazwa, tm, t):
    v = 3600 / F(t)
    kalk('IM', nazwa, 'przelicz', {'tempo': tm}, {'tempo': (F(t), mmss(t) + '/km'), 'tempo na milę': (F(t) * MILA / 1000, mmss(F(t) * MILA / 1000) + '/milę'), 'prędkość': (v, pl(v, 1) + ' km/h'),
                                                 'prędkość w milach': (v * 1000 / MILA, pl(v * 1000 / MILA, 1) + ' mph'), 'czas okrążenia 400 m': (F(t) * 2 / 5, mmss(F(t) * 2 / 5)), 'prędkość w metrach na sekundę': (1000 / F(t), None)})


przel('10 mph', V(10, 'mph'), F(3600 * 1000) / (10 * MILA))
przel('5:00/km', Tk('5:00'), 300)
przel('8:00 na milę', Tm('8:00'), F(480 * 1000) / MILA)
przel('3 m/s', V(3, 'm/s'), F(1000, 3))
przel('okrążenie w 1:30', {'zapis': '1:30', 'jednostka': 'min/okrazenie'}, 225)
przel('15 km/h', V(15, 'km/h'), 240)
przel('6 mph (bieżnia)', V(6, 'mph'), F(3600 * 1000) / (6 * MILA))
przel('0:30 na 100 m', {'zapis': '0:30', 'jednostka': 'min/100m'}, 300)


def okr(nazwa, arg, metry, s, dl=400):
    n = F(metry) / dl
    t = F(s) * 1000 / F(metry)
    kalk('IM', nazwa, 'okrazenia', arg, {'liczba okrążeń': (n, None), 'czas okrążenia': (t * dl / 1000, mmss(t * dl / 1000)), 'tempo': (t, mmss(t) + '/km'), 'czas całości': (F(s), mmss(s))})


okr('3 km w 12:00', {'dystans': km(3), 'czas': cz('12:00')}, 3000, 720)
okr('10 km po 4:00', {'dystans': km(10), 'tempo': Tk('4:00')}, 10000, 2400)
okr('5 km w 20:00: 12,5 okrążenia', {'dystans': km(5), 'czas': cz('20:00')}, 5000, 1200)
okr('1500 m w 4:30: 3,75 okrążenia', {'dystans': m_(1500), 'czas': cz('4:30')}, 1500, 270)
okr('mila w 6:00 na stadionie', {'dystans': mi(1), 'czas': cz('6:00')}, MILA, 360)
okr('hala 200 m: 3 km w 9:00', {'dystans': km(3), 'czas': cz('9:00'), 'okrazenie': 200}, 3000, 540, 200)
okr('800 m w 2:39', {'dystans': m_(800), 'czas': cz('2:39')}, 800, 159)

# ── RC. Czas ruchu i czas całkowity w mechanizmach One ──
def tzp(nazwa, w, **inne):
    lic = lambda x: isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)
    met = w.get('metry') if lic(w.get('metry')) and 0 < w['metry'] <= 10_000_000 else None
    cza = w.get('czas') if lic(w.get('czas')) and 0 < w['czas'] <= 366 * 86400 else None
    ru = w.get('ruch') if lic(w.get('ruch')) and 0 < w['ruch'] <= 366 * 86400 and not (cza is not None and w['ruch'] > cza) else None
    s = ru if ru is not None else cza
    K('RC', nazwa, 'one.tempoZPomiaru', w, {'tempo': None if met is None or s is None else F(str(s)) * 1000 / F(str(met))}, **inne)


tzp('czas ruchu krótszy od całkowitego', {'metry': 10000, 'czas': 3000, 'ruch': 2900})
tzp('bez czasu ruchu', {'metry': 10000, 'czas': 3000})
tzp('czas ruchu null', {'metry': 10000, 'czas': 3000, 'ruch': None})
tzp('czas ruchu zero to brak pomiaru', {'metry': 10000, 'czas': 3000, 'ruch': 0})
tzp('czas ruchu dłuższy od całkowitego jest odrzucany', {'metry': 10000, 'czas': 3000, 'ruch': 3001})
tzp('czas ruchu równy całkowitemu', {'metry': 10000, 'czas': 3000, 'ruch': 3000})
tzp('czas ruchu ujemny', {'metry': 10000, 'czas': 3000, 'ruch': -5})
tzp('czas ruchu tekstem', {'metry': 10000, 'czas': 3000, 'ruch': '2900'})
tzp('brak dystansu', {'czas': 3000, 'ruch': 2900})
tzp('dystans zero', {'metry': 0, 'czas': 3000})
tzp('dystans ujemny', {'metry': -10, 'czas': 3000})
tzp('dystans ponad granicę pomiaru', {'metry': 10_000_001, 'czas': 3000})
tzp('dystans na granicy pomiaru', {'metry': 10_000_000, 'czas': 360000})
tzp('brak czasu, jest ruch', {'metry': 5000, 'ruch': 1500})
tzp('brak czasu i ruchu', {'metry': 5000})
tzp('ułamki sekund i metrów', {'metry': 5012.5, 'czas': 1503.75, 'ruch': 1499.25})
kalk('RC', 'tempo treningu: całość, ruch i postoje osobno', 'tempo_treningu', {'metry': 10000, 'czas': 3000, 'ruch': 2900},
     {'tempo całkowite': (F(300), '5:00/km'), 'tempo w ruchu': (F(290), '4:50/km'), 'postoje': (F(100), '1:40')})
kalk('RC', 'tempo treningu bez pomiaru ruchu: postojów nie znamy', 'tempo_treningu', {'metry': 10000, 'czas': 3000},
     {'tempo całkowite': (F(300), '5:00/km'), 'tempo w ruchu': (None, None), 'postoje': (None, None)}, 'czesciowe')
kalk('RC', 'ruch równy całości: postoje zero, a nie brak', 'tempo_treningu', {'metry': 8000, 'czas': 2400, 'ruch': 2400},
     {'tempo całkowite': (F(300), '5:00/km'), 'tempo w ruchu': (F(300), '5:00/km'), 'postoje': (F(0), None)})

# ── SW. Średnie ważone: suma czasów przez sumę dystansów, nigdy średnia temp ──
def half(cs, mm):
    return None if not mm else int(hu(F(cs) * 10000 / F(mm)))


def pomiar(nazwa, wpisy, **inne):
    lic = lambda x: isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)
    met = lambda w: w['metry'] if lic(w.get('metry')) and 0 < w['metry'] <= 10_000_000 else None
    cza = lambda w: w['czas'] if lic(w.get('czas')) and 0 < w['czas'] <= 366 * 86400 else None
    ru = lambda w: w['ruch'] if lic(w.get('ruch')) and 0 < w['ruch'] <= 366 * 86400 and not (cza(w) is not None and w['ruch'] > cza(w)) else None
    b = [w for w in wpisy if w.get('grupa') == 'bieg']
    l = [w for w in b if met(w) is not None and cza(w) is not None]
    r = [w for w in l if ru(w) is not None]
    p = [w for w in b if cza(w) is not None and ru(w) is not None]
    cs = lambda x, f: sum(int(hu(F(str(f(w))) * 100)) for w in x)
    mm = lambda x: sum(int(hu(F(str(met(w))) * 1000)) for w in x)
    zast = lambda w: ru(w) if ru(w) is not None else cza(w)
    post = (F(cs(p, cza) - cs(p, ru), 100)) if p else None
    stan = 'brak biegów' if not b else 'brak pomiaru' if not p else 'częściowy pomiar' if len(p) < len(b) else 'postoje' if post > 0 else 'bez postojów'
    K('SW', nazwa, 'one.pomiarTempa', {'wpisy': wpisy}, {'calkowite': half(cs(l, cza), mm(l)), 'wRuchu': half(cs(r, ru), mm(r)), 'zastepcze': half(cs(l, zast), mm(l)),
                                                       'podstawa': None if not l else 'ruch' if len(r) == len(l) else 'calosc' if not r else 'mieszana', 'postojeStan': stan, 'postojeSekundy': post}, **inne)


B = lambda metry, czas, ruch=None, **k: {'grupa': 'bieg', 'metry': metry, 'czas': czas, **({'ruch': ruch} if ruch is not None else {}), **k}
pomiar('pułapka średniej temp: 1 km po 4:00 i 10 km po 6:00', [B(1000, 240), B(10000, 3600)])
pomiar('trzy biegi z postojami', [B(8000, 2500, 2400), B(12000, 3900, 3720), B(5000, 1500, 1500)])
pomiar('mieszanie podstaw: część biegów bez czasu ruchu', [B(8000, 2500, 2400), B(12000, 3900), B(5000, 1500, 1450)])
pomiar('żaden bieg bez pomiaru ruchu', [B(8000, 2500), B(12000, 3900)])
pomiar('ułamki: sumy w setnych sekundy i milimetrach', [B(5012.345, 1503.33, 1499.99), B(3210.007, 963.01, 960.5)])
pomiar('bieg bez dystansu nie wchodzi do tempa, ale ma postój', [B(None, 1800, 1700), B(10000, 3000, 3000)])
pomiar('spacer i rower nie wchodzą', [{'grupa': 'inne', 'metry': 4000, 'czas': 3000}, {'grupa': 'rower', 'metry': 30000, 'czas': 3600}, B(10000, 3000, 2950)])
pomiar('pusty dziennik', [])
pomiar('same wadliwe pomiary', [B(-5, 100), B(1000, float('1e9')), B('10000', 3000)])
pomiar('czas ruchu dłuższy od całości traktowany jak brak', [B(10000, 3000, 3100), B(10000, 3000, 2900)])
pomiar('jeden bieg, połówka w zapisie tempa', [B(2000, 599)])
pomiar('dwa biegi dające dokładnie x,5 s/km', [B(4000, 1198), B(4000, 1206)])
pomiar('maraton i bieg na 1 km', [B(42195, 12600, 12540), B(1000, 210, 210)])


def spok(nazwa, wpisy, mn=3):
    ok = lambda w: isinstance(w.get('metry'), (int, float)) and w['metry'] > 0
    zr = lambda w: isinstance(w.get('ruch'), (int, float)) and 0 < w['ruch'] <= w['czas']
    podst = 'ruch' if len([w for w in wpisy if ok(w) and zr(w)]) >= mn else 'calosc'
    x = [w for w in wpisy if ok(w) and (zr(w) if podst == 'ruch' else True)]
    f = (lambda w: w['ruch']) if podst == 'ruch' else (lambda w: w['czas'])
    K('SW', nazwa, 'one.tempoSpokojnych', {'wpisy': wpisy, 'min': mn}, {'tempo': int(hu(F(sum(f(w) for w in x)) * 1000 / sum(w['metry'] for w in x))) if len(x) >= mn else None,
                                                                       'podstawa': podst if len(x) >= mn else None, 'biegow': len(x) if len(x) >= mn else None})


spok('trzy biegi z czasem ruchu: podstawa ruch', [B(8000, 2500, 2400), B(12000, 3900, 3720), B(5000, 1500, 1500)])
spok('dwa z ruchem i jeden bez: wszystkie z czasu całkowitego', [B(8000, 2500, 2400), B(12000, 3900), B(5000, 1500, 1450)])
spok('cztery biegi, trzy z ruchem: tylko te trzy', [B(8000, 2500, 2400), B(12000, 3900), B(5000, 1500, 1450), B(6000, 1900, 1850)])
spok('dwa biegi to za mało', [B(8000, 2500, 2400), B(12000, 3900, 3720)])
spok('próg dwóch biegów', [B(8000, 2500, 2400), B(12000, 3900, 3720)], 2)
K('SW', 'porównanie biegów: ruch tylko gdy ma go każdy', 'one.porownywalneTempo', {'wpisy': [B(8000, 2500, 2400), B(12000, 3900, 3720)]}, {'podstawa': 'ruch', 'razem': int(hu(F(6120 * 1000, 20000)))})
K('SW', 'porównanie biegów: jeden bez ruchu, więc wszystkie z całości', 'one.porownywalneTempo', {'wpisy': [B(8000, 2500, 2400), B(12000, 3900)]}, {'podstawa': 'calosc', 'razem': int(hu(F(6400 * 1000, 20000)))})

# Średnie ważone czasem z przebiegu: próbka trwa do następnej, najwyżej 10 s; kadencja nie liczy się przy postoju.
def miary(nazwa, probki, czas, przerwy=(), od=0, do=None, prog=2, **inne):
    do = czas if do is None else do
    ruch = F(do - od) - sum(F(max(0, min(do, b) - max(od, a))) for a, b in przerwy)
    def dyst(t):
        prev = probki[0]
        for x in probki:
            if x['t'] >= t:
                if x['t'] == t or x is probki[0]:
                    return F(str(x['d']))
                return F(str(prev['d'])) + (F(str(x['d'])) - F(str(prev['d']))) * F(str(t - prev['t'])) / F(str(x['t'] - prev['t']))
            prev = x
        return F(str(probki[-1]['d']))
    metry = dyst(do) - dyst(od)
    s = n = F(0)
    for i, x in enumerate(probki):
        if x['t'] >= do:
            break
        nast = probki[i + 1]['t'] if i + 1 < len(probki) else x['t']
        a, b = max(od, x['t']), min(do, nast, x['t'] + 10)
        if b > a and 'tetno' in x:
            s += F(x['tetno']) * F(str(b - a)); n += F(str(b - a))
    w0 = None; g = d = F(0)
    for x in probki:
        if x['t'] >= do: break
        if 'wys' in x and x['t'] >= od:
            w = F(str(x['wys']))
            if w0 is None: w0 = w
            elif w - w0 >= prog: g += w - w0; w0 = w
            elif w0 - w >= prog: d += w0 - w; w0 = w
    ma_wys = any('wys' in x for x in probki)
    K('PW' if 'wys' in probki[0] and 'tetno' not in probki[0] else 'SW', nazwa, 'one.miary', {'probki': probki, 'czas': czas, 'przerwy': [list(p) for p in przerwy], 'od': od, 'do': do},
      {'ruch': ruch, 'metry': metry, 'tempo': ruch * 1000 / metry if metry > 0 and ruch > 0 else None, 'tempoCalkowite': F(do - od) * 1000 / metry if metry > 0 else None,
       'tetno': s / n if n >= min(5, F(do - od) / 2) else None, 'pokrycie': min(F(1), n / max(F(1), ruch)) if n >= min(5, F(do - od) / 2) else None,
       'wGore': int(hu(g)) if ma_wys else None, 'wDol': int(hu(d)) if ma_wys else None}, **inne)


rowne = lambda n, krok, v, **pola: [{'t': i * krok, 'd': i * krok * v, **{k: f(i) for k, f in pola.items()}} for i in range(n + 1)]
miary('tętno stałe, próbki co sekundę', rowne(60, 1, 3, tetno=lambda i: 150), 60)
miary('tętno rosnące liniowo: średnia ważona czasem', rowne(60, 5, 3, tetno=lambda i: 120 + i), 300)
miary('dziura w zapisie: próbka liczy się najwyżej 10 s', [{'t': 0, 'd': 0, 'tetno': 120}, {'t': 5, 'd': 15, 'tetno': 150}, {'t': 65, 'd': 195, 'tetno': 180}, {'t': 70, 'd': 210, 'tetno': 180}], 70)
miary('nierówne odstępy próbek', [{'t': 0, 'd': 0, 'tetno': 100}, {'t': 1, 'd': 3, 'tetno': 200}, {'t': 10, 'd': 30, 'tetno': 100}, {'t': 12, 'd': 36, 'tetno': 100}], 12)
miary('postój w środku: tempo w ruchu i tempo całkowite', rowne(20, 10, 3, tetno=lambda i: 140), 200, przerwy=[(50, 110)])
miary('fragment od 30 do 90 s', rowne(30, 5, 3, tetno=lambda i: 130 + i), 150, od=30, do=90)
miary('fragment zaczyna się między próbkami', rowne(30, 5, 3, tetno=lambda i: 130 + 2 * i), 150, od=32, do=88)
miary('za mało pomiaru tętna: brak średniej', [{'t': 0, 'd': 0, 'tetno': 150}, {'t': 2, 'd': 6}, {'t': 60, 'd': 180}], 60)
miary('postój na końcu', rowne(12, 10, 3, tetno=lambda i: 150), 120, przerwy=[(100, 120)])

# ── PW. Przewyższenia ──
wys = lambda l, krok=5, v=3: [{'t': i * krok, 'd': i * krok * v, 'wys': h} for i, h in enumerate(l)]
miary('próg 2 m: 100 → 102 → 100', wys([100, 101, 102, 101, 100, 100]), 25)
miary('falowanie ±1 m nie jest podejściem', wys([100, 101, 100, 101, 100, 101, 100, 100]), 35)
miary('falowanie 1,9 m nie jest podejściem', wys([100, 101.9, 100, 101.9, 100, 100]), 25)
miary('równe wznoszenie po 1 m na próbkę', wys(list(range(100, 111)) + [110]), 55)
miary('wznoszenie po 1 m: ostatni metr poniżej progu przepada', wys(list(range(100, 112)) + [111]), 60)
miary('podejście i zejście 50 m', wys([100, 110, 125, 150, 140, 120, 100, 100]), 35)
miary('skok o 3 m i powrót o 1 m', wys([100, 103, 102, 103, 104, 104]), 25)
miary('zejście poniżej punktu startu', wys([100, 98, 96, 94, 97, 97]), 25)
miary('brak wysokości: przewyższenie nieznane, nie zero', rowne(10, 5, 3), 50)
miary('fragment trasy: liczy się tylko jego profil', wys([100, 120, 140, 160, 180, 200, 200]), 30, od=10, do=25)


def prz(nazwa, metry, g, d, s):
    rown = F(metry) + 10 * F(g)
    liczby = {'przewyższenie na kilometr': (F(g) * 1000 / metry, None), 'średnie nachylenie': (F(g) * 100 / metry, None), 'bilans wysokości': (F(g - d), None), 'dystans równoważny po płaskim': (rown, None)}
    if s:
        liczby.update({'tempo': (F(s) * 1000 / metry, mmss(F(s) * 1000 / metry) + '/km'), 'tempo równoważne po płaskim': (F(s) * 1000 / rown, mmss(F(s) * 1000 / rown) + '/km'), 'prędkość wznoszenia': (F(g) * 3600 / s, None)})
    kalk('PW', nazwa, 'przewyzszenia', {'dystans': km(metry / 1000), 'wGoreM': g, 'wDolM': d, **({'czas': sek(s)} if s else {})}, liczby)


prz('10 km, 300 m w górę i w dół, godzina', 10000, 300, 300, 3600)
prz('bieg górski 21 km, +1200 m', 21000, 1200, 900, 9000)
prz('płasko: równoważny równy rzeczywistemu', 10000, 0, 0, 3000)
prz('podbieg 1 km, +100 m', 1000, 100, 0, 420)
prz('bez czasu: tylko geometria', 15000, 450, 450, None)
prz('zbieg: w dół więcej niż w górę', 8000, 50, 400, 2400)
kalk('PW', 'przewyższenie większe od dystansu jest niemożliwe', 'przewyzszenia', {'dystans': km(1), 'wGoreM': 1200}, {}, 'dopytaj')

# ── OD. Odcinki i odpoczynki ──
def ip(nazwa, odc, liczby, stan='policzone', **inne):
    kalk('OD', nazwa, 'interwaly_plan', {'odcinki': odc}, liczby, stan, **inne)


ip('6 × 800 m po 3:20, przerwa 2 min', [{'powtorzenia': 6, 'dystans': m_(800), 'tempo': Tk('3:20'), 'przerwaCzas': {'minuty': 2}}],
   {'liczba powtórzeń': (6, None), 'dystans odcinków': (F(4800), None), 'czas odcinków': (F(960), '16:00'), 'liczba przerw': (5, None), 'czas przerw': (F(600), '10:00'), 'czas całego treningu': (F(1560), '26:00')})
ip('jedno powtórzenie: zero przerw', [{'powtorzenia': 1, 'dystans': m_(2000), 'tempo': Tk('4:00'), 'przerwaCzas': {'minuty': 3}}],
   {'liczba powtórzeń': (1, None), 'czas odcinków': (F(480), '8:00'), 'liczba przerw': (0, None), 'czas przerw': (F(0), None), 'czas całego treningu': (F(480), '8:00')})
ip('odcinki na czas z tempem: dystans wynika z tempa', [{'powtorzenia': 6, 'czas': {'minuty': 3}, 'tempo': Tk('4:00'), 'przerwaCzas': sek(90)}],
   {'liczba powtórzeń': (6, None), 'dystans odcinków': (F(4500), None), 'czas odcinków': (F(1080), '18:00'), 'czas przerw': (F(450), '7:30'), 'czas całego treningu': (F(1530), '25:30')})
ip('odcinki na czas bez tempa: dystansu nie ma', [{'powtorzenia': 8, 'czas': {'minuty': 1}, 'przerwaCzas': {'minuty': 1}}],
   {'liczba powtórzeń': (8, None), 'dystans odcinków': (None, None), 'czas odcinków': (F(480), '8:00'), 'czas przerw': (F(420), '7:00'), 'czas całego treningu': (F(900), '15:00')}, 'policzone')
ip('zakres tempa: czas odcinków jest przedziałem', [{'powtorzenia': 3, 'dystans': m_(1000), 'tempo': Tk('4:00'), 'tempoDo': Tk('4:10'), 'przerwaCzas': sek(60)}],
   {'liczba powtórzeń': (3, None), 'czas odcinków#od': F(720), 'czas odcinków#do': F(750), 'czas przerw': (F(120), '2:00'), 'czas całego treningu#od': F(840), 'czas całego treningu#do': F(870)})
ip('dwie serie bez podanej przerwy między nimi: całości nie znamy', [{'powtorzenia': 4, 'dystans': m_(400), 'tempo': Tk('3:20'), 'przerwaCzas': sek(60)}, {'powtorzenia': 2, 'dystans': m_(1000), 'tempo': Tk('4:00'), 'przerwaCzas': {'minuty': 2}}],
   {'liczba powtórzeń': (6, None), 'dystans odcinków': (F(3600), None), 'czas odcinków': (F(800), '13:20'), 'liczba przerw': (4, None), 'czas przerw': (F(300), '5:00'), 'czas całego treningu': (None, None)}, 'czesciowe')
ip('dwie serie z przerwą między seriami', [{'powtorzenia': 4, 'dystans': m_(400), 'tempo': Tk('3:20'), 'przerwaCzas': sek(60), 'przerwaPoSerii': {'minuty': 3}}, {'powtorzenia': 2, 'dystans': m_(1000), 'tempo': Tk('4:00'), 'przerwaCzas': {'minuty': 2}}],
   {'liczba powtórzeń': (6, None), 'czas odcinków': (F(800), '13:20'), 'liczba przerw': (5, None), 'czas przerw': (F(480), '8:00'), 'czas całego treningu': (F(1280), '21:20')})
ip('przerwa w metrach bez tempa truchtu', [{'powtorzenia': 10, 'dystans': m_(400), 'tempo': Tk('4:00'), 'przerwaDystans': m_(200)}],
   {'liczba powtórzeń': (10, None), 'czas odcinków': (F(960), '16:00'), 'liczba przerw': (9, None), 'czas przerw': (None, None), 'czas całego treningu': (None, None)}, 'czesciowe')
ip('bez przerw: 5 × 1000 m', [{'powtorzenia': 5, 'dystans': m_(1000), 'tempo': Tk('4:10')}],
   {'liczba powtórzeń': (5, None), 'dystans odcinków': (F(5000), None), 'czas odcinków': (F(1250), '20:50')}, None)
ip('odcinki w milach', [{'powtorzenia': 4, 'dystans': mi(1), 'tempo': Tm('6:30'), 'przerwaCzas': {'minuty': 3}}],
   {'dystans odcinków': (4 * MILA, None), 'czas odcinków': (F(1560), '26:00'), 'czas przerw': (F(540), '9:00'), 'czas całego treningu': (F(2100), '35:00')})
ip('200 m po 0:36 na okrążenie hali? tempo na 100 m', [{'powtorzenia': 12, 'dystans': m_(200), 'tempo': {'zapis': '0:18', 'jednostka': 'min/100m'}, 'przerwaCzas': sek(45)}],
   {'czas odcinków': (F(432), '7:12'), 'czas przerw': (F(495), '8:15'), 'czas całego treningu': (F(927), '15:27')})
ip('ułamkowe sekundy: 7 × 300 m po 3:07/km', [{'powtorzenia': 7, 'dystans': m_(300), 'tempo': Tk('3:07'), 'przerwaCzas': sek(100)}],
   {'czas odcinków': (F(7 * 300 * 187, 1000), mmss(F(7 * 300 * 187, 1000))), 'czas przerw': (F(600), '10:00'), 'czas całego treningu': (F(7 * 300 * 187, 1000) + 600, mmss(F(7 * 300 * 187, 1000) + 600))})

# ── OB. Punkty obciążenia: minuty ruchu × waga rodzaju ──
WAGI = {'Spokojny': F(3, 2), 'Spokojny bieg': F(3, 2), 'Regeneracja': F(1), 'Długi': F(5, 2), 'Długi bieg': F(5, 2), 'Progresja': F(3), 'Tempo': F(7, 2), 'Bieg ciągły': F(7, 2), 'Interwały': F(9, 2), 'Rytmy': F(9, 2),
        'Podbiegi': F(9, 2), 'Fartlek': F(3), 'Trening mieszany': F(3), 'Start': F(5), 'Spacer': F(1, 2), 'Rower': F(1), 'Trening siłowy': F(6, 5), 'Joga i mobilność': F(3, 5), 'Narty': F(13, 10), 'Inna aktywność': F(3, 2)}


def pkt(nazwa, rodzaj, czas, ruch=None, **inne):
    s = ruch if isinstance(ruch, (int, float)) and 0 < ruch <= (czas or ruch) else czas
    K('OB', nazwa, 'one.punkty', {'rodzaj': rodzaj, 'czas': czas, **({'ruch': ruch} if ruch is not None else {})},
      {'punkty': None if rodzaj not in WAGI or not s or s <= 0 else int(hu(F(str(s)) / 60 * WAGI[rodzaj]))}, **inne)


pkt('godzina spokojnie', 'Spokojny', 3600)
pkt('godzina spokojnie, 50 minut ruchu', 'Spokojny', 3600, 3000)
pkt('nazwa z planu: „Spokojny bieg”', 'Spokojny bieg', 2700)
pkt('interwały 47 minut', 'Interwały', 2820)
pkt('start: maraton 3:29:59', 'Start', 12599)
pkt('połówka punktu: 20 s spokojnie to 0,5', 'Spokojny', 20)
pkt('połówka punktu: 100 s tempo to 5,83', 'Tempo', 100)
pkt('połówka punktu: 30 s regeneracji to 0,5', 'Regeneracja', 30)
pkt('połówka punktu: 25 min siłowni to dokładnie 30', 'Trening siłowy', 1500)
pkt('połówka punktu: 12,5 min jogi to 7,5', 'Joga i mobilność', 750)
pkt('połówka punktu: 5 min nart to 6,5', 'Narty', 300)
pkt('połówka punktu: 17,5 min jogi to 10,5', 'Joga i mobilność', 1050)
pkt('rodzaj nieznany: brak punktów, nie zero', 'Bieg po bułki', 1800)
pkt('brak rodzaju', None, 1800)
pkt('brak czasu', 'Spokojny', None)
pkt('rytmy liczone jak interwały', 'Rytmy', 1500)
pkt('spacer', 'Spacer', 3600)
pkt('czas ruchu dłuższy od całości jest odrzucany', 'Długi', 6000, 6100)

# ── FO. Forma: średnie wykładnicze 42 i 7 dni z dziennych punktów ──
def plus(d, n):
    return (date.fromisoformat(d) + timedelta(days=n)).isoformat()


def forma(nazwa, logi, koniec, dni, **inne):
    dz = {}
    for d, typ, minuty in logi:
        dz[d] = dz.get(d, 0) + int(hu(F(str(minuty)) * WAGI[typ]))
    kl = sorted(dz)
    bs = kl[0]
    for a, b in zip(kl, kl[1:]):
        if (date.fromisoformat(b) - date.fromisoformat(a)).days > 21: bs = b
    bs = next(k for k in kl if k >= bs and dz[k] > 0)
    okno = [dz[k] for k in kl if bs <= k < plus(bs, 14)]
    seed = min(F(sum(okno), 14), F(sum(okno) - max(okno), 13) * F(5, 2) + 20)
    start = plus(koniec, -dni)
    ctl = atl = seed if bs <= start else F(0)
    d = start
    while d <= koniec:
        if d == bs: ctl = atl = seed
        t = dz.get(d, 0)
        ctl += (t - ctl) / 42; atl += (t - atl) / 7
        d = plus(d, 1)
    d1 = lambda x: hu(x, 1)
    K('FO', nazwa, 'one.formaSeria', {'logi': [[d, t, m] for d, t, m in logi], 'koniec': koniec, 'dni': dni},
      {'ctl': int(hu(d1(ctl))), 'atl': int(hu(d1(atl))), 'tsb': int(hu(d1(ctl - atl))), 'ctl1': d1(ctl), 'atl1': d1(atl), 'tsb1': d1(ctl - atl), 'seed': int(hu(seed)), 'blok': bs}, **inne)


D0 = '2026-10-01'
forma('stałe 60 minut spokojnie przez 60 dni: forma równa zmęczeniu', [(plus(D0, i), 'Spokojny', 60) for i in range(60)], plus(D0, 59), 59)
forma('co drugi dzień 60 minut', [(plus(D0, i), 'Spokojny', 60) for i in range(0, 60, 2)], plus(D0, 59), 59)
forma('tydzień bez treningu po 8 tygodniach', [(plus(D0, i), 'Spokojny', 60) for i in range(56)], plus(D0, 62), 62)
forma('jeden mocny start w spokojnym bloku', [(plus(D0, i), 'Start' if i == 50 else 'Spokojny', 180 if i == 50 else 45) for i in range(56)], plus(D0, 55), 55)
forma('przerwa ponad 21 dni zaczyna nowy blok', [(plus(D0, i), 'Spokojny', 60) for i in range(20)] + [(plus(D0, i), 'Tempo', 40) for i in range(45, 90, 2)], plus(D0, 89), 89)
forma('dwa treningi jednego dnia sumują się', [(plus(D0, i), 'Spokojny', 30) for i in range(50)] + [(plus(D0, i), 'Interwały', 20) for i in range(0, 50, 7)], plus(D0, 49), 49)
forma('pierwszy dzień bloku bardzo ciężki: ziarno ograniczone', [(D0, 'Start', 240)] + [(plus(D0, i), 'Regeneracja', 30) for i in range(1, 50)], plus(D0, 49), 49)
forma('ułamkowe minuty', [(plus(D0, i), 'Tempo', 33.3) for i in range(0, 50, 3)], plus(D0, 49), 49)

# ── MO. Monotonia i „strain”: średnia ÷ odchylenie standardowe populacji z 7 dni, ograniczona do 4 ──
def mono_dokl(d):
    sr = F(sum(d), 7)
    war = sum((F(x) - sr) ** 2 for x in d) / 7
    return None if sr <= 0 else (4.0 if war == 0 else min(4.0, float(sr) / math.sqrt(float(war))))


def mono(nazwa, d, **inne):
    m = mono_dokl(d)
    K('MO', nazwa, 'one.monotonia', {'dni': d}, {'monotonia': 0 if m is None else float(hu(F(str(round(m, 9))), 1)), 'strain': 0 if m is None else int(hu(F(sum(d)) * F(str(round(m, 9)))))}, **inne)


mono('typowy tydzień', [90, 0, 120, 60, 0, 150, 45])
mono('siedem jednakowych dni: ograniczenie do 4', [60] * 7)
mono('pusty tydzień: zero, nie dzielenie przez zero', [0] * 7)
mono('jeden trening w tygodniu', [0, 0, 0, 300, 0, 0, 0])
mono('prawie jednakowe dni: ponad 4 przed ograniczeniem', [60, 61, 60, 59, 60, 61, 60])
mono('dwa dni wolne i pięć równych', [80, 80, 0, 80, 80, 80, 0])
mono('ciężki weekend', [0, 0, 0, 0, 0, 200, 240])
mono('monotonia dokładnie 2: 3,3,3,3,3,3,0? (średnia/odchylenie)', [30, 30, 30, 30, 30, 30, 0], )
mono('narastające obciążenie', [10, 20, 30, 40, 50, 60, 70])

# Próg „mało zróżnicowany tydzień”: powyżej 2. Wzorzec porównuje wartość dokładną, a nie zaokrągloną do 0,1.
def prog_mono(nazwa, d, **inne):
    K('SY', nazwa, 'one.lancuch.monotonia', {'dni': d}, {'sygnal': mono_dokl(d) is not None and mono_dokl(d) > 2, 'dokladna': round(mono_dokl(d), 6)}, **inne)


# szukanie tygodnia z monotonią dokładną w (2; 2,05): zaokrąglenie do 2,0 gasi sygnał
def znajdz(lo, hi):
    for a in range(40, 140):
        for b in range(0, a):
            for c in range(0, a, 5):
                d = [a, a, a, a, a - c, b, a]
                m = mono_dokl(d)
                if m and lo < m < hi: return d
prog_mono('monotonia dokładna tuż ponad 2 (między 2,00 a 2,05)', znajdz(2.005, 2.045), znane='SB2-01')
prog_mono('monotonia 2,06: sygnał', znajdz(2.055, 2.09))
prog_mono('monotonia 1,97: bez sygnału', znajdz(1.955, 1.99))
prog_mono('jednakowe dni: monotonia 4, sygnał', [70] * 7)


def wzrost(nazwa, tyg, teraz, **inne):
    baza = F(sum(tyg), 4)
    K('SY', nazwa, 'one.sygnaly.wzrost', {'tygodnie': tyg, 'teraz': teraz}, {'sygnal': all(t > 0 for t in tyg) and baza >= 10000 and F(teraz) > baza * F(13, 10)}, **inne)


wzrost('dokładnie 130% średniej: bez sygnału', [20000] * 4, 26000)
wzrost('metr ponad 130%', [20000] * 4, 26001)
wzrost('średnia 9999,75 m: poniżej podstawy', [10000, 10000, 10000, 9999], 20000)
wzrost('średnia dokładnie 10 km', [10000] * 4, 13001)
wzrost('pusty tydzień w bazie: bez sygnału', [30000, 0, 30000, 30000], 60000)
wzrost('różne tygodnie, 131%', [18000, 22000, 25000, 15000], 26200)
wzrost('różne tygodnie, dokładnie 130%', [18000, 22000, 25000, 15000], 26000)
wzrost('spadek kilometrów', [40000] * 4, 20000)


# szukanie średniej, przy której iloczyn zmiennoprzecinkowy baza × 1,3 wypada poniżej dokładnego progu
def znajdz_fp():
    for s in range(40001, 200000, 3):
        baza = s / 4
        prog = F(s, 4) * F(13, 10)
        if prog.denominator == 1 and baza * 1.3 < int(prog):
            return s, int(prog)
fp = znajdz_fp()
if fp:
    s, prog = fp
    wzrost('dokładnie 130%, gdzie mnożenie zmiennoprzecinkowe zaniża próg', [s - 3 * (s // 4), s // 4, s // 4, s // 4], prog, znane='SB2-02')

K('SY', 'świeżość dokładnie −30: bez sygnału', 'one.sygnaly.forma', {'tsb': -30, 'monotonia': 1.5}, {'zmeczenie': False, 'monotonia': False})
K('SY', 'świeżość −30,1: sygnał', 'one.sygnaly.forma', {'tsb': -30.1, 'monotonia': 1.5}, {'zmeczenie': True, 'monotonia': False})
K('SY', 'monotonia dokładnie 2: bez sygnału', 'one.sygnaly.forma', {'tsb': 0, 'monotonia': 2}, {'zmeczenie': False, 'monotonia': False})
K('SY', 'monotonia 2,1: sygnał', 'one.sygnaly.forma', {'tsb': 0, 'monotonia': 2.1}, {'zmeczenie': False, 'monotonia': True})

# ── RK. Rekordy: cały bieg na dystansie pełnym w całych metrach albo do 2% dłuższym ──
def nad(nazwa, metry, m, **inne):
    K('RK', nazwa, 'one.naDystansie', {'metry': metry, 'm': float(m)}, {'tak': math.floor(m) <= metry and F(str(metry)) <= F(m) * F(102, 100)}, **inne)


nad('4999 m to nie 5 km', 4999, 5000)
nad('5000 m', 5000, 5000)
nad('5100 m: dokładnie +2%', 5100, 5000)
nad('5101 m: ponad +2%', 5101, 5000)
nad('półmaraton w całych metrach: 21 097 m', 21097, POL)
nad('21 096 m to nie półmaraton', 21096, POL)
nad('półmaraton +2%: 21 519 m', 21519, POL)
nad('półmaraton 21 520 m: ponad +2%', 21520, POL)
nad('maraton 43 038 m', 43038, MAR)
nad('maraton 43 039 m: ponad +2% (43 038,9)', 43039, MAR)
nad('10 km: 10 200 m', 10200, 10000)
nad('10 km: 10 200,5 m', 10200.5, 10000)
for mm_ in (800, 1000, 1500, 3000, 15000, 20000, 25000, 30000, 50000, 100000):
    g = F(mm_) * F(102, 100)
    if g.denominator == 1 and not (mm_ * 1.02 >= int(g)):
        nad(f'{mm_} m: granica +2% zgubiona w mnożeniu zmiennoprzecinkowym', int(g), mm_, znane='SB2-03')
        break

W = lambda metry, czas, dzien, ruch=None, id_=None: {'grupa': 'bieg', 'metry': metry, 'czas': czas, 'dzien': dzien, 'dostawca': 'biegamy', 'id': id_ or f'{dzien}-{metry}', **({'ruch': ruch} if ruch else {})}
K('RK', 'rekord z czasu całkowitego, nie z czasu ruchu', 'one.zDziennika', {'wpisy': [W(5000, 1500, '2026-05-01', 1380), W(5050, 1450, '2026-06-01')]}, {'5 km': 1450, '10 km': None})
K('RK', 'remis: wygrywa wcześniejszy dzień', 'one.zDziennika', {'wpisy': [W(10000, 2800, '2026-06-01'), W(10100, 2800, '2026-05-01')]}, {'10 km': 2800, '10 km#dzien': '2026-05-01'})
K('RK', 'odcinka z dłuższego biegu nie wycinamy', 'one.zDziennika', {'wpisy': [W(12000, 3000, '2026-05-01'), W(10000, 2900, '2026-05-08')]}, {'10 km': 2900, '5 km': None})
K('RK', 'bieg o 2,1% za długi nie jest rekordem', 'one.zDziennika', {'wpisy': [W(5105, 1200, '2026-05-01')]}, {'5 km': None})
K('RK', 'spacer na 5 km nie jest rekordem', 'one.zDziennika', {'wpisy': [{**W(5000, 1200, '2026-05-01'), 'grupa': 'inne'}]}, {'5 km': None})
K('RK', 'półmaraton i maraton', 'one.zDziennika', {'wpisy': [W(21200, 6000, '2026-04-01'), W(42300, 12900, '2026-09-27')]}, {'półmaraton': 6000, 'maraton': 12900, '10 km': None})

# ── PR. Prognozy: wzór Riegela z najbliższego świeżego wyniku, przedział dwóch wykładników ──
DYST = {'5 km': F(5000), '10 km': F(10000), 'półmaraton': POL, 'maraton': MAR}


def rie(t, z, na, k):
    return int(hu(F(str(t * (float(na) / float(z)) ** k))))


def prog(nazwa, wyniki, dzis, **inne):
    ocz = {}
    for n, m in DYST.items():
        kand = []
        for w in wyniki:
            wiek = (date.fromisoformat(dzis) - date.fromisoformat(w['dzien'])).days
            r = max(DYST[w['dystans']] / m, m / DYST[w['dystans']])
            if 0 <= wiek <= 183 and 1 < r <= F(22, 10): kand.append((r, w['czas'], w))
        if not kand:
            ocz[n] = None
            continue
        w = sorted(kand, key=lambda x: (x[0], x[1]))[0][2]
        a, b = sorted([rie(w['czas'], DYST[w['dystans']], m, 1.06), rie(w['czas'], DYST[w['dystans']], m, 1.091)])
        ocz[n] = [a, b]
    K('PR', nazwa, 'one.prognozy', {'wyniki': wyniki, 'dzis': dzis}, ocz, **inne)


Wn = lambda d, c, dz: {'dystans': d, 'czas': c, 'dzien': dz, 'skad': 'zawody'}
prog('z 10 km: 5 km i półmaraton, maraton poza zasięgiem', [Wn('10 km', 2800, '2026-10-01')], '2026-12-20')
prog('wynik sprzed 183 dni jeszcze świeży', [Wn('10 km', 2800, '2026-06-20')], '2026-12-20')
prog('wynik sprzed 184 dni już nie', [Wn('10 km', 2800, '2026-06-19')], '2026-12-20')
prog('wynik z przyszłości nie liczy się', [Wn('10 km', 2800, '2026-12-25')], '2026-12-20')
prog('z półmaratonu: 10 km i maraton', [Wn('półmaraton', 6000, '2026-10-01')], '2026-12-20')
prog('dwa wyniki: bliższy dystans wygrywa', [Wn('5 km', 1320, '2026-11-01'), Wn('półmaraton', 6300, '2026-10-01')], '2026-12-20')
prog('z maratonu: tylko półmaraton', [Wn('maraton', 12600, '2026-09-27')], '2026-12-20')
prog('brak wyników', [], '2026-12-20')
prog('z 5 km: tylko 10 km (półmaraton to 4,2×)', [Wn('5 km', 1500, '2026-12-01')], '2026-12-20')
K('PR', 'Riegel: ten sam dystans zwraca ten sam czas', 'one.riegel', {'czas': 2800, 'z': 10, 'na': 10}, {'czas': F(2800)})
K('PR', 'Riegel: 10 km → półmaraton', 'one.riegel', {'czas': 2800, 'z': 10, 'na': 21.0975}, {'czas': 2800 * 2.10975 ** 1.06}, tol=1e-6)
K('PR', 'Riegel: półmaraton → 10 km (w dół)', 'one.riegel', {'czas': 6000, 'z': 21.0975, 'na': 10}, {'czas': 6000 * (10 / 21.0975) ** 1.06}, tol=1e-6)


def progk(nazwa, dyst, metry, c, s, cel, mc, stan='policzone', **inne):
    r = float(mc) / float(metry)
    if stan == 'odmowa':
        kalk('PR', nazwa, 'prognoza', {'wynik': {'dystans': dyst, 'czas': c}, 'cel': cel}, {}, stan, **inne)
        return
    a, b = sorted([int(hu(F(str(s * r ** 1.06)))), int(hu(F(str(s * r ** (1.091 if max(r, 1 / r) <= 2.2 else 1.15)))))])
    nz = cel.get('nazwa') or (f"{cel['wartosc']} km")
    kalk('PR', nazwa, 'prognoza', {'wynik': {'dystans': dyst, 'czas': c}, 'cel': cel}, {f'prognoza: {nz}#od': a, f'prognoza: {nz}#do': b, f'prognoza: {nz}#przedzial': True}, stan, **inne)


progk('kalkulator: 10 km 46:40 → półmaraton, przedział', km(10), 10000, cz('46:40'), 2800, {'nazwa': 'półmaraton'}, POL)
progk('kalkulator: półmaraton 1:40:00 → maraton', {'nazwa': 'półmaraton'}, POL, cz('1:40:00'), 6000, {'nazwa': 'maraton'}, MAR)
progk('kalkulator: 10 km → 5 km', km(10), 10000, cz('50:00'), 3000, km(5), 5000)
progk('kalkulator: 5 km → maraton to odmowa (8,4×)', km(5), 5000, cz('22:00'), 1320, {'nazwa': 'maraton'}, MAR, 'odmowa')

# ── MC. Międzyczasy: suma odcinków daje dokładnie cel ──
def mc(nazwa, metry, cel, krok=1000, strategia='rowno', rozrzut=3, punkty=(), **inne):
    r = F(str(rozrzut)) / 100
    f = {'rowno': lambda x: F(1), 'negatywny': lambda x: 1 + r * (x - F(1, 2)), 'pozytywny': lambda x: 1 - r * (x - F(1, 2)), 'ostroznie': lambda x: 1 - r if x < F(1, 10) else F(1)}[strategia]
    g = sorted({0, metry, *range(krok, metry, krok), *[p['metr'] for p in punkty]})
    def teren(a, b):
        w, od = F(0), 0
        for p in sorted(punkty, key=lambda p: p['metr']):
            if p.get('wGore') and p['metr'] > od:
                w += F(p['wGore']) * max(0, min(b, p['metr']) - max(a, od)) / (p['metr'] - od)
            od = p['metr']
        return w
    post = sum(p.get('postoj', 0) for p in punkty)
    odc = [(a, b, (F(b - a) + 10 * teren(a, b)) / f(F(a + b) / 2 / metry)) for a, b in zip(g, g[1:])]
    s = sum(c for _, _, c in odc)
    sek_ = [(cel - post) * c / s for _, _, c in odc]
    K('MC', nazwa, 'one.miedzyczasy', {'metry': metry, 'cel': cel, 'krok': krok, 'strategia': strategia, 'rozrzut': rozrzut, 'punkty': list(punkty)},
      {'n': len(odc), 'suma': F(cel - post), 'pierwszy': sek_[0], 'ostatni': sek_[-1], 'tempo': F(cel - post) * 1000 / metry, 'zPostojami': F(cel) * 1000 / metry, 'koniec': F(cel)}, tol=1e-6, **inne)


mc('10 km w 50:00, równo', 10000, 3000)
mc('półmaraton 21 097 m w 1:45:30: ostatni odcinek 97 m', 21097, 6330)
mc('maraton co 5 km', 42195, 12600, 5000)
mc('druga połowa szybciej o 3%', 10000, 3000, strategia='negatywny')
mc('z zapasem na zwolnienie 6%', 10000, 3000, strategia='pozytywny', rozrzut=6)
mc('spokojny początek', 10000, 3000, strategia='ostroznie', rozrzut=5)
mc('dwa postoje po 60 s', 50000, 18000, 5000, punkty=[{'metr': 20000, 'postoj': 60}, {'metr': 35000, 'postoj': 60}])
mc('podbieg 200 m na drugiej połowie', 10000, 3000, punkty=[{'metr': 5000}, {'metr': 10000, 'wGore': 200}])
mc('3 km co okrążenie 400 m', 3000, 720, 400)
mc('rozrzut zero to równe tempo', 5000, 1500, strategia='negatywny', rozrzut=0)
mc('800 m co 200 m', 800, 160, 200)
K('MC', 'bieg 6-godzinny z przerwami 5 min na godzinę', 'one.godzinowy', {'godzin': 6, 'metry': 60000, 'przerwa': 300}, {'tempo': F(330), 'pierwsza': 10000, 'ostatnia': 60000})
K('MC', 'bieg 12-godzinny, cel niepodzielny przez 12', 'one.godzinowy', {'godzin': 12, 'metry': 100001, 'przerwa': 0}, {'tempo': F(3600 * 12 * 1000, 100001), 'pierwsza': int(hu(F(100001, 12))), 'ostatnia': 100001})


def mck(nazwa, arg, metry, s, co, **inne):
    n = math.ceil(F(metry) / co)
    kalk('MC', nazwa, 'miedzyczasy', arg, {'tempo średnie': (F(s) * 1000 / F(metry), mmss(F(s) * 1000 / F(metry)) + '/km'), 'czas końcowy': (F(s), mmss(s)), 'liczba odcinków': (n, None),
                                          **({'ostatni odcinek': (F(metry) - (n - 1) * co, None)} if F(metry) - (n - 1) * co < co else {}), 'T:len': n, 'T:last:narastajaco': F(s), 'T:0:sekundy': F(s) * co / F(metry)}, **inne)


mck('kalkulator: półmaraton 1:45:30 co 5 km', {'dystans': {'nazwa': 'półmaraton'}, 'czas': cz('1:45:30'), 'co': km(5)}, POL, 6330, 5000)
mck('kalkulator: 10 km po 4:40 co 1 km', {'dystans': km(10), 'tempo': Tk('4:40')}, 10000, 2800, 1000)
mck('kalkulator: maraton 3:30:00 co 5 km', {'dystans': {'nazwa': 'maraton'}, 'czas': cz('3:30:00'), 'co': km(5)}, MAR, 12600, 5000)
mck('kalkulator: 5 mil co milę', {'dystans': mi(5), 'czas': cz('40:00'), 'co': mi(1)}, 5 * MILA, 2400, MILA)
mck('kalkulator: 1500 m co 400 m', {'dystans': m_(1500), 'czas': cz('4:30'), 'co': m_(400)}, 1500, 270, 400)

# ── SP. Spójność trzech podanych liczb ──
def sp(nazwa, metry, c, s, tz, t, stan):
    kalk('SP', nazwa, 'sprawdz_spojnosc', {'dystans': m_(metry), 'czas': c, 'tempo': Tk(tz)}, {'tempo z dystansu i czasu': (F(s) * 1000 / metry, None), 'tempo podane': (F(t), None), 'różnica tempa': (F(s) * 1000 / metry - t, None)}, stan)


sp('zgodne co do sekundy', 10000, cz('46:40'), 2800, '4:40', 280, 'policzone')
sp('różnica w granicy zaokrąglenia zapisu', 10000, cz('46:36'), 2796, '4:40', 280, 'policzone')
sp('sprzeczne: 10 km, 46:40 i 5:00/km', 10000, cz('46:40'), 2800, '5:00', 300, 'sprzeczne')
sp('sprzeczne o 2 s/km', 10000, cz('46:40'), 2800, '4:42', 282, 'sprzeczne')

json.dump({'opis': 'Niezależne oczekiwania matematyczne Sports Brain II: ułamki zwykłe, połówki w górę, zaokrąglenie raz na końcu.', 'przypadki': P}, sys.stdout, ensure_ascii=False, indent=0)
