"""Start the acceptance in the root of a clean detached product checkout."""
import subprocess as sp,sys,os,json
from pathlib import Path
from collect import main,git,A,proof
from score import publish
def first(out,sha):
    assert __debug__ and sha==git('rev-parse','HEAD') and not git('status','--porcelain')
    with (out/'first.log').open('xb') as f:
        try:rc=sp.run(['node','--no-warnings',A/'first.mjs',sha],stdout=f,stderr=sp.STDOUT,timeout=60,env=dict(PATH=os.environ['PATH'],TZ='Europe/Warsaw',BM_FILM='0')).returncode
        except sp.TimeoutExpired:rc=124
    (out/'first.json').write_text(json.dumps(dict(sha=sha,exit=rc)))
def execute(mode,sha,out):
    main(mode,sha,out)
    first(out,sha)
    assert proof(mode,sha)==json.loads((out/'run.json').read_text())['pin']
    assert not git('status','--porcelain') and sha==git('rev-parse','HEAD')
    return publish(out)
if __name__=='__main__':sys.exit(execute(*sys.argv[1:3],Path(sys.argv[3]).resolve()))
