from pathlib import Path
import subprocess as sp,tempfile,os
here=Path(__file__).resolve().parent
src=here.parent
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True).strip())
sha='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
os.environ['FROZEN']=str(src/'fixtures')
sp.run(['sha256sum','-c','files.sha256'],cwd=src,check=True,stdout=sp.DEVNULL)
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','supabase','js','*.html'],cwd=root,stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    d=Path(tmp)/'laboratorium/mobile-reliability/check145'
    d.mkdir(parents=True)
    sync=(src/'sync.test.mjs').read_text().split('for(const [id,mode')[0]
    fit=(src/'fit.test.mjs').read_text().split('  const button=page.getByRole')[0]
    fit=fit.replace('for(const [n,label] of variants.entries()){',"""
const expected={1:[3000,2000,1020,660],2:[3000,2000,1020,1020],3:[3000,2000,1020,660],5:[3000,3500,1020,1020],6:[3900,3000,1020,1020],8:[3000,3000,1080,1020],14:[3000,2000,900,900]}
for(const n of Object.keys(expected).map(Number))for(const pick of ['whole','laps']){
 const label=variants[n]+' '+pick""")
    codes=[]
    for name,prefix in [('records',''),('legacy',sync),('choice',fit)]:
        path=d/(name+'.mjs')
        path.write_text(prefix+(here/path.name).read_text())
        with (here/(name+'.log')).open('w') as f:
            code=sp.run(['node','--test','--test-reporter=spec',path] if prefix else ['node',path],stdout=f,stderr=sp.STDOUT,cwd=tmp,timeout=240).returncode
        print(name,code,flush=True)
        codes.append(code)
    raise SystemExit(int(any(codes)))
