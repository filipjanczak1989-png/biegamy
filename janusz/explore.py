from ledger import *


def discover(p, goal, proof, limit=6, adviser=None):
    """No product selectors or route hints. Never submit, publish or accept."""
    start = time.monotonic()
    trail = []
    seen = set()
    stems = [s[:5] for s in re.findall(r"\w+", goal.lower()) if len(s) > 2]
    for _ in range(limit):
        body = p.locator("body").inner_text()
        choices = []
        for role in ["button", "tab", "link", "menuitem"]:
            for item in p.get_by_role(role).all():
                if not item.is_visible() or not item.is_enabled():
                    continue
                label = item.get_attribute("aria-label") or item.inner_text()
                if (
                    not label
                    or len(label) > 100
                    or label in seen
                    or re.search(
                        "usuń|wyślij|opłać|zapisz|anuluj|publik|wylog|mikrofon|zgod|uruchom|zaproś|kup|zatwierdź",
                        label,
                        re.I,
                    )
                ):
                    continue
                score = sum(4 for word in stems if word in label.lower()) + bool(
                    re.search("menu|więcej|konto|narzędzia|ustawienia", label, re.I)
                )
                if score:
                    choices.append((score, label, item))
        if not choices:
            break
        best = max(choices, key=lambda x: x[0])
        if adviser is not None:
            order = adviser.rank(goal, [x[1] for x in choices], p.screenshot())
            if order and 0 <= order[0] < len(choices):
                best = choices[order[0]]
        _, label, item = best
        seen.add(label)
        entry = dict(label=label, at=time.monotonic() - start)
        trail.append(entry)
        try:
            item.click(timeout=5000)
            p.wait_for_timeout(500)
            p.locator("[aria-busy=true],[inert]").first.wait_for(state="detached")
            after = p.locator("body").inner_text()
            entry.update(
                change=body != after,
                match=bool(re.search(proof, after, re.I)),
                context=bool(after.strip()),
            )
            if entry["match"]:
                break
        except Exception as e:
            entry["error"] = str(e)[:160]
    return dict(
        goal=goal,
        elapsed=time.monotonic() - start,
        trail=trail,
        attempts=len(trail),
        back=0,
        dead=sum(t.get("change") == False for t in trail),
        unconfirmed=sum(not t.get("match") for t in trail),
        lost=sum(t.get("context") == False for t in trail),
        possible=bool(trail and trail[-1].get("match")),
        continueWork=bool(p.get_by_role("button").count()),
    )


def explore(root, out, sha):
    verify(root, sha)
    out.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        for i, (goal, proof) in enumerate(
            [
                ("Zapytaj Wiesława o formę", "Zapytaj\\b"),
                ("Znajdź medale", "gablota|zdobyte"),
                ("Dodaj bieg", "Dystans biegu"),
                ("Znajdź jutrzejszy trening", "Plan i wykonanie"),
            ]
        ):
            p, api = account(b, url, "Filip")
            p.get_by_role("button").first.wait_for()
            p.screenshot(path=out / f"{i}-start.png")
            result = discover(p, goal, proof)
            result.update(sha=sha, tree=p.locator("body").aria_snapshot()[:6000])
            p.screenshot(path=out / f"{i}-end.png")
            put(out / f"{i}.json", result)
            p.context.close()
        b.close()


if __name__ == "__main__":
    explore(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
