from report import D,refs,names,score,rows
import json,wave,hashlib,os
from collections import Counter
from pathlib import Path
assert len(refs)==len({r['text'] for r in refs})==len({r['sha'] for r in refs})==216
assert sorted(Counter((r['voice'],r['condition']) for r in refs).values())==[24]*9
if 'AUDIO' in os.environ:
    for r in refs:
        f=Path(os.environ['AUDIO'])/(r['id']+'.wav')
        assert hashlib.sha256(f.read_bytes()).hexdigest()==r['sha']
        with wave.open(str(f)) as w:assert w.getnchannels()==1 and w.getframerate()==16000 and w.getsampwidth()==2
    print('PASS 216 audio checksums')
summary=json.loads((D/'scores.json').read_text())
for name in names:
    assert summary[name]==score(name)
    for result in summary[name].values():
        if 'n' in result:assert result['ok']+result['unknown']+result['wrong']==result['n']
    for orig,actual in zip(rows('ks')[1:],rows(name)[1:]):
        assert abs(actual['seconds']-orig['seconds']-(name=='pad'))<1e-6
    print('PASS',name,'216')
mem=rows('memory')
assert len(mem)==29 and all(not mem[i]['active'] and mem[i]['pssMiB']<12 for i in [0,7,14,21,28])
assert len(rows('back'))==len(rows('tts'))+len(rows('studio'))==9
assert len(rows('player'))==2 and rows('player')[1]['requests']==0
assert all(x['hit'] for x in rows('player')[1]['values'])
assert len(rows('routing'))==len(names) and not any(x['actions'] for x in rows('routing'))
print('PASS memory release, TTS, cache and routing')
