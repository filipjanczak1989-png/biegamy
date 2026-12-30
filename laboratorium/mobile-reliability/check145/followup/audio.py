from pathlib import Path
import tempfile,subprocess as sp
here=Path(__file__).resolve().parent
sha='6603b77af9847d690dcd091b422006a4a10bb36d'
with tempfile.TemporaryDirectory() as d:
    for name in ['ucho-chrome','usta-chrome','sterownik','atrapy','mowa','glos','wymowa']:
        folder='one' if name in ['mowa','glos','wymowa'] else 'wieslaw-lab/one-button'
        Path(d,name+'.mjs').write_bytes(sp.check_output(['git','show',sha+':'+folder+'/'+name+'.mjs']))
    Path(d,'audio.mjs').write_bytes((here/'audio.mjs').read_bytes())
    with (here/'audio.log').open('w') as f:
        raise SystemExit(sp.run(['node','--test','--test-reporter=spec','audio.mjs'],cwd=d,stdout=f,stderr=sp.STDOUT).returncode)
