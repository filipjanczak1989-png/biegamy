#!/usr/bin/env python3
# Niezależny wzorzec obliczeniowy zasad Fair Play.
# Powstał wyłącznie ze specyfikacji ZASADY-FAIR-PLAY.md i opisu formatu plików,
# bez wglądu w kod JavaScript. Tylko biblioteka standardowa, liczby całkowite i Fraction.
#
# Użycie: python3 -I fair-play-wzorzec.py wejscie.jsonl > wyjscie.jsonl
#         python3 -I fair-play-wzorzec.py --samokontrola
import json
import sys
from bisect import bisect_right
from datetime import datetime, timedelta, timezone
from fractions import Fraction
from zoneinfo import ZoneInfo

NIESKONCZONOSC = float("inf")
OKNO_POCZATKU_MS = 120_000
RANGA_ZRODLA = {"sprzet": 0, "gps": 1, "recznie": 2}
# Etykiety poza "5 km" nie są podane w formacie; to przyjęte nazwy.
DYSTANSE = (("5 km", Fraction(5000)), ("10 km", Fraction(10000)),
            ("półmaraton", Fraction(42195, 2)), ("maraton", Fraction(42195)))
TAK, CZEKA, NIE = "dopuszczony", "do wyjaśnienia", "nie dotyczy"
WARSZAWA = ZoneInfo("Europe/Warsaw")
EPOKA = datetime(1970, 1, 1, tzinfo=timezone.utc)
_przesuniecia = {}


def dzien_lokalny(utc_ms):
    # Zmiany czasu wypadają o pełnej godzinie UTC, więc przesunięcie jest stałe w godzinie.
    godzina = utc_ms // 3_600_000
    przesuniecie = _przesuniecia.get(godzina)
    if przesuniecie is None:
        przesuniecie = (EPOKA + timedelta(hours=int(godzina))).astimezone(WARSZAWA).utcoffset()
        _przesuniecia[godzina] = przesuniecie
    chwila = EPOKA + timedelta(milliseconds=int(utc_ms // 1)) + przesuniecie
    return chwila.date().isoformat()


def liczba(x):
    if isinstance(x, Fraction):
        return x.numerator if x.denominator == 1 else float(x)
    return x


class Stan:
    """Pomiar po zastosowaniu poprawek znanych w chwili T."""
    __slots__ = ("id", "start", "koniec", "czas", "metry", "metry_zrodla", "zrodlo",
                 "dyscyplina", "miejsce", "luki", "slad", "dzien")


def stan_pomiaru(p, T):
    if p["zapisano"] > T:
        return None
    metry, czas, wycofany = p["metry"], p["czas"], False
    for k in p.get("poprawki") or ():
        if k["zapisano"] > T:
            continue
        typ = k["typ"]
        if typ == "dystans":
            metry = k["metry"]
        elif typ == "czas":
            czas = k["czas"]
        elif typ == "wycofaj":
            wycofany = True
        elif typ == "przywroc":
            wycofany = False
        else:
            raise ValueError("nieznany typ poprawki: %r" % (typ,))
    if wycofany:
        return None
    s = Stan()
    s.id, s.start, s.czas, s.metry = p["id"], p["utc"], czas, metry
    s.koniec = s.start + czas * 1000
    s.metry_zrodla, s.zrodlo = p["metry"], p["zrodlo"]
    s.dyscyplina, s.miejsce = p["dyscyplina"], p.get("miejsce")
    s.luki, s.slad = p.get("luki") or 0, p.get("slad")
    s.dzien = dzien_lokalny(s.start)
    return s


def nakladaja(a, b):
    return (abs(a.start - b.start) <= OKNO_POCZATKU_MS
            or (a.start < b.koniec and b.start < a.koniec))


def zlacz(przedzialy):
    """Union-find po parach. przedzialy: [(start, koniec)] -> listy indeksów."""
    n = len(przedzialy)
    ojciec = list(range(n))

    def korzen(i):
        while ojciec[i] != i:
            ojciec[i] = ojciec[ojciec[i]]
            i = ojciec[i]
        return i

    kolej = sorted(range(n), key=lambda i: przedzialy[i][0])
    for x, i in enumerate(kolej):
        si, ki = przedzialy[i]
        # Od tego początku żaden późniejszy pomiar nie może się już nakładać z i.
        for y in range(x + 1, n):
            j = kolej[y]
            sj, kj = przedzialy[j]
            blisko = sj - si <= OKNO_POCZATKU_MS
            if not blisko and sj >= ki:
                break
            if blisko or si < kj:
                a, b = korzen(i), korzen(j)
                if a != b:
                    ojciec[b] = a
    grupy = {}
    for i in range(n):
        grupy.setdefault(korzen(i), []).append(i)
    return list(grupy.values())


def mediana(wartosci):
    w = sorted(wartosci)
    n = len(w)
    if n % 2:
        return Fraction(w[n // 2])
    return Fraction(w[n // 2 - 1] + w[n // 2]) / 2


def wybierz(zbior):
    if len(zbior) == 1:
        return zbior[0]
    calosc = max(s.koniec for s in zbior) - min(s.start for s in zbior)
    pokrycie = [(s.czas - s.luki) * 1000 for s in zbior]
    prog = 50 * max(pokrycie) - calosc
    kandydaci = [s for s, p in zip(zbior, pokrycie) if 50 * p >= prog]
    srodek = mediana([s.metry for s in kandydaci])
    return min(kandydaci, key=lambda s: (RANGA_ZRODLA[s.zrodlo], abs(s.metry - srodek), s.id))


def wybrane_w_wysilku(wysilek, wybory):
    reszta, wynik = list(wysilek), []
    while reszta:
        wskazane = [s for s in reszta if s.id in wybory]
        w = wybierz(wskazane or reszta)
        wynik.append(w)
        reszta = [s for s in reszta if s is not w and not nakladaja(s, w)]
    return wynik


def sprzeczny(s):
    if s.slad is None or s.miejsce in ("bieżnia", "trenażer"):
        return False
    roznica = abs(s.slad - s.metry)
    return roznica >= 300 and 4 * roznica >= max(s.slad, s.metry)


def potwierdzony(s, wysilek):
    return any(o is not s and o.zrodlo != "recznie" and nakladaja(o, s)
               and not sprzeczny(o) and 50 * abs(o.metry - s.metry) <= s.metry
               for o in wysilek)


def dopuszczenie(s, wysilek, rowery, os):
    """(rekord, klasyfikacja) według tabeli z §4. rowery: wszystkie aktywne, także niewybrane."""
    if s.dyscyplina != "bieg":
        return NIE, NIE
    rekord = klasyfikacja = TAK
    if sprzeczny(s) and not potwierdzony(s, wysilek):
        rekord = klasyfikacja = CZEKA
    if any(nakladaja(s, r) for r in rowery):
        rekord = klasyfikacja = CZEKA
    if s.metry * 10 < s.czas * 4 or s.metry * 10 > s.czas * 78:
        rekord = klasyfikacja = CZEKA
    if s.zrodlo != "recznie" and 50 * (s.metry - s.metry_zrodla) > s.metry_zrodla:
        klasyfikacja = CZEKA
    if rekord == CZEKA and s.id in os.potwierdzone:
        rekord = TAK
    if klasyfikacja == CZEKA and s.id in os.zgoda:
        klasyfikacja = TAK
    return rekord, klasyfikacja


def ocen(stany, os):
    """(liczba wysiłków, [(stan, rekord, klasyfikacja, czy w dzienniku)]).

    Dziennik i rekord biorą wybór osoby, klasyfikacja drugi wybór, bez `wybory`."""
    wpisy, wysilki, dyscypliny = [], [], {}
    for s in stany:
        dyscypliny.setdefault(s.dyscyplina, []).append(s)
    for grupa in dyscypliny.values():
        wysilki += [[grupa[i] for i in g] for g in zlacz([(s.start, s.koniec) for s in grupa])]
    rowery = dyscypliny.get("rower", ())
    for wysilek in wysilki:
        do_dziennika = {s.id for s in wybrane_w_wysilku(wysilek, os.wybory)}
        do_klasyfikacji = do_dziennika
        if any(s.id in os.wybory for s in wysilek):
            do_klasyfikacji = {s.id for s in wybrane_w_wysilku(wysilek, frozenset())}
        for s in wysilek:
            osobny = os.decyzje.get(s.id) == "osobny"
            if not (osobny or s.id in do_dziennika or s.id in do_klasyfikacji):
                continue
            rekord, klasyfikacja = dopuszczenie(s, wysilek, rowery, os)
            if s.id not in do_dziennika:
                rekord = NIE
            if s.id not in do_klasyfikacji:
                if not osobny or s.dyscyplina != "bieg":
                    klasyfikacja = NIE
                else:
                    klasyfikacja = TAK if s.id in os.zgoda else CZEKA
            wpisy.append((s, rekord, klasyfikacja, osobny or s.id in do_dziennika))
    return len(wysilki), wpisy


class Rodzina:
    """Pomiary, które mogłyby się nałożyć w jakiejkolwiek chwili, bez względu na dyscyplinę
    (rower wpływa na dopuszczenie biegu, choć tworzy osobny wysiłek).

    Ocena zmienia się tylko w chwilach zapisu, więc wystarcza jedna na przedział."""

    def __init__(self, pomiary, os):
        self.pomiary, self.os = pomiary, os
        self.progi = sorted({p["zapisano"] for p in pomiary}
                            | {k["zapisano"] for p in pomiary for k in p.get("poprawki") or ()})
        self.dni = [dzien_lokalny(p["utc"]) for p in pomiary]
        self.bufor = {}

    def ocena(self, T):
        nr = bisect_right(self.progi, T)
        o = self.bufor.get(nr)
        if o is None:
            stany = [s for s in (stan_pomiaru(p, T) for p in self.pomiary) if s is not None]
            o = self.bufor[nr] = ocen(stany, self.os)
        return o


class Osoba:
    def __init__(self, d):
        self.id = d["osoba"]
        self.pomiary = d.get("pomiary") or []
        self.wybory = set(d.get("wybory") or ())
        self.decyzje = d.get("decyzje") or {}
        self.potwierdzone = set(d.get("potwierdzone") or ())
        self.zgoda = set(d.get("zgodaOrganizatora") or ())
        self.zawody = d.get("zawody") or []
        przedzialy = []
        for p in self.pomiary:
            czasy = [p["czas"]] + [k["czas"] for k in p.get("poprawki") or () if k["typ"] == "czas"]
            przedzialy.append((p["utc"], p["utc"] + max(czasy) * 1000))
        self.rodziny = [Rodzina([self.pomiary[i] for i in g], self) for g in zlacz(przedzialy)]


def ms_dnia(dzien):
    # Uzgodnione po pierwszym porównaniu: wynik organizatora obowiązuje od 00:00 UTC swojego dnia.
    from datetime import datetime, timezone
    return int(datetime.fromisoformat(dzien).replace(tzinfo=timezone.utc).timestamp()) * 1000


def rekordy(wpisy, zawody):
    najlepsze = {}

    def zglos(nazwa, klasa, czas, dzien, ident):
        klucz, wartosc = nazwa + "|" + klasa, (czas, dzien, ident)
        if klucz not in najlepsze or wartosc < najlepsze[klucz]:
            najlepsze[klucz] = wartosc

    for s, rekord, _, _ in wpisy:
        if rekord != TAK:
            continue
        for nazwa, D in DYSTANSE:
            if s.metry >= D.numerator // D.denominator and 100 * s.metry <= 102 * D:
                zglos(nazwa, "bieżnia" if s.miejsce == "bieżnia" else "trening",
                      s.czas, s.dzien, s.id)
    for z in zawody:
        for nazwa, D in DYSTANSE:
            if z["nominalny"] == D or z["nominalny"] == D.numerator // D.denominator:
                zglos(nazwa, "zawody", z["czas"], z["dzien"], z["id"])
    return {k: {"id": v[2], "czas": liczba(v[0]), "dzien": v[1]}
            for k, v in sorted(najlepsze.items())}


def wklad(rodziny, akcja, T):
    dni, czeka = {}, 0
    for r in rodziny:
        for s, _, klasyfikacja, _ in r.ocena(T)[1]:
            if klasyfikacja == NIE or not akcja["od"] <= s.dzien <= akcja["do"]:
                continue
            if klasyfikacja == TAK:
                dni[s.dzien] = dni.get(s.dzien, 0) + s.metry
            else:
                czeka += 1
    limit = akcja.get("limitDniaM")
    return sum(m if limit is None else min(m, limit) for m in dni.values()), czeka


def ranking(wyniki):
    kolej = sorted(((o, m) for o, m in wyniki if m > 0), key=lambda x: (-x[1], x[0]))
    wynik = []
    for i, (o, m) in enumerate(kolej):
        miejsce = wynik[-1][2] if i and kolej[i - 1][1] == m else i + 1
        wynik.append([o, liczba(m), miejsce])
    return wynik


def policz_osobe(d, akcje, chwile_rekordow):
    os = Osoba(d)
    koncowe = [r.ocena(NIESKONCZONOSC) for r in os.rodziny]
    buf_rekordow = {}
    for T in chwile_rekordow:
        if T not in buf_rekordow:
            buf_rekordow[T] = rekordy([w for r in os.rodziny for w in r.ocena(T)[1]], [z for z in os.zawody if ms_dnia(z["dzien"]) <= T])
    wklady, czeka = {}, {}
    for a in akcje:
        w_akcji = [r for r in os.rodziny if any(a["od"] <= x <= a["do"] for x in r.dni)]
        pary = {T: wklad(w_akcji, a, T) for T in set(a["chwile"])}
        wklady[a["nazwa"]] = [pary[T][0] for T in a["chwile"]]
        czeka[a["nazwa"]] = [pary[T][1] for T in a["chwile"]]
    return {
        "osoba": os.id,
        "wysilki": sum(n for n, _ in koncowe),
        "dziennik": sorted(w[0].id for _, wpisy in koncowe for w in wpisy if w[3]),
        "rekordy": [buf_rekordow[T] for T in chwile_rekordow],
        "wklady": wklady,
        "czeka": czeka,
    }


def przetworz(wiersze, pisz):
    wiersze = (w for w in wiersze if w.strip())
    czytaj = lambda w: json.loads(w, parse_float=Fraction)
    naglowek = czytaj(next(wiersze))
    akcje, chwile = naglowek.get("akcje") or [], naglowek.get("chwileRekordow") or []
    wyniki = {a["nazwa"]: [[] for _ in a["chwile"]] for a in akcje}
    for w in wiersze:
        r = policz_osobe(czytaj(w), akcje, chwile)
        for nazwa, lista in r["wklady"].items():
            for i, m in enumerate(lista):
                wyniki[nazwa][i].append((r["osoba"], m))
            r["wklady"][nazwa] = [liczba(m) for m in lista]
        pisz(json.dumps(r, ensure_ascii=False, separators=(",", ":")))
    pisz(json.dumps({"rankingi": {n: [ranking(x) for x in l] for n, l in wyniki.items()}},
                    ensure_ascii=False, separators=(",", ":")))


def samokontrola():
    import random
    licznik = 0

    def rowne(opis, jest, ma_byc):
        nonlocal licznik
        licznik += 1
        if jest != ma_byc:
            raise SystemExit("BŁĄD %s: jest %r, ma być %r" % (opis, jest, ma_byc))

    def ms(tekst):
        return int(datetime.fromisoformat(tekst + "+00:00").timestamp()) * 1000

    T0 = ms("2026-06-10T10:00:00")

    def p(id, start=0, czas=1800, metry=6000, **r):
        return {"id": id, "zapisano": 1000, "utc": T0 + start, "czas": czas, "metry": metry,
                "zrodlo": "gps", "dyscyplina": "bieg", "miejsce": "teren", **r}

    def licz(pomiary, chwile=(5000,), limit=None, od="2026-06-01", do="2026-06-30", **r):
        a = {"nazwa": "A", "od": od, "do": do, "limitDniaM": limit, "chwile": list(chwile)}
        return policz_osobe({"osoba": "z", "pomiary": pomiary, **r}, [a], list(chwile))

    def stany(pomiary, **r):
        os = Osoba({"osoba": "z", "pomiary": pomiary, **r})
        return {s.id: (a, b) for x in os.rodziny for s, a, b, _ in x.ocena(NIESKONCZONOSC)[1]}

    # Nakładanie: pierwszy pomiar trwa 10 s, więc działa tylko okno początków.
    rowne("120000 ms", licz([p("a", 0, 10, 40), p("b", 120_000)])["wysilki"], 1)
    rowne("120001 ms", licz([p("a", 0, 10, 40), p("b", 120_001)])["wysilki"], 2)
    rowne("styk końca z początkiem", licz([p("a"), p("b", 1_800_000)])["wysilki"], 2)
    rowne("1 ms wspólna", licz([p("a"), p("b", 1_799_999)])["wysilki"], 1)
    r = licz([p("a"), p("b", 1_700_000), p("c", 3_400_000)])
    rowne("łańcuch: jeden wysiłek", r["wysilki"], 1)
    # Pokrycia równe, mediana równa, zostaje a; b nakłada się z a i odpada; c zostaje.
    rowne("łańcuch: a i c", r["dziennik"], ["a", "c"])

    # Ślad: 300 m i 25% większej z liczb.
    rowne("300 m i 25%", stany([p("a", 0, 400, 1200, slad=900)])["a"], (CZEKA, CZEKA))
    rowne("299 m", stany([p("a", 0, 400, 1196, slad=897)])["a"], (TAK, TAK))
    rowne("poniżej 25%", stany([p("a", 0, 400, 1201, slad=901)])["a"], (TAK, TAK))
    rowne("bieżnia bez śladu", stany([p("a", slad=0, miejsce="bieżnia")])["a"], (TAK, TAK))
    zly = p("a", metry=6000, slad=3000, zrodlo="sprzet")
    rowne("potwierdzenie 2%", stany([zly, p("b", metry=6120)])["a"], (TAK, TAK))
    rowne("brak potwierdzenia 2%+", stany([zly, p("b", metry=6121)])["a"], (CZEKA, CZEKA))
    rowne("ręczny nie potwierdza", stany([zly, p("b", zrodlo="recznie")])["a"], (CZEKA, CZEKA))
    rowne("organizator tylko klasyfikacja", stany([zly], zgodaOrganizatora=["a"])["a"], (CZEKA, TAK))
    rowne("osoba tylko rekord", stany([zly], potwierdzone=["a"])["a"], (TAK, CZEKA))

    # Tempo i dopisane metry.
    rowne("0,4 m/s", stany([p("a", 0, 1000, 400)])["a"], (TAK, TAK))
    rowne("poniżej 0,4 m/s", stany([p("a", 0, 1000, 399)])["a"], (CZEKA, CZEKA))
    rowne("7,8 m/s", stany([p("a", 0, 1000, 7800)])["a"], (TAK, TAK))
    rowne("ponad 7,8 m/s", stany([p("a", 0, 1000, 7801)])["a"], (CZEKA, CZEKA))
    dop = lambda m, **k: stany([p("a", poprawki=[{"zapisano": 2, "typ": "dystans", "metry": m}], **k)])["a"]
    rowne("korekta 2%", dop(6120), (TAK, TAK))
    rowne("korekta ponad 2%", dop(6121), (TAK, CZEKA))
    rowne("korekta ręcznego", dop(9000, zrodlo="recznie"), (TAK, TAK))
    rowne("rower", stany([p("a", dyscyplina="rower")])["a"], (NIE, NIE))

    # Rower i bieg: osobne wysiłki, bieg czeka na wyjaśnienie dyscypliny.
    rower = lambda id, start=0, **k: p(id, start, dyscyplina="rower", **k)
    r = licz([p("a"), rower("r", zrodlo="sprzet")])
    rowne("rower nie wypiera biegu", (r["wysilki"], r["dziennik"], r["wklady"]["A"], r["czeka"]["A"], r["rekordy"]),
          (2, ["a", "r"], [0], [1], [{}]))
    rowne("rower stykający się", stany([p("a"), rower("r", 1_800_000)])["a"], (TAK, TAK))
    rowne("rower 1 ms wspólna", stany([p("a"), rower("r", 1_799_999)])["a"], (CZEKA, CZEKA))
    # q wypiera r w wysiłku rowerowym, a tylko r nakłada się na bieg.
    niewybrany = stany([p("a"), rower("r", 1_700_000), rower("q", 1_810_000, zrodlo="sprzet")])
    rowne("niewybrany rower", niewybrany, {"a": (CZEKA, CZEKA), "q": (NIE, NIE)})
    w = rower("r", poprawki=[{"zapisano": 2000, "typ": "wycofaj"}, {"zapisano": 3000, "typ": "przywroc"}])
    rowne("rower wycofany i przywrócony", licz([p("a"), w], (1000, 2000, 3000))["wklady"]["A"], [0, 6000, 0])
    rowne("rower nie potwierdza śladu", stany([zly, rower("r")])["a"], (CZEKA, CZEKA))
    rowne("dyscyplina: organizator", stany([p("a"), rower("r")], zgodaOrganizatora=["a"])["a"], (CZEKA, TAK))
    rowne("dyscyplina: osoba", stany([p("a"), rower("r")], potwierdzone=["a"])["a"], (TAK, CZEKA))
    # Kilka powodów: korekta ponad 2% sama dopuszcza rekord, rower go wstrzymuje.
    rowne("korekta i rower", stany([p("a", poprawki=[{"zapisano": 2, "typ": "dystans", "metry": 6121}]),
                                    rower("r")])["a"], (CZEKA, CZEKA))

    # Wybór: całość 1800 s, 2 punkty procentowe = 36 s.
    rowne("luka 36 s", licz([p("a", zrodlo="sprzet", luki=36), p("b")])["dziennik"], ["a"])
    rowne("luka 37 s", licz([p("a", zrodlo="sprzet", luki=37), p("b")])["dziennik"], ["b"])
    rowne("mediana", licz([p("a", metry=5900), p("b", metry=6000), p("c", metry=6300)])["dziennik"], ["b"])
    rowne("parzysta mediana i id", licz([p("b"), p("a", metry=6100)])["dziennik"], ["a"])
    rowne("wybór osoby", licz([p("a", zrodlo="sprzet"), p("b", zrodlo="recznie")], wybory=["b"])["dziennik"], ["b"])

    # Osobny: drugi pomiar tego samego wysiłku.
    dwa = [p("a", zrodlo="sprzet"), p("b", metry=5000)]
    r = licz(dwa, decyzje={"b": "osobny"})
    rowne("osobny czeka", (r["dziennik"], r["wklady"]["A"], r["czeka"]["A"]), (["a", "b"], [6000], [1]))
    rowne("osobny bez rekordu", r["rekordy"], [{}])
    r = licz(dwa, decyzje={"b": "osobny"}, zgodaOrganizatora=["b"], limit=10_000)
    rowne("osobny po zgodzie, limit dnia", (r["wklady"]["A"], r["czeka"]["A"], r["rekordy"]), ([10_000], [0], [{}]))
    rowne("duplikat", licz(dwa, decyzje={"b": "duplikat"})["dziennik"], ["a"])

    # Klasyfikacja nie zależy od wyboru osoby: b pokazał więcej, ale klasyfikację liczy się z a.
    wiecej = [p("a", metry=5000, zrodlo="sprzet"), p("b", metry=5100)]
    skrot = lambda r: (r["dziennik"], [x["id"] for x in r["rekordy"][0].values()],
                       r["wklady"]["A"], r["czeka"]["A"])
    rowne("bez wyboru", skrot(licz(wiecej)), (["a"], ["a"], [5000], [0]))
    rowne("wybór b", skrot(licz(wiecej, wybory=["b"])), (["b"], ["b"], [5000], [0]))
    rowne("wybór b, a duplikat", skrot(licz(wiecej, wybory=["b"], decyzje={"a": "duplikat"})),
          (["b"], ["b"], [5000], [0]))
    rowne("wybór b, a osobny", skrot(licz(wiecej, wybory=["b"], decyzje={"a": "osobny"})),
          (["a", "b"], ["b"], [5000], [0]))
    rowne("wybór b, b osobny", skrot(licz(wiecej, wybory=["b"], decyzje={"b": "osobny"})),
          (["b"], ["b"], [5000], [1]))
    rowne("wybór b, b osobny, zgoda", skrot(licz(wiecej, wybory=["b"], decyzje={"b": "osobny"},
                                                zgodaOrganizatora=["b"])), (["b"], ["b"], [10100], [0]))
    # Do klasyfikacji idzie a ze sprzecznym śladem: czeka, choć osoba wskazała poprawny b.
    rowne("wybór nie omija wyjaśnienia", skrot(licz([p("a", metry=6000, slad=3000, zrodlo="sprzet"),
          p("b", metry=5000)], wybory=["b"])), (["b"], ["b"], [0], [1]))

    # Wycofanie i przywrócenie.
    w = p("a", poprawki=[{"zapisano": 2000, "typ": "wycofaj"}, {"zapisano": 3000, "typ": "przywroc"}])
    rowne("wycofanie i przywrócenie", licz([w], (999, 1000, 1999, 2000, 2999, 3000))["wklady"]["A"],
          [0, 6000, 6000, 0, 0, 6000])
    zrodla = [p("a", zrodlo="sprzet", poprawki=[{"zapisano": 2000, "typ": "wycofaj"}]), p("b", metry=5500)]
    rowne("po usunięciu wchodzi drugi", licz(zrodla, (1500, 2000))["wklady"]["A"], [6000, 5500])

    # Czas letni: 29.03.2026 i 25.10.2026 o 01:00 UTC.
    rowne("zima 22:59", dzien_lokalny(ms("2026-03-28T22:59:59")), "2026-03-28")
    rowne("zima 23:00", dzien_lokalny(ms("2026-03-28T23:00:00")), "2026-03-29")
    rowne("lato 21:59", dzien_lokalny(ms("2026-03-29T21:59:59")), "2026-03-29")
    rowne("lato 22:00", dzien_lokalny(ms("2026-03-29T22:00:00")), "2026-03-30")
    rowne("jesień 22:30", dzien_lokalny(ms("2026-10-25T22:30:00")), "2026-10-25")

    # Rekordy.
    klucze = lambda m: sorted(licz([p("a", czas=9000, metry=m)])["rekordy"][0])
    rowne("poniżej połówki", klucze(21096), [])
    rowne("połówka od 21097", klucze(21097), ["półmaraton|trening"])
    rowne("połówka do 21519", klucze(21519), ["półmaraton|trening"])
    rowne("ponad 102%", klucze(21520), [])
    dzien = 86_400_000
    r = licz([p("c", dzien, metry=5000), p("b", 0, metry=5100), p("a", dzien * 2, metry=5000),
              p("t", dzien * 3, metry=5000, miejsce="bieżnia", czas=1700)],
             zawody=[{"id": "w", "dzien": "2026-05-01", "nominalny": 42195, "czas": 12000}],
             chwile=(ms("2027-01-01T00:00:00"),))["rekordy"][0]
    rowne("wynik organizatora dopiero od swojego dnia", [sorted(x) for x in licz([],
          zawody=[{"id": "w", "dzien": "2026-05-01", "nominalny": 42195, "czas": 12000}],
          chwile=(ms("2026-04-30T23:59:59"), ms("2026-05-01T00:00:00")))["rekordy"]], [[], ["maraton|zawody"]])
    rowne("klasy i remis", r, {
        "5 km|trening": {"id": "b", "czas": 1800, "dzien": "2026-06-10"},
        "5 km|bieżnia": {"id": "t", "czas": 1700, "dzien": "2026-06-13"},
        "maraton|zawody": {"id": "w", "czas": 12000, "dzien": "2026-05-01"}})

    rowne("remis miejsc", ranking([("d", 5), ("b", 9), ("a", 9), ("c", 0)]),
          [["a", 9, 1], ["b", 9, 1], ["d", 5, 3]])

    # Buforowanie rodzin musi dawać to samo co dosłowne liczenie całości,
    # a union-find to samo co przejście po wszystkich parach.
    los = random.Random(7)
    for _ in range(300):
        pom = []
        for i in range(12):
            pop, z = [], los.randrange(1, 50)
            for _ in range(los.randrange(4)):
                z += los.randrange(20)
                typ = los.choice(["dystans", "czas", "wycofaj", "przywroc"])
                pop.append({"zapisano": z, "typ": typ, "metry": los.randrange(3000, 9000),
                            "czas": los.randrange(1, 4000)})
            pom.append(p("p%02d" % i, los.randrange(0, 20_000) * 1000, los.randrange(1, 4000),
                         los.randrange(3000, 9000), zapisano=los.randrange(1, 60), poprawki=pop,
                         zrodlo=los.choice(list(RANGA_ZRODLA)), slad=los.choice([None, 4000]),
                         luki=los.choice([None, 0, 50]),
                         dyscyplina=los.choice(["bieg", "bieg", "rower"])))
        os = Osoba({"osoba": "z", "pomiary": pom, "wybory": ["p03", "p07", "p08"], "decyzje": {"p05": "osobny"}})
        for T in (0, 20, 40, 60, 80, NIESKONCZONOSC):
            st = [s for s in (stan_pomiaru(x, T) for x in pom) if s]
            opis = lambda wp: sorted((s.id, s.metry, s.czas, a, b, c) for s, a, b, c in wp)
            n, wp = ocen(st, os)
            oc = [x.ocena(T) for x in os.rodziny]
            if (n, opis(wp)) != (sum(o[0] for o in oc), opis(w for o in oc for w in o[1])):
                raise SystemExit("BŁĄD: rodziny i liczenie całości różnią się")
            zostalo, ile = list(st), 0
            while zostalo:
                ile, stos = ile + 1, [zostalo.pop()]
                while stos:
                    x = stos.pop()
                    razem = [y for y in zostalo if y.dyscyplina == x.dyscyplina and nakladaja(x, y)]
                    stos += razem
                    zostalo = [y for y in zostalo if y not in razem]
            if ile != n:
                raise SystemExit("BŁĄD: union-find i wszystkie pary różnią się")
    licznik += 1
    print("samokontrola: %d sprawdzeń, wszystkie zgodne" % licznik)


def main(argv):
    if argv == ["--samokontrola"]:
        samokontrola()
        return 0
    if len(argv) != 1:
        print("Użycie: python3 -I fair-play-wzorzec.py wejscie.jsonl | --samokontrola", file=sys.stderr)
        return 2
    sys.stdout.reconfigure(encoding="utf-8")
    with open(argv[0], encoding="utf-8") as plik:
        przetworz(plik, lambda w: sys.stdout.write(w + "\n"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
