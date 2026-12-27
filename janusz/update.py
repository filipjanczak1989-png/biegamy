"""Offline verifier for exported lab snapshots. No installer or device access."""

import re
from watch import read, Path, sys


def verify_update(report, sha):
    if not report:
        return "NOT TESTED"
    try:
        versions = report["versions"]
        if (
            len(versions) != 3
            or len(set(versions)) != 3
            or versions[-1] != sha
            or not all(re.fullmatch("[a-f0-9]{40}", v) for v in versions)
        ):
            return "INCOMPLETE"
        devices = report["devices"]
        if len(devices) != 2 or len({d["id"] for d in devices}) != 2:
            return "INCOMPLETE"
        accounts = set()
        for device in devices:
            if len(device["snapshots"]) != 4:
                return "INCOMPLETE"
            initial = device["snapshots"][0]
            accounts.add(initial["account"])
            if not all(
                initial[k] for k in ("account", "history", "settings", "plan", "draft")
            ):
                return "INCOMPLETE"
            for i, (snapshot, version) in enumerate(
                zip(device["snapshots"], versions + [versions[1]])
            ):
                if any(
                    snapshot[k] != version
                    for k in ("client", "manifest", "assets", "cache")
                ):
                    return "BLOCK"
                if any(
                    snapshot[k] != initial[k]
                    for k in ("account", "history", "settings", "plan", "draft")
                ):
                    return "BLOCK"
                if not snapshot["relogin"] or not snapshot["singleIcon"]:
                    return "BLOCK"
                if i and not (
                    snapshot["detected"] < snapshot["confirmed"] < snapshot["installed"]
                    and snapshot["changelog"]
                ):
                    return "BLOCK"
            if not all(
                device[k] is True
                for k in ["offline", "interrupted", "resumed", "activeForm", "rollback"]
            ):
                return "INCOMPLETE"
        return "OBSERVED" if len(accounts) == 2 else "BLOCK"
    except (TypeError, KeyError, IndexError, AttributeError):
        return "INCOMPLETE"


if __name__ == "__main__":
    verdict = verify_update(read(Path(sys.argv[1])), sys.argv[2])
    print(verdict)
    sys.exit(0 if verdict == "OBSERVED" else 1)
