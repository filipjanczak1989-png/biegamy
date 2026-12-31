from pathlib import Path
import csv
with open('families.csv') as f:
 rows=list(csv.DictReader(f))
assert len(rows)==1000
for n,r in enumerate(rows):
 i=2*(n//4)+n%2
 assert [int(r[k]) for k in ('id','step','run','plan','pain','mailMarkers','logoutStatus')]==[i,n%4,5000+i,6200+i,1,1,401]
assert Path('shared.log').read_text().splitlines()==[f"{i} [True, 'Wspólne', 0, False] [True, 0]" for i in range(12)]
assert 'pairs 250' in Path('phones.log').read_text()
for file in ['seed','phones','roles','memory']:
 assert 'fail 0' in Path(file+'.log').read_text()
print('RC31 OK')
