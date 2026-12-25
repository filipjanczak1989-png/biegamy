from pathlib import Path
import json
d=Path(__file__).parent/'logs'
def read(f):
 return [json.loads(l) for l in (d/f).read_text().splitlines() if l.startswith('[')]
a,b=read('egzamin-old'),read('egzamin2')
assert len(a)==len(b)==150
for x,y in zip(a,b):
 assert x[:3]==y[:3]
 if x[3]!=y[3]:print(x[0],x[2],x[3][:45].replace('\n',' '),'→',y[3][:45].replace('\n',' '))
