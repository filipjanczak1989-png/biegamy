"""Laboratoryjny warunek otwarcia. Źródło bieżących rewizji musi być niezależne."""
import sys, tempfile, shutil, subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'mission-control-iii'))
from gate import Gate

fields=('alarm','consent','coach','plan','watch','deletions','cost')
def admit(snapshot,witness):
    return bool(witness and set(snapshot)==set(witness)==set(fields)
                and all(type(v)==int and v>=0 for v in witness.values())
                and all(type(v)==int for v in snapshot.values()) and snapshot==witness)

def turn(g):
    return ('org','f','s',g.connect('org','f','s'),'t',1)

if __name__=='__main__':
    if len(sys.argv)>1:
        g=Gate(sys.argv[1],100,100)
        t=turn(g)
        n=g.prepare(t,'chat',100,0)
        assert g.ack(t[3],t,'chat',n,1)
        assert g.receipt(n,100)
        import os,signal
        os.kill(os.getpid(),signal.SIGKILL)
    with tempfile.TemporaryDirectory() as work:
        d=Path(work)
        g=Gate(d/'live',100,100)
        g.consent('org','f',1,True)
        g.db.close()
        shutil.copyfile(d/'live',d/'old')
        assert subprocess.run([sys.executable,__file__,str(d/'live')]).returncode==-9
        shutil.copyfile(d/'live',d/'current')
        for name in ('live','current','old'):
            g=Gate(d/name,100,100)
            allowed=g.prepare(turn(g),'chat',10,3) is not None
            assert allowed==(name=='old')
            print(name,'raw permission',allowed)
            g.db.close()
        witness=dict.fromkeys(fields,2)
        assert admit(witness,witness) and not admit(witness,None)
        for k in fields:
            assert not admit({**witness,k:1},witness)
        print('PASS 7 stale revisions denied, missing witness denied')
