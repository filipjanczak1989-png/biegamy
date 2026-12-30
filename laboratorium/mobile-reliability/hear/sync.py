from pathlib import Path
import tempfile,subprocess as sp,sys
here=Path(__file__).resolve().parent
src=here.parent/'check145'
sha=sys.argv[1]
assert len(sha)==40 and sp.check_output(['git','rev-parse',sha+'^{commit}'],text=True).strip()==sha
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','supabase','js','*.html'],cwd=here.parents[2],stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    d=Path(tmp)/'laboratorium/mobile-reliability/nothing'
    d.mkdir(parents=True)
    prefix=(src/'sync.test.mjs').read_text().split('for(const [id,mode')[0]
    body=(here.parent/'nothing/life.mjs').read_text()
    body=body[body.index('for(const [id,kind]'):].replace('record(id,{kind,before','record(id,{kind,requests:journal(z),before')
    body=body.replace("if(['swapped','phantom'].includes(kind))assert.equal(s.ile,before[2],'phantom acceptance without calendar writes');else","").replace("assert.equal(z.calendar().length,2)}","assert.equal(z.calendar().length,2);assert.equal((await z.state()).ile,2);assert.deepEqual(z.calendar().map(e=>e.description).sort(),['- Bieg 5km','- Bieg 7km'])}")
    (d/'sync.mjs').write_text(prefix+body)
    print(sha,flush=True)
    sys.exit(sp.run(['node','--test','--test-reporter=spec',d/'sync.mjs'],cwd=tmp).returncode)
