import csv,sys,subprocess,unittest,os
from pathlib import Path
here=Path(__file__).resolve().parent
os.chdir(here)
sys.path.insert(0,str(here))
from historia import series,stamp
def calc(*args):
    out=subprocess.check_output([sys.executable,'-IB','koszt.py',*args],text=True)
    return list(csv.DictReader(out.splitlines()))
def sample(times):
    return [{'aggregated-datapoints':[dict(timestamp=stamp(t),value=t/60) for t in times]}]
class Tests(unittest.TestCase):
    def test_hist(self):
        r=series(sample(range(0,1200,60)),0,1200,60)
        self.assertEqual((r['p95'],r['max'],r['gaps']),(18,19,[]))
    def test_missing(self):
        self.assertEqual(series(sample([0,180]),0,240,60)['gaps'],[[stamp(60),stamp(180)]])
    def test_mixed(self):
        for d in (sample([0,0]),sample([1]),sample([0])*2):
            with self.assertRaises(ValueError):series(d,0,120,60)
    def test_rc(self):
        with open('koszt.csv') as f:self.assertEqual(calc(),list(csv.DictReader(f)))
        self.assertAlmostEqual(float(calc()[1]['bez_promocji_USD']),.97294)
        self.assertEqual(float(calc('--czytnik','0')[0]['czytnik_USD']),0)
    def test_credit(self):
        a=['--kredytUSD','10','--od','2027-01-01','--do']
        self.assertEqual(calc(*a,'2027-01-01'),calc())
        self.assertEqual(float(calc(*a,'2027-01-16')[1]['teraz_USD']),.48647)
        self.assertEqual(float(calc(*a,'2027-02-01')[1]['teraz_USD']),0)
if __name__=='__main__':unittest.main()
