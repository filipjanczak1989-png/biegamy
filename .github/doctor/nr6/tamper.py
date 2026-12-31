"""Mutation checks on temporary copies of actual files, independent of the UI server."""
from tempfile import TemporaryDirectory
from shutil import copytree
from validate import baseline,alerts
from after6 import statuses
from references import P,A,BASE
import json
def reject(f):
    try:f()
    except (AssertionError,ValueError,RuntimeError,FileNotFoundError):return True
    return False
def check(folder):
    assert not alerts(baseline(folder/'rc',P),P)
    assert len(statuses(folder/'ui',P))==18
def mutation(folder,i):
    target=folder/'ui/run-loss.json' if i<4 else folder/'rc/decision.json'
    if i==0:return target.unlink()
    if i==7:
        f=folder/'rc/outbound.log'
        return f.write_text(f.read_text().replace('ℹ skipped 0','ℹ skipped 1'))
    if i==8:
        f=folder/'rc/inbound.log'
        return f.write_text(f.read_text()+next(x for x in f.read_text().splitlines() if x.startswith('OBS '))+'\n')
    d=json.loads(target.read_text())
    if i==1:d['overlay']=True
    if i==2:d['sha']=BASE
    if i==3:d['id']='run-switch'
    if i==4:d['inputs'].popitem()
    if i==5:d['cases'].popitem()
    if i==6:d['product']=BASE
    target.write_text(json.dumps(d,sort_keys=True))
if __name__=='__main__':
    assert __debug__
    for i,desc in enumerate(['missing','overlay','sha','id','pin','case','product','skip','duplicate','reorder UI','reorder RC']):
        with TemporaryDirectory() as root:
            from pathlib import Path
            f=Path(root)
            copytree(A/'evidence/readyUI6',f/'ui')
            copytree(A/'evidence/replay6',f/'rc')
            mutation(f,-1 if i==9 else i)
            blocked=reject(lambda:check(f))
            print(desc,blocked)
            assert blocked==(i<9)
