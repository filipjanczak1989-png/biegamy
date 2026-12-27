from probe import git
from concurrent.futures import ThreadPoolExecutor
from watch import *

profiles = [
    ("Filip", "Zawodnik", "Ja"),
    ("Kasia", "Wejdź", "Wiesław"),
    ("Filip", "Trener", "entry"),
    ("Igor Modrzew", "Wejdź", "Dodaj"),
    ("Ela Kalina", "Wejdź", "Trening"),
    ("Ania Jarzębina", "Wejdź", "Społeczność"),
    ("Marta Wierzba", "Wejdź", "Ja"),
]


def first(root, out, sha, n):
    user, role, task = profiles[n]
    return trial(root, out, sha, [user, role, "120", "1366x768", "light", task])


if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        jobs = [
            pool.submit(
                first,
                Path(root),
                Path(sys.argv[1]) / Path(root).name / str(n),
                git(root, "rev-parse", "HEAD"),
                n,
            )
            for n in range(7)
            for root in sys.argv[2:]
        ]
        for j in jobs:
            print(j.result()["status"], flush=True)
