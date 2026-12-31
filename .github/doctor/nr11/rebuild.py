"""Reproduce the XI checkpoint summary, keeping each original attempt."""
import json,shutil,tempfile
from pathlib import Path
from verdict import evaluate
E=Path(__file__).resolve().parent/'evidence'
m=json.loads((E/'first/run.json').read_text())
m['collectorBase']=m.pop('tools')
m['origin']='XI · próby cząstkowe, surowe logi first–fourth'
with tempfile.TemporaryDirectory() as t:
    p=Path(t)
    for d in ['first','second','third','fourth']:
        for f in (E/d).glob('*.log'):
            shutil.copyfile(f,p/f.name)
            k=f.stem
            if (f.with_suffix('.rc')).exists():m['runs'][k]=dict(exit=int(f.with_suffix('.rc').read_text()))
            m['runs'].setdefault(k,dict(exit=None))['path']=d+'/'+f.name
    (p/'run.json').write_text(json.dumps(m,ensure_ascii=False,indent=2))
    evaluate(p,m['sha'])
    for n in ('run.json','decision.json'):shutil.copyfile(p/n,E/n)
