"""Run independent tests from an unmodified Git archive."""
from pathlib import Path
import tempfile,subprocess as sp,sys,shutil,re,os
here=Path(__file__).resolve().parent
sha=sys.argv[1]
assert re.fullmatch('[a-f0-9]{40}',sha)
root=here.parents[3]
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','js','wieslaw-lab'],cwd=root,stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    shutil.copy(here/'race.mjs',tmp)
    failures=[]
    for suite,cmd in [('http',['node','race.mjs']),('ui',[sys.executable,str(here/'ui.py')])]:
        path=here/'logs'/f'{sha[:8]}-{suite}.log'
        with path.open('w') as f:
            print(sha,file=f,flush=True)
            result=sp.run(cmd,cwd=tmp,stdout=f,timeout=140,env={**os.environ,'NODE_NO_WARNINGS':'1'})
        print(path.name,result.returncode,flush=True)
        if result.returncode:failures.append(suite)
    sys.exit(int(bool(failures)))
