import csv,json
from pathlib import Path
def table(path):
 with open(path) as f:return [list(map(int,r)) for r in list(csv.reader(f))[1:]]
assert table('phones.csv')==[[i%500,int(i>=500),5000+i%500,1600+i%500,6200+i%500,int(i%10==0)] for i in range(550)]
assert table('archive.csv')==[[i,6200+i,0] for i in range(50)]
assert json.loads(Path('transfer.json').read_text())==[dict(i=i,oldPlan=[],previousVisible=0,newVisible=1) for i in range(50)]
assert Path('transfer.log').read_text().count('runs: 550, plans: 450, pains: 50')==2
assert Path('offline.log').read_text().splitlines()==["old ['7.31', True]","new ['Brak', False]"]
print('RC XXX OK')
