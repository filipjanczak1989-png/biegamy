"""Read only the supplied RC16 evidence, no extraction or execution."""
import sys,hashlib,zipfile,ast,re,json
from pathlib import Path
src=Path(sys.argv[1])
digest=hashlib.sha256(src.read_bytes()).hexdigest()
assert digest=='c0addaf87d9c3708eec76d6b9457e8b12165a6a7d40b18c5ce115243f3350e25'
with zipfile.ZipFile(src) as z:
    def read(name):return z.read(name).decode()
    inputs=ast.literal_eval(re.search(r'^lines=(.*)$',read('mowa.py'),re.M)[1])
    assert len(inputs)==8
    results={}
    for name in ('para','pad','tiny','tinypad','tts'):
        records=[x for x in read(name+'.log').splitlines() if 'RAM MiB' in x]
        assert len(records)==9
        times=[float(x.split()[1]) for x in records[1:]]
        results[name]=dict(load=float(records[0].split()[2]),minimum=min(times),maximum=max(times),rssMiB=max(int(x.split()[-1]) for x in records))
    assert 'phoneme_codepoints is empty' in read('tts-first.log')
    assert Path('results/assets.sha256').read_text().splitlines()[-1].split()[0] in read('models.sha256')
    print(json.dumps(dict(zipSha=digest,source='mowa.py',count=len(inputs),results=results),indent=2))
