from ledger import *


def pair(root, out, sha):
    verify(root, sha)
    out.mkdir(parents=True)
    d = dict(
        sha=sha,
        start=time.time(),
        environment="Chromium • emulacja • SW wyłączony",
        updates="NIE ZWERYFIKOWANO",
        sessions=[],
    )
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        for i in range(2):
            sessions = {n: account(b, url, n, True) for n in ("Filip", "Kasia")}
            result = {}
            d["sessions"].append(result)
            for name, (p, api) in sessions.items():
                status, profile = api("udzialUlica", {"op": "id-czytaj"})
                if status == 200 and i == 0:
                    result[name + "Consent"] = api(
                        "udzialUlica",
                        {"op": "id-razem", "wersja": profile["wersja"], "tak": True},
                    )[0]
                entries = history(api)
                result[name] = dict(
                    alias=profile.get("profil", {}).get("alias"),
                    status=status,
                    count=len(entries),
                    meters=sum(x.get("metry") or 0 for x in entries),
                    joint=profile.get("razem"),
                )
                p.screenshot(path=out / f"{name}-{i}.png")
                put(out / "phones.json", d)
            f, ka = sessions.values()
            if i == 0:
                p, api = f
                p.context.set_offline(True)
                try:
                    api("treningi", {})
                    d["offline"] = False
                except Exception as e:
                    d["offline"] = "Failed to fetch" in str(e)
                d["KasiaOnline"] = len(history(ka[1]))
                p.context.set_offline(False)
                d["reconnected"] = len(history(api))
                d["joint"] = api("udzialUlica", {"op": "id-czytaj"})[1].get("razem")
            for p, _ in sessions.values():
                p.context.close()
        b.close()
    a, c = d["sessions"]
    d["same"] = all(
        a[n]["alias"] == c[n]["alias"] == n
        and a[n]["count"] == c[n]["count"]
        and a[n]["meters"] == c[n]["meters"]
        for n in ("Filip", "Kasia")
    )
    d["end"] = time.time()
    put(out / "phones.json", d)


if __name__ == "__main__":
    pair(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
