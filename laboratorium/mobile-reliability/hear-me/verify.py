"""Cross-check evidence files. No device or network access."""
from pathlib import Path
import json,hashlib,os,wave
results=Path('results')
def read(stem):
    return [json.loads(x) for x in (results/(stem+'.jsonl')).read_text().splitlines()]
data=Path(os.environ['DATASET'])
rows=json.loads((data/'truth.json').read_text())
assert len(rows)==60
hashes=(results/'corpus.sha256').read_text().splitlines()
assert len(hashes)==66
for line in hashes:
    digest,name=line.split()
    assert hashlib.sha256((data/name).read_bytes()).hexdigest()==digest
for model in ['vosk','one','ks','co','para']:
    init,*runs=read(model)
    assert init['offline'] and init['model']==model and len(runs)==66
    for i,x in enumerate(runs):
        if i<60:assert all(x[k]==v for k,v in rows[i].items())
        with wave.open(str(data/(x['name']+'.wav'))) as w:
            assert x['seconds']==round(w.getnframes()/16000,4)
        assert min(x['cpu'],x['ms'],x['rss'])>0
    assert len(read(model+'-restart'))==5
    print(model,'PASS 60 + 6 + 4')
for i,row in enumerate(read('zonos')):
    assert row['text']==read('back')[i+1]['heard']
    with wave.open('clips/zonos%d.wav'%i) as w:
        assert row['seconds']==w.getnframes()/w.getframerate()
assert len(read('zonos'))==2
assert len(read('cancel'))==4 and all(x['exit']==-15 and x['output']=='' for x in read('cancel'))
first,last=read('browser')
assert not last['requests'] and len(first['requests'])==2
for row in [first,last]:
    assert not row['during'] and not row['late'] and row['fresh'] and row['cancelled']=='cancelled'
print('PASS TTS, cancel, browser')
