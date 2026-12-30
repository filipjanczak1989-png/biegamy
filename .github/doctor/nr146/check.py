"""Offline checks for the gate and evidence. Does not launch AFTER."""
import csv,unittest,collections,json,tempfile
from pathlib import Path
from run import A,D,BASE,core,extra,qualify,suite
from matrix import build
from playwright.sync_api import sync_playwright
def rows(p):
    with p.open(encoding='utf-8-sig') as f:return list(csv.reader(f,delimiter=';'))
class Controls(unittest.TestCase):
    def test_nomination(self):
        rev='b'*40
        w=dict(stan='kandydat',sha=rev,wersja='1.4.6',integrator='Klaudiusz I')
        r=dict(schema=1,kandydat=rev,wydania=[w])
        self.assertEqual(qualify(r,rev),w)
        for changes in [dict(wersja='1.4.5'),dict(stan='roboczy'),dict(integrator='x'),dict(sha=BASE)]:
            with self.assertRaises(ValueError):qualify(dict(r,wydania=[w|changes]),rev)
        with self.assertRaises(ValueError):qualify(dict(r,kandydat=BASE),rev)
        with self.assertRaises(ValueError):qualify(dict(r,wydania=[w,w]),rev)
    def test_truncation(self):
        text=(A/'before/memory.txt').read_text()
        self.assertEqual(suite(12,text,0),'PASS')
        for s in ['skipped','todo','cancelled']:
            with self.assertRaises(ValueError):suite(12,text.replace(s+' 0',s+' 1'),0)
        with self.assertRaises(ValueError):suite(12,text.split('ℹ tests')[0],0)
        with self.assertRaises(ValueError):suite(12,text,-9)
    def test_fixture(self):
        r=core.read(A/'before/results.json')
        self.assertEqual(set(r['checks']),set(core.KEYS+extra))
        self.assertEqual(collections.Counter(r['checks'].values()),{'PASS':27,'BLOCK':5})
        self.assertEqual((r['mode'],r['product'],r['status']),('before',BASE,'BLOCK'))
        old=rows(D/'nr145/after/macierz.csv')
        current=rows(A/'before/macierz.csv')
        self.assertEqual([x[:17] for x in current[:291]],old)
        self.assertTrue(all(not r[-3] and r[-2]=='NOT TESTED' for r in current[1:]))
        self.assertEqual(len(current),316)
        self.assertEqual(len({x[0] for x in current[1:]}),315)
        self.assertTrue(all((A/'before'/x[-1]).is_file() for x in current[1:] if x[-1]))
        self.assertEqual(json.loads((A/'before/trust/summary.json').read_text())['sha'],BASE)
    def test_html(self):
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path='/usr/bin/chromium')
            t=b.new_page(offline=True)
            t.set_content((A/'before/index.html').read_text())
            for status,n in [('',315),('BLOCK',11),('PASS',34),('NOT TESTED',270)]:
                t.select_option('#s',status)
                self.assertEqual(t.locator('tbody tr:visible').count(),n)
            t.fill('#q','RC15-')
            self.assertEqual(t.locator('tbody tr:visible').count(),4)
            b.close()
if __name__=='__main__':unittest.main()
