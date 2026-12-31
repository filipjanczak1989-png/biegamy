"""Small, synthetic XI integration probes. Run in a detached One worktree."""
import os,subprocess as sp,sys,tempfile,json,time
from pathlib import Path
from verdict import evaluate
RC='d22b940cba0f575e39f5580842fa62ce21ddaa62'
def git(*a):return sp.check_output(['git',*a],text=True).strip()
def main(sha,out):
    out=Path(out).resolve()
    root=Path.cwd()
    def guard():
        assert __debug__ and sha==git('rev-parse','HEAD') and len(sha)==40 and not git('status','--porcelain')
        assert sp.run(['git','symbolic-ref','-q','HEAD']).returncode==1 and not out.is_relative_to(root)
    guard()
    version=sp.check_output(['node','-v'],text=True).strip()
    assert version.startswith('v24.')
    out.mkdir()
    m=dict(sha=sha,rc39=RC,node=version,tools=git('-C',str(Path(__file__).parent),'rev-parse','HEAD'),runs={})
    env={k:v for k,v in os.environ.items() if k in ['PATH','HOME','LD_LIBRARY_PATH','LANG','BM_CHROMIUM','BM_PG_BIN']}
    env.update(SMALL='1',BM_FILM='0',TZ='Europe/Warsaw',PYTHONDONTWRITEBYTECODE='1')
    def job(name,args):
        guard()
        start=time.monotonic()
        with (out/(name+'.log')).open('xb') as f:
            code=sp.run(['node','--no-warnings',*args],env=env,stdout=f,stderr=sp.STDOUT).returncode
        m['runs'][name]=dict(exit=code,seconds=round(time.monotonic()-start,2))
        (out/'run.json').write_text(json.dumps(m,indent=2))
        print(name,code,flush=True)
    with tempfile.TemporaryDirectory() as t:
        p=Path(t)/'laboratorium/wicedyrektor/rc39'
        p.mkdir(parents=True)
        (Path(t)/'one').symlink_to(root/'one')
        for file in ('loop','team','helpers','safety','clock'):
            name=file+'.mjs'
            (p/name).write_bytes(sp.check_output(['git','show',RC+':laboratorium/wicedyrektor/rc39/'+name]))
        for file in ('loop','safety','clock'):job(file,[str(p/(file+'.mjs'))])
    for key in 'niezalezne-one kop01-kopia swiadek-planow los-medalu odznaki-okresowe heritage-akcje migracja-licznik beta-jeden-plan heritage-most ulica sprzet zasady-pomiaru korekta-importu alarm-trwaly zmiany-zrodla heritage-universe'.split():
        job(key,['--test','--test-reporter=spec','one/'+key+'.test.mjs'])
    for key in ('undo','edit','date','remove'):job(key,[Path(__file__).resolve().parents[1]/'meter5.mjs',sha,key])
    job('coverage',[Path(__file__).resolve().parents[1]/'coverage6.mjs',sha])
    job('ui',['one/convergence/proby.mjs','niezalezne'])
    guard()
    with (out/'paths.log').open('xb') as f:
        code=sp.run([sys.executable,'-B',Path(__file__).with_name('paths.py'),sha],env=env,stdout=f,stderr=sp.STDOUT).returncode
    with (out/'journal.log').open('xb') as f:
        journal=sp.run([sys.executable,'-B',Path(__file__).with_name('journal.py'),sha],env=env,stdout=f,stderr=sp.STDOUT).returncode
    guard()
    m['runs']['journal']=dict(exit=journal)
    m['runs']['paths']=dict(exit=code)
    (out/'run.json').write_text(json.dumps(m,indent=2))
    return evaluate(out,sha)
if __name__=='__main__':sys.exit(main(*sys.argv[1:]))
