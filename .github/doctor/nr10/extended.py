"""Rebind version-specific probes in temporary files. Original conditions stay under git."""
from pathlib import Path
import sys,subprocess as sp,tempfile
D=Path(__file__).resolve().parents[1]
def main(name,sha):
    def git(p,*a):return sp.check_output(['git','-C',p,*a],text=True).strip()
    assert __debug__ and name in ('instrument','bridge')
    assert git('.','rev-parse','HEAD')==sha and not git('.','status','--porcelain')
    src=D/'nr8'/('instrument.py' if name=='instrument' else 'bridge.mjs')
    text=src.read_text()
    old='db5785954e252a2d7feb81374f271eba37c54613'
    assert text.count(old)==1
    text=text.replace(old,sha).replace('4ad3d4921cc293262324f85f379895648272a750',git(D,'rev-parse','HEAD'))
    with tempfile.TemporaryDirectory() as tmp:
        probe=Path(tmp)/src.name
        probe.write_text(text)
        cmd=[sys.executable,'-B',probe,D,sha] if name=='instrument' else ['node','--no-warnings',probe,sha,sys.argv[3]]
        return sp.run(cmd).returncode
if __name__=='__main__':sys.exit(main(*sys.argv[1:3]))
