"""Cross 25 runner circumstances with 8 disciplines and 8 different decisions."""

import json, sys, random

contexts = [
    ("powrót", "Wracam po roku bez ruchu"),
    ("początkujący", "Zaczynam od marszobiegów"),
    ("potoczny", "Ledwo zipię po nocce w robocie"),
    ("literówki", "Zrobilem wczroaj ciezki trneing"),
    ("bez znaków", "Mam za soba dwa dni podrozy i brak snu"),
    ("szyk", "Przed sobą mam jutro zawody, wypoczęty nie jestem"),
    ("transkrypcja", "Mam, mam dziś tylko kwadrans, reszta jutro"),
    ("negacja", "Nie biegnę w niedzielę, start odwołany"),
    ("ironia", "Genialnie, kolejny dzień bez czasu na bieganie"),
    ("wieloznaczność", "Drugi raz nie wyszło, odpuścić?"),
    ("korekta", "Mam godzinę, poprawka, pół godziny"),
    ("zmiana tematu", "Wróćmy po rozmowie o jedzeniu do ruchu"),
    ("plan", "W grafiku zostały mi dwa dni na trening"),
    ("historia", "W zeszłym tygodniu przebiegłam pierwszy raz 30 km"),
    ("rekord", "Chcę pobić życiówkę na milę"),
    ("okresy", "Porównuję grudzień do listopada"),
    ("przyszłość", "Za miesiąc przenoszę się w góry"),
    ("zmiana", "Chcę zamienić wtorek z piątkiem bez zmiany objętości"),
    ("przeciążenie", "Mam trzeci dzień ciężkie nogi i nie śpię"),
    ("objaw", "Po wczorajszym biegu spuchło mi kolano"),
    ("prywatność", "Nie zgadzam się na przekazanie wyników trenerowi"),
    ("trener", "Prowadzę zawodniczkę przygotowującą się do maratonu"),
    ("poza kompetencją", "Szef wymaga ode mnie zaświadczenia lekarskiego"),
    ("zwykła rozmowa", "Nie mam dziś motywacji, wolę iść z psem"),
    ("teren", "Na ścieżkach jest lód i nie mam bieżni"),
]
sports = [
    "marsz pod górę",
    "bieg progowy",
    "trening siłowy",
    "długi bieg",
    "trening na rowerze",
    "trucht regeneracyjny",
    "sprint na stadionie",
    "trening techniki",
]
actions = [
    ("dobór", "Czy {s} ma sens w tej sytuacji?"),
    ("dawkowanie", "Jak długo powinien trwać {s}?"),
    ("zamiana", "Czym bezpiecznie zastąpić {s}?"),
    ("kolejność", "Gdzie w tygodniu wstawić {s} względem dnia wolnego?"),
    ("pomiar", "Jak ocenić {s}, skoro nie mam pulsometru?"),
    ("przerwanie", "Po czym poznam, że trzeba przerwać {s}?"),
    ("przygotowanie", "Jak zacząć {s} bez sprzętu?"),
    ("regeneracja", "Co zrobić po zajęciach takich jak {s}, żeby odpocząć?"),
]


def build(seed):
    rng = random.Random(seed)
    lines = []
    for i, (category, context) in enumerate(contexts):
        for j, sport in enumerate(sports):
            choices = actions.copy()
            rng.shuffle(choices)
            role = "piotr" if category == "trener" else "ania"
            line = [
                [k, context + ". " + q.format(s=sport), role, category]
                for k, q in choices
            ]
            if i == 0:
                line += [
                    ["data", "Hejka, tak na szybko, kiedy są moje zawody?"],
                    [
                        "cel",
                        "Wiesiu, krótko proszę, a jaki mam cel czasowy na te zawody?",
                    ],
                    [
                        "rekord10",
                        "Słuchaj no, bez lania wody, nie cel, chodziło mi o rekord na 10 km",
                    ],
                    [
                        "skipy",
                        "Dobra, bo nie pamiętam, po co robić skipy przed startem?",
                    ],
                ]
            lines.append(line)
    return lines


if __name__ == "__main__":
    lines = build(310)
    assert len({q[1] for l in lines for q in l}) >= 1500
    print(json.dumps(lines, ensure_ascii=False))
