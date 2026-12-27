"""Move finished, old runs to a separate archive. No deletion."""

import shutil, time, sys
from watch import read, Path


def rotate(base, dest, days=14):
    if dest.is_relative_to(base) or days < 1:
        raise ValueError("Oddzielne archiwum, minimum jeden dzień")
    dest.mkdir(parents=True, exist_ok=True)
    for path in base.glob("*/run.json"):
        d = read(path)
        if (
            d.get("end")
            and time.time() - d["end"] > days * 86400
            and not (dest / path.parent.name).exists()
        ):
            shutil.move(path.parent, dest / path.parent.name)


if __name__ == "__main__":
    rotate(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
