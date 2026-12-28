"""Assertions for normalized observations. Absence of telemetry is never success."""


def violations(d):
    flags = set()

    def require(k, condition):
        if not condition:
            flags.add(k)

    if "rounds" in d:
        a, b = d["rounds"]
        for who in ("Filip", "Kasia"):
            for r in (a, b):
                u = r[who]
                require("identity", u["identity"] == 200)
                require("alias", u["alias"] == who)
                require("distance", u["twenties"] == 1)
            require("history", a[who]["count"] == b[who]["count"])
            require("street", a[who]["street"] == b[who]["street"])
            require(
                "joint",
                sorted(b[who]["joint"] or []) == [["Filip", 20000], ["Kasia", 20000]],
            )
        require("consent", not a["Filip"]["joint"])
        require("save", a["ack"] == [200] and a["beforeRetry"] == 1)
        require("retry", a["afterRetry"] == 1)
        require("restart", b["Igor Modrzew"]["ten"] == a["Igor Modrzew"]["ten"] + 1)
    if "render" in d:
        frames = d["render"]
        require(
            "flash",
            not (
                any(
                    "MÓJ TYDZIEŃ" in f["text"]
                    and not f["day"]
                    and f["source"] == "paint"
                    for f in frames
                )
                and frames[-1]["day"]
            ),
        )
    if "upgrade" in d:
        u = d["upgrade"]
        for k in (
            "history",
            "settings",
            "account",
            "notes",
            "plan",
            "consents",
            "drafts",
            "medals",
        ):
            require("upgrade." + k, u["before"][k] == u["after"][k])
        for k in ("manifest", "client", "assets", "cache"):
            require(k, u[k] == u["target"])
        require("rollback", u["restored"] == u["origin"])
        require("approval", u["approvedAt"] < u["installedAt"])
    if "voice" in d:
        v = d["voice"]
        require("mic", v["track"] == "live" and v["samples"] > 0)
        require("asr", v["transcript"] == v["phrase"])
        require("tts", v["pcm"] > 0)
        require("release", v["tracksAfter"] == 0)
    if "ui" in d:
        u = d["ui"]
        require("click", u["before"] != u["after"])
        require("visible", u["width"] > 0 and u["height"] > 0)
        require("covered", u["hit"] == u["button"])
        require("loading", u["readyMs"] <= 15000)
        require("overflow", u["scrollWidth"] <= u["viewport"])
        require("session", u["logoutAt"] >= u["end"])
        require("blank", bool(u["after"].strip()))
        require("contrast", u["contrast"] >= 4.5)
    for k, target in dict(
        lap=400,
        stops=1,
        meters=26090,
        coach="Wiesław",
        reps=4,
        zoomOverflow=0,
        duplicates=0,
        privateReads=0,
        wrongDays=0,
        unapproved=0,
        foreign=0,
    ).items():
        if k in d:
            require(k, d[k] == target)
    if "banner" in d:
        require("falseSuccess", not d["banner"] or d["persisted"] == 1)
    if not set(d).intersection(
        "rounds render upgrade voice ui lap stops meters coach reps zoomOverflow duplicates privateReads wrongDays unapproved foreign banner".split()
    ) or ("render" in d and not d["render"]):
        raise ValueError("Brak obserwacji")
    return flags
