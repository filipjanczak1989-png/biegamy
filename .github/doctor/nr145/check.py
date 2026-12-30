"""Offline self-test, no product imports. Run after the BEFORE snapshot."""
from doctor import *
from collections import Counter
import unittest
class Verify(unittest.TestCase):
    def test_nomination(self):
        # Fictional record exercises only the validator, never starts a product.
        rev='a'*40
        w=dict(stan='kandydat',sha=rev,wersja='1.4.5',integrator='Klaudiusz I')
        r=dict(schema=1,kandydat=rev,wydania=[w])
        self.assertEqual(qualify(r,rev),w)
        for changes in [dict(wersja='1.4.4'),dict(stan='roboczy'),dict(integrator='x'),dict(sha=BASE)]:
            with self.assertRaises(ValueError):qualify(dict(r,wydania=[w|changes]),rev)
        with self.assertRaises(ValueError):qualify(dict(r,kandydat=BASE),rev)
        with self.assertRaises(ValueError):qualify(dict(r,wydania=[w,w]),rev)
    def test_fail_closed(self):
        for name,names in [('sport',SPORT),('alarm',ALARM)]:
            log=(A/'before'/(name+'.txt')).read_text()
            self.assertIn('BLOCK',parse(log,names,1).values())
            for text,code in [(log,0),(log,-9),(log.split('ℹ tests')[0],1),(log.replace('skipped 0','skipped 1'),1),(log.replace('cancelled 0','cancelled 1'),1)]:
                with self.assertRaises(ValueError):parse(text,names,code)
    def test_matrix(self):
        def rows(p):
            with p.open(encoding='utf-8-sig') as f:return list(csv.reader(f,delimiter=';'))
        m=rows(A/'before/macierz.csv')
        self.assertEqual([x[:10] for x in m],rows(D/'xvii/macierz.csv'))
        self.assertEqual(len(m)-1,290)
        self.assertTrue(all(not r[12] and r[13]=='NOT TESTED' for r in m[1:]))
        self.assertTrue(all((A/'before'/r[-1]).is_file() for r in m[1:] if r[-1]))
        print('mapped',Counter(r[10] for r in m[1:]))
    def test_baseline(self):
        d=read(A/'before/results.json')
        self.assertEqual(d['mode'],'before')
        self.assertEqual(d['product'],BASE)
        self.assertEqual(set(d['checks']),set(KEYS))
        self.assertEqual(set(d['checks'].values()),{'PASS','BLOCK'})
        self.assertEqual(d['status'],'BLOCK')
        print(Counter(d['checks'].values()))
if __name__=='__main__':unittest.main()
