"""One-shot gate on a clean, detached One checkout. No product writes."""
import os,subprocess as sp,sys,time,json
from pathlib import Path
A=Path(__file__).resolve().parent
D=A.parent
sys.path.insert(0,str(D/'nr9'))
from collect import proof,git
from inventory import BROWSER
def main(sha,out):
    if not __debug__:raise SystemExit('Zakaz -O')
    out=Path(out).resolve()
    assert git('rev-parse','HEAD',cwd=os.environ['NR10_140'])=='67ac501016b0b6adc14a75a888d15707eaa6a471'
    assert git('rev-parse','HEAD',cwd=os.environ['NR10_145'])=='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
    versions=os.environ['NR10_PREVIOUS'].split(os.pathsep)
    assert [git('rev-parse','HEAD',cwd=v) for v in versions]==(D/'nr8/versions.txt').read_text().splitlines()
    tool=git('rev-parse','HEAD',cwd=A)
    def guard():
        for path,commit in [('.',sha),(A,tool)]:
            assert git('rev-parse','HEAD',cwd=path)==commit and not git('status','--porcelain',cwd=path)
            assert not out.is_relative_to(Path(git('rev-parse','--show-toplevel',cwd=path)))
        assert sp.run(['git','symbolic-ref','-q','HEAD']).returncode==1
    guard()
    version=sp.check_output(['node','-v'],text=True).strip()
    assert version.startswith('v24.')
    pin=proof('after',sha)
    out.mkdir()
    meta=dict(product=sha,tool=tool,version=version,pin=pin,jobs={},finished=False)
    env={k:v for k,v in os.environ.items() if k in ['HOME','PATH','LD_LIBRARY_PATH','LANG','BM_CHROMIUM','BM_PG_BIN','TMPDIR']}
    env.update(DOCTOR_SHA=sha,NO_COLOR='1',BM_FILM='0',PYTHONDONTWRITEBYTECODE='1',TZ='Europe/Warsaw')
    def save():(out/'run.json').write_text(json.dumps(meta,indent=2))
    def job(name,args):
        guard()
        start=time.monotonic()
        with (out/(name+'.log')).open('xb') as f:
            code=sp.run(args,env=env,stdout=f,stderr=sp.STDOUT).returncode
        meta['jobs'][name]=dict(exit=code,seconds=round(time.monotonic()-start,2))
        (out/(name+'.rc')).write_text(str(code))
        save()
    save()
    py=[sys.executable,'-B']
    node=['node','--no-warnings']
    job('ix',py+[D/'nr9/run.py','after',sha,out/'ix'])
    for k,files in [('node',Path('one').glob('*.test.mjs')),('sub',(f for f in Path('one').rglob('*.test.mjs') if f.parent!=Path('one')))]:
        job(k,node+['--test','--test-reporter=spec','--test-concurrency='+('3' if k=='node' else '1'),*sorted(files)])
    job('micro',py+[D/'nr6/micro.py',sha,out/'micro'])
    job('integrity',node+[D/'nr5/integrity.mjs',sha])
    job('midnight',py+[D/'nr5/midnight.py',sha])
    job('rc',py+[D/'nr7/rc.py',sha,out/'rc'])
    job('three',py+[D/'nr7/three.py',sha,out/'three'])
    job('recipient',py+[D/'nr7/recipient.py',sha])
    for name in ['instrument','bridge']:job(name,py+[A/'extended.py',name,sha,os.environ['NR10_145']])
    job('transition',node+[D/'nr5/transition.mjs',sha,*versions])
    job('inplace',node+[D/'nr7/inplace.mjs',sha,os.environ['NR10_145']])
    for i in range(1,4):job(f'restart-{i}',node+[D/'nr7/coherence.mjs',sha])
    job('menu2',py+[D/'nr6/menu.py',sha,out/'navigation',D/'nr6/paths.json','new'])
    job('returns',py+[D/'nr6/returns.py',sha])
    for name in ['food9','mobile133','day133','calendar133']:
        job(name,py+[D/(name+'.py'),sha])
    job('ui',py+[D/'nr5/ui.py',sha,out/'ui'])
    job('session',node+['one/convergence/proby.mjs','sesja','wstrzymanie'])
    job('modules',node+['one/convergence/proby.mjs','--podcast','silownia','lustro','beta-foto'])
    if os.getenv('NR10_CHROME'):job('chrome',py+[A/'chrome.py',os.environ['NR10_CHROME'],out/'chrome',sha])
    job('settle',py+[A/'settle.py',sha])
    job('ready',py+[A/'settle.py',sha,'ready'])
    job('goals',node+[D/'goals14.mjs',os.environ['NR10_140'],sha])
    job('live',node+[D/'live14.mjs',sha])
    job('targeted',py+[A/'targeted.py',D,sha,out])
    job('chromium',node+['one/convergence/proby.mjs',*BROWSER])
    for key,file in [('alarm','nr145/alarm'),('privacy','nr146/privacy'),('sport','xvii/gate')]:
        job(key,node+(['--test-name-pattern=^XVII-0[345]$'] if key=='sport' else [])+[D/(file+'.mjs'),sha])
    (out/'extra').mkdir()
    exits={}
    for key in 'return7 history9 coverage6 people7 years6 race7 equipment7 journey7 scan6 calc133 legacy9'.split():
        args=py+[D/(key+'.py')]+{'calc133':['.','.'],'legacy9':[]}.get(key,[sha]) if key in ['return7','journey7','scan6','calc133','legacy9'] else node+[D/(key+'.mjs'),sha]+(['1800'] if key=='years6' else [])
        job('extra/'+key,args)
        exits[key]=meta['jobs']['extra/'+key]['exit']
    (out/'extra/results.json').write_text(json.dumps(dict(product=sha,exit=exits)))
    guard()
    assert pin==proof('after',sha)
    meta['targeted']=json.loads((out/'targeted.json').read_text())['exit']
    meta['finished']=True
    save()
    result=sp.run(py+[A/'report.py',out],env=env)
    if not (out/'decision.json').exists() or sp.run(py+[A/'verify.py',out],env=env).returncode:return 2
    return result.returncode
if __name__=='__main__':sys.exit(main(*sys.argv[1:]))
