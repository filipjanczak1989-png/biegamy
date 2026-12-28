from unittest import TestCase
from tempfile import TemporaryDirectory
from assurance import *
from checks import violations
from runner import complete_suite


class ContractII(TestCase):
    def test_blank(self):
        for d in [{}, {"render": []}, {"ok": True}]:
            with self.assertRaises((ValueError, IndexError)):
                violations(d)

    def test_draft(self):
        d = dict(
            start=1,
            end=2,
            offline="a",
            before="b",
            reopened="c",
            after="Szkic został usunięty",
            saved=0,
        )
        self.assertEqual(draft_issue(d)[0][0], "P1")
        d["after"] = "Nieprawda, że Szkic został usunięty"
        self.assertEqual(draft_issue(d)[0][0], "review")
        d["after"] = ""
        with self.assertRaises(ValueError):
            draft_issue(d)

    def test_logs(self):
        with TemporaryDirectory() as d:
            p = Path(d) / "output"
            for s in [
                "",
                "pass 19",
                "ℹ pass 1",
                "ℹ pass 1\nℹ tests 2\nℹ skipped 1\nℹ fail 0\nℹ todo 0\nℹ cancelled 0",
            ]:
                p.write_text(s, encoding="utf8")
                self.assertFalse(complete_suite(p))
            p.write_text("", encoding="utf8")
            with self.assertRaises(ValueError):
                dialogs(p, "a" * 40)

    def test_status_only(self):
        with TemporaryDirectory() as d:
            for k in ["clean", "dead", "blank", "switch", "draft"]:
                (Path(d) / (k + ".json")).write_text(
                    json.dumps(
                        dict(sha="a" * 40, status="PASS" if k == "clean" else "FAIL")
                    )
                )
            with self.assertRaises((ValueError, KeyError)):
                validate("ui_lab", Path(d), "a" * 40)
