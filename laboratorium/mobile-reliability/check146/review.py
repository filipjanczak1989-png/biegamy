"""Secondary checks on the raw evidence, independent of the Node exit codes."""
import json,re,sys
from pathlib import Path
from hashlib import sha256
d=Path(__file__).resolve().parent
sha=sys.argv[1]
assert re.fullmatch('[a-f0-9]{40}',sha)
def read(suite):
    rows=(d/'logs'/f'{sha[:8]}-{suite}.log').read_text().splitlines()
    assert rows[0]==sha
    return {r['id']:r for r in (json.loads(l[4:]) for l in rows[1:] if l.startswith('OBS '))}
raw={r['id']:r for r in map(json.loads,(d/'logs'/f'{sha[:8]}-records.log').read_text().splitlines()[1:])}
fit=read('fit')
assert set(fit)==set(raw)=={'F00','F07','F12'}
for k,r in fit.items():
    assert sha256((d.parent/'check145/fixtures'/(k+'.fit')).read_bytes()).hexdigest()==r['sha']
    assert r['http']==200 and r['saved']==[3000] and raw[k]['session']==raw[k]['last']==3000
    assert raw[k]['count']==r['samples']
assert any(x['d']==[1660,10] and not x['pause'] for x in raw['F07']['rows'])
assert any(x['t']==[360,660] and not x['pause'] for x in raw['F12']['rows'])
print(sha)
for k in ('F07','F12'):
    print(k,'total PASS, warning', 'FAIL' if fit[k]['preview']==fit['F00']['preview'] else 'REVIEW')
for k,r in read('legacy').items():
    print(k,'foreign retained',r['foreign'] in r['first'] and r['foreign'] in r['after'],'warning pre/restart/retry',r['warnings'])
print('S14 OPEN',read('sync')['S14'])
