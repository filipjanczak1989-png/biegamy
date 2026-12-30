#!/usr/bin/env python3
"""Niezależne oczekiwania dla rozmowy wieloturowej (RZ) i profili sportowych (PF), Sports Brain II.
Nie czyta żadnego pliku One ani modułu: liczy z definicji na ułamkach. Dla profili wejściem jest zrzut samych danych (profile-sb2.json).
python3 -I wzorzec-sb2-rozmowa.py profile-sb2.json > wzorzec-sb2-rozmowa.json"""
import json, sys, datetime
from fractions import Fraction as F
MILA = F(1609344, 1000); POL = F(210975, 10)
P = []
def przypadek(id, nazwa, kroki, oczekiwane=None, stan=None, **reszta):
    P.append({'id': id, 'nazwa': nazwa, 'kroki': kroki, 'oczekiwane': {k: float(v) for k, v in (oczekiwane or {}).items()}, 'stan': stan, **reszta})
km = lambda x: {'wartosc': x, 'jednostka': 'km'}
T = lambda z: {'zapis': z}
A = ['tempo', {'dystans': km(10), 'czas': T('46:36')}]
t = F(2796, 10)
przypadek('RZ01', 'na kilometr po 10 km w 46:36', [A, ['na_kilometr', {}]], {'tempo': t, 'tempo na milę': t * MILA / 1000})
przypadek('RZ02', 'na stadionie po 10 km w 46:36', [A, ['na_stadionie', {}]], {'liczba okrążeń': 25, 'czas okrążenia': t * F(4, 10), 'czas całości': 2796})
przypadek('RZ03', 'wolniej o 10 s/km', [A, ['co_gdyby', {'kierunek': 'wolniej', 'o': {'wartosc': 10}}]], {'czas': (t + 10) * 10, 'tempo': t + 10})
przypadek('RZ04', 'szybciej o 5 s/km', [A, ['co_gdyby', {'kierunek': 'szybciej', 'o': {'wartosc': 5}}]], {'czas': (t - 5) * 10})
przypadek('RZ05', 'wolniej o 3 procent', [A, ['co_gdyby', {'kierunek': 'wolniej', 'o': {'procent': 3}}]], {'tempo': t * F(103, 100), 'czas': t * F(103, 100) * 10})
przypadek('RZ06', '„trochę wolniej”: pytanie i trzy przykłady', [A, ['co_gdyby', {'kierunek': 'wolniej', 'slowo': 'trochę'}]], stan='dopytaj', co='o ile', przyklady=[float((t + x) * 10) for x in (5, 10, 15)])
przypadek('RZ07', 'do celu 45:00 na tym samym dystansie', [A, ['do_celu', {'cel': {'czas': T('45:00')}}]], {'tempo na cel': 270, 'różnica tempa': t - 270, 'różnica czasu': 96, 'różnica w procentach': F(9600, 2796), 'różnica na okrążeniu 400 m': (t - 270) * F(4, 10)})
tc = F(6000) * 1000 / POL
przypadek('RZ08', 'cel na innym dystansie: tylko tempo', [A, ['do_celu', {'cel': {'dystans': {'nazwa': 'półmaraton'}, 'czas': T('1:40:00')}}]], {'tempo na cel': tc, 'różnica tempa': t - tc}, brak=['różnica czasu'])
przypadek('RZ09', 'korekta czasu, potem stadion liczy od poprawionego', [A, ['popraw', {'zmiany': {'czas': T('47:40')}}], ['na_stadionie', {}]], {'czas okrążenia': F(2860, 25), 'czas całości': 2860})
przypadek('RZ10', 'po wariancie stadion liczy od wyniku, nie od wariantu', [A, ['co_gdyby', {'kierunek': 'wolniej', 'o': {'wartosc': 10}}], ['na_stadionie', {}]], {'czas okrążenia': t * F(4, 10)}, odniesienie='o1')
I = ['interwaly_plan', {'odcinki': [{'powtorzenia': 6, 'dystans': {'wartosc': 800, 'jednostka': 'm'}, 'tempo': {'zapis': '3:20', 'jednostka': 'min/km'}, 'przerwaCzas': {'sekundy': 120}}]}]
przypadek('RZ11', 'interwały: tempo odcinków na kilometr', [I, ['na_kilometr', {}]], {'tempo': 200})
przypadek('RZ12', 'interwały: czas okrążenia bez liczby okrążeń', [I, ['na_stadionie', {}]], {'czas okrążenia': 80}, brak=['liczba okrążeń'])
H = ['tempo', {'dystans': {'nazwa': 'półmaraton'}, 'czas': T('1:45:30')}]
przypadek('RZ13', 'półmaraton na stadionie', [H, ['na_stadionie', {}]], {'liczba okrążeń': POL / 400, 'czas okrążenia': F(6330) * 400 / POL})
M = ['tempo', {'dystans': {'wartosc': 5, 'jednostka': 'mi'}, 'czas': T('40:00')}]
przypadek('RZ14', 'pięć mil: tempo na kilometr', [M, ['na_kilometr', {}]], {'tempo': F(2400) * 1000 / (5 * MILA), 'tempo na milę': 480})
przypadek('RZ15', 'pięć mil na stadionie', [M, ['na_stadionie', {}]], {'liczba okrążeń': 5 * MILA / 400})
C = ['czas', {'dystans': km(5), 'tempo': {'zapis': '4:30', 'jednostka': 'min/km'}}]
przypadek('RZ16', 'czas z tempa, potem stadion', [C, ['na_stadionie', {}]], {'liczba okrążeń': F(25, 2), 'czas okrążenia': 108, 'czas całości': 1350})
przypadek('RZ17', 'okrążenie 200 m (hala)', [A, ['na_stadionie', {'okrazenie': 200}]], {'liczba okrążeń': 50, 'czas okrążenia': t / 5})
przypadek('RZ18', 'odwołanie do obliczenia, które wypadło z rejestru', [['tempo', {'dystans': km(10), 'czas': T('46:%02d' % i)}] for i in range(30, 39)] + [['na_kilometr', {'obliczenie': 'o1'}]], stan='dopytaj', co='brak obliczenia')
przypadek('RZ19', 'pusty rejestr', [['na_kilometr', {}]], stan='dopytaj', co='brak obliczenia')
przypadek('RZ20', 'korekta okresu w obliczeniu bez okresu', [A, ['popraw', {'okres': {'od': '2026-12-07', 'do': '2026-12-13'}}]], stan='dopytaj', co='brak okresu')
przypadek('RZ21', 'numer poprawionego obliczenia prowadzi do następcy', [A, ['popraw', {'zmiany': {'czas': T('47:40')}}], ['na_kilometr', {'obliczenie': 'o1'}]], {'tempo': 286}, odniesienie='o2', uwaga='poprawione')
przypadek('RZ22', '„co muszę poprawić” bez celu', [A, ['do_celu', {}]], stan='dopytaj', co='względem czego')
przypadek('RZ23', 'cel lepszy od wyniku o sekundę', [A, ['do_celu', {'cel': {'czas': T('46:35')}}]], {'różnica czasu': 1, 'różnica tempa': F(1, 10)})
przypadek('RZ24', 'wynik lepszy od celu', [A, ['do_celu', {'cel': {'czas': T('48:00')}}]], {'różnica czasu': 84, 'różnica tempa': t - 288}, kierunek='wynik jest lepszy od celu')
przypadek('RZ25', 'korekta dystansu: 10 km miało być 10 mil', [A, ['popraw', {'zmiany': {'dystans': {'wartosc': 10, 'jednostka': 'mi'}}}], ['na_kilometr', {}]], {'tempo': F(2796) * 1000 / (10 * MILA)})
przypadek('RZ26', 'dwie korekty z rzędu', [A, ['popraw', {'zmiany': {'czas': T('47:40')}}], ['popraw', {'zmiany': {'czas': T('47:04')}}], ['na_kilometr', {'obliczenie': 'o1'}]], {'tempo': F(2824, 10)}, odniesienie='o3')
przypadek('RZ27', 'wariant od wariantu jest liczony od wyniku', [A, ['co_gdyby', {'kierunek': 'wolniej', 'o': {'wartosc': 10}}], ['co_gdyby', {'kierunek': 'wolniej', 'o': {'wartosc': 10}}]], {'czas': (t + 10) * 10})
przypadek('RZ28', 'sprint 100 m w 12,5 s na kilometr', [['tempo', {'dystans': {'wartosc': 100, 'jednostka': 'm'}, 'czas': {'sekundy': 12.5}}], ['na_kilometr', {}]], {'tempo': 125})
przypadek('RZ29', 'maraton 3:30:00 na stadionie', [['tempo', {'dystans': {'nazwa': 'maraton'}, 'czas': T('3:30:00')}], ['na_stadionie', {}]], {'liczba okrążeń': F(42195, 400), 'czas okrążenia': F(12600) * 400 / 42195})
przypadek('RZ30', 'wariant procentowy szybciej o 2,5%', [A, ['co_gdyby', {'kierunek': 'szybciej', 'o': {'procent': 2.5}}]], {'tempo': t * F(975, 1000)})

# ── Profile: liczone ze zrzutu danych ──
profile = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else []
PF = []
D = datetime.date.fromisoformat
for p in profile:
    # Ten sam bieg z dwóch urządzeń: start w odstępie do 2 minut i dystans różny najwyżej o 3%. Zostaje zapis wcześniejszy.
    dzis = D(p['dzis']); kand = sorted([x for x in p['zapisy'] if x['grupa'] == 'bieg' and not x['duplikat'] and D(x['dzien']) <= dzis], key=lambda x: x['utc']); z = []
    for x in kand:
        if not any(y['dostawca'] != x['dostawca'] and abs(y['utc'] - x['utc']) <= 120000 and x['metry'] and y['metry'] and abs(y['metry'] - x['metry']) <= 0.03 * y['metry'] for y in z): z.append(x)
    pon = dzis - datetime.timedelta(days=dzis.weekday()); od, do = pon - datetime.timedelta(days=7), pon - datetime.timedelta(days=1)
    tyg = [x for x in z if od <= D(x['dzien']) <= do]
    starty = [x for x in z if x['zawody'] and x['metry'] and x['czas']]
    para = None
    if starty:
        o = starty[-1]; wcz = [x for x in starty[:-1] if abs(x['metry'] - o['metry']) <= F(2, 100) * max(x['metry'], o['metry'])]
        if wcz:
            s = wcz[-1]; para = {'roznicaCzasu': o['czas'] - s['czas'], 'roznicaTempa': float(F(o['czas'] * 1000, o['metry']) - F(s['czas'] * 1000, s['metry'])), 'dni': (D(o['dzien']) - D(s['dzien'])).days}
    minione = [j for j in p['jednostki'] if D(j['data']) <= dzis]
    PF.append({'klucz': p['klucz'], 'biegi': len(z), 'zDystansem': sum(1 for x in z if x['metry']), 'zRuchem': sum(1 for x in z if x['ruch']), 'zTetnem': sum(1 for x in z if x['tetno']), 'zPodejsciami': sum(1 for x in z if x['podejscia'] is not None),
        'duplikatyOznaczone': sum(1 for x in p['zapisy'] if x['duplikat']), 'duplikatyWykryte': len(kand) - len(z), 'dostawcy': sorted({x['dostawca'] for x in p['zapisy']}), 'reczne': sum(1 for x in z if x['zrodlo'] == 'recznie'),
        'poprzedniTydzien': {'od': od.isoformat(), 'do': do.isoformat(), 'biegi': len(tyg), 'metry': sum(x['metry'] or 0 for x in tyg), 'sekundy': sum(x['czas'] or 0 for x in tyg if x['metry'])},
        'dniOdOstatniego': (dzis - max(D(x['dzien']) for x in z)).days if z else None, 'starty': len(starty), 'paraStartow': para,
        'jednostkiMinione': len(minione), 'jednostkiTrenera': sum(1 for j in minione if j['autor'] == 'trener'), 'jednostkiWlasne': sum(1 for j in minione if j['autor'] == 'zawodnik')})
json.dump({'opis': 'Niezależne oczekiwania rozmowy wieloturowej i profili (Sports Brain II). Tolerancja 0,002 w jednostce liczby.', 'rozmowa': P, 'profile': PF}, sys.stdout, ensure_ascii=False, indent=1)
print()
