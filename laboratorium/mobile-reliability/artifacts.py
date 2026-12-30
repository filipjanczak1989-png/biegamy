"""Read-only check of already extracted CI archives. No signing or installation."""
import json, hashlib, pathlib, sys
root=pathlib.Path(sys.argv[1])
runs=[(52664390949,18204384736,18207305568),(52672790226,18209175670,18208982847),(52675377254,18209986915,18209209030)]
sha='abc101fa458b69c7560c3bf880ba22dabf406659e5a869ae48079efaae1109ba'
def read(p):return json.loads(p.read_bytes())
def save(name,obj):pathlib.Path('wyniki/'+name).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
for run,p,m in runs:
    package=root/str(p)
    digest=hashlib.sha256(next(package.glob('*.apk')).read_bytes()).hexdigest()
    desc=read(next(package.glob('*.json')))
    assert digest==sha==desc['sha256']
    assert desc['kod']==3 and desc['wersja']=='0.3-lab'
    folder=root/str(m)
    checks=read(folder/'proba.json')
    assert len(checks)==29
    save(str(run)+'.json',dict(sha256=digest,build=desc['sha'],run=run,package=p,measurement=m,
        measured=read(folder/'stan.json')['stan']['metryZmierzone'],tests=checks))
update=read(root/'18210156710/aktualizacja.json')
assert len(update)==19
save('update.json',update)
