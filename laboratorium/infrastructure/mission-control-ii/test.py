import sys,unittest,subprocess,csv,json,tempfile
from pathlib import Path
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src))
import growth,stats
class Test(unittest.TestCase):
    def test_credit(self):
        for n in (2,10,100,500,1000,5000):
            r=growth.model(n,dict(growth.DEFAULT,credit_USD=10000,credit_days=15))
            self.assertAlmostEqual(r['with_credit_USD']*2,r['AI_USD'],5)
            self.assertGreater(r['local_GiB'],r['photos_GiB']+r['FIT_GiB'])
    def test_unit(self):
        r=growth.model(2,growth.DEFAULT)
        self.assertAlmostEqual(r['AI_USD'],.972935,5)
        self.assertEqual(r['AI_off_USD'],0)
        self.assertEqual(r['groups'],1)
    def test_quantiles(self):
        self.assertEqual(stats.metrics(list(range(1,101))),[50,95,99])
        self.assertEqual(stats.metrics([2,1]),[1,2,2])
    def test_usage(self):
        with tempfile.TemporaryDirectory() as d:
            u=Path(d)/'usage.json'
            record=dict(sessions=1,input_tokens=1000,output_tokens=100,cache_read_input_tokens=20,cache_creation_input_tokens=50)
            u.write_text(json.dumps(dict(chat=record,reader=record)))
            rows=list(csv.DictReader(subprocess.check_output([sys.executable,'-IB',str(src/'growth.py'),'--usage',str(u)],text=True).splitlines()))
            self.assertEqual(len(rows),6)
            self.assertAlmostEqual(float(rows[0]['AI_USD']),.018774,6)
    def test_split(self):
        r=growth.model(100,dict(growth.DEFAULT,local_USD_GiB=1,offsite_USD_GiB=1,traffic_USD_GiB=.1,compute_USD=10))
        self.assertAlmostEqual(r['AI_off_USD'],10+r['local_GiB']+r['offsite_GiB']+.1*r['transfer_GiB'],5)
if __name__=='__main__':unittest.main()
