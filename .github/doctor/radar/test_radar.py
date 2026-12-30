import unittest, csv, tempfile
from importer import D, load, validate, unique, assets, table

class Radar(unittest.TestCase):
    def setUp(self):
        self.items=load(D/'wyniki/katalog.json')
        self.rows=unique(self.items,'id')
    def test_inventory(self):
        validate(self.rows)
        self.assertEqual(len(self.rows),53)
        self.assertEqual(sum(r['katalog']=='One + Studio' for r in self.items),34)
        self.assertEqual(sum(r['id'].startswith('lab:') for r in self.items),9)
        self.assertEqual(sum(not r['wymaga'] for r in self.items),19)
    def test_two_pushups_one_id(self):
        self.assertEqual(self.rows['Pompki']['wger_tlumaczenie_id'],[2498,2798])
        self.assertNotEqual(self.rows['Mostek biodrowy']['id'],self.rows['lab:bridge1']['id'])
    def test_mismatch(self):
        self.rows['lab:step']['wymaga']=[]
        self.rows['lab:step']['bez_sprzetu']='tak'
        with self.assertRaises(ValueError):validate(self.rows)
    def test_bad_key(self):
        with self.assertRaises(ValueError):unique(self.items*2,'id')
    def test_bad_name(self):
        self.rows['lab:band']['nazwa']='  dEsKa '
        with self.assertRaises(ValueError):validate(self.rows)
    def test_untrusted_media(self):
        self.rows['Deska']['images']=['a.jpg']
        with self.assertRaises(ValueError):validate(self.rows)
    def test_wrong_mapping(self):
        self.rows['Deska']['free_id']=['Chair_Squat']
        with self.assertRaises(ValueError):validate(self.rows)
    def test_mismatch_source(self):
        with tempfile.TemporaryDirectory() as d:
            p=type(D)(d)
            (p/next(iter(load(D/'lock.json')))).write_bytes(b'[]')
            with self.assertRaises(ValueError):assets(p,False)
    def test_csv(self):
        with (D/'wyniki/katalog.csv').open(encoding='utf-8-sig') as f:
            self.assertEqual(list(self.rows),[x['id'] for x in csv.DictReader(f,delimiter=';')])
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):table(type(D)(d)/'t.csv',[dict(id='=1+2')])
    def test_radar_blocks(self):
        with (D/'wyniki/sprzet.csv').open(encoding='utf-8-sig') as f:
            ids={r['id'] for r in csv.DictReader(f,delimiter=';')}
        self.assertTrue({'Chair_Squat','Step-up_with_Knee_Raise'}<=ids)
        self.assertFalse(ids.intersection(i for r in self.items for i in r['free_id']))
    def test_overlay(self):
        with (D/'rc143/macierz285.csv').open(encoding='utf-8-sig') as f:
            rows=list(csv.reader(f,delimiter=';'))[1:]
        self.assertEqual(len(rows),285)
        self.assertEqual(sum(r[-2]=='NOT TESTED' for r in rows),277)
        self.assertEqual([r[0] for r in rows if 'BLOCK' in r[-2]],['XIV-09'])

if __name__=='__main__':unittest.main(verbosity=2)
