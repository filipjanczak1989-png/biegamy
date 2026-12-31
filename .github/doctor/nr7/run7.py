"""One-shot execution. Run in a clean product worktree. No branch updates or polling."""
from pathlib import Path
import subprocess as sp,json,sys,os
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr6'))
from after6 import qualify,clean,git,iv
from references import BASE
from oracle import S
def main(mode,sha,out,versions):
    if not __debug__ or os.getenv('NR5_OVERLAY'):raise ValueError('overlay or -O')
    clean(sha)
    tool=git('rev-parse','HEAD',cwd=A)
    assert not git('status','--porcelain',cwd=A)
    assert not out.exists() and len(versions)==11
    for p in (A,'.',*versions):
        assert not out.is_relative_to(Path(git('rev-parse','--show-toplevel',cwd=p)))
    def proof():
        clean(sha)
        if mode=='after':
            record=qualify(sha)
            assert sha==git('ls-remote','--exit-code','origin','refs/heads/wydanie/one-1.4.6').split()[0]
            return record
        assert mode=='working' and sha==S
        return {'scope':'WORKING ONLY'}
    record=proof()
    out.mkdir()
    state=dict(product=sha,tool=tool,proof=record,exit={})
    os.environ.update(BM_FILM='0',NR5_DETAILS='1',NO_COLOR='1',PYTHONDONTWRITEBYTECODE='1',TZ='Europe/Warsaw')
    def job(key,args,limit=300):
        clean(sha)
        with (out/(key+'.log')).open('wb') as f:
            try:rc=sp.run(args,stdout=f,stderr=sp.STDOUT,timeout=limit).returncode
            except sp.TimeoutExpired:rc=124
        state['exit'][key]=rc
        (out/'run7.json').write_text(json.dumps(state,indent=2))
    py=[sys.executable,'-B']
    node=['node','--no-warnings']
    if mode=='working':
        pinned=Path(os.environ['NR6_PINNED']).resolve()
        job('working',py+[A/'working.py',pinned, out/'working',*versions],3600)
    else:job('official',py+[A.parent/'nr6/after6.py',sha,out/'working',*versions],3600)
    job('probes',py+[A/'rc.py',sha,out/'rc'])
    job('transfer',py+[A/'transfer.py',sha])
    job('recipient',py+[A/'recipient.py',sha])
    job('three',py+[A/'three.py',sha,out/'three'])
    job('cold',node+[A.parent/'nr146/cold.mjs',sha])
    job('contract',node+['--test','one/alarm-trwaly.test.mjs','one/plan-na-zegarek.test.mjs'])
    job('intervals',node+['--test','one/convergence-intervals.test.mjs'])
    for i in range(1,4):job('restart-'+str(i),node+[A/'coherence.mjs',sha])
    job('restore',node+[A/'restore.mjs',sha,*versions])
    job('inplace',node+[A/'inplace.mjs',sha,versions[-1]])
    job('copy2',node+[A/'cold-copy.mjs',sha])
    assert record==proof() and tool==git('rev-parse','HEAD',cwd=A)
    job('review',py+[A/'matrix.py',out,sha])
    return state['exit']['review'] or (2 if any(state['exit'].values()) else 0)
if __name__=='__main__':sys.exit(main(sys.argv[1],sys.argv[2],Path(sys.argv[3]).resolve(),sys.argv[4:]))
