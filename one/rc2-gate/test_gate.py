import json
import unittest
from odbior import GROUPS, MANUAL, REF, ZG, matrix, nomination, steps, tap, load_ok, regression, HERE

class Gate(unittest.TestCase):
    def test_scope(self):
        self.assertEqual(set(MANUAL),{f'B{i}' for i in range(1,16)})
        self.assertEqual(GROUPS['ZG7'],('zero-ghosts/utrata.mjs',18,'B4 B10'))
        for p,_,_ in GROUPS.values():
            self.assertTrue((HERE.parent/p).is_file())

    def test_old_sha(self):
        for sha in [ZG,ZG[:8],'49e5fcff864a40f5f4745a5d3f44ba10b9a6a832']:
            with self.assertRaises(ValueError):
                nomination(sha,REF)
        with self.assertRaises(ValueError):
            nomination('a'*40,'refs/heads/main')

    def test_steps(self):
        log=' 1. zaliczony    A\n 2. zaliczony    B\n'
        self.assertTrue(steps(log,2))
        for bad in [log+log,log.replace('2.','1.'),log.replace('zaliczony','częściowy'),log[:14]]:
            self.assertFalse(steps(bad,2))

    def test_tap(self):
        log='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
        self.assertTrue(tap(log,2))
        for bad in [log.replace('skipped 0','skipped 1'),log.replace('fail 0','fail 1'),'']:
            self.assertFalse(tap(bad,2))
        self.assertFalse(tap(log,3))

    def test_no_false_approval(self):
        m=matrix({'ZG7':dict(ok=False,blokady=['B4','B10'])})
        self.assertEqual([k for k,v in m.items() if v['status']=='BLOCK'],['B4','B10'])
        self.assertTrue(all(v['status']!='PASS' for v in m.values()))
        self.assertFalse(regression('KANDYDAT: komplet',HERE,ZG))
        self.assertFalse(load_ok(json.dumps({'N':100,'sesje':100}),100))

if __name__=='__main__':
    unittest.main()
