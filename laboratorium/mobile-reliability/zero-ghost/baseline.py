"""Reproduce the two-revision Alive III baseline without touching the previous report."""
from pathlib import Path
import tempfile,subprocess as sp,sys
here=Path(__file__).resolve().parent
repo=here.parents[2]
engine='5a907db40aaf6aa55e4ce9df214033a46cc40292'
front='04dd0d0da9e1b816de9efa429c4b6c8e04c95b7b'
def git(*args):
    return sp.check_output(['git',*args],cwd=repo,text=True).strip()
with tempfile.TemporaryDirectory() as tmp:
    base=Path(tmp)
    core=base/'core'
    for sha in [engine,front]:
        assert git('rev-parse',sha+'^{commit}')==sha
    git('worktree','add','--detach',str(core),engine)
    try:
        path='laboratorium/bring-to-life'
        with sp.Popen(['git','archive',front,path+'/aliveIII',path+'/index.html'],cwd=repo,stdout=sp.PIPE) as archive:
            sp.run(['tar','xf','-'],cwd=base,stdin=archive.stdout,check=True)
            assert archive.wait()==0
        sp.run(['node',base/path/'aliveIII/build.mjs',core,base/'bundle'],check=True)
        sys.exit(sp.run([sys.executable,here/'alive.py',base/'bundle',*sys.argv[1:]]).returncode)
    finally:
        git('worktree','remove',str(core))
