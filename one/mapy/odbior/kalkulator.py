#!/usr/bin/env python3
# Niezależny kalkulator do odbioru map i analizy. Napisany osobno, w innym języku, bez żadnego kodu One.
# Wejście: CSV z kolumnami t,d,lat,lon,wys,tetno (puste pole = brak pomiaru). Wyjście: JSON z miarami liczonymi wprost z definicji.
# Uruchomienie: python3 -I kalkulator.py plik.csv
import csv, json, math, sys

def odleglosc(a, b):
    r = 6371000.0
    f1, f2 = math.radians(a[0]), math.radians(b[0])
    df, dl = f2 - f1, math.radians(b[1] - a[1])
    h = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))

def liczba(x):
    return float(x) if x not in ('', None) else None

def czas_na(wiersze, metry):
    # Pierwsza chwila, w której dystans osiąga „metry”, z interpolacją liniową.
    for i in range(1, len(wiersze)):
        a, b = wiersze[i - 1], wiersze[i]
        if b['d'] >= metry:
            return a['t'] if b['d'] == a['d'] else a['t'] + (b['t'] - a['t']) * (metry - a['d']) / (b['d'] - a['d'])
    return wiersze[-1]['t']

def main(sciezka):
    with open(sciezka, newline='') as f:
        w = [{k: liczba(v) for k, v in r.items()} for r in csv.DictReader(f)]
    slad = [(r['lat'], r['lon']) for r in w if r['lat'] is not None]
    ze_sladu = sum(odleglosc(slad[i - 1], slad[i]) for i in range(1, len(slad))) if len(slad) > 1 else None
    z_urzadzenia = w[-1]['d'] - w[0]['d'] if w[0]['d'] is not None else None
    if z_urzadzenia is None and ze_sladu is not None:
        d = 0.0
        ost = None
        for r in w:
            if r['lat'] is not None:
                if ost is not None:
                    d += odleglosc(ost, (r['lat'], r['lon']))
                ost = (r['lat'], r['lon'])
            r['d'] = d
    # Postoje: stoper zatrzymany (dziura w czasie bez ruchu) albo co najmniej 10 s z prędkością poniżej 0,5 m/s.
    postoj, od = 0.0, None
    for i in range(1, len(w)):
        a, b = w[i - 1], w[i]
        wolno = (b['d'] - a['d']) / (b['t'] - a['t']) < 0.5
        if wolno and od is None:
            od = a['t']
        if not wolno and od is not None:
            if a['t'] - od >= 10:
                postoj += a['t'] - od
            od = None
    if od is not None and w[-1]['t'] - od >= 10:
        postoj += w[-1]['t'] - od
    # Podejścia z progiem 2 m.
    gora, dol, w0 = 0.0, 0.0, None
    for r in w:
        if r['wys'] is None:
            continue
        if w0 is None:
            w0 = r['wys']
        elif r['wys'] - w0 >= 2:
            gora += r['wys'] - w0
            w0 = r['wys']
        elif w0 - r['wys'] >= 2:
            dol += w0 - r['wys']
            w0 = r['wys']
    # Tętno średnie ważone czasem, próbka trwa najwyżej 10 s.
    st, sn = 0.0, 0.0
    for i in range(len(w) - 1):
        if w[i]['tetno'] is not None:
            dt = min(10.0, w[i + 1]['t'] - w[i]['t'])
            st += w[i]['tetno'] * dt
            sn += dt
    metry = w[-1]['d'] - w[0]['d']
    czas = w[-1]['t'] - w[0]['t']
    km = []
    m = 1000.0
    while m <= metry + 1e-6:
        km.append(czas_na(w, m) - czas_na(w, m - 1000.0))
        m += 1000.0
    # Najszybszy kilometr: wprost, każda próbka jako początek.
    naj = None
    if metry >= 1000 and len(w) <= 8000:
        j = 0
        for i in range(len(w)):
            cel = w[i]['d'] + 1000.0
            if cel > metry + 1e-6:
                break
            while w[j]['d'] < cel:
                j += 1
            a, b = w[j - 1], w[j]
            t = b['t'] if b['d'] == a['d'] else a['t'] + (b['t'] - a['t']) * (cel - a['d']) / (b['d'] - a['d'])
            if naj is None or t - w[i]['t'] < naj:
                naj = t - w[i]['t']
    print(json.dumps({
        'metry': metry, 'zeSladu': ze_sladu, 'czas': czas, 'ruch': czas - postoj,
        'tempo': (czas - postoj) / metry * 1000 if metry else None,
        'wGore': gora if any(r['wys'] is not None for r in w) else None, 'wDol': dol if any(r['wys'] is not None for r in w) else None,
        'tetno': st / sn if sn else None, 'kilometry': km, 'najszybszyKm': naj}))

if __name__ == '__main__':
    main(sys.argv[1])
