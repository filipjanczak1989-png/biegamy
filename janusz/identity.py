from ledger import *


def check(root, out, sha):
    verify(root, sha)
    out.mkdir(parents=True)
    data = dict(sha=sha, start=time.time(), users=[])
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        for user in ["Ania Jarzębina", "Marta Wierzba", "Igor Modrzew"]:
            p, api = account(b, url, user)
            status, row = api("udzialUlica", {"op": "id-czytaj"})
            data["users"].append(
                dict(
                    user=user,
                    status=status,
                    pair=row.get("para"),
                    joint=row.get("razem"),
                    count=len(history(api)),
                )
            )
            p.context.close()
            put(out / "identity.json", data)
        b.close()
    data["end"] = time.time()
    put(out / "identity.json", data)


if __name__ == "__main__":
    check(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
