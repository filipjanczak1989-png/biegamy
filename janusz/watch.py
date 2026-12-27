import os, sys, time, json, subprocess as sp, signal, hashlib
from pathlib import Path
from probe import put, HERE, verify


def read(p):
    try:
        return json.loads(p.read_text(encoding="utf8"))
    except (OSError, ValueError):
        return {}


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def inspect(out, sha):
    d = read(out / "trace.json")
    if (
        not isinstance(d, dict)
        or not d
        or d.get("sha") != sha
        or not d.get("finish")
        or not d.get("actions")
        or not d.get("render")
    ):
        return "Niepełny ślad"
    if any(
        not (out / f).is_file() or (out / f).stat().st_size < 500
        for f in ("entry.png", "after.png", "end.png")
    ):
        return "Brak PNG"
    if not any(v.stat().st_size > 1000 for v in out.glob("*.webm")):
        return "Brak filmu"
    if d.get("missing"):
        return "Brak kontrolki"
    if d["issues"]:
        return "Znalezisko"
    if d["http"] or d["errors"]:
        return "Do analizy"
    if d["task"] != "entry" and d.get("stable", d["entry"]) == d["after"]:
        return "Brak widocznej zmiany"
    return "Obserwacja wykonana"


def trial(root, out, sha, args, cmd=None, limit=300):
    out.mkdir(parents=True)
    state = dict(start=time.time(), sha=sha, args=args, status="RUNNING")
    put(out / "watch.json", state)
    try:
        with (out / "process.log").open("w") as log:
            child = sp.Popen(
                cmd or [sys.executable, HERE / "probe.py", root, out, sha, *args],
                stdout=log,
                stderr=sp.STDOUT,
                start_new_session=os.name != "nt",
            )
            while child.poll() is None:
                now = time.time()
                pulse = read(out / "pulse.json")
                state.update(watch=now, step=pulse.get("action", "Studio"))
                put(out / "watch.json", state)
                if now - state["start"] > limit or now - pulse.get("at", now) > (
                    130 if state["step"] == "Start One" else 70
                ):
                    if os.name == "nt":
                        sp.run(["taskkill", "/T", "/F", "/PID", str(child.pid)])
                    else:
                        os.killpg(child.pid, signal.SIGKILL)
                    child.wait()
                    raise TimeoutError("Brak postępu")
                time.sleep(1)
        if child.returncode:
            raise RuntimeError("Proces " + str(child.returncode))
        verify(root, sha)
        state["status"] = inspect(out, sha)
        state["files"] = {
            p.name: digest(p)
            for p in out.iterdir()
            if p.suffix in (".png", ".webm", ".json") and p.name != "watch.json"
        }
    except Exception as e:
        state.update(status="INCOMPLETE", reason=str(e))
    state["end"] = time.time()
    put(out / "watch.json", state)
    return state


if __name__ == "__main__":
    print(
        trial(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4:])["status"]
    )
