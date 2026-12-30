from pathlib import Path
import tempfile,subprocess as sp,sys,shutil
here=Path(__file__).resolve().parent
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True,cwd=here).strip())
sha='37a9e98184e3e5138235915afaaab0a5eeb0c188'
def run(cmd,cwd,log):
    with (here/'logs'/log).open('w') as f:
        print(sha,file=f,flush=True)
        status=sp.run(cmd,cwd=cwd,stdout=f,stderr=sp.STDOUT,timeout=180).returncode
    print(log,status,flush=True)
    return status
with tempfile.TemporaryDirectory() as tmp:
    w=Path(tmp)
    with sp.Popen(['git','archive',sha,'wieslaw-lab','one','js'],cwd=root,stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=w,check=True,stdin=archive.stdout)
        assert archive.wait()==0
    d=w/'wieslaw-lab/one-button'
    check=['node','--test','--test-reporter=spec']
    # Browser aliases used by ucho-chrome and usta-chrome.
    for name in ['mowa.mjs','glos.mjs','wymowa.mjs']:
        shutil.copyfile(w/'one'/name,d/name)
    prior=(here.parent/'check145/followup/audio.mjs').read_text()
    (d/'qa.mjs').write_text(prior.replace("['A8',{}]","['A8',{przerywanieGlosem:duplex}]").replace("for(const [id,settings]",(here/'extra.mjs').read_text()+"\nfor(const [id,settings]"))
    run(check+['qa.mjs'],d,'before-audio.log')
    sp.run(['patch','-p1','--batch','-i',here/'audio.patch'],cwd=d,check=True)
    codes=[run(check+['qa.mjs'],d,'patch-audio.log'),run(check+['sterownik.test.mjs'],d,'compat.log')]
    if len(sys.argv)>1:
        dest=Path(sys.argv[1]).resolve()
        sp.run(['node','pakiet.mjs',dest],cwd=d,check=True)
        # Distribute only the local test entry point, no API launchers.
        for f in dest.rglob('*'):
            if f.is_file() and (f.suffix in ['.cmd','.ps1','.md'] or f.name.endswith('.test.mjs') or f.name=='proba-przegladarka.mjs'):f.unlink()
        for f in ['wieslaw-lab/one-button/serwer.mjs','wieslaw-lab/lets-talk/server.mjs']:
            path=dest/f
            data=path.read_text()
            assert 'if(import.meta.main)' in data
            path.write_text(data.split('if(import.meta.main)')[0])
        for name in ['offline.mjs','measure.mjs','Start.cmd','Odbior.md','protokol.csv']:
            shutil.copyfile(here/name,dest/name)
    raise SystemExit(int(any(codes)))
