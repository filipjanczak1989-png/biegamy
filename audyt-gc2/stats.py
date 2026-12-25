import json,statistics as st,itertools,collections
from pathlib import Path
base=Path(__file__).parent
for n in ['world','jazda','solo']:
 f=base/'logs'/n
 if not f.exists():continue
 s=f.read_text()
 a=[json.loads(l) for l in s.splitlines() if l.startswith('{"frames":')]
 if not a:continue
 fps=[int(r['fps'].split()[0]) for r in a if r['fps']]
 d=sum([r['frames'] for r in a],[])
 m=[round(r['heap']/2**20,2) for r in a]
 print(n,'sekundy',a[-1]['t'],'m',a[-1]['m'],'trasy',[k for k,g in itertools.groupby(r['id'] for r in a)],'pauzy',collections.Counter(r['pause'] for r in a),'wznowienia',s.count('\nresume'))
 print('odczyty',len(a),'fps',len(fps),min(fps),st.median(fps),max(fps),'<30',sum(i<30 for i in fps),'rAF',len(d),'mediana p95 max >500',st.median(d),st.quantiles(d,n=100)[94],max(d),sum(i>500 for i in d),'JS',min(m),max(m),m[-1], '1% low',1000/st.mean(sorted(d,reverse=True)[:max(1,len(d)//100)]))
