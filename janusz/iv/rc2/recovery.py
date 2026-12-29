import json,csv,sys
from pathlib import Path
out=Path(sys.argv[1])
data=list(map(json.loads,(out/'native.jsonl').read_text().splitlines()))
states=[]
with (out/'recovery.csv').open('w') as f:
 w=csv.writer(f)
 w.writerow(['cycle','delay','hidden_away','first_empty_ms','last_empty_ms','first_content_ms','length','result'])
 for i in range(5):
  events=[e for e in data if e.get('cycle')==i]
  away=next(e for e in events if e['event']=='away')
  samples=[e['value'] for e in events if e['event'] in ('back','capture','sample')]
  start=samples[0][0]
  empty=[t-start for t,h,v,n,c in samples if not h and not v and not n]
  content=[t-start for t,h,v,n,c in samples if not h and v and n]
  state='INCOMPLETE' if not away['value'][1] or samples[0][1] else 'BLOCK' if not content or (empty and max(empty)>=100) else 'PASS'
  if away['delay'] and not (any(e['event']=='release' for e in events) and any(e['event']=='pause' and e.get('op')=='kontekst' and away['ms']<=e['ms']<=events[-1]['ms'] for e in data)):state='INCOMPLETE'
  if not (out/(str(i)+'.jpg')).exists():state='INCOMPLETE'
  states.append(state)
  w.writerow([i,away['delay'],away['value'][1],min(empty,default=None),max(empty,default=None),min(content,default=None),samples[-1][3],state])
print(states)
sys.exit(2 if 'INCOMPLETE' in states else int('BLOCK' in states))
