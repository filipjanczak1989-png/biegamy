"""From check145: python3 audit.py before | probe | after [explicit nomination SHA]."""
from pathlib import Path
import tempfile,subprocess as sp,sys,os,json,re,hashlib,shutil
here=Path(__file__).resolve().parent
os.chdir(here)
base='e770292384c13fb8a69a72b2d4702ec649bf8480'
previous='65bf4e3e3309e6ba68e909195a30f262e6966ba7'
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True).strip())
def git(*args):
    return sp.check_output(['git',*args],cwd=root,text=True).strip()
def fetch(branch):
    git('fetch','-q','--no-tags','origin',branch)
    return git('rev-parse','FETCH_HEAD')
def nomination():
    records={}
    for branch in ['codex/native-run-integration','codex/claudius-master-integration']:
        commit=fetch(branch)
        reg=json.loads(git('show',commit+':one/koordynacja/REJESTR-WYDAN.json'))
        candidate=reg['kandydat']
        row=next((x for x in reg['wydania'] if x['sha']==candidate),{})
        records[branch]=dict(commit=commit,candidate=candidate,version=row.get('wersja'))
    ref=git('ls-remote','origin','refs/heads/wydanie/one-1.4.5').split()
    release=ref[0] if ref else None
    valid={r['candidate'] for r in records.values() if r['version']=='1.4.5'}
    result=dict(registers=records,release=release,nominated=release if release and valid=={release} else None)
    print(json.dumps(result,indent=2),flush=True)
    return result['nominated']
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='probe':
        nomination()
        sys.exit()
    assert mode in ('before','after')
    sha=base
    if mode=='after':
        sha=sys.argv[2] if len(sys.argv)>2 else nomination()
        if not sha:sys.exit('NOT TESTED: no confirmed 1.4.5 nomination')
        assert re.fullmatch('[a-f0-9]{40}',sha)
        assert fetch('wydanie/one-1.4.5')==sha
        assert json.loads(git('show',sha+':one/alpha/mobile/wydanie.json'))['version']=='1.4.5'
    assert git('rev-parse',sha+'^{commit}')==sha
    assert sp.check_output(['node','-v'],text=True).strip()=='v'+git('show',sha+':one/.node-version')
    out=here/'results'
    out.mkdir(exist_ok=True)
    os.environ.setdefault('BM_CHROMIUM','/usr/bin/chromium')
    os.environ['FROZEN']=str(here/'fixtures')
    for line in Path('files.sha256').read_text().splitlines():
        digest,name=line.split()
        assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest
    status={}
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)
        with (path/'build.tar').open('wb') as f:
            sp.run(['git','archive',sha,'one','supabase','js','*.html'],cwd=root,stdout=f,check=True)
        sp.run(['tar','xf','build.tar'],cwd=d,check=True)
        lab=path/'laboratorium/mobile-reliability/check145'
        lab.mkdir(parents=True,exist_ok=True)
        for suite in ['sync','fit','pwa']:
            if suite=='pwa':
                cmd=[sys.executable,'-u',str(here/'pwa.py'),previous if mode=='before' else base,sha]
            else:
                test=suite+'.test.mjs'
                shutil.copyfile(test,lab/test)
                cmd=['node','--test','--test-reporter=spec',str(lab/test)]
            print(sha,suite,flush=True)
            with (out/f'{mode}-{suite}.log').open('w') as f:
                status[suite]=sp.run(cmd,cwd=here if suite=='pwa' else path,stdout=f,stderr=sp.STDOUT,timeout=900).returncode
    (out/f'{mode}.json').write_text(json.dumps(dict(sha=sha,exitCodes=status),indent=2)+'\n')
    sp.run([sys.executable,'summarize.py',mode],check=True)
    sys.exit(int(any(status.values())))
