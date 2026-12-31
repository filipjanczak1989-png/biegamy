"""Small probes from immutable source objects in a scratch directory."""
from pathlib import Path
import tempfile,subprocess as sp,sys,shutil,json
A=Path(__file__).resolve().parent
def git(*args):return sp.check_output(['git',*args])
def run(sha,out):
    assert __debug__ and git('rev-parse','HEAD').decode().strip()==sha and not git('status','--porcelain')
    out.mkdir()
    status={'product':sha,'sources':{},'exit':{}}
    with tempfile.TemporaryDirectory() as root:
        base=Path(root)
        (base/'one').symlink_to(Path.cwd()/'one')
        for i,files in enumerate(['devices','offline','roles','checks','cases edge','powrot zegarek'],29):
            src=next(l.split()[0] for l in (A/'evidence/refs').read_text().splitlines() if l.endswith('/rc'+str(i)))
            folder='laboratorium/wicedyrektor/rc'+str(i)
            status['sources'][folder]=src
            p=base/folder
            p.mkdir(parents=True)
            for name in git('ls-tree','-r','--name-only',src,'--',folder).decode().splitlines():
                if name.endswith(('.mjs','.py')):(base/name).write_bytes(git('show',src+':'+name))
            for f in files.split():
                cmd=[sys.executable,'offline.py'] if f=='offline' else ['node','--no-warnings',f+'.mjs']
                with (out/(f+'.log')).open('wb') as log:
                    try:code=sp.run(cmd,cwd=p,stdout=log,stderr=sp.STDOUT,timeout=100).returncode
                    except sp.TimeoutExpired:code=124
                status['exit'][f]=code
                print(f,code,flush=True)
                (out/'run.json').write_text(json.dumps(status,indent=2))
            for f in p.glob('*.json'):shutil.copy(f,out/f.name)
if __name__=='__main__':run(sys.argv[1],Path(sys.argv[2]))
