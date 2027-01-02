import unittest
from pathlib import Path
from compare import parse


class TestEvidence(unittest.TestCase):
    def test_complete(self):
        for path in ('shared.txt', 'separate.txt', 'telefon.txt'):
            with self.subTest(path=path):
                data=Path(path).read_text()
                names,rows,writes=parse(data)
                self.assertEqual(len(rows),5*len(names)+3)
                for marker in ('DONE', 'additional runs verified ', 'oom 0', 'PROFILE pin1', 'RESULT off5', 'ONE pin3', 'records=500', 'frames=3200'):
                    with self.subTest(marker=marker), self.assertRaises(ValueError):
                        parse(data.replace(marker,'',1).replace('  p95_us=', ' records=499 p95_us=').replace('  max_delay_us=', ' frames=3199 max_delay_us='))
                for marker in ('PROFILE pin4','RESULT off2','ONE pin1'):
                    duplicate=next(row for row in data.splitlines() if row.startswith(marker))
                    with self.subTest(marker=marker), self.assertRaises(ValueError):
                        parse(data+duplicate+'\n')
