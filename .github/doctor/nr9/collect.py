"""One-shot targeted acceptance. Run inside a clean, detached One checkout."""
import sys,subprocess as sp,os,json,re,tempfile,time
from pathlib import Path
A=Path(__file__).resolve().parent
D=A.parent
BASE='db5785954e252a2d7feb81374f271eba37c54613'
MASTER='refs/heads/codex/claudius-master-integration'
WATCH='3cd245785fff3109b7e9dc14023c9315ff82ff18'
def git(*a,cwd=None):return sp.check_output(['git',*a],cwd=cwd,text=True).strip()
def qualify(doc,sha,ref,descriptor):
    row,=[r for r in doc['wydania'] if r['sha']==sha]
    assert re.fullmatch('[a-f0-9]{40}',sha) and sha==doc['kandydat']==ref
    assert (row['wersja'],row['galaz'],row['stan'],row['integrator'])==('1.4.7','wydanie/one-1.4.7','kandydat','Klaudiusz I')
    assert descriptor['version']=='1.4.7' and descriptor['sequence']==row['sekwencja']>23 and descriptor['approved'] is True
    return row
def proof(mode,sha):
    if mode=='before':
        assert sha==BASE
        return {'reference':BASE}
    assert mode=='after'
    refs=git('ls-remote','--heads','origin',MASTER,'refs/heads/wydanie/one-1.4.7')
    ref={p:s for s,p in map(str.split,refs.splitlines())}
    reg=ref[MASTER]
    sp.run(['git','fetch','--no-tags','origin',MASTER],check=True)
    doc=json.loads(git('show',reg+':one/koordynacja/REJESTR-WYDAN.json'))
    descriptor=json.loads(Path('one/alpha/mobile/wydanie.json').read_text())
    return dict(registry=reg,nomination=qualify(doc,sha,ref.get('refs/heads/wydanie/one-1.4.7'),descriptor))
def main(mode,sha,out):
    if not __debug__:raise RuntimeError('Python -O wyłącza asercje')
    assert __debug__ and mode in ['before','after'] and re.fullmatch('[0-9a-f]{40}',sha)
    tool=git('rev-parse','HEAD',cwd=A)
    def guard():
        for path,commit in [('.',sha),(A,tool)]:
            assert git('rev-parse','HEAD',cwd=path)==commit and not git('status','--porcelain',cwd=path)
            assert not out.is_relative_to(Path(git('rev-parse','--show-toplevel',cwd=path)))
    guard()
    version=sp.check_output(['node','-v'],text=True).strip()
    assert version.startswith('v24.') and sp.run(['git','symbolic-ref','-q','HEAD'],stdout=sp.DEVNULL).returncode==1
    pin=proof(mode,sha)
    out.mkdir()
    meta=dict(mode=mode,sha=sha,tool=tool,version=version,pin=pin,watch=WATCH,jobs={},finished=False)
    env={k:v for k,v in os.environ.items() if k in ['HOME','PATH','LD_LIBRARY_PATH','LANG','BM_CHROMIUM','BM_PG_BIN','TMPDIR']}
    env.update(TZ='Europe/Warsaw',BM_FILM='0',BM_CHROMIUM=env.get('BM_CHROMIUM','/usr/bin/chromium'),PYTHONDONTWRITEBYTECODE='1')
    def save():(out/'run.json').write_text(json.dumps(meta,indent=2))
    def job(name,args,cwd=None):
        guard()
        start=time.monotonic()
        with (out/(name+'.log')).open('xb') as f:
            try:rc=sp.run(args,env=env,cwd=cwd,stdout=f,stderr=sp.STDOUT,timeout=240,start_new_session=True).returncode
            except sp.TimeoutExpired:rc=124
            except OSError as e:f.write(str(e).encode());rc=127
        meta['jobs'][name]=dict(exit=rc,seconds=round(time.monotonic()-start,2))
        save()
        print(name,rc,flush=True)
    node=['node','--no-warnings']
    py=[sys.executable,'-B']
    save()
    for name in ['alarms','urgency']:job(name,node+[A/(name+'.mjs'),sha])
    job('help',py+[A/'help.py',sha])
    job('equipment',node+[D/'equipment7.mjs',sha])
    job('trust',node+[D/'trust8.mjs',sha,out/'trust'])
    job('order',node+[D/'order4.mjs',sha])
    job('transfer',py+[D/'nr7/transfer.py',sha])
    job('zero',py+[A/'zero.py',sha])
    with tempfile.TemporaryDirectory() as temp:
        p=Path(temp)/'laboratorium/wicedyrektor/rc32'
        p.mkdir(parents=True)
        (Path(temp)/'one').symlink_to(Path.cwd()/'one')
        try:
            (p/'checks.mjs').write_text(git('show',WATCH+':laboratorium/wicedyrektor/rc32/checks.mjs')+'\n')
            job('watches',node+['checks.mjs'],p)
            if (p/'checks.json').exists():(out/'watches.json').write_bytes((p/'checks.json').read_bytes())
        except sp.CalledProcessError:
            meta['jobs']['watches']={'exit':127,'problem':'missing RC32'}
    guard()
    meta['finished']=proof(mode,sha)==pin
    save()
    return 2 if not meta['finished'] or any(v['exit'] for v in meta['jobs'].values()) else 0
if __name__=='__main__':sys.exit(main(*sys.argv[1:3],Path(sys.argv[3]).resolve()))
