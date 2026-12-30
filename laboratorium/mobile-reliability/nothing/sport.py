"""Independent checks against a pinned Git snapshot. No edits to the product."""
from pathlib import Path
import tempfile,subprocess as sp,sys,os,re
here=Path(__file__).resolve().parent.parent/'check146'
src=here.parent/'check145'
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True,cwd=here).strip())
sha=sys.argv[1] if len(sys.argv)>1 else 'd5eb1ea28f8f457931920e81742554c06f4506f9'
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
    legacy=legacy.replace("await x.restart();","await x.restart();const checking=(await z.state()).sprawdzamy===true;")
    legacy=legacy.replace("known,warnings,","known,checking,warnings,")
    legacy=legacy.replace("assert.equal(warnings[2],expected)","assert.equal(warnings[2],expected);assert.ok(warnings[1]===expected || (expected>0 && warnings[1]===0 && checking))")
    assert 'const checking=' in legacy and 'known,checking,' in legacy and '&& checking' in legacy
    (d/'legacy.mjs').write_text(legacy)
    (d/'sync.mjs').write_text(sync)
    (d/'records.mjs').write_text((src/'followup/records.mjs').read_text())
    (d/'fit.mjs').write_text((src/'fit.test.mjs').read_text())
    codes=[]
    for name,pattern in [('legacy','^H'),('sync','^S'),('records',None),('fit','^F')]:
        path=d/(name+'.mjs')
        with (here.parent/'nothing/logs'/f'{sha[:8]}-{name}.log').open('w') as f:
            print(sha,file=f,flush=True)
            codes.append(sp.run(['node','--test','--test-reporter=spec','--test-name-pattern='+pattern,path] if pattern else ['node',path],stdout=f,stderr=sp.STDOUT,cwd=tmp,timeout=180).returncode)
        print(name,codes[-1],flush=True)
    import json
    def observations(name):
        return {r['id']:r for r in (json.loads(l[4:]) for l in (here.parent/'nothing/logs'/f'{sha[:8]}-{name}.log').read_text().splitlines() if l.startswith('OBS '))}
    fit=observations('fit')
    assert len(fit)==15 and len(observations('legacy'))==6 and len(observations('sync'))==24
    for case,terms in [('F07',['9:19','1,66 km','0,01 km','cofnął','podsumowania']),
                       ('F12',['6:00','11:00','5:00','1 km','nie jest postój'])]:
        r=fit[case]
        assert r['saved']==[3000] and r['laps']==3 and r['http']==200
        ok=all(t in r['preview'] for t in terms) and not all(t in fit['F00']['preview'] for t in terms)
        print(case,'PASS' if ok else 'REVIEW warning',flush=True)
        codes.append(int(not ok))
    raise SystemExit(int(any(codes)))
