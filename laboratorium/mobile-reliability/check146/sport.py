"""Independent checks against a pinned Git snapshot. No edits to the product."""
from pathlib import Path
import tempfile,subprocess as sp,sys,os,re
here=Path(__file__).resolve().parent
src=here.parent/'check145'
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True,cwd=here).strip())
sha=sys.argv[1] if len(sys.argv)>1 else '56fd47a8e9d2b53022286a90691a44d778aea425'
assert re.fullmatch('[a-f0-9]{40}',sha)
os.environ['FROZEN']=str(src/'fixtures')
sp.run(['sha256sum','-c','files.sha256'],cwd=src,check=True,stdout=sp.DEVNULL)
def git(*args):return sp.check_output(['git',*args],cwd=root,text=True).strip()
assert git('rev-parse',sha+'^{commit}')==sha
assert sp.check_output(['node','-v'],text=True).strip()=='v'+git('show',sha+':one/.node-version')
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','supabase','js','*.html'],cwd=root,stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,check=True,stdin=archive.stdout)
        assert archive.wait()==0
    d=Path(tmp)/'laboratorium/mobile-reliability/check146'
    d.mkdir(parents=True)
    sync=(src/'sync.test.mjs').read_text()
    prefix=sync.split('for(const [id,mode')[0].replace('function lab(t)','function lab(t,opts)').replace('await swiat(t)','await swiat(t,opts)')
    legacy=prefix+(here/'legacy.mjs').read_text()
    (d/'legacy.mjs').write_text(legacy)
    (d/'sync.mjs').write_text(sync)
    (d/'records.mjs').write_text((src/'followup/records.mjs').read_text())
    (d/'fit.mjs').write_text((src/'fit.test.mjs').read_text())
    codes=[]
    for name,pattern in [('legacy','^H'),('sync','^S1[2345] '),('records',None),('fit','^F(00|07|12) ')]:
        path=d/(name+'.mjs')
        with (here/'logs'/f'{sha[:8]}-{name}.log').open('w') as f:
            print(sha,file=f,flush=True)
            codes.append(sp.run(['node','--test','--test-reporter=spec','--test-name-pattern='+pattern,path] if pattern else ['node',path],stdout=f,stderr=sp.STDOUT,cwd=tmp,timeout=180).returncode)
        print(name,codes[-1],flush=True)
    import json
    def observations(name):
        return {r['id']:r for r in (json.loads(l[4:]) for l in (here/'logs'/f'{sha[:8]}-{name}.log').read_text().splitlines() if l.startswith('OBS '))}
    fit=observations('fit')
    assert set(fit)=={'F00','F07','F12'} and len(observations('legacy'))==6 and len(observations('sync'))==4
    for case in ['F07','F12']:
        assert fit[case]['saved']==[3000]
        if fit[case]['preview']==fit['F00']['preview']:
            print(case,'FAIL identical preview',flush=True)
            codes.append(1)
        else:
            print(case,'REVIEW changed preview, validate meaning',flush=True)
            codes.append(2)
    raise SystemExit(int(any(codes)))
