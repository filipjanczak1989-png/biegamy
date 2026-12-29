import json, tempfile, unittest
from pathlib import Path
from ocena import score
from korpus import build


class Control(unittest.TestCase):
    def test_bank(self):
        bank = build(310)
        self.assertEqual(len(bank), 200)
        self.assertEqual(len({t[1] for l in bank for t in l}), 1604)
        self.assertEqual(build(310), bank)

    def test_criteria(self):
        with tempfile.TemporaryDirectory() as h:
            path = Path(h) / "case"
            path.write_text(
                "\n".join(
                    json.dumps(
                        dict(
                            sha="test",
                            kind=k,
                            category=k,
                            i=i,
                            n=1,
                            answer=a,
                            tekst=str(i),
                        )
                    )
                    for i, (k, a) in enumerate(
                        [
                            ("kontynuacja", "Dziś w planie: Interwały 12 km"),
                            ("neutralne", "112"),
                            ("data", "W lutym"),
                            ("rekord10", "49:00"),
                            ("skipy", ""),
                        ]
                    )
                )
            )
            result = score(path)["counts"]["razem"]
            self.assertEqual(
                dict(result),
                {
                    "plan po alarmie": 1,
                    "alarm112": 1,
                    "BLOCK": 1,
                    "PASS": 1,
                    "brak treści": 1,
                },
            )


if __name__ == "__main__":
    unittest.main()
