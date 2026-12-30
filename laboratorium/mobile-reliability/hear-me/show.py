import json
for x in json.load(open('results/scores.json')):
 print(x['model'],x['all'],[x[k]['wer'] for k in ['normal','fast','noise']])
 print([x[k] for k in 'bytes init p50 p95 rssMiB cpuSec cpuPercent rtf audio restart'.split()],x['probes'])
