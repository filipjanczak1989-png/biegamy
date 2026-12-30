"""Offline checks for the gate and evidence. Does not launch AFTER."""
import persistent,rc19,csv,unittest,collections,json,tempfile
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
        self.assertEqual(set(r['checks']),set(core.KEYS+extra)-set(rc19.KEYS+persistent.COLD+list(persistent.DETAIL)))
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
    def test_rc19(self):
        src=A/'xix/first'
        codes={k:int(k!='warsztat') for k in rc19.NAMES}
        r=rc19.assess(src,codes,BASE)
        self.assertEqual(r,core.read(src/'report.json'))
        self.assertEqual(len(r['gaps']),9)
        self.assertEqual(r['failed']['progi'],['próg 5603','próg 10396'])
        self.assertEqual(r['gaps']['sesje-8']['missing'],['zaw9'])
        self.assertEqual(r['coach'],[[0,0,0],[8034,8134,8134]])
        self.assertTrue(r['revoked'])
        log=(src/'lista.log').read_text()
        for bad in [log.split('ℹ tests')[0],log.replace('strony 899','strony 900'),log.replace('skipped 0','skipped 1'),log.replace('AssertionError','Error')]:
            with self.assertRaises(ValueError):rc19.parse('lista',bad,1)
    def test_extended(self):
        old=rows(A/'before/macierz.csv')[1:]
        new=rows(A/'xix/macierz.csv')[1:]
        self.assertEqual([x[:17] for x in new[:315]],[x[:17] for x in old])
        self.assertEqual(len({x[0] for x in new}),322)
        self.assertTrue(all(not r[-3] and r[-2]=='NOT TESTED' for r in new))
        self.assertTrue(all((A/'xix'/x[-1]).is_file() for x in new if x[-1]))
        self.assertEqual({x[0]:x[-4] for x in new if x[0] in rc19.KEYS},core.read(A/'xix/first/report.json')['checks'])
        self.assertTrue(all(x[-4]=='NOT TESTED' for x in new if x[0].startswith('LAB21-')))
    def test_scope(self):
        lanes=[dict(action=a,late=0,answer=None,previousTextInNext=False,calls=[{'pytanie':'Co sądzisz o jazzie?'}]) for a in sorted(persistent.ACTIONS)]
        self.assertEqual(set(persistent.evaluate(lanes).values()),{'PASS'})
        for k in range(4):
            for override in [dict(late=1,calls=[{},lanes[k]['calls'][0]]),dict(answer={'text':'Opowiadaj dalej.'}),dict(previousTextInNext=True,calls=[{'pytanie':'jazz','ostatnie':'Piorun'}])]:
                changed=lanes.copy()
                changed[k]=lanes[k]|override
                self.assertEqual(persistent.evaluate(changed)[lanes[k]['action']],'BLOCK')
        with self.assertRaises(ValueError):persistent.evaluate(lanes[:-1])
        self.assertEqual(core.read(A/'persistent/scope.json')['status'],'NOT TESTED')
        self.assertEqual(set(core.read(A/'persistent/lab22.json')['http'].values()),{'BLOCK'})
    def test_history(self):
        import shutil
        with tempfile.TemporaryDirectory() as folder:
            f=Path(folder)/'copy'
            shutil.copytree(A/'xix/first',f)
            r=core.read(f/'report.json')
            for name,index,key in [('plan-5000-0',3,'team'),('zgoda-1',-1,'denied')]:
                path=f/(name+'.json')
                rows=core.read(path)
                rows[index][key]+=1
                core.write(path,rows)
            changed=persistent.derive(f,r)
            for key in ['CONSENT-403','HISTORY-35']:self.assertEqual(changed[key],'BLOCK')
    def test_preservation(self):
        original=rows(A/'xix/macierz.csv')
        current=rows(A/'persistent/macierz.csv')
        self.assertEqual(len(current),333)
        self.assertEqual([r[:-1] for r in original],[r[:-1] for r in current[:323]])
        for old,new in zip(original[1:],current[1:323]):
            if old[-1]:self.assertTrue((A/'xix'/old[-1]).samefile(A/'persistent'/new[-1]))
        self.assertTrue(all(not r[-3] and r[-2]=='NOT TESTED' for r in current[1:]))
        self.assertEqual(set(r[0] for r in current[323:]),set(persistent.TITLES))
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
            t=b.new_page(offline=True)
            t.set_content((A/'xix/index.html').read_text())
            for status,n in [('',322),('BLOCK',15),('PASS',34),('INCOMPLETE',2),('NOT TESTED',271)]:
                t.select_option('#s',status)
                self.assertEqual(t.locator('tbody tr:visible').count(),n)
            t=b.new_page(offline=True)
            t.set_content((A/'persistent/index.html').read_text())
            for status,n in [('',332),('BLOCK',20),('PASS',38),('INCOMPLETE',2),('NOT TESTED',272)]:
                t.select_option('#s',status)
                self.assertEqual(t.locator('tbody tr:visible').count(),n)
            b.close()
if __name__=='__main__':unittest.main()
