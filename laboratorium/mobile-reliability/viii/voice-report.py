import json
from pathlib import Path
for label in ['frozen','adapted','retry','strict']:
 for f in sorted(Path('logs',label).glob('*.log')):
    lines=[json.loads(l) for l in f.read_text().splitlines() if l.startswith('{')]
    print(f,len(lines),sum(a.get('ok',False) for a in lines))
for name in ['original','stock-vi','joint-vi']:
 a=list(map(json.loads,Path('logs',name+'.jsonl').read_text().splitlines()))
 assert len(a)==18 and all('error' not in x for x in a)
 print(name)
 for x in a:
    tab=x['x'] or {}
    print(x['case'],'calls',x['calls'],'history',x['hist'],'memory',x['memory'],'next',x['next'],'tts',tab.get('spoken'),'mic',tab.get('mic'),'reservation',x['peak'],'balance',x['booked'],'peer',x['peerMic'],x['peerTTS'])
