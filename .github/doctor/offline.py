"""Obserwator istniejącej próby. Uruchamiaj przez one/convergence/siec.mjs."""
from pathlib import Path
import runpy
import sys

target = Path("one/hosting/proba-offline.py").resolve()
line = next(i for i, s in enumerate(target.read_text(encoding="utf-8").splitlines(), 1)
            if "One nie wróciło samo po przerwie " in s)


def observe(frame, event, arg):
    if event == "call":
        return observe if frame.f_code.co_filename == str(target) and frame.f_code.co_name == "<module>" else None
    if frame.f_lineno == line - 3 and event == "line":
        frame.f_globals["p"].evaluate("""() => {
          window.rdEvents = []
          for (const t of ['one-wygasla','one-przerwa'])
            addEventListener(t, () => window.rdEvents.push(t))
        }""")
    if frame.f_lineno == line and event == "exception" and arg[0] is AssertionError:
        try:
            print("RD", frame.f_globals["p"].evaluate("""() => ({
              old:!!window.dawna, hidden:document.hidden, events:window.rdEvents,
              offline:!!document.querySelector('[data-bez-sieci]'),
              editing:!!document.querySelector('[data-bez-sieci] details[open]'),
              alpha:!!document.querySelector('meta[name="one-alpha"]')
            })"""), flush=True)
        except Exception:
            print("RD brak pomiaru", flush=True)
    return observe


sys.settrace(observe)
try:
    runpy.run_path(str(target), run_name="__main__")
finally:
    sys.settrace(None)
