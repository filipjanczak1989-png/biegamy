"""Instrument immutable probes. No replacement of product responses."""
import sys,subprocess as sp,tempfile
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sha=sys.argv[2]
assert __debug__ and sha=='db5785954e252a2d7feb81374f271eba37c54613'
assert sp.check_output(['git','-C',src,'rev-parse','HEAD'],text=True).strip()=='4ad3d4921cc293262324f85f379895648272a750'
def replace(t,needle,repl):
    assert t.count(needle)==1
    return t.replace(needle,repl)
def run(t,name):
    with tempfile.TemporaryDirectory() as path:
        p=Path(path)/(name+'.mjs')
        p.write_text(t)
        return sp.run(['node','--no-warnings',p,sha]).returncode
x=replace((src/'nr145/after/xv01.mjs').read_text(),r'assert.match(p.uklad,/^[A-Za-z0-9_-]{16}$/)',r'''assert.match(p.uklad,/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{8,2000}$/)
  assert.equal(Buffer.from(p.uklad.split('.')[1],'base64url').length,6+Math.ceil(n/8))''')
first=run(x,'xv')
p=replace((src/'nr7/coherence.mjs').read_text(),'const obs={sha',"""const mine=await ok('tydzienPlanu',{},id)
  const theirs=await ok('tydzienPlanu',{cel},tr)
  const cal=await ok('mojKalendarz',{},id)
  const hold={owner:mine.wstrzymane??false,week:mine.jednostki.map(w=>!!w.wstrzymany),calendar:cal.wpisy.filter(w=>w.co==='trening').map(w=>!!w.wstrzymany),leak:/wstrzyman|112-|ból w klatce/i.test(JSON.stringify(theirs)),pain:!!theirs.bolTrwa}
  const obs={hold,sha""")
second=run(p,'extended')
sys.exit(first or second)
