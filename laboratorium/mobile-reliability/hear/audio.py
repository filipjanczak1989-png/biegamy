from pathlib import Path
import tempfile,subprocess as sp,sys,shutil
here=Path(__file__).resolve().parent.parent/'check146'
root=Path(sp.check_output(['git','rev-parse','--show-toplevel'],text=True,cwd=here).strip())
sha=sys.argv[1]
import re
assert re.fullmatch('[a-f0-9]{40}',sha)
def run(cmd,cwd,log):
    with (here.parent/'hear/logs'/log).open('w') as f:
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
    if '--iv' in sys.argv:
        file=d/'qa.mjs'
        old="assert.ok(ear.aktywne());assert.equal(calls.length,1);c.zakoncz()"
        new="assert.ok(!ear.aktywne());assert.equal(c.stan().powod,'polaczenie');c.kliknij();await z.plyn(600);"+old
        assert file.read_text().count(old)==1
        file.write_text(file.read_text().replace(old,new))
        sha='contract'
    raise SystemExit(run(check+['qa.mjs'],d,sha[:8]+'-audio.log'))
