import unittest, tempfile
from pathlib import Path
from gate import gate, CORE
from watch import put, digest
from update import verify_update
from copy import deepcopy


class Contract(unittest.TestCase):
    def test_devices(self):
        versions = [x * 40 for x in "abc"]

        def device(account):
            return dict(
                id=account,
                offline=True,
                interrupted=True,
                resumed=True,
                activeForm=True,
                rollback=True,
                snapshots=[
                    dict(
                        account=account,
                        history=[account],
                        settings="pl",
                        draft="7.31",
                        plan="bieg",
                        client=s,
                        manifest=s,
                        cache=s,
                        assets=s,
                        relogin=True,
                        singleIcon=True,
                        detected=1,
                        confirmed=2,
                        installed=3,
                        changelog="zmiany",
                    )
                    for s in versions + [versions[1]]
                ],
            )

        sample = dict(versions=versions, devices=[device("A"), device("B")])
        check = lambda d: verify_update(d, versions[-1])
        self.assertEqual(check(sample), "OBSERVED")
        self.assertEqual(check({}), "NOT TESTED")
        for key, bad in [
            ("settings", ""),
            ("account", "B"),
            ("history", []),
            ("client", versions[0]),
            ("confirmed", 4),
            ("draft", None),
            ("cache", "old"),
            ("singleIcon", False),
        ]:
            altered = deepcopy(sample)
            altered["devices"][0]["snapshots"][2][key] = bad
            self.assertEqual(check(altered), "BLOCK", key)

    def test_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            f = root / "evidence"
            f.write_text("fixture")
            sha = "a" * 40
            self.assertEqual(gate(root, sha), "NOT TESTED")
            rows = [
                dict(
                    scope=s,
                    sha=sha,
                    procedure=CORE[s],
                    environment="fixture",
                    actions=1,
                    start=20,
                    end=30,
                    files={"evidence": digest(f)},
                    open=[],
                    status="PASS",
                )
                for s in CORE
            ]

            def review():
                put(root / "qualification.json", dict(sha=sha, rows=rows))
                return gate(root, sha, 40)

            self.assertEqual(review(), "PASS")
            self.assertEqual(gate(root, "b" * 40, 40), "INCOMPLETE")
            self.assertEqual(gate(root, sha, 100000), "STALE")
            rows[1]["open"] = ["P2"]
            self.assertEqual(review(), "APPROVE WITH CONDITIONS")
            rows[2]["open"] = ["P0"]
            self.assertEqual(review(), "BLOCK")
            rows[2]["open"] = []
            f.write_text("changed")
            self.assertEqual(review(), "INCOMPLETE")


if __name__ == "__main__":
    unittest.main()
